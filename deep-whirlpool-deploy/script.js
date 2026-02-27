// --- 1. Configuration & Initial State ---
const TODAY = new Date('2026-02-26');

const state = {
    currentRole: 'BP',
    activeTab: 'mgmt',
    portalCategory: 'conversion',
    simulatedPortalRole: 'Superior',
    activeSalesId: 1, // Currently logged in salesman (for simulation)
    activePortalEmpId: 1, // Employee currently being audited in portal

    employees: [
        {
            id: 1, name: 'Celine', joinDate: '2025-09-03', group: '实景三维组1', type: 'conversion',
            salesData: { submitted: false, odoo: 0, pipeline: 0, fileName: '', inviteSent: false },
            evaluations: {
                'Superior': { status: 'pending', comments: '', result: '', urged: false },
                'Manager': { status: 'pending', comments: '', result: '', urged: false },
                'BP': { status: 'pending', comments: '', result: '', urged: false }
            },
            schedule: { defenseTime: null }
        },
        {
            id: 2, name: 'Jack', joinDate: '2025-09-06', group: '实景三维组1', type: 'conversion',
            salesData: { submitted: false, odoo: 0, pipeline: 0, fileName: '', inviteSent: false },
            evaluations: {
                'Superior': { status: 'pending', comments: '', result: '', urged: false },
                'Manager': { status: 'pending', comments: '', result: '', urged: false },
                'BP': { status: 'pending', comments: '', result: '', urged: false }
            },
            schedule: { defenseTime: null }
        },
        {
            id: 3, name: 'Emma', joinDate: '2026-01-15', group: '实景三维组2', type: 'conversion',
            salesData: { submitted: false, odoo: 0, pipeline: 0, fileName: '', inviteSent: false },
            evaluations: {
                'Superior': { status: 'pending', comments: '', result: '', urged: false },
                'Manager': { status: 'pending', comments: '', result: '', urged: false },
                'BP': { status: 'pending', comments: '', result: '', urged: false }
            },
            schedule: { defenseTime: null }
        }
    ],
    inductionEmployees: [
        {
            id: 101, name: 'David', joinDate: '2026-02-01', group: '实景三维组5', type: 'induction',
            inductionSalesData: { scheduled: false, submitted: false, fileName: '', scored: false },
            inductionEvals: {
                'Mentor': { status: 'pending', comments: '', result: '' },
                'Manager': { status: 'pending', comments: '', result: '' },
                'Product': { status: 'pending', comments: '', result: '' },
                'Training': { status: 'pending', comments: '', result: '' },
                'BP': { status: 'pending', comments: '', result: '' }
            }
        },
        // More induction employees can be added here with same structure
    ],
    busyData: {
        '2026-02-27': { 'Celine': [9, 10, 15, 16], 'Manager': [10, 11, 14, 15], 'Superior': [9, 13, 14, 17], 'BP': [10, 11, 15, 17] },
        '2026-02-28': { 'Celine': [10, 14, 15], 'Manager': [9, 11, 15], 'Superior': [10, 11, 16], 'BP': [14, 15, 16] }
    }
};

// --- 2. Calculation Logic ---
function getProcessData(emp) {
    const join = new Date(emp.joinDate);
    const conv = new Date(join);
    conv.setMonth(join.getMonth() + 6);

    const diffDays = Math.ceil((conv - TODAY) / (1000 * 60 * 60 * 24));
    const sData = emp.salesData;
    const evals = emp.evaluations;

    // Node Logic per User Request V8.0
    let node = '正常跟进';
    if (diffDays <= 10) {
        const allScored = Object.values(evals).every(e => e.status === 'completed');

        if (!allScored) {
            node = '待评审'; // Stage 1: Waiting for 3-party opinions
        } else if (!sData.inviteSent) {
            node = '待答辩'; // Stage 2: Opinions done, materials SENT (triggered by BP invite)
        } else {
            node = '流程中'; // Stage 3: Final audit/process
        }
    }

    return {
        conversionDate: conv.toISOString().split('T')[0],
        daysLeft: diffDays,
        node: node
    };
}

