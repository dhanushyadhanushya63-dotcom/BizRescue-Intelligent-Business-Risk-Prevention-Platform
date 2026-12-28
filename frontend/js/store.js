/* =========================================================
   BizRescue — Client Data Store & Auth Layer
   Structured for easy swap to Spring Boot REST API + MySQL.
   All records are scoped per business_id & persisted locally.
   ========================================================= */

(function () {
  const DB_KEY = 'bizrescue_state_v1';
  const AUTH_KEY = 'bizrescue_session_v1';
  const USERS_KEY = 'bizrescue_users_v1';

  const DEMO_USER = {
    id: 'usr-demo-01',
    businessId: 'biz-001',
    name: 'Karthik Subramanian',
    businessName: 'Apex Retail & Supply Co.',
    industry: 'Retail & Distribution',
    email: 'owner@bizrescue.io',
    password: 'BizRescue@2026',
    role: 'Business Owner'
  };

  function getRiskSeverity(score) {
    if (score >= 17) return { level: 'critical', label: 'Critical', color: 'var(--risk-critical)' };
    if (score >= 10) return { level: 'high', label: 'High', color: 'var(--risk-high)' };
    if (score >= 5)  return { level: 'medium', label: 'Medium', color: 'var(--risk-medium)' };
    return { level: 'low', label: 'Low', color: 'var(--risk-low)' };
  }

  function createSeedState() {
    return {
      rules: {
        supplierLateThreshold: 30,     // % late deliveries triggers warning
        lowStockDaysThreshold: 7,      // days of cover triggers warning
        overdueDaysThreshold: 15,      // days overdue triggers warning
        expenseSpikeThreshold: 18,     // % MoM spike triggers warning
        salesDropThreshold: 12         // % decline triggers warning
      },
      suppliers: [
        { id: 'SUP-01', name: 'MetroPack Industries', category: 'Packaging', totalDeliveries: 10, lateDeliveries: 4, reliability: 60, dependency: 'High', lastDelay: '2 days ago', leadDays: 6 },
        { id: 'SUP-02', name: 'Sri Lakshmi Logistics', category: 'Freight', totalDeliveries: 14, lateDeliveries: 5, reliability: 64, dependency: 'Critical', lastDelay: 'Yesterday', leadDays: 5 },
        { id: 'SUP-03', name: 'Vanguard Components', category: 'Electronics', totalDeliveries: 20, lateDeliveries: 2, reliability: 90, dependency: 'Medium', lastDelay: '18 days ago', leadDays: 4 },
        { id: 'SUP-04', name: 'Delta Fresh Wholesale', category: 'Consumables', totalDeliveries: 16, lateDeliveries: 5, reliability: 69, dependency: 'High', lastDelay: '4 days ago', leadDays: 3 },
        { id: 'SUP-05', name: 'EverGreen Textiles', category: 'Materials', totalDeliveries: 12, lateDeliveries: 1, reliability: 92, dependency: 'Low', lastDelay: '1 month ago', leadDays: 7 },
        { id: 'SUP-06', name: 'Orion Plastics Pvt Ltd', category: 'Containers', totalDeliveries: 15, lateDeliveries: 3, reliability: 80, dependency: 'Medium', lastDelay: '9 days ago', leadDays: 4 }
      ],
      inventory: [
        { sku: 'INV-101', name: 'Thermal Shipping Labels (Roll)', category: 'Packaging', stock: 42, safeLevel: 120, excessLevel: 400, unitCost: 180, status: 'low', daysLeft: 3 },
        { sku: 'INV-102', name: 'Corrugated Box — Medium', category: 'Packaging', stock: 85, safeLevel: 200, excessLevel: 700, unitCost: 32, status: 'low', daysLeft: 4 },
        { sku: 'INV-103', name: 'Smart Barcode Scanner X2', category: 'Hardware', stock: 6, safeLevel: 15, excessLevel: 60, unitCost: 4200, status: 'low', daysLeft: 5 },
        { sku: 'INV-104', name: 'Industrial Shrink Wrap', category: 'Materials', stock: 18, safeLevel: 50, excessLevel: 180, unitCost: 650, status: 'low', daysLeft: 4 },
        { sku: 'INV-105', name: 'A4 Thermal Paper Pack', category: 'Office', stock: 24, safeLevel: 60, excessLevel: 220, unitCost: 340, status: 'low', daysLeft: 6 },
        { sku: 'INV-106', name: 'POS Receipt Printer Roll', category: 'Consumables', stock: 19, safeLevel: 75, excessLevel: 260, unitCost: 95, status: 'low', daysLeft: 3 },
        { sku: 'INV-107', name: 'Eco Carry Bags (Large)', category: 'Packaging', stock: 130, safeLevel: 250, excessLevel: 900, unitCost: 14, status: 'low', daysLeft: 5 },
        { sku: 'INV-108', name: 'USB-C Power Adapter 65W', category: 'Hardware', stock: 142, safeLevel: 40, excessLevel: 100, unitCost: 980, status: 'excess', daysLeft: 48 },
        { sku: 'INV-109', name: 'Wireless Label Dock', category: 'Hardware', stock: 54, safeLevel: 30, excessLevel: 85, unitCost: 2150, status: 'healthy', daysLeft: 21 },
        { sku: 'INV-110', name: 'Bubble Mailer Pack (50s)', category: 'Packaging', stock: 210, safeLevel: 110, excessLevel: 420, unitCost: 240, status: 'healthy', daysLeft: 18 }
      ],
      invoices: [
        { id: 'INV-2041', customer: 'Kovai Mart Retail', amount: 145000, dueDate: '2026-11-28', daysOverdue: 30, status: 'overdue', history: 'Usually 12d late' },
        { id: 'INV-2044', customer: 'Starline Traders', amount: 88500, dueDate: '2026-12-03', daysOverdue: 25, status: 'overdue', history: 'Repeat delay' },
        { id: 'INV-2048', customer: 'Southern Foods LLP', amount: 212000, dueDate: '2026-12-06', daysOverdue: 22, status: 'overdue', history: 'High value' },
        { id: 'INV-2050', customer: 'Chennai Home Needs', amount: 64200, dueDate: '2026-12-09', daysOverdue: 19, status: 'overdue', history: 'First delay' },
        { id: 'INV-2052', customer: 'Prime Bazaar Co.', amount: 52800, dueDate: '2026-12-11', daysOverdue: 17, status: 'overdue', history: 'Occasional' },
        { id: 'INV-2055', customer: 'GreenLeaf Organics', amount: 39600, dueDate: '2026-12-12', daysOverdue: 16, status: 'overdue', history: 'Good history' },
        { id: 'INV-2058', customer: 'BlueWave Distributors', amount: 74000, dueDate: '2026-12-14', daysOverdue: 14, status: 'overdue', history: 'Good history' },
        { id: 'INV-2060', customer: 'Nova Electronics Hub', amount: 118000, dueDate: '2026-12-15', daysOverdue: 13, status: 'overdue', history: 'Occasional' },
        { id: 'INV-2062', customer: 'Madurai Mega Store', amount: 46500, dueDate: '2026-12-16', daysOverdue: 12, status: 'overdue', history: 'Good history' },
        { id: 'INV-2065', customer: 'Coastal Supply Chain', amount: 91000, dueDate: '2026-12-18', daysOverdue: 10, status: 'overdue', history: 'New account' },
        { id: 'INV-2067', customer: 'Urban Essentials', amount: 33400, dueDate: '2026-12-20', daysOverdue: 8, status: 'overdue', history: 'Good history' },
        { id: 'INV-2070', customer: 'Heritage Groceries', amount: 58900, dueDate: '2026-12-21', daysOverdue: 7, status: 'overdue', history: 'Good history' },
        { id: 'INV-2074', customer: 'Sunrise Hardware', amount: 129000, dueDate: '2027-01-05', daysOverdue: 0, status: 'paid', history: 'Always on time' }
      ],
      expenses: [
        { category: 'Freight & Fuel', current: 428000, previous: 315000, budget: 340000 },
        { category: 'Packaging Supplies', current: 245000, previous: 205000, budget: 220000 },
        { category: 'Warehouse Utilities', current: 162000, previous: 138000, budget: 150000 },
        { category: 'Staff Overtime', current: 134000, previous: 112000, budget: 120000 },
        { category: 'Software & Tools', current: 68000, previous: 66000, budget: 70000 }
      ],
      sales: [
        { branch: 'Chennai Central', product: 'Smart Retail Kits', q3: 1840000, q4: 1960000, change: 6.5 },
        { branch: 'Coimbatore West', product: 'Packaging Bundles', q3: 1320000, q4: 1110000, change: -15.9 },
        { branch: 'Madurai South', product: 'POS Accessories', q3: 980000, q4: 912000, change: -6.9 },
        { branch: 'Bengaluru East', product: 'Bulk Consumables', q3: 2150000, q4: 2390000, change: 11.2 },
        { branch: 'Salem Hub', product: 'Warehouse Labels', q3: 740000, q4: 618000, change: -16.5 },
        { branch: 'Trichy Depot', product: 'Barcode Hardware', q3: 890000, q4: 945000, change: 6.2 }
      ],
      monthlyTrend: [
        { month: 'Jul', all: 11, critical: 1, resolved: 9 },
        { month: 'Aug', all: 14, critical: 2, resolved: 10 },
        { month: 'Sep', all: 12, critical: 1, resolved: 11 },
        { month: 'Oct', all: 16, critical: 2, resolved: 12 },
        { month: 'Nov', all: 21, critical: 4, resolved: 14 },
        { month: 'Dec', all: 18, critical: 3, resolved: 15 }
      ],
      risks: [
        { id: 'RSK-01', title: 'MetroPack late delivery rate hit 40%', category: 'Supplier', likelihood: 4, impact: 5, reason: '4 late deliveries out of 10 total (threshold: 30%).', recommendation: 'Split packaging volume with secondary vendor and hold SLA review.', status: 'open', time: '12 mins ago' },
        { id: 'RSK-02', title: 'Southern Foods invoice overdue by 22 days', category: 'Payment', likelihood: 5, impact: 4, reason: '₹2,12,000 receivable past 15-day grace window.', recommendation: 'Escalate call with finance lead and pause credit limit expansion.', status: 'open', time: '48 mins ago' },
        { id: 'RSK-03', title: 'Freight & fuel costs spiked +35.8% MoM', category: 'Finance', likelihood: 4, impact: 5, reason: '₹4.28L spend vs ₹3.15L previous month.', recommendation: 'Consolidate regional dispatch runs and lock quarterly carrier rates.', status: 'open', time: '2 hrs ago' },
        { id: 'RSK-04', title: 'Sri Lakshmi Logistics missed 5 of 14 runs', category: 'Supplier', likelihood: 4, impact: 4, reason: '35.7% late rate on high-dependency freight lane.', recommendation: 'Pre-book backup carrier for peak week orders.', status: 'open', time: '4 hrs ago' },
        { id: 'RSK-05', title: 'Thermal Shipping Labels down to 3 days stock', category: 'Inventory', likelihood: 4, impact: 4, reason: '42 rolls remaining vs 120 safe minimum.', recommendation: 'Place urgent reorder of 250 rolls today.', status: 'open', time: '5 hrs ago' },
        { id: 'RSK-06', title: 'Salem Hub revenue dropped 16.5% vs last quarter', category: 'Sales', likelihood: 3, impact: 4, reason: 'Warehouse Labels demand weakened across key accounts.', recommendation: 'Review competitor pricing and run targeted bundle promo.', status: 'open', time: 'Yesterday' },
        { id: 'RSK-07', title: 'Coimbatore West sales declined 15.9%', category: 'Sales', likelihood: 3, impact: 4, reason: 'Two wholesale buyers delayed repeat orders.', recommendation: 'Schedule account check-in calls this week.', status: 'acknowledged', time: 'Yesterday' },
        { id: 'RSK-08', title: 'Corrugated Box stock below safe buffer', category: 'Inventory', likelihood: 4, impact: 3, reason: '85 units on hand vs 200 safe threshold.', recommendation: 'Trigger automatic purchase requisition.', status: 'open', time: '2 days ago' },
        { id: 'RSK-09', title: 'Kovai Mart invoice overdue by 30 days', category: 'Payment', likelihood: 4, impact: 3, reason: '₹1,45,000 pending beyond historical 12-day pattern.', recommendation: 'Send formal reminder and propose partial payment plan.', status: 'acknowledged', time: '2 days ago' },
        { id: 'RSK-10', title: 'POS Receipt Printer Rolls critically low', category: 'Inventory', likelihood: 3, impact: 3, reason: '19 rolls remaining (3 days of branch cover).', recommendation: 'Transfer surplus rolls from Bengaluru depot.', status: 'open', time: '3 days ago' },
        { id: 'RSK-11', title: 'Delta Fresh Wholesale late rate at 31.3%', category: 'Supplier', likelihood: 3, impact: 3, reason: '5 late deliveries out of 16 total.', recommendation: 'Monitor next 4 shipments closely.', status: 'open', time: '3 days ago' },
        { id: 'RSK-12', title: 'Staff overtime spend exceeded budget by 11.7%', category: 'Finance', likelihood: 3, impact: 2, reason: '₹1.34L actual vs ₹1.20L monthly budget.', recommendation: 'Rebalance dispatch shift scheduling.', status: 'open', time: '4 days ago' },
        { id: 'RSK-13', title: 'Starline Traders overdue ₹88,500', category: 'Payment', likelihood: 3, impact: 3, reason: '25 days past due with repeat delay history.', recommendation: 'Require advance deposit on next order.', status: 'open', time: '4 days ago' },
        { id: 'RSK-14', title: 'Excess stock in USB-C Power Adapters', category: 'Inventory', likelihood: 2, impact: 3, reason: '142 units in stock (48 days cover tying up cash).', recommendation: 'Run clearance bundle offer to free working capital.', status: 'open', time: '5 days ago' },
        { id: 'RSK-15', title: 'Smart Barcode Scanner X2 low buffer', category: 'Inventory', likelihood: 3, impact: 2, reason: '6 units left vs 15 safe minimum.', recommendation: 'Order 20 units before month-end.', status: 'open', time: '5 days ago' },
        { id: 'RSK-16', title: 'Industrial Shrink Wrap reorder warning', category: 'Inventory', likelihood: 2, impact: 2, reason: '18 units remaining (4 days cover).', recommendation: 'Combine with regular freight order.', status: 'open', time: '6 days ago' },
        { id: 'RSK-17', title: 'Madurai South minor dip in POS sales', category: 'Sales', likelihood: 2, impact: 2, reason: '6.9% softer demand than Q3 baseline.', recommendation: 'Track next 2 weeks before intervention.', status: 'open', time: '1 week ago' },
        { id: 'RSK-18', title: 'A4 Thermal Paper nearing reorder point', category: 'Inventory', likelihood: 2, impact: 2, reason: '24 packs left vs 60 safe level.', recommendation: 'Queue purchase order for Monday cycle.', status: 'open', time: '1 week ago' }
      ],
      actions: [
        { id: 'ACT-01', title: 'Onboard backup packaging vendor', module: 'Supplier', owner: 'Ananya R.', dueDate: '2027-01-04', severity: 'critical', status: 'in_progress', note: 'Shortlisted 2 quotes; awaiting sample approval.' },
        { id: 'ACT-02', title: 'Collect ₹2.12L from Southern Foods', module: 'Payment', owner: 'Praveen K.', dueDate: '2026-12-30', severity: 'critical', status: 'open', note: 'Payment commitment promised for Tuesday.' },
        { id: 'ACT-03', title: 'Urgent PO: 250 Thermal Label rolls', module: 'Inventory', owner: 'Divya M.', dueDate: '2026-12-29', severity: 'high', status: 'in_progress', note: 'PO drafted; awaiting owner approval.' },
        { id: 'ACT-04', title: 'Audit freight routes for fuel savings', module: 'Finance', owner: 'Suresh B.', dueDate: '2027-01-08', severity: 'critical', status: 'open', note: 'Comparing 3 regional carriers.' },
        { id: 'ACT-05', title: 'Run Q1 check-in with Coimbatore buyers', module: 'Sales', owner: 'Meena V.', dueDate: '2027-01-06', severity: 'high', status: 'open', note: 'Top 5 wholesale accounts queued.' },
        { id: 'ACT-06', title: 'Move 40 receipt rolls to Madurai', module: 'Inventory', owner: 'Divya M.', dueDate: '2026-12-27', severity: 'medium', status: 'resolved', note: 'Stock transferred and verified.' },
        { id: 'ACT-07', title: 'Issue reminder to Nova Electronics', module: 'Payment', owner: 'Praveen K.', dueDate: '2026-12-26', severity: 'medium', status: 'resolved', note: 'Invoice acknowledgement received.' }
      ],
      auditLog: [
        { time: '2026-12-28 09:42', actor: 'Rule Engine', action: 'Flagged MetroPack Industries (40% late rate > 30% threshold)', type: 'alert' },
        { time: '2026-12-28 09:15', actor: 'Rule Engine', action: 'Detected Freight & Fuel spike (+35.8% MoM)', type: 'alert' },
        { time: '2026-12-27 17:30', actor: 'Divya M.', action: 'Marked action ACT-06 (Receipt rolls transfer) as Resolved', type: 'action' },
        { time: '2026-12-27 14:18', actor: 'Praveen K.', action: 'Followed up with Nova Electronics Hub on INV-2060', type: 'finance' },
        { time: '2026-12-26 11:05', actor: 'System', action: 'Synced 6 supplier scorecards and 10 inventory SKUs', type: 'system' }
      ]
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      console.warn('Could not parse saved state, resetting.', e);
    }
    const seed = createSeedState();
    saveState(seed);
    return seed;
  }

  function saveState(state) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Storage save failed.', e);
    }
  }

  function resetState() {
    const seed = createSeedState();
    saveState(seed);
    return seed;
  }

  function addAudit(state, actor, action, type = 'system') {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
    state.auditLog.unshift({ time: stamp, actor, action, type });
    if (state.auditLog.length > 60) state.auditLog.pop();
    saveState(state);
  }

  // Auth helpers
  function getUsers() {
    try {
      const raw = localStorage.getItem(USERS_KEY);
      const list = raw ? JSON.parse(raw) : [];
      if (!list.some((u) => u.email.toLowerCase() === DEMO_USER.email)) {
        list.unshift(DEMO_USER);
      }
      return list;
    } catch {
      return [DEMO_USER];
    }
  }

  function registerUser({ name, businessName, industry, email, password }) {
    const users = getUsers();
    const normalized = email.trim().toLowerCase();
    if (users.some((u) => u.email.toLowerCase() === normalized)) {
      return { ok: false, error: 'An account with this email already exists. Please sign in.' };
    }
    const newUser = {
      id: 'usr-' + Date.now(),
      businessId: 'biz-' + Date.now(),
      name: name.trim(),
      businessName: businessName.trim(),
      industry: industry || 'General Business',
      email: normalized,
      password,
      role: 'Business Owner'
    };
    users.push(newUser);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    setSession(newUser);
    const state = loadState();
    addAudit(state, newUser.name, `Registered workspace for ${newUser.businessName}`, 'system');
    return { ok: true, user: newUser };
  }

  function loginUser(email, password) {
    const users = getUsers();
    const normalized = email.trim().toLowerCase();
    const match = users.find((u) => u.email.toLowerCase() === normalized);
    if (!match) {
      return { ok: false, error: 'No account found for that email. Try the demo account or register.' };
    }
    if (match.password !== password) {
      return { ok: false, error: 'Incorrect password. Please try again.' };
    }
    setSession(match);
    return { ok: true, user: match };
  }

  function setSession(user) {
    const safeUser = {
      id: user.id,
      businessId: user.businessId,
      name: user.name,
      businessName: user.businessName,
      industry: user.industry,
      email: user.email,
      role: user.role
    };
    localStorage.setItem(AUTH_KEY, JSON.stringify(safeUser));
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(AUTH_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function logout() {
    localStorage.removeItem(AUTH_KEY);
  }

  function computeKPIs(state) {
    const openRisks = state.risks.filter((r) => r.status !== 'resolved');
    const critical = openRisks.filter((r) => (r.likelihood * r.impact) >= 17).length;
    const high = openRisks.filter((r) => {
      const s = r.likelihood * r.impact;
      return s >= 10 && s < 17;
    }).length;
    const lowStock = state.inventory.filter((i) => i.stock < i.safeLevel).length;
    const overdueInvoices = state.invoices.filter((inv) => inv.status === 'overdue');
    const overdueAmount = overdueInvoices.reduce((acc, inv) => acc + inv.amount, 0);

    // Weighted overall risk index (0–100)
    const avgScore = openRisks.length
      ? openRisks.reduce((acc, r) => acc + (r.likelihood * r.impact), 0) / openRisks.length
      : 0;
    const riskIndex = Math.min(100, Math.round((avgScore / 25) * 100 + critical * 4));

    return {
      activeRisks: openRisks.length,
      critical,
      high,
      lowStock,
      overdueCount: overdueInvoices.length,
      overdueAmount,
      riskIndex
    };
  }

  window.BizStore = {
    DEMO_USER,
    getRiskSeverity,
    loadState,
    saveState,
    resetState,
    addAudit,
    getUsers,
    registerUser,
    loginUser,
    getSession,
    setSession,
    logout,
    computeKPIs
  };
})();
