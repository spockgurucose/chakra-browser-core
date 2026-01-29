/**
 * Chakra Chat Panel
 * Handles chat functionality, SSE streaming, and message rendering
 */

// Create Trusted Types policy for safe innerHTML assignments
const trustedTypesPolicy = window.trustedTypes?.createPolicy('chakra-policy', {
  createHTML: (string) => string
}) || { createHTML: (s) => s };

// Helper function for safe innerHTML assignment
function safeSetInnerHTML(element, html) {
  element.innerHTML = trustedTypesPolicy.createHTML(html);
}

// Browser tools available via CDP (must match bridge-server/server.js)
const BROWSER_TOOLS = [
  {
    name: 'web_search',
    description: 'Search the web using DuckDuckGo and return results. Use this for any web search request.',
    input_schema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'The search query' },
        num_results: { type: 'number', description: 'Number of results to return (default 5, max 10)' }
      },
      required: ['query']
    }
  },
  {
    name: 'navigate',
    description: 'Navigate the browser to a URL',
    input_schema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'The URL to navigate to' }
      },
      required: ['url']
    }
  },
  {
    name: 'screenshot',
    description: 'Take a screenshot of the current page',
    input_schema: {
      type: 'object',
      properties: {}
    }
  },
  {
    name: 'click_element',
    description: 'Click on an element by its selector or text content',
    input_schema: {
      type: 'object',
      properties: {
        selector: { type: 'string', description: 'CSS selector or text to find the element' }
      },
      required: ['selector']
    }
  },
  {
    name: 'type_text',
    description: 'Type text into an input field',
    input_schema: {
      type: 'object',
      properties: {
        selector: { type: 'string', description: 'CSS selector for the input field' },
        text: { type: 'string', description: 'Text to type' }
      },
      required: ['selector', 'text']
    }
  },
  {
    name: 'get_page_content',
    description: 'Get the text content of the current page',
    input_schema: {
      type: 'object',
      properties: {
        selector: { type: 'string', description: 'Optional CSS selector to get content from specific element' }
      }
    }
  },
  {
    name: 'scroll',
    description: 'Scroll the page',
    input_schema: {
      type: 'object',
      properties: {
        direction: { type: 'string', enum: ['up', 'down', 'top', 'bottom'], description: 'Direction to scroll' }
      },
      required: ['direction']
    }
  }
];

// Context-aware quick action sets
const PAGE_ACTIONS = {
  'summarize': 'Please summarize the main content of this page.',
  'extract': 'Extract the key information from this page (names, dates, prices, etc.).',
  'screenshot': 'Take a screenshot of the current page.'
};

const GENERAL_ACTIONS = {
  'goto': null,    // Special handling - fills input with "Navigate to "
  'search': null,  // Special handling - fills input with "Search the web for "
  'help': 'What can you help me with? Show me your capabilities.'
};

class ChatPanel {
  constructor() {
    this.messages = [];
    this.conversationHistory = [];
    this.conversationId = crypto.randomUUID();
    this.isStreaming = false;
    this.currentStreamContent = '';
    this.eventSource = null;
    this.apiKey = null;
    this.openRouterKey = null;
    this.apiProvider = 'openrouter'; // Default to openrouter (bridge server uses .env.local)
    this.selectedModel = 'auto';

    // Connection state tracking
    this.bridgeConnected = false;
    this.cdpConnected = false;
    this.hasExternalPage = false;

    // OpenRouter model mappings (Anthropic -> OpenRouter format)
    this.openRouterModels = {
      'claude-3-5-haiku-latest': 'anthropic/claude-haiku-4.5',
      'claude-sonnet-4-20250514': 'anthropic/claude-sonnet-4',
      'claude-opus-4-20250514': 'anthropic/claude-opus-4.5'
    };

    // DOM elements
    this.messagesContainer = document.getElementById('messages');
    this.chatInput = document.getElementById('chat-input');
    this.sendBtn = document.getElementById('send-btn');
    this.streamingIndicator = document.getElementById('streaming-indicator');
    this.modelIndicator = document.getElementById('model-indicator');
    this.newChatBtn = document.getElementById('new-chat-btn');

    // Page context elements
    this.pageTitle = document.getElementById('page-title');
    this.pageUrl = document.getElementById('page-url');
    this.refreshContextBtn = document.getElementById('refresh-context');

    this.init();
  }