// --- 3. Initializer ---
function init() {
    bindEvents();
    navigateTo('mgmt'); // Default view
}

function bindEvents() {
    document.getElementById('switch-role-btn').addEventListener('click', toggleRole);
    document.getElementById('close-modal').addEventListener('click', () => document.getElementById('eval-modal').classList.remove('active'));
    document.getElementById('eval-form').addEventListener('submit', handleEvalSubmission);

    // Global click listener for SPA navigation and dynamic buttons
    document.addEventListener('click', (e) => {
        const navItem = e.target.closest('.nav-item');
        if (navItem) {
            navigateTo(navItem.dataset.view);
            return;
        }

        if (e.target.classList.contains('eval-trigger') || e.target.classList.contains('portal-eval-btn')) {
            const role = e.target.dataset.role || state.simulatedPortalRole;
            openEvalModal(role);
        }

        if (e.target.classList.contains('portal-cat-btn')) {
            state.portalCategory = e.target.dataset.cat;
            state.simulatedPortalRole = state.portalCategory === 'conversion' ? 'Superior' : 'Mentor';
            navigateTo('portal');
        }

        if (e.target.closest('.role-nav-btn')) {
            state.simulatedPortalRole = e.target.closest('.role-nav-btn').dataset.simRole;
            navigateTo('portal');
        }
    });

    const perfForm = document.getElementById('perf-form');
    if (perfForm) perfForm.addEventListener('submit', handleSalesFormSubmit);

    const urgeBtn = document.getElementById('urge-all-btn');
    if (urgeBtn) {
        urgeBtn.addEventListener('click', () => {
            handleUrge();
        });
    }

    const bpIndBtn = document.getElementById('bp-induction-btn');
    if (bpIndBtn) {
        bpIndBtn.addEventListener('click', () => {
            state.portalCategory = 'induction';
            openEvalModal('BP');
        });
    }

    const inviteBtn = document.getElementById('send-invite-btn');
    if (inviteBtn) inviteBtn.addEventListener('click', handleInviteSend);

    const uploadZone = document.getElementById('upload-zone');
    if (uploadZone) {
        uploadZone.addEventListener('click', () => {
            const fileInput = document.getElementById('perf-file');
            fileInput.click();
            fileInput.onchange = (e) => {
                const name = e.target.files[0]?.name || '佐证材料_截图.png';
                const isInd = state.currentRole === 'David';
                const allEmps = isInd ? state.inductionEmployees : state.employees;
                const emp = allEmps.find(e => e.id === state.activeSalesId) || allEmps[0];
                const sData = isInd ? emp.inductionSalesData : emp.salesData;
                sData.fileName = name;
                document.getElementById('file-list').innerHTML = `<div class="attachment" style="background:#e8f3ff; margin-top:10px; padding:4px; border-radius:4px">📄 ${name}</div>`;
            };
        });
    }
}

// --- 4. Navigation & Views ---
function toggleRole() {
    const roles = ['BP', 'Celine', 'David'];
    let idx = roles.indexOf(state.currentRole);
    state.currentRole = roles[(idx + 1) % roles.length];

    const btn = document.getElementById('switch-role-btn');
    const roleDisp = document.getElementById('role-display-name');

    if (state.currentRole === 'BP') {
        btn.textContent = '切换至销售页 (Celine)';
        roleDisp.textContent = 'BP 统筹';
        navigateTo('mgmt');
    } else if (state.currentRole === 'Celine') {
        state.activeSalesId = 1; // Celine
        btn.textContent = '切换至入职考核 (David)';
        roleDisp.textContent = 'Celine (转正中)';
        navigateTo('sales');
    } else {
        state.activeSalesId = 101; // David
        btn.textContent = '切换至 BP 统筹';
        roleDisp.textContent = 'David (新入职)';
        navigateTo('sales');
    }
}

function openDocViewer(filename) {
    document.getElementById('viewer-filename').textContent = filename;
    document.getElementById('doc-hash').textContent = Math.random().toString(36).substring(2, 10).toUpperCase();
    document.getElementById('doc-viewer').classList.add('active');
}

