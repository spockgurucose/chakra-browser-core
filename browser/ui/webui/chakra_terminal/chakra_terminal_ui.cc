// Copyright (c) 2026 Chakra Technologies. All rights reserved.
// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this file,
// You can obtain one at https://mozilla.org/MPL/2.0/.

#include "brave/browser/ui/webui/chakra_terminal/chakra_terminal_ui.h"

#include <string>

#include "base/memory/ref_counted_memory.h"
#include "brave/components/constants/url_constants.h"
#include "brave/components/constants/webui_url_constants.h"
#include "chrome/browser/profiles/profile.h"
#include "content/public/browser/url_data_source.h"
#include "content/public/browser/web_contents.h"
#include "content/public/browser/web_ui.h"
#include "content/public/browser/web_ui_data_source.h"
#include "content/public/common/url_constants.h"

namespace chakra {

namespace {

// HTML content for the terminal page with xterm.js
const char kTerminalHTML[] = R"(<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Chakra Terminal</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/xterm@5.3.0/css/xterm.css">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; height: 100%; background: #1a1a2e; overflow: hidden; }
    #terminal-container { width: 100%; height: calc(100% - 24px); padding: 8px; }
    #terminal { width: 100%; height: 100%; }
    .xterm { height: 100%; }
    .xterm-viewport { overflow-y: auto !important; }
    #status-bar {
      position: fixed; bottom: 0; left: 0; right: 0; height: 24px;
      background: #16213e; border-top: 1px solid #0f3460;
      display: flex; align-items: center; padding: 0 12px;
      font-family: 'SF Mono', Monaco, 'Cascadia Code', monospace;
      font-size: 12px; color: #e94560;
    }
    #status-bar .status-item { margin-right: 16px; color: #94a3b8; }
    #status-bar .status-item.active { color: #e94560; }
    #loading {
      position: absolute; top: 50%; left: 50%;
      transform: translate(-50%, -50%); text-align: center;
      color: #e94560; font-family: 'SF Mono', Monaco, monospace;
    }
    #loading .spinner {
      width: 40px; height: 40px; border: 3px solid #16213e;
      border-top: 3px solid #e94560; border-radius: 50%;
      animation: spin 1s linear infinite; margin: 0 auto 16px;
    }
    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
    .hidden { display: none !important; }
    /* Claude mode: hide terminal chrome, show pure Claude interface */
    body.claude-mode #terminal-container { height: 100%; padding: 0; }
    body.claude-mode #status-bar { display: none; }
    body.claude-mode #loading .spinner { border-top-color: #8b5cf6; }
  </style>
