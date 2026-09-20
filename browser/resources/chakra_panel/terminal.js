/**
 * Chakra Terminal Panel
 * Handles xterm.js terminal with WebSocket PTY connection
 */

// Reuse the trusted types policy from chat.js or create fallback
// The policy is already created in chat.js as 'chakra-policy'
function terminalSafeSetInnerHTML(element, html) {
  if (typeof safeSetInnerHTML === 'function') {
    // Use the global helper from chat.js
    safeSetInnerHTML(element, html);
  } else if (window.trustedTypes) {
    // Fallback: use default policy if available
    element.innerHTML = window.trustedTypes.defaultPolicy?.createHTML(html) || html;
  } else {
    element.innerHTML = html;
  }
}

class TerminalPanel {
  constructor() {
    this.terminal = null;
    this.fitAddon = null;
    this.webLinksAddon = null;
    this.socket = null;
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
    this.outputBuffer = [];
    this.maxBufferSize = 10000; // Keep last 10k chars for chat context
    this.connectionTimeout = null;
    this.connectionTimeoutMs = 8000; // 8 second timeout

    // Configuration
    this.ptyServerUrl = 'ws://localhost:7681';
    // Sandbox directory - must match CHAKRA_WORKSPACE in pty-server
    this.sandboxDir = '/Users/ec2-user/.chakra/workspace';
    this.workspaces = [];
    this.currentWorkspace = null;
    this.dropdownOpen = false;

    // DOM elements
    this.container = document.getElementById('xterm-container');
    this.overlay = document.getElementById('terminal-overlay');
    this.statusBar = document.getElementById('terminal-status');
    this.statusText = this.statusBar.querySelector('.terminal-status-text');
    this.reconnectBtn = document.getElementById('reconnect-btn');

    // Workspace elements
    this.workspaceDropdownBtn = document.getElementById('workspace-dropdown-btn');
    this.workspaceDropdown = document.getElementById('workspace-dropdown');
    this.workspaceList = document.getElementById('workspace-list');
    this.workspaceName = document.getElementById('workspace-name');
    this.workspacePath = document.getElementById('workspace-path');
    this.refreshWorkspacesBtn = document.getElementById('refresh-workspaces');
    this.addWorkspaceBtn = document.getElementById('add-workspace-btn');

    this.init();
  }

  init() {
    this.setupTerminal();
    this.setupEventListeners();
    this.setupWorkspaceListeners();
    this.loadWorkspaceState();
  }

  setupTerminal() {
    // Create terminal with Tadao Ando theme (concrete & amber)
    this.terminal = new Terminal({
      cursorBlink: true,
      cursorStyle: 'bar',
      fontSize: 13,
      fontFamily: '"JetBrains Mono", "SF Mono", "Fira Code", monospace',
      fontWeight: '400',
      fontWeightBold: '600',
      lineHeight: 1.4,
      letterSpacing: 0,
      theme: {
        background: '#1a1a1a',
        foreground: '#f5f2ed',
        cursor: '#d4a574',
        cursorAccent: '#1a1a1a',
        selectionBackground: 'rgba(212, 165, 116, 0.3)',
        selectionForeground: '#ffffff',
        black: '#2d2d2d',
        red: '#e07070',
        green: '#8ab4a8',
        yellow: '#d4a574',
        blue: '#7a9ec2',
        magenta: '#b8a0c8',
        cyan: '#7ab8b8',
        white: '#f5f2ed',
        brightBlack: '#525252',
        brightRed: '#f0a0a0',
        brightGreen: '#a8d4c8',
        brightYellow: '#e8c49a',
        brightBlue: '#9abee2',
        brightMagenta: '#d8c0e8',
        brightCyan: '#9ad8d8',
        brightWhite: '#ffffff'
      },
      allowProposedApi: true,
      scrollback: 5000,
      tabStopWidth: 4
    });

    // Add fit addon
    this.fitAddon = new FitAddon.FitAddon();
    this.terminal.loadAddon(this.fitAddon);

    // Add web links addon
    this.webLinksAddon = new WebLinksAddon.WebLinksAddon();
    this.terminal.loadAddon(this.webLinksAddon);

    // Open terminal in container
    this.terminal.open(this.container);

    // Initial fit
    setTimeout(() => this.fit(), 100);

    // Handle window resize
    window.addEventListener('resize', () => this.fit());
  }

