/**
 * FinSight Application Frontend Logic
 * Full-Stack API Integration, Chart.js Visualizations, Custom DS Engine Inspector, & Faculty Demo Mode
 */

const API_BASE = window.location.origin.includes('http') 
    ? `${window.location.origin}/api` 
    : 'http://127.0.0.1:5000/api';

// Chart instances
let loanTrendChartInstance = null;
let riskDistChartInstance = null;
let approvalChartInstance = null;
let borrowerCompChartInstance = null;

// Application State
let currentTab = 'dashboard';
let currentDsTab = 'hash-table';
let currentApplicationFilter = 'ALL';
let currentDemoStep = 1;

document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initModals();
    initForms();
    initDsInspector();
    initFacultyDemo();

    // Initial Data Load
    loadDashboardData();
});

// Toast Notifications
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<i class="fa-solid ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i> ${message}`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.remove();
    }, 4000);
}

// Format Currency INR
function formatINR(val) {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);
}

/* ==========================================================================
   Navigation & Tabs
   ========================================================================== */
function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const tabName = item.getAttribute('data-tab');
            switchTab(tabName);
        });
    });
}

function switchTab(tabName) {
    currentTab = tabName;
    
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));

    const targetNav = document.querySelector(`.nav-item[data-tab="${tabName}"]`);
    const targetContent = document.getElementById(`tab-${tabName}`);

    if (targetNav) targetNav.classList.add('active');
    if (targetContent) targetContent.classList.add('active');

    // Update Header Titles
    const titleMap = {
        'dashboard': ['Analytics Dashboard', 'Real-time credit risk statistics & loan portfolio metrics'],
        'customers': ['Customer Management', 'Customer Directory indexed via Hash Table & BST'],
        'applications': ['Loan Application Queue', 'Incoming loan pipeline (FIFO Queue & Max-Heap Priority Queue)'],
        'risk-analyzer': ['Credit Risk Engine', 'Transparent rule-based scoring algorithm'],
        'ds-engine': ['Data Structures Visualizer Engine', 'Live state inspection & interactive operations on custom DS']
    };

    if (titleMap[tabName]) {
        document.getElementById('pageTitle').innerText = titleMap[tabName][0];
        document.getElementById('pageSubtitle').innerText = titleMap[tabName][1];
    }

    // Trigger tab-specific loads
    if (tabName === 'dashboard') loadDashboardData();
    if (tabName === 'customers') loadCustomersData();
    if (tabName === 'applications') loadLoansData();
    if (tabName === 'ds-engine') loadDsVisualizer(currentDsTab);
}

/* ==========================================================================
   TAB 1: Dashboard & Chart.js Integration
   ========================================================================== */
async function loadDashboardData() {
    try {
        const res = await fetch(`${API_BASE}/analytics/dashboard`);
        if (!res.ok) throw new Error('Failed to fetch dashboard metrics');
        const metrics = await res.json();

        // Update Stat Cards
        document.getElementById('statTotalCustomers').innerText = metrics.total_customers;
        document.getElementById('statTotalValue').innerText = formatINR(metrics.total_loan_value);
        document.getElementById('statTotalApps').innerText = metrics.total_applications;
        document.getElementById('statApproved').innerText = metrics.approved_loans;
        document.getElementById('statApprovalRate').innerText = `${metrics.approval_rate}% Approval Rate`;
        document.getElementById('statPending').innerText = metrics.pending_loans;
        document.getElementById('queueCountBadge').innerText = metrics.pending_loans;
        document.getElementById('statHighRisk').innerText = `${metrics.high_risk_percentage}% High Risk`;
        document.getElementById('statDefaultRate').innerText = `${metrics.default_rate}% Default Rate`;

        // Render Charts
        renderLoanTrendChart();
        renderRiskDistChart(metrics);
        renderApprovalChart(metrics);
        renderBorrowerCompChart();
    } catch (err) {
        console.error('Dashboard load error:', err);
    }
}

