/**
 * Chakra Main Controller
 * Initializes and coordinates chat and terminal panels
 */

class ChakraApp {
  constructor() {
    this.chatPanel = null;
    this.terminalPanel = null;
    this.kgPanel = null;
    this.ambientPanel = null;
    this.activePanel = 'chat';

    // DOM elements
    this.tabs = document.querySelectorAll('.tab');
    this.panels = document.querySelectorAll('.panel');
    this.settingsBtn = document.getElementById('settings-btn');
    this.settingsModal = document.getElementById('settings-modal');
    this.closeSettingsBtn = document.getElementById('close-settings');

    this.init();
  }

  async init() {
    // Initialize panels
    this.chatPanel = new ChatPanel();
    this.terminalPanel = new TerminalPanel();
    this.kgPanel = new KGPanel();
    this.ambientPanel = new AmbientPanel();

    // Expose terminalPanel for retry button access
    window.terminalPanel = this.terminalPanel;

    // Setup event listeners
    this.setupTabSwitching();
    this.setupSettings();
    this.setupTerminalIntegration();

    // Check URL params or hash for initial panel
    const params = new URLSearchParams(window.location.search);
    const paramPanel = params.get('panel');
    const hashPanel = window.location.hash.replace('#', '');
    const initialPanel = paramPanel || hashPanel;
    if (initialPanel && initialPanel !== 'chat') {
      this.switchToPanel(initialPanel);
    }

    // Listen for hash changes so service worker messages can navigate panels
    window.addEventListener('hashchange', () => {
      const panel = window.location.hash.replace('#', '');
      if (panel) this.switchToPanel(panel);
    });

    console.log('Chakra initialized');
  }