function navigateTo(viewId) {
    state.activeTab = viewId;
    renderSidebar();

    const container = document.getElementById('view-container');
    container.innerHTML = ''; // Clear main view

    if (state.currentRole === 'BP') {
        if (viewId === 'mgmt') renderBPManagement(container);
        else if (viewId === 'portal') renderPortal(container);
        else if (viewId === 'calendar') renderCalendarView(container);
    } else {
        renderSalesCenter(container);
    }
}

function renderSidebar() {
    const nav = document.getElementById('main-nav');
    if (state.currentRole === 'BP') {
        nav.innerHTML = `
            <li class="nav-item ${state.activeTab === 'mgmt' ? 'active' : ''}" data-view="mgmt">👥 员工管理</li>
            <li class="nav-item ${state.activeTab === 'portal' ? 'active' : ''}" data-view="portal">🔍 评委门户</li>
            <li class="nav-item ${state.activeTab === 'calendar' ? 'active' : ''}" data-view="calendar">🗓️ 飞书日程</li>
        `;
    } else {
        nav.innerHTML = `
            <li class="nav-item active" data-view="sales">🏠 个人中心</li>
            <li onclick="toggleRole()">🔄 切换身份</li>
        `;
    }
}

// --- 5. Logic Handlers ---

function renderBPManagement(container) {
    container.innerHTML = `
        <header class="section-header">
            <div>
                <h1>BP 员工管理</h1>
                <p class="subtitle">统筹当前组人员的转正评审与入职考核任务</p>
            </div>
        </header>

        <div class="card">
            <div class="card-header-flex">
                <h3>📈 转正进度管理</h3>
            </div>
            <div class="table-scroll">
                <table>
                    <thead>
                        <tr>
                            <th>姓名</th>
                            <th>所属小组</th>
                            <th>入职日期</th>
                            <th>转正日期</th>
                            <th>评委进度</th>
                            <th>当前节点</th>
                        </tr>
                    </thead>
                    <tbody id="employee-body"></tbody>
                </table>
            </div>
            <div class="card-footer" style="display:flex; gap:12px; margin-top:20px">
                <button class="btn btn-primary portal-eval-btn" data-role="BP" onclick="state.portalCategory='conversion'; state.activePortalEmpId=1">BP 转正意见填写</button>
                <button id="urge-all-btn" class="btn btn-secondary" onclick="handleUrge()">⚡ 一键催办关联人</button>
            </div>
        </div>

        <div class="card" style="margin-top:24px">
            <div class="card-header-flex">
                <h3>🌱 新入职员工考核</h3>
            </div>
            <div class="table-scroll">
                <table>
                    <thead>
                        <tr>
                            <th>姓名</th>
                            <th>所属小组</th>
                            <th>入职日期</th>
                            <th>统筹进度</th>
                            <th>节点</th>
                        </tr>
                    </thead>
                    <tbody id="induction-employee-body"></tbody>
                </table>
            </div>
            <div class="card-footer" style="margin-top:16px">
                <button class="btn btn-primary portal-eval-btn" data-role="BP" onclick="state.portalCategory='induction'; state.activePortalEmpId=101">BP 考核意见填写</button>
            </div>
        </div>
    `;
    updateBPManagementTables();
}

