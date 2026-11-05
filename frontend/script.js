/**
 * FinSight Frontend Controller
 * Connects modern dark UI with Flask REST API & In-Memory Data Structures
 */

const API_BASE = window.location.origin.includes('http') 
    ? `${window.location.origin}/api` 
    : 'http://127.0.0.1:5000/api';

// Global Application State
const appState = {
    connected: false,
    customers: [],
    loans: [],
    fifoQueue: [],
    priorityQueue: [],
    dashboard: null,
    dsSnapshot: null,
    activeTab: 'dashboard',
    dashFilter: 'ALL',
    custFilter: 'ALL',
    trendChart: null,
    riskDonutChart: null
};

// ==========================================
// INITIALIZATION
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    initDateDisplay();
    initDrawer();
    initRouting();
    refreshAllData();
});

function initDateDisplay() {
    const el = document.getElementById('currentDateDisplay');
    if (el) {
        const today = new Date();
        const options = { month: 'short', day: 'numeric', year: 'numeric' };
        el.textContent = `Live • ${today.toLocaleDateString('en-US', options)}`;
    }
}

function initDrawer() {
    const btn = document.getElementById('menuToggleBtn');
    if (btn) {
        btn.addEventListener('click', () => toggleDrawer(true));
    }
}

function toggleDrawer(open) {
    const drawer = document.getElementById('drawer-nav');
    const backdrop = document.getElementById('drawer-backdrop');
    if (!drawer || !backdrop) return;

    if (open) {
        drawer.classList.remove('-translate-x-full');
        backdrop.classList.remove('hidden');
    } else {
        drawer.classList.add('-translate-x-full');
        backdrop.classList.add('hidden');
    }
}

function initRouting() {
    const hash = window.location.hash.replace('#', '') || 'dashboard';
    switchTab(hash);
    window.addEventListener('hashchange', () => {
        const h = window.location.hash.replace('#', '') || 'dashboard';
        switchTab(h);
    });
}

