// ============================================================
// ui.js — Navigation, views, rendering, threat detail modal
// ============================================================

// ---- Navigation ----

function switchView(id) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('view-' + id).classList.add('active');

  const navMap = { dashboard: 0, threats: 1, network: 2, response: 3, intel: 4 };
  const navBtns = document.querySelectorAll('.nav-btn');
  if (navMap[id] !== undefined) navBtns[navMap[id]].classList.add('active');

  if (id === 'network')  renderNetworkCanvas();
  if (id === 'threats')  { renderThreatsTable(); renderThreatCharts(); }
  if (id === 'response') renderPlaybooks();
  if (id === 'intel')    { renderCVE(); renderActors(); renderPredictiveChart(); }
}

function highlightNav(el) {
  document.querySelectorAll('.sidebar-item').forEach(i => i.classList.remove('active'));
  el.classList.add('active');
}

// ---- DateTime ----

function updateDateTime() {
  const now = new Date();
  document.getElementById('date-line').textContent = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  document.getElementById('time-line').textContent = now.toLocaleTimeString('en-GB') + ' UTC';
}

// ---- Ticker ----

function buildTicker() {
  const ticker = document.getElementById('ticker');
  const doubled = [...TICKER_ITEMS, ...TICKER_ITEMS];
  ticker.innerHTML = doubled.map(t =>
    `<div class="ticker-item"><div class="ticker-dot" style="background:${t.color}"></div>${t.text}</div>`
  ).join('');
}

// ---- Helpers ----

function severityColor(s) {
  return { critical: '#ff3b3b', high: '#ff7700', medium: '#ffb300', low: '#00e676' }[s] || '#7ab0d4';
}

function statusTag(s) {
  const map = {
    active:    '<span class="tag tag-active">ACTIVE</span>',
    analyzing: '<span class="tag tag-analyzing">ANALYZING</span>',
    blocked:   '<span class="tag tag-blocked">BLOCKED</span>',
    mitigated: '<span class="tag tag-mitigated">MITIGATED</span>',
  };
  return map[s] || '';
}

// ---- Live threat feed ----

function renderFeed() {
  const feed = document.getElementById('threat-feed');
  if (!feed) return;
  feed.innerHTML = threats.slice(0, 8).map(t => `
    <div class="threat-item" onclick="openThreatDetail('${t.id}')">
      <div class="threat-sev sev-${t.severity}"></div>
      <div class="threat-body">
        <div class="threat-title">${t.type}</div>
        <div class="threat-meta">
          <span>📡 ${t.sourceIP}</span>
          <span>🎯 ${t.target}</span>
          <span>🌐 ${t.country}</span>
        </div>
      </div>
      <div class="threat-actions">
        ${statusTag(t.status)}
        <span style="font-family:var(--font-mono);font-size:9px;color:var(--text-muted)">${t.confidence}% conf</span>
      </div>
    </div>
  `).join('');
}

// ---- System log terminal ----

let logLines = [];

function addLog() {
  const entry = randomItem(LOG_MESSAGES);
  const now   = new Date();
  const time  = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  logLines.push({ time, level: entry[0], msg: entry[1] });
  if (logLines.length > 30) logLines.shift();

  const terminal = document.getElementById('log-terminal');
  if (!terminal) return;
  terminal.innerHTML = logLines.map(l =>
    `<div class="log-line">
      <span class="log-time">${l.time}</span>
      <span class="log-level ${l.level}">[${l.level}]</span>
      <span class="log-msg">${l.msg}</span>
    </div>`
  ).join('');
  terminal.scrollTop = terminal.scrollHeight;
}

// ---- Threats table ----