</head>
<body>
  <div id="loading">
    <div class="spinner"></div>
    <div id="loading-text">Initializing Claude Code...</div>
  </div>
  <div id="terminal-container" class="hidden">
    <div id="terminal"></div>
  </div>
  <div id="status-bar">
    <span class="status-item active">CHAKRA TERMINAL</span>
    <span class="status-item" id="connection-status">Connecting...</span>
  </div>
  <script src="https://cdn.jsdelivr.net/npm/xterm@5.3.0/lib/xterm.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/xterm-addon-fit@0.8.0/lib/xterm-addon-fit.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/xterm-addon-web-links@0.9.0/lib/xterm-addon-web-links.min.js"></script>
  <script>
    (function() {
      'use strict';

      // Configuration
      const PTY_PORT = 7681;
      const PTY_URL = 'ws://localhost:' + PTY_PORT;
      const RECONNECT_DELAY = 2000;
      const MAX_RECONNECT_ATTEMPTS = 10;

      // State
      let ws = null;
      let reconnectAttempts = 0;
      let sessionId = null;
      let mode = 'claude'; // 'claude' or 'shell'

      // Parse URL params for mode
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('mode') === 'shell') {
        mode = 'shell';
      }

      // Hide terminal chrome for Claude mode - Claude has its own UI
      if (mode === 'claude') {
        document.body.classList.add('claude-mode');
      }

      // Terminal setup
      const term = new Terminal({
        theme: {
          background: '#1a1a2e', foreground: '#e2e8f0', cursor: '#e94560',
          cursorAccent: '#1a1a2e', selectionBackground: '#e9456033',
          black: '#1a1a2e', red: '#e94560', green: '#10b981', yellow: '#f59e0b',
          blue: '#3b82f6', magenta: '#8b5cf6', cyan: '#06b6d4', white: '#e2e8f0',
          brightBlack: '#475569', brightRed: '#f87171', brightGreen: '#34d399',
          brightYellow: '#fbbf24', brightBlue: '#60a5fa', brightMagenta: '#a78bfa',
          brightCyan: '#22d3ee', brightWhite: '#f8fafc'
        },
        fontFamily: '"SF Mono", Monaco, "Cascadia Code", "Fira Code", monospace',
        fontSize: 13, lineHeight: 1.2, cursorBlink: true, cursorStyle: 'bar',
        allowProposedApi: true
      });

      const fitAddon = new FitAddon.FitAddon();
      const webLinksAddon = new WebLinksAddon.WebLinksAddon();
      term.loadAddon(fitAddon);
      term.loadAddon(webLinksAddon);

      // DOM elements
      const terminalContainer = document.getElementById('terminal');
      const loadingEl = document.getElementById('loading');
      const containerEl = document.getElementById('terminal-container');
      const statusEl = document.getElementById('connection-status');

      // Initialize terminal display
      term.open(terminalContainer);
      fitAddon.fit();

      // Send resize to PTY when terminal size changes
      function sendResize() {
        if (ws && ws.readyState === WebSocket.OPEN) {
          const dims = fitAddon.proposeDimensions();
          if (dims) {
            ws.send(JSON.stringify({
              type: 'resize',
              cols: dims.cols,
              rows: dims.rows
            }));
          }
        }
      }

      window.addEventListener('resize', () => {
        fitAddon.fit();
        sendResize();
      });

      // Connect to PTY server
      function connect() {
        const cwd = urlParams.get('cwd') || '';
        const dims = fitAddon.proposeDimensions() || { cols: 80, rows: 24 };
        const wsUrl = PTY_URL + '?mode=' + mode + '&cols=' + dims.cols + '&rows=' + dims.rows + (cwd ? '&cwd=' + encodeURIComponent(cwd) : '');

        statusEl.textContent = 'Connecting to PTY...';
        statusEl.classList.remove('active');

        ws = new WebSocket(wsUrl);

        ws.onopen = function() {
          console.log('[Chakra Terminal] Connected to PTY server');
          reconnectAttempts = 0;

          // Show terminal
          loadingEl.classList.add('hidden');
          containerEl.classList.remove('hidden');
          fitAddon.fit();

          // Send initial resize
          sendResize();
        };

        ws.onmessage = function(event) {
          try {
            const msg = JSON.parse(event.data);

            switch (msg.type) {
              case 'ready':
                sessionId = msg.sessionId;
                statusEl.textContent = msg.mode === 'claude' ? 'Claude Code' : 'Shell';
                statusEl.classList.add('active');
                console.log('[Chakra Terminal] Session ready:', sessionId, 'Mode:', msg.mode);
                break;

              case 'output':
                term.write(msg.data);
                break;

              case 'exit':
                term.writeln('');
                term.writeln('\x1b[33m[Process exited with code ' + msg.exitCode + ']\x1b[0m');
                statusEl.textContent = 'Disconnected';
                statusEl.classList.remove('active');
                // Attempt to reconnect after process exit
                setTimeout(connect, RECONNECT_DELAY);
                break;

              case 'pong':
                // Heartbeat response
                break;

              default:
                console.log('[Chakra Terminal] Unknown message type:', msg.type);
            }
          } catch (e) {
            // Not JSON, write raw data
            term.write(event.data);
          }
        };

        ws.onclose = function(event) {
          console.log('[Chakra Terminal] Connection closed:', event.code, event.reason);
          statusEl.textContent = 'Disconnected';
          statusEl.classList.remove('active');

          if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
            reconnectAttempts++;
            term.writeln('');
            term.writeln('\x1b[33m[Connection lost. Reconnecting... (' + reconnectAttempts + '/' + MAX_RECONNECT_ATTEMPTS + ')]\x1b[0m');
            setTimeout(connect, RECONNECT_DELAY);
          } else {
            term.writeln('');
            term.writeln('\x1b[31m[Failed to connect to PTY server after ' + MAX_RECONNECT_ATTEMPTS + ' attempts]\x1b[0m');
            term.writeln('\x1b[90mMake sure the PTY server is running: node ~/.chakra/pty-server/server.js\x1b[0m');
          }
        };

        ws.onerror = function(error) {
          console.error('[Chakra Terminal] WebSocket error:', error);
        };
      }

      // Send terminal input to PTY
      term.onData(function(data) {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'input', data: data }));
        }
      });

      // Heartbeat to keep connection alive
      setInterval(function() {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'ping' }));
        }
      }, 30000);

      // Show initial loading message (only for shell mode)
      if (mode === 'shell') {
        term.writeln('\x1b[1;35m========================================\x1b[0m');
        term.writeln('\x1b[1;35m         CHAKRA TERMINAL               \x1b[0m');
        term.writeln('\x1b[1;35m========================================\x1b[0m');
        term.writeln('');
        term.writeln('\x1b[33mConnecting to PTY server...\x1b[0m');
        term.writeln('');
      }

      // Start connection
      connect();

      // Export for debugging
      window.chakraTerminal = {
        term: term,
        reconnect: connect,
        getSessionId: function() { return sessionId; },
        switchToClaudeMode: function() {
          mode = 'claude';
          if (ws) ws.close();
          term.clear();
          term.writeln('\x1b[33mSwitching to Claude Code mode...\x1b[0m');
          connect();
        },
        switchToShellMode: function() {
          mode = 'shell';
          if (ws) ws.close();
          term.clear();
          term.writeln('\x1b[33mSwitching to shell mode...\x1b[0m');
          connect();
        }
      };
    })();
  </script>