function updateBPManagementTables() {
    // Populate Conversion Table
    document.getElementById('employee-body').innerHTML = state.employees.map(emp => {
        const pData = getProcessData(emp);
        const evalHTML = Object.entries(emp.evaluations).map(([role, data]) => {
            const roleMap = { 'Superior': '上', 'Manager': '主', 'BP': 'BP' };
            const label = roleMap[role] || role;
            return `<span class="mini-chip ${data.status === 'completed' ? 'success' : 'pending'}" 
                          title="${role} ${data.status === 'pending' ? '待评' : '已结'}"
                          onclick="state.activePortalEmpId=${emp.id}; state.portalCategory='conversion'; navigateTo('portal')">
                          ${label}</span>`;
        }).join(' ');

        return `<tr>
            <td><strong>${emp.name}</strong></td>
            <td>${emp.group}</td>
            <td>${emp.joinDate}</td>
            <td>${pData.conversionDate}</td>
            <td><div class="eval-progress-cell">${evalHTML}</div></td>
            <td><span class="status-chip ${pData.node === '待评审' ? 'processing' : (pData.node === '待答辩' ? 'warning' : 'success')}">${pData.node}</span></td>
        </tr>`;
    }).join('');

    // Populate Induction Table
    document.getElementById('induction-employee-body').innerHTML = state.inductionEmployees.map(emp => {
        const sData = emp.inductionSalesData;
        let node = sData.scored ? '流程结束' : (sData.submitted ? '待评分' : (sData.scheduled ? '待上传资料' : '待安排'));
        const indEvalHTML = Object.entries(emp.inductionEvals).map(([role, data]) => {
            const roleMap = { 'Mentor': '导', 'Manager': '主', 'Product': '产', 'Training': '培', 'BP': 'BP' };
            const label = roleMap[role] || role;
            return `<span class="mini-chip ${data.status === 'completed' ? 'success' : 'pending'}"
                          onclick="state.activePortalEmpId=${emp.id}; state.portalCategory='induction'; navigateTo('portal')">
                          ${label}</span>`;
        }).join(' ');

        return `<tr>
            <td><strong>${emp.name}</strong></td>
            <td>${emp.group}</td>
            <td>${emp.joinDate}</td>
            <td><div class="eval-progress-cell">${indEvalHTML}</div></td>
            <td><span class="status-chip ${node === '流程结束' ? 'success' : 'pending'}">${node}</span></td>
        </tr>`;
    }).join('');
}

function handleUrge() {
    const emp = state.employees.find(e => e.id === state.activePortalEmpId) || state.employees[0];
    Object.keys(emp.evaluations).forEach(r => {
        if (r !== 'BP') emp.evaluations[r].urged = true;
    });
    showNotify('BP 系统', `已向 ${emp.name} 的所有评委发送催办提醒。`);
    navigateTo('mgmt');
}

function renderPortal(container) {
    container.innerHTML = `
        <header class="section-header">
            <div>
                <h1>协作门户</h1>
                <p class="subtitle">评委专属空间，处理待审评价与考核</p>
            </div>
        </header>
        <div class="portal-category-tabs">
            <button class="portal-cat-btn ${state.portalCategory === 'conversion' ? 'active' : ''}" data-cat="conversion">转正评审</button>
            <button class="portal-cat-btn ${state.portalCategory === 'induction' ? 'active' : ''}" data-cat="induction">新入职考核</button>
        </div>
        
        <div class="portal-wrapper">
            <div class="role-portal-nav">
                ${renderPortalNav()}
            </div>

            <div id="portal-main-display" style="perspective: 1000px;">
                ${renderPortalContent()}
            </div>
        </div>
    `;
}

function renderPortalNav() {
    const roles = state.portalCategory === 'conversion'
        ? ['Superior', 'Manager']
        : ['Mentor', 'Manager', 'Product', 'Training'];

    const labelMap = {
        'Superior': '上级视角',
        'Manager': '主管视角',
        'Mentor': '带教视角',
        'Product': '产品组',
        'Training': '培训组'
    };

    return roles.map(role => `
        <div class="role-nav-btn ${state.simulatedPortalRole === role ? 'active' : ''}" data-sim-role="${role}">
            <div class="role-icon">${role[0]}</div>
            <div class="role-info"><strong>${labelMap[role] || role}</strong><small>${state.portalCategory === 'conversion' ? '转正' : '考核'}</small></div>
        </div>
    `).join('');
}

