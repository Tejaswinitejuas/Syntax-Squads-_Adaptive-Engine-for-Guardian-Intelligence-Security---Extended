// ============================================================
// main.js — Application bootstrap and live update intervals
// ============================================================

window.addEventListener('load', () => {

  // Build scrolling ticker
  buildTicker();

  // Render initial threat feed
  renderFeed();

  // Draw global threat map
  renderThreatMap();

  // Initialize dashboard charts
  initDashboardCharts();

  // Pre-populate system log
  for (let i = 0; i < 8; i++) addLog();

  // Set up live intervals
  setInterval(updateDateTime, 1000);   // Clock
  setInterval(addLog, 3500);           // Log entries
  setInterval(updateLiveStats, 4000);  // Threat count / EPS / badges
  setInterval(renderThreatMap, 8000);  // Refresh threat map arcs

  // Initial datetime render
  updateDateTime();
});