</body>
</html>)";

}  // namespace

ChakraTerminalUI::ChakraTerminalUI(content::WebUI* web_ui)
    : content::WebUIController(web_ui) {
  Profile* profile = Profile::FromWebUI(web_ui);

  content::WebUIDataSource* source = content::WebUIDataSource::CreateAndAdd(
      profile, kChakraTerminalHost);

  // Allow loading external resources (xterm.js from CDN)
  source->OverrideContentSecurityPolicy(
      network::mojom::CSPDirectiveName::ScriptSrc,
      "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net;");
  source->OverrideContentSecurityPolicy(
      network::mojom::CSPDirectiveName::StyleSrc,
      "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net;");
  source->OverrideContentSecurityPolicy(
      network::mojom::CSPDirectiveName::FontSrc,
      "font-src 'self' data:;");
  source->OverrideContentSecurityPolicy(
      network::mojom::CSPDirectiveName::ConnectSrc,
      "connect-src 'self' ws://localhost:* wss://localhost:*;");

  // Serve the inline HTML for the root path
  source->SetRequestFilter(
      base::BindRepeating([](const std::string& path) {
        // Handle all paths
        return true;
      }),
      base::BindRepeating([](const std::string& path,
                             content::WebUIDataSource::GotDataCallback callback) {
        std::string html(kTerminalHTML);
        std::move(callback).Run(
            base::MakeRefCounted<base::RefCountedString>(std::move(html)));
      }));
}

ChakraTerminalUI::~ChakraTerminalUI() = default;

ChakraTerminalUIConfig::ChakraTerminalUIConfig()
    : DefaultWebUIConfig(content::kChromeUIScheme, kChakraTerminalHost) {}

bool ChakraTerminalUIConfig::IsWebUIEnabled(
    content::BrowserContext* browser_context) {
  Profile* profile = Profile::FromBrowserContext(browser_context);
  // Enable for all non-guest profiles
  return profile && !profile->IsGuestSession();
}

}  // namespace chakra