  setupEventListeners() {
    // Reconnect button
    this.reconnectBtn.addEventListener('click', () => this.connect());

    // Terminal input
    this.terminal.onData(data => {
      console.log('[Terminal] onData fired:', JSON.stringify(data), 'socket:', this.socket?.readyState);
      if (this.isSocketReady()) {
        console.log('[Terminal] Sending to PTY:', JSON.stringify(data));
        this.socket.send(JSON.stringify({ type: 'input', data }));
      } else {
        console.warn('[Terminal] Socket not ready, state:', this.socket?.readyState);
      }
    });

    // Terminal resize
    this.terminal.onResize(({ cols, rows }) => {
      if (this.isSocketReady()) {
        this.socket.send(JSON.stringify({ type: 'resize', cols, rows }));
      }
    });
  }

  setupWorkspaceListeners() {
    // Toggle dropdown
    this.workspaceDropdownBtn?.addEventListener('click', () => {
      this.toggleWorkspaceDropdown();
    });

    // Refresh workspaces
    this.refreshWorkspacesBtn?.addEventListener('click', () => {
      this.refreshWorkspaces();
    });

    // Add new workspace
    this.addWorkspaceBtn?.addEventListener('click', () => {
      this.createNewWorkspace();
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
      if (this.dropdownOpen &&
          !this.workspaceDropdownBtn?.contains(e.target) &&
          !this.workspaceDropdown?.contains(e.target)) {
        this.closeWorkspaceDropdown();
      }
    });
  }

  toggleWorkspaceDropdown() {
    if (this.dropdownOpen) {
      this.closeWorkspaceDropdown();
    } else {
      this.openWorkspaceDropdown();
    }
  }

  openWorkspaceDropdown() {
    this.dropdownOpen = true;
    this.workspaceDropdown?.classList.remove('hidden');
    this.workspaceDropdownBtn?.classList.add('open');
    this.fetchWorkspaces();
  }

  closeWorkspaceDropdown() {
    this.dropdownOpen = false;
    this.workspaceDropdown?.classList.add('hidden');
    this.workspaceDropdownBtn?.classList.remove('open');
  }

