/**
 * Chakra UI Overlay — content script
 * Injects radial hub + floating tool modals into every browser page.
 * Self-contained: no external CSS/JS dependencies.
 */
(function () {
  'use strict';

  if (document.getElementById('ck-host')) return;

  const BRIDGE = 'http://localhost:9223';

  // ── SVG icons ─────────────────────────────────────────────────────────
  const SVG = {
    wheel: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" width="26" height="26">
      <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.5"/>
      <circle cx="12" cy="12" r="3" fill="currentColor"/>
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
    </svg>`,
    close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="18" height="18">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>`,
    terminal: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20">
      <polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>
    </svg>`,
    kg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20">
      <circle cx="5" cy="12" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="19" cy="18" r="2.5"/>
      <line x1="7.4" y1="11.1" x2="16.6" y2="6.9"/><line x1="7.4" y1="12.9" x2="16.6" y2="17.1"/>
    </svg>`,
    ambient: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>
      <path d="M19 3v4M21 5h-4"/>
    </svg>`,
    meeting: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20">
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
      <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
      <line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>
    </svg>`,
    minimize: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="14" height="14">
      <line x1="5" y1="12" x2="19" y2="12"/>
    </svg>`,
    popout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
      <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
    </svg>`,
    x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="14" height="14">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>`,
  };

  // ── Inline CSS ─────────────────────────────────────────────────────────
  const CSS = `
#ck-host {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 2147483600;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  line-height: 1;
  box-sizing: border-box;
}
#ck-host *, #ck-host *::before, #ck-host *::after { box-sizing: border-box; margin: 0; padding: 0; }

/* ── Hub wrapper ── */
.ck-hub-wrap {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  width: 56px;
  height: 56px;
  min-width: 56px;
  min-height: 56px;
  aspect-ratio: 1;
  pointer-events: auto;
  z-index: 2147483620;
}

/* ── Hub button ── */
.ck-hub-btn {
  position: absolute;
  inset: 0;
  width: 56px;
  height: 56px;
  min-width: 56px;
  min-height: 56px;
  max-width: 56px;
  max-height: 56px;
  border-radius: 50%;
  -webkit-appearance: none;
  appearance: none;
  background: rgba(26, 26, 26, 0.88);
  border: 1.5px solid rgba(212, 165, 116, 0.5);
  color: #d4a574;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  padding: 0;
  opacity: 0.75;
  transition: opacity 200ms ease, box-shadow 200ms ease;
  box-shadow: 0 4px 20px rgba(0,0,0,0.55), 0 0 0 0 rgba(212,165,116,0);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  overflow: hidden;
}
.ck-hub-btn:hover {
  opacity: 1;
  box-shadow: 0 6px 28px rgba(0,0,0,0.55), 0 0 20px rgba(212,165,116,0.18);
}
.ck-hub-icon { display: flex; align-items: center; justify-content: center; transition: opacity 180ms ease, transform 220ms ease; }
.ck-hub-icon-close { position: absolute; opacity: 0; transform: rotate(-45deg) scale(0.6); }
.ck-hub-wrap.open .ck-hub-icon-open  { opacity: 0; transform: rotate(45deg) scale(0.6); }
.ck-hub-wrap.open .ck-hub-icon-close { opacity: 1; transform: rotate(0deg) scale(1); }

/* ── Radial items ── */
.ck-hub-item {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  opacity: 0;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  transition: transform 220ms cubic-bezier(0.34, 1.56, 0.64, 1),
              opacity 160ms ease;
}
/* Closing delays (base state) — reversed so last-opened collapses first */
.ck-hub-item:nth-child(1) { transition-delay: 135ms; }
.ck-hub-item:nth-child(2) { transition-delay: 90ms; }
.ck-hub-item:nth-child(3) { transition-delay: 45ms; }
.ck-hub-item:nth-child(4) { transition-delay: 0ms; }

/* Opening positions + forward stagger */
.ck-hub-wrap.open .ck-hub-item { opacity: 1; pointer-events: auto; }
.ck-hub-wrap.open .ck-hub-item:nth-child(1) { transform: translate(calc(-50% + -82px), calc(-50% + -38px)); transition-delay: 0ms; }
.ck-hub-wrap.open .ck-hub-item:nth-child(2) { transform: translate(calc(-50% + -45px), calc(-50% + -78px)); transition-delay: 45ms; }
.ck-hub-wrap.open .ck-hub-item:nth-child(3) { transform: translate(calc(-50% + 45px),  calc(-50% + -78px)); transition-delay: 90ms; }
.ck-hub-wrap.open .ck-hub-item:nth-child(4) { transform: translate(calc(-50% + 82px),  calc(-50% + -38px)); transition-delay: 135ms; }

.ck-item-btn {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(26, 26, 26, 0.9);
  border: 1px solid rgba(212, 165, 116, 0.38);
  color: #d4a574;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 150ms ease, box-shadow 150ms ease, transform 120ms ease;
  box-shadow: 0 3px 14px rgba(0,0,0,0.55);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}
.ck-item-btn:hover {
  background: rgba(45, 45, 45, 0.95);
  box-shadow: 0 4px 18px rgba(212, 165, 116, 0.22);
  transform: scale(1.1);
}
.ck-item-label {
  font-size: 10px;
  font-weight: 500;
  color: #f5f2ed;
  max-width: 60px;
  white-space: normal;
  text-align: center;
  line-height: 1.2;
  overflow: hidden;
  text-shadow: 0 1px 5px rgba(0,0,0,0.9);
  letter-spacing: 0.04em;
  opacity: 0;
  transform: translateY(4px);
  transition: opacity 160ms ease, transform 160ms ease;
}
.ck-hub-wrap.open .ck-item-label { opacity: 1; transform: translateY(0); }

/* ── Modal ── */
.ck-modal {
  position: fixed;
  background: #2d2d2d;
  border: 1px solid rgba(212, 165, 116, 0.18);
  border-radius: 12px;
  box-shadow: 0 20px 60px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.04);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  pointer-events: auto;
  z-index: 2147483610;
  animation: ck-modal-in 300ms cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
}
.ck-modal.ck-minimizing {
  animation: ck-modal-out 200ms cubic-bezier(0.4, 0, 1, 1) forwards;
  pointer-events: none;
}
@keyframes ck-modal-in {
  from { transform: scaleY(0.04) translateY(70px); opacity: 0; transform-origin: bottom center; }
  to   { transform: scaleY(1)    translateY(0px);  opacity: 1; transform-origin: bottom center; }
}
@keyframes ck-modal-out {
  from { transform: scaleY(1)    translateY(0px);  opacity: 1; transform-origin: bottom center; }
  to   { transform: scaleY(0.04) translateY(70px); opacity: 0; transform-origin: bottom center; }
}

.ck-modal-header {
  height: 44px;
  min-height: 44px;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 0 14px;
  background: #1a1a1a;
  border-bottom: 1px solid rgba(82, 82, 82, 0.45);
  cursor: move;
  user-select: none;
}
.ck-modal-header-icon { color: #d4a574; display: flex; align-items: center; flex-shrink: 0; }
.ck-modal-title { flex: 1; font-size: 13px; font-weight: 500; color: #f5f2ed; letter-spacing: 0.02em; }
.ck-modal-actions { display: flex; gap: 2px; }
.ck-modal-btn {
  width: 26px; height: 26px;
  border-radius: 6px;
  background: none;
  border: none;
  color: #a0a0a0;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer;
  transition: background 140ms ease, color 140ms ease;
}
.ck-modal-btn:hover { background: rgba(255,255,255,0.09); color: #f5f2ed; }
.ck-modal-btn.ck-close-btn:hover { background: rgba(239,68,68,0.15); color: #f87171; }

.ck-modal-body {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  position: relative;
  min-height: 0;
}
.ck-modal-body iframe {
  width: 100%;
  flex: 1;
  border: none;
  background: #1a1a1a;
  display: block;
}

/* Resize handle */
.ck-resize {
  position: absolute;
  bottom: 0; right: 0;
  width: 18px; height: 18px;
  cursor: se-resize;
  z-index: 10;
}
.ck-resize::after {
  content: '';
  position: absolute;
  bottom: 4px; right: 4px;
  width: 7px; height: 7px;
  border-right: 2px solid rgba(212,165,116,0.45);
  border-bottom: 2px solid rgba(212,165,116,0.45);
}

/* ── Modal Dock ── */
.ck-dock {
  position: fixed;
  bottom: 92px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 8px;
  pointer-events: auto;
  z-index: 2147483615;
}
.ck-dock-chip {
  display: flex; align-items: center; gap: 6px;
  height: 32px;
  padding: 0 11px;
  background: rgba(26, 26, 26, 0.92);
  border: 1px solid rgba(212, 165, 116, 0.32);
  border-radius: 20px;
  color: #e8e4dc;
  font-size: 12px; font-weight: 500;
  cursor: pointer;
  transition: background 150ms ease, box-shadow 150ms ease;
  box-shadow: 0 2px 10px rgba(0,0,0,0.5);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  white-space: nowrap;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
}
.ck-dock-chip:hover { background: rgba(45,45,45,0.95); box-shadow: 0 2px 14px rgba(212,165,116,0.15); }
.ck-dock-chip-icon { color: #d4a574; display: flex; align-items: center; }
`;

  // ── Tool definitions ───────────────────────────────────────────────────
  const TOOLS = [
    { id: 'terminal', label: 'Terminal',  icon: SVG.terminal, url: `${BRIDGE}/panel/terminal` },
    { id: 'kg',       label: 'Knowledge', icon: SVG.kg,       url: `${BRIDGE}/panel/kg`       },
    { id: 'ambient',  label: 'Ambient',   icon: SVG.ambient,  url: `${BRIDGE}/panel/ambient`  },
    { id: 'meeting',  label: 'Meeting',   icon: SVG.meeting,  url: `${BRIDGE}/panel/meeting`  },
  ];

  // ── FloatModal ─────────────────────────────────────────────────────────
  class FloatModal {
    constructor(id, title, iconSvg, url, manager) {
      this.id = id;
      this.title = title;
      this.iconSvg = iconSvg;
      this.url = url;
      this.manager = manager;
      this.minimized = false;
      this._drag = null;
      this._resize = null;
      this.el = this._build();
      this._initPosition();
      this._bindDrag();
      this._bindResize();
      this.el.addEventListener('mousedown', () => manager.bringToFront(id));
    }

    _build() {
      const el = document.createElement('div');
      el.className = 'ck-modal';
      el.style.cssText = 'width:480px;height:520px;';
      el.innerHTML = `
        <div class="ck-modal-header">
          <span class="ck-modal-header-icon">${this.iconSvg}</span>
          <span class="ck-modal-title">${this.title}</span>
          <div class="ck-modal-actions">
            <button class="ck-modal-btn" data-act="min"    title="Minimize">${SVG.minimize}</button>
            <button class="ck-modal-btn" data-act="pop"    title="Pop out">${SVG.popout}</button>
            <button class="ck-modal-btn ck-close-btn" data-act="close" title="Close">${SVG.x}</button>
          </div>
        </div>
        <div class="ck-modal-body">
          <iframe src="${this.url}" allow="microphone *" title="${this.title}" loading="lazy"></iframe>
          <div class="ck-resize"></div>
        </div>`;
      el.querySelectorAll('[data-act]').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          const a = btn.dataset.act;
          if (a === 'min')   this.manager.minimize(this.id);
          if (a === 'pop')   this.manager.popOut(this.id);
          if (a === 'close') this.manager.close(this.id);
        });
      });
      return el;
    }

    _initPosition() {
      const vw = window.innerWidth, vh = window.innerHeight;
      this.el.style.left = `${Math.max(8, (vw - 480) / 2)}px`;
      this.el.style.top  = `${Math.max(8, vh * 0.15)}px`;
    }

    _bindDrag() {
      const hdr = this.el.querySelector('.ck-modal-header');
      hdr.addEventListener('mousedown', e => {
        if (e.target.closest('[data-act]')) return;
        const r = this.el.getBoundingClientRect();
        this._drag = { sx: e.clientX, sy: e.clientY, l: r.left, t: r.top };
        e.preventDefault();
      });
      document.addEventListener('mousemove', e => {
        if (!this._drag) return;
        const dx = e.clientX - this._drag.sx, dy = e.clientY - this._drag.sy;
        this.el.style.left = `${Math.max(0, this._drag.l + dx)}px`;
        this.el.style.top  = `${Math.max(0, this._drag.t + dy)}px`;
      });
      document.addEventListener('mouseup', () => { this._drag = null; });
    }

    _bindResize() {
      const rh = this.el.querySelector('.ck-resize');
      rh.addEventListener('mousedown', e => {
        const r = this.el.getBoundingClientRect();
        this._resize = { sx: e.clientX, sy: e.clientY, w: r.width, h: r.height };
        e.preventDefault(); e.stopPropagation();
      });
      document.addEventListener('mousemove', e => {
        if (!this._resize) return;
        const dw = e.clientX - this._resize.sx, dh = e.clientY - this._resize.sy;
        this.el.style.width  = `${Math.max(320, this._resize.w + dw)}px`;
        this.el.style.height = `${Math.max(260, this._resize.h + dh)}px`;
      });
      document.addEventListener('mouseup', () => { this._resize = null; });
    }

    minimize() {
      this.minimized = true;
      this.el.classList.add('ck-minimizing');
      setTimeout(() => { this.el.style.display = 'none'; this.el.classList.remove('ck-minimizing'); }, 200);
    }

    restore() {
      this.minimized = false;
      this.el.style.display = 'flex';
      this.el.style.animation = 'none';
      void this.el.offsetHeight;
      this.el.style.animation = '';
    }

    animateOut(cb) {
      this.el.classList.add('ck-minimizing');
      setTimeout(cb, 200);
    }
  }

  // ── ModalManager ────────────────────────────────────────────────────────
  class ModalManager {
    constructor(host, dock) {
      this.host = host;
      this.dock = dock;
      this.modals = new Map();
      this._topZ = 2147483610;
    }

    open(tool) {
      // Meeting still uses a standalone bridge window (no native panel yet).
      if (tool.id === 'meeting') {
        window.open(`${BRIDGE}/panel/meeting`, 'ck-meeting',
          'width=580,height=640,menubar=no,toolbar=no,location=no,resizable=yes');
        return;
      }
      // All other panels: ask the service worker to open/focus chrome://chakra/#<panel>.
      chrome.runtime.sendMessage({ type: 'ck-open-panel', panel: tool.id });
    }

    close(id) {
      const m = this.modals.get(id);
      if (!m) return;
      m.animateOut(() => { m.el.remove(); this.modals.delete(id); this.dock.render(this.modals); });
    }

    minimize(id) {
      const m = this.modals.get(id);
      if (!m) return;
      m.minimize();
      this.dock.render(this.modals);
    }

    restore(id) {
      const m = this.modals.get(id);
      if (!m) return;
      m.restore();
      this.dock.render(this.modals);
      this.bringToFront(id);
    }

    popOut(id) {
      const m = this.modals.get(id);
      if (!m) return;
      window.open(`${BRIDGE}/panel/${id}`, `ck-${id}`, 'width=580,height=640,menubar=no,toolbar=no,location=no');
      m.el.remove();
      this.modals.delete(id);
      this.dock.render(this.modals);
    }

    bringToFront(id) {
      this._topZ++;
      const m = this.modals.get(id);
      if (m) m.el.style.zIndex = this._topZ;
    }
  }

  // ── ModalDock ──────────────────────────────────────────────────────────
  class ModalDock {
    constructor(host) {
      this.el = document.createElement('div');
      this.el.className = 'ck-dock';
      host.appendChild(this.el);
      this._manager = null;
    }

    setManager(m) { this._manager = m; }

    render(modalsMap) {
      this.el.innerHTML = '';
      for (const [id, modal] of modalsMap) {
        if (!modal.minimized) continue;
        const chip = document.createElement('button');
        chip.className = 'ck-dock-chip';
        chip.innerHTML = `<span class="ck-dock-chip-icon">${modal.iconSvg}</span><span>${modal.title}</span>`;
        chip.addEventListener('click', () => this._manager && this._manager.restore(id));
        this.el.appendChild(chip);
      }
    }
  }

  // ── RadialHub ──────────────────────────────────────────────────────────
  class RadialHub {
    constructor(host, manager) {
      this.manager = manager;
      this.isOpen = false;
      this.wrap = document.createElement('div');
      this.wrap.className = 'ck-hub-wrap';
      this.wrap.innerHTML = `
        ${TOOLS.map(t => `
          <div class="ck-hub-item" data-id="${t.id}">
            <button class="ck-item-btn" title="${t.label}">${t.icon}</button>
            <span class="ck-item-label">${t.label}</span>
          </div>`).join('')}
        <button class="ck-hub-btn" title="Chakra Tools">
          <span class="ck-hub-icon ck-hub-icon-open">${SVG.wheel}</span>
          <span class="ck-hub-icon ck-hub-icon-close">${SVG.close}</span>
        </button>`;

      host.appendChild(this.wrap);

      this.wrap.querySelector('.ck-hub-btn').addEventListener('click', e => {
        e.stopPropagation();
        this.toggle();
      });

      this.wrap.querySelectorAll('.ck-hub-item').forEach(item => {
        item.addEventListener('click', () => {
          const tool = TOOLS.find(t => t.id === item.dataset.id);
          if (tool) { this._close(); manager.open(tool); }
        });
      });

      document.addEventListener('keydown', e => { if (e.key === 'Escape') this._close(); });
    }

    toggle() { this.isOpen ? this._close() : this._open(); }

    _open() {
      this.isOpen = true;
      this.wrap.classList.add('open');
    }

    _close() {
      if (!this.isOpen) return;
      this.isOpen = false;
      this.wrap.classList.remove('open');
    }
  }

  // ── Bootstrap ──────────────────────────────────────────────────────────
  // Inject CSS
  const style = document.createElement('style');
  style.id = 'ck-styles';
  style.textContent = CSS;
  (document.head || document.documentElement).appendChild(style);

  // Create host
  const host = document.createElement('div');
  host.id = 'ck-host';
  document.body.appendChild(host);

  // Wire up components
  const dock    = new ModalDock(host);
  const manager = new ModalManager(host, dock);
  dock.setManager(manager);
  const hub     = new RadialHub(host, manager);

  window.__chakraOverlay = { hub, manager, dock };
})();
