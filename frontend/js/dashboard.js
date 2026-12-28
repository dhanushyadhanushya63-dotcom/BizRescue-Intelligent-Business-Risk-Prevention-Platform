/* =========================================================
   BizRescue — Interactive Dashboard Controller
   Full SPA Views • Count-up KPIs • Charts • 5x5 Matrix
   CRUD Modals • Action Tracker Kanban • Live Simulator
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {
  // Ensure user session (smooth demo fallback if opened directly)
  let session = BizStore.getSession();
  if (!session) {
    session = { ...BizStore.DEMO_USER };
    BizStore.setSession(session);
    BizUI.showToast({
      title: 'Demo Owner Mode',
      message: 'Viewing Apex Retail & Supply Co. sample data.',
      severity: 'brand'
    });
  }

  let state = BizStore.loadState();
  let currentView = 'overview';
  let trendFilter = 'all';
  let riskFilter = 'all';
  let matrixFilter = null; // { l, i }
  let inventoryFilter = 'all';
  let inventoryCategoryFilter = 'all';
  let inventorySortBy = 'days';
  let invoiceFilter = 'all';
  let actionSeverityFilter = 'all';
  let actionModuleFilter = 'all';
  let actionOwnerFilter = 'all';
  let actionSortBy = 'due';
  let searchQuery = '';

  // Hydrate user profile chip
  const initials = (session.name || 'BR')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  document.getElementById('userAvatar').textContent = initials;
  document.getElementById('userName').textContent = session.name;
  document.getElementById('userBiz').textContent = session.businessName;

  // Sidebar & Mobile Drawer
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  const closeDrawer = () => {
    sidebar.classList.remove('is-open');
    overlay.classList.remove('is-open');
  };
  document.getElementById('mobileDrawerBtn')?.addEventListener('click', () => {
    sidebar.classList.add('is-open');
    overlay.classList.add('is-open');
  });
  overlay?.addEventListener('click', closeDrawer);

  document.querySelectorAll('#sidebarNav .side-link').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchView(btn.dataset.view);
      closeDrawer();
    });
  });

  // Logout
  document.getElementById('logoutBtn')?.addEventListener('click', () => {
    BizStore.logout();
    window.location.href = 'login.html';
  });

  // Search + Keyboard Shortcuts (Ctrl+K focus, Esc close, Alt+1..9 views, ? help)
  const searchInput = document.getElementById('globalSearch');
  const shortcutViews = ['overview', 'alerts', 'actions', 'suppliers', 'inventory', 'finance', 'sales', 'simulator', 'reports'];

  function openShortcutsModal() {
    const rows = [
      ['Ctrl K / ⌘ K', 'Focus global workspace search'],
      ['Esc', 'Close active modal or notifications drawer'],
      ['Alt + 1', 'Open Overview'],
      ['Alt + 2', 'Open Alerts & Risk Register'],
      ['Alt + 3', 'Open Action Tracker (Kanban)'],
      ['Alt + 4', 'Open Supplier Risk'],
      ['Alt + 5', 'Open Inventory Risk'],
      ['Alt + 6', 'Open Finance & Payments'],
      ['Alt + 7', 'Open Sales Risk'],
      ['Alt + 8', 'Open Risk Simulator'],
      ['Alt + 9', 'Open Reports & Audit Log'],
      ['?', 'Open this shortcuts guide']
    ];
    openModal('Keyboard Shortcuts', `
      <div class="table-wrap">
        <table class="data-table">
          <tbody>
            ${rows.map(([k, desc]) => `
              <tr>
                <td style="width:140px;"><kbd class="search-kbd" style="position:static;transform:none;display:inline-block;">${k}</kbd></td>
                <td>${desc}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-primary btn-sm" id="closeShortcutsOk">Got it</button>
      </div>
    `);
    document.getElementById('closeShortcutsOk')?.addEventListener('click', closeModal);
  }

  document.getElementById('shortcutsHelpBtn')?.addEventListener('click', openShortcutsModal);

  searchInput?.addEventListener('input', (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    renderView();
  });
  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select';

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      searchInput?.focus();
    } else if (e.key === 'Escape') {
      closeModal();
      notifDrawer?.classList.remove('is-open');
    } else if (e.altKey && !e.ctrlKey && !e.metaKey && /^[1-9]$/.test(e.key)) {
      e.preventDefault();
      const targetView = shortcutViews[Number(e.key) - 1];
      if (targetView) switchView(targetView);
    } else if (!typing && e.key === '?') {
      e.preventDefault();
      openShortcutsModal();
    }
  });

  // Notification Bell Drawer
  const notifDrawer = document.getElementById('notifDrawer');
  document.getElementById('notifBellBtn')?.addEventListener('click', () => {
    renderNotifDrawer();
    notifDrawer.classList.toggle('is-open');
  });
  document.getElementById('closeNotifBtn')?.addEventListener('click', () => {
    notifDrawer.classList.remove('is-open');
  });
  document.addEventListener('click', (e) => {
    if (notifDrawer.classList.contains('is-open') &&
        !notifDrawer.contains(e.target) &&
        !e.target.closest('#notifBellBtn')) {
      notifDrawer.classList.remove('is-open');
    }
  });

  // Test Live Alert Toast Button
  const sampleAlerts = [
    { title: 'Critical Supplier Alert', message: 'MetroPack delayed shipment #MP-882 (40% late rate).', severity: 'critical' },
    { title: 'Low Stock Warning', message: 'Thermal Labels dropped to 3 days of warehouse cover.', severity: 'high' },
    { title: 'Invoice Overdue', message: 'Southern Foods ₹2,12,000 is now 22 days past due.', severity: 'medium' },
    { title: 'Action Resolved', message: 'Madurai depot received 40 replacement receipt rolls.', severity: 'low' }
  ];
  let sampleIdx = 0;
  document.getElementById('simulateAlertBtn')?.addEventListener('click', () => {
    const pick = sampleAlerts[sampleIdx % sampleAlerts.length];
    sampleIdx++;
    BizUI.showToast(pick);
  });

  // Modal helpers
  const appModal = document.getElementById('appModal');
  const appModalTitle = document.getElementById('appModalTitle');
  const appModalBody = document.getElementById('appModalBody');
  function openModal(title, html) {
    appModalTitle.textContent = title;
    appModalBody.innerHTML = html;
    appModal.classList.add('is-open');
  }
  function closeModal() {
    appModal.classList.remove('is-open');
  }
  document.getElementById('appModalClose')?.addEventListener('click', closeModal);
  appModal?.addEventListener('click', (e) => {
    if (e.target === appModal) closeModal();
  });

  function updateGlobalBadges() {
    const kpi = BizStore.computeKPIs(state);
    const critBadge = document.getElementById('navCritBadge');
    const notifCount = document.getElementById('notifCount');
    if (critBadge) {
      critBadge.textContent = kpi.critical;
      critBadge.style.display = kpi.critical > 0 ? 'inline-block' : 'none';
    }
    if (notifCount) {
      notifCount.textContent = kpi.critical;
      notifCount.style.display = kpi.critical > 0 ? 'grid' : 'none';
    }
  }

  function renderNotifDrawer() {
    const list = document.getElementById('notifDrawerList');
    const topRisks = state.risks
      .filter((r) => r.status !== 'resolved')
      .sort((a, b) => (b.likelihood * b.impact) - (a.likelihood * a.impact))
      .slice(0, 6);

    list.innerHTML = topRisks.map((r) => {
      const score = r.likelihood * r.impact;
      const sev = BizStore.getRiskSeverity(score);
      return `
        <div class="alert-item">
          <div class="alert-item-bar ${sev.level}"></div>
          <div class="alert-item-body">
            <strong>${BizUI.escapeHtml(r.title)}</strong>
            <p>${BizUI.escapeHtml(r.reason)}</p>
            <div class="alert-item-meta">
              <span class="badge badge-${sev.level}">${sev.label} (${score})</span>
              <span>${r.time}</span>
            </div>
          </div>
        </div>`;
    }).join('') || `<div class="empty-state">All clear! No open alerts.</div>`;
  }

  const viewTitles = {
    overview: 'Overview',
    alerts: 'Alerts & Risk Register',
    actions: 'Risk Action Tracker',
    suppliers: 'Supplier Risk',
    inventory: 'Inventory Risk',
    finance: 'Finance & Payments',
    sales: 'Sales Risk',
    simulator: 'Risk Simulator',
    reports: 'Reports & Audit Log',
    settings: 'Workspace Settings'
  };

  function switchView(view) {
    currentView = view;
    matrixFilter = null;
    document.querySelectorAll('#sidebarNav .side-link').forEach((b) => {
      const active = b.dataset.view === view;
      b.classList.toggle('is-active', active);
      if (active) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    document.getElementById('pageHeading').textContent = viewTitles[view] || 'Overview';
    renderView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderView() {
    updateGlobalBadges();
    const container = document.getElementById('viewContainer');
    const map = {
      overview: renderOverview,
      alerts: renderAlerts,
      actions: renderActions,
      suppliers: renderSuppliers,
      inventory: renderInventory,
      finance: renderFinance,
      sales: renderSales,
      simulator: renderSimulator,
      reports: renderReports,
      settings: renderSettings
    };
    (map[currentView] || renderOverview)(container);
  }

  // =========================================================
  // 1. OVERVIEW VIEW
  // =========================================================
  function renderOverview(root) {
    const kpi = BizStore.computeKPIs(state);
    const gaugeSev = kpi.riskIndex >= 68 ? 'critical' : kpi.riskIndex >= 48 ? 'high' : kpi.riskIndex >= 28 ? 'medium' : 'low';
    const gaugeColor = `var(--risk-${gaugeSev})`;
    const circumference = 2 * Math.PI * 82;
    const targetOffset = circumference - (kpi.riskIndex / 100) * circumference;

    const recentAlerts = state.risks
      .filter((r) => r.status !== 'resolved')
      .sort((a, b) => (b.likelihood * b.impact) - (a.likelihood * a.impact))
      .slice(0, 4);

    const openActions = state.actions.filter((a) => a.status !== 'resolved').slice(0, 4);

    root.innerHTML = `
      <div class="view-panel">
        <div class="welcome-banner">
          <div>
            <h2>Good morning, ${BizUI.escapeHtml(session.name.split(' ')[0])}</h2>
            <p style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:4px;">
              <span>${BizUI.escapeHtml(session.businessName)}</span>
              <span class="live-ekg-pill" title="Live rule-based monitoring engine">
                <svg class="ekg-svg" width="44" height="14" viewBox="0 0 60 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M0 10h12l5-7 7 13 6-10 4 4h26"/>
                </svg>
                Scanning Live
              </span>
            </p>
          </div>
          <div class="banner-actions">
            <button class="btn btn-secondary" data-jump="simulator">Open Simulator</button>
            <button class="btn btn-primary" id="ovAddActionBtn">+ Assign Action</button>
          </div>
        </div>

        <!-- KPI Cards with animated SVG sparklines -->
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Active Risks</span>
              <span class="kpi-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg>
              </span>
            </div>
            <div class="kpi-value-row">
              <div class="kpi-value" id="kpiActive">0</div>
              <svg class="kpi-spark" viewBox="0 0 78 28" aria-hidden="true">
                <path d="M2 20 L16 14 L30 18 L44 9 L58 6 L76 11" style="stroke:var(--brand);" />
              </svg>
            </div>
            <div class="kpi-meta"><span class="delta-good">↓ 3 vs Nov</span> • Tracked across 5 modules</div>
          </div>

          <div class="kpi-card is-critical ${kpi.critical > 0 ? 'has-alerts' : ''}">
            <div class="kpi-top">
              <span class="kpi-label">Critical Warnings</span>
              <span class="kpi-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4m0 4h.01"/></svg>
              </span>
            </div>
            <div class="kpi-value-row">
              <div class="kpi-value" id="kpiCritical" style="color:var(--risk-critical);">00</div>
              <svg class="kpi-spark" viewBox="0 0 78 28" aria-hidden="true">
                <path d="M2 23 L16 17 L30 22 L44 13 L58 5 L76 10" style="stroke:var(--risk-critical);" />
              </svg>
            </div>
            <div class="kpi-meta"><span class="delta-up">Score 17–25</span> • Immediate review needed</div>
          </div>

          <div class="kpi-card is-high">
            <div class="kpi-top">
              <span class="kpi-label">Low Stock SKUs</span>
              <span class="kpi-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m7.5 4.27 9 5.15M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/></svg>
              </span>
            </div>
            <div class="kpi-value-row">
              <div class="kpi-value" id="kpiLowStock" style="color:var(--risk-high);">00</div>
              <svg class="kpi-spark" viewBox="0 0 78 28" aria-hidden="true">
                <path d="M2 10 L16 12 L30 15 L44 18 L58 20 L76 23" style="stroke:var(--risk-high);" />
              </svg>
            </div>
            <div class="kpi-meta">Below safe reorder buffer</div>
          </div>

          <div class="kpi-card is-medium">
            <div class="kpi-top">
              <span class="kpi-label">Overdue Invoices</span>
              <span class="kpi-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/></svg>
              </span>
            </div>
            <div class="kpi-value-row">
              <div class="kpi-value" id="kpiOverdue" style="color:var(--risk-medium);">0</div>
              <svg class="kpi-spark" viewBox="0 0 78 28" aria-hidden="true">
                <path d="M2 18 L16 14 L30 12 L44 16 L58 10 L76 13" style="stroke:var(--risk-medium);" />
              </svg>
            </div>
            <div class="kpi-meta">${BizUI.formatINR(kpi.overdueAmount)} pending collection</div>
          </div>
        </div>

        <!-- Trend Chart + Smooth Risk Gauge -->
        <div class="grid-2-1">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Risk Trend • Last 6 Months</h3>
                <p class="card-subtitle">Hover bars for exact monthly counts</p>
              </div>
              <div class="filter-pills" id="trendFilterPills">
                <button class="pill-btn ${trendFilter === 'all' ? 'is-active' : ''}" data-tf="all">All</button>
                <button class="pill-btn ${trendFilter === 'critical' ? 'is-active' : ''}" data-tf="critical">Critical</button>
                <button class="pill-btn ${trendFilter === 'resolved' ? 'is-active' : ''}" data-tf="resolved">Resolved</button>
              </div>
            </div>
            <div class="bar-chart-wrap" id="trendChart"></div>
            <div class="chart-legend">
              <span><span class="legend-dot" style="background:var(--brand);"></span>${trendFilter === 'resolved' ? 'Resolved Actions' : trendFilter === 'critical' ? 'Critical Risks' : 'Total Risks Detected'}</span>
              ${trendFilter === 'all' ? '<span><span class="legend-dot" style="background:var(--risk-critical);"></span>Critical Subset</span>' : ''}
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Overall Risk Score</h3>
                <p class="card-subtitle">Composite live index across modules</p>
              </div>
              <span class="badge badge-${gaugeSev}">${gaugeSev.toUpperCase()}</span>
            </div>
            <div class="gauge-wrap">
              <div class="gauge-container">
                <svg class="gauge-svg" viewBox="0 0 200 200">
                  <circle class="gauge-bg" cx="100" cy="100" r="82" />
                  <circle class="gauge-arc" id="overviewGaugeArc" cx="100" cy="100" r="82"
                    stroke-dasharray="${circumference}"
                    stroke-dashoffset="${circumference}"
                    style="stroke:${gaugeColor};" />
                </svg>
                <div class="gauge-center-text">
                  <div class="gauge-score" id="overviewGaugeNum">0</div>
                  <div class="gauge-max">out of 100</div>
                </div>
              </div>
              <p style="font-size:0.82rem;color:var(--text-muted);max-width:250px;">
                Resolving your ${kpi.critical} critical alerts and urgent low stock items lowers this index significantly.
              </p>
              <button class="btn btn-secondary btn-sm" data-jump="alerts">Inspect Top Drivers →</button>
            </div>
          </div>
        </div>

        <!-- Heatmap Matrix + Recent Alerts -->
        <div class="grid-1-1">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">5×5 Risk Heatmap (Likelihood × Impact)</h3>
                <p class="card-subtitle">Click any highlighted cell to filter matching risks</p>
              </div>
            </div>
            <div class="matrix-wrap">
              <div class="matrix-y-label">Likelihood (1 → 5)</div>
              <div class="risk-matrix" id="riskMatrix"></div>
              <div class="matrix-x-label">Impact (1 → 5)</div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Recent Priority Alerts</h3>
                <p class="card-subtitle">Highest-scoring open signals right now</p>
              </div>
              <button class="btn btn-ghost btn-sm" data-jump="alerts">View all</button>
            </div>
            <div class="alert-list">
              ${recentAlerts.map((r) => {
                const sc = r.likelihood * r.impact;
                const sv = BizStore.getRiskSeverity(sc);
                return `
                  <div class="alert-item">
                    <div class="alert-item-bar ${sv.level}"></div>
                    <div class="alert-item-body">
                      <strong>${BizUI.escapeHtml(r.title)}</strong>
                      <p>${BizUI.escapeHtml(r.reason)}</p>
                      <div class="alert-item-meta">
                        <span class="badge badge-${sv.level}">${sv.label} • ${sc}</span>
                        <span>${r.category}</span>
                        <span>• ${r.time}</span>
                      </div>
                    </div>
                  </div>`;
              }).join('')}
            </div>
          </div>
        </div>

        <!-- Quick Action Tracker Preview -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Active Mitigation Actions</h3>
              <p class="card-subtitle">Assign owners and keep warnings moving to resolution</p>
            </div>
            <button class="btn btn-ghost btn-sm" data-jump="actions">Open Kanban Board →</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Module</th>
                  <th>Owner</th>
                  <th>Due Date</th>
                  <th>Priority</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${openActions.map((a) => `
                  <tr>
                    <td><strong style="color:var(--text);">${BizUI.escapeHtml(a.title)}</strong></td>
                    <td>${BizUI.escapeHtml(a.module)}</td>
                    <td>${BizUI.escapeHtml(a.owner)}</td>
                    <td>${BizUI.escapeHtml(a.dueDate)}</td>
                    <td><span class="badge badge-${a.severity}">${a.severity}</span></td>
                    <td><span class="badge badge-neutral">${a.status === 'in_progress' ? 'In Progress' : 'Open'}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    // Animate KPI count-up
    BizUI.animateCount(document.getElementById('kpiActive'), kpi.activeRisks, { duration: 750 });
    BizUI.animateCount(document.getElementById('kpiCritical'), kpi.critical, { duration: 750, padZero: true });
    BizUI.animateCount(document.getElementById('kpiLowStock'), kpi.lowStock, { duration: 750, padZero: true });
    BizUI.animateCount(document.getElementById('kpiOverdue'), kpi.overdueCount, { duration: 750 });

    // Animate Circular Gauge
    requestAnimationFrame(() => {
      const arc = document.getElementById('overviewGaugeArc');
      if (arc) arc.style.strokeDashoffset = targetOffset;
    });
    BizUI.animateCount(document.getElementById('overviewGaugeNum'), kpi.riskIndex, { duration: 850 });

    // Render Animated Trend Bars
    renderTrendBars();

    // Filter pills
    root.querySelectorAll('#trendFilterPills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        trendFilter = btn.dataset.tf;
        root.querySelectorAll('#trendFilterPills .pill-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
        renderTrendBars();
      });
    });

    // Render 5x5 Matrix
    const matrixEl = document.getElementById('riskMatrix');
    let cells = '';
    let idx = 0;
    for (let l = 5; l >= 1; l--) {
      for (let i = 1; i <= 5; i++) {
        const score = l * i;
        const sev = BizStore.getRiskSeverity(score);
        const count = state.risks.filter((r) => r.status !== 'resolved' && r.likelihood === l && r.impact === i).length;
        cells += `
          <button type="button" class="matrix-cell m-${sev.level} ${count ? 'has-count' : ''}" data-l="${l}" data-i="${i}"
            style="animation-delay:${idx * 18}ms;"
            title="Likelihood ${l} × Impact ${i} = ${score} (${count} risks)">
            <span>${count ? count : '·'}</span>
            <small>${score}</small>
          </button>`;
        idx++;
      }
    }
    matrixEl.innerHTML = cells;
    matrixEl.querySelectorAll('.matrix-cell').forEach((cell) => {
      cell.addEventListener('click', () => {
        matrixFilter = { l: Number(cell.dataset.l), i: Number(cell.dataset.i) };
        currentView = 'alerts';
        document.querySelectorAll('#sidebarNav .side-link').forEach((b) => b.classList.toggle('is-active', b.dataset.view === 'alerts'));
        document.getElementById('pageHeading').textContent = viewTitles.alerts;
        renderView();
      });
    });

    // Jump buttons
    root.querySelectorAll('[data-jump]').forEach((b) => {
      b.addEventListener('click', () => switchView(b.dataset.jump));
    });

    document.getElementById('ovAddActionBtn')?.addEventListener('click', openAddActionModal);
  }

  function renderTrendBars() {
    const chart = document.getElementById('trendChart');
    if (!chart) return;
    const data = state.monthlyTrend;
    const maxVal = Math.max(...data.map((d) => trendFilter === 'all' ? d.all : d[trendFilter]), 5);

    chart.innerHTML = data.map((d) => {
      const val = trendFilter === 'all' ? d.all : d[trendFilter];
      const pct = Math.max(8, Math.round((val / maxVal) * 86));
      const critPct = Math.max(6, Math.round((d.critical / maxVal) * 86));
      return `
        <div class="bar-col">
          <div class="bar-tooltip">${d.month}: ${val}${trendFilter === 'all' ? ` (${d.critical} crit)` : ''}</div>
          <div class="bar-pair">
            <div class="bar-rect primary" data-h="${pct}%" style="height:4%;"></div>
            ${trendFilter === 'all' ? `<div class="bar-rect danger" data-h="${critPct}%" style="height:4%;"></div>` : ''}
          </div>
          <span class="bar-label">${d.month}</span>
        </div>`;
    }).join('');

    requestAnimationFrame(() => {
      chart.querySelectorAll('.bar-rect').forEach((bar, idx) => {
        setTimeout(() => {
          bar.style.height = bar.dataset.h;
        }, BizUI.prefersReduced() ? 0 : idx * 45);
      });
    });
  }

  // =========================================================
  // 2. ALERTS & RISK REGISTER
  // =========================================================
  function renderAlerts(root) {
    let items = state.risks.slice();
    if (matrixFilter) {
      items = items.filter((r) => r.status !== 'resolved' && r.likelihood === matrixFilter.l && r.impact === matrixFilter.i);
    } else if (riskFilter !== 'all') {
      items = items.filter((r) => BizStore.getRiskSeverity(r.likelihood * r.impact).level === riskFilter && r.status !== 'resolved');
    }
    if (searchQuery) {
      items = items.filter((r) =>
        r.title.toLowerCase().includes(searchQuery) ||
        r.category.toLowerCase().includes(searchQuery) ||
        r.reason.toLowerCase().includes(searchQuery)
      );
    }
    items.sort((a, b) => (b.likelihood * b.impact) - (a.likelihood * a.impact));

    root.innerHTML = `
      <div class="view-panel">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Scored Risk Register (${items.length})</h3>
              <p class="card-subtitle">${matrixFilter ? `Filtered by Heatmap cell L${matrixFilter.l} × I${matrixFilter.i} (score ${matrixFilter.l * matrixFilter.i})` : 'Transparent Likelihood × Impact scoring across every module'}</p>
            </div>
            <div class="filter-pills">
              ${matrixFilter ? `<button class="btn btn-secondary btn-sm" id="clearMatrixBtn">Clear Cell Filter</button>` : ''}
              ${['all', 'critical', 'high', 'medium', 'low'].map((f) => `
                <button class="pill-btn ${!matrixFilter && riskFilter === f ? 'is-active' : ''}" data-rf="${f}">${f[0].toUpperCase() + f.slice(1)}</button>
              `).join('')}
            </div>
          </div>

          <div class="alert-list">
            ${items.map((r) => {
              const score = r.likelihood * r.impact;
              const sev = BizStore.getRiskSeverity(score);
              return `
                <div class="alert-item" style="${r.status === 'resolved' ? 'opacity:0.6;' : ''}">
                  <div class="alert-item-bar ${sev.level}"></div>
                  <div class="alert-item-body">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                      <strong>${BizUI.escapeHtml(r.title)}</strong>
                      <div style="display:flex;align-items:center;gap:6px;">
                        <span class="badge badge-${sev.level}">${sev.label} • ${score} (${r.likelihood}×${r.impact})</span>
                        ${r.status === 'resolved' ? `<span class="badge badge-low">Resolved</span>` : ''}
                      </div>
                    </div>
                    <p style="margin-top:4px;"><strong style="font-size:0.78rem;">Why flagged:</strong> ${BizUI.escapeHtml(r.reason)}</p>
                    <p style="margin-top:2px;color:var(--brand);"><strong style="font-size:0.78rem;">Recommended:</strong> ${BizUI.escapeHtml(r.recommendation)}</p>
                    <div class="alert-item-meta" style="justify-content:space-between;flex-wrap:wrap;">
                      <span>${r.id} • ${r.category} • ${r.time}</span>
                      <div style="display:flex;gap:8px;">
                        ${r.status !== 'resolved' ? `
                          <button class="btn btn-secondary btn-sm" data-assign-risk="${r.id}">Assign Action</button>
                          <button class="btn btn-primary btn-sm" data-resolve-risk="${r.id}">Mark Resolved</button>
                        ` : `
                          <button class="btn btn-ghost btn-sm" data-reopen-risk="${r.id}">Reopen</button>
                        `}
                      </div>
                    </div>
                  </div>
                </div>`;
            }).join('') || `<div class="empty-state">No risks match this filter. Try clearing your filter or search.</div>`}
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-rf]').forEach((b) => {
      b.addEventListener('click', () => {
        matrixFilter = null;
        riskFilter = b.dataset.rf;
        renderAlerts(root);
      });
    });

    document.getElementById('clearMatrixBtn')?.addEventListener('click', () => {
      matrixFilter = null;
      renderAlerts(root);
    });

    root.querySelectorAll('[data-resolve-risk]').forEach((b) => {
      b.addEventListener('click', () => {
        const risk = state.risks.find((x) => x.id === b.dataset.resolveRisk);
        if (!risk) return;
        risk.status = 'resolved';
        BizStore.addAudit(state, session.name, `Resolved risk ${risk.id}: ${risk.title}`, 'action');
        BizUI.showResolveBurst();
        BizUI.showToast({ title: 'Risk Resolved', message: `${risk.id} closed and recorded in audit log.`, severity: 'success' });
        renderView();
      });
    });

    root.querySelectorAll('[data-reopen-risk]').forEach((b) => {
      b.addEventListener('click', () => {
        const risk = state.risks.find((x) => x.id === b.dataset.reopenRisk);
        if (!risk) return;
        risk.status = 'open';
        BizStore.saveState(state);
        renderView();
      });
    });

    root.querySelectorAll('[data-assign-risk]').forEach((b) => {
      b.addEventListener('click', () => {
        const risk = state.risks.find((x) => x.id === b.dataset.assignRisk);
        if (!risk) return;
        openAddActionModal(risk);
      });
    });
  }

  // =========================================================
  // 3. ACTION TRACKER (KANBAN)
  // =========================================================
  function renderActions(root) {
    const cols = [
      { key: 'open', label: 'Open Actions', next: 'in_progress', nextLabel: 'Start →' },
      { key: 'in_progress', label: 'In Progress', next: 'resolved', nextLabel: 'Resolve ✓' },
      { key: 'resolved', label: 'Resolved & Verified', next: 'open', nextLabel: 'Reopen' }
    ];

    const uniqueOwners = Array.from(new Set(state.actions.map((a) => a.owner).filter(Boolean))).sort();
    const totalActs = state.actions.length;
    const resolvedActs = state.actions.filter((a) => a.status === 'resolved').length;
    const inProgActs = state.actions.filter((a) => a.status === 'in_progress').length;
    const overdueActs = state.actions.filter((a) => a.status !== 'resolved' && a.dueDate && Math.ceil((new Date(a.dueDate + 'T23:59:59') - Date.now()) / 86400000) < 0).length;
    const resolvedPct = totalActs ? Math.round((resolvedActs / totalActs) * 100) : 0;
    root.innerHTML = `
      <div class="view-panel">
        <div class="welcome-banner">
          <div>
            <h2>Track every warning to completion</h2>
            <p>Assign an owner, due date, and move actions across stages as risks are mitigated.</p>
          </div>
          <div class="banner-actions">
            <select id="actionOwnerFilter" class="form-control" style="width:auto;padding:8px 12px;font-size:0.84rem;" aria-label="Filter by owner">
              <option value="all">All Owners (${state.actions.length})</option>
              ${uniqueOwners.map((o) => `<option value="${BizUI.escapeHtml(o)}" ${actionOwnerFilter === o ? 'selected' : ''}>${BizUI.escapeHtml(o)} (${state.actions.filter((a) => a.owner === o).length})</option>`).join('')}
            </select>
            <select id="actionModuleFilter" class="form-control" style="width:auto;padding:8px 12px;font-size:0.84rem;" aria-label="Filter by module">
              ${['all', 'Supplier', 'Inventory', 'Payment', 'Finance', 'Sales', 'Simulator'].map((m) => `<option value="${m}" ${actionModuleFilter === m ? 'selected' : ''}>${m === 'all' ? 'All Modules' : m}</option>`).join('')}
            </select>
            <select id="actionSortSelect" class="form-control" style="width:auto;padding:8px 12px;font-size:0.84rem;" aria-label="Sort actions">
              <option value="due" ${actionSortBy === 'due' ? 'selected' : ''}>Sort: Due Soonest</option>
              <option value="severity" ${actionSortBy === 'severity' ? 'selected' : ''}>Sort: Severity</option>
              <option value="owner" ${actionSortBy === 'owner' ? 'selected' : ''}>Sort: Owner A–Z</option>
            </select>
            <button class="btn btn-secondary btn-sm" id="exportActionsCsvBtn" type="button">Export CSV</button>
            <button class="btn btn-primary" id="newActionBtn">+ New Action</button>
          </div>
        </div>

        <div class="card" style="padding:16px 20px;margin-bottom:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:8px;">
            <strong style="font-size:0.90rem;">Resolution Progress: <span style="color:var(--brand);">${resolvedActs} / ${totalActs} completed (${resolvedPct}%)</span></strong>
            <div style="display:flex;gap:8px;flex-wrap:wrap;font-size:0.78rem;">
              <span class="badge badge-neutral">${totalActs - resolvedActs - inProgActs} Open</span>
              <span class="badge badge-brand">${inProgActs} In Progress</span>
              <span class="badge badge-low">${resolvedActs} Resolved</span>
              ${overdueActs > 0 ? `<span class="badge badge-critical">${overdueActs} Overdue</span>` : ''}
            </div>
          </div>
          <div class="progress-track" style="height:10px;">
            <div class="progress-fill" style="width:${resolvedPct}%;background:linear-gradient(90deg,var(--brand),var(--risk-low));"></div>
          </div>
        </div>

        <div class="filter-pills" style="margin-bottom:16px;" id="actionSevPills">
          ${['all', 'critical', 'high', 'medium', 'low'].map((s) => `<button class="pill-btn ${actionSeverityFilter === s ? 'is-active' : ''}" data-asev="${s}">${s === 'all' ? 'All Severities' : s[0].toUpperCase() + s.slice(1)}</button>`).join('')}
        </div>

        <div class="kanban-grid">
          ${cols.map((col) => {
            const sevRank = { critical: 4, high: 3, medium: 2, low: 1 };
            const list = state.actions.filter((a) => {
              if (a.status !== col.key) return false;
              if (actionSeverityFilter !== 'all' && a.severity !== actionSeverityFilter) return false;
              if (actionModuleFilter !== 'all' && a.module !== actionModuleFilter) return false;
              if (actionOwnerFilter !== 'all' && a.owner !== actionOwnerFilter) return false;
              if (searchQuery && !a.title.toLowerCase().includes(searchQuery) && !a.owner.toLowerCase().includes(searchQuery)) return false;
              return true;
            }).sort((a, b) => {
              if (actionSortBy === 'severity') return (sevRank[b.severity] || 0) - (sevRank[a.severity] || 0);
              if (actionSortBy === 'owner') return String(a.owner).localeCompare(String(b.owner));
              return String(a.dueDate || '9999-12-31').localeCompare(String(b.dueDate || '9999-12-31'));
            });
            return `
              <div class="kanban-col" data-drop-col="${col.key}">
                <div class="kanban-head">
                  <h4>${col.label}</h4>
                  <span class="badge badge-neutral">${list.length}</span>
                </div>
                ${list.map((a) => {
                  const diffDays = a.dueDate ? Math.ceil((new Date(a.dueDate + 'T23:59:59') - Date.now()) / 86400000) : 99;
                  const dueBadge = a.status === 'resolved'
                    ? ''
                    : diffDays < 0
                      ? `<span class="badge badge-critical" style="font-size:0.68rem;">Overdue</span>`
                      : diffDays <= 3
                        ? `<span class="badge badge-medium" style="font-size:0.68rem;">Due ${diffDays === 0 ? 'Today' : diffDays + 'd'}</span>`
                        : '';
                  return `
                  <div class="kanban-card" draggable="true" data-drag-id="${a.id}" style="cursor:grab;">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                      <span class="badge badge-${a.severity}">${a.severity}</span>
                      <div style="display:flex;align-items:center;gap:5px;">
                        ${dueBadge}
                        <small>${a.module}</small>
                      </div>
                    </div>
                    <strong>${BizUI.escapeHtml(a.title)}</strong>
                    <small>${BizUI.escapeHtml(a.note || '')}</small>
                    <div class="kanban-foot">
                      <small><strong style="color:var(--text);">${BizUI.escapeHtml(a.owner)}</strong> • Due ${a.dueDate}</small>
                      <div style="display:flex;gap:4px;flex-wrap:wrap;">
                        <button class="btn btn-ghost btn-sm" data-notes-act="${a.id}" style="padding:5px 7px;" title="Activity notes">Notes${(a.comments && a.comments.length) ? ` (${a.comments.length})` : ''}</button>
                        <button class="btn btn-ghost btn-sm" data-edit-act="${a.id}" style="padding:5px 7px;">Edit</button>
                        <button class="btn btn-ghost btn-sm" data-del-act="${a.id}" style="padding:5px 7px;color:var(--risk-critical);" aria-label="Delete ${a.id}">×</button>
                        <button class="btn btn-secondary btn-sm" data-move="${a.id}" data-to="${col.next}">${col.nextLabel}</button>
                      </div>
                    </div>
                  </div>`;
                }).join('') || `<div class="empty-state" style="padding:20px;">No actions in this column.</div>`}
              </div>`;
          }).join('')}
        </div>
      </div>
    `;

    root.querySelectorAll('[data-asev]').forEach((b) => {
      b.addEventListener('click', () => {
        actionSeverityFilter = b.dataset.asev;
        renderActions(root);
      });
    });
    document.getElementById('actionSortSelect')?.addEventListener('change', (e) => {
      actionSortBy = e.target.value;
      renderActions(root);
    });
    document.getElementById('actionOwnerFilter')?.addEventListener('change', (e) => {
      actionOwnerFilter = e.target.value;
      renderActions(root);
    });
    document.getElementById('actionModuleFilter')?.addEventListener('change', (e) => {
      actionModuleFilter = e.target.value;
      renderActions(root);
    });

    document.getElementById('exportActionsCsvBtn')?.addEventListener('click', () => {
      const headers = ['ID', 'Title', 'Module', 'Owner', 'DueDate', 'Severity', 'Status', 'Notes'];
      const lines = [headers.join(',')].concat(state.actions.map((a) => [
        a.id,
        `"${String(a.title).replace(/"/g, '""')}"`,
        a.module,
        `"${String(a.owner).replace(/"/g, '""')}"`,
        a.dueDate,
        a.severity,
        a.status,
        `"${String(a.note || '').replace(/"/g, '""')}"`
      ].join(',')));
      const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'bizrescue-actions.csv';
      link.click();
      URL.revokeObjectURL(url);
      BizUI.showToast({ title: 'Actions Exported', message: 'Downloaded bizrescue-actions.csv.', severity: 'success' });
    });

    document.getElementById('newActionBtn')?.addEventListener('click', () => openAddActionModal());
    root.querySelectorAll('[data-notes-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = state.actions.find((x) => x.id === btn.dataset.notesAct);
        if (!act) return;
        const openNotes = () => {
          const notes = act.comments || [];
          openModal(`Activity Notes • ${act.id}`, `
            <div style="font-size:0.86rem;font-weight:700;margin-bottom:10px;color:var(--text);">${BizUI.escapeHtml(act.title)}</div>
            <div style="max-height:220px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
              ${notes.map((c) => `
                <div style="padding:9px 12px;border-radius:var(--radius-sm);background:var(--bg);border:1px solid var(--border);font-size:0.82rem;">
                  <div style="display:flex;justify-content:space-between;margin-bottom:2px;">
                    <strong>${BizUI.escapeHtml(c.author)}</strong>
                    <small style="color:var(--text-muted);">${c.time}</small>
                  </div>
                  <div style="color:var(--text-secondary);">${BizUI.escapeHtml(c.text)}</div>
                </div>`).join('') || `<div class="empty-state" style="padding:16px;">No activity notes yet. Add an update below.</div>`}
            </div>
            <form id="addActNoteForm" style="display:flex;gap:8px;">
              <input class="form-control" name="text" placeholder="Write a progress update..." required />
              <button type="submit" class="btn btn-primary btn-sm">Post</button>
            </form>
          `);
          document.getElementById('addActNoteForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const text = new FormData(e.target).get('text').trim();
            if (!text) return;
            if (!act.comments) act.comments = [];
            const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            act.comments.unshift({ author: session.name, time, text });
            BizStore.addAudit(state, session.name, `Posted note on ${act.id}`, 'action');
            openNotes();
            renderActions(root);
          });
        };
        openNotes();
      });
    });

    root.querySelectorAll('[data-edit-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = state.actions.find((x) => x.id === btn.dataset.editAct);
        if (!act) return;
        openModal(`Edit Action (${act.id})`, `
          <form id="editActionForm" class="auth-form">
            <div class="form-group">
              <label class="form-label">Action Title</label>
              <input class="form-control" name="title" value="${BizUI.escapeHtml(act.title)}" required />
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label class="form-label">Module</label>
                <select class="form-control" name="module">
                  ${['Supplier', 'Inventory', 'Payment', 'Finance', 'Sales', 'Simulator'].map((m) => `<option ${m === act.module ? 'selected' : ''}>${m}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Severity</label>
                <select class="form-control" name="severity">
                  ${['critical', 'high', 'medium', 'low'].map((s) => `<option value="${s}" ${s === act.severity ? 'selected' : ''}>${s[0].toUpperCase() + s.slice(1)}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label class="form-label">Owner</label>
                <input class="form-control" name="owner" value="${BizUI.escapeHtml(act.owner)}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Due Date</label>
                <input class="form-control" type="date" name="dueDate" value="${act.dueDate}" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Notes</label>
              <textarea class="form-control" name="note" rows="2">${BizUI.escapeHtml(act.note || '')}</textarea>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" id="cancelEditActBtn">Cancel</button>
              <button type="submit" class="btn btn-primary">Save Changes</button>
            </div>
          </form>
        `);
        document.getElementById('cancelEditActBtn')?.addEventListener('click', closeModal);
        document.getElementById('editActionForm')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          act.title = fd.get('title').trim();
          act.module = fd.get('module');
          act.severity = fd.get('severity');
          act.owner = fd.get('owner').trim();
          act.dueDate = fd.get('dueDate');
          act.note = fd.get('note').trim();
          BizStore.addAudit(state, session.name, `Edited action ${act.id} (${act.title})`, 'action');
          closeModal();
          BizUI.showToast({ title: 'Action Updated', message: `Saved changes to ${act.id}.`, severity: 'success' });
          renderActions(root);
        });
      });
    });

    root.querySelectorAll('[data-del-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = state.actions.find((x) => x.id === btn.dataset.delAct);
        if (!act) return;
        openModal('Delete Risk Action?', `
          <p style="font-size:0.90rem;color:var(--text-secondary);margin-bottom:14px;">
            Remove <strong>${BizUI.escapeHtml(act.title)}</strong> (${act.id}) assigned to <strong>${BizUI.escapeHtml(act.owner)}</strong>? This will be recorded in the Audit Trail.
          </p>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="cancelDelActBtn">Cancel</button>
            <button type="button" class="btn btn-danger" id="confirmDelActBtn">Delete Action</button>
          </div>
        `);
        document.getElementById('cancelDelActBtn')?.addEventListener('click', closeModal);
        document.getElementById('confirmDelActBtn')?.addEventListener('click', () => {
          state.actions = state.actions.filter((x) => x.id !== act.id);
          BizStore.addAudit(state, session.name, `Deleted action ${act.id}: ${act.title}`, 'action');
          closeModal();
          BizUI.showToast({ title: 'Action Deleted', message: `${act.id} removed from board.`, severity: 'medium' });
          renderActions(root);
        });
      });
    });

    // HTML5 Drag & Drop across Kanban columns
    let draggedActionId = null;
    root.querySelectorAll('[data-drag-id]').forEach((card) => {
      card.addEventListener('dragstart', (e) => {
        draggedActionId = card.dataset.dragId;
        card.style.opacity = '0.5';
        e.dataTransfer?.setData('text/plain', draggedActionId);
      });
      card.addEventListener('dragend', () => {
        card.style.opacity = '1';
      });
    });
    root.querySelectorAll('[data-drop-col]').forEach((colEl) => {
      colEl.addEventListener('dragover', (e) => {
        e.preventDefault();
        colEl.style.outline = '2px dashed var(--brand)';
        colEl.style.outlineOffset = '-4px';
      });
      colEl.addEventListener('dragleave', () => {
        colEl.style.outline = 'none';
      });
      colEl.addEventListener('drop', (e) => {
        e.preventDefault();
        colEl.style.outline = 'none';
        const id = draggedActionId || e.dataTransfer?.getData('text/plain');
        const targetStatus = colEl.dataset.dropCol;
        const act = state.actions.find((x) => x.id === id);
        if (!act || act.status === targetStatus) return;
        act.status = targetStatus;
        BizStore.addAudit(state, session.name, `Dragged action ${act.id} to ${targetStatus.replace('_', ' ')}`, 'action');
        if (targetStatus === 'resolved') BizUI.showResolveBurst();
        BizUI.showToast({
          title: 'Action Moved',
          message: `"${act.title}" → ${targetStatus.replace('_', ' ')}.`,
          severity: targetStatus === 'resolved' ? 'success' : 'brand'
        });
        renderActions(root);
      });
    });

    root.querySelectorAll('[data-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = state.actions.find((x) => x.id === btn.dataset.move);
        if (!act) return;
        act.status = btn.dataset.to;
        BizStore.addAudit(state, session.name, `Moved action ${act.id} to ${act.status.replace('_', ' ')}`, 'action');
        if (act.status === 'resolved') BizUI.showResolveBurst();
        BizUI.showToast({
          title: 'Action Updated',
          message: `"${act.title}" → ${act.status.replace('_', ' ')}.`,
          severity: act.status === 'resolved' ? 'success' : 'brand'
        });
        renderActions(root);
      });
    });
  }

  function openAddActionModal(fromRisk = null) {
    const defaultTitle = fromRisk ? `Mitigate: ${fromRisk.title}` : '';
    const defaultModule = fromRisk ? fromRisk.category : 'Supplier';
    const defaultSev = fromRisk ? BizStore.getRiskSeverity(fromRisk.likelihood * fromRisk.impact).level : 'high';
    openModal('Assign Risk Action', `
      <form id="modalActionForm" class="auth-form">
        <div class="form-group">
          <label class="form-label">Action Title</label>
          <input class="form-control" name="title" value="${BizUI.escapeHtml(defaultTitle)}" placeholder="e.g. Onboard backup vendor" required />
        </div>
        <div class="form-row-2">
          <div class="form-group">
            <label class="form-label">Module</label>
            <select class="form-control" name="module">
              ${['Supplier', 'Inventory', 'Payment', 'Finance', 'Sales'].map((m) => `<option ${m === defaultModule ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Severity</label>
            <select class="form-control" name="severity">
              ${['critical', 'high', 'medium', 'low'].map((s) => `<option value="${s}" ${s === defaultSev ? 'selected' : ''}>${s[0].toUpperCase() + s.slice(1)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-group">
            <label class="form-label">Assigned Owner</label>
            <input class="form-control" name="owner" placeholder="e.g. Ananya R." required />
          </div>
          <div class="form-group">
            <label class="form-label">Due Date</label>
            <input class="form-control" type="date" name="dueDate" value="2027-01-05" required />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Notes / Context</label>
          <textarea class="form-control" name="note" rows="2" placeholder="Next concrete step...">${fromRisk ? BizUI.escapeHtml(fromRisk.recommendation) : ''}</textarea>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" id="cancelModalBtn">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Action</button>
        </div>
      </form>
    `);

    document.getElementById('cancelModalBtn')?.addEventListener('click', closeModal);
    document.getElementById('modalActionForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const act = {
        id: 'ACT-' + String(state.actions.length + 1).padStart(2, '0'),
        title: fd.get('title').trim(),
        module: fd.get('module'),
        severity: fd.get('severity'),
        owner: fd.get('owner').trim(),
        dueDate: fd.get('dueDate'),
        note: fd.get('note').trim(),
        status: 'open'
      };
      state.actions.unshift(act);
      BizStore.addAudit(state, session.name, `Assigned action ${act.id} to ${act.owner}`, 'action');
      closeModal();
      BizUI.showToast({ title: 'Action Assigned', message: `Task sent to ${act.owner}.`, severity: 'success' });
      renderView();
    });
  }

  // =========================================================
  // 4. SUPPLIERS MODULE
  // =========================================================
  function renderSuppliers(root) {
    const threshold = state.rules.supplierLateThreshold;
    const rows = state.suppliers.filter((s) =>
      !searchQuery || s.name.toLowerCase().includes(searchQuery) || s.category.toLowerCase().includes(searchQuery)
    );

    root.innerHTML = `
      <div class="view-panel">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Supplier Delivery Scorecards</h3>
              <p class="card-subtitle">Rule: Late rate above <strong>${threshold}%</strong> flags supplier for review</p>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <button class="btn btn-secondary" id="importSupCsvBtn" type="button">Import CSV</button>
              <button class="btn btn-primary" id="addSupplierBtn" type="button">+ Add Supplier</button>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Supplier</th>
                  <th>Late Deliveries</th>
                  <th>Late Rate</th>
                  <th>Reliability</th>
                  <th>Dependency</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${rows.map((s) => {
                  const latePct = Math.round((s.lateDeliveries / Math.max(1, s.totalDeliveries)) * 100);
                  const flagged = latePct > threshold;
                  const barColor = flagged ? 'var(--risk-critical)' : latePct > 20 ? 'var(--risk-medium)' : 'var(--risk-low)';
                  const supInit = s.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
                  const supTone = flagged ? 'tone-rose' : latePct > 20 ? 'tone-amber' : '';
                  return `
                    <tr>
                      <td>
                        <div class="entity-cell">
                          <span class="entity-avatar ${supTone}">${supInit}</span>
                          <div>
                            <strong style="color:var(--text);">${BizUI.escapeHtml(s.name)}</strong>
                            <div style="font-size:0.75rem;color:var(--text-muted);">${s.category} • Avg lead ${s.leadDays}d</div>
                          </div>
                        </div>
                      </td>
                      <td>${s.lateDeliveries} / ${s.totalDeliveries}</td>
                      <td><strong style="color:${barColor};">${latePct}%</strong></td>
                      <td>
                        <div class="progress-inline">
                          <div class="progress-track"><div class="progress-fill" style="width:${s.reliability}%;background:${barColor};"></div></div>
                          <span style="font-size:0.80rem;font-weight:600;">${s.reliability}%</span>
                        </div>
                      </td>
                      <td><span class="badge ${s.dependency === 'Critical' ? 'badge-critical' : s.dependency === 'High' ? 'badge-high' : 'badge-neutral'}">${s.dependency}</span></td>
                      <td>${flagged ? `<span class="badge badge-critical"><span class="badge-dot"></span>Review</span>` : `<span class="badge badge-low">Healthy</span>`}</td>
                    </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById('importSupCsvBtn')?.addEventListener('click', () => {
      let parsedRows = [];
      openModal('Import Suppliers from CSV', `
        <div class="auth-form">
          <p style="font-size:0.84rem;color:var(--text-muted);margin:0;">
            Upload a CSV with columns: <code>name,category,dependency,totalDeliveries,lateDeliveries,leadDays</code>.
          </p>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <input type="file" id="supCsvFileInput" accept=".csv,text/csv" class="form-control" style="flex:1;" />
            <button type="button" class="btn btn-ghost btn-sm" id="dlSupSampleBtn">Sample CSV</button>
          </div>
          <div id="supCsvPreview" style="max-height:220px;overflow:auto;border:1px solid var(--border);border-radius:var(--radius-sm);padding:10px;font-size:0.82rem;color:var(--text-muted);">
            Choose a CSV file to preview and score suppliers before importing.
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="cancelCsvBtn">Cancel</button>
            <button type="button" class="btn btn-primary" id="confirmCsvImportBtn" disabled>Import &amp; Score</button>
          </div>
        </div>
      `);

      document.getElementById('cancelCsvBtn')?.addEventListener('click', closeModal);
      document.getElementById('dlSupSampleBtn')?.addEventListener('click', () => {
        const sample = [
          'name,category,dependency,totalDeliveries,lateDeliveries,leadDays',
          'Titan Cargo Movers,Freight,High,12,5,6',
          'PurePack Cartons,Packaging,Medium,20,2,4',
          'RapidLine Couriers,Logistics,Critical,10,4,5'
        ].join('\n');
        const blob = new Blob([sample], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'bizrescue-suppliers-sample.csv';
        a.click();
        URL.revokeObjectURL(url);
      });

      document.getElementById('supCsvFileInput')?.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        const preview = document.getElementById('supCsvPreview');
        const confirmBtn = document.getElementById('confirmCsvImportBtn');
        parsedRows = [];
        if (!file) {
          confirmBtn.disabled = true;
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          const lines = String(reader.result || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
          const dataLines = lines.filter((l, idx) => !(idx === 0 && l.toLowerCase().startsWith('name,')));
          parsedRows = dataLines.map((line) => {
            const parts = line.split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
            const name = parts[0] || '';
            const category = parts[1] || 'General';
            const dependency = ['Low', 'Medium', 'High', 'Critical'].includes(parts[2]) ? parts[2] : 'Medium';
            const totalDeliveries = Math.max(1, Number(parts[3]) || 1);
            const lateDeliveries = Math.min(totalDeliveries, Math.max(0, Number(parts[4]) || 0));
            const leadDays = Math.max(1, Number(parts[5]) || 5);
            const latePct = Math.round((lateDeliveries / totalDeliveries) * 100);
            return { name, category, dependency, totalDeliveries, lateDeliveries, leadDays, latePct };
          }).filter((r) => r.name.length > 0);

          if (!parsedRows.length) {
            preview.innerHTML = `<span style="color:var(--risk-critical);">No valid supplier rows found in this CSV.</span>`;
            confirmBtn.disabled = true;
            return;
          }

          preview.innerHTML = `
            <table class="data-table" style="font-size:0.78rem;">
              <thead><tr><th>Supplier</th><th>Late</th><th>Status</th></tr></thead>
              <tbody>
                ${parsedRows.map((r) => {
                  const flagged = r.latePct > state.rules.supplierLateThreshold;
                  return `<tr>
                    <td><strong>${BizUI.escapeHtml(r.name)}</strong><div style="font-size:0.70rem;color:var(--text-muted);">${BizUI.escapeHtml(r.category)} • ${r.dependency}</div></td>
                    <td>${r.lateDeliveries}/${r.totalDeliveries} (${r.latePct}%)</td>
                    <td>${flagged ? '<span class="badge badge-critical">Review</span>' : '<span class="badge badge-low">Healthy</span>'}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>`;
          confirmBtn.disabled = false;
          confirmBtn.textContent = `Import ${parsedRows.length} Suppliers`;
        };
        reader.readAsText(file);
      });

      document.getElementById('confirmCsvImportBtn')?.addEventListener('click', () => {
        if (!parsedRows.length) return;
        let flaggedCount = 0;
        parsedRows.forEach((r) => {
          state.suppliers.unshift({
            id: 'SUP-' + String(state.suppliers.length + 1).padStart(2, '0'),
            name: r.name,
            category: r.category,
            dependency: r.dependency,
            totalDeliveries: r.totalDeliveries,
            lateDeliveries: r.lateDeliveries,
            reliability: Math.max(0, 100 - r.latePct),
            leadDays: r.leadDays
          });
          if (r.latePct > state.rules.supplierLateThreshold) {
            flaggedCount++;
            state.risks.unshift({
              id: 'RSK-' + String(state.risks.length + 1).padStart(2, '0'),
              title: `${r.name} late delivery rate hit ${r.latePct}%`,
              category: 'Supplier',
              likelihood: r.latePct >= 50 ? 5 : r.latePct >= 35 ? 4 : 3,
              impact: r.dependency === 'Critical' ? 5 : 4,
              reason: `${r.lateDeliveries} late out of ${r.totalDeliveries} total (imported CSV, threshold ${state.rules.supplierLateThreshold}%).`,
              recommendation: 'Review SLA terms and keep backup supplier ready.',
              status: 'open',
              time: 'Just now'
            });
          }
        });
        BizStore.addAudit(state, session.name, `Imported ${parsedRows.length} suppliers via CSV (${flaggedCount} flagged)`, 'system');
        closeModal();
        BizUI.showToast({
          title: flaggedCount ? `CSV Imported • ${flaggedCount} Alert(s)` : 'CSV Import Complete',
          message: `Added ${parsedRows.length} suppliers and ran automated late-rate scoring.`,
          severity: flaggedCount ? 'critical' : 'success'
        });
        renderView();
      });
    });

    document.getElementById('addSupplierBtn')?.addEventListener('click', () => {
      openModal('Add Supplier & Evaluate Risk', `
        <form id="addSupForm" class="auth-form">
          <div class="form-group">
            <label class="form-label">Supplier Name</label>
            <input class="form-control" name="name" placeholder="e.g. Prime Freight Solutions" required />
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Category</label>
              <input class="form-control" name="category" placeholder="Logistics" required />
            </div>
            <div class="form-group">
              <label class="form-label">Dependency</label>
              <select class="form-control" name="dependency">
                <option>Low</option><option>Medium</option><option selected>High</option><option>Critical</option>
              </select>
            </div>
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Total Deliveries</label>
              <input class="form-control" type="number" name="total" min="1" value="10" required />
            </div>
            <div class="form-group">
              <label class="form-label">Late Deliveries</label>
              <input class="form-control" type="number" name="late" min="0" value="4" required />
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="cancelSupBtn">Cancel</button>
            <button type="submit" class="btn btn-primary">Save &amp; Score</button>
          </div>
        </form>
      `);
      document.getElementById('cancelSupBtn')?.addEventListener('click', closeModal);
      document.getElementById('addSupForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const total = Math.max(1, Number(fd.get('total')));
        const late = Math.min(total, Math.max(0, Number(fd.get('late'))));
        const rate = Math.round((late / total) * 100);
        const name = fd.get('name').trim();
        const sup = {
          id: 'SUP-' + String(state.suppliers.length + 1).padStart(2, '0'),
          name,
          category: fd.get('category').trim(),
          dependency: fd.get('dependency'),
          totalDeliveries: total,
          lateDeliveries: late,
          reliability: Math.max(0, 100 - rate),
          leadDays: 5
        };
        state.suppliers.unshift(sup);
        if (rate > state.rules.supplierLateThreshold) {
          const likelihood = rate >= 50 ? 5 : rate >= 35 ? 4 : 3;
          const impact = sup.dependency === 'Critical' ? 5 : 4;
          state.risks.unshift({
            id: 'RSK-' + String(state.risks.length + 1).padStart(2, '0'),
            title: `${name} late delivery rate hit ${rate}%`,
            category: 'Supplier',
            likelihood,
            impact,
            reason: `${late} late out of ${total} total (exceeds ${state.rules.supplierLateThreshold}% threshold).`,
            recommendation: 'Review SLA terms and keep backup supplier ready.',
            status: 'open',
            time: 'Just now'
          });
          BizUI.showToast({ title: 'Risk Alert Triggered', message: `${name} exceeded your ${state.rules.supplierLateThreshold}% late rate threshold.`, severity: 'critical' });
        } else {
          BizUI.showToast({ title: 'Supplier Added', message: `${name} is within healthy SLA limits.`, severity: 'success' });
        }
        BizStore.addAudit(state, session.name, `Added supplier ${name} (${rate}% late rate)`, 'system');
        closeModal();
        renderView();
      });
    });
  }

  // =========================================================
  // 5. INVENTORY MODULE
  // =========================================================
  function renderInventory(root) {
    const invCategories = Array.from(new Set(state.inventory.map((i) => i.category).filter(Boolean))).sort();
    let items = state.inventory.slice();
    if (inventoryFilter === 'low') items = items.filter((i) => i.stock < i.safeLevel);
    if (inventoryFilter === 'excess') items = items.filter((i) => i.stock > i.excessLevel);
    if (inventoryFilter === 'healthy') items = items.filter((i) => i.stock >= i.safeLevel && i.stock <= i.excessLevel);
    if (inventoryCategoryFilter !== 'all') items = items.filter((i) => i.category === inventoryCategoryFilter);
    if (searchQuery) {
      items = items.filter((i) => i.name.toLowerCase().includes(searchQuery) || i.sku.toLowerCase().includes(searchQuery));
    }
    items.sort((a, b) => {
      if (inventorySortBy === 'stock') return a.stock - b.stock;
      if (inventorySortBy === 'cost') return (b.unitCost || 0) - (a.unitCost || 0);
      if (inventorySortBy === 'name') return String(a.name).localeCompare(String(b.name));
      return a.daysLeft - b.daysLeft;
    });

    const invTotalSkus = state.inventory.length;
    const invLowCount = state.inventory.filter((i) => i.stock < i.safeLevel).length;
    const invExcessCount = state.inventory.filter((i) => i.stock > i.excessLevel).length;
    const invExcessVal = state.inventory.filter((i) => i.stock > i.excessLevel).reduce((s, i) => s + ((i.stock - i.excessLevel) * (i.unitCost || 0)), 0);
    const invTotalVal = state.inventory.reduce((s, i) => s + (i.stock * (i.unitCost || 0)), 0);

    root.innerHTML = `
      <div class="view-panel">
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-label">Total SKUs</div>
            <div class="kpi-value">${invTotalSkus}</div>
            <div class="kpi-meta">${invTotalSkus - invLowCount - invExcessCount} healthy buffer</div>
          </div>
          <div class="kpi-card is-high">
            <div class="kpi-label">Low Stock SKUs</div>
            <div class="kpi-value" style="color:var(--risk-high);">${invLowCount}</div>
            <div class="kpi-meta">Below safe reorder point</div>
          </div>
          <div class="kpi-card is-medium">
            <div class="kpi-label">Excess Stock SKUs</div>
            <div class="kpi-value" style="color:var(--risk-medium);">${invExcessCount}</div>
            <div class="kpi-meta">${BizUI.formatINR(invExcessVal)} excess capital tied up</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Stock Valuation</div>
            <div class="kpi-value" style="font-size:1.6rem;">${BizUI.formatINR(invTotalVal)}</div>
            <div class="kpi-meta">Total on-hand cost basis</div>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Inventory Stock Levels</h3>
              <p class="card-subtitle">Monitor low stock reorder signals and excess working capital</p>
            </div>
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;">
              <div class="filter-pills">
                ${['all', 'low', 'excess', 'healthy'].map((f) => `
                  <button class="pill-btn ${inventoryFilter === f ? 'is-active' : ''}" data-if="${f}">${f[0].toUpperCase() + f.slice(1)}</button>
                `).join('')}
              </div>
              <select id="invCategoryFilter" class="form-control" style="width:auto;padding:7px 11px;font-size:0.82rem;" aria-label="Filter inventory by category">
                <option value="all">All Categories</option>
                ${invCategories.map((c) => `<option value="${BizUI.escapeHtml(c)}" ${inventoryCategoryFilter === c ? 'selected' : ''}>${BizUI.escapeHtml(c)} (${state.inventory.filter((i) => i.category === c).length})</option>`).join('')}
              </select>
              <select id="invSortSelect" class="form-control" style="width:auto;padding:7px 11px;font-size:0.82rem;" aria-label="Sort inventory">
                <option value="days" ${inventorySortBy === 'days' ? 'selected' : ''}>Sort: Cover Soonest</option>
                <option value="stock" ${inventorySortBy === 'stock' ? 'selected' : ''}>Sort: Qty Low → High</option>
                <option value="cost" ${inventorySortBy === 'cost' ? 'selected' : ''}>Sort: Unit Cost High</option>
                <option value="name" ${inventorySortBy === 'name' ? 'selected' : ''}>Sort: Name A–Z</option>
              </select>
              <button class="btn btn-secondary btn-sm" id="importInvCsvBtn" type="button">Import CSV</button>
              <button class="btn btn-secondary btn-sm" id="exportInvCsvBtn" type="button">Export CSV</button>
              <button class="btn btn-primary btn-sm" id="addProductBtn" type="button">+ Add Product</button>
            </div>
          </div>

          <div id="bulkRestockBar" style="display:none;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;margin-bottom:12px;border-radius:var(--radius-sm);background:var(--brand-soft);border:1px solid rgba(15,118,110,0.28);font-size:0.85rem;">
            <strong id="bulkRestockSummary" style="color:var(--brand);">0 low-stock SKU(s) selected</strong>
            <button class="btn btn-primary btn-sm" id="bulkRestockBtn" type="button">Restock Selected ✓</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th style="width:34px;"><input type="checkbox" id="selectAllLowStock" aria-label="Select all low stock SKUs" style="accent-color:var(--brand);cursor:pointer;" /></th>
                  <th>SKU / Product</th>
                  <th>On Hand vs Safe</th>
                  <th>Stock Cover</th>
                  <th>Value (₹)</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${items.map((item) => {
                  const isLow = item.stock < item.safeLevel;
                  const isExcess = item.stock > item.excessLevel;
                  const ratio = Math.min(100, Math.round((item.stock / item.safeLevel) * 65));
                  const barCol = isLow ? 'var(--risk-high)' : isExcess ? 'var(--accent)' : 'var(--risk-low)';
                  return `
                    <tr>
                      <td>
                        ${isLow ? `<input type="checkbox" class="inv-low-cb" value="${item.sku}" aria-label="Select ${item.sku}" style="accent-color:var(--brand);cursor:pointer;" />` : ''}
                      </td>
                      <td>
                        <strong style="color:var(--text);">${BizUI.escapeHtml(item.name)}</strong>
                        <div style="font-size:0.75rem;color:var(--text-muted);">${item.sku} • ${item.category}</div>
                      </td>
                      <td>
                        <div class="progress-inline" style="min-width:210px;">
                          <button type="button" class="btn btn-ghost btn-sm" data-step-sku="${item.sku}" data-delta="-5" title="Remove 5 units" style="padding:2px 7px;min-width:26px;">−</button>
                          <div class="progress-track"><div class="progress-fill" style="width:${ratio}%;background:${barCol};"></div></div>
                          <span style="font-size:0.80rem;font-weight:600;white-space:nowrap;">${item.stock} / ${item.safeLevel}</span>
                          <button type="button" class="btn btn-ghost btn-sm" data-step-sku="${item.sku}" data-delta="5" title="Add 5 units" style="padding:2px 7px;min-width:26px;">+</button>
                        </div>
                      </td>
                      <td>${item.daysLeft} days</td>
                      <td><strong style="color:var(--text);">${BizUI.formatINR(item.stock * (item.unitCost || 0))}</strong><div style="font-size:0.70rem;color:var(--text-muted);">${BizUI.formatINR(item.unitCost || 0)}/unit</div></td>
                      <td>
                        ${isLow ? `<span class="badge badge-high">Low Stock</span>` : isExcess ? `<span class="badge badge-medium">Excess</span>` : `<span class="badge badge-low">Healthy</span>`}
                      </td>
                      <td>
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                          <button class="btn btn-ghost btn-sm" data-edit-inv="${item.sku}" style="padding:5px 8px;">Edit</button>
                          <button class="btn btn-ghost btn-sm" data-del-inv="${item.sku}" style="padding:5px 7px;color:var(--risk-critical);" aria-label="Delete ${item.sku}">×</button>
                          ${isLow ? `<button class="btn btn-primary btn-sm" data-reorder="${item.sku}">Restock +${item.safeLevel}</button>` : ''}
                        </div>
                      </td>
                    </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById('importInvCsvBtn')?.addEventListener('click', () => {
      let parsedInv = [];
      openModal('Import Inventory SKUs from CSV', `
        <div class="auth-form">
          <p style="font-size:0.84rem;color:var(--text-muted);margin:0;">
            Columns: <code>sku,name,category,stock,safeLevel,excessLevel,daysLeft,unitCost</code>.
          </p>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <input type="file" id="invCsvFileInput" accept=".csv,text/csv" class="form-control" style="flex:1;" />
            <button type="button" class="btn btn-ghost btn-sm" id="dlInvSampleBtn">Sample CSV</button>
          </div>
          <div id="invCsvPreview" style="max-height:220px;overflow:auto;border:1px solid var(--border);border-radius:var(--radius-sm);padding:10px;font-size:0.82rem;color:var(--text-muted);">
            Select a CSV file to preview and score inventory SKUs before importing.
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="cancelInvCsvBtn">Cancel</button>
            <button type="button" class="btn btn-primary" id="confirmInvCsvBtn" disabled>Import SKUs</button>
          </div>
        </div>
      `);
      document.getElementById('cancelInvCsvBtn')?.addEventListener('click', closeModal);
      document.getElementById('dlInvSampleBtn')?.addEventListener('click', () => {
        const sample = [
          'sku,name,category,stock,safeLevel,excessLevel,daysLeft,unitCost',
          'INV-201,Kraft Shipping Mailer,Packaging,28,100,320,4,45',
          'INV-202,Barcode Ribbon Wax,Hardware,90,40,150,22,260'
        ].join('\n');
        const blob = new Blob([sample], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'bizrescue-inventory-sample.csv';
        a.click();
        URL.revokeObjectURL(url);
      });
      document.getElementById('invCsvFileInput')?.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        const preview = document.getElementById('invCsvPreview');
        const confirmBtn = document.getElementById('confirmInvCsvBtn');
        parsedInv = [];
        if (!file) { confirmBtn.disabled = true; return; }
        const reader = new FileReader();
        reader.onload = () => {
          const lines = String(reader.result || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
          const rows = lines.filter((l, idx) => !(idx === 0 && l.toLowerCase().startsWith('sku,')));
          parsedInv = rows.map((line) => {
            const p = line.split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
            const sku = (p[0] || '').toUpperCase();
            const name = p[1] || '';
            const category = p[2] || 'General';
            const stock = Math.max(0, Number(p[3]) || 0);
            const safeLevel = Math.max(1, Number(p[4]) || 10);
            const excessLevel = Math.max(safeLevel + 1, Number(p[5]) || safeLevel * 3);
            const daysLeft = Math.max(1, Number(p[6]) || 7);
            const unitCost = Math.max(1, Number(p[7]) || 100);
            const status = stock < safeLevel ? 'low' : stock > excessLevel ? 'excess' : 'healthy';
            return { sku, name, category, stock, safeLevel, excessLevel, daysLeft, unitCost, status };
          }).filter((r) => r.sku && r.name);
          if (!parsedInv.length) {
            preview.innerHTML = `<span style="color:var(--risk-critical);">No valid SKU rows found.</span>`;
            confirmBtn.disabled = true;
            return;
          }
          preview.innerHTML = `
            <table class="data-table" style="font-size:0.78rem;">
              <thead><tr><th>SKU</th><th>Stock / Safe</th><th>Status</th></tr></thead>
              <tbody>${parsedInv.map((r) => `<tr><td><strong>${BizUI.escapeHtml(r.sku)}</strong> ${BizUI.escapeHtml(r.name)}</td><td>${r.stock}/${r.safeLevel}</td><td><span class="badge ${r.status === 'low' ? 'badge-high' : r.status === 'excess' ? 'badge-medium' : 'badge-low'}">${r.status}</span></td></tr>`).join('')}</tbody>
            </table>`;
          confirmBtn.disabled = false;
          confirmBtn.textContent = `Import ${parsedInv.length} SKUs`;
        };
        reader.readAsText(file);
      });
      document.getElementById('confirmInvCsvBtn')?.addEventListener('click', () => {
        if (!parsedInv.length) return;
        let lowHits = 0;
        parsedInv.forEach((r) => {
          if (!state.inventory.some((x) => x.sku.toUpperCase() === r.sku)) {
            state.inventory.unshift(r);
            if (r.status === 'low') {
              lowHits++;
              state.risks.unshift({
                id: 'RSK-' + String(state.risks.length + 1).padStart(2, '0'),
                title: `${r.name} below safe buffer (${r.stock}/${r.safeLevel})`,
                category: 'Inventory',
                likelihood: 4,
                impact: r.daysLeft <= 4 ? 4 : 3,
                reason: `Imported CSV shows ${r.daysLeft} days cover left vs safe level ${r.safeLevel}.`,
                recommendation: `Place reorder for at least ${r.safeLevel} units.`,
                status: 'open',
                time: 'Just now'
              });
            }
          }
        });
        BizStore.addAudit(state, session.name, `Imported ${parsedInv.length} inventory SKUs via CSV (${lowHits} low-stock alerts)`, 'system');
        closeModal();
        BizUI.showToast({
          title: lowHits ? `Imported • ${lowHits} Low Stock Alert(s)` : 'Inventory CSV Imported',
          message: `Processed ${parsedInv.length} SKUs from CSV.`,
          severity: lowHits ? 'high' : 'success'
        });
        renderView();
      });
    });

    document.getElementById('exportInvCsvBtn')?.addEventListener('click', () => {
      const headers = ['SKU', 'Name', 'Category', 'Stock', 'SafeLevel', 'ExcessLevel', 'DaysCover', 'UnitCostINR', 'TotalValueINR', 'Status'];
      const lines = [headers.join(',')].concat(state.inventory.map((i) => {
        const status = i.stock < i.safeLevel ? 'low' : i.stock > i.excessLevel ? 'excess' : 'healthy';
        return [
          i.sku,
          `"${String(i.name).replace(/"/g, '""')}"`,
          `"${String(i.category).replace(/"/g, '""')}"`,
          i.stock,
          i.safeLevel,
          i.excessLevel,
          i.daysLeft,
          i.unitCost || 0,
          i.stock * (i.unitCost || 0),
          status
        ].join(',');
      }));
      const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'bizrescue-inventory.csv';
      a.click();
      URL.revokeObjectURL(url);
      BizUI.showToast({ title: 'Inventory Exported', message: 'Downloaded bizrescue-inventory.csv.', severity: 'success' });
    });

    document.getElementById('invSortSelect')?.addEventListener('change', (e) => {
      inventorySortBy = e.target.value;
      renderInventory(root);
    });
    document.getElementById('invCategoryFilter')?.addEventListener('change', (e) => {
      inventoryCategoryFilter = e.target.value;
      renderInventory(root);
    });

    document.getElementById('addProductBtn')?.addEventListener('click', () => {
      const nextSku = 'INV-' + (101 + state.inventory.length);
      openModal('Add Inventory Product & Evaluate Stock', `
        <form id="addProductForm" class="auth-form">
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">SKU Code</label>
              <input class="form-control" name="sku" value="${nextSku}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Category</label>
              <input class="form-control" name="category" placeholder="Packaging" value="Packaging" required />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Product Name</label>
            <input class="form-control" name="name" placeholder="e.g. Heavy Duty Packing Tape" required />
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Stock On Hand</label>
              <input class="form-control" type="number" name="stock" id="invStockInput" min="0" value="35" required />
            </div>
            <div class="form-group">
              <label class="form-label">Safe Minimum Level</label>
              <input class="form-control" type="number" name="safeLevel" id="invSafeInput" min="1" value="100" required />
            </div>
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Excess Threshold</label>
              <input class="form-control" type="number" name="excessLevel" id="invExcessInput" min="10" value="350" required />
            </div>
            <div class="form-group">
              <label class="form-label">Days Cover / Unit Cost (₹)</label>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <input class="form-control" type="number" name="daysLeft" min="1" value="4" title="Days of stock cover" required />
                <input class="form-control" type="number" name="unitCost" min="1" value="150" title="Unit cost in INR" required />
              </div>
            </div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:var(--radius-sm);background:var(--bg);border:1px solid var(--border);font-size:0.84rem;">
            <span>Calculated Stock Status</span>
            <span class="badge badge-high" id="invLiveBadge">Low Stock — Reorder Alert</span>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="cancelProdBtn">Cancel</button>
            <button type="submit" class="btn btn-primary">Save Product</button>
          </div>
        </form>
      `);

      const updateBadge = () => {
        const s = Number(document.getElementById('invStockInput').value) || 0;
        const safe = Math.max(1, Number(document.getElementById('invSafeInput').value) || 1);
        const exc = Math.max(safe + 1, Number(document.getElementById('invExcessInput').value) || safe + 10);
        const badge = document.getElementById('invLiveBadge');
        if (s < safe) {
          badge.className = 'badge badge-high';
          badge.textContent = 'Low Stock — Reorder Alert';
        } else if (s > exc) {
          badge.className = 'badge badge-medium';
          badge.textContent = 'Excess Stock — Capital Tied Up';
        } else {
          badge.className = 'badge badge-low';
          badge.textContent = 'Healthy Stock Buffer';
        }
      };

      ['invStockInput', 'invSafeInput', 'invExcessInput'].forEach((id) => {
        document.getElementById(id)?.addEventListener('input', updateBadge);
      });
      updateBadge();

      document.getElementById('cancelProdBtn')?.addEventListener('click', closeModal);
      document.getElementById('addProductForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const sku = fd.get('sku').trim().toUpperCase();
        if (state.inventory.some((x) => x.sku.toUpperCase() === sku)) {
          BizUI.showToast({ title: 'Duplicate SKU', message: `${sku} already exists in inventory.`, severity: 'high' });
          return;
        }
        const name = fd.get('name').trim();
        const category = fd.get('category').trim();
        const stock = Math.max(0, Number(fd.get('stock')));
        const safeLevel = Math.max(1, Number(fd.get('safeLevel')));
        const excessLevel = Math.max(safeLevel + 1, Number(fd.get('excessLevel')));
        const daysLeft = Math.max(1, Number(fd.get('daysLeft')));
        const unitCost = Math.max(1, Number(fd.get('unitCost')));
        const status = stock < safeLevel ? 'low' : stock > excessLevel ? 'excess' : 'healthy';

        state.inventory.unshift({ sku, name, category, stock, safeLevel, excessLevel, unitCost, status, daysLeft });

        if (status === 'low') {
          state.risks.unshift({
            id: 'RSK-' + String(state.risks.length + 1).padStart(2, '0'),
            title: `${name} below safe buffer (${stock}/${safeLevel})`,
            category: 'Inventory',
            likelihood: stock === 0 ? 5 : 4,
            impact: daysLeft <= 4 ? 4 : 3,
            reason: `${daysLeft} days of stock cover remaining vs safe minimum ${safeLevel}.`,
            recommendation: `Place reorder for at least ${safeLevel} units.`,
            status: 'open',
            time: 'Just now'
          });
          BizUI.showToast({ title: 'Low Stock Alert', message: `${name} (${sku}) added below safe minimum.`, severity: 'high' });
        } else if (status === 'excess') {
          state.risks.unshift({
            id: 'RSK-' + String(state.risks.length + 1).padStart(2, '0'),
            title: `Excess stock flagged in ${name}`,
            category: 'Inventory',
            likelihood: 2,
            impact: 3,
            reason: `${stock} units exceed excess limit of ${excessLevel} (tying up working capital).`,
            recommendation: 'Consider bundle discount or branch transfer to free cash.',
            status: 'open',
            time: 'Just now'
          });
          BizUI.showToast({ title: 'Excess Stock Warning', message: `${name} exceeds configured excess buffer.`, severity: 'medium' });
        } else {
          BizUI.showToast({ title: 'Product Added', message: `${name} (${sku}) is within a healthy stock buffer.`, severity: 'success' });
        }

        BizStore.addAudit(state, session.name, `Added inventory SKU ${sku} (${name}, status: ${status})`, 'system');
        closeModal();
        renderView();
      });
    });

    root.querySelectorAll('[data-if]').forEach((b) => {
      b.addEventListener('click', () => {
        inventoryFilter = b.dataset.if;
        renderInventory(root);
      });
    });

    root.querySelectorAll('[data-edit-inv]').forEach((b) => {
      b.addEventListener('click', () => {
        const item = state.inventory.find((i) => i.sku === b.dataset.editInv);
        if (!item) return;
        openModal(`Edit SKU • ${item.sku}`, `
          <form id="editInvForm" class="auth-form">
            <div class="form-group">
              <label class="form-label">Product Name</label>
              <input class="form-control" name="name" value="${BizUI.escapeHtml(item.name)}" required />
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label class="form-label">Stock On Hand</label>
                <input class="form-control" type="number" name="stock" min="0" value="${item.stock}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Safe Minimum</label>
                <input class="form-control" type="number" name="safeLevel" min="1" value="${item.safeLevel}" required />
              </div>
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label class="form-label">Excess Threshold</label>
                <input class="form-control" type="number" name="excessLevel" min="1" value="${item.excessLevel}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Days Cover / Unit Cost (₹)</label>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                  <input class="form-control" type="number" name="daysLeft" min="1" value="${item.daysLeft}" required />
                  <input class="form-control" type="number" name="unitCost" min="1" value="${item.unitCost || 100}" required />
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" id="cancelEditInvBtn">Cancel</button>
              <button type="submit" class="btn btn-primary">Save Changes</button>
            </div>
          </form>
        `);
        document.getElementById('cancelEditInvBtn')?.addEventListener('click', closeModal);
        document.getElementById('editInvForm')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          item.name = fd.get('name').trim();
          item.stock = Math.max(0, Number(fd.get('stock')));
          item.safeLevel = Math.max(1, Number(fd.get('safeLevel')));
          item.excessLevel = Math.max(item.safeLevel + 1, Number(fd.get('excessLevel')));
          item.daysLeft = Math.max(1, Number(fd.get('daysLeft')));
          item.unitCost = Math.max(1, Number(fd.get('unitCost')));
          item.status = item.stock < item.safeLevel ? 'low' : item.stock > item.excessLevel ? 'excess' : 'healthy';
          BizStore.addAudit(state, session.name, `Updated SKU ${item.sku} (${item.stock}/${item.safeLevel}, ${item.status})`, 'system');
          closeModal();
          BizUI.showToast({ title: 'SKU Updated', message: `${item.sku} saved (${item.status}).`, severity: 'success' });
          renderView();
        });
      });
    });

    root.querySelectorAll('[data-del-inv]').forEach((b) => {
      b.addEventListener('click', () => {
        const item = state.inventory.find((i) => i.sku === b.dataset.delInv);
        if (!item) return;
        openModal(`Delete SKU ${item.sku}?`, `
          <p style="font-size:0.90rem;color:var(--text-secondary);margin-bottom:14px;">
            Remove <strong>${BizUI.escapeHtml(item.name)}</strong> (${item.stock} units on hand) from inventory? This action will be recorded in the Audit Trail.
          </p>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="cancelDelInvBtn">Cancel</button>
            <button type="button" class="btn btn-danger" id="confirmDelInvBtn">Delete SKU</button>
          </div>
        `);
        document.getElementById('cancelDelInvBtn')?.addEventListener('click', closeModal);
        document.getElementById('confirmDelInvBtn')?.addEventListener('click', () => {
          state.inventory = state.inventory.filter((x) => x.sku !== item.sku);
          BizStore.addAudit(state, session.name, `Deleted inventory SKU ${item.sku} (${item.name})`, 'system');
          closeModal();
          BizUI.showToast({ title: 'SKU Removed', message: `${item.sku} deleted from inventory.`, severity: 'medium' });
          renderView();
        });
      });
    });

    // Bulk Restock workflow
    const bulkRestockBar = document.getElementById('bulkRestockBar');
    const bulkRestockSummary = document.getElementById('bulkRestockSummary');
    const selectAllLow = document.getElementById('selectAllLowStock');
    const updateBulkRestockBar = () => {
      const checked = Array.from(root.querySelectorAll('.inv-low-cb:checked'));
      if (!bulkRestockBar || !bulkRestockSummary) return;
      if (!checked.length) {
        bulkRestockBar.style.display = 'none';
      } else {
        bulkRestockBar.style.display = 'flex';
        bulkRestockSummary.textContent = `${checked.length} low-stock SKU(s) selected for restock`;
      }
    };
    selectAllLow?.addEventListener('change', () => {
      root.querySelectorAll('.inv-low-cb').forEach((cb) => { cb.checked = selectAllLow.checked; });
      updateBulkRestockBar();
    });
    root.querySelectorAll('.inv-low-cb').forEach((cb) => cb.addEventListener('change', updateBulkRestockBar));
    document.getElementById('bulkRestockBtn')?.addEventListener('click', () => {
      const skus = Array.from(root.querySelectorAll('.inv-low-cb:checked')).map((el) => el.value);
      if (!skus.length) return;
      skus.forEach((sku) => {
        const it = state.inventory.find((x) => x.sku === sku);
        if (it) {
          it.stock += it.safeLevel;
          it.daysLeft += 14;
          it.status = 'healthy';
        }
      });
      BizStore.addAudit(state, session.name, `Bulk restocked ${skus.length} low-stock SKU(s): ${skus.join(', ')}`, 'action');
      BizUI.showResolveBurst();
      BizUI.showToast({ title: `${skus.length} SKUs Restocked`, message: 'All selected items are now above safe level.', severity: 'success' });
      renderView();
    });

    root.querySelectorAll('[data-step-sku]').forEach((b) => {
      b.addEventListener('click', () => {
        const item = state.inventory.find((i) => i.sku === b.dataset.stepSku);
        if (!item) return;
        const delta = Number(b.dataset.delta || 0);
        item.stock = Math.max(0, item.stock + delta);
        item.status = item.stock < item.safeLevel ? 'low' : item.stock > item.excessLevel ? 'excess' : 'healthy';
        BizStore.saveState(state);
        renderView();
      });
    });

    root.querySelectorAll('[data-reorder]').forEach((b) => {
      b.addEventListener('click', () => {
        const item = state.inventory.find((i) => i.sku === b.dataset.reorder);
        if (!item) return;
        item.stock += item.safeLevel;
        item.daysLeft += 14;
        item.status = 'healthy';
        BizStore.addAudit(state, session.name, `Reordered ${item.safeLevel} units of ${item.name}`, 'action');
        BizUI.showResolveBurst();
        BizUI.showToast({ title: 'Restock Recorded', message: `${item.name} is now above safe level.`, severity: 'success' });
        renderView();
      });
    });
  }

  // =========================================================
  // 6. FINANCE (PAYMENTS & EXPENSES)
  // =========================================================
  function renderFinance(root) {
    const overdue = state.invoices.filter((i) => i.status === 'overdue');
    const totalDue = overdue.reduce((acc, i) => acc + i.amount, 0);
    const top3Sum = overdue.slice().sort((a, b) => b.amount - a.amount).slice(0, 3).reduce((acc, i) => acc + i.amount, 0);
    const agingBuckets = [
      { label: '1–10 days', list: overdue.filter((i) => i.daysOverdue <= 10), color: 'var(--risk-medium)' },
      { label: '11–20 days', list: overdue.filter((i) => i.daysOverdue > 10 && i.daysOverdue <= 20), color: 'var(--risk-high)' },
      { label: '21+ days (Critical)', list: overdue.filter((i) => i.daysOverdue > 20), color: 'var(--risk-critical)' }
    ].map((b) => ({ ...b, total: b.list.reduce((s, x) => s + x.amount, 0) }));
    const maxBucket = Math.max(...agingBuckets.map((b) => b.total), 1);
    const maxExp = Math.max(...state.expenses.map((e) => Math.max(e.current, e.budget)));

    root.innerHTML = `
      <div class="view-panel">
        <div class="grid-1-1">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Monthly Expense Spike Monitor</h3>
                <p class="card-subtitle">Current month vs previous month &amp; budget</p>
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="badge badge-critical">${state.expenses.filter((e) => Math.round(((e.current - e.previous) / Math.max(1, e.previous)) * 100) > state.rules.expenseSpikeThreshold).length} Spike(s) &gt; ${state.rules.expenseSpikeThreshold}%</span>
                <button class="btn btn-secondary btn-sm" id="addExpenseBtn" type="button">+ Add Expense</button>
              </div>
            </div>
            ${state.expenses.map((e) => {
              const pctChange = Math.round(((e.current - e.previous) / e.previous) * 100);
              const spike = pctChange > state.rules.expenseSpikeThreshold;
              const width = Math.round((e.current / maxExp) * 100);
              return `
                <div class="hbar-row">
                  <div class="hbar-head">
                    <span>${BizUI.escapeHtml(e.category)}</span>
                    <span>
                      ${BizUI.formatINR(e.current)}
                      <span class="badge ${spike ? 'badge-critical' : 'badge-low'}" style="margin-left:6px;">${pctChange > 0 ? '+' : ''}${pctChange}%</span>
                    </span>
                  </div>
                  <div class="progress-track" style="height:10px;">
                    <div class="progress-fill" style="width:${width}%;background:${spike ? 'var(--risk-critical)' : 'var(--brand)'};"></div>
                  </div>
                </div>`;
            }).join('')}
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Cash-Flow Exposure Summary</h3>
                <p class="card-subtitle">Receivables awaiting collection right now</p>
              </div>
            </div>
            <div style="display:grid;gap:14px;">
              <div style="padding:18px;border-radius:var(--radius-md);background:var(--risk-critical-bg);border:1px solid var(--risk-critical-border);">
                <div style="font-size:0.80rem;font-weight:600;color:var(--risk-critical);">Total Overdue Receivables</div>
                <div style="font-family:var(--font-display);font-size:2rem;font-weight:800;color:var(--risk-critical);margin-top:4px;">${BizUI.formatINR(totalDue)}</div>
                <div style="font-size:0.80rem;color:var(--text-secondary);margin-top:4px;">Across ${overdue.length} unpaid customer invoices</div>
              </div>
              <div style="padding:14px;border-radius:var(--radius-md);background:var(--bg);border:1px solid var(--border);">
                <div style="font-size:0.78rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:10px;">Receivables Aging Buckets</div>
                ${agingBuckets.map((b) => `
                  <div class="hbar-row" style="margin-bottom:10px;">
                    <div class="hbar-head" style="font-size:0.80rem;">
                      <span>${b.label} <small style="color:var(--text-muted);">(${b.list.length})</small></span>
                      <strong>${BizUI.formatINR(b.total)}</strong>
                    </div>
                    <div class="progress-track" style="height:8px;">
                      <div class="progress-fill" style="width:${Math.round((b.total / maxBucket) * 100)}%;background:${b.color};"></div>
                    </div>
                  </div>
                `).join('')}
              </div>
              <div style="padding:14px 16px;border-radius:var(--radius-md);background:var(--bg);border:1px solid var(--border);font-size:0.84rem;color:var(--text-secondary);">
                <strong>Rule Insight:</strong> Collecting the top 3 overdue invoices frees <strong>${BizUI.formatINR(top3Sum)}</strong> in immediate working capital.
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Customer Invoices (${state.invoices.length})</h3>
              <p class="card-subtitle">Filter by payment status or export aging report</p>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <div class="filter-pills" id="invoiceFilterPills">
                ${[
                  { k: 'all', l: 'All' },
                  { k: 'overdue', l: 'Overdue' },
                  { k: 'critical', l: 'Critical 20d+' },
                  { k: 'paid', l: 'Paid' }
                ].map((f) => `<button class="pill-btn ${invoiceFilter === f.k ? 'is-active' : ''}" data-invf="${f.k}">${f.l}</button>`).join('')}
              </div>
              <button class="btn btn-secondary btn-sm" id="exportInvoicesCsvBtn" type="button">Export CSV</button>
              <button class="btn btn-primary btn-sm" id="addInvoiceBtn" type="button">+ Add Invoice</button>
            </div>
          </div>
          <div id="bulkPayBar" style="display:none;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;margin-bottom:12px;border-radius:var(--radius-sm);background:var(--brand-soft);border:1px solid rgba(15,118,110,0.28);font-size:0.85rem;">
            <strong id="bulkPaySummary" style="color:var(--brand);">0 invoices selected</strong>
            <button class="btn btn-primary btn-sm" id="bulkMarkPaidBtn" type="button">Mark Selected Paid ✓</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th style="width:34px;"><input type="checkbox" id="selectAllOverdue" aria-label="Select all overdue invoices" style="accent-color:var(--brand);cursor:pointer;" /></th>
                  <th>Invoice</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Aging</th>
                  <th>History</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${state.invoices.filter((inv) => {
                  if (searchQuery && !inv.customer.toLowerCase().includes(searchQuery) && !inv.id.toLowerCase().includes(searchQuery)) return false;
                  if (invoiceFilter === 'overdue') return inv.status === 'overdue';
                  if (invoiceFilter === 'critical') return inv.status === 'overdue' && inv.daysOverdue >= 20;
                  if (invoiceFilter === 'paid') return inv.status === 'paid';
                  return true;
                }).map((inv) => {
                  const custInit = inv.customer.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
                  const custTone = inv.status === 'paid' ? '' : inv.daysOverdue >= 20 ? 'tone-rose' : 'tone-blue';
                  return `
                  <tr style="${inv.status === 'paid' ? 'opacity:0.55;' : ''}">
                    <td>
                      ${inv.status === 'overdue'
                        ? `<input type="checkbox" class="inv-select-cb" value="${inv.id}" data-amt="${inv.amount}" aria-label="Select ${inv.id}" style="accent-color:var(--brand);cursor:pointer;" />`
                        : ''}
                    </td>
                    <td>
                      <strong>${inv.id}</strong>
                      ${inv.remindedAt ? `<div style="font-size:0.70rem;color:var(--brand);font-weight:600;">Reminded ${BizUI.escapeHtml(inv.remindedAt)}</div>` : ''}
                    </td>
                    <td>
                      <div class="entity-cell">
                        <span class="entity-avatar ${custTone}">${custInit}</span>
                        <span>${BizUI.escapeHtml(inv.customer)}</span>
                      </div>
                    </td>
                    <td><strong style="color:var(--text);">${BizUI.formatINR(inv.amount)}</strong></td>
                    <td>${inv.status === 'paid' ? `<span class="badge badge-low">Paid</span>` : `<span class="badge ${inv.daysOverdue >= 20 ? 'badge-critical' : 'badge-medium'}">${inv.daysOverdue}d overdue</span>`}</td>
                    <td>${BizUI.escapeHtml(inv.history)}</td>
                    <td>
                      ${inv.status === 'overdue'
                        ? `<div style="display:flex;gap:6px;flex-wrap:wrap;">
                            <button class="btn btn-ghost btn-sm" data-remind="${inv.id}">Remind</button>
                            <button class="btn btn-secondary btn-sm" data-pay="${inv.id}">Mark Paid</button>
                           </div>`
                        : `<span style="font-size:0.80rem;color:var(--risk-low);font-weight:600;">Cleared ✓</span>`}
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-invf]').forEach((b) => {
      b.addEventListener('click', () => {
        invoiceFilter = b.dataset.invf;
        renderFinance(root);
      });
    });

    document.getElementById('exportInvoicesCsvBtn')?.addEventListener('click', () => {
      const headers = ['Invoice', 'Customer', 'AmountINR', 'DueDate', 'DaysOverdue', 'Status', 'History'];
      const lines = [headers.join(',')].concat(state.invoices.map((i) => [
        i.id,
        `"${i.customer.replace(/"/g, '""')}"`,
        i.amount,
        i.dueDate,
        i.daysOverdue,
        i.status,
        `"${(i.history || '').replace(/"/g, '""')}"`
      ].join(',')));
      const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'bizrescue-invoices.csv';
      a.click();
      URL.revokeObjectURL(url);
      BizUI.showToast({ title: 'Invoices Exported', message: 'Downloaded bizrescue-invoices.csv.', severity: 'success' });
    });

    document.getElementById('addExpenseBtn')?.addEventListener('click', () => {
      const spikeLimit = state.rules.expenseSpikeThreshold;
      openModal('Record Monthly Expense & Check Spike', `
        <form id="addExpenseForm" class="auth-form">
          <div class="form-group">
            <label class="form-label">Expense Category</label>
            <input class="form-control" name="category" placeholder="e.g. Cold Chain Logistics" required />
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Current Month (₹)</label>
              <input class="form-control" type="number" id="expCurrentInput" name="current" min="100" value="185000" required />
            </div>
            <div class="form-group">
              <label class="form-label">Previous Month (₹)</label>
              <input class="form-control" type="number" id="expPrevInput" name="previous" min="100" value="140000" required />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Monthly Budget (₹)</label>
            <input class="form-control" type="number" name="budget" min="100" value="150000" required />
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:var(--radius-sm);background:var(--bg);border:1px solid var(--border);font-size:0.84rem;">
            <span>MoM Variance (limit: +${spikeLimit}%)</span>
            <span class="badge badge-critical" id="expSpikeBadge">+32% • Spike Alert</span>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="cancelExpBtn">Cancel</button>
            <button type="submit" class="btn btn-primary">Save Expense</button>
          </div>
        </form>
      `);

      const updateSpike = () => {
        const cur = Number(document.getElementById('expCurrentInput').value) || 0;
        const prev = Math.max(1, Number(document.getElementById('expPrevInput').value) || 1);
        const pct = Math.round(((cur - prev) / prev) * 100);
        const badge = document.getElementById('expSpikeBadge');
        const sign = pct > 0 ? '+' : '';
        if (pct > spikeLimit) {
          badge.className = 'badge badge-critical';
          badge.textContent = `${sign}${pct}% • Spike Alert`;
        } else {
          badge.className = 'badge badge-low';
          badge.textContent = `${sign}${pct}% • Within Budget`;
        }
      };
      ['expCurrentInput', 'expPrevInput'].forEach((id) => document.getElementById(id)?.addEventListener('input', updateSpike));
      updateSpike();

      document.getElementById('cancelExpBtn')?.addEventListener('click', closeModal);
      document.getElementById('addExpenseForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const category = fd.get('category').trim();
        const current = Math.max(100, Number(fd.get('current')));
        const previous = Math.max(100, Number(fd.get('previous')));
        const budget = Math.max(100, Number(fd.get('budget')));
        const pct = Math.round(((current - previous) / previous) * 100);

        state.expenses.unshift({ category, current, previous, budget });
        if (pct > spikeLimit) {
          state.risks.unshift({
            id: 'RSK-' + String(state.risks.length + 1).padStart(2, '0'),
            title: `${category} costs spiked +${pct}% MoM`,
            category: 'Finance',
            likelihood: pct >= 30 ? 4 : 3,
            impact: current >= 200000 ? 5 : 4,
            reason: `${BizUI.formatINR(current)} actual vs ${BizUI.formatINR(previous)} previous month (limit: +${spikeLimit}%).`,
            recommendation: 'Audit line items and cap non-essential spend for next cycle.',
            status: 'open',
            time: 'Just now'
          });
          BizUI.showToast({ title: 'Expense Spike Alert', message: `${category} rose +${pct}% MoM above your limit.`, severity: 'critical' });
        } else {
          BizUI.showToast({ title: 'Expense Recorded', message: `${category} (${BizUI.formatINR(current)}) is within safe limits.`, severity: 'success' });
        }
        BizStore.addAudit(state, session.name, `Recorded expense ${category} (${BizUI.formatINR(current)}, ${pct > 0 ? '+' : ''}${pct}% MoM)`, 'finance');
        closeModal();
        renderView();
      });
    });

    document.getElementById('addInvoiceBtn')?.addEventListener('click', () => {
      const nextCode = 'INV-' + (2075 + state.invoices.length);
      const grace = state.rules.overdueDaysThreshold;
      openModal('Add Customer Invoice & Score Aging', `
        <form id="addInvoiceForm" class="auth-form">
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Invoice Code</label>
              <input class="form-control" name="id" value="${nextCode}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Amount (₹)</label>
              <input class="form-control" type="number" name="amount" min="100" value="95000" required />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Customer Name</label>
            <input class="form-control" name="customer" placeholder="e.g. Bharat Retail Mart" required />
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Due Date</label>
              <input class="form-control" type="date" name="dueDate" value="2026-12-08" required />
            </div>
            <div class="form-group">
              <label class="form-label">Days Overdue (0 = Paid/Current)</label>
              <input class="form-control" type="number" id="invOverdueInput" name="daysOverdue" min="0" value="20" required />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Payment History Note</label>
            <select class="form-control" name="history">
              <option>First delay</option>
              <option>Occasional</option>
              <option>Repeat delay</option>
              <option>High value</option>
              <option>Always on time</option>
            </select>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:var(--radius-sm);background:var(--bg);border:1px solid var(--border);font-size:0.84rem;">
            <span>Rule Check (grace: ${grace}d)</span>
            <span class="badge badge-critical" id="invAgingBadge">Overdue Alert</span>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="cancelInvBtn">Cancel</button>
            <button type="submit" class="btn btn-primary">Save Invoice</button>
          </div>
        </form>
      `);

      const updateAging = () => {
        const days = Number(document.getElementById('invOverdueInput').value) || 0;
        const badge = document.getElementById('invAgingBadge');
        if (days === 0) {
          badge.className = 'badge badge-low';
          badge.textContent = 'Paid / On Time';
        } else if (days > grace) {
          badge.className = 'badge badge-critical';
          badge.textContent = `Critical (${days}d > ${grace}d grace)`;
        } else {
          badge.className = 'badge badge-medium';
          badge.textContent = `Overdue (${days}d — watch)`;
        }
      };
      document.getElementById('invOverdueInput')?.addEventListener('input', updateAging);
      updateAging();

      document.getElementById('cancelInvBtn')?.addEventListener('click', closeModal);
      document.getElementById('addInvoiceForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const id = fd.get('id').trim().toUpperCase();
        if (state.invoices.some((x) => x.id.toUpperCase() === id)) {
          BizUI.showToast({ title: 'Duplicate Invoice', message: `${id} already exists.`, severity: 'high' });
          return;
        }
        const customer = fd.get('customer').trim();
        const amount = Math.max(100, Number(fd.get('amount')));
        const dueDate = fd.get('dueDate');
        const daysOverdue = Math.max(0, Number(fd.get('daysOverdue')));
        const history = fd.get('history');
        const status = daysOverdue === 0 ? 'paid' : 'overdue';

        state.invoices.unshift({ id, customer, amount, dueDate, daysOverdue, status, history });

        if (daysOverdue > grace) {
          state.risks.unshift({
            id: 'RSK-' + String(state.risks.length + 1).padStart(2, '0'),
            title: `${customer} invoice overdue by ${daysOverdue} days`,
            category: 'Payment',
            likelihood: daysOverdue >= 25 ? 5 : 4,
            impact: amount >= 150000 ? 5 : 4,
            reason: `${BizUI.formatINR(amount)} receivable past ${grace}-day grace window.`,
            recommendation: 'Send formal payment reminder and follow up with accounts lead.',
            status: 'open',
            time: 'Just now'
          });
          BizUI.showToast({ title: 'Payment Risk Triggered', message: `${id} (${customer}) exceeded ${grace}-day grace window.`, severity: 'critical' });
        } else if (status === 'overdue') {
          BizUI.showToast({ title: 'Overdue Invoice Added', message: `${id} queued for reminder follow-up.`, severity: 'medium' });
        } else {
          BizUI.showToast({ title: 'Invoice Recorded', message: `${id} (${BizUI.formatINR(amount)}) marked paid.`, severity: 'success' });
        }

        BizStore.addAudit(state, session.name, `Added invoice ${id} for ${customer} (${BizUI.formatINR(amount)}, ${status})`, 'finance');
        closeModal();
        renderView();
      });
    });

    // Bulk Mark Selected Paid workflow
    const bulkBar = document.getElementById('bulkPayBar');
    const bulkSummary = document.getElementById('bulkPaySummary');
    const selectAllCb = document.getElementById('selectAllOverdue');
    const updateBulkBar = () => {
      const checked = Array.from(root.querySelectorAll('.inv-select-cb:checked'));
      if (!bulkBar || !bulkSummary) return;
      if (checked.length === 0) {
        bulkBar.style.display = 'none';
      } else {
        const sum = checked.reduce((acc, el) => acc + Number(el.dataset.amt || 0), 0);
        bulkBar.style.display = 'flex';
        bulkSummary.textContent = `${checked.length} invoice(s) selected • ${BizUI.formatINR(sum)}`;
      }
    };
    selectAllCb?.addEventListener('change', () => {
      root.querySelectorAll('.inv-select-cb').forEach((cb) => {
        cb.checked = selectAllCb.checked;
      });
      updateBulkBar();
    });
    root.querySelectorAll('.inv-select-cb').forEach((cb) => {
      cb.addEventListener('change', updateBulkBar);
    });
    document.getElementById('bulkMarkPaidBtn')?.addEventListener('click', () => {
      const ids = Array.from(root.querySelectorAll('.inv-select-cb:checked')).map((el) => el.value);
      if (!ids.length) return;
      let clearedSum = 0;
      ids.forEach((id) => {
        const inv = state.invoices.find((x) => x.id === id);
        if (inv && inv.status === 'overdue') {
          inv.status = 'paid';
          inv.daysOverdue = 0;
          clearedSum += inv.amount;
        }
      });
      BizStore.addAudit(state, session.name, `Bulk marked ${ids.length} invoice(s) as PAID (${BizUI.formatINR(clearedSum)})`, 'finance');
      BizUI.showResolveBurst();
      BizUI.showToast({
        title: `${ids.length} Payments Cleared`,
        message: `${BizUI.formatINR(clearedSum)} collected and removed from overdue exposure.`,
        severity: 'success'
      });
      renderView();
    });

    root.querySelectorAll('[data-remind]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const inv = state.invoices.find((x) => x.id === btn.dataset.remind);
        if (!inv) return;
        const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        inv.remindedAt = stamp;
        BizStore.addAudit(state, session.name, `Sent payment reminder to ${inv.customer} for ${inv.id} (${BizUI.formatINR(inv.amount)})`, 'finance');
        BizUI.showToast({
          title: 'Payment Reminder Logged',
          message: `Reminder queued for ${inv.customer} (${inv.id}).`,
          severity: 'medium'
        });
        renderFinance(root);
      });
    });

    root.querySelectorAll('[data-pay]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const inv = state.invoices.find((x) => x.id === btn.dataset.pay);
        if (!inv) return;
        inv.status = 'paid';
        inv.daysOverdue = 0;
        BizStore.addAudit(state, session.name, `Recorded payment for ${inv.id} (${inv.customer})`, 'finance');
        BizUI.showResolveBurst();
        BizUI.showToast({ title: 'Payment Recorded', message: `${BizUI.formatINR(inv.amount)} cleared from overdue list.`, severity: 'success' });
        renderView();
      });
    });
  }

  // =========================================================
  // 7. SALES MODULE
  // =========================================================
  function renderSales(root) {
    const maxSale = Math.max(...state.sales.map((s) => Math.max(s.q3, s.q4)));
    root.innerHTML = `
      <div class="view-panel">
        <div class="card" style="margin-bottom:20px;">
          <div class="card-header">
            <div>
              <h3 class="card-title">Branch Revenue Momentum (Q3 vs Q4)</h3>
              <p class="card-subtitle">Highlights branches declining beyond your ${state.rules.salesDropThreshold}% threshold</p>
            </div>
            <button class="btn btn-primary btn-sm" id="addBranchSaleBtn" type="button">+ Add Branch</button>
          </div>
          <div class="bar-chart-wrap" style="height:260px;">
            ${state.sales.map((s) => {
              const h3 = Math.max(10, Math.round((s.q3 / maxSale) * 86));
              const h4 = Math.max(10, Math.round((s.q4 / maxSale) * 86));
              const isDrop = s.change < -state.rules.salesDropThreshold;
              return `
                <div class="bar-col">
                  <div class="bar-tooltip">${s.branch}: ${s.change > 0 ? '+' : ''}${s.change}%</div>
                  <div class="bar-pair">
                    <div class="bar-rect accent" style="height:${h3}%;opacity:0.55;"></div>
                    <div class="bar-rect ${isDrop ? 'danger' : 'primary'}" style="height:${h4}%;"></div>
                  </div>
                  <span class="bar-label" style="text-align:center;">${s.branch.split(' ')[0]}</span>
                </div>`;
            }).join('')}
          </div>
          <div class="chart-legend">
            <span><span class="legend-dot" style="background:var(--accent);opacity:0.55;"></span>Q3 Revenue</span>
            <span><span class="legend-dot" style="background:var(--brand);"></span>Q4 Healthy</span>
            <span><span class="legend-dot" style="background:var(--risk-critical);"></span>Q4 Declining Risk</span>
          </div>
        </div>

        <div class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Branch</th><th>Top Category</th><th>Q3</th><th>Q4</th><th>Change</th><th>Status</th></tr>
              </thead>
              <tbody>
                ${state.sales.map((s) => {
                  const drop = s.change < -state.rules.salesDropThreshold;
                  return `
                    <tr>
                      <td><strong style="color:var(--text);">${BizUI.escapeHtml(s.branch)}</strong></td>
                      <td>${BizUI.escapeHtml(s.product)}</td>
                      <td>${BizUI.formatINR(s.q3)}</td>
                      <td><strong style="color:var(--text);">${BizUI.formatINR(s.q4)}</strong></td>
                      <td style="font-weight:700;color:${s.change < 0 ? 'var(--risk-critical)' : 'var(--risk-low)'};">${s.change > 0 ? '+' : ''}${s.change}%</td>
                      <td>${drop ? `<span class="badge badge-high">Review Dip</span>` : s.change < 0 ? `<span class="badge badge-medium">Watch</span>` : `<span class="badge badge-low">Growing</span>`}</td>
                    </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById('addBranchSaleBtn')?.addEventListener('click', () => {
      const dropLimit = state.rules.salesDropThreshold;
      openModal('Record Branch Revenue (Q3 vs Q4)', `
        <form id="addBranchForm" class="auth-form">
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Branch Name</label>
              <input class="form-control" name="branch" placeholder="e.g. Erode North" required />
            </div>
            <div class="form-group">
              <label class="form-label">Top Category</label>
              <input class="form-control" name="product" placeholder="e.g. Packaging Kits" required />
            </div>
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Q3 Revenue (₹)</label>
              <input class="form-control" type="number" id="saleQ3Input" name="q3" min="1000" value="1000000" required />
            </div>
            <div class="form-group">
              <label class="form-label">Q4 Revenue (₹)</label>
              <input class="form-control" type="number" id="saleQ4Input" name="q4" min="0" value="840000" required />
            </div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:var(--radius-sm);background:var(--bg);border:1px solid var(--border);font-size:0.84rem;">
            <span>Calculated Trend (limit: -${dropLimit}%)</span>
            <span class="badge badge-high" id="saleChangeBadge">-16.0% • Review Dip</span>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="cancelSaleBtn">Cancel</button>
            <button type="submit" class="btn btn-primary">Save Branch</button>
          </div>
        </form>
      `);

      const updateTrend = () => {
        const q3 = Math.max(1, Number(document.getElementById('saleQ3Input').value) || 1);
        const q4 = Math.max(0, Number(document.getElementById('saleQ4Input').value) || 0);
        const pct = Math.round(((q4 - q3) / q3) * 1000) / 10;
        const badge = document.getElementById('saleChangeBadge');
        const sign = pct > 0 ? '+' : '';
        if (pct < -dropLimit) {
          badge.className = 'badge badge-high';
          badge.textContent = `${sign}${pct}% • Review Dip`;
        } else if (pct < 0) {
          badge.className = 'badge badge-medium';
          badge.textContent = `${sign}${pct}% • Watch`;
        } else {
          badge.className = 'badge badge-low';
          badge.textContent = `${sign}${pct}% • Growing`;
        }
      };

      ['saleQ3Input', 'saleQ4Input'].forEach((id) => {
        document.getElementById(id)?.addEventListener('input', updateTrend);
      });
      updateTrend();

      document.getElementById('cancelSaleBtn')?.addEventListener('click', closeModal);
      document.getElementById('addBranchForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const branch = fd.get('branch').trim();
        const product = fd.get('product').trim();
        const q3 = Math.max(1, Number(fd.get('q3')));
        const q4 = Math.max(0, Number(fd.get('q4')));
        const change = Math.round(((q4 - q3) / q3) * 1000) / 10;

        state.sales.push({ branch, product, q3, q4, change });

        if (change < -dropLimit) {
          state.risks.unshift({
            id: 'RSK-' + String(state.risks.length + 1).padStart(2, '0'),
            title: `${branch} revenue dropped ${Math.abs(change)}% vs Q3`,
            category: 'Sales',
            likelihood: Math.abs(change) >= 20 ? 4 : 3,
            impact: q3 >= 1500000 ? 5 : 4,
            reason: `Q4 ${BizUI.formatINR(q4)} vs Q3 ${BizUI.formatINR(q3)} (threshold: -${dropLimit}%).`,
            recommendation: 'Review branch pricing, promotions, and key customer repeat orders.',
            status: 'open',
            time: 'Just now'
          });
          BizUI.showToast({ title: 'Sales Dip Alert', message: `${branch} declined ${Math.abs(change)}% below threshold.`, severity: 'high' });
        } else {
          BizUI.showToast({ title: 'Branch Added', message: `${branch} recorded (${change > 0 ? '+' : ''}${change}%).`, severity: 'success' });
        }

        BizStore.addAudit(state, session.name, `Recorded branch revenue for ${branch} (${change > 0 ? '+' : ''}${change}%)`, 'system');
        closeModal();
        renderView();
      });
    });
  }

  // =========================================================
  // 8. INTERACTIVE RISK SIMULATOR
  // =========================================================
  function renderSimulator(root) {
    const circumference = 2 * Math.PI * 82;
    root.innerHTML = `
      <div class="view-panel">
        <div class="welcome-banner">
          <div>
            <h2>What-If Risk Simulator</h2>
            <p>Adjust business inputs below — scores, meters, and recommendations animate in real time.</p>
          </div>
          <button class="btn btn-primary" id="saveScenarioBtn">Save Scenario as Action</button>
        </div>

        <div class="sim-grid">
          <div class="card">
            <h3 class="card-title" style="margin-bottom:16px;">Adjust Scenario Inputs</h3>

            <div class="sim-slider-box">
              <div class="sim-slider-head">
                <label for="simLate">Supplier Late Delivery Rate</label>
                <span class="sim-slider-val" id="simLateVal">40%</span>
              </div>
              <input type="range" class="range-slider" id="simLate" min="0" max="80" value="40" />
            </div>

            <div class="sim-slider-box">
              <div class="sim-slider-head">
                <label for="simStock">Inventory Stock Cover (days left)</label>
                <span class="sim-slider-val" id="simStockVal">5 days</span>
              </div>
              <input type="range" class="range-slider" id="simStock" min="1" max="30" value="5" />
            </div>

            <div class="sim-slider-box">
              <div class="sim-slider-head">
                <label for="simOverdue">Overdue Invoices Count</label>
                <span class="sim-slider-val" id="simOverdueVal">12</span>
              </div>
              <input type="range" class="range-slider" id="simOverdue" min="0" max="25" value="12" />
            </div>

            <div class="sim-slider-box">
              <div class="sim-slider-head">
                <label for="simExpense">Monthly Expense Spike (%)</label>
                <span class="sim-slider-val" id="simExpenseVal">+22%</span>
              </div>
              <input type="range" class="range-slider" id="simExpense" min="0" max="60" value="22" />
            </div>

            <div class="sim-slider-box">
              <div class="sim-slider-head">
                <label for="simSales">Branch Sales Drop (%)</label>
                <span class="sim-slider-val" id="simSalesVal">-12%</span>
              </div>
              <input type="range" class="range-slider" id="simSales" min="0" max="40" value="12" />
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Simulated Risk Result</h3>
              <span class="badge badge-high" id="simBadge">High</span>
            </div>

            <div class="gauge-wrap" style="margin-bottom:20px;">
              <div class="gauge-container">
                <svg class="gauge-svg" viewBox="0 0 200 200">
                  <circle class="gauge-bg" cx="100" cy="100" r="82" />
                  <circle class="gauge-arc" id="simArc" cx="100" cy="100" r="82"
                    stroke-dasharray="${circumference}"
                    stroke-dashoffset="${circumference}" />
                </svg>
                <div class="gauge-center-text">
                  <div class="gauge-score" id="simScoreNum">0</div>
                  <div class="gauge-max">out of 100</div>
                </div>
              </div>
            </div>

            <div id="simBreakdown"></div>

            <div style="margin-top:16px;padding:14px;border-radius:var(--radius-md);background:var(--bg);border:1px solid var(--border);font-size:0.86rem;" id="simAdvice"></div>
          </div>
        </div>
      </div>
    `;

    const els = {
      late: document.getElementById('simLate'),
      stock: document.getElementById('simStock'),
      overdue: document.getElementById('simOverdue'),
      expense: document.getElementById('simExpense'),
      sales: document.getElementById('simSales')
    };

    let lastTopAdvice = '';
    function recalc() {
      const sLate = Math.min(100, Math.round((Number(els.late.value) / 60) * 100));
      const sStock = Math.min(100, Math.round(((30 - Number(els.stock.value)) / 29) * 100));
      const sOverdue = Math.min(100, Math.round((Number(els.overdue.value) / 20) * 100));
      const sExpense = Math.min(100, Math.round((Number(els.expense.value) / 50) * 100));
      const sSales = Math.min(100, Math.round((Number(els.sales.value) / 35) * 100));

      document.getElementById('simLateVal').textContent = `${els.late.value}%`;
      document.getElementById('simStockVal').textContent = `${els.stock.value} days`;
      document.getElementById('simOverdueVal').textContent = els.overdue.value;
      document.getElementById('simExpenseVal').textContent = `+${els.expense.value}%`;
      document.getElementById('simSalesVal').textContent = `-${els.sales.value}%`;

      const composite = Math.round(sLate * 0.24 + sStock * 0.20 + sOverdue * 0.22 + sExpense * 0.18 + sSales * 0.16);
      const sev = composite >= 70 ? 'critical' : composite >= 48 ? 'high' : composite >= 28 ? 'medium' : 'low';
      const color = `var(--risk-${sev})`;

      document.getElementById('simScoreNum').textContent = composite;
      const badge = document.getElementById('simBadge');
      badge.className = `badge badge-${sev}`;
      badge.textContent = sev[0].toUpperCase() + sev.slice(1) + ' Risk';

      const arc = document.getElementById('simArc');
      arc.style.strokeDashoffset = circumference - (composite / 100) * circumference;
      arc.style.stroke = color;

      const dims = [
        { name: 'Supplier Risk', val: sLate },
        { name: 'Inventory Risk', val: sStock },
        { name: 'Payment Risk', val: sOverdue },
        { name: 'Expense Risk', val: sExpense },
        { name: 'Sales Risk', val: sSales }
      ];

      document.getElementById('simBreakdown').innerHTML = dims.map((d) => `
        <div class="sim-breakdown-item">
          <div class="sim-breakdown-head"><span>${d.name}</span><span>${d.val}/100</span></div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${d.val}%;background:${d.val >= 70 ? 'var(--risk-critical)' : d.val >= 45 ? 'var(--risk-high)' : 'var(--brand)'};"></div>
          </div>
        </div>
      `).join('');

      const highest = dims.slice().sort((a, b) => b.val - a.val)[0];
      lastTopAdvice = `Mitigate simulated ${highest.name} (score ${composite}/100)`;
      document.getElementById('simAdvice').innerHTML = `<strong>Primary Driver:</strong> ${highest.name} (${highest.val}/100). Focusing your team here yields the fastest risk reduction.`;
    }

    Object.values(els).forEach((input) => input.addEventListener('input', recalc));
    recalc();

    document.getElementById('saveScenarioBtn')?.addEventListener('click', () => {
      state.actions.unshift({
        id: 'ACT-' + String(state.actions.length + 1).padStart(2, '0'),
        title: lastTopAdvice,
        module: 'Simulator',
        owner: session.name,
        dueDate: '2027-01-10',
        severity: 'high',
        status: 'open',
        note: 'Generated from interactive What-If Risk Simulator.'
      });
      BizStore.addAudit(state, session.name, `Saved simulator scenario: ${lastTopAdvice}`, 'action');
      BizUI.showToast({ title: 'Scenario Saved', message: 'Added directly to your Risk Action Tracker.', severity: 'success' });
    });
  }

  // =========================================================
  // 9. REPORTS & AUDIT LOG
  // =========================================================
  function renderReports(root) {
    const kpi = BizStore.computeKPIs(state);
    const openRisks = state.risks.filter((r) => r.status !== 'resolved');
    const categories = ['Supplier', 'Inventory', 'Payment', 'Finance', 'Sales'];
    const catStats = categories.map((cat) => {
      const list = openRisks.filter((r) => r.category === cat);
      const avg = list.length ? Math.round(list.reduce((s, r) => s + (r.likelihood * r.impact), 0) / list.length) : 0;
      return { cat, count: list.length, avg };
    });
    const maxCatCount = Math.max(...catStats.map((c) => c.count), 1);

    const sevCounts = {
      critical: openRisks.filter((r) => (r.likelihood * r.impact) >= 17).length,
      high: openRisks.filter((r) => { const s = r.likelihood * r.impact; return s >= 10 && s < 17; }).length,
      medium: openRisks.filter((r) => { const s = r.likelihood * r.impact; return s >= 5 && s < 10; }).length,
      low: openRisks.filter((r) => (r.likelihood * r.impact) < 5).length
    };
    const totalOpen = Math.max(openRisks.length, 1);
    const generatedAt = new Date().toLocaleString();

    root.innerHTML = `
      <div class="view-panel">
        <div class="welcome-banner">
          <div>
            <h2>Executive Risk Report &amp; Audit Log</h2>
            <p>${BizUI.escapeHtml(session.businessName)} • Generated ${generatedAt} by ${BizUI.escapeHtml(session.name)}</p>
          </div>
          <div class="banner-actions">
            <button class="btn btn-secondary" id="printReportBtn">Print / Save PDF</button>
            <button class="btn btn-secondary" id="exportAuditCsvBtn">Export Audit CSV</button>
            <button class="btn btn-primary" id="exportCsvBtn">Export Risks CSV</button>
          </div>
        </div>

        <div class="kpi-grid" style="grid-template-columns:repeat(3,1fr);">
          <div class="kpi-card"><div class="kpi-label">Total Recorded Risks</div><div class="kpi-value">${state.risks.length}</div><div class="kpi-meta">${openRisks.length} currently open</div></div>
          <div class="kpi-card is-critical ${kpi.critical > 0 ? 'has-alerts' : ''}"><div class="kpi-label">Open Critical Risks</div><div class="kpi-value" style="color:var(--risk-critical);">${kpi.critical}</div><div class="kpi-meta">Composite index ${kpi.riskIndex}/100</div></div>
          <div class="kpi-card"><div class="kpi-label">Resolved Actions</div><div class="kpi-value" style="color:var(--risk-low);">${state.actions.filter((a) => a.status === 'resolved').length}</div><div class="kpi-meta">of ${state.actions.length} tracked actions</div></div>
        </div>

        <div class="grid-1-1">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Open Risks by Domain</h3>
                <p class="card-subtitle">Count &amp; average Likelihood × Impact score</p>
              </div>
            </div>
            ${catStats.map((c) => `
              <div class="hbar-row">
                <div class="hbar-head">
                  <span>${c.cat}</span>
                  <span><strong>${c.count}</strong> open <small style="color:var(--text-muted);margin-left:4px;">(avg ${c.avg}/25)</small></span>
                </div>
                <div class="progress-track" style="height:10px;">
                  <div class="progress-fill" style="width:${Math.round((c.count / maxCatCount) * 100)}%;background:${c.avg >= 17 ? 'var(--risk-critical)' : c.avg >= 10 ? 'var(--risk-high)' : 'var(--brand)'};"></div>
                </div>
              </div>
            `).join('')}
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title">Severity Distribution</h3>
                <p class="card-subtitle">Share of active risks across severity bands</p>
              </div>
            </div>
            ${[
              { key: 'critical', label: 'Critical (17–25)', color: 'var(--risk-critical)' },
              { key: 'high', label: 'High (10–16)', color: 'var(--risk-high)' },
              { key: 'medium', label: 'Medium (5–9)', color: 'var(--risk-medium)' },
              { key: 'low', label: 'Low (1–4)', color: 'var(--risk-low)' }
            ].map((s) => {
              const cnt = sevCounts[s.key];
              const pct = Math.round((cnt / totalOpen) * 100);
              return `
                <div class="hbar-row">
                  <div class="hbar-head">
                    <span>${s.label}</span>
                    <span><strong>${cnt}</strong> <small style="color:var(--text-muted);">(${pct}%)</small></span>
                  </div>
                  <div class="progress-track" style="height:10px;">
                    <div class="progress-fill" style="width:${pct}%;background:${s.color};"></div>
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Transparent Audit Trail</h3>
            <span class="badge badge-neutral">${state.auditLog.length} events</span>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Timestamp</th><th>Actor</th><th>Event Description</th><th>Type</th></tr></thead>
              <tbody>
                ${state.auditLog.map((log) => `
                  <tr>
                    <td style="white-space:nowrap;">${log.time}</td>
                    <td><strong style="color:var(--text);">${BizUI.escapeHtml(log.actor)}</strong></td>
                    <td>${BizUI.escapeHtml(log.action)}</td>
                    <td><span class="badge badge-neutral">${log.type}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById('printReportBtn')?.addEventListener('click', () => window.print());
    document.getElementById('exportAuditCsvBtn')?.addEventListener('click', () => {
      const headers = ['Timestamp', 'Actor', 'Type', 'Description'];
      const lines = [headers.join(',')].concat(state.auditLog.map((l) => [
        `"${l.time}"`,
        `"${String(l.actor).replace(/"/g, '""')}"`,
        l.type,
        `"${String(l.action).replace(/"/g, '""')}"`
      ].join(',')));
      const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'bizrescue-audit-log.csv';
      a.click();
      URL.revokeObjectURL(url);
      BizUI.showToast({ title: 'Audit CSV Exported', message: 'Downloaded bizrescue-audit-log.csv.', severity: 'success' });
    });
    document.getElementById('exportCsvBtn')?.addEventListener('click', () => {
      const headers = ['ID', 'Title', 'Category', 'Likelihood', 'Impact', 'Score', 'Status', 'Reason'];
      const lines = [headers.join(',')].concat(state.risks.map((r) => [
        r.id,
        `"${r.title.replace(/"/g, '""')}"`,
        r.category,
        r.likelihood,
        r.impact,
        r.likelihood * r.impact,
        r.status,
        `"${r.reason.replace(/"/g, '""')}"`
      ].join(',')));
      const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'bizrescue-risk-register.csv';
      a.click();
      URL.revokeObjectURL(url);
      BizUI.showToast({ title: 'CSV Exported', message: 'Downloaded bizrescue-risk-register.csv.', severity: 'success' });
    });
  }

  // =========================================================
  // 10. SETTINGS & CONFIGURABLE RULES
  // =========================================================
  function renderSettings(root) {
    root.innerHTML = `
      <div class="view-panel">
        <div class="grid-1-1">
          <div class="card">
            <h3 class="card-title" style="margin-bottom:6px;">Configurable Risk Thresholds</h3>
            <p class="card-subtitle" style="margin-bottom:18px;">Tune when BizRescue raises automatic warnings across modules.</p>
            <form id="rulesForm" class="auth-form">
              <div class="form-group">
                <label class="form-label">Supplier Late Delivery Threshold (%)</label>
                <input class="form-control" type="number" name="supplierLateThreshold" min="5" max="80" value="${state.rules.supplierLateThreshold}" />
              </div>
              <div class="form-group">
                <label class="form-label">Low Stock Warning (days cover)</label>
                <input class="form-control" type="number" name="lowStockDaysThreshold" min="2" max="30" value="${state.rules.lowStockDaysThreshold}" />
              </div>
              <div class="form-group">
                <label class="form-label">Overdue Invoice Grace Window (days)</label>
                <input class="form-control" type="number" name="overdueDaysThreshold" min="1" max="60" value="${state.rules.overdueDaysThreshold}" />
              </div>
              <div class="form-group">
                <label class="form-label">Expense Spike Alert (% MoM)</label>
                <input class="form-control" type="number" name="expenseSpikeThreshold" min="5" max="60" value="${state.rules.expenseSpikeThreshold}" />
              </div>
              <div class="form-group">
                <label class="form-label">Sales Decline Alert (% drop)</label>
                <input class="form-control" type="number" name="salesDropThreshold" min="5" max="50" value="${state.rules.salesDropThreshold}" />
              </div>
              <button type="submit" class="btn btn-primary">Save Rule Thresholds</button>
            </form>
          </div>

          <div class="card">
            <h3 class="card-title" style="margin-bottom:6px;">Business Profile &amp; Data</h3>
            <p class="card-subtitle" style="margin-bottom:18px;">Signed in as ${BizUI.escapeHtml(session.role)}</p>
            <div style="display:grid;gap:12px;margin-bottom:24px;font-size:0.90rem;">
              <div style="padding:12px 14px;border-radius:var(--radius-sm);background:var(--bg);border:1px solid var(--border);">
                <small style="color:var(--text-muted);display:block;">Owner Name</small>
                <strong>${BizUI.escapeHtml(session.name)}</strong>
              </div>
              <div style="padding:12px 14px;border-radius:var(--radius-sm);background:var(--bg);border:1px solid var(--border);">
                <small style="color:var(--text-muted);display:block;">Business Workspace</small>
                <strong>${BizUI.escapeHtml(session.businessName)}</strong>
              </div>
              <div style="padding:12px 14px;border-radius:var(--radius-sm);background:var(--bg);border:1px solid var(--border);">
                <small style="color:var(--text-muted);display:block;">Email</small>
                <strong>${BizUI.escapeHtml(session.email)}</strong>
              </div>
            </div>
            <div style="padding:14px;border-radius:var(--radius-md);background:var(--bg);border:1px solid var(--border);margin-bottom:16px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">
                <div>
                  <strong style="font-size:0.88rem;display:block;">Alert Message Sounds</strong>
                  <small style="color:var(--text-muted);font-size:0.78rem;">Preview each notification chime</small>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" id="settingsSoundToggle">${BizUI.isSoundEnabled() ? 'Sound: ON' : 'Sound: OFF'}</button>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;">
                <button type="button" class="btn btn-sm badge-critical" data-preview-sound="critical">Critical Chime</button>
                <button type="button" class="btn btn-sm badge-high" data-preview-sound="high">High Warning</button>
                <button type="button" class="btn btn-sm badge-medium" data-preview-sound="medium">Medium Ding</button>
                <button type="button" class="btn btn-sm badge-low" data-preview-sound="success">Resolved Pop</button>
              </div>
            </div>
            <button type="button" class="btn btn-danger btn-sm" id="resetDemoBtn">Reset Demo Sample Data</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('rulesForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      Object.keys(state.rules).forEach((k) => {
        state.rules[k] = Number(fd.get(k)) || state.rules[k];
      });
      BizStore.addAudit(state, session.name, 'Updated configurable risk rule thresholds', 'system');
      BizUI.showToast({ title: 'Rules Saved', message: 'Updated thresholds will apply immediately across modules.', severity: 'success' });
    });

    document.getElementById('settingsSoundToggle')?.addEventListener('click', (e) => {
      const on = BizUI.toggleSound();
      e.target.textContent = on ? 'Sound: ON' : 'Sound: OFF';
    });

    root.querySelectorAll('[data-preview-sound]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sev = btn.dataset.previewSound;
        BizUI.showToast({
          title: `${sev[0].toUpperCase() + sev.slice(1)} Alert Preview`,
          message: 'Incoming business warning notification with message sound.',
          severity: sev
        });
      });
    });

    document.getElementById('resetDemoBtn')?.addEventListener('click', () => {
      state = BizStore.resetState();
      BizUI.showToast({ title: 'Workspace Reset', message: 'Default BizRescue sample data restored.', severity: 'brand' });
      renderView();
    });
  }

  // Initial Render
  renderView();
});