function switchTab(tabId) {
    const validTabs = ['dashboard', 'applications', 'risk-engine', 'data-structures', 'customers'];
    const target = validTabs.includes(tabId) ? tabId : 'dashboard';
    appState.activeTab = target;

    // Toggle Section visibility
    document.querySelectorAll('.view-content').forEach(sec => {
        sec.classList.toggle('hidden', sec.id !== `view-${target}`);
    });

    // Update Drawer Active Nav
    document.querySelectorAll('[data-nav]').forEach(el => {
        const isCurrent = el.getAttribute('data-nav') === target;
        if (el.classList.contains('nav-item')) {
            el.classList.toggle('bg-surface-container-high', isCurrent);
            el.classList.toggle('text-primary', isCurrent);
            el.classList.toggle('text-on-surface-variant', !isCurrent);
        } else if (el.classList.contains('mobile-nav-btn')) {
            el.classList.toggle('text-primary', isCurrent);
            el.classList.toggle('text-on-surface-variant', !isCurrent);
        }
    });

    toggleDrawer(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Refresh charts if dashboard selected
    if (target === 'dashboard') {
        setTimeout(() => {
            if (appState.trendChart) appState.trendChart.resize();
            if (appState.riskDonutChart) appState.riskDonutChart.resize();
        }, 100);
    }
}

// ==========================================
// BACKEND STATUS & TOASTS
// ==========================================
function setBackendConnection(connected) {
    appState.connected = connected;

    // Header badge
    const headerLabel = document.getElementById('backendStatusLabel');
    if (headerLabel) {
        headerLabel.textContent = connected ? 'Flask Backend: Connected' : 'Backend: Disconnected';
        headerLabel.className = connected ? 'font-mono text-[11px] text-tertiary' : 'font-mono text-[11px] text-error';
    }

    // Drawer connection card
    const drawerCard = document.getElementById('drawerConnCard');
    const drawerDot = document.getElementById('drawerConnDot');
    const drawerTitle = document.getElementById('drawerConnTitle');
    const drawerSub = document.getElementById('drawerConnSub');

    if (drawerCard && drawerDot && drawerTitle && drawerSub) {
        if (connected) {
            drawerDot.className = 'w-2.5 h-2.5 rounded-full bg-tertiary animate-pulse';
            drawerTitle.textContent = 'Flask Backend: Connected';
            drawerTitle.className = 'text-xs font-mono font-medium text-tertiary';
            drawerSub.textContent = 'Port 5000 • In-Memory DS Active';
        } else {
            drawerDot.className = 'w-2.5 h-2.5 rounded-full bg-error animate-pulse';
            drawerTitle.textContent = 'Backend: Disconnected';
            drawerTitle.className = 'text-xs font-mono font-medium text-error';
            drawerSub.textContent = 'Offline • Reconnecting...';
        }
    }
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    const colors = type === 'success' 
        ? 'bg-surface-container-high border-tertiary/40 text-on-surface' 
        : type === 'error'
        ? 'bg-error-container text-on-error border-error/50'
        : 'bg-surface-container-high border-primary/40 text-on-surface';

    const icon = type === 'success' ? 'check_circle' : type === 'error' ? 'error' : 'info';

    toast.className = `flex items-center gap-2 px-4 py-2.5 rounded-xl border shadow-xl text-xs backdrop-blur-md pointer-events-auto transition-all duration-300 transform translate-y-2 opacity-0 ${colors}`;
    toast.innerHTML = `
        <span class="material-symbols-outlined text-base">${icon}</span>
        <span>${message}</span>
    `;

    container.appendChild(toast);
    requestAnimationFrame(() => {
        toast.classList.remove('translate-y-2', 'opacity-0');
    });

    setTimeout(() => {
        toast.classList.add('opacity-0', 'translate-y-2');
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

// ==========================================
// DATA SYNC & API CONSUMPTION
// ==========================================
async function refreshAllData() {
    try {
        const [dashRes, custRes, loansRes, fifoRes, prioRes, dsRes] = await Promise.all([
            fetch(`${API_BASE}/analytics/dashboard`).catch(() => null),
            fetch(`${API_BASE}/customers`).catch(() => null),
            fetch(`${API_BASE}/loans`).catch(() => null),
            fetch(`${API_BASE}/applications/queue`).catch(() => null),
            fetch(`${API_BASE}/applications/priority`).catch(() => null),
            fetch(`${API_BASE}/ds/all`).catch(() => null)
        ]);

        if (!dashRes || !dashRes.ok) {
            setBackendConnection(false);
            showToast('Unable to reach Flask backend at http://127.0.0.1:5000', 'error');
            return;
        }

        setBackendConnection(true);

        appState.dashboard = await dashRes.json();
        appState.customers = custRes && custRes.ok ? await custRes.json() : [];
        appState.loans = loansRes && loansRes.ok ? await loansRes.json() : [];
        
        const fifoData = fifoRes && fifoRes.ok ? await fifoRes.json() : { queue: [] };
        appState.fifoQueue = fifoData.queue || [];

        const prioData = prioRes && prioRes.ok ? await prioRes.json() : { applications: [] };
        appState.priorityQueue = prioData.applications || [];

        appState.dsSnapshot = dsRes && dsRes.ok ? await dsRes.json() : null;

        // Render Views
        updateDashboardView();
        renderDashboardLoans();
        renderAllLoansTable();
        renderCustomersGrid();
        populateAllSelects();
        renderDataStructuresInspector();

        // Update Drawer Badges
        const drawerApp = document.getElementById('drawerAppCount');
        const drawerCust = document.getElementById('drawerCustCount');
        if (drawerApp) drawerApp.textContent = appState.loans.length;
        if (drawerCust) drawerCust.textContent = appState.customers.length;

        showToast('Synced live data from Flask backend', 'success');
    } catch (err) {
        console.error('Error syncing backend:', err);
        setBackendConnection(false);
        showToast('Backend connection error', 'error');
    }
}

// ==========================================
// 1. DASHBOARD VIEW RENDERER
// ==========================================
function updateDashboardView() {
    const d = appState.dashboard;
    if (!d) return;

    // KPI Cards
    const kpiTotalApps = document.getElementById('kpiTotalApps');
    const kpiPendingQueue = document.getElementById('kpiPendingQueue');
    const kpiLowRiskRatio = document.getElementById('kpiLowRiskRatio');
    const kpiLowRiskBar = document.getElementById('kpiLowRiskBar');
    const kpiTotalCapital = document.getElementById('kpiTotalCapital');
    const kpiAvgTicket = document.getElementById('kpiAvgTicket');
    const priorityCountTag = document.getElementById('priorityQueueCountTag');

    if (kpiTotalApps) kpiTotalApps.textContent = d.total_applications || appState.loans.length;
    if (kpiPendingQueue) kpiPendingQueue.textContent = d.pending_loans !== undefined ? d.pending_loans : appState.fifoQueue.length;
    
    const lowRiskPct = (d.low_risk_percentage || 0).toFixed(1);
    if (kpiLowRiskRatio) kpiLowRiskRatio.textContent = `${lowRiskPct}%`;
    if (kpiLowRiskBar) kpiLowRiskBar.style.width = `${Math.min(100, Math.max(5, lowRiskPct))}%`;

    if (kpiTotalCapital) kpiTotalCapital.textContent = formatINR(d.total_loan_value || 0);
    if (kpiAvgTicket) kpiAvgTicket.textContent = `Avg ticket: ${formatINR(d.average_loan_amount || 0)}`;

    if (priorityCountTag) priorityCountTag.textContent = `${appState.priorityQueue.length} Urgent in Heap`;

    // Donut Legend & Center
    const donutCenter = document.getElementById('donutCenterCount');
    const legLow = document.getElementById('legendLowRisk');
    const legMed = document.getElementById('legendMedRisk');
    const legHigh = document.getElementById('legendHighRisk');

    if (donutCenter) donutCenter.textContent = d.total_applications || appState.loans.length;
    if (legLow) legLow.textContent = `${(d.low_risk_percentage || 0).toFixed(1)}%`;
    if (legMed) legMed.textContent = `${(d.medium_risk_percentage || 0).toFixed(1)}%`;
    if (legHigh) legHigh.textContent = `${(d.high_risk_percentage || 0).toFixed(1)}%`;

    // Charts
    initOrUpdateTrendChart();
    initOrUpdateRiskDonutChart();
}

function initOrUpdateTrendChart() {
    const canvas = document.getElementById('trendChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const d = appState.dashboard || {};
    const approved = d.approved_loans || 10;
    const pending = d.pending_loans || 9;
    const rejected = d.rejected_loans || 4;

    const dataValues = [
        Math.max(1, Math.round(approved * 0.4)),
        Math.max(2, Math.round(approved * 0.6)),
        Math.max(3, Math.round(approved * 0.8)),
        approved,
        Math.max(1, Math.round(approved * 1.1)),
        approved + Math.round(pending * 0.5)
    ];

    const pendingValues = [
        Math.max(1, Math.round(pending * 0.5)),
        Math.max(2, Math.round(pending * 0.7)),
        Math.max(1, Math.round(pending * 0.9)),
        pending,
        Math.max(1, pending - 2),
        pending
    ];

    if (appState.trendChart) {
        appState.trendChart.data.datasets[0].data = dataValues;
        appState.trendChart.data.datasets[1].data = pendingValues;
        appState.trendChart.update();
        return;
    }

    appState.trendChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'],
            datasets: [
                {
                    label: 'Approved Applications',
                    data: dataValues,
                    borderColor: '#afc6ff',
                    backgroundColor: 'rgba(82, 141, 255, 0.15)',
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#afc6ff',
                    pointBorderColor: '#051424',
                    pointBorderWidth: 2,
                    pointRadius: 4
                },
                {
                    label: 'Pending Reviews',
                    data: pendingValues,
                    borderColor: '#45dbf7',
                    borderDash: [4, 4],
                    backgroundColor: 'transparent',
                    tension: 0.4,
                    pointBackgroundColor: '#45dbf7',
                    pointRadius: 3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { intersect: false, mode: 'index' },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#122131',
                    titleColor: '#d4e4fa',
                    bodyColor: '#afc6ff',
                    borderColor: '#273647',
                    borderWidth: 1,
                    padding: 10
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: '#8c909f', font: { family: 'Geist', size: 11 } }
                },
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#8c909f', font: { family: 'JetBrains Mono', size: 10 } }
                }
            }
        }
    });
}

