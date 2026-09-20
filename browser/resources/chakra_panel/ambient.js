/**
 * Chakra Ambient Intelligence Panel
 * Shows current page context, topics, domain time, and detected interests.
 */
class AmbientPanel {
  constructor() {
    this.pollTimer = null;
    this.initialized = false;
  }

  onShow() {
    if (!this.initialized) {
      this.initialized = true;
      window.addEventListener('message', e => {
        if (e.data && e.data.type === 'CK_INTERESTS_DATA') {
          this._renderInterests(e.data.interests);
        }
      });
    }
    this.refresh();
    if (!this.pollTimer) {
      this.pollTimer = setInterval(() => this.refresh(), 6000);
    }
  }

  onHide() {
    clearInterval(this.pollTimer);
    this.pollTimer = null;
  }

  async refresh() {
    const BRIDGE = 'http://localhost:9223';
    try {
      const status = await fetch(`${BRIDGE}/status`).then(r => r.json()).catch(() => null);
      const url = status && status.url ? status.url : '';

      let ctx = null;
      if (url && url !== 'about:blank') {
        ctx = await fetch(`${BRIDGE}/page-context?url=${encodeURIComponent(url)}`).then(r => r.json()).catch(() => null);
      }

      this._renderPage(status, ctx);
      this._renderTopics(ctx);
      this._renderDomains(ctx);
    } catch {
      const pb = document.getElementById('amb-page-body');
      if (pb) pb.innerHTML = '<div class="amb-empty">Bridge server not running</div>';
    }
  }

  _renderPage(status, ctx) {
    const body = document.getElementById('amb-page-body');
    if (!body) return;
    if (!status || !status.url || status.url === 'about:blank' || status.url === '') {
      body.innerHTML = '<div class="amb-empty">No active page</div>';
      return;
    }
    const vc   = ctx && ctx.visitCount ? ctx.visitCount : 0;
    const dur  = ctx && ctx.duration   ? Math.round(ctx.duration / 60) : 0;
    const date = ctx && ctx.lastVisited ? new Date(ctx.lastVisited).toLocaleDateString() : '';
    const title = (status.title || 'Untitled').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const url   = status.url.replace(/</g, '&lt;');
    body.innerHTML = `
      <div class="amb-page-title">${title}</div>
      <div class="amb-page-url">${url}</div>
      <div class="amb-page-stats">
        <span class="amb-stat-chip"><span class="amb-stat-val">${vc}</span> visit${vc !== 1 ? 's' : ''}</span>
        ${dur ? `<span class="amb-stat-chip"><span class="amb-stat-val">${dur}</span> min</span>` : ''}
        ${date ? `<span class="amb-stat-chip">Last: <span class="amb-stat-val">${date}</span></span>` : ''}
      </div>`;
  }

  _renderTopics(ctx) {
    const body = document.getElementById('amb-topics-body');
    if (!body) return;
    const topics = ctx && ctx.topics ? ctx.topics : [];
    if (!topics.length) { body.innerHTML = '<div class="amb-empty">No topics detected</div>'; return; }
    body.innerHTML = `<div class="amb-topics-row">${topics.map(t => `<span class="amb-topic-pill">${String(t).replace(/</g, '&lt;')}</span>`).join('')}</div>`;
  }

  _renderDomains(ctx) {
    const body = document.getElementById('amb-domain-body');
    if (!body) return;
    const dv = ctx && ctx.domainVisits   ? Object.entries(ctx.domainVisits)   : [];
    const dd = ctx && ctx.domainDuration ? Object.entries(ctx.domainDuration) : [];
    if (!dv.length && !dd.length) { body.innerHTML = '<div class="amb-empty">No data yet</div>'; return; }

    const map = {};
    dv.forEach(([d, v]) => { map[d] = map[d] || {}; map[d].visits = v; });
    dd.forEach(([d, t]) => { map[d] = map[d] || {}; map[d].duration = t; });
    const sorted = Object.entries(map).sort((a, b) => (b[1].duration || 0) - (a[1].duration || 0)).slice(0, 8);
    const maxDur = sorted.reduce((m, [, v]) => Math.max(m, v.duration || 0), 1);

    body.innerHTML = sorted.map(([domain, v]) => {
      const pct   = Math.round(((v.duration || 0) / maxDur) * 100);
      const mins  = v.duration ? Math.round(v.duration / 60) : 0;
      const label = domain.replace(/^www\./, '').replace(/</g, '&lt;');
      return `<div class="amb-domain-row">
        <span class="amb-domain-name" title="${domain}">${label}</span>
        <div class="amb-domain-bar-wrap"><div class="amb-domain-bar" style="width:${pct}%"></div></div>
        <span class="amb-domain-time">${mins}m</span>
      </div>`;
    }).join('');
  }

  _renderInterests(interests) {
    const body = document.getElementById('amb-interests-body');
    if (!body) return;
    if (!interests || !interests.length) {
      body.innerHTML = '<div class="amb-empty">Browsing more will reveal interests</div>';
      return;
    }
    body.innerHTML = interests.slice(0, 8).map(item => {
      const pct  = Math.round((item.strength || 0.5) * 100);
      const name = (item.name || String(item)).replace(/</g, '&lt;');
      return `<div class="amb-interest-row">
        <span class="amb-interest-name">${name}</span>
        <div class="amb-interest-strength-wrap">
          <div class="amb-interest-strength" style="width:${pct}%"></div>
        </div>
      </div>`;
    }).join('');
  }
}
