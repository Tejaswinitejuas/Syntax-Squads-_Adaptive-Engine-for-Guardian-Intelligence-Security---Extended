// ============================================================
// network.js — Animated network topology canvas (Network view)
// ============================================================

let networkAnimFrame;

function renderNetworkCanvas() {
  const canvas = document.getElementById('network-canvas');
  if (!canvas) return;

  // Cancel any existing animation loop
  if (networkAnimFrame) cancelAnimationFrame(networkAnimFrame);

  const ctx  = canvas.getContext('2d');
  const dpr  = window.devicePixelRatio || 1;
  const W    = canvas.offsetWidth;
  const H    = 400;

  canvas.width  = W * dpr;
  canvas.height = H * dpr;
  ctx.scale(dpr, dpr);

  // Node type definitions
  const NODE_TYPES   = ['server', 'endpoint', 'firewall', 'database', 'router', 'cloud'];
  const NODE_COLORS  = { server:'#1a7fc4', endpoint:'#00e676', firewall:'#ff7700', database:'#9c6bff', router:'#00e5ff', cloud:'#ffb300' };
  const NODE_ICONS   = { server:'S', endpoint:'E', firewall:'F', database:'D', router:'R', cloud:'C' };

  // Generate nodes
  const nodes = Array.from({ length: 18 }, (_, i) => ({
    id:      i,
    x:       randInt(60, W - 60),
    y:       randInt(40, H - 40),
    type:    randomItem(NODE_TYPES),
    label:   `${randomItem(NODE_TYPES).toUpperCase()}-${String(i).padStart(2, '0')}`,
    anomaly: Math.random() < 0.12,
    vx:      (Math.random() - 0.5) * 0.3,
    vy:      (Math.random() - 0.5) * 0.3,
  }));

  // Central firewall node (fixed)
  nodes[0] = { ...nodes[0], x: W / 2, y: H / 2, type: 'firewall', label: 'CORE-FW', anomaly: false, vx: 0, vy: 0 };

  // Generate edges (hub-and-spoke + random cross-links)
  const edges = [];
  for (let i = 1; i < nodes.length; i++) {
    edges.push([0, i]);
    if (i > 3 && Math.random() < 0.3) {
      edges.push([i, randInt(1, i - 1)]);
    }
  }

  let t = 0;

  function drawFrame() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#040f1e';
    ctx.fillRect(0, 0, W, H);

    t += 0.01;

    // Move non-core nodes
    nodes.forEach(n => {
      if (n.id === 0) return;
      n.x += n.vx;
      n.y += n.vy;
      if (n.x < 40 || n.x > W - 40) n.vx *= -1;
      if (n.y < 30 || n.y > H - 30) n.vy *= -1;
    });

    // Draw edges
    edges.forEach(([a, b]) => {
      const na = nodes[a], nb = nodes[b];
      const isAnomaly = na.anomaly || nb.anomaly;

      ctx.beginPath();
      ctx.moveTo(na.x, na.y);
      ctx.lineTo(nb.x, nb.y);
      ctx.strokeStyle = isAnomaly ? 'rgba(255,59,59,0.25)' : 'rgba(0,229,255,0.08)';
      ctx.lineWidth   = isAnomaly ? 1.5 : 0.8;
      ctx.stroke();

      // Packet dot animation
      if (Math.random() < 0.02) {
        const pct = (Math.sin(t * 2 + a + b) + 1) / 2;
        const px  = na.x + (nb.x - na.x) * pct;
        const py  = na.y + (nb.y - na.y) * pct;
        ctx.beginPath();
        ctx.arc(px, py, 2, 0, Math.PI * 2);
        ctx.fillStyle = isAnomaly ? '#ff3b3b' : '#00e5ff';
        ctx.fill();
      }
    });

    // Draw nodes
    nodes.forEach(n => {
      const color  = n.anomaly ? '#ff3b3b' : NODE_COLORS[n.type];
      const radius = n.id === 0 ? 18 : 12;

      // Anomaly pulse ring
      if (n.anomaly) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, radius + 6 + Math.sin(t * 3) * 3, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,59,59,0.3)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Node fill
      ctx.beginPath();
      ctx.arc(n.x, n.y, radius, 0, Math.PI * 2);
      ctx.fillStyle   = color + '22';
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth   = n.id === 0 ? 2 : 1.5;
      ctx.stroke();

      // Node icon letter
      ctx.fillStyle  = color;
      ctx.font       = `bold ${n.id === 0 ? 10 : 8}px 'Share Tech Mono'`;
      ctx.textAlign  = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(NODE_ICONS[n.type], n.x, n.y);

      // Node label
      ctx.fillStyle  = n.anomaly ? '#ff3b3b' : '#3a6080';
      ctx.font       = '7px Share Tech Mono';
      ctx.fillText(n.label, n.x, n.y + radius + 9);
    });

    networkAnimFrame = requestAnimationFrame(drawFrame);
  }

  drawFrame();
}