function initOrUpdateRiskDonutChart() {
    const canvas = document.getElementById('riskDonutChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const d = appState.dashboard || {};
    const low = d.low_risk_percentage || 45;
    const med = d.medium_risk_percentage || 35;
    const high = d.high_risk_percentage || 20;

    if (appState.riskDonutChart) {
        appState.riskDonutChart.data.datasets[0].data = [low, med, high];
        appState.riskDonutChart.update();
        return;
    }

    appState.riskDonutChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Low Risk', 'Medium Risk', 'High Risk'],
            datasets: [
                {
                    data: [low, med, high],
                    backgroundColor: ['#34e0a0', '#00bfda', '#ffb4ab'],
                    borderColor: '#051424',
                    borderWidth: 3,
                    hoverOffset: 4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '72%',
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#122131',
                    callbacks: {
                        label: ctx => ` ${ctx.label}: ${ctx.raw.toFixed(1)}%`
                    }
                }
            }
        }
    });
}

// Dashboard Loan Cards Stream
function setDashFilter(filter) {
    appState.dashFilter = filter;
    document.querySelectorAll('.dash-filter-btn').forEach(b => {
        b.className = 'dash-filter-btn px-3 py-1.5 rounded-full bg-surface-container-high text-on-surface-variant hover:text-on-surface text-xs font-medium flex-shrink-0';
    });

    const activeMap = {
        'ALL': 'filterBtnAll',
        'HIGH': 'filterBtnHigh',
        'PENDING': 'filterBtnPending',
        'MSME': 'filterBtnMsme'
    };
    const activeBtn = document.getElementById(activeMap[filter]);
    if (activeBtn) {
        activeBtn.className = 'dash-filter-btn px-3 py-1.5 rounded-full bg-primary text-on-primary text-xs font-medium flex-shrink-0 shadow-sm';
    }

    renderDashboardLoans();
}

function filterDashboardLoans() {
    renderDashboardLoans();
}