  async init() {
    // Configure marked.js
    marked.setOptions({
      highlight: (code, lang) => {
        if (lang && hljs.getLanguage(lang)) {
          return hljs.highlight(code, { language: lang }).value;
        }
        return hljs.highlightAuto(code).value;
      },
      breaks: true,
      gfm: true
    });

    // Load saved state
    await this.loadState();

    // Setup event listeners
    this.setupEventListeners();

    // Update page context initially and periodically
    this.updatePageContext();
    // Auto-update page context every 10 seconds
    this.pageContextInterval = setInterval(() => this.updatePageContext(), 10000);
  }

  setupEventListeners() {
    // Send message
    this.sendBtn.addEventListener('click', () => this.sendMessage());

    // Input handling
    this.chatInput.addEventListener('input', () => {
      this.autoResizeInput();
      this.updateSendButton();
    });

    this.chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.sendMessage();
      }
    });

    // New chat
    this.newChatBtn.addEventListener('click', () => this.startNewChat());

    // Refresh page context
    this.refreshContextBtn.addEventListener('click', () => this.refreshPageContext());

    // Quick actions are now dynamically created by updateQuickActionsContent()
    // and listeners are attached when buttons are created
  }

  autoResizeInput() {
    this.chatInput.style.height = 'auto';
    this.chatInput.style.height = Math.min(this.chatInput.scrollHeight, 120) + 'px';
  }

  updateSendButton() {
    const hasText = this.chatInput.value.trim().length > 0;
    this.sendBtn.disabled = !hasText || this.isStreaming;
  }

  async loadState() {
    try {
      // Try chrome.storage first (extension context)
      if (typeof chrome !== 'undefined' && chrome.storage) {
        const result = await chrome.storage.local.get([
          'apiKey', 'openRouterKey', 'apiProvider', 'conversationHistory', 'selectedModel'
        ]);
        this.apiKey = result.apiKey || null;
        this.openRouterKey = result.openRouterKey || null;
        this.apiProvider = result.apiProvider || 'anthropic';
        this.conversationHistory = result.conversationHistory || [];
        this.selectedModel = result.selectedModel || 'auto';
      } else {
        // Fallback to localStorage
        this.apiKey = localStorage.getItem('chakra_api_key');
        this.openRouterKey = localStorage.getItem('chakra_openrouter_key');
        this.apiProvider = localStorage.getItem('chakra_api_provider') || 'anthropic';
        this.conversationHistory = JSON.parse(localStorage.getItem('chakra_history') || '[]');
        this.selectedModel = localStorage.getItem('chakra_model') || 'auto';
      }

      // Render existing messages
      if (this.conversationHistory.length > 0) {
        this.hideWelcome();
        this.conversationHistory.forEach(msg => {
          this.renderMessage(msg.role, msg.content, false);
        });
      }

      this.updateModelIndicator();
    } catch (error) {
      console.error('Failed to load state:', error);
    }
  }

  async saveState() {
    try {
      // Limit conversation history to prevent storage quota issues
      const maxMessages = 100;
      const trimmedHistory = this.conversationHistory.slice(-maxMessages);

      if (typeof chrome !== 'undefined' && chrome.storage) {
        await chrome.storage.local.set({
          apiKey: this.apiKey,
          openRouterKey: this.openRouterKey,
          apiProvider: this.apiProvider,
          conversationHistory: trimmedHistory,
          selectedModel: this.selectedModel
        });
      } else {
        localStorage.setItem('chakra_api_key', this.apiKey || '');
        localStorage.setItem('chakra_openrouter_key', this.openRouterKey || '');
        localStorage.setItem('chakra_api_provider', this.apiProvider);
        localStorage.setItem('chakra_history', JSON.stringify(trimmedHistory));
        localStorage.setItem('chakra_model', this.selectedModel);
      }

      // Update in-memory history if it was trimmed
      if (trimmedHistory.length < this.conversationHistory.length) {
        this.conversationHistory = trimmedHistory;
      }
    } catch (error) {
      console.error('Failed to save state:', error);
    }
  }

  updateModelIndicator() {
    const modelNames = {
      'auto': 'Auto-select',
      'claude-3-5-haiku-latest': 'Haiku 4.5',
      'claude-sonnet-4-20250514': 'Sonnet 4',
      'claude-opus-4-20250514': 'Opus 4.5'
    };
    this.modelIndicator.textContent = modelNames[this.selectedModel] || this.selectedModel;
  }

  async updatePageContext() {
    try {
      // Try to get current tab info via chrome API
      if (typeof chrome !== 'undefined' && chrome.tabs) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab) {
          this.pageTitle.textContent = tab.title || 'Untitled';
          this.pageUrl.textContent = tab.url || '-';
          // In extension context, assume connected
          this.bridgeConnected = true;
          this.cdpConnected = true;
          this.hasExternalPage = tab.url &&
            !tab.url.includes('unified-ui') &&
            !tab.url.startsWith('chrome://') &&
            tab.url !== 'about:blank';
          this.updateQuickActionsState();
          this.updateConnectionStatus();
          return;
        }
      }

      // Fallback: try bridge server
      const response = await fetch('http://localhost:9223/status');
      if (response.ok) {
        const data = await response.json();
        this.bridgeConnected = true;
        this.cdpConnected = data.cdpConnected !== false; // true unless explicitly false
        // Check if we have a real page (not unified-ui itself)
        this.hasExternalPage = data.url &&
          !data.url.includes('unified-ui') &&
          !data.url.startsWith('chrome://') &&
          data.url !== 'about:blank';

        if (!this.hasExternalPage) {
          this.pageTitle.textContent = 'No page open';
          this.pageUrl.textContent = 'Navigate to a webpage to use page actions';
        } else {
          this.pageTitle.textContent = data.title || 'Untitled';
          this.pageUrl.textContent = data.url || '-';
        }
      } else {
        this.bridgeConnected = false;
        this.cdpConnected = false;
        this.hasExternalPage = false;
        this.pageTitle.textContent = 'No page selected';
        this.pageUrl.textContent = '-';
      }
    } catch (error) {
      this.bridgeConnected = false;
      this.cdpConnected = false;
      this.hasExternalPage = false;
      this.pageTitle.textContent = 'No page selected';
      this.pageUrl.textContent = '-';
    }
    this.updateQuickActionsState();
    this.updateConnectionStatus();
  }

  async refreshPageContext() {
    // Add spinning animation
    this.refreshContextBtn.classList.add('spinning');
    this.refreshContextBtn.disabled = true;

    try {
      await this.updatePageContext();
    } finally {
      // Remove spinning after minimum 500ms for visibility
      setTimeout(() => {
        this.refreshContextBtn.classList.remove('spinning');
        this.refreshContextBtn.disabled = false;
      }, 500);
    }
  }

  hideWelcome() {
    const welcome = this.messagesContainer.querySelector('.welcome-message');
    if (welcome) {
      welcome.remove();
    }
  }

  updateQuickActionsState() {
    // Now handled by updateQuickActionsContent() - this method kept for compatibility
    this.updateQuickActionsContent();
  }

  updateQuickActionsContent() {
    const container = document.querySelector('.quick-actions');
    if (!container) return;

    // Clear existing buttons
    container.textContent = '';

    if (this.hasExternalPage && this.cdpConnected) {
      // Page actions when we have an external page
      this.addQuickActionButton(container, 'summarize', 'Summarize this page');
      this.addQuickActionButton(container, 'extract', 'Extract key info');
      this.addQuickActionButton(container, 'screenshot', 'Take screenshot');
    } else {
      // General/navigation actions when no page is open
      this.addQuickActionButton(container, 'goto', 'Go to URL...');
      this.addQuickActionButton(container, 'search', 'Search the web');
      this.addQuickActionButton(container, 'help', 'What can you do?');
    }
  }

  addQuickActionButton(container, action, label) {
    const btn = document.createElement('button');
    btn.className = 'quick-action';
    btn.dataset.action = action;
    btn.textContent = label;
    btn.addEventListener('click', () => this.handleQuickAction(action));
    container.appendChild(btn);
  }

  updateConnectionStatus() {
    const indicator = document.getElementById('status-indicator');
    if (!indicator) return;

    if (!this.bridgeConnected) {
      indicator.className = 'status-indicator error';
      indicator.title = 'Bridge server disconnected';
    } else if (!this.cdpConnected) {
      indicator.className = 'status-indicator error';
      indicator.title = 'Browser not connected';
    } else if (!this.hasExternalPage) {
      indicator.className = 'status-indicator';  // neutral
      indicator.title = 'Connected - no page open';
    } else {
      indicator.className = 'status-indicator connected';
      indicator.title = 'Connected to page';
    }
  }

  handleQuickAction(action) {
    // Handle page-specific actions
    if (PAGE_ACTIONS[action]) {
      // Validate page context
      if (!this.bridgeConnected) {
        this.showError('Bridge server not connected. Please ensure it is running.');
        return;
      }
      if (!this.cdpConnected) {
        this.showError('Browser not connected. Please ensure Chakra Browser is running.');
        return;
      }
      if (!this.hasExternalPage) {
        this.showError('No webpage open. Navigate to a page first to use this action.');
        return;
      }

      this.chatInput.value = PAGE_ACTIONS[action];
      this.sendMessage();
      return;
    }

    // Handle general actions with special behavior
    switch (action) {
      case 'goto':
        this.chatInput.value = 'Navigate to ';
        this.chatInput.focus();
        this.chatInput.setSelectionRange(
          this.chatInput.value.length,
          this.chatInput.value.length
        );
        this.autoResizeInput();
        this.updateSendButton();
        break;

      case 'search':
        this.chatInput.value = 'Search the web for ';
        this.chatInput.focus();
        this.chatInput.setSelectionRange(
          this.chatInput.value.length,
          this.chatInput.value.length
        );
        this.autoResizeInput();
        this.updateSendButton();
        break;

      case 'help':
        this.chatInput.value = GENERAL_ACTIONS['help'];
        this.sendMessage();
        break;
    }
  }

  selectModel(message) {
    if (this.selectedModel !== 'auto') {
      return this.selectedModel;
    }

    // Auto-select based on message complexity
    const wordCount = message.split(/\s+/).length;
    const hasCodeRequest = /code|function|implement|debug|fix|refactor/i.test(message);
    const hasAnalysis = /analyze|explain|compare|review|improve/i.test(message);

    if (hasCodeRequest || hasAnalysis || wordCount > 50) {
      return 'claude-sonnet-4-20250514'; // Complex tasks
    } else if (wordCount < 15) {
      return 'claude-3-5-haiku-latest'; // Simple queries
    } else {
      return 'claude-sonnet-4-20250514'; // Default to Sonnet
    }
  }

  async sendMessage() {
    const message = this.chatInput.value.trim();
    if (!message || this.isStreaming) return;

    // Bridge server uses its own API key from .env.local
    // No client-side API key required

    // Hide welcome, add user message
    this.hideWelcome();
    this.renderMessage('user', message);
    this.conversationHistory.push({ role: 'user', content: message });

    // Clear input
    this.chatInput.value = '';
    this.autoResizeInput();
    this.updateSendButton();

    // Show streaming indicator
    this.isStreaming = true;
    this.streamingIndicator.classList.remove('hidden');

    // Select model
    const model = this.selectModel(message);
    const displayNames = {
      'claude-3-5-haiku-latest': 'Haiku',
      'claude-sonnet-4-20250514': 'Sonnet',
      'claude-opus-4-20250514': 'Opus'
    };
    const modelDisplayName = displayNames[model] || model.split('-').slice(1, -1).join(' ');
    this.streamingIndicator.querySelector('.streaming-text').textContent = `Thinking (${modelDisplayName})...`;

    try {
      await this.streamResponse(message, model);
    } catch (error) {
      console.error('Stream error:', error);
      this.showError('Failed to get response. Please try again.');
    } finally {
      this.isStreaming = false;
      this.streamingIndicator.classList.add('hidden');
      this.updateSendButton();
      await this.saveState();
    }
  }

  async streamResponse(message, model) {
    // Use bridge server which has its own API key from .env.local
    const bridgeUrl = 'http://localhost:9223/chat-stream';

    // Create AbortController for timeout
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000); // 60 second timeout

    try {
      const response = await fetch(bridgeUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message,
          conversationId: this.conversationId || crypto.randomUUID(),
          context: {
            url: this.pageUrl?.textContent || null,
            title: this.pageTitle?.textContent || null
          }
        }),
        signal: controller.signal
      });

      clearTimeout(timeout);

      if (response.ok) {
        await this.handleSSEStream(response);
        return;
      } else {
        const errorText = await response.text();
        this.showError(`Bridge server error: ${errorText}`);
      }
    } catch (error) {
      clearTimeout(timeout);
      if (error.name === 'AbortError') {
        this.showError('Request timed out. Please try again.');
      } else {
        this.showError(`Bridge server unavailable. Make sure it's running on port 9223.`);
      }
    }
  }

  async handleSSEStream(response) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let assistantMessage = '';
    let messageElement = null;
    let currentToolBatch = null;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6));

            switch (data.type) {
              case 'thinking':
                this.streamingIndicator.querySelector('.streaming-text').textContent =
                  `Thinking (iteration ${data.iteration})...`;
                break;

              case 'tool_call':
                if (!currentToolBatch) {
                  currentToolBatch = this.createToolBatch();
                }
                this.addToolToBatch(currentToolBatch, data);
                break;

              case 'tool_result':
                if (currentToolBatch) {
                  this.updateToolResult(currentToolBatch, data);
                }
                break;

              case 'content_block_delta':
              case 'text':
                if (!messageElement) {
                  messageElement = this.createMessageElement('assistant');
                }
                assistantMessage += data.text || data.content || '';
                this.updateMessageContent(messageElement, assistantMessage);
                break;

              case 'assistant_message':
                if (!messageElement) {
                  messageElement = this.createMessageElement('assistant');
                }
                assistantMessage = data.content;
                this.updateMessageContent(messageElement, assistantMessage);
                break;

              case 'done':
                if (currentToolBatch) {
                  this.finalizeToolBatch(currentToolBatch);
                }
                if (assistantMessage) {
                  this.conversationHistory.push({ role: 'assistant', content: assistantMessage });
                }
                break;

              case 'error':
                this.showError(data.message || 'An error occurred');
                break;
            }
          } catch (e) {
            console.error('Failed to parse SSE data:', e);
          }
        }
      }
    }
  }

  async directApiCall(message, model) {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: model,
        max_tokens: 4096,
        messages: this.conversationHistory.map(msg => ({
          role: msg.role,
          content: msg.content
        })),
        stream: true
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'API request failed');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let assistantMessage = '';
    let messageElement = null;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') continue;

          try {
            const event = JSON.parse(data);
            if (event.type === 'content_block_delta' && event.delta?.text) {
              if (!messageElement) {
                messageElement = this.createMessageElement('assistant');
              }
              assistantMessage += event.delta.text;
              this.updateMessageContent(messageElement, assistantMessage);
            }
          } catch (e) {
            // Ignore parse errors for SSE
          }
        }
      }
    }

    if (assistantMessage) {
      this.conversationHistory.push({ role: 'assistant', content: assistantMessage });
    }
  }

  async openRouterApiCall(message, model) {
    const openRouterModel = this.openRouterModels[model] || 'anthropic/claude-haiku-4.5';

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.openRouterKey}`,
        'HTTP-Referer': window.location.origin,
        'X-Title': 'Chakra Browser'
      },
      body: JSON.stringify({
        model: openRouterModel,
        messages: this.conversationHistory.map(msg => ({
          role: msg.role,
          content: msg.content
        })),
        stream: true
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'OpenRouter API request failed');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let assistantMessage = '';
    let messageElement = null;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') continue;

          try {
            const event = JSON.parse(data);
            const delta = event.choices?.[0]?.delta?.content;
            if (delta) {
              if (!messageElement) {
                messageElement = this.createMessageElement('assistant');
              }
              assistantMessage += delta;
              this.updateMessageContent(messageElement, assistantMessage);
            }
          } catch (e) {
            // Ignore parse errors for SSE
          }
        }
      }
    }

    if (assistantMessage) {
      this.conversationHistory.push({ role: 'assistant', content: assistantMessage });
    }
  }

  renderMessage(role, content, animate = true) {
    const element = this.createMessageElement(role, animate);
    this.updateMessageContent(element, content);
    return element;
  }

  createMessageElement(role, animate = true) {
    const div = document.createElement('div');
    div.className = `message ${role}`;
    if (!animate) div.style.animation = 'none';

    const content = document.createElement('div');
    content.className = 'message-content';
    div.appendChild(content);

    this.messagesContainer.appendChild(div);
    this.scrollToBottom();

    return content;
  }

  updateMessageContent(element, content) {
    safeSetInnerHTML(element, marked.parse(content));
    this.scrollToBottom();
  }

  createToolBatch() {
    const batch = document.createElement('div');
    batch.className = 'tool-batch';
    safeSetInnerHTML(batch, `
      <div class="tool-batch-header">
        <span class="tool-batch-icon pending">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
            <circle cx="12" cy="12" r="10"/>
            <polyline points="12 6 12 12 16 14"/>
          </svg>
        </span>
        <span class="tool-batch-title">Running tools...</span>
        <svg class="tool-batch-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </div>
      <div class="tool-batch-content"></div>
    `);

    batch.querySelector('.tool-batch-header').addEventListener('click', () => {
      batch.classList.toggle('expanded');
    });

    this.messagesContainer.appendChild(batch);
    this.scrollToBottom();

    return batch;
  }

  addToolToBatch(batch, data) {
    const content = batch.querySelector('.tool-batch-content');
    const item = document.createElement('div');
    item.className = 'tool-item';
    item.dataset.toolId = data.toolCallId;
    safeSetInnerHTML(item, `
      <span class="tool-name">${data.toolName}</span>
      <span class="tool-result">Running...</span>
    `);
    content.appendChild(item);
  }

  updateToolResult(batch, data) {
    const item = batch.querySelector(`[data-tool-id="${data.toolCallId}"]`);
    if (item) {
      const result = item.querySelector('.tool-result');
      if (data.status === 'completed') {
        result.textContent = typeof data.result === 'string' ? data.result : JSON.stringify(data.result).slice(0, 100);
      } else if (data.status === 'error') {
        result.textContent = `Error: ${data.error}`;
        result.style.color = 'var(--chakra-crimson)';
      }
    }
  }

  finalizeToolBatch(batch) {
    const icon = batch.querySelector('.tool-batch-icon');
    const title = batch.querySelector('.tool-batch-title');

    icon.classList.remove('pending');
    icon.classList.add('success');
    safeSetInnerHTML(icon, `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
        <polyline points="20 6 9 17 4 12"/>
      </svg>
    `);
    title.textContent = 'Tools completed';
  }

  showError(message) {
    const div = document.createElement('div');
    div.className = 'message assistant';
    safeSetInnerHTML(div, `
      <div class="message-content" style="border-color: var(--chakra-crimson); color: var(--chakra-crimson);">
        ${message}
      </div>
    `);
    this.messagesContainer.appendChild(div);
    this.scrollToBottom();
  }

  showSystemMessage(message) {
    const div = document.createElement('div');
    div.className = 'message system';
    safeSetInnerHTML(div, `
      <div class="message-content" style="border-color: var(--chakra-gold); color: var(--chakra-gold); font-size: 0.9em; opacity: 0.9;">
        ⚠️ ${message}
      </div>
    `);
    this.messagesContainer.appendChild(div);
    this.scrollToBottom();
  }

  scrollToBottom() {
    this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
  }

  startNewChat() {
    this.conversationHistory = [];
    this.conversationId = crypto.randomUUID();
    safeSetInnerHTML(this.messagesContainer, `
      <div class="welcome-message">
        <div class="welcome-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <circle cx="12" cy="12" r="4"/>
          </svg>
        </div>
        <h2>Welcome to Chakra</h2>
        <p>Your AI-powered browser assistant. Ask questions about the current page, automate tasks, or switch to Terminal mode for full Claude Code access.</p>
        <div class="quick-actions"></div>
      </div>
    `);

    // Populate quick actions based on current context
    this.updateQuickActionsContent();

    this.saveState();
  }

  setApiKey(key) {
    this.apiKey = key;
    this.saveState();
  }

  setOpenRouterKey(key) {
    this.openRouterKey = key;
    this.saveState();
  }

  setProvider(provider) {
    this.apiProvider = provider;
    this.saveState();
  }

  setModel(model) {
    this.selectedModel = model;
    this.updateModelIndicator();
    this.saveState();
  }

  clearHistory() {
    this.conversationHistory = [];
    this.startNewChat();
  }

  getActiveKey() {
    return this.apiProvider === 'openrouter' ? this.openRouterKey : this.apiKey;
  }
}

// Export for use in main.js
window.ChatPanel = ChatPanel;