function renderPortalContent() {
    const isInd = state.portalCategory === 'induction';
    const allEmps = isInd ? state.inductionEmployees : state.employees;
    const emp = allEmps.find(e => e.id === state.activePortalEmpId) || allEmps[0];

    const roleData = isInd ? emp.inductionEvals[state.simulatedPortalRole] : emp.evaluations[state.simulatedPortalRole];
    const sData = isInd ? emp.inductionSalesData : emp.salesData;

    if (sData.submitted && roleData && roleData.status === 'pending') {
        const pData = isInd ? { odoo: '-', pipeline: '-' } : getProcessData(emp);
        return `
            <div class="todo-card">
                <div class="todo-header">
                    <span class="urge-tag">待处理</span>
                    <h4>${isInd ? '入职考核' : '转正评审'} - ${emp.name}</h4>
                </div>
                <div class="data-preview-grid">
                    ${isInd ? `
                        <div class="metric"><h5>所属小组</h5><p>${emp.group}</p></div>
                        <div class="metric"><h5>入职日期</h5><p>${emp.joinDate}</p></div>
                    ` : `
                        <div class="metric"><h5>Odoo 业绩</h5><p>${sData.odoo}万</p></div>
                        <div class="metric"><h5>预计成单</h5><p>${sData.pipeline}万</p></div>
                    `}
                    <div class="metric" style="grid-column: span 2; background: #f0f7ff; padding: 10px; border-radius: 6px;">
                        <h5>已提交材料</h5>
                        <p><a href="#" onclick="event.preventDefault(); openDocViewer('${sData.fileName}')" style="color:var(--primary-color); font-weight:600">📄 ${sData.fileName} (点击模拟打开)</a></p>
                    </div>
                </div>
                <div class="todo-actions">
                    <button class="btn btn-primary portal-eval-btn" data-emp-id="${emp.id}">进行评价与评分</button>
                    ${state.currentRole === 'BP' && !isInd && Object.values(emp.evaluations).every(v => v.status === 'completed') ? `<button class="btn btn-warning" onclick="autoSchedule(); navigateTo('calendar')" style="margin-left:10px">生成排期并发送材料</button>` : ''}
                </div>
            </div>
        `;
    }
    return `
        <div class="empty-state">
            <div style="font-size:3rem; margin-bottom:12px">📋</div>
            <p>请在“员工管理”中点击特定评委位，或当前视角暂无任务</p>
        </div>
    `;
}

function renderSalesCenter(container) {
    const isInd = state.currentRole === 'David';
    const allEmps = isInd ? state.inductionEmployees : state.employees;
    const emp = allEmps.find(e => e.id === state.activeSalesId) || allEmps[0];
    const sData = isInd ? emp.inductionSalesData : emp.salesData;

    const pData = isInd ? { node: '待安排' } : getProcessData(emp);
    const node = pData.node;

    container.innerHTML = `
        <header class="section-header">
            <div>
                <h1>个人中心</h1>
                <p class="subtitle">关注您的试用期进度与材料提交</p>
            </div>
        </header>

        <div class="grid-2">
            <div class="card user-profile">
                <div class="profile-header">
                    <div class="avatar">${emp.name[0]}</div>
                    <div>
                        <h2>${emp.name}</h2>
                        <p>${isInd ? '新入职销售 - ' + emp.group : '销售经理 - ' + emp.group}</p>
                    </div>
                </div>
                <div class="profile-details">
                    <div class="detail-item"><span>入职日期</span><strong>${emp.joinDate}</strong></div>
                    <div class="detail-item"><span>当前节点</span><span class="status-chip ${node === '流程中' ? 'success' : (node === '待答辩' ? 'warning' : 'processing')}">${node}</span></div>
                </div>
            </div>

            <div class="card ${node === '待答辩' ? 'notification-highlight' : ''}">
                <h3>${isInd ? '入职考核' : '转正管理'}</h3>
                ${node === '待答辩' ? `
                    <div class="received-materials">
                        <div class="info-tag">📬 Notification (Promotion Defense Call)</div>
                        <p style="font-size:0.85rem; color:var(--text-main); font-weight:600; margin:10px 0;">评委评审已通过，请准备以下材料进行答辩：</p>
                        <ul class="material-list">
                            <li>📅 <strong>答辩时间：</strong>${emp.schedule.defenseTime ? emp.schedule.defenseTime.date + ' ' + emp.schedule.defenseTime.hour + ':30' : '待定'}</li>
                            <li>📄 <strong>《转正材料清单》下载：</strong>
                                <a href="#" class="file-link">1. 业绩述职PPT模板.pptx</a>
                                <a href="#" class="file-link">2. 经理述职个人总结表.docx</a>
                                <a href="#" class="file-link">3. 实景三维组岗位能力报告.pdf</a>
                            </li>
                            <li>💡 <strong>温馨提示：</strong>请认真准备，保持自信。</li>
                        </ul>
                    </div>
                ` : renderSalesForm(isInd, sData, emp)}
            </div>
        </div>
    `;
}

