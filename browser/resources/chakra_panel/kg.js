/**
 * Chakra Knowledge Graph Panel
 * Embedded graph visualization inside the chakra side panel.
 * Uses graphology + sigma (bundled locally, no CDN).
 */
class KGPanel {
  constructor() {
    this.sigmaInst = null;
    this.fullGraph = null;
    this.initialized = false;
  }

  onShow() {
    if (!this.initialized) {
      this.initialized = true;
      this.loadGraph();
    }
    if (this.sigmaInst) {
      this.sigmaInst.refresh();
    }
  }

  onHide() {}

  async loadGraph() {
    const emptyMsg = document.getElementById('kg-empty-msg');
    const stats    = document.getElementById('kg-stats');
    emptyMsg.textContent = 'Loading…';
    try {
      const data = await fetch('http://localhost:9223/api/graph-data?limit=300')
        .then(r => r.json());
      if (!data || (!data.domains?.length && !data.pages?.length)) {
        emptyMsg.textContent = 'No browsing data yet — visit some pages first.';
        if (stats) stats.textContent = '0 nodes';
        return;
      }
      this.buildGraph(data);
    } catch {
      emptyMsg.textContent = 'Bridge server not reachable.';
      if (stats) stats.textContent = '';
    }
  }

  buildGraph(data) {
    const g = new graphology.Graph({ multi: false, type: 'undirected' });

    (data.domains || []).forEach(d => {
      const id = `d:${d.domain}`;
      if (g.hasNode(id)) return;
      g.addNode(id, {
        label: d.domain.replace(/^www\./, ''),
        size: Math.min(18, Math.max(6, Math.log2((d.visitCount || 1) + 1) * 3)),
        color: '#7ea8c4', type: 'domain',
      });
    });

    (data.pages || []).forEach(p => {
      const id = `p:${p.url}`;
      if (g.hasNode(id)) return;
      const label = p.title || p.url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40);
      g.addNode(id, {
        label,
        size: Math.min(10, Math.max(4, Math.log2((p.visitCount || 1) + 1) * 2)),
        color: '#d4a574', type: 'page',
      });
      try {
        const dom = new URL(p.url).hostname;
        const domId = `d:${dom}`;
        if (g.hasNode(domId) && !g.hasEdge(id, domId)) {
          g.addEdge(id, domId, { color: 'rgba(212,165,116,0.15)', size: 0.8 });
        }
      } catch {}
    });

    (data.topics || []).slice(0, 60).forEach(t => {
      const id = `t:${t.name || t}`;
      if (g.hasNode(id)) return;
      g.addNode(id, {
        label: t.name || t,
        size: Math.min(12, Math.max(4, (t.count || 1) * 1.5)),
        color: '#8ab4a8', type: 'topic',
      });
    });

    (data.relations || []).forEach(r => {
      try {
        const src = r.fromId, tgt = r.toId;
        if (!src || !tgt || !g.hasNode(src) || !g.hasNode(tgt)) return;
        if (!g.hasEdge(src, tgt)) {
          g.addEdge(src, tgt, { color: 'rgba(255,255,255,0.06)', size: 0.6 });
        }
      } catch {}
    });

    // Circular layout
    const nodeIds = g.nodes();
    const total = nodeIds.length;
    nodeIds.forEach((id, i) => {
      const angle = (2 * Math.PI * i) / total;
      const r = 400 + Math.random() * 200;
      g.setNodeAttribute(id, 'x', Math.cos(angle) * r);
      g.setNodeAttribute(id, 'y', Math.sin(angle) * r);
    });

    const container = document.getElementById('kg-graph-container');
    document.getElementById('kg-empty-msg').textContent = '';

    if (this.sigmaInst) { this.sigmaInst.kill(); this.sigmaInst = null; }

    this.sigmaInst = new Sigma(g, container, {
      defaultNodeType: 'circle',
      renderLabels: true,
      labelFont: '-apple-system, system-ui, sans-serif',
      labelSize: 10,
      labelColor: { attribute: 'color' },
      defaultEdgeType: 'line',
      hideEdgesOnMove: true,
      renderEdgeLabels: false,
      minCameraRatio: 0.05,
      maxCameraRatio: 8,
    });

    this.fullGraph = g;
    const domains = data.domains?.length || 0;
    const pages   = data.pages?.length   || 0;
    const topics  = Math.min(data.topics?.length || 0, 60);
    const stats = document.getElementById('kg-stats');
    if (stats) stats.textContent = `${domains}d · ${pages}p · ${topics}t`;

    const tooltip = document.getElementById('kg-tooltip');
    if (tooltip) {
      this.sigmaInst.on('enterNode', ({ node }) => {
        const attr = g.getNodeAttributes(node);
        tooltip.className = 'kg-tooltip visible';
        tooltip.innerHTML = `<strong>${attr.label}</strong><br><span style="color:var(--muted)">${attr.type}</span>`;
      });
      this.sigmaInst.on('leaveNode', () => { tooltip.className = 'kg-tooltip'; });
    }

    // Search
    const searchEl = document.getElementById('kg-search');
    if (searchEl) {
      searchEl.addEventListener('input', e => {
        if (!this.fullGraph || !this.sigmaInst) return;
        const q = e.target.value.toLowerCase().trim();
        this.fullGraph.forEachNode((id, attr) => {
          const match = !q || attr.label.toLowerCase().includes(q);
          this.fullGraph.setNodeAttribute(id, 'hidden', !match);
        });
        this.sigmaInst.refresh();
      });
    }

    // Refresh button
    const refreshBtn = document.getElementById('kg-refresh-btn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        if (this.sigmaInst) { this.sigmaInst.kill(); this.sigmaInst = null; }
        this.loadGraph();
      });
    }
  }
}
