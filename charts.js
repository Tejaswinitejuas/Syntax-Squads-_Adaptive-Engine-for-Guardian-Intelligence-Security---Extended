// ============================================================
// charts.js — Chart.js initializations and renderers
// Dashboard charts, threat category, predictive model
// ============================================================

let attackVectorChart, severityTrendChart, threatCategoryChart, predictiveChart;

// ---- Dashboard charts ----

function initDashboardCharts() {
  const avCtx = document.getElementById('attack-vector-chart');
  if (!avCtx || attackVectorChart) return;

  attackVectorChart = new Chart(avCtx, {
    type: 'bar',
    data: {
      labels: ['SQL Inj', 'DDoS', 'Brute Force', 'XSS', 'Phishing', 'Zero-Day', 'APT'],
      datasets: [{
        label: 'Count',
        data: [38, 22, 31, 15, 19, 8, 9],
        backgroundColor: ['#ff3b3b','#ff7700','#ffb300','#1a7fc4','#9c6bff','#00e5ff','#00e676'],
        borderWidth: 0,
        borderRadius: 3,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: {
          grid: { color: 'rgba(13,46,72,0.6)', lineWidth: 0.5 },
          ticks: { color: '#3a6080', font: { family: 'Share Tech Mono', size: 10 } }
        },
        y: {
          grid: { color: 'rgba(13,46,72,0.6)', lineWidth: 0.5 },
          ticks: { color: '#3a6080', font: { family: 'Share Tech Mono', size: 10 } }
        }
      }
    }
  });

  const stCtx = document.getElementById('severity-trend-chart');
  if (!stCtx || severityTrendChart) return;

  const hours = Array.from({ length: 24 }, (_, i) => `${i}:00`);

  severityTrendChart = new Chart(stCtx, {
    type: 'line',
    data: {
      labels: hours,
      datasets: [
        {
          label: 'Critical',
          data: Array.from({ length: 24 }, () => randInt(0, 8)),
          borderColor: '#ff3b3b',
          backgroundColor: 'rgba(255,59,59,0.08)',
          tension: 0.4, fill: true, borderWidth: 1.5, pointRadius: 0
        },
        {
          label: 'High',
          data: Array.from({ length: 24 }, () => randInt(2, 15)),
          borderColor: '#ff7700',
          backgroundColor: 'rgba(255,119,0,0.06)',
          tension: 0.4, fill: true, borderWidth: 1.5, pointRadius: 0
        },
        {
          label: 'Medium',
          data: Array.from({ length: 24 }, () => randInt(5, 25)),
          borderColor: '#ffb300',
          backgroundColor: 'rgba(255,179,0,0.04)',
          tension: 0.4, fill: true, borderWidth: 1.5, pointRadius: 0
        },
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: {
          grid: { color: 'rgba(13,46,72,0.5)', lineWidth: 0.5 },
          ticks: { color: '#3a6080', font: { family: 'Share Tech Mono', size: 9 }, maxTicksLimit: 8 }
        },
        y: {
          grid: { color: 'rgba(13,46,72,0.5)', lineWidth: 0.5 },
          ticks: { color: '#3a6080', font: { family: 'Share Tech Mono', size: 9 } }
        }
      }
    }
  });
}

// ---- Threat category doughnut (Threats view) ----

function renderThreatCategoryChart() {
  const ctx = document.getElementById('threat-category-chart');
  if (!ctx || threatCategoryChart) return;

  threatCategoryChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Intrusion', 'Malware', 'DDoS', 'Phishing', 'Insider', 'Zero-Day'],
      datasets: [{
        data: [28, 22, 18, 16, 10, 6],
        backgroundColor: ['#ff3b3b','#ff7700','#1a7fc4','#9c6bff','#ffb300','#00e5ff'],
        borderWidth: 0,
        hoverOffset: 4,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '65%',
      plugins: { legend: { display: false } },
    }
  });
}

// ---- Predictive ML chart (Intel view) ----

function renderPredictiveChart() {
  const ctx = document.getElementById('predictive-chart');
  if (!ctx || predictiveChart) return;

  const hours  = Array.from({ length: 48 }, (_, i) => i < 24 ? `-${24 - i}h` : `+${i - 24}h`);
  const actual = Array.from({ length: 24 }, () => randInt(5, 40));
  const predicted = [
    ...actual.slice(-4),
    ...Array.from({ length: 28 }, (_, i) => {
      const trend = actual[actual.length - 1];
      return Math.max(0, Math.round(trend + (Math.random() - 0.4) * 10 + i * 0.3));
    })
  ];

  predictiveChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: hours,
      datasets: [
        {
          label: 'Historical',
          data: [...actual, ...Array(24).fill(null)],
          borderColor: '#1a7fc4',
          borderWidth: 1.5,
          tension: 0.4,
          pointRadius: 0
        },
        {
          label: 'Predicted',
          data: [...Array(20).fill(null), ...predicted],
          borderColor: '#9c6bff',
          borderDash: [4, 4],
          borderWidth: 1.5,
          tension: 0.4,
          pointRadius: 0,
          backgroundColor: 'rgba(156,107,255,0.05)',
          fill: true
        },
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: {
          grid: { color: 'rgba(13,46,72,0.5)' },
          ticks: { color: '#3a6080', font: { family: 'Share Tech Mono', size: 9 }, maxTicksLimit: 10 }
        },
        y: {
          grid: { color: 'rgba(13,46,72,0.5)' },
          ticks: { color: '#3a6080', font: { family: 'Share Tech Mono', size: 9 } }
        }
      }
    }
  });
}