async function renderLoanTrendChart() {
    try {
        const res = await fetch(`${API_BASE}/analytics/loan-trends`);
        const data = await res.json();
        
        const labels = data.map(d => d.month || 'Recent');
        const counts = data.map(d => d.count);
        const amounts = data.map(d => d.total_amount / 100000); // in Lakhs

        const ctx = document.getElementById('loanTrendChart').getContext('2d');
        if (loanTrendChartInstance) loanTrendChartInstance.destroy();

        loanTrendChartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Loan Volume (₹ Lakhs)',
                        data: amounts,
                        borderColor: '#00f2fe',
                        backgroundColor: 'rgba(0, 242, 254, 0.1)',
                        tension: 0.4,
                        fill: true
                    },
                    {
                        label: 'Applications Count',
                        data: counts,
                        borderColor: '#6366f1',
                        borderDash: [5, 5],
                        tension: 0.4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { labels: { color: '#94a3b8' } } },
                scales: {
                    x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' } },
                    y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' } }
                }
            }
        });
    } catch (e) { console.error(e); }
}

function renderRiskDistChart(metrics) {
    const ctx = document.getElementById('riskDistChart').getContext('2d');
    if (riskDistChartInstance) riskDistChartInstance.destroy();

    riskDistChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Low Risk (80-100)', 'Medium Risk (50-79)', 'High Risk (0-49)'],
            datasets: [{
                data: [metrics.low_risk_percentage, metrics.medium_risk_percentage, metrics.high_risk_percentage],
                backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8' } } }
        }
    });
}

function renderApprovalChart(metrics) {
    const ctx = document.getElementById('approvalChart').getContext('2d');
    if (approvalChartInstance) approvalChartInstance.destroy();

    approvalChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Approved', 'Pending', 'Rejected'],
            datasets: [{
                label: 'Applications',
                data: [metrics.approved_loans, metrics.pending_loans, metrics.rejected_loans],
                backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { ticks: { color: '#94a3b8' }, grid: { display: false } },
                y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' } }
            }
        }
    });
}

async function renderBorrowerCompChart() {
    try {
        const res = await fetch(`${API_BASE}/analytics/borrower-comparison`);
        const data = await res.json();

        const labels = data.map(d => d.borrower_type);
        const amounts = data.map(d => d.total_amount / 100000);
        const avgScores = data.map(d => d.avg_risk_score);

        const ctx = document.getElementById('borrowerCompChart').getContext('2d');
        if (borrowerCompChartInstance) borrowerCompChartInstance.destroy();

        borrowerCompChartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Total Capital (₹ Lakhs)',
                        data: amounts,
                        backgroundColor: '#6366f1',
                        borderRadius: 6
                    },
                    {
                        label: 'Avg Credit Risk Score',
                        data: avgScores,
                        backgroundColor: '#a855f7',
                        borderRadius: 6
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { labels: { color: '#94a3b8' } } },
                scales: {
                    x: { ticks: { color: '#94a3b8' } },
                    y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' } }
                }
            }
        });
    } catch (e) { console.error(e); }
}

/* ==========================================================================
   TAB 2: Customers Management
   ========================================================================== */