  async fetchWorkspaces() {
    try {
      const response = await fetch('http://localhost:9225/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ baseDir: this.sandboxDir })
      });

      if (response.ok) {
        const data = await response.json();
        this.workspaces = data.workspaces || [];
        this.renderWorkspaceList();
      } else {
        this.workspaces = [];
        this.renderWorkspaceList();
      }
    } catch (error) {
      console.warn('Failed to fetch workspaces:', error);
      this.workspaces = [];
      this.renderWorkspaceList();
    }
  }

  renderWorkspaceList() {
    if (!this.workspaceList) return;

    if (this.workspaces.length === 0) {
      terminalSafeSetInnerHTML(this.workspaceList, `
        <div class="workspace-empty">
          No projects found in ${this.sandboxDir}
        </div>
      `);
      return;
    }

    terminalSafeSetInnerHTML(this.workspaceList, this.workspaces.map(ws => `
      <button class="workspace-item ${ws.path === this.currentWorkspace?.path ? 'active' : ''}"
              data-path="${ws.path}" data-name="${ws.name}">
        <svg class="workspace-item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
        </svg>
        <div class="workspace-item-info">
          <div class="workspace-item-name">${ws.name}</div>
          <div class="workspace-item-path">${ws.path}</div>
        </div>
      </button>
    `).join(''));

    // Add click listeners
    this.workspaceList.querySelectorAll('.workspace-item').forEach(item => {
      item.addEventListener('click', () => {
        const path = item.dataset.path;
        const name = item.dataset.name;
        this.selectWorkspace({ name, path });
      });
    });
  }

  selectWorkspace(workspace) {
    this.currentWorkspace = workspace;
    this.updateWorkspaceDisplay();
    this.closeWorkspaceDropdown();
    this.saveWorkspaceState();

    // Change directory in terminal
    if (this.isSocketReady()) {
      this.sendCommand(`cd "${workspace.path}" && pwd`);
    }
  }

  updateWorkspaceDisplay() {
    if (this.currentWorkspace) {
      if (this.workspaceName) this.workspaceName.textContent = this.currentWorkspace.name;
      if (this.workspacePath) this.workspacePath.textContent = this.currentWorkspace.path;
    } else {
      if (this.workspaceName) this.workspaceName.textContent = 'No workspace';
      if (this.workspacePath) this.workspacePath.textContent = 'Select a project to start';
    }
  }

  async refreshWorkspaces() {
    const btn = this.refreshWorkspacesBtn;
    btn?.classList.add('spinning');
    if (btn) btn.disabled = true;

    try {
      await this.fetchWorkspaces();
    } finally {
      setTimeout(() => {
        btn?.classList.remove('spinning');
        if (btn) btn.disabled = false;
      }, 500);
    }
  }

  createNewWorkspace() {
    const name = prompt('Enter project name:');
    if (!name || !name.trim()) return;

    const safeName = name.trim().replace(/[^a-zA-Z0-9_-]/g, '-');
    const newPath = `${this.sandboxDir}/${safeName}`;

    // Create directory and switch to it
    if (this.isSocketReady()) {
      this.sendCommand(`mkdir -p "${newPath}" && cd "${newPath}" && pwd`);
      this.currentWorkspace = { name: safeName, path: newPath };
      this.updateWorkspaceDisplay();
      this.saveWorkspaceState();
      this.closeWorkspaceDropdown();
    }
  }

  saveWorkspaceState() {
    try {
      localStorage.setItem('chakra_current_workspace', JSON.stringify(this.currentWorkspace));
      localStorage.setItem('chakra_sandbox_dir', this.sandboxDir);
    } catch (e) {
      console.warn('Failed to save workspace state:', e);
    }
  }

  loadWorkspaceState() {
    try {
      const savedWorkspace = localStorage.getItem('chakra_current_workspace');
      const savedSandboxDir = localStorage.getItem('chakra_sandbox_dir');

      if (savedSandboxDir) {
        this.sandboxDir = savedSandboxDir;
      }
      if (savedWorkspace) {
        this.currentWorkspace = JSON.parse(savedWorkspace);
      }
      this.updateWorkspaceDisplay();
    } catch (e) {
      console.warn('Failed to load workspace state:', e);
    }
  }

  isSocketReady() {
    return this.socket && this.socket.readyState === WebSocket.OPEN;
  }

  fit() {
    if (this.fitAddon && this.container.offsetWidth > 0) {
      try {
        this.fitAddon.fit();
      } catch (e) {
        console.warn('Failed to fit terminal:', e);
      }
    }
  }

  connect() {
    if (this.isSocketReady()) {
      return; // Already connected
    }

    this.showOverlay('Connecting to Claude Code...');
    this.updateStatus('Connecting...', false);

    // Get terminal dimensions
    const cols = this.terminal.cols;
    const rows = this.terminal.rows;

    // Connect with claude mode
    const url = `${this.ptyServerUrl}/?mode=claude&cols=${cols}&rows=${rows}`;
    this.socket = new WebSocket(url);

    // Set connection timeout
    this.connectionTimeout = setTimeout(() => {
      if (!this.isConnected) {
        this.handleConnectionTimeout();
      }
    }, this.connectionTimeoutMs);

    this.socket.onopen = () => {
      clearTimeout(this.connectionTimeout);
      console.log('Terminal connected');
      this.isConnected = true;
      this.reconnectAttempts = 0;
      this.hideOverlay();
      this.updateStatus('Connected', true);
      this.terminal.focus();

      // Notify main app
      window.dispatchEvent(new CustomEvent('terminal-connected'));
    };

    this.socket.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'output') {
          this.terminal.write(msg.data);
          this.bufferOutput(msg.data);
        } else if (msg.type === 'exit') {
          this.handleExit(msg.code);
        }
      } catch (e) {
        // Raw data
        this.terminal.write(event.data);
        this.bufferOutput(event.data);
      }
    };

    this.socket.onclose = (event) => {
      console.log('Terminal disconnected:', event.code, event.reason);
      this.isConnected = false;
      this.updateStatus('Disconnected', false);

      // Notify main app
      window.dispatchEvent(new CustomEvent('terminal-disconnected'));

      // Auto-reconnect if unexpected closure
      if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
        this.scheduleReconnect();
      }
    };

    this.socket.onerror = (error) => {
      console.error('Terminal error:', error);
      clearTimeout(this.connectionTimeout);
      this.showError('Connection Error', 'Terminal server unavailable. PTY server may not be running on port 7681.');
    };
  }

  disconnect() {
    if (this.socket) {
      this.socket.close(1000, 'User disconnected');
      this.socket = null;
    }
    this.isConnected = false;
    this.updateStatus('Disconnected', false);
  }

  handleExit(code) {
    this.terminal.writeln(`\r\n\x1b[90m[Process exited with code ${code}]\x1b[0m`);
    this.updateStatus(`Exited (${code})`, false);
  }

  scheduleReconnect() {
    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

    this.showOverlay(`Reconnecting in ${delay / 1000}s...`);
    this.updateStatus(`Reconnecting (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`, false);

    setTimeout(() => {
      if (!this.isConnected) {
        this.connect();
      }
    }, delay);
  }

  showOverlay(message) {
    const h3 = this.overlay.querySelector('h3');
    if (h3) h3.textContent = message;
    this.overlay.classList.remove('hidden');
  }

  hideOverlay() {
    this.overlay.classList.add('hidden');
    this.overlay.classList.remove('error');
  }

  handleConnectionTimeout() {
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.showError(
      'Connection Timed Out',
      'Could not connect to terminal server. PTY server may not be running on port 7681.'
    );
  }

  showError(title, message) {
    this.isConnected = false;
    this.updateStatus('Connection failed', false);

    // Update overlay to show error state
    const overlayContent = this.overlay.querySelector('.overlay-content');
    if (overlayContent) {
      terminalSafeSetInnerHTML(overlayContent, `
        <div class="error-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <line x1="15" y1="9" x2="9" y2="15"/>
            <line x1="9" y1="9" x2="15" y2="15"/>
          </svg>
        </div>
        <h3>${title}</h3>
        <p>${message}</p>
        <button class="retry-btn" onclick="window.terminalPanel.retryConnection()">
          Retry Connection
        </button>
      `);
    }
    this.overlay.classList.remove('hidden');
    this.overlay.classList.add('error');
  }

  retryConnection() {
    // Reset overlay to loading state
    const overlayContent = this.overlay.querySelector('.overlay-content');
    if (overlayContent) {
      terminalSafeSetInnerHTML(overlayContent, `
        <div class="spinner"></div>
        <h3>Connecting to Claude Code...</h3>
        <p>Launching sandboxed terminal</p>
      `);
    }
    this.overlay.classList.remove('error');
    this.reconnectAttempts = 0;
    this.connect();
  }

  updateStatus(text, connected) {
    this.statusText.textContent = text;
    const indicator = document.getElementById('status-indicator');
    if (indicator) {
      indicator.classList.toggle('connected', connected);
      indicator.classList.toggle('error', !connected);
    }
  }

  bufferOutput(data) {
    this.outputBuffer.push(data);

    // Trim buffer if too large (avoid repeated join calls)
    let totalLength = this.outputBuffer.reduce((sum, chunk) => sum + chunk.length, 0);
    const targetSize = this.maxBufferSize * 0.8;

    while (totalLength > this.maxBufferSize && this.outputBuffer.length > 0) {
      const removed = this.outputBuffer.shift();
      totalLength -= removed.length;
      if (totalLength <= targetSize) break;
    }
  }

  getRecentOutput(maxChars = 2000) {
    const output = this.outputBuffer.join('');
    if (output.length <= maxChars) {
      return output;
    }
    return '...' + output.slice(-maxChars);
  }

  clearBuffer() {
    this.outputBuffer = [];
  }

  sendCommand(command) {
    if (this.isSocketReady()) {
      this.socket.send(JSON.stringify({ type: 'input', data: command + '\n' }));
      return true;
    }
    return false;
  }

  clear() {
    this.terminal.clear();
    this.clearBuffer();
  }

  focus() {
    this.terminal.focus();
  }

  // Called when panel becomes visible
  onShow() {
    this.fit();
    this.terminal.focus();

    // Connect if not already connected
    if (!this.isConnected) {
      this.connect();
    } else if (this.currentWorkspace) {
      // Ensure we're in the right workspace
      this.sendCommand(`cd "${this.currentWorkspace.path}"`);
    }
  }

  // Called when panel becomes hidden
  onHide() {
    // Keep connection alive but don't focus
  }

  destroy() {
    this.disconnect();
    if (this.terminal) {
      this.terminal.dispose();
    }
  }
}

// Export for use in main.js
window.TerminalPanel = TerminalPanel;