function renderThreatsTable() {
  const tbody = document.getElementById('threats-tbody');
  if (!tbody) return;
  tbody.innerHTML = threats.map(t => {
    const sc = severityColor(t.severity);
    return `
      <tr onclick="openThreatDetail('${t.id}')" style="cursor:pointer">
        <td><span style="color:${sc};font-weight:600;font-family:var(--font-mono);font-size:11px;text-transform:uppercase">${t.severity}</span></td>
        <td style="font-family:var(--font-head);font-weight:600;color:var(--text-primary)">${t.type}</td>
        <td style="font-family:var(--font-mono);font-size:11px">${t.sourceIP} <span style="color:var(--text-muted)">(${t.country})</span></td>
        <td style="font-family:var(--font-mono);font-size:11px;color:var(--accent-cyan)">${t.target}</td>
        <td>
          <div class="cvss-bar">
            <div class="cvss-fill" style="width:${t.confidence}px;max-width:80px;background:${sc};"></div>
            <span style="font-family:var(--font-mono);font-size:10px">${t.confidence}%</span>
          </div>
        </td>
        <td>${statusTag(t.status)}</td>
        <td><button class="run-btn" onclick="event.stopPropagation();blockThreat('${t.id}')">BLOCK</button></td>
      </tr>
    `;
  }).join('');
}

function blockThreat(id) {
  const t = threats.find(x => x.id === id);
  if (t) t.status = 'blocked';
  renderThreatsTable();
  renderFeed();
  addAIMessage('ai', `✅ Threat **${id}** (${t?.type}) has been auto-blocked. IP ${t?.sourceIP} quarantined. Network isolation rules propagated to all edge nodes.`);
}

// ---- Threat charts + geo ----

function renderThreatCharts() {
  renderThreatCategoryChart();

  const geos = [
    { country: 'China',       flag: '🇨🇳', count: 312, pct: 28 },
    { country: 'Russia',      flag: '🇷🇺', count: 241, pct: 22 },
    { country: 'North Korea', flag: '🇰🇵', count: 187, pct: 17 },
    { country: 'Brazil',      flag: '🇧🇷', count: 134, pct: 12 },
    { country: 'Iran',        flag: '🇮🇷', count: 98,  pct: 9  },
    { country: 'Nigeria',     flag: '🇳🇬', count: 72,  pct: 7  },
  ];

  const geoEl = document.getElementById('geo-list');
  if (geoEl && !geoEl.children.length) {
    geoEl.innerHTML = geos.map(g => `
      <div style="display:flex;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid var(--border);">
        <span style="font-size:16px">${g.flag}</span>
        <span style="font-family:var(--font-head);font-size:13px;font-weight:600;flex:1;color:var(--text-primary)">${g.country}</span>
        <span style="font-family:var(--font-mono);font-size:11px;color:var(--threat-crit)">${g.count} attacks</span>
        <div style="width:60px;background:var(--bg-panel);height:4px;border-radius:2px;">
          <div style="width:${g.pct}%;height:100%;background:var(--threat-crit);border-radius:2px;opacity:0.7"></div>
        </div>
      </div>
    `).join('');
  }
}

// ---- Playbooks ----

function renderPlaybooks() {
  const list = document.getElementById('playbook-list');
  if (!list || list.children.length > 0) return;

  const sevColors = { critical: '#ff3b3b', high: '#ff7700', medium: '#ffb300' };
  list.innerHTML = PLAYBOOKS.map(p => `
    <div class="playbook-item">
      <div class="playbook-icon" style="background:${sevColors[p.severity]}15;border:1px solid ${sevColors[p.severity]}33">
        ${p.icon}
      </div>
      <div class="playbook-info">
        <div class="playbook-name">${p.name}</div>
        <div class="playbook-desc">${p.desc}</div>
        <div style="margin-top:4px;display:flex;gap:8px">
          <span style="font-family:var(--font-mono);font-size:9px;color:${sevColors[p.severity]};border:1px solid ${sevColors[p.severity]}44;background:${sevColors[p.severity]}10;padding:2px 6px;border-radius:3px">${p.severity.toUpperCase()}</span>
          ${p.auto ? '<span style="font-family:var(--font-mono);font-size:9px;color:var(--accent-green);border:1px solid rgba(0,230,118,0.3);background:rgba(0,230,118,0.07);padding:2px 6px;border-radius:3px">AUTO</span>' : ''}
          <span style="font-family:var(--font-mono);font-size:9px;color:var(--text-muted)">ETA: ${p.time}</span>
        </div>
      </div>
      <div class="playbook-meta">
        <span style="font-family:var(--font-mono);font-size:10px;color:var(--text-muted)">${p.id}</span>
        <button class="run-btn" onclick="runPlaybook('${p.id}','${p.name}')">▶ EXECUTE</button>
      </div>
    </div>
  `).join('');

  const ops = document.getElementById('active-ops');
  if (ops) ops.innerHTML = `
    <div style="padding:12px;background:var(--bg-panel);border:1px solid rgba(0,230,118,0.2);border-radius:8px;display:flex;align-items:center;gap:14px">
      <div style="width:8px;height:8px;border-radius:50%;background:var(--accent-green);box-shadow:0 0 8px rgba(0,230,118,0.5);animation:blink 1s ease-in-out infinite"></div>
      <div>
        <div style="font-family:var(--font-head);font-size:13px;font-weight:600;color:var(--accent-green)">PB-001 · DDoS Mitigation — ACTIVE</div>
        <div style="font-family:var(--font-mono);font-size:10px;color:var(--text-muted);margin-top:2px">Scrubbing 8.4 Gbps · 47 IPs blocked · Started 14 min ago</div>
      </div>
      <div style="margin-left:auto">
        <div class="scan-bar-wrap" style="width:120px"><div class="scan-bar-fill" style="width:72%"></div></div>
        <div style="font-family:var(--font-mono);font-size:9px;color:var(--text-muted);margin-top:3px;text-align:right">72% mitigated</div>
      </div>
    </div>
  `;
}