async function loadCustomersData(searchQuery = '') {
    try {
        const url = searchQuery 
            ? `${API_BASE}/customers/search?q=${encodeURIComponent(searchQuery)}` 
            : `${API_BASE}/customers`;
            
        const res = await fetch(url);
        const customers = await res.json();

        const tbody = document.getElementById('customersTableBody');
        tbody.innerHTML = '';

        if (customers.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; color: var(--text-muted);">No customers found matching search query.</td></tr>`;
            return;
        }

        customers.forEach(c => {
            const incomeVal = c.borrower_type === 'MSME' ? c.monthly_revenue : c.monthly_income;
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong class="font-mono text-cyan">${c.customer_id}</strong></td>
                <td><strong>${c.name}</strong><br><small style="color:var(--text-muted);">${c.email}</small></td>
                <td><span class="badge ${c.borrower_type === 'MSME' ? 'badge-medium' : 'badge-low'}">${c.borrower_type}</span></td>
                <td>${formatINR(incomeVal)}</td>
                <td><span class="font-mono" style="font-weight:700;">${c.credit_score}</span></td>
                <td>${c.repayment_rate}%</td>
                <td>${c.previous_defaults > 0 ? `<span class="text-rose">${c.previous_defaults} Default(s)</span>` : '<span class="text-emerald">0</span>'}</td>
                <td>
                    <button class="btn btn-sm btn-outline-cyan" onclick="viewCustomerHistory('${c.customer_id}', '${c.name}')"><i class="fa-solid fa-link"></i> History LL</button>
                    <button class="btn-icon" onclick="deleteCustomer('${c.customer_id}')" style="display:inline-flex; vertical-align:middle;"><i class="fa-solid fa-trash"></i></button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (e) { console.error(e); }
}

async function viewCustomerHistory(customerId, customerName) {
    try {
        const res = await fetch(`${API_BASE}/customers/${customerId}`);
        const data = await res.json();

        document.getElementById('historyModalTitle').innerText = `Linked List History for ${customerName} (${customerId})`;
        const container = document.getElementById('linkedListHistoryContainer');
        container.innerHTML = '';

        const history = data.loan_history || [];
        if (history.length === 0) {
            container.innerHTML = `<p style="color:var(--text-muted); text-align:center;">No loan history nodes found for this customer.</p>`;
        } else {
            let html = `<div style="display:flex; flex-direction:column; gap:0.85rem;">`;
            history.forEach((node, idx) => {
                html += `
                    <div class="chain-node" style="padding:1rem; border-radius:10px; background: rgba(0,242,254,0.05); border: 1px solid var(--accent-cyan);">
                        <div style="display:flex; justify-content:space-between; margin-bottom:0.4rem;">
                            <strong class="text-cyan">Node #${idx + 1}: ${node.loan_id}</strong>
                            <span class="badge badge-${node.status.toLowerCase()}">${node.status}</span>
                        </div>
                        <p style="font-size:0.85rem;">Type: ${node.loan_type} | Amount: ${formatINR(node.loan_amount)} | Tenure: ${node.tenure}m</p>
                        <small style="color:var(--text-muted);">Risk Score: ${node.risk_score} (${node.risk_level}) | Priority: ${node.priority_score}</small>
                        ${idx < history.length - 1 ? `<div style="text-align:center; color:var(--accent-cyan); font-size:1.2rem; margin-top:0.5rem;"><i class="fa-solid fa-arrow-down"></i> next_pointer</div>` : ''}
                    </div>
                `;
            });
            html += `</div>`;
            container.innerHTML = html;
        }

        openModal('customerHistoryModal');
    } catch (e) { console.error(e); }
}

async function deleteCustomer(customerId) {
    if (!confirm(`Are you sure you want to delete customer ${customerId}?`)) return;
    try {
        const res = await fetch(`${API_BASE}/customers/${customerId}`, { method: 'DELETE' });
        const data = await res.json();
        if (res.ok) {
            showToast(`Customer ${customerId} deleted`, 'success');
            loadCustomersData();
            loadDashboardData();
        } else {
            showToast(data.error || 'Delete failed', 'error');
        }
    } catch (e) { showToast('Error deleting customer', 'error'); }
}

/* ==========================================================================
   TAB 3: Loan Applications Queue & Heap
   ========================================================================== */
async function loadLoansData() {
    try {
        const res = await fetch(`${API_BASE}/loans`);
        const loans = await res.json();

        const tbody = document.getElementById('loansTableBody');
        tbody.innerHTML = '';

        const filteredLoans = currentApplicationFilter === 'ALL' 
            ? loans 
            : loans.filter(l => l.status === currentApplicationFilter);

        if (filteredLoans.length === 0) {
            tbody.innerHTML = `<tr><td colspan="10" style="text-align:center; color: var(--text-muted);">No loan applications matching filter "${currentApplicationFilter}".</td></tr>`;
            return;
        }

        filteredLoans.forEach(l => {
            const riskBadgeClass = l.risk_level === 'LOW' ? 'badge-low' : (l.risk_level === 'MEDIUM' ? 'badge-medium' : 'badge-high');
            const statusBadgeClass = l.status === 'APPROVED' ? 'badge-approved' : (l.status === 'PENDING' ? 'badge-pending' : 'badge-rejected');

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong class="font-mono text-cyan">${l.loan_id}</strong></td>
                <td><span class="font-mono">${l.customer_id}</span><br><small style="color:var(--text-muted);">${l.customer_name || ''}</small></td>
                <td>${l.loan_type}</td>
                <td><strong>${formatINR(l.loan_amount)}</strong></td>
                <td>${l.tenure}m</td>
                <td><span style="font-weight:800;">${l.risk_score}</span>/100</td>
                <td><span class="badge ${riskBadgeClass}">${l.risk_level}</span></td>
                <td><span class="font-mono text-purple" style="font-weight:700;">${l.priority_score}</span></td>
                <td><span class="badge ${statusBadgeClass}">${l.status}</span></td>
                <td>
                    ${l.status === 'PENDING' || l.status === 'IN_REVIEW' ? `
                        <button class="btn btn-sm btn-emerald" onclick="updateLoanStatus('${l.loan_id}', 'APPROVED')"><i class="fa-solid fa-check"></i></button>
                        <button class="btn btn-sm btn-rose" onclick="updateLoanStatus('${l.loan_id}', 'REJECTED')"><i class="fa-solid fa-xmark"></i></button>
                    ` : '<span style="color:var(--text-muted); font-size:0.75rem;">Processed</span>'}
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (e) { console.error(e); }
}

async function updateLoanStatus(loanId, newStatus) {
    try {
        const res = await fetch(`${API_BASE}/loans/${loanId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
        });
        if (res.ok) {
            showToast(`Loan ${loanId} updated to ${newStatus}`, 'success');
            loadLoansData();
            loadDashboardData();
        }
    } catch (e) { showToast('Status update failed', 'error'); }
}

async function processQueue(mode = 'fifo') {
    try {
        const res = await fetch(`${API_BASE}/applications/process?mode=${mode}`, { method: 'POST' });
        const data = await res.json();
        if (res.ok && data.processed_application) {
            showToast(`${data.message} -> Status: ${data.new_status}`, 'success');
            loadLoansData();
            loadDashboardData();
            if (currentTab === 'ds-engine') loadDsVisualizer(currentDsTab);
        } else {
            showToast(data.message || 'No pending applications in queue', 'info');
        }
    } catch (e) { showToast('Failed to process application', 'error'); }
}

/* ==========================================================================
   TAB 4: Credit Risk Analysis Engine Form
   ========================================================================== */
async function runRiskAnalysis(e) {
    if (e) e.preventDefault();

    const payload = {
        name: document.getElementById('risk_name').value,
        borrower_type: document.getElementById('risk_borrower_type').value,
        monthly_income: parseFloat(document.getElementById('risk_income').value),
        existing_debt: parseFloat(document.getElementById('risk_debt').value || 0),
        loan_amount: parseFloat(document.getElementById('risk_amount').value),
        credit_score: parseInt(document.getElementById('risk_credit_score').value),
        repayment_rate: parseFloat(document.getElementById('risk_repayment_rate').value || 95),
        previous_defaults: parseInt(document.getElementById('risk_defaults').value || 0)
    };

    try {
        const res = await fetch(`${API_BASE}/risk/analyze`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (!res.ok) {
            showToast(data.error || 'Risk calculation error', 'error');
            return;
        }

        renderRiskOutput(data);
    } catch (err) {
        showToast('Error communicating with Risk Engine', 'error');
    }
}

function renderRiskOutput(res) {
    const container = document.getElementById('riskOutputContainer');
    const levelClass = res.risk_level.toLowerCase();
    const recClass = res.recommendation === 'APPROVE' ? 'approve' : (res.recommendation === 'MANUAL REVIEW' ? 'manual' : 'reject');

    let reasonsHtml = '';
    res.reasons.forEach(r => {
        const isPos = r.includes('Excellent') || r.includes('Good') || r.includes('Healthy') || r.includes('Strong') || r.includes('Clean');
        const icon = isPos ? '<i class="fa-solid fa-circle-check text-emerald"></i>' : '<i class="fa-solid fa-triangle-exclamation text-amber"></i>';
        reasonsHtml += `<li>${icon} ${r}</li>`;
    });

    container.innerHTML = `
        <div class="risk-score-dial-card">
            <div class="score-meter-circle ${levelClass}">
                <span class="score-num text-${levelClass === 'low' ? 'emerald' : (levelClass === 'medium' ? 'amber' : 'rose')}">${res.risk_score}</span>
                <span class="score-max">OUT OF 100</span>
            </div>
            <div class="recommendation-banner ${recClass}">${res.recommendation} (RISK LEVEL: ${res.risk_level})</div>
            <p style="margin-top:0.75rem; font-size:0.85rem; color:var(--text-secondary);">
                Estimated Debt-to-Income (DTI) Ratio: <strong>${res.dti_ratio}%</strong>
            </p>
        </div>

        <div style="margin-top:1rem;">
            <h4 style="margin-bottom:0.5rem; font-size:0.9rem; color:var(--text-secondary);">Explainable Risk Scoring Factors:</h4>
            <ul class="reasons-list">
                ${reasonsHtml}
            </ul>
        </div>
    `;
}

/* ==========================================================================
   TAB 5: DS Engine Inspector & Visualizers
   ========================================================================== */
function initDsInspector() {
    const dsPills = document.querySelectorAll('.ds-pill');
    dsPills.forEach(pill => {
        pill.addEventListener('click', () => {
            dsPills.forEach(p => p.classList.remove('active'));
            document.querySelectorAll('.ds-panel').forEach(p => p.classList.remove('active'));
            
            pill.classList.add('active');
            const dsName = pill.getAttribute('data-ds');
            currentDsTab = dsName;
            document.getElementById(`ds-${dsName}`).classList.add('active');
            loadDsVisualizer(dsName);
        });
    });

    // Action handlers
    document.getElementById('htSearchBtn').addEventListener('click', htSearchAction);
    document.getElementById('htDeleteBtn').addEventListener('click', htDeleteAction);
    document.getElementById('queueEnqueueBtn').addEventListener('click', queueEnqueueAction);
    document.getElementById('queueDequeueBtn').addEventListener('click', queueDequeueAction);
    document.getElementById('heapInsertBtn').addEventListener('click', heapInsertAction);
    document.getElementById('heapExtractBtn').addEventListener('click', heapExtractAction);
    document.getElementById('bstSearchBtn').addEventListener('click', bstSearchAction);
    document.getElementById('bstInorderBtn').addEventListener('click', bstInorderAction);
}

async function loadDsVisualizer(dsName) {
    if (dsName === 'hash-table') {
        const res = await fetch(`${API_BASE}/ds/hash-table`);
        const data = await res.json();
        
        document.getElementById('htStatsStrip').innerHTML = `
            <span class="badge badge-low">Capacity: ${data.capacity}</span>
            <span class="badge badge-medium">Items: ${data.total_items}</span>
            <span class="badge badge-high">Load Factor: ${data.load_factor}</span>
        `;

        const visualizer = document.getElementById('htVisualizer');
        visualizer.innerHTML = '';

        data.buckets.forEach(b => {
            if (b.chain.length > 0) {
                const card = document.createElement('div');
                card.className = 'bucket-card';
                let chainHtml = '';
                b.chain.forEach(node => {
                    const name = typeof node.value === 'object' ? node.value.name : node.value;
                    chainHtml += `<div class="chain-node"><span class="key">${node.key}</span> <span>${name}</span></div>`;
                });
                card.innerHTML = `<div class="bucket-header">Bucket [${b.bucket_index}] (${b.chain.length} node)</div><div class="chain-nodes">${chainHtml}</div>`;
                visualizer.appendChild(card);
            }
        });
    } else if (dsName === 'queue') {
        const res = await fetch(`${API_BASE}/ds/queue`);
        const data = await res.json();
        const visualizer = document.getElementById('queueVisualizer');
        visualizer.innerHTML = '';

        if (data.elements.length === 0) {
            visualizer.innerHTML = `<p style="color:var(--text-muted);">Queue is currently empty.</p>`;
            return;
        }

        data.elements.forEach((elem, idx) => {
            const box = document.createElement('div');
            box.className = `queue-node-box ${elem.is_front ? 'front' : ''} ${elem.is_rear ? 'rear' : ''}`;
            
            let pointerText = elem.is_front && elem.is_rear ? 'FRONT & REAR' : (elem.is_front ? 'FRONT (Head)' : (elem.is_rear ? 'REAR (Tail)' : ''));
            if (pointerText) {
                box.innerHTML += `<span class="pointer-badge">${pointerText}</span>`;
            }

            const name = elem.data.name || elem.data.applicant_name || elem.data.customer_id;
            box.innerHTML += `
                <strong style="font-size:0.88rem; color:#fff;">${elem.data.loan_id || 'App Node'}</strong>
                <p style="font-size:0.78rem; color:var(--text-secondary); margin-top:0.2rem;">${name}</p>
                <small class="text-cyan">${formatINR(elem.data.loan_amount || 0)}</small>
            `;

            visualizer.appendChild(box);
            if (idx < data.elements.length - 1) {
                const arrow = document.createElement('div');
                arrow.className = 'queue-arrow';
                arrow.innerHTML = `<i class="fa-solid fa-arrow-right"></i>`;
                visualizer.appendChild(arrow);
            }
        });
    } else if (dsName === 'priority-queue') {
        const res = await fetch(`${API_BASE}/ds/priority-queue`);
        const data = await res.json();
        const visualizer = document.getElementById('heapVisualizer');
        visualizer.innerHTML = '';

        if (data.heap_nodes.length === 0) {
            visualizer.innerHTML = `<p style="color:var(--text-muted);">Priority Queue Heap is empty.</p>`;
            return;
        }

        data.heap_nodes.forEach(node => {
            const card = document.createElement('div');
            card.className = 'heap-node-card';
            card.innerHTML = `
                <div style="font-size:0.75rem; color:var(--text-muted);">Heap Index [${node.index}]</div>
                <div class="heap-priority-val">P Score: ${node.priority}</div>
                <div style="font-size:0.82rem; margin-top:0.3rem;"><strong>${node.data.loan_id || 'App'}</strong></div>
                <small style="color:var(--text-secondary);">${node.data.risk_level || ''} Risk</small>
            `;
            visualizer.appendChild(card);
        });
    } else if (dsName === 'bst') {
        const res = await fetch(`${API_BASE}/ds/bst`);
        const data = await res.json();
        const visualizer = document.getElementById('bstVisualizer');
        visualizer.innerHTML = renderBstNode(data.root);
    }
}

function renderBstNode(node) {
    if (!node) return '<div style="color:var(--text-muted); font-size:0.85rem;">[Empty Subtree]</div>';
    
    return `
        <div class="tree-node-rendered">
            <div class="tree-badge">${node.key}</div>
            <div class="tree-children">
                <div style="text-align:center;">
                    <small style="color:var(--text-muted);">L</small>
                    ${renderBstNode(node.left)}
                </div>
                <div style="text-align:center;">
                    <small style="color:var(--text-muted);">R</small>
                    ${renderBstNode(node.right)}
                </div>
            </div>
        </div>
    `;
}

// DS Actions
async function htSearchAction() {
    const key = document.getElementById('ht_key_input').value.trim();
    if (!key) return showToast('Enter customer ID to search', 'error');
    const res = await fetch(`${API_BASE}/ds/hash-table/search?key=${key}`);
    const data = await res.json();
    if (data.found) showToast(`O(1) Hash Found: ${data.value.name} (Credit: ${data.value.credit_score})`, 'success');
    else showToast(`Key "${key}" not found in Hash Table`, 'error');
}

async function htDeleteAction() {
    const key = document.getElementById('ht_key_input').value.trim();
    if (!key) return showToast('Enter key to delete', 'error');
    const res = await fetch(`${API_BASE}/ds/hash-table/delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key })
    });
    const data = await res.json();
    showToast(data.message, data.deleted ? 'success' : 'error');
    loadDsVisualizer('hash-table');
}

async function queueEnqueueAction() {
    const sample = { loan_id: `LOAN-${Math.floor(Math.random()*9000+1000)}`, name: 'Demo Applicant', loan_amount: 450000, status: 'PENDING' };
    await fetch(`${API_BASE}/ds/queue/enqueue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item: sample })
    });
    showToast('Enqueued sample loan application', 'success');
    loadDsVisualizer('queue');
}

async function queueDequeueAction() {
    const res = await fetch(`${API_BASE}/ds/queue/dequeue`, { method: 'POST' });
    const data = await res.json();
    showToast(data.message, 'success');
    loadDsVisualizer('queue');
}

async function heapInsertAction() {
    const p = (Math.random() * 40 + 60).toFixed(1);
    await fetch(`${API_BASE}/ds/priority-queue/insert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priority: p, item: { loan_id: `HEAPHIGH-${Math.floor(Math.random()*899+100)}`, risk_level: 'HIGH' } })
    });
    showToast(`Inserted high-priority node with P-Score ${p}`, 'success');
    loadDsVisualizer('priority-queue');
}

async function heapExtractAction() {
    const res = await fetch(`${API_BASE}/ds/priority-queue/extract`, { method: 'POST' });
    const data = await res.json();
    showToast(data.message, 'success');
    loadDsVisualizer('priority-queue');
}

async function bstSearchAction() {
    const score = document.getElementById('bst_score_input').value;
    if (!score) return showToast('Enter credit score to search in BST', 'error');
    const res = await fetch(`${API_BASE}/ds/bst/search?credit_score=${score}`);
    const data = await res.json();
    if (data.found) showToast(`BST Node Found for Credit Score ${score}!`, 'success');
    else showToast(`Credit Score ${score} not found in BST`, 'error');
}

async function bstInorderAction() {
    showToast('In-Order Traversal yields sorted list by Credit Score ascending', 'info');
}

/* ==========================================================================
   Faculty Demonstration Mode
   ========================================================================== */
function initFacultyDemo() {
    document.getElementById('triggerDemoBtn').addEventListener('click', () => {
        document.getElementById('demoBanner').classList.remove('hidden');
        runDemoStep(1);
    });

    document.getElementById('closeDemoBannerBtn').addEventListener('click', () => {
        document.getElementById('demoBanner').classList.add('hidden');
    });

    const stepBtns = document.querySelectorAll('.demo-step-btn');
    stepBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const step = parseInt(btn.getAttribute('data-step'));
            runDemoStep(step);
        });
    });
}