  setupTabSwitching() {
    this.tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const panel = tab.dataset.panel;
        this.switchToPanel(panel);
      });
    });
  }

  switchToPanel(panelName) {
    // Update tabs
    this.tabs.forEach(tab => {
      tab.classList.toggle('active', tab.dataset.panel === panelName);
    });

    // Update panels
    this.panels.forEach(panel => {
      const isActive = panel.id === `${panelName}-panel`;
      panel.classList.toggle('active', isActive);
    });

    // Notify panels of hide/show transitions
    if (this.activePanel === 'terminal' && panelName !== 'terminal') {
      this.terminalPanel.onHide();
    }
    if (this.activePanel === 'ambient' && panelName !== 'ambient') {
      this.ambientPanel.onHide();
    }

    if (panelName === 'terminal') {
      this.terminalPanel.onShow();
    } else if (panelName === 'kg') {
      this.kgPanel.onShow();
    } else if (panelName === 'ambient') {
      this.ambientPanel.onShow();
    }

    this.activePanel = panelName;

    // Update URL without reload — use hash so service worker can navigate via location.hash
    const url = new URL(window.location);
    url.hash = panelName;
    window.history.replaceState({}, '', url);
  }

  setupSettings() {
    // Open settings
    this.settingsBtn.addEventListener('click', () => {
      this.settingsModal.classList.remove('hidden');
      this.loadSettingsState();
    });

    // Close settings (button or overlay click)
    const closeSettings = () => this.settingsModal.classList.add('hidden');

    this.closeSettingsBtn.addEventListener('click', closeSettings);
    this.settingsModal.addEventListener('click', (e) => {
      if (e.target === this.settingsModal) closeSettings();
    });

    // API Provider toggle
    const providerRadios = document.querySelectorAll('input[name="api-provider"]');
    providerRadios.forEach(radio => {
      radio.addEventListener('change', () => {
        const isOpenRouter = radio.value === 'openrouter';
        document.getElementById('anthropic-auth').classList.toggle('hidden', isOpenRouter);
        document.getElementById('openrouter-auth').classList.toggle('hidden', !isOpenRouter);
        this.chatPanel.setProvider(radio.value);
        this.updateAuthStatusForProvider();
      });
    });

    // Auth method toggle (Anthropic)
    const authRadios = document.querySelectorAll('input[name="auth-method"]');
    authRadios.forEach(radio => {
      radio.addEventListener('change', () => {
        document.getElementById('api-key-group').classList.toggle('hidden', radio.value !== 'api-key');
        document.getElementById('oauth-group').classList.toggle('hidden', radio.value !== 'oauth');
      });
    });

    // Save Anthropic API key
    document.getElementById('save-api-key').addEventListener('click', () => {
      const key = document.getElementById('api-key-input').value.trim();
      if (key) {
        this.chatPanel.setApiKey(key);
        this.updateAuthStatus(true, 'Anthropic API key saved');
      }
    });

    // Save OpenRouter API key
    document.getElementById('save-openrouter-key').addEventListener('click', () => {
      const key = document.getElementById('openrouter-key-input').value.trim();
      if (key) {
        this.chatPanel.setOpenRouterKey(key);
        this.updateAuthStatus(true, 'OpenRouter API key saved');
      }
    });

    // OAuth button
    document.getElementById('oauth-btn').addEventListener('click', () => {
      this.startOAuthFlow();
    });

    // Model selection
    document.getElementById('model-select').addEventListener('change', (e) => {
      this.chatPanel.setModel(e.target.value);
    });

    // Clear history
    document.getElementById('clear-history').addEventListener('click', () => {
      if (confirm('Are you sure you want to clear all conversation history?')) {
        this.chatPanel.clearHistory();
      }
    });
  }

  loadSettingsState() {
    // Load provider selection
    const provider = this.chatPanel.apiProvider || 'anthropic';
    document.querySelector(`input[name="api-provider"][value="${provider}"]`).checked = true;
    document.getElementById('anthropic-auth').classList.toggle('hidden', provider === 'openrouter');
    document.getElementById('openrouter-auth').classList.toggle('hidden', provider !== 'openrouter');

    // Load Anthropic API key (masked)
    if (this.chatPanel.apiKey) {
      const masked = this.chatPanel.apiKey.slice(0, 10) + '...' + this.chatPanel.apiKey.slice(-4);
      document.getElementById('api-key-input').placeholder = masked;
    }

    // Load OpenRouter API key (masked)
    if (this.chatPanel.openRouterKey) {
      const masked = this.chatPanel.openRouterKey.slice(0, 10) + '...' + this.chatPanel.openRouterKey.slice(-4);
      document.getElementById('openrouter-key-input').placeholder = masked;
    }

    // Update auth status based on provider
    this.updateAuthStatusForProvider();

    // Load model selection
    document.getElementById('model-select').value = this.chatPanel.selectedModel || 'auto';
  }

  updateAuthStatusForProvider() {
    const provider = this.chatPanel.apiProvider || 'anthropic';
    const isOpenRouter = provider === 'openrouter';
    const hasKey = isOpenRouter ? !!this.chatPanel.openRouterKey : !!this.chatPanel.apiKey;

    if (!hasKey) {
      this.updateAuthStatus(false, 'Not authenticated');
      return;
    }

    const providerName = isOpenRouter ? 'OpenRouter' : 'Anthropic';
    this.updateAuthStatus(true, `Authenticated with ${providerName}`);
  }

  updateAuthStatus(connected, message) {
    const status = document.getElementById('auth-status');
    status.classList.toggle('connected', connected);
    status.classList.toggle('error', !connected);
    status.querySelector('.status-text').textContent = message;
  }

  async startOAuthFlow() {
    // OAuth flow for Anthropic
    // Note: This requires proper OAuth app setup with Anthropic
    const clientId = 'chakra-browser'; // Replace with actual client ID
    const redirectUri = encodeURIComponent(window.location.origin + '/oauth-callback');
    const scope = 'messages:read messages:write';

    const authUrl = `https://console.anthropic.com/oauth/authorize?` +
      `client_id=${clientId}&redirect_uri=${redirectUri}&scope=${scope}&response_type=code`;

    // Open OAuth window
    const authWindow = window.open(authUrl, 'Anthropic OAuth', 'width=600,height=700');

    // Listen for OAuth callback
    window.addEventListener('message', async (event) => {
      if (event.origin === window.location.origin && event.data.type === 'oauth-callback') {
        authWindow.close();
        await this.handleOAuthCallback(event.data.code);
      }
    }, { once: true });
  }

  async handleOAuthCallback(code) {
    try {
      // Exchange code for token via bridge server
      const response = await fetch('http://localhost:9223/oauth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code })
      });

      if (response.ok) {
        const { access_token } = await response.json();
        this.chatPanel.setApiKey(access_token);
        this.updateAuthStatus(true, 'Authenticated via OAuth');
      } else {
        throw new Error('Failed to exchange OAuth code');
      }
    } catch (error) {
      console.error('OAuth error:', error);
      this.updateAuthStatus(false, 'OAuth failed');
    }
  }

  setupTerminalIntegration() {
    // Terminal -> Chat integration
    // Listen for terminal connection events
    window.addEventListener('terminal-connected', () => {
      document.getElementById('status-indicator').classList.add('connected');
    });

    window.addEventListener('terminal-disconnected', () => {
      document.getElementById('status-indicator').classList.remove('connected');
    });

    // Chat can send commands to terminal
    window.sendToTerminal = (command) => {
      if (this.terminalPanel.sendCommand(command)) {
        this.switchToPanel('terminal');
        return true;
      }
      return false;
    };

    // Chat can get terminal output
    window.getTerminalOutput = () => {
      return this.terminalPanel.getRecentOutput();
    };

    // Enhanced: Allow Chat to invoke Claude Code tools
    window.invokeClaudeTool = async (toolName, args) => {
      const command = `claude tool ${toolName} ${JSON.stringify(args)}`;
      if (this.terminalPanel.sendCommand(command)) {
        this.switchToPanel('terminal');
        return true;
      }
      return false;
    };

    // Enhanced: Share page context with terminal
    window.getPageContext = () => {
      if (this.chatPanel) {
        return {
          url: this.chatPanel.pageUrl?.textContent || 'about:blank',
          title: this.chatPanel.pageTitle?.textContent || 'New Tab'
        };
      }
      return { url: 'about:blank', title: 'New Tab' };
    };

    // Enhanced: Get current tool count
    window.getToolCount = async () => {
      try {
        const response = await fetch('http://localhost:9223/status');
        const data = await response.json();
        return data.toolCount || 53;
      } catch {
        return 53; // Default tool count
      }
    };

    // Enhanced: Switch between panels programmatically
    window.chakraSwitch = (panelName) => {
      this.switchToPanel(panelName);
    };
  }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.chakraApp = new ChakraApp();
});