function runPlaybook(id, name) {
  const pb = PLAYBOOKS.find(p => p.id === id);
  addAIMessage('ai', `⚡ Executing playbook **${id}: ${name}**...\n\nInitializing automated response sequence. Coordinating across firewall, IDS, and endpoint agents. Estimated completion: ${pb?.time || '60s'}.\n\nI'll notify you when the operation completes and provide a post-incident summary.`);
  switchView('response');
}

// ---- CVE tracker ----

function renderCVE() {
  const tbody = document.getElementById('cve-tbody');
  if (!tbody || tbody.children.length > 0) return;

  const cvssColor = v => v >= 9 ? '#ff3b3b' : v >= 7 ? '#ff7700' : '#ffb300';
  tbody.innerHTML = CVE_DATA.map(c => `
    <tr>
      <td style="font-family:var(--font-mono);font-size:11px;color:var(--accent-cyan)">${c.id}</td>
      <td style="font-size:12px;color:var(--text-secondary)">${c.desc}</td>
      <td>
        <div class="cvss-bar">
          <div class="cvss-fill" style="width:${c.cvss * 8}px;background:${cvssColor(c.cvss)};"></div>
          <span style="font-family:var(--font-mono);font-size:11px;color:${cvssColor(c.cvss)}">${c.cvss}</span>
        </div>
      </td>
      <td>${c.status === 'ACTIVE' ? '<span class="tag tag-active">ACTIVE</span>' : c.status === 'PATCHED' ? '<span class="tag tag-blocked">PATCHED</span>' : '<span class="tag tag-mitigated">MITIGATED</span>'}</td>
    </tr>
  `).join('');
}

// ---- Threat actor profiles ----

function renderActors() {
  const el = document.getElementById('actor-profiles');
  if (!el || el.children.length > 0) return;

  el.innerHTML = ACTORS.map(a => `
    <div style="background:var(--bg-panel);border:1px solid var(--border);border-radius:8px;padding:12px;display:flex;gap:12px;align-items:flex-start">
      <div style="width:36px;height:36px;border-radius:6px;background:rgba(255,59,59,0.1);border:1px solid rgba(255,59,59,0.3);display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0">🎭</div>
      <div style="flex:1">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
          <span style="font-family:var(--font-head);font-size:14px;font-weight:600;color:var(--text-primary)">${a.name}</span>
          ${a.active ? '<span class="tag tag-active">ACTIVE</span>' : '<span class="tag tag-mitigated">DORMANT</span>'}
        </div>
        <div style="font-family:var(--font-mono);font-size:10px;color:var(--text-muted);display:flex;gap:12px;flex-wrap:wrap">
          <span>🌐 ${a.origin}</span><span>🏷 ${a.type}</span><span>🎯 ${a.targets}</span>
        </div>
        <div style="font-size:11px;color:var(--text-secondary);margin-top:5px">${a.ttps}</div>
      </div>
    </div>
  `).join('');
}