function renderSalesForm(isNew, sData) {
    if (!isNew && sData.submitted) {
        return `<div class="success-msg"><h4>✅ 资料已提交</h4><p>您的转正考评资料已送达评委处。</p></div>`;
    }
    if (isNew) {
        if (!sData.scheduled) return `<div class="info-msg"><h4>⏳ 等待导师安排</h4><p>导师尚未安排您的入职考核任务。</p><button class="btn btn-secondary btn-sm" onclick="state.inductionSalesData.scheduled=true; navigateTo('sales')">模拟导师点击安排</button></div>`;
        if (sData.submitted) return `<div class="success-msg"><h4>✅ 周报已上传</h4><p>等待产品组及培训组进行评分反馈。</p></div>`;
    }

    return `
        <form id="perf-form" onsubmit="handleSalesFormSubmit(event)">
            ${isNew ? '' : `
                <div class="form-group"><label>Odoo 业绩 (万元)</label><input type="number" id="perf-odoo" required></div>
                <div class="form-group"><label>预计成单 (万元)</label><input type="number" id="perf-pipeline" required></div>
            `}
            <div class="form-group">
                <label>佐证材料 (截图或报告)</label>
                <div class="upload-area" onclick="document.getElementById('perf-file').click()">
                    <p>点击或拖拽文件上传</p>
                    <input type="file" id="perf-file" hidden onchange="handleFileSelected(this)">
                    <div id="file-list"></div>
                </div>
            </div>
            <button type="submit" class="btn btn-primary btn-block">确认提交申请</button>
        </form>
    `;
}

function handleFileSelected(input) {
    const name = input.files[0]?.name || 'report.pdf';
    document.getElementById('file-list').innerHTML = `<div class="attachment">📄 ${name}</div>`;
}

function handleSalesFormSubmit(e) {
    e.preventDefault();
    const isInd = state.currentRole === 'David';
    const allEmps = isInd ? state.inductionEmployees : state.employees;
    const emp = allEmps.find(e => e.id === state.activeSalesId) || allEmps[0];
    const sData = isInd ? emp.inductionSalesData : emp.salesData;

    if (isInd) {
        sData.submitted = true;
        sData.fileName = `新入职汇报_${emp.name}.pdf`;
    } else {
        sData.odoo = document.getElementById('perf-odoo').value;
        sData.pipeline = document.getElementById('perf-pipeline').value;
        sData.submitted = true;
        sData.fileName = `转正业绩材料_${emp.name}.png`;
    }
    navigateTo('sales');
}

function handleEvalSubmission(e) {
    e.preventDefault();
    const isInd = state.portalCategory === 'induction';
    const allEmps = isInd ? state.inductionEmployees : state.employees;
    const emp = allEmps.find(e => e.id === state.activePortalEmpId) || allEmps[0];

    const comment = document.getElementById('eval-comment').value;
    const radios = document.getElementsByName('result');
    let score = 'pass';
    radios.forEach(r => { if (r.checked) score = r.value; });

    if (comment.length < 15) {
        showNotify('系统提示', '评价内容字数不足（需满15字）');
        return;
    }

    if (isInd) {
        emp.inductionEvals[state.currentEvalRole] = { status: 'completed', comments: comment, result: score };
        if (Object.values(emp.inductionEvals).every(e => e.status === 'completed')) emp.inductionSalesData.scored = true;
    } else {
        emp.evaluations[state.currentEvalRole] = { status: 'completed', comments: comment, result: score, urged: false };
        const allPass = Object.values(emp.evaluations).every(ev => ev.status === 'completed' && ev.result === 'pass');
        if (allPass && !emp.schedule.defenseTime) {
            autoSchedule(emp);
        }
    }

    showNotify('系统', `已保存 ${state.currentEvalRole} 对 ${emp.name} 的评审意见`);
    document.getElementById('eval-modal').classList.remove('active');
    navigateTo('portal');
}

