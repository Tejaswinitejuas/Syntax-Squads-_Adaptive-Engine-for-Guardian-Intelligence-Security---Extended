// ============================================================
// threatmap.js — Global animated threat map (Canvas)
// ============================================================

function renderThreatMap() {
  const canvas = document.getElementById('threat-map-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  canvas.width  = canvas.offsetWidth  * 2;
  canvas.height = canvas.offsetHeight * 2;
  ctx.scale(2, 2);

  const W = canvas.offsetWidth  / 2;
  const H = canvas.offsetHeight / 2;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#040f1e';
  ctx.fillRect(0, 0, W, H);

  // Background grid
  ctx.strokeStyle = 'rgba(13,46,72,0.8)';
  ctx.lineWidth = 0.5;
  for (let x = 0; x < W; x += 30) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y < H; y += 20) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  // Attack arc source/target pairs
  const attackPoints = [
    { from: [0.70 * W, 0.30 * H], to: [0.45 * W, 0.45 * H] },
    { from: [0.15 * W, 0.25 * H], to: [0.45 * W, 0.45 * H] },
    { from: [0.80 * W, 0.60 * H], to: [0.45 * W, 0.45 * H] },
    { from: [0.10 * W, 0.55 * H], to: [0.45 * W, 0.45 * H] },
    { from: [0.65 * W, 0.15 * H], to: [0.45 * W, 0.45 * H] },
  ];

  attackPoints.forEach((ap) => {
    const grad = ctx.createLinearGradient(ap.from[0], ap.from[1], ap.to[0], ap.to[1]);
    grad.addColorStop(0, 'rgba(255,59,59,0.8)');
    grad.addColorStop(1, 'rgba(0,229,255,0.1)');

    ctx.beginPath();
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1;

    const cx = (ap.from[0] + ap.to[0]) / 2 + (Math.random() - 0.5) * 40;
    const cy = (ap.from[1] + ap.to[1]) / 2 - 30;
    ctx.moveTo(ap.from[0], ap.from[1]);
    ctx.quadraticCurveTo(cx, cy, ap.to[0], ap.to[1]);
    ctx.stroke();

    // Source dot
    ctx.beginPath();
    ctx.arc(ap.from[0], ap.from[1], 3, 0, Math.PI * 2);
    ctx.fillStyle = '#ff3b3b';
    ctx.fill();

    // Pulse ring
    ctx.beginPath();
    ctx.arc(ap.from[0], ap.from[1], 6, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,59,59,0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  // Target (network core)
  ctx.beginPath();
  ctx.arc(0.45 * W, 0.45 * H, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#00e5ff';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0.45 * W, 0.45 * H, 10, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(0,229,255,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0.45 * W, 0.45 * H, 16, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(0,229,255,0.15)';
  ctx.lineWidth = 1;
  ctx.stroke();
}
