export async function loadDashboard() {
  const el = document.getElementById('page-dashboard');
  el.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card primary">
        <div class="stat-label">Total Users</div>
        <div class="stat-value" id="sv-users">0</div>
      </div>
      <div class="stat-card success">
        <div class="stat-label">Posts Today</div>
        <div class="stat-value" id="sv-posts">0</div>
      </div>
      <div class="stat-card warning">
        <div class="stat-label">Pending Reports</div>
        <div class="stat-value" id="sv-reports">0</div>
      </div>
      <div class="stat-card danger">
        <div class="stat-label">Banned Users</div>
        <div class="stat-value" id="sv-banned">0</div>
      </div>
    </div>
    <div class="chart-card">
      <div class="chart-title">Activity (Last 7 Days)</div>
      <canvas id="activity-chart" height="200"></canvas>
    </div>
    <div class="card">
      <div class="card-header"><span class="card-title">Recent Reports</span></div>
      <div class="table-wrap" id="recent-reports"></div>
    </div>
  `;
}