// ---- Threat detail modal ----

function openThreatDetail(id) {
  const t  = threats.find(x => x.id === id);
  if (!t) return;
  const sc = severityColor(t.severity);

  document.getElementById('detail-content').innerHTML = `
    <div style="margin-bottom:16px">
      <div style="font-family:var(--font-mono);font-size:10px;color:var(--text-muted);margin-bottom:6px">${t.id} · ${t.timestamp.toLocaleString()}</div>
      <div style="font-family:var(--font-head);font-size:22px;font-weight:700;color:var(--text-primary)">${t.type}</div>
      <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
        <span style="color:${sc};font-family:var(--font-mono);font-size:11px;border:1px solid ${sc}44;background:${sc}11;padding:3px 8px;border-radius:3px;text-transform:uppercase">${t.severity}</span>
        ${statusTag(t.status)}
        <span style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted)">Confidence: ${t.confidence}%</span>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px">
      <div style="background:var(--bg-panel);border:1px solid var(--border);border-radius:6px;padding:12px">
        <div style="font-family:var(--font-mono);font-size:9px;color:var(--text-muted);margin-bottom:4px">SOURCE IP</div>
        <div style="font-family:var(--font-mono);font-size:13px;color:var(--threat-crit)">${t.sourceIP}</div>
        <div style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted);margin-top:2px">Country: ${t.country}</div>
      </div>
      <div style="background:var(--bg-panel);border:1px solid var(--border);border-radius:6px;padding:12px">
        <div style="font-family:var(--font-mono);font-size:9px;color:var(--text-muted);margin-bottom:4px">TARGET</div>
        <div style="font-family:var(--font-mono);font-size:13px;color:var(--accent-cyan)">${t.target}</div>
        <div style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted);margin-top:2px">Port: ${t.port}</div>
      </div>
    </div>
    <div class="ai-analysis-block">
      <div class="ai-analysis-header">
        <div class="spinner" id="detail-spinner"></div>
        AEGIS AI ANALYSIS
      </div>
      <div id="detail-ai-text" style="font-size:13px;line-height:1.7;color:var(--text-secondary)">Analyzing threat pattern...</div>
    </div>
    <div style="display:flex;gap:8px;margin-top:16px">
      <button class="run-btn" onclick="blockThreat('${t.id}');closeDetailPanel()" style="flex:1;padding:9px">BLOCK THREAT</button>
      <button class="run-btn" onclick="closeDetailPanel()" style="padding:9px;border-color:var(--border);color:var(--text-secondary)">CLOSE</button>
    </div>
  `;

  document.getElementById('detail-overlay').classList.add('open');
  analyzeThreatWithAI(t);
}

function closeDetailPanel() {
  document.getElementById('detail-overlay').classList.remove('open');
}

function closeDetail(e) {
  if (e.target === document.getElementById('detail-overlay')) closeDetailPanel();
}

// ---- Live stat updates ----

function updateLiveStats() {
  const eps = document.getElementById('stat-eps');
  if (eps) eps.textContent = randInt(2400, 3200).toLocaleString();

  if (Math.random() < 0.25) {
    const newThreat = generateThreat();
    threats.unshift(newThreat);
    if (threats.length > 50) threats.pop();

    const badge = document.getElementById('threat-count-badge');
    if (badge) badge.textContent = threats.filter(t => t.status === 'active' || t.status === 'analyzing').length;

    const countEl = document.getElementById('stat-alerts');
    if (countEl) countEl.textContent = threats.filter(t => t.status === 'active').length;

    renderFeed();
  }

  // Update threat level badge
  const critCount = threats.filter(t => t.severity === 'critical' && t.status === 'active').length;
  const badge = document.getElementById('threat-level-badge');
  if (badge) {
    if (critCount > 3) {
      badge.textContent = 'THREAT LEVEL: CRITICAL';
      badge.className   = 'threat-level-badge tl-critical';
    } else if (critCount > 0) {
      badge.textContent = 'THREAT LEVEL: ELEVATED';
      badge.className   = 'threat-level-badge tl-elevated';
    } else {
      badge.textContent = 'THREAT LEVEL: NORMAL';
      badge.className   = 'threat-level-badge tl-normal';
    }
  }
}