function runDemoStep(step) {
    currentDemoStep = step;
    document.querySelectorAll('.demo-step-btn').forEach(b => b.classList.remove('active'));
    const activeBtn = document.querySelector(`.demo-step-btn[data-step="${step}"]`);
    if (activeBtn) activeBtn.classList.add('active');

    const expBox = document.getElementById('demoExplanation');

    switch (step) {
        case 1:
            switchTab('customers');
            expBox.innerHTML = `<strong>Step 1 (Add Customer):</strong> Open Customer directory. Notice every customer record is inserted into SQLite and mapped in memory.`;
            break;
        case 2:
            switchTab('ds-engine');
            document.querySelector('.ds-pill[data-ds="hash-table"]').click();
            document.getElementById('ht_key_input').value = 'CUST-1001';
            htSearchAction();
            expBox.innerHTML = `<strong>Step 2 (Hash Table O(1) Search):</strong> Executed search for Customer ID <code>CUST-1001</code>. Average time complexity is <strong>O(1)</strong> via hash indexing.`;
            break;
        case 3:
            switchTab('applications');
            openModal('newAppModal');
            expBox.innerHTML = `<strong>Step 3 (Create Loan):</strong> New loan form modal opened. Submit details to trigger Risk Analysis and Queue insertion.`;
            break;
        case 4:
            closeModal('newAppModal');
            switchTab('ds-engine');
            document.querySelector('.ds-pill[data-ds="queue"]').click();
            expBox.innerHTML = `<strong>Step 4 (FIFO Application Queue):</strong> Applications enter the FIFO Queue. First application in will be processed first by loan officers.`;
            break;
        case 5:
            switchTab('risk-analyzer');
            document.getElementById('risk_name').value = 'Professor Reviewer';
            document.getElementById('risk_amount').value = '1000000';
            document.getElementById('risk_income').value = '150000';
            document.getElementById('risk_credit_score').value = '810';
            runRiskAnalysis();
            expBox.innerHTML = `<strong>Step 5 (Risk Engine Execution):</strong> Evaluated creditworthiness score (0-100), DTI ratio, and explainable recommendations.`;
            break;
        case 6:
            switchTab('ds-engine');
            document.querySelector('.ds-pill[data-ds="priority-queue"]').click();
            expBox.innerHTML = `<strong>Step 6 (Max-Heap Priority Queue):</strong> Applications requiring high-risk manual review automatically bubble to the top of the binary max-heap.`;
            break;
        case 7:
            switchTab('customers');
            viewCustomerHistory('CUST-1001', 'Dr. Rajesh Sharma');
            expBox.innerHTML = `<strong>Step 7 (Linked List Loan History):</strong> Customer loan and repayment records are stored sequentially in a Singly Linked List chain.`;
            break;
        case 8:
            closeModal('customerHistoryModal');
            switchTab('ds-engine');
            document.querySelector('.ds-pill[data-ds="bst"]').click();
            document.getElementById('bst_score_input').value = '795';
            bstSearchAction();
            expBox.innerHTML = `<strong>Step 8 (BST Credit Score Search):</strong> Binary Search Tree organizes customers by credit score for logarithmic search operations.`;
            break;
        case 9:
            switchTab('dashboard');
            expBox.innerHTML = `<strong>Step 9 (Live Analytics Dashboard):</strong> Complete full-stack verification. All metrics and Chart.js graphs are calculated dynamically from SQLite database data.`;
            break;
    }
}