function renderCalendarView(container) {
    const isInd = state.portalCategory === 'induction';
    const allEmps = isInd ? state.inductionEmployees : state.employees;
    const emp = allEmps.find(e => e.id === state.activePortalEmpId) || allEmps[0];
    const sData = isInd ? emp.inductionSalesData : emp.salesData;

    container.innerHTML = `
        <header class="section-header">
            <div>
                <h1>飞书排期安排 - ${emp.name}</h1>
                <p class="subtitle">模拟各方日程空闲，自动计算答辩时间</p>
            </div>
            <div id="calendar-actions">
                ${(!isInd && Object.values(emp.evaluations).every(e => e.status === 'completed') && !sData.inviteSent)
            ? `<button class="btn btn-primary" onclick="handleInviteSend()">⚡ 一键发送答辩邀约</button>`
            : ''}
            </div>
        </header>
        <div id="calendar-grid-v4" class="calendar-grid-container calendar-grid-v4"></div>
    `;
    renderCalendar();
}

function handleInviteSend() {
    const emp = state.employees.find(e => e.id === state.activePortalEmpId) || state.employees[0];
    emp.salesData.inviteSent = true;

    const def = emp.schedule.defenseTime;
    const msg = `
        【转正答辩日程提醒】
        时间：${def.date} ${def.hour}:30
        参与人：${emp.name}, 主管, 上级, BP
        
        【转正材料下发】
        请 ${emp.name} 认真准备以下材料并提前熟悉答辩流程：
        1. 业绩述职 PPT (模板已附件)
        2. 试用期工作总结表
        3. 岗位能力评估报告
        
        请准时参加，预祝准备顺利！
    `;
    showNotify('飞书系统', `答辩邀约及转正材料已下发至 ${emp.name}。`);
    console.log("Broadcast Message:", msg);
    navigateTo('calendar');
}

// --- 6. Scheduling Algorithm ---
function autoSchedule(targetEmp) {
    const isInd = state.portalCategory === 'induction';
    if (isInd) return;

    const emp = targetEmp || state.employees.find(e => e.id === state.activePortalEmpId) || state.employees[0];
    const join = new Date(emp.joinDate);
    const convDate = new Date(join);
    convDate.setMonth(join.getMonth() + 6);

    // Target 3-4 days before. Try -4 first, then -3.
    let dateStr = '';
    let foundHour = -1;

    for (let offset = 4; offset >= 3; offset--) {
        const targetDate = new Date(convDate);
        targetDate.setDate(convDate.getDate() - offset);
        const tempStr = targetDate.toISOString().split('T')[0];

        if (state.busyData[tempStr]) {
            const dailyBusy = state.busyData[tempStr];
            for (let h = 10; h < 17; h++) {
                const isFree = !Object.values(dailyBusy).some(slots => slots.includes(h));
                if (isFree) {
                    foundHour = h;
                    dateStr = tempStr;
                    break;
                }
            }
        }
        if (foundHour !== -1) break;
    }

    // Fallback if nothing found in 3-4 day window
    if (foundHour === -1) {
        dateStr = '2026-02-27';
        foundHour = 14;
    }

    emp.schedule.defenseTime = { date: dateStr, hour: foundHour, min: 30 };
    showNotify('排期助手', `检测到四方空闲，已为 ${emp.name} 自动预选答辩时间：${dateStr} ${foundHour}:30`);
}

function renderCalendar() {
    const container = document.getElementById('calendar-grid-v4');
    if (!container) return;

    // Display Window: Feb 27 to March 1
    const days = ['2026-02-27', '2026-02-28', '2026-03-01'];

    let html = `<div class="calendar-scroll-container">`;

    // Time Column
    html += `<div class="time-sidebar">
                <div class="sticky-header">Time</div>
                ${Array.from({ length: 24 }).map((_, i) => `<div class="time-label">${i}:00</div>`).join('')}
             </div>`;

    // Day Columns
    days.forEach(day => {
        html += `
            <div class="day-column">
                <div class="sticky-header">${day}</div>
                ${Array.from({ length: 24 }).map(() => `<div class="calendar-cell"></div>`).join('')}
                <div class="events-overlay">${renderEvents(day)}</div>
            </div>
        `;
    });

    html += `</div>`;
    container.innerHTML = html;
}

