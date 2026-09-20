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

// Escape HTML to prevent XSS in user-controlled strings
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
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
    this.streamAbortController = null;
    this.stopClickedAt = 0;
    this._scrollPending = false;
    this._contextMenuEl = null;
    this.apiKey = null;
    this.openRouterKey = null;
    this.apiProvider = 'openrouter'; // Default to openrouter (bridge server uses .env.local)
    this.selectedModel = 'auto';

    // Session management
    this.currentSessionId = null;
    this.sessions = [];
    this.sessionDropdownOpen = false;
    this.MAX_SESSIONS = 50;
    this.MAX_TITLE_LENGTH = 40;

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

    // Session elements
    this.sessionDropdownBtn = document.getElementById('session-dropdown-btn');
    this.sessionNameEl = document.getElementById('session-name');
    this.sessionTimestampEl = document.getElementById('session-timestamp');
    this.sessionDropdown = document.getElementById('session-dropdown');
    this.sessionListEl = document.getElementById('session-list');
    this.addSessionBtn = document.getElementById('add-session-btn');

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
    this.setupSessionListeners();

    // Update page context initially and periodically
    this.updatePageContext();
    // Auto-update page context every 3 seconds for faster tab tracking
    this.pageContextInterval = setInterval(() => this.updatePageContext(), 3000);
  }

  setupEventListeners() {
    // Send or Stop — same button, mode depends on streaming state
    this.sendBtn.addEventListener('click', () => {
      if (this.isStreaming) {
        this.stopStreaming();
      } else {
        this.sendMessage();
      }
    });

    // Input handling
    this.chatInput.addEventListener('input', () => {
      this.autoResizeInput();
      this.updateSendButton();
    });

    this.chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (this.isStreaming) {
          this.stopStreaming();
        } else {
          this.sendMessage();
        }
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
    if (this.isStreaming) {
      this.sendBtn.disabled = false;
      this.sendBtn.classList.add('stop-mode');
      this.sendBtn.title = 'Stop generation';
      this.sendBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
    } else {
      const hasText = this.chatInput.value.trim().length > 0;
      this.sendBtn.disabled = !hasText;
      this.sendBtn.classList.remove('stop-mode');
      this.sendBtn.title = 'Send message';
      this.sendBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>';
    }
  }

  async loadState() {
    try {
      // Try chrome.storage first (extension context)
      if (typeof chrome !== 'undefined' && chrome.storage) {
        const result = await chrome.storage.local.get([
          'apiKey', 'openRouterKey', 'apiProvider', 'selectedModel'
        ]);
        this.apiKey = result.apiKey || null;
        this.openRouterKey = result.openRouterKey || null;
        this.apiProvider = result.apiProvider || 'anthropic';
        this.selectedModel = result.selectedModel || 'auto';
      } else {
        // Fallback to localStorage
        this.apiKey = localStorage.getItem('chakra_api_key');
        this.openRouterKey = localStorage.getItem('chakra_openrouter_key');
        this.apiProvider = localStorage.getItem('chakra_api_provider') || 'anthropic';
        this.selectedModel = localStorage.getItem('chakra_model') || 'auto';
      }

      // Load session index
      this.loadSessionIndex();

      // Migrate old history if needed
      if (this.sessions.length === 0) {
        this.migrateOldHistory();
      }

      // If no sessions exist after migration, create one
      if (this.sessions.length === 0) {
        this.createNewSession();
      }

      // Load the active session's messages
      this.loadActiveSessionMessages();

      // Render existing messages
      if (this.conversationHistory.length > 0) {
        this.hideWelcome();
        this.conversationHistory.forEach(msg => {
          this.renderMessage(msg.role, msg.content, false);
        });
      }

      this.updateSessionDisplay();
      this.updateModelIndicator();
    } catch (error) {
      console.error('Failed to load state:', error);
    }
  }

  async saveState() {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage) {
        await chrome.storage.local.set({
          apiKey: this.apiKey,
          openRouterKey: this.openRouterKey,
          apiProvider: this.apiProvider,
          selectedModel: this.selectedModel
        });
      } else {
        localStorage.setItem('chakra_api_key', this.apiKey || '');
        localStorage.setItem('chakra_openrouter_key', this.openRouterKey || '');
        localStorage.setItem('chakra_api_provider', this.apiProvider);
        localStorage.setItem('chakra_model', this.selectedModel);
      }

      // Save current session messages and update display
      this.saveCurrentSession();
      this.updateSessionDisplay();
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
    this.scrollToBottom(true);
    this.conversationHistory.push({ role: 'user', content: message });

    // Clear input
    this.chatInput.value = '';
    this.autoResizeInput();
    this.updateSendButton();

    // Show streaming indicator and switch to stop button
    this.isStreaming = true;
    this.streamingIndicator.classList.remove('hidden');
    this.updateSendButton();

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

  stopStreaming() {
    // Debounce — ignore clicks within 500ms of the last stop
    const now = Date.now();
    if (now - this.stopClickedAt < 500) return;
    this.stopClickedAt = now;

    if (this.streamAbortController) {
      this.stoppedByUser = true;
      this.streamAbortController.abort();
    }
  }

  async streamResponse(message, model) {
    // Use bridge server which has its own API key from .env.local
    const bridgeUrl = 'http://localhost:9223/chat-stream';

    // Create AbortController — used for both timeout and manual stop
    this.streamAbortController = new AbortController();
    const timeout = setTimeout(() => this.streamAbortController.abort(), 300000); // 5 min timeout

    try {
      const response = await fetch(bridgeUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message,
          conversationId: this.conversationId || crypto.randomUUID(),
          history: this.conversationHistory.slice(-41, -1).map(m => ({
            role: m.role,
            content: m.content
          })),
          context: {
            url: this.pageUrl?.textContent || null,
            title: this.pageTitle?.textContent || null
          }
        }),
        signal: this.streamAbortController.signal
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
        // Only show error if it was a timeout, not a manual stop
        if (!this.stoppedByUser) {
          this.showError('Request timed out. Please try again.');
        }
      } else {
        this.showError(`Bridge server unavailable. Make sure it's running on port 9223.`);
      }
    } finally {
      this.streamAbortController = null;
      this.stoppedByUser = false;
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

              case 'action_required':
                this.createActionCard(data);
                break;

              case 'content_block_delta':
              case 'text':
                if (!messageElement) {
                  messageElement = this.createMessageElement('assistant');
                  messageElement.classList.add('streaming');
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
                if (messageElement) {
                  messageElement.classList.remove('streaming');
                }
                if (currentToolBatch) {
                  this.finalizeToolBatch(currentToolBatch);
                }
                if (assistantMessage) {
                  this.conversationHistory.push({ role: 'assistant', content: assistantMessage });
                }
                break;

              case 'max_iterations_reached':
                this.createContinueButton();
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

    // Copy button for assistant messages
    if (role === 'assistant') {
      const copyBtn = document.createElement('button');
      copyBtn.className = 'message-copy-btn';
      copyBtn.title = 'Copy';
      copyBtn.type = 'button';
      safeSetInnerHTML(copyBtn, '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>');
      copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(content.textContent);
        copyBtn.textContent = 'Copied!';
        copyBtn.classList.add('copied');
        setTimeout(() => {
          safeSetInnerHTML(copyBtn, '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>');
          copyBtn.classList.remove('copied');
        }, 1500);
      });
      div.appendChild(copyBtn);
    }

    // Context menu on right-click
    div.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this.showContextMenu(e, div, role, content);
    });

    this.messagesContainer.appendChild(div);
    this.scrollToBottom();

    return content;
  }

  updateMessageContent(element, content) {
    safeSetInnerHTML(element, marked.parse(content));
    // Make links open in browser's main tab, not the side panel
    element.querySelectorAll('a').forEach(a => {
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
    });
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
      <span class="tool-name">${escapeHtml(data.toolName || '')}</span>
      <span class="tool-result">Running...</span>
    `);
    content.appendChild(item);
  }

  updateToolResult(batch, data) {
    const item = batch.querySelector(`[data-tool-id="${data.toolCallId}"]`);
    if (item) {
      const result = item.querySelector('.tool-result');
      if (data.status === 'completed') {
        const resultStr = typeof data.result === 'string' ? data.result : JSON.stringify(data.result);
        // Inline screenshot rendering
        const base64Match = resultStr.match(/data:image\/png;base64,([A-Za-z0-9+/=]+)/);
        if (data.toolName === 'screenshot' && base64Match) {
          result.textContent = '';
          const img = document.createElement('img');
          img.className = 'tool-screenshot';
          img.src = `data:image/png;base64,${base64Match[1]}`;
          img.alt = 'Screenshot';
          result.appendChild(img);
        } else {
          result.textContent = resultStr.slice(0, 100);
        }
      } else if (data.status === 'error') {
        item.classList.add('tool-error');
        result.textContent = `Error: ${data.error}`;
        result.style.color = 'var(--chakra-crimson)';
      }
    }
  }

  finalizeToolBatch(batch) {
    const icon = batch.querySelector('.tool-batch-icon');
    const title = batch.querySelector('.tool-batch-title');
    const hasErrors = batch.querySelector('.tool-item.tool-error') !== null;

    icon.classList.remove('pending');
    if (hasErrors) {
      icon.classList.add('error');
      safeSetInnerHTML(icon, `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
          <circle cx="12" cy="12" r="10"/>
          <line x1="15" y1="9" x2="9" y2="15"/>
          <line x1="9" y1="9" x2="15" y2="15"/>
        </svg>
      `);
      title.textContent = 'Tools completed with errors';
    } else {
      icon.classList.add('success');
      safeSetInnerHTML(icon, `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
      `);
      title.textContent = 'Tools completed';
    }
  }

  showError(message) {
    const div = document.createElement('div');
    div.className = 'message assistant';
    safeSetInnerHTML(div, `
      <div class="message-content" style="border-color: var(--chakra-crimson); color: var(--chakra-crimson);">
        ${escapeHtml(message)}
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

  createContinueButton() {
    const container = document.createElement('div');
    container.className = 'continue-container';

    const btn = document.createElement('button');
    btn.className = 'continue-btn';
    btn.type = 'button';
    btn.textContent = 'Continue';

    btn.addEventListener('click', () => {
      container.remove();
      this.chatInput.value = 'Continue from where you left off.';
      this.sendMessage();
    });

    container.appendChild(btn);
    this.messagesContainer.appendChild(container);
    this.scrollToBottom();
  }

  createActionCard(data) {
    const card = document.createElement('div');
    card.className = 'action-card';
    card.dataset.action = data.action || 'unknown';
    card.dataset.toolName = data.toolName || '';

    // Build DOM programmatically (avoids Trusted Types innerHTML issues with buttons)
    const header = document.createElement('div');
    header.className = 'action-card-header';
    const iconSpan = document.createElement('span');
    iconSpan.className = 'action-card-icon';
    iconSpan.textContent = data.action === 'auth_login' ? '\u{1F512}' : '\u{26A0}';
    const titleSpan = document.createElement('span');
    titleSpan.className = 'action-card-title';
    titleSpan.textContent = 'Action Required';
    header.appendChild(iconSpan);
    header.appendChild(titleSpan);

    const body = document.createElement('div');
    body.className = 'action-card-body';
    const msg = document.createElement('p');
    msg.className = 'action-card-message';
    msg.textContent = data.message || 'An action is needed before continuing.';
    const hint = document.createElement('p');
    hint.className = 'action-card-hint';
    hint.textContent = data.suggestion || 'Complete the action in the browser, then click Resume.';
    body.appendChild(msg);
    body.appendChild(hint);

    const actions = document.createElement('div');
    actions.className = 'action-card-actions';
    const resumeBtn = document.createElement('button');
    resumeBtn.className = 'action-card-btn resume-btn';
    resumeBtn.textContent = 'Resume';
    resumeBtn.type = 'button';
    const dismissBtn = document.createElement('button');
    dismissBtn.className = 'action-card-btn dismiss-btn';
    dismissBtn.textContent = 'Dismiss';
    dismissBtn.type = 'button';
    actions.appendChild(resumeBtn);
    actions.appendChild(dismissBtn);

    const status = document.createElement('div');
    status.className = 'action-card-status hidden';

    card.appendChild(header);
    card.appendChild(body);
    card.appendChild(actions);
    card.appendChild(status);

    // Wire up Resume button
    resumeBtn.addEventListener('click', () => {
      this.handleResumeAction(card);
    });

    // Wire up Dismiss button
    dismissBtn.addEventListener('click', () => {
      card.classList.add('dismissed');
      actions.classList.add('hidden');
      status.classList.remove('hidden');
      status.textContent = 'Dismissed';
    });

    this.messagesContainer.appendChild(card);
    this.scrollToBottom();
  }

  async handleResumeAction(card) {
    const resumeBtn = card.querySelector('.resume-btn');
    const dismissBtn = card.querySelector('.dismiss-btn');
    const statusEl = card.querySelector('.action-card-status');

    // Disable buttons, show loading state
    resumeBtn.disabled = true;
    resumeBtn.textContent = 'Resuming...';
    dismissBtn.disabled = true;

    try {
      const response = await fetch('http://localhost:9223/resume-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Resume failed');
      }

      // Process SSE stream from resume endpoint
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let resumeResult = null;
      let newActionRequired = false;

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
                case 'resume_start':
                  statusEl.classList.remove('hidden');
                  statusEl.textContent = data.message || 'Resuming...';
                  break;

                case 'action_required':
                  // Still needs auth - show a new action card
                  newActionRequired = true;
                  this.createActionCard(data);
                  break;

                case 'resume_result':
                  resumeResult = data;
                  break;

                case 'resume_done':
                  break;
              }
            } catch (e) {
              console.error('Failed to parse resume SSE:', e);
            }
          }
        }
      }

      // Update the original card to show completion
      card.querySelector('.action-card-actions').classList.add('hidden');
      statusEl.classList.remove('hidden');

      if (resumeResult) {
        if (resumeResult.status === 'completed') {
          card.classList.add('resumed');
          const result = resumeResult.result;
          const msg = (result && typeof result === 'object') ? (result.message || 'Completed successfully') : 'Completed';
          statusEl.textContent = msg;

          // Add the result as an assistant message
          const msgEl = this.createMessageElement('assistant');
          this.updateMessageContent(msgEl, msg);
          this.conversationHistory.push({ role: 'assistant', content: msg });
          this.saveState();
        } else if (resumeResult.status === 'auth_required') {
          statusEl.textContent = 'Still requires authentication. Please sign in and try the new Resume button above.';
        } else if (resumeResult.status === 'error') {
          card.classList.add('error');
          statusEl.textContent = `Error: ${resumeResult.error}`;
        }
      }
    } catch (error) {
      card.querySelector('.action-card-actions').classList.remove('hidden');
      resumeBtn.disabled = false;
      resumeBtn.textContent = 'Resume';
      dismissBtn.disabled = false;
      statusEl.classList.remove('hidden');
      statusEl.textContent = `Error: ${error.message}. Try again.`;
      statusEl.style.color = 'var(--chakra-crimson)';
    }

    this.scrollToBottom();
  }

  scrollToBottom(force = false) {
    if (this._scrollPending) return;
    this._scrollPending = true;
    requestAnimationFrame(() => {
      this._scrollPending = false;
      const el = this.messagesContainer;
      const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
      // During streaming, only auto-scroll if user hasn't scrolled up
      // Always scroll for non-streaming actions (new message, force)
      if (force || isNearBottom || !this.isStreaming) {
        el.scrollTop = el.scrollHeight;
      }
    });
  }

  // --- Context Menu ---

  showContextMenu(e, messageDiv, role, contentEl) {
    this.hideContextMenu();

    const menu = document.createElement('div');
    menu.className = 'context-menu';

    const items = [];

    // Copy — always available
    items.push({ label: 'Copy', action: () => {
      navigator.clipboard.writeText(contentEl.textContent);
    }});

    if (role === 'user') {
      // Edit — re-populate input with the user's message
      items.push({ label: 'Edit', action: () => {
        this.chatInput.value = contentEl.textContent;
        this.chatInput.focus();
        this.autoResizeInput();
        this.updateSendButton();
      }});
    }

    if (role === 'assistant') {
      // Retry — remove last assistant + user message, resend
      items.push({ label: 'Retry', action: () => {
        // Find the last user message before this response
        const lastUserIdx = this.conversationHistory.length - 1 -
          [...this.conversationHistory].reverse().findIndex(m => m.role === 'user');
        if (lastUserIdx >= 0 && lastUserIdx < this.conversationHistory.length) {
          const userMsg = this.conversationHistory[lastUserIdx].content;
          // Remove from this point onward
          this.conversationHistory = this.conversationHistory.slice(0, lastUserIdx);
          // Remove DOM elements
          messageDiv.remove();
          // Resend
          this.chatInput.value = userMsg;
          this.sendMessage();
        }
      }});
    }

    // Delete — remove message from DOM and history
    items.push({ label: 'Delete', action: () => {
      const text = contentEl.textContent;
      const idx = this.conversationHistory.findIndex(m => m.content === text);
      if (idx !== -1) this.conversationHistory.splice(idx, 1);
      messageDiv.remove();
      this.saveCurrentSession();
    }});

    for (const item of items) {
      const btn = document.createElement('button');
      btn.className = 'context-menu-item';
      btn.type = 'button';
      btn.textContent = item.label;
      btn.addEventListener('click', () => {
        item.action();
        this.hideContextMenu();
      });
      menu.appendChild(btn);
    }

    // Position relative to the messages container
    const containerRect = this.messagesContainer.getBoundingClientRect();
    let top = e.clientY - containerRect.top + this.messagesContainer.scrollTop;
    let left = e.clientX - containerRect.left;

    // Keep within bounds
    menu.style.top = top + 'px';
    menu.style.left = left + 'px';

    this.messagesContainer.appendChild(menu);
    this._contextMenuEl = menu;

    // Adjust if menu overflows
    const menuRect = menu.getBoundingClientRect();
    if (menuRect.right > containerRect.right) {
      menu.style.left = (left - menuRect.width) + 'px';
    }
    if (menuRect.bottom > containerRect.bottom) {
      menu.style.top = (top - menuRect.height) + 'px';
    }

    // Close on next click or Escape
    const closeHandler = () => {
      this.hideContextMenu();
      document.removeEventListener('click', closeHandler);
      document.removeEventListener('keydown', escHandler);
    };
    const escHandler = (e) => {
      if (e.key === 'Escape') closeHandler();
    };
    setTimeout(() => {
      document.addEventListener('click', closeHandler);
      document.addEventListener('keydown', escHandler);
    }, 0);
  }

  hideContextMenu() {
    if (this._contextMenuEl) {
      this._contextMenuEl.remove();
      this._contextMenuEl = null;
    }
  }

  async startNewChat() {
    // Abort any active stream first
    if (this.isStreaming && this.streamAbortController) {
      this.stoppedByUser = true;
      this.streamAbortController.abort();
      this.isStreaming = false;
      this.streamingIndicator.classList.add('hidden');
      this.updateSendButton();
    }

    // Save current session before creating a new one
    this.saveCurrentSession();

    // Create a new session
    this.createNewSession();

    // Reset all conversation state
    this.conversationHistory = [];
    this.conversationId = crypto.randomUUID();
    this.messages = [];
    this.currentStreamContent = '';

    // Refresh page context for the new chat
    await this.updatePageContext();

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
    this.updateSessionDisplay();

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
    // Delete all session data from localStorage
    for (const session of this.sessions) {
      localStorage.removeItem(`chakra_session_${session.id}`);
    }
    localStorage.removeItem('chakra_sessions');
    this.sessions = [];
    this.currentSessionId = null;
    this.conversationHistory = [];
    this.startNewChat();
  }

  // --- Session Management ---

  setupSessionListeners() {
    // Toggle dropdown
    this.sessionDropdownBtn.addEventListener('click', () => {
      this.toggleSessionDropdown();
    });

    // New Chat button in dropdown
    this.addSessionBtn.addEventListener('click', () => {
      this.closeSessionDropdown();
      this.startNewChat();
    });

    // Close dropdown on outside click
    document.addEventListener('click', (e) => {
      if (this.sessionDropdownOpen &&
          !this.sessionDropdown.contains(e.target) &&
          !this.sessionDropdownBtn.contains(e.target)) {
        this.closeSessionDropdown();
      }
    });

    // Bug #4: Escape key closes session dropdown
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.sessionDropdownOpen) {
        this.closeSessionDropdown();
      }
    });
  }

  toggleSessionDropdown() {
    if (this.sessionDropdownOpen) {
      this.closeSessionDropdown();
    } else {
      this.openSessionDropdown();
    }
  }

  openSessionDropdown() {
    this.sessionDropdownOpen = true;
    this.sessionDropdown.classList.remove('hidden');
    this.sessionDropdownBtn.classList.add('open');
    this.renderSessionList();
  }

  closeSessionDropdown() {
    this.sessionDropdownOpen = false;
    this.sessionDropdown.classList.add('hidden');
    this.sessionDropdownBtn.classList.remove('open');
  }

  renderSessionList() {
    this.sessionListEl.textContent = '';

    // Sort sessions by updatedAt descending (most recent first)
    const sorted = [...this.sessions].sort((a, b) => b.updatedAt - a.updatedAt);

    if (sorted.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'session-empty';
      empty.textContent = 'No chat sessions yet';
      this.sessionListEl.appendChild(empty);
      return;
    }

    for (const session of sorted) {
      const item = document.createElement('div');
      item.className = 'session-item' + (session.id === this.currentSessionId ? ' active' : '');

      const info = document.createElement('div');
      info.className = 'session-item-info';

      const title = document.createElement('div');
      title.className = 'session-item-title';
      title.textContent = session.title || 'New Chat';
      info.appendChild(title);

      const meta = document.createElement('div');
      meta.className = 'session-item-meta';
      meta.textContent = `${this.formatRelativeTime(session.updatedAt)} · ${session.messageCount || 0} msgs`;
      info.appendChild(meta);

      item.appendChild(info);

      // Delete button (don't show if only 1 session)
      if (this.sessions.length > 1) {
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'session-item-delete';
        deleteBtn.textContent = '\u00D7'; // × character
        deleteBtn.title = 'Delete session';
        deleteBtn.type = 'button';
        deleteBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.deleteSession(session.id);
        });
        item.appendChild(deleteBtn);
      }

      // Click to switch
      item.addEventListener('click', () => {
        this.switchToSession(session.id);
        this.closeSessionDropdown();
      });

      this.sessionListEl.appendChild(item);
    }
  }

  switchToSession(id) {
    if (id === this.currentSessionId) return;

    // Abort any active stream
    if (this.isStreaming && this.streamAbortController) {
      this.stoppedByUser = true;
      this.streamAbortController.abort();
      this.isStreaming = false;
      this.streamingIndicator.classList.add('hidden');
      this.updateSendButton();
    }

    // Save current session first
    this.saveCurrentSession();

    // Set the new active session
    this.currentSessionId = id;
    this.saveSessionIndex();

    // Reset transient state
    this.messages = [];
    this.currentStreamContent = '';

    // Load target session messages
    this.loadActiveSessionMessages();

    // Clear and re-render UI
    this.messagesContainer.textContent = '';
    if (this.conversationHistory.length > 0) {
      this.conversationHistory.forEach(msg => {
        this.renderMessage(msg.role, msg.content, false);
      });
    } else {
      // Show welcome for empty sessions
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
      this.updateQuickActionsContent();
    }

    // Update conversation ID
    this.conversationId = crypto.randomUUID();

    this.updateSessionDisplay();
  }

  saveCurrentSession() {
    if (!this.currentSessionId) return;

    // Limit to 100 messages per session
    const maxMessages = 100;
    const trimmed = this.conversationHistory.slice(-maxMessages);

    // Save messages
    try {
      localStorage.setItem(
        `chakra_session_${this.currentSessionId}`,
        JSON.stringify(trimmed)
      );
    } catch (error) {
      console.error('Failed to save session messages:', error);
    }

    // Update metadata
    const session = this.sessions.find(s => s.id === this.currentSessionId);
    if (session) {
      session.updatedAt = Date.now();
      session.messageCount = trimmed.length;

      // Auto-generate title from first user message if still "New Chat"
      if (session.title === 'New Chat' && trimmed.length > 0) {
        const firstUserMsg = trimmed.find(m => m.role === 'user');
        if (firstUserMsg) {
          session.title = this.generateSessionTitle(firstUserMsg.content);
        }
      }

      this.saveSessionIndex();
    }

    // Update in-memory if trimmed
    if (trimmed.length < this.conversationHistory.length) {
      this.conversationHistory = trimmed;
    }
  }

  createNewSession() {
    const session = {
      id: crypto.randomUUID(),
      title: 'New Chat',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messageCount: 0
    };

    this.sessions.push(session);
    this.currentSessionId = session.id;

    // Enforce max sessions limit
    if (this.sessions.length > this.MAX_SESSIONS) {
      // Sort by updatedAt, remove oldest
      const sorted = [...this.sessions].sort((a, b) => a.updatedAt - b.updatedAt);
      const toRemove = sorted.slice(0, this.sessions.length - this.MAX_SESSIONS);
      for (const old of toRemove) {
        localStorage.removeItem(`chakra_session_${old.id}`);
        this.sessions = this.sessions.filter(s => s.id !== old.id);
      }
    }

    this.saveSessionIndex();
    return session;
  }

  deleteSession(id) {
    // Remove session data
    localStorage.removeItem(`chakra_session_${id}`);

    // Remove from sessions array
    this.sessions = this.sessions.filter(s => s.id !== id);

    // If we deleted the active session, switch to the most recent
    if (id === this.currentSessionId) {
      if (this.sessions.length > 0) {
        const sorted = [...this.sessions].sort((a, b) => b.updatedAt - a.updatedAt);
        this.switchToSession(sorted[0].id);
      } else {
        // No sessions left — startNewChat creates a new session internally
        this.conversationHistory = [];
        this.conversationId = crypto.randomUUID();
        this.startNewChat();
      }
    }

    this.saveSessionIndex();
    this.renderSessionList();
  }

  loadSessionIndex() {
    try {
      const raw = localStorage.getItem('chakra_sessions');
      if (raw) {
        const data = JSON.parse(raw);
        this.sessions = data.sessions || [];
        this.currentSessionId = data.activeSessionId || null;

        // Validate activeSessionId exists in sessions
        if (this.currentSessionId && !this.sessions.find(s => s.id === this.currentSessionId)) {
          this.currentSessionId = this.sessions.length > 0 ? this.sessions[0].id : null;
        }
      }
    } catch (error) {
      console.error('Failed to load session index:', error);
      this.sessions = [];
      this.currentSessionId = null;
    }
  }

  saveSessionIndex() {
    try {
      localStorage.setItem('chakra_sessions', JSON.stringify({
        sessions: this.sessions,
        activeSessionId: this.currentSessionId
      }));
    } catch (error) {
      console.error('Failed to save session index:', error);
    }
  }

  loadActiveSessionMessages() {
    if (!this.currentSessionId) {
      this.conversationHistory = [];
      return;
    }

    try {
      const raw = localStorage.getItem(`chakra_session_${this.currentSessionId}`);
      this.conversationHistory = raw ? JSON.parse(raw) : [];
    } catch (error) {
      console.error('Failed to load session messages:', error);
      this.conversationHistory = [];
    }
  }

  updateSessionDisplay() {
    const session = this.sessions.find(s => s.id === this.currentSessionId);
    if (session) {
      this.sessionNameEl.textContent = session.title || 'New Chat';
      this.sessionTimestampEl.textContent = this.formatRelativeTime(session.updatedAt);
    } else {
      this.sessionNameEl.textContent = 'New Chat';
      this.sessionTimestampEl.textContent = 'Just now';
    }
  }

  generateSessionTitle(content) {
    // Strip markdown formatting
    let title = content
      .replace(/[#*_~`>]/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\n+/g, ' ')
      .trim();

    // Truncate
    if (title.length > this.MAX_TITLE_LENGTH) {
      title = title.substring(0, this.MAX_TITLE_LENGTH).trimEnd() + '...';
    }

    return title || 'New Chat';
  }

  formatRelativeTime(timestamp) {
    if (!timestamp) return 'Just now';

    const now = Date.now();
    const diff = now - timestamp;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (seconds < 60) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;

    // Show date for older items
    const date = new Date(timestamp);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[date.getMonth()]} ${date.getDate()}`;
  }

  migrateOldHistory() {
    try {
      const oldHistory = localStorage.getItem('chakra_history');
      if (!oldHistory) return;

      const messages = JSON.parse(oldHistory);
      if (!Array.isArray(messages) || messages.length === 0) return;

      // Create a session for the old history
      const session = {
        id: crypto.randomUUID(),
        title: 'New Chat',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messageCount: messages.length
      };

      // Generate title from first user message
      const firstUserMsg = messages.find(m => m.role === 'user');
      if (firstUserMsg) {
        session.title = this.generateSessionTitle(firstUserMsg.content);
      }

      // Save the migrated session
      localStorage.setItem(`chakra_session_${session.id}`, JSON.stringify(messages));

      this.sessions.push(session);
      this.currentSessionId = session.id;
      this.conversationHistory = messages;
      this.saveSessionIndex();

      // Remove old history key
      localStorage.removeItem('chakra_history');

      console.log('Migrated old chat history to session:', session.title);
    } catch (error) {
      console.error('Failed to migrate old history:', error);
    }
  }

  getActiveKey() {
    return this.apiProvider === 'openrouter' ? this.openRouterKey : this.apiKey;
  }
}

// Export for use in main.js
window.ChatPanel = ChatPanel;