/* ==========================================================================
   Modals & Forms Initialization
   ========================================================================== */
function initModals() {
    document.getElementById('openNewAppModalBtn').addEventListener('click', () => openModal('newAppModal'));
    document.getElementById('openAddCustomerModalBtn').addEventListener('click', () => openModal('addCustomerModal'));

    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.remove('open'));
        });
    });
}

function openModal(id) {
    document.getElementById(id).classList.add('open');
}

function closeModal(id) {
    document.getElementById(id).classList.remove('open');
}

function initForms() {
    // Risk Engine Form
    document.getElementById('riskEngineForm').addEventListener('submit', runRiskAnalysis);

    // Customer Search Input
    let searchTimeout;
    document.getElementById('customerSearchInput').addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            loadCustomersData(e.target.value);
        }, 300);
    });

    // New Loan Application Form
    document.getElementById('newLoanForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
            applicant_name: document.getElementById('app_name').value,
            borrower_type: document.getElementById('app_borrower_type').value,
            loan_type: document.getElementById('app_loan_type').value,
            loan_amount: parseFloat(document.getElementById('app_loan_amount').value),
            monthly_income: parseFloat(document.getElementById('app_income').value),
            existing_debt: parseFloat(document.getElementById('app_debt').value || 0),
            credit_score: parseInt(document.getElementById('app_credit_score').value),
            repayment_rate: parseFloat(document.getElementById('app_repayment_rate').value || 95),
            previous_defaults: parseInt(document.getElementById('app_defaults').value || 0),
            tenure: parseInt(document.getElementById('app_tenure').value || 24)
        };

        try {
            const res = await fetch(`${API_BASE}/loans`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (res.ok) {
                showToast(`Loan application ${data.loan.loan_id} submitted! Risk Score: ${data.risk_analysis.risk_score}`, 'success');
                closeModal('newAppModal');
                loadDashboardData();
                if (currentTab === 'applications') loadLoansData();
                if (currentTab === 'customers') loadCustomersData();
            } else {
                showToast(data.error || 'Submission failed', 'error');
            }
        } catch (err) { showToast('Error submitting loan application', 'error'); }
    });

    // Add Customer Form
    document.getElementById('addCustomerForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
            name: document.getElementById('cust_name').value,
            email: document.getElementById('cust_email').value,
            phone: document.getElementById('cust_phone').value,
            borrower_type: document.getElementById('cust_borrower_type').value,
            monthly_income: parseFloat(document.getElementById('cust_income').value),
            credit_score: parseInt(document.getElementById('cust_credit_score').value)
        };

        try {
            const res = await fetch(`${API_BASE}/customers`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (res.ok) {
                showToast(`Customer ${data.customer.customer_id} created!`, 'success');
                closeModal('addCustomerModal');
                loadCustomersData();
                loadDashboardData();
            } else {
                showToast(data.error || 'Customer creation failed', 'error');
            }
        } catch (err) { showToast('Error adding customer', 'error'); }
    });

    // Process buttons
    document.getElementById('processFifoBtn').addEventListener('click', () => processQueue('fifo'));
    document.getElementById('processHeapBtn').addEventListener('click', () => processQueue('priority'));

    // Filter pills
    document.querySelectorAll('.filter-pills .pill').forEach(pill => {
        pill.addEventListener('click', () => {
            document.querySelectorAll('.filter-pills .pill').forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            currentApplicationFilter = pill.getAttribute('data-filter');
            loadLoansData();
        });
    });
}