function renderEvents(date) {
    let evs = '';
    const busy = state.busyData[date] || (date === '2026-02-27' ? state.busyData['2026-03-01'] : null);

    const roleMap = {
        'Celine': { color: '#3b82f6', label: 'Celine' },
        'Manager': { color: '#10b981', label: '主管' },
        'Superior': { color: '#f59e0b', label: '上级' },
        'BP': { color: '#8b5cf6', label: 'BP' }
    };

    if (busy) {
        Object.entries(busy).forEach(([role, slots], idx) => {
            const rInfo = roleMap[role] || { color: '#cbd5e1', label: role };
            slots.forEach(h => {
                evs += `<div class="event-block busy" 
                             style="top:${h * 60 + 2}px; height:56px; width:40px; left:${5 + idx * 45}px; background:${rInfo.color}" 
                             title="${role} 忙碌">
                            <span style="font-size:0.6rem">${rInfo.label[0]}</span>
                        </div>`;
            });
        });
    }
    const allEmps = [...state.employees];
    allEmps.forEach(emp => {
        const def = emp.schedule.defenseTime;
        if (def && def.date === date) {
            evs += `<div class="event-block defense" style="top:${def.hour * 60 + 30}px; height:30px; left:5px; right:5px; background:var(--primary-color)">
                答辩: ${emp.name} (30min)
            </div>`;
        }
    });
    return evs;
}

function openEvalModal(role) {
    state.currentEvalRole = role;
    const roleMap = { 'Superior': '上级', 'Manager': '主管', 'BP': 'BP', 'Mentor': '带教', 'Product': '产品组', 'Training': '培训组' };
    document.getElementById('modal-role-title').textContent = `${roleMap[role] || role} 评分`;

    const isInd = state.portalCategory === 'induction';
    const allEmps = isInd ? state.inductionEmployees : state.employees;
    const emp = allEmps.find(e => e.id === state.activePortalEmpId) || allEmps[0];
    const sData = isInd ? emp.inductionSalesData : emp.salesData;
    const evalData = isInd ? emp.inductionEvals[role] : emp.evaluations[role];

    // Load existing comments to ensure independence
    document.getElementById('eval-comment').value = evalData ? evalData.comments : '';

    const res = evalData ? evalData.result : 'pass';
    const radios = document.getElementsByName('result');
    radios.forEach(r => r.checked = (r.value === res));

    const preview = document.getElementById('modal-perf-preview');
    if (preview) {
        preview.classList.remove('hidden');
        preview.innerHTML = `
            <div style="background:#f5f7fa; padding:12px; border-radius:8px; margin-bottom:15px; border: 1px solid var(--border-color);">
                <strong style="color:var(--text-main); font-size:0.85rem">员工 (${emp.name}) 提交的佐证材料：</strong><br>
                <div style="display:flex; align-items:center; gap:10px; margin-top:10px">
                    <span style="font-size:1.5rem">📄</span>
                    <div>
                        <div style="font-weight:600; font-size:0.9rem; color:var(--primary-color)">${sData.fileName || '资料.pdf'}</div>
                        <a href="#" onclick="event.preventDefault(); openDocViewer('${sData.fileName}')" style="font-size:0.75rem; color:var(--text-muted); text-decoration:underline">在浏览器中查看详情 (模拟打开)</a>
                    </div>
                </div>
            </div>
        `;
    }
    document.getElementById('eval-modal').classList.add('active');
}

function showNotify(sender, text) {
    const center = document.getElementById('notification-center');
    const msg = document.createElement('div');
    msg.className = 'feishu-msg';
    msg.innerHTML = `<strong>${sender}</strong><br>${text}`;
    center.appendChild(msg);
    setTimeout(() => msg.remove(), 4000);
}

// --- 7. Domain Helpers ---
window.onload = init;