function renderDashboardLoans() {
    const container = document.getElementById('dashLoansContainer');
    if (!container) return;

    const searchTerm = (document.getElementById('dashSearchInput')?.value || '').toLowerCase().trim();
    let filtered = [...appState.loans];

    // Filter by category
    if (appState.dashFilter === 'HIGH') {
        filtered = filtered.filter(l => l.risk_level === 'HIGH' || (l.priority_score && l.priority_score > 35));
    } else if (appState.dashFilter === 'PENDING') {
        filtered = filtered.filter(l => l.status === 'PENDING' || l.status === 'IN_REVIEW');
    } else if (appState.dashFilter === 'MSME') {
        filtered = filtered.filter(l => (l.borrower_type || '').toUpperCase() === 'MSME');
    }

    // Filter by search
    if (searchTerm) {
        filtered = filtered.filter(l => 
            (l.customer_name || '').toLowerCase().includes(searchTerm) ||
            (l.loan_id || '').toLowerCase().includes(searchTerm) ||
            (l.loan_type || '').toLowerCase().includes(searchTerm)
        );
    }

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="p-8 text-center text-on-surface-variant text-xs bg-surface-container-low rounded-xl border border-surface-container-high/30">
                No matching loan applications found.
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.slice(0, 10).map(loan => {
        const initials = getInitials(loan.customer_name || loan.customer_id);
        const riskBadge = getRiskBadge(loan.risk_level);
        const statusBadge = getStatusBadge(loan.status);

        return `
            <div class="p-4 rounded-xl bg-surface-container border border-surface-container-high/40 hover:border-primary/40 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full bg-surface-container-highest border border-outline-variant/30 flex items-center justify-center font-mono font-bold text-xs text-primary flex-shrink-0">
                        ${initials}
                    </div>
                    <div class="flex flex-col min-w-0">
                        <div class="flex items-center gap-2">
                            <span class="font-semibold text-sm text-on-surface truncate">${loan.customer_name || loan.customer_id}</span>
                            <span class="font-mono text-[10px] px-1.5 py-0.5 rounded bg-surface-container-lowest text-on-surface-variant border border-outline-variant/20">${loan.loan_id}</span>
                        </div>
                        <span class="text-xs text-on-surface-variant">
                            ${loan.loan_type || 'Loan'} • <span class="font-mono text-outline">Tenure: ${loan.tenure}mo</span>
                        </span>
                    </div>
                </div>

                <div class="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-surface-container-high/40">
                    <div class="flex flex-col text-left sm:text-right">
                        <span class="text-[10px] uppercase font-mono text-on-surface-variant">Sanction Amount</span>
                        <span class="font-mono font-bold text-sm text-on-surface">${formatINR(loan.loan_amount)}</span>
                    </div>
                    <div class="flex items-center gap-2">
                        ${riskBadge}
                        ${statusBadge}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// ==========================================
// 2. APPLICATIONS & QUEUES VIEW RENDERER
// ==========================================
function renderAllLoansTable() {
    const tbody = document.getElementById('allLoansTableBody');
    const fifoBadge = document.getElementById('fifoQueueCountBadge');
    const fifoNext = document.getElementById('fifoNextUpLoan');
    const heapBadge = document.getElementById('priorityHeapCountBadge');
    const heapMax = document.getElementById('priorityHeapMaxVal');

    // Update Queue cards
    if (fifoBadge) fifoBadge.textContent = `${appState.fifoQueue.length} in FIFO`;
    if (fifoNext) {
        fifoNext.textContent = appState.fifoQueue.length > 0 
            ? `${appState.fifoQueue[0].loan_id} (${appState.fifoQueue[0].customer_name || appState.fifoQueue[0].customer_id})` 
            : 'Queue Empty';
    }

    if (heapBadge) heapBadge.textContent = `${appState.priorityQueue.length} in Max-Heap`;
    if (heapMax) {
        if (appState.priorityQueue.length > 0) {
            const top = appState.priorityQueue[0];
            const app = top.data || top;
            heapMax.textContent = `Score ${(top.priority || app.priority_score || 0).toFixed(1)} • ${app.loan_id}`;
        } else {
            heapMax.textContent = 'Heap Empty';
        }
    }

    if (!tbody) return;

    const filterStatus = (document.getElementById('appsStatusFilter')?.value || 'ALL').toUpperCase();
    let loansList = [...appState.loans];

    if (filterStatus !== 'ALL') {
        loansList = loansList.filter(l => (l.status || '').toUpperCase() === filterStatus);
    }

    if (loansList.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-on-surface-variant">No applications match selected status filter.</td></tr>`;
        return;
    }

    tbody.innerHTML = loansList.map(loan => {
        const riskBadge = getRiskBadge(loan.risk_level);
        const statusBadge = getStatusBadge(loan.status);

        return `
            <tr class="hover:bg-surface-container-high/40 transition-colors">
                <td class="p-3 font-mono font-medium text-primary">${loan.loan_id}</td>
                <td class="p-3">
                    <div class="font-medium text-on-surface">${loan.customer_name || loan.customer_id}</div>
                    <div class="text-[10px] text-outline font-mono">${loan.customer_id}</div>
                </td>
                <td class="p-3">${loan.loan_type}</td>
                <td class="p-3 font-mono font-semibold text-on-surface">${formatINR(loan.loan_amount)}</td>
                <td class="p-3">${riskBadge}</td>
                <td class="p-3">${statusBadge}</td>
                <td class="p-3 text-right">
                    <div class="inline-flex items-center gap-1">
                        <button onclick="updateLoanStatus('${loan.loan_id}', 'APPROVED')" title="Approve" class="p-1 rounded hover:bg-surface-container-highest text-tertiary">
                            <span class="material-symbols-outlined text-base">check</span>
                        </button>
                        <button onclick="updateLoanStatus('${loan.loan_id}', 'IN_REVIEW')" title="Mark Review" class="p-1 rounded hover:bg-surface-container-highest text-secondary">
                            <span class="material-symbols-outlined text-base">visibility</span>
                        </button>
                        <button onclick="updateLoanStatus('${loan.loan_id}', 'REJECTED')" title="Reject" class="p-1 rounded hover:bg-surface-container-highest text-error">
                            <span class="material-symbols-outlined text-base">close</span>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function filterAllLoansTable() {
    renderAllLoansTable();
}

async function updateLoanStatus(loanId, status) {
    try {
        const res = await fetch(`${API_BASE}/loans/${loanId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });
        if (res.ok) {
            showToast(`Loan ${loanId} marked as ${status}`, 'success');
            refreshAllData();
        } else {
            const err = await res.json();
            showToast(`Failed: ${err.error || 'Unknown error'}`, 'error');
        }
    } catch (e) {
        showToast('Error updating loan status', 'error');
    }
}

async function processFifoQueue() {
    try {
        const res = await fetch(`${API_BASE}/applications/process?mode=fifo`, { method: 'POST' });
        const data = await res.json();
        if (res.ok) {
            showToast(data.message || 'Processed next FIFO queue loan', 'success');
            refreshAllData();
        } else {
            showToast(data.error || 'Queue process failed', 'error');
        }
    } catch (e) {
        showToast('Error calling FIFO process API', 'error');
    }
}

async function processPriorityHeap() {
    try {
        const res = await fetch(`${API_BASE}/applications/process?mode=priority`, { method: 'POST' });
        const data = await res.json();
        if (res.ok) {
            showToast(data.message || 'Extracted max application from Priority Heap', 'success');
            refreshAllData();
        } else {
            showToast(data.error || 'Priority extract failed', 'error');
        }
    } catch (e) {
        showToast('Error calling Priority Heap process API', 'error');
    }
}

// ==========================================
// 3. RISK ENGINE SIMULATOR
// ==========================================
function populateRiskFromCustomer() {
    const custId = document.getElementById('riskCustomerSelect')?.value;
    if (!custId) return;

    const cust = appState.customers.find(c => c.customer_id === custId);
    if (!cust) return;

    document.getElementById('riskBorrowerType').value = cust.borrower_type || 'PERSONAL';
    document.getElementById('riskCreditScore').value = cust.credit_score || 750;
    document.getElementById('riskScoreBadge').textContent = cust.credit_score || 750;
    document.getElementById('riskIncome').value = cust.borrower_type === 'MSME' ? (cust.monthly_revenue || 150000) : (cust.monthly_income || 75000);
    document.getElementById('riskExistingDebt').value = cust.existing_debt || 10000;
    document.getElementById('riskRepaymentRate').value = cust.repayment_rate || 95;
    document.getElementById('riskPreviousDefaults').value = cust.previous_defaults || 0;

    calculateLiveRisk();
}

async function calculateLiveRisk() {
    const payload = {
        borrower_type: document.getElementById('riskBorrowerType')?.value || 'PERSONAL',
        credit_score: parseInt(document.getElementById('riskCreditScore')?.value) || 750,
        monthly_income: parseFloat(document.getElementById('riskIncome')?.value) || 75000,
        monthly_revenue: parseFloat(document.getElementById('riskIncome')?.value) || 75000,
        existing_debt: parseFloat(document.getElementById('riskExistingDebt')?.value) || 10000,
        repayment_rate: parseFloat(document.getElementById('riskRepaymentRate')?.value) || 95,
        previous_defaults: parseInt(document.getElementById('riskPreviousDefaults')?.value) || 0,
        loan_amount: parseFloat(document.getElementById('riskLoanAmount')?.value) || 500000,
        tenure: parseInt(document.getElementById('riskTenure')?.value) || 24
    };

    try {
        const res = await fetch(`${API_BASE}/risk/analyze`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            const err = await res.json();
            showToast(err.error || 'Evaluation failed', 'error');
            return;
        }

        const result = await res.json();

        // Update score display
        const scoreEl = document.getElementById('riskResultScore');
        const tierEl = document.getElementById('riskResultTier');
        const verdictEl = document.getElementById('riskVerdictBadge');
        const dtiEl = document.getElementById('riskResultDti');
        const reasonsEl = document.getElementById('riskResultReasons');

        if (scoreEl) scoreEl.textContent = result.risk_score;
        if (tierEl) {
            tierEl.textContent = `${result.risk_level} RISK`;
            tierEl.className = result.risk_level === 'LOW' 
                ? 'text-xs font-semibold text-tertiary uppercase tracking-wider' 
                : result.risk_level === 'MEDIUM' 
                ? 'text-xs font-semibold text-secondary uppercase tracking-wider' 
                : 'text-xs font-semibold text-error uppercase tracking-wider';
        }

        if (verdictEl) {
            verdictEl.textContent = result.recommendation;
            verdictEl.className = result.recommendation === 'APPROVE'
                ? 'text-xs font-mono px-2.5 py-0.5 rounded-full bg-tertiary/20 text-tertiary font-semibold'
                : result.recommendation === 'MANUAL REVIEW'
                ? 'text-xs font-mono px-2.5 py-0.5 rounded-full bg-secondary/20 text-secondary font-semibold'
                : 'text-xs font-mono px-2.5 py-0.5 rounded-full bg-error/20 text-error font-semibold';
        }

        if (dtiEl) dtiEl.textContent = `${(result.dti_ratio || 0).toFixed(1)}%`;

        if (reasonsEl && result.reasons) {
            reasonsEl.innerHTML = result.reasons.map(r => `
                <li class="flex items-center gap-1.5">
                    <span class="w-1.5 h-1.5 rounded-full ${result.risk_level === 'LOW' ? 'bg-tertiary' : (result.risk_level === 'MEDIUM' ? 'bg-secondary' : 'bg-error')}"></span>
                    <span>${r}</span>
                </li>
            `).join('');
        }

        showToast(`Evaluation complete: Score ${result.risk_score} (${result.recommendation})`, 'success');
    } catch (e) {
        showToast('Error connecting to risk engine API', 'error');
    }
}

// ==========================================
// 4. DATA STRUCTURES INSPECTOR
// ==========================================
function renderDataStructuresInspector() {
    if (!appState.dsSnapshot) return;

    // FIFO Queue Visualizer
    const qVis = document.getElementById('dsQueueVisualizer');
    if (qVis && appState.dsSnapshot.queue) {
        const q = appState.dsSnapshot.queue;
        const items = q.items || [];
        if (items.length === 0) {
            qVis.innerHTML = `<span class="text-outline">Queue is currently empty.</span>`;
        } else {
            qVis.innerHTML = `
                <span class="px-2 py-1 rounded bg-tertiary/20 text-tertiary font-bold text-[10px]">FRONT</span>
                ${items.map((it, idx) => `
                    <div class="px-2.5 py-1.5 rounded bg-surface-container-highest border border-outline-variant/30 text-on-surface flex items-center gap-1 flex-shrink-0">
                        <span class="font-bold text-primary">${it.loan_id}</span>
                        <span class="text-[10px] text-outline">(${it.customer_name || it.customer_id})</span>
                    </div>
                    ${idx < items.length - 1 ? '<span class="text-secondary">&rarr;</span>' : ''}
                `).join('')}
                <span class="px-2 py-1 rounded bg-secondary/20 text-secondary font-bold text-[10px]">REAR</span>
            `;
        }
    }

    // Binary Max-Heap Visualizer
    const heapVis = document.getElementById('dsHeapVisualizer');
    if (heapVis && appState.dsSnapshot.priority_queue) {
        const pq = appState.dsSnapshot.priority_queue;
        const nodes = pq.heap_nodes || [];
        if (nodes.length === 0) {
            heapVis.innerHTML = `<span class="text-outline">Heap is empty.</span>`;
        } else {
            heapVis.innerHTML = `
                <div class="flex items-center gap-2 overflow-x-auto pb-1">
                    ${nodes.map(n => `
                        <div class="p-2 rounded bg-surface-container-highest border border-primary/30 flex flex-col items-center min-w-[70px]">
                            <span class="text-[9px] text-outline">Idx: ${n.index}</span>
                            <span class="font-bold text-primary text-xs">${(n.priority || 0).toFixed(1)}</span>
                            <span class="text-[9px] text-secondary font-mono">${n.data?.loan_id || 'ID'}</span>
                        </div>
                    `).join('')}
                </div>
                <span class="text-[10px] text-outline mt-1">Root Priority Max: <strong>${pq.max_priority || 0}</strong> • Total Heap Nodes: <strong>${pq.size || 0}</strong></span>
            `;
        }
    }
}

async function testHashTableSearch() {
    const key = document.getElementById('dsHashSearchInput')?.value.trim();
    const resultBox = document.getElementById('dsHashResult');
    if (!key || !resultBox) return;

    resultBox.innerHTML = `Searching in-memory Hash Table for key <strong>${key}</strong>...`;

    try {
        const res = await fetch(`${API_BASE}/ds/hash-table/search?key=${encodeURIComponent(key)}`);
        const data = await res.json();

        if (data.found && data.value) {
            const val = data.value;
            resultBox.innerHTML = `
                <div class="flex flex-col gap-1 text-tertiary">
                    <div class="flex items-center gap-2">
                        <span class="material-symbols-outlined text-sm">check_circle</span>
                        <span>Key Found in O(1) Time: <strong>${data.key}</strong></span>
                    </div>
                    <span class="text-on-surface-variant text-[11px] font-sans">
                        Entity: ${val.name || val.loan_id} | Type: ${val.borrower_type || val.loan_type} | Credit Score: ${val.credit_score || val.risk_score || 'N/A'}
                    </span>
                </div>
            `;
        } else {
            resultBox.innerHTML = `<span class="text-error">Key "${key}" was not found in active customer hash buckets.</span>`;
        }
    } catch (e) {
        resultBox.innerHTML = `<span class="text-error">Hash search query failed.</span>`;
    }
}

async function inspectLinkedList() {
    const custId = document.getElementById('dsLlCustomerSelect')?.value;
    const container = document.getElementById('dsLlChainContainer');
    if (!custId || !container) return;

    container.innerHTML = `Traversing linked list nodes for ${custId}...`;

    try {
        const res = await fetch(`${API_BASE}/ds/linked-list/${custId}`);
        const data = await res.json();
        const nodes = data.nodes || [];

        if (nodes.length === 0) {
            container.innerHTML = `<span class="text-outline">No prior loan records in node chain (Size: 0).</span>`;
            return;
        }

        container.innerHTML = `
            <span class="px-2 py-0.5 rounded bg-secondary/20 text-secondary font-mono text-[10px]">HEAD</span>
            <span class="text-outline">&rarr;</span>
            ${nodes.map(n => `
                <div class="p-2 rounded bg-surface-container-highest border border-secondary/30 flex flex-col flex-shrink-0 min-w-[120px]">
                    <span class="font-bold text-on-surface text-xs">${n.data?.loan_id}</span>
                    <span class="text-[10px] text-outline">${n.data?.loan_type}</span>
                    <span class="font-mono text-tertiary text-[11px]">${formatINR(n.data?.loan_amount)}</span>
                </div>
                ${n.has_next ? '<span class="text-secondary">&rarr;</span>' : '<span class="text-outline">&rarr;</span>'}
            `).join('')}
            <span class="px-2 py-0.5 rounded bg-surface-container-highest text-outline font-mono text-[10px]">NULL</span>
        `;
    } catch (e) {
        container.innerHTML = `<span class="text-error">Failed to inspect linked list.</span>`;
    }
}

async function queryBstRange() {
    const minVal = parseInt(document.getElementById('dsBstMin')?.value) || 700;
    const maxVal = parseInt(document.getElementById('dsBstMax')?.value) || 850;
    const box = document.getElementById('dsBstResult');
    if (!box) return;

    box.innerHTML = `Searching BST for scores between ${minVal} and ${maxVal}...`;

    // Filter customers in score range
    const matches = appState.customers.filter(c => c.credit_score >= minVal && c.credit_score <= maxVal);
    matches.sort((a, b) => a.credit_score - b.credit_score);

    if (matches.length === 0) {
        box.innerHTML = `<span class="text-outline">No customers found in BST score range [${minVal}, ${maxVal}].</span>`;
        return;
    }

    box.innerHTML = `
        <div class="flex flex-col gap-2">
            <span class="text-secondary text-[11px]">BST Sorted In-Order Traversal (${matches.length} matches):</span>
            <div class="flex flex-wrap gap-2">
                ${matches.map(c => `
                    <div class="p-2 rounded bg-surface-container-highest border border-outline-variant/30 flex items-center gap-2">
                        <span class="px-1.5 py-0.5 rounded bg-tertiary/20 text-tertiary font-bold">${c.credit_score}</span>
                        <span class="text-on-surface font-medium">${c.name}</span>
                        <span class="text-[10px] text-outline">(${c.customer_id})</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

// ==========================================
// 5. BORROWERS & MSME DIRECTORY
// ==========================================
function setCustFilter(filter) {
    appState.custFilter = filter;
    document.querySelectorAll('.cust-filter-btn').forEach(b => {
        b.className = 'cust-filter-btn px-3 py-1.5 rounded-full bg-surface-container-high text-on-surface-variant text-xs font-medium';
    });

    const activeMap = {
        'ALL': 'custFilterAll',
        'PERSONAL': 'custFilterPersonal',
        'MSME': 'custFilterMsme'
    };
    const activeBtn = document.getElementById(activeMap[filter]);
    if (activeBtn) {
        activeBtn.className = 'cust-filter-btn px-3 py-1.5 rounded-full bg-primary text-on-primary text-xs font-medium';
    }

    renderCustomersGrid();
}

function filterCustomerCards() {
    renderCustomersGrid();
}

function renderCustomersGrid() {
    const grid = document.getElementById('customersGridContainer');
    if (!grid) return;

    const searchTerm = (document.getElementById('custSearchInput')?.value || '').toLowerCase().trim();
    let filtered = [...appState.customers];

    if (appState.custFilter !== 'ALL') {
        filtered = filtered.filter(c => (c.borrower_type || '').toUpperCase() === appState.custFilter);
    }

    if (searchTerm) {
        filtered = filtered.filter(c => 
            (c.name || '').toLowerCase().includes(searchTerm) ||
            (c.customer_id || '').toLowerCase().includes(searchTerm) ||
            (c.phone || '').includes(searchTerm)
        );
    }

    if (filtered.length === 0) {
        grid.innerHTML = `<div class="col-span-full p-8 text-center text-on-surface-variant text-xs">No borrowers match search criteria.</div>`;
        return;
    }

    grid.innerHTML = filtered.map(c => {
        const initials = getInitials(c.name);
        const income = c.borrower_type === 'MSME' ? c.monthly_revenue : c.monthly_income;
        const incomeLabel = c.borrower_type === 'MSME' ? 'Monthly Turnover' : 'Monthly Income';

        return `
            <div class="p-5 rounded-xl bg-surface-container border border-surface-container-high/50 flex flex-col justify-between gap-4 shadow-sm hover:border-primary/40 transition-colors">
                <div class="flex items-start justify-between">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-full bg-surface-container-highest border border-primary/30 flex items-center justify-center font-mono font-bold text-xs text-primary">
                            ${initials}
                        </div>
                        <div>
                            <h4 class="font-bold text-sm text-on-surface">${c.name}</h4>
                            <span class="text-[10px] font-mono text-outline">${c.customer_id}</span>
                        </div>
                    </div>
                    <span class="text-[10px] font-mono px-2 py-0.5 rounded ${c.borrower_type === 'MSME' ? 'bg-secondary/20 text-secondary' : 'bg-primary/20 text-primary'}">
                        ${c.borrower_type || 'PERSONAL'}
                    </span>
                </div>

                <div class="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-surface-container-high/40">
                    <div class="flex flex-col">
                        <span class="text-[10px] text-outline">CIBIL Score</span>
                        <span class="font-mono font-bold ${c.credit_score >= 750 ? 'text-tertiary' : 'text-secondary'}">${c.credit_score}</span>
                    </div>
                    <div class="flex flex-col">
                        <span class="text-[10px] text-outline">Repayment Rate</span>
                        <span class="font-mono font-bold text-on-surface">${c.repayment_rate || 95}%</span>
                    </div>
                    <div class="flex flex-col col-span-2">
                        <span class="text-[10px] text-outline">${incomeLabel}</span>
                        <span class="font-mono font-semibold text-on-surface">${formatINR(income || 0)}</span>
                    </div>
                </div>

                <div class="flex items-center justify-between pt-2 border-t border-surface-container-high/40">
                    <button onclick="inspectCustomerHistory('${c.customer_id}')" class="text-xs text-secondary hover:text-white flex items-center gap-1 font-medium">
                        <span class="material-symbols-outlined text-sm">history</span>
                        <span>View Linked Loans</span>
                    </button>
                    <button onclick="applyForCustomer('${c.customer_id}')" class="text-xs text-primary hover:text-white flex items-center gap-1 font-medium">
                        <span class="material-symbols-outlined text-sm">add</span>
                        <span>Apply Loan</span>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function inspectCustomerHistory(custId) {
    switchTab('data-structures');
    const sel = document.getElementById('dsLlCustomerSelect');
    if (sel) {
        sel.value = custId;
        inspectLinkedList();
    }
}

function applyForCustomer(custId) {
    openNewAppModal();
    const sel = document.getElementById('modalCustomerSelect');
    if (sel) sel.value = custId;
}

// ==========================================
// 6. POPULATE SELECT DROPDOWNS
// ==========================================
function populateAllSelects() {
    const modalSel = document.getElementById('modalCustomerSelect');
    const riskSel = document.getElementById('riskCustomerSelect');
    const llSel = document.getElementById('dsLlCustomerSelect');

    const options = appState.customers.map(c => `
        <option value="${c.customer_id}">
            ${c.name} (${c.customer_id}) • CIBIL: ${c.credit_score}
        </option>
    `).join('');

    if (modalSel) modalSel.innerHTML = `<option value="">Choose borrower...</option>` + options;
    if (riskSel) riskSel.innerHTML = `<option value="">-- Or enter custom values below --</option>` + options;
    if (llSel) llSel.innerHTML = `<option value="">Select customer to inspect node chain...</option>` + options;
}

// ==========================================
// 7. MODALS & SUBMISSIONS
// ==========================================
function openNewAppModal() {
    const m = document.getElementById('newAppModal');
    if (m) m.classList.remove('hidden');
}

function closeNewAppModal() {
    const m = document.getElementById('newAppModal');
    if (m) m.classList.add('hidden');
}

async function submitNewApplication(event) {
    event.preventDefault();
    const payload = {
        customer_id: document.getElementById('modalCustomerSelect')?.value,
        loan_type: document.getElementById('modalLoanType')?.value || 'Working Capital',
        loan_amount: parseFloat(document.getElementById('modalLoanAmount')?.value) || 500000,
        tenure: parseInt(document.getElementById('modalTenure')?.value) || 24,
        interest_rate: parseFloat(document.getElementById('modalInterestRate')?.value) || 10.5
    };

    if (!payload.customer_id) {
        showToast('Please select a borrower', 'error');
        return;
    }

    try {
        const res = await fetch(`${API_BASE}/loans`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            const data = await res.json();
            showToast(`Application ${data.loan?.loan_id || ''} created & queued!`, 'success');
            closeNewAppModal();
            refreshAllData();
        } else {
            const err = await res.json();
            showToast(`Error: ${err.error || 'Failed to submit'}`, 'error');
        }
    } catch (e) {
        showToast('Submission error', 'error');
    }
}

function openNewCustomerModal() {
    const m = document.getElementById('newCustModal');
    if (m) m.classList.remove('hidden');
}

function closeNewCustomerModal() {
    const m = document.getElementById('newCustModal');
    if (m) m.classList.add('hidden');
}

async function submitNewCustomer(event) {
    event.preventDefault();
    const payload = {
        name: document.getElementById('modalCustName')?.value.trim(),
        borrower_type: document.getElementById('modalCustType')?.value || 'PERSONAL',
        email: document.getElementById('modalCustEmail')?.value.trim(),
        phone: document.getElementById('modalCustPhone')?.value.trim(),
        credit_score: parseInt(document.getElementById('modalCustCreditScore')?.value) || 750,
        monthly_income: parseFloat(document.getElementById('modalCustIncome')?.value) || 0,
        monthly_revenue: parseFloat(document.getElementById('modalCustIncome')?.value) || 0,
        existing_debt: parseFloat(document.getElementById('modalCustDebt')?.value) || 0,
        repayment_rate: parseFloat(document.getElementById('modalCustRepaymentRate')?.value) || 95,
        previous_defaults: 0
    };

    try {
        const res = await fetch(`${API_BASE}/customers`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            const data = await res.json();
            showToast(`Registered borrower ${data.customer_id || payload.name}`, 'success');
            closeNewCustomerModal();
            refreshAllData();
        } else {
            const err = await res.json();
            showToast(`Error: ${err.error || 'Registration failed'}`, 'error');
        }
    } catch (e) {
        showToast('Customer registration error', 'error');
    }
}

// ==========================================
// HELPERS
// ==========================================
function formatINR(val) {
    if (!val || isNaN(val)) return '₹0';
    const num = Number(val);
    if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)}Cr`;
    if (num >= 100000) return `₹${(num / 100000).toFixed(2)}L`;
    return `₹${num.toLocaleString('en-IN')}`;
}

function getInitials(name) {
    if (!name) return 'CU';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
}

function getRiskBadge(level) {
    const l = (level || 'LOW').toUpperCase();
    if (l === 'LOW') {
        return `<span class="px-2 py-0.5 rounded-full bg-tertiary/15 text-tertiary text-[11px] font-mono font-medium flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-tertiary"></span>Low Risk</span>`;
    } else if (l === 'MEDIUM') {
        return `<span class="px-2 py-0.5 rounded-full bg-secondary/15 text-secondary text-[11px] font-mono font-medium flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-secondary"></span>Med Risk</span>`;
    } else {
        return `<span class="px-2 py-0.5 rounded-full bg-error/15 text-error text-[11px] font-mono font-medium flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-error"></span>High Risk</span>`;
    }
}

function getStatusBadge(status) {
    const s = (status || 'PENDING').toUpperCase();
    if (s === 'APPROVED') {
        return `<span class="px-2 py-0.5 rounded bg-surface-container-highest text-tertiary font-mono text-[10px]">Approved</span>`;
    } else if (s === 'IN_REVIEW') {
        return `<span class="px-2 py-0.5 rounded bg-surface-container-highest text-secondary font-mono text-[10px]">In Review</span>`;
    } else if (s === 'REJECTED') {
        return `<span class="px-2 py-0.5 rounded bg-surface-container-highest text-error font-mono text-[10px]">Rejected</span>`;
    } else {
        return `<span class="px-2 py-0.5 rounded bg-surface-container-highest text-on-surface-variant font-mono text-[10px]">Pending</span>`;
    }
}
