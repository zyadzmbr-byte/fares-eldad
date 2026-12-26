/**
 * student-features.js
 * المميزات الجديدة للوحة الطالب: مؤقت البومودورو، المهام اليومية، الأوسمة والنقاط، حاسبة المعدل، الملاحظات السريعة، البحث الفوري، وتصدير البيانات
 */
(function () {
    function getUserKey(suffix) {
        let user = {};
        try { user = JSON.parse(localStorage.getItem('spedia_currentUser') || '{}'); } catch (e) { }
        const code = user.code || 'guest';
        return `fares_${code}_${suffix}`;
    }

    // ---------------------------------------------------------
    // 1. Mobile Sidebar Backdrop & Auto-Close
    // ---------------------------------------------------------
    const origToggle = window.toggleSidebar;
    window.toggleSidebar = function () {
        const sidebar = document.getElementById('sidebar');
        const backdrop = document.getElementById('sidebar-backdrop');
        if (sidebar) {
            sidebar.classList.toggle('open');
            if (backdrop) backdrop.classList.toggle('active', sidebar.classList.contains('open'));
        } else if (origToggle) {
            origToggle();
        }
    };

    const origShowDashTab = window.showDashTab;
    window.showDashTab = function (tabId, el) {
        if (origShowDashTab) {
            origShowDashTab(tabId, el);
        } else {
            document.querySelectorAll('.dash-tab-section').forEach(t => t.style.display = 'none');
            const target = document.getElementById(tabId);
            if (target) target.style.display = 'block';
        }
        // Close mobile sidebar after selecting a tab
        if (window.innerWidth <= 991) {
            const sidebar = document.getElementById('sidebar');
            const backdrop = document.getElementById('sidebar-backdrop');
            if (sidebar) sidebar.classList.remove('open');
            if (backdrop) backdrop.classList.remove('active');
        }
        if (tabId === 'dash-badges') window.renderStudentBadges();
        if (tabId === 'dash-todos') window.renderTodos();
        if (tabId === 'dash-notes') window.renderNotes();
    };

    // ---------------------------------------------------------
    // 2. Live Search in Dashboard Header
    // ---------------------------------------------------------
    window.filterDashboardContent = function (query) {
        const q = (query || '').trim().toLowerCase();
        const cards = document.querySelectorAll('.dashboard-content .subject-mini-card, .dashboard-content .note-card, .dashboard-content .todo-item');
        cards.forEach(card => {
            const text = card.innerText.toLowerCase();
            card.style.display = (!q || text.includes(q)) ? '' : 'none';
        });
    };

    // ---------------------------------------------------------
    // 3. Pomodoro Study Timer
    // ---------------------------------------------------------
    let pomoInterval = null;
    let pomoSeconds = 25 * 60;
    let pomoTotalSeconds = 25 * 60;

    function updatePomoUI() {
        const display = document.getElementById('pomo-display');
        if (!display) return;
        const mins = Math.floor(pomoSeconds / 60);
        const secs = pomoSeconds % 60;
        display.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        const countEl = document.getElementById('pomo-sessions-count');
        if (countEl) {
            countEl.textContent = localStorage.getItem(getUserKey('pomo_sessions')) || '0';
        }
    }

    window.setPomodoroPreset = function (minutes) {
        clearInterval(pomoInterval);
        pomoInterval = null;
        pomoSeconds = minutes * 60;
        pomoTotalSeconds = minutes * 60;
        updatePomoUI();
    };

    window.startPomodoro = function () {
        if (pomoInterval) return;
        pomoInterval = setInterval(() => {
            if (pomoSeconds > 0) {
                pomoSeconds--;
                updatePomoUI();
            } else {
                clearInterval(pomoInterval);
                pomoInterval = null;
                let sessions = parseInt(localStorage.getItem(getUserKey('pomo_sessions')) || '0', 10) + 1;
                localStorage.setItem(getUserKey('pomo_sessions'), String(sessions));
                updatePomoUI();
                if (window.showToast) window.showToast('أحسنت! أتممت جلسة مذاكرة بنجاح (+20 نقطة) 🎉', 'success');
                window.renderStudentBadges();
            }
        }, 1000);
        if (window.showToast) window.showToast('بدأت جلسة التركيز! بالتوفيق 💪', 'info');
    };

    window.pausePomodoro = function () {
        clearInterval(pomoInterval);
        pomoInterval = null;
    };

    window.resetPomodoro = function () {
        clearInterval(pomoInterval);
        pomoInterval = null;
        pomoSeconds = pomoTotalSeconds;
        updatePomoUI();
    };

    // ---------------------------------------------------------
    // 4. Daily Study To-Do Planner
    // ---------------------------------------------------------
    window.renderTodos = function () {
        const list = document.getElementById('todo-list-container');
        const progressEl = document.getElementById('todo-progress-bar');
        const progressText = document.getElementById('todo-progress-text');
        if (!list) return;

        const todos = JSON.parse(localStorage.getItem(getUserKey('todos')) || '[]');
        const doneCount = todos.filter(t => t.done).length;
        const pct = todos.length ? Math.round((doneCount / todos.length) * 100) : 0;

        if (progressEl) progressEl.style.width = `${pct}%`;
        if (progressText) progressText.textContent = `${doneCount} من ${todos.length} مهام منجزة (${pct}%)`;

        if (todos.length === 0) {
            list.innerHTML = `<p style="color:#6a7c92; text-align:center; padding:20px;">لا توجد مهام مضافة بعد. أضف أول مهمة ليومك الدراسي!</p>`;
            return;
        }

        const prioColors = { high: '#ef4444', medium: '#f59e0b', low: '#10b981' };
        const prioLabels = { high: 'عاجل', medium: 'متوسط', low: 'عادي' };

        list.innerHTML = todos.map((t, idx) => `
            <div class="todo-item ${t.done ? 'completed' : ''}">
                <div style="display:flex; align-items:center; gap:12px; flex:1;">
                    <input type="checkbox" ${t.done ? 'checked' : ''} onchange="window.toggleTodo(${idx})" style="width:20px; height:20px; cursor:pointer;">
                    <div>
                        <span style="font-weight:700; font-size:16px; display:block;">${t.text}</span>
                        <small style="color:${prioColors[t.priority] || '#6a7c92'}; font-weight:800;">● ${prioLabels[t.priority] || 'عادي'}</small>
                    </div>
                </div>
                <button onclick="window.deleteTodo(${idx})" style="background:#fee2e2; color:#ef4444; border:none; padding:7px 12px; border-radius:10px; cursor:pointer; font-weight:700;">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `).join('');
    };

    window.addTodo = function (e) {
        e.preventDefault();
        const input = document.getElementById('todo-input');
        const prio = document.getElementById('todo-priority');
        if (!input || !input.value.trim()) return;

        const todos = JSON.parse(localStorage.getItem(getUserKey('todos')) || '[]');
        todos.unshift({ text: input.value.trim(), priority: prio ? prio.value : 'medium', done: false });
        localStorage.setItem(getUserKey('todos'), JSON.stringify(todos));
        input.value = '';
        window.renderTodos();
        if (window.showToast) window.showToast('تمت إضافة المهمة بنجاح!', 'success');
    };

    window.toggleTodo = function (idx) {
        const todos = JSON.parse(localStorage.getItem(getUserKey('todos')) || '[]');
        if (todos[idx]) {
            todos[idx].done = !todos[idx].done;
            localStorage.setItem(getUserKey('todos'), JSON.stringify(todos));
            window.renderTodos();
            window.renderStudentBadges();
        }
    };

    window.deleteTodo = function (idx) {
        const todos = JSON.parse(localStorage.getItem(getUserKey('todos')) || '[]');
        todos.splice(idx, 1);
        localStorage.setItem(getUserKey('todos'), JSON.stringify(todos));
        window.renderTodos();
    };

    // ---------------------------------------------------------
    // 5. Gamification: Badges & XP
    // ---------------------------------------------------------
    window.renderStudentBadges = function () {
        const container = document.getElementById('badges-container');
        const xpEl = document.getElementById('student-xp-total');
        const levelEl = document.getElementById('student-level-name');
        if (!container) return;

        const attDays = parseInt((document.getElementById('stat-attendance-days') || {}).textContent || '0', 10) || 0;
        const pomoSessions = parseInt(localStorage.getItem(getUserKey('pomo_sessions')) || '0', 10);
        const todosDone = (JSON.parse(localStorage.getItem(getUserKey('todos')) || '[]')).filter(t => t.done).length;
        const notesCount = (JSON.parse(localStorage.getItem(getUserKey('notes')) || '[]')).length;

        const xp = (attDays * 15) + (pomoSessions * 20) + (todosDone * 10) + (notesCount * 10) + 50;
        if (xpEl) xpEl.textContent = xp;
        if (levelEl) {
            levelEl.textContent = xp >= 500 ? 'فارس الضاد الذهبي 👑' : xp >= 250 ? 'منافس متفوق 🌟' : xp >= 100 ? 'طالب مجتهد 🚀' : 'بداية واعدة ✨';
        }

        const badges = [
            { title: 'فارس البداية', desc: 'تسجيل الدخول للمنصة', icon: 'fa-flag', color: '#12b8c5', unlocked: true },
            { title: 'نجم الحضور', desc: 'تسجيل حضور 3 أيام أو أكثر', icon: 'fa-calendar-check', color: '#10b981', unlocked: attDays >= 3 },
            { title: 'بطل التركيز', desc: 'إتمام جلسة بومودورو واحدة', icon: 'fa-stopwatch', color: '#3b82f6', unlocked: pomoSessions >= 1 },
            { title: 'منجز المهام', desc: 'إنجاز 3 مهام يومية', icon: 'fa-check-double', color: '#f59e0b', unlocked: todosDone >= 3 },
            { title: 'مدوّن ذكي', desc: 'كتابة ملاحظتين دراسيتين', icon: 'fa-sticky-note', color: '#8b5cf6', unlocked: notesCount >= 2 }
        ];

        container.innerHTML = badges.map(b => `
            <div class="badge-card ${b.unlocked ? 'unlocked' : 'locked'}">
                <i class="fas ${b.icon}" style="font-size:36px; color:${b.color}; margin-bottom:10px;"></i>
                <h4 style="font-size:17px; font-weight:800; margin-bottom:6px;">${b.title}</h4>
                <p style="font-size:13px; color:#6a7c92; margin-bottom:8px;">${b.desc}</p>
                <span style="font-size:12px; font-weight:800; padding:4px 10px; border-radius:20px; background:${b.unlocked ? '#d1fae5' : '#e2e8f0'}; color:${b.unlocked ? '#065f46' : '#475569'};">
                    ${b.unlocked ? 'مفتوح ✓' : 'مغلق 🔒'}
                </span>
            </div>
        `).join('');
    };

    // ---------------------------------------------------------
    // 6. GPA / Grade Calculator
    // ---------------------------------------------------------
    let gpaRows = [{ name: 'النحو والصرف', score: 38, max: 40 }, { name: 'البلاغة والأدب', score: 27, max: 30 }];

    window.renderGpaRows = function () {
        const container = document.getElementById('gpa-rows-container');
        const resEl = document.getElementById('gpa-result-box');
        if (!container) return;

        container.innerHTML = gpaRows.map((r, i) => `
            <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:10px; align-items:center;">
                <input type="text" value="${r.name}" onchange="window.updateGpaRow(${i}, 'name', this.value)" placeholder="اسم الفرع / المادة" style="flex:2; min-width:140px; padding:10px; border:1px solid #cbd5e1; border-radius:10px;">
                <input type="number" value="${r.score}" onchange="window.updateGpaRow(${i}, 'score', this.value)" placeholder="الدرجة" style="flex:1; min-width:80px; padding:10px; border:1px solid #cbd5e1; border-radius:10px;">
                <input type="number" value="${r.max}" onchange="window.updateGpaRow(${i}, 'max', this.value)" placeholder="النهاية" style="flex:1; min-width:80px; padding:10px; border:1px solid #cbd5e1; border-radius:10px;">
                <button type="button" onclick="window.removeGpaRow(${i})" style="background:#fee2e2; color:#ef4444; border:none; padding:10px 14px; border-radius:10px; cursor:pointer;"><i class="fas fa-times"></i></button>
            </div>
        `).join('');

        let totalScore = 0, totalMax = 0;
        gpaRows.forEach(r => {
            totalScore += parseFloat(r.score) || 0;
            totalMax += parseFloat(r.max) || 0;
        });

        const pct = totalMax > 0 ? ((totalScore / totalMax) * 100).toFixed(1) : 0;
        const gradeText = pct >= 90 ? 'ممتاز 🏆' : pct >= 80 ? 'جيد جداً 🌟' : pct >= 65 ? 'جيد 👍' : pct >= 50 ? 'مقبول ✓' : 'يحتاج مراجعة 📚';
        if (resEl) {
            resEl.innerHTML = `
                <div style="font-size:38px; font-weight:900; color:#12b8c5;">${pct}%</div>
                <div style="font-size:20px; font-weight:800; margin-top:4px;">التقدير العام: ${gradeText}</div>
                <div style="font-size:14px; color:#6a7c92; margin-top:4px;">المجموع: ${totalScore} من ${totalMax}</div>
            `;
        }
    };

    window.addGpaRow = function () {
        gpaRows.push({ name: '', score: 0, max: 20 });
        window.renderGpaRows();
    };
    window.updateGpaRow = function (idx, field, val) {
        if (gpaRows[idx]) {
            gpaRows[idx][field] = field === 'name' ? val : parseFloat(val);
            window.renderGpaRows();
        }
    };
    window.removeGpaRow = function (idx) {
        gpaRows.splice(idx, 1);
        window.renderGpaRows();
    };

    // ---------------------------------------------------------
    // 7. Quick Study Notes
    // ---------------------------------------------------------
    window.renderNotes = function () {
        const container = document.getElementById('notes-list-container');
        if (!container) return;
        const notes = JSON.parse(localStorage.getItem(getUserKey('notes')) || '[]');
        if (notes.length === 0) {
            container.innerHTML = `<p style="color:#6a7c92; grid-column:1/-1; text-align:center;">لا توجد ملاحظات محفوظة بعد.</p>`;
            return;
        }
        container.innerHTML = notes.map((n, idx) => `
            <div class="note-card">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <span style="background:#fef3c7; color:#92400e; padding:3px 10px; border-radius:20px; font-size:12px; font-weight:800;">${n.subject || 'عام'}</span>
                    <button onclick="window.deleteNote(${idx})" style="background:transparent; border:none; color:#ef4444; cursor:pointer;"><i class="fas fa-trash"></i></button>
                </div>
                <p style="font-size:15px; font-weight:600; line-height:1.6; white-space:pre-wrap;">${n.content}</p>
                <small style="display:block; margin-top:10px; opacity:0.7;">${n.date}</small>
            </div>
        `).join('');
    };

    window.addNote = function (e) {
        e.preventDefault();
        const subj = document.getElementById('note-subject');
        const content = document.getElementById('note-content');
        if (!content || !content.value.trim()) return;
        const notes = JSON.parse(localStorage.getItem(getUserKey('notes')) || '[]');
        notes.unshift({
            subject: (subj && subj.value.trim()) || 'اللغة العربية',
            content: content.value.trim(),
            date: new Date().toLocaleDateString('ar-EG')
        });
        localStorage.setItem(getUserKey('notes'), JSON.stringify(notes));
        content.value = '';
        window.renderNotes();
        window.renderStudentBadges();
        if (window.showToast) window.showToast('تم حفظ الملاحظة بنجاح!', 'success');
    };

    window.deleteNote = function (idx) {
        const notes = JSON.parse(localStorage.getItem(getUserKey('notes')) || '[]');
        notes.splice(idx, 1);
        localStorage.setItem(getUserKey('notes'), JSON.stringify(notes));
        window.renderNotes();
    };

    // ---------------------------------------------------------
    // 8. Student Data Export (PDF & Excel)
    // ---------------------------------------------------------
    window.exportStudentSectionPDF = function (containerId, title) {
        const container = document.getElementById(containerId);
        if (!container || !container.innerText.trim()) {
            if (window.showToast) window.showToast('لا توجد بيانات متاحة للتصدير حالياً', 'warning');
            return;
        }
        const user = JSON.parse(localStorage.getItem('spedia_currentUser') || '{}');
        const sub = `الطالب: ${user.name || 'غير محدد'} | الصف: ${user.grade || 'غير محدد'}`;
        const items = Array.from(container.children).map(el => `<div class="card-item">${el.innerText.replace(/\n+/g, '<br>')}</div>`).join('');
        window.exportHtmlToPDF(title, sub, items || `<div class="card-item">${container.innerText}</div>`);
    };

    window.exportStudentResultsExcel = function () {
        const container = document.getElementById('student-results');
        if (!container || !container.children.length) {
            if (window.showToast) window.showToast('لا توجد نتائج متاحة للتصدير حالياً', 'warning');
            return;
        }
        const rows = Array.from(container.children).map((el, idx) => [idx + 1, el.innerText.replace(/\s+/g, ' ').trim()]);
        window.exportDataToExcel(['م', 'تفاصيل النتيجة'], rows, 'نتائج_الطالب', 'النتائج');
    };

    // ---------------------------------------------------------
    // 9. Monthly Subscription Countdown & 5-Day Warning
    // ---------------------------------------------------------
    window.checkMonthlySubscription = async function () {
        let user = null;
        try { user = JSON.parse(localStorage.getItem('spedia_currentUser') || 'null'); } catch (e) { }
        if (!user || !user.code) return;

        // Refresh from Firestore if available so admin renewals take effect immediately
        if (window.fsData && window.fsData.getAllUsers) {
            try {
                const allUsers = await window.fsData.getAllUsers();
                const fresh = allUsers.find(u => u.code === user.code);
                if (fresh && fresh.subscriptionExpiresAt) {
                    user.subscriptionStart = fresh.subscriptionStart;
                    user.subscriptionExpiresAt = fresh.subscriptionExpiresAt;
                    localStorage.setItem('spedia_currentUser', JSON.stringify(user));
                }
            } catch (e) { }
        }

        if (!user.subscriptionExpiresAt) return;

        const msRemaining = user.subscriptionExpiresAt - Date.now();
        const daysRemaining = Math.ceil(msRemaining / (24 * 60 * 60 * 1000));

        if (msRemaining <= 0) {
            alert('⛔ انتهت صلاحية اشتراكك الشهري (30 يوماً). يرجى التواصل مع الإدارة لتجديد الاشتراك.');
            localStorage.removeItem('spedia_currentUser');
            window.location.href = 'login.html';
            return;
        }

        const banner = document.getElementById('subscription-status-banner');
        if (!banner) return;

        if (daysRemaining <= 5) {
            banner.innerHTML = `
                <div style="background:linear-gradient(135deg,#ef4444,#dc2626); color:#fff; padding:16px 22px; border-radius:16px; margin-bottom:20px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; box-shadow:0 10px 25px rgba(239,68,68,0.25);">
                    <div style="display:flex; align-items:center; gap:12px;">
                        <i class="fas fa-exclamation-triangle" style="font-size:26px;"></i>
                        <div>
                            <div style="font-size:17px; font-weight:900;">تحذير: اشتراكك الشهري على وشك الانتهاء!</div>
                            <div style="font-size:14px; opacity:0.95;">متبقي <strong>${daysRemaining} ${daysRemaining === 1 ? 'يوم واحد' : 'أيام'}</strong> فقط قبل إيقاف الحساب. تواصل مع الإدارة للتجديد.</div>
                        </div>
                    </div>
                    <a href="https://wa.me/201098858663?text=${encodeURIComponent('أريد تجديد اشتراكي الشهري - كود: ' + user.code)}" target="_blank" style="background:#fff; color:#dc2626; padding:10px 20px; border-radius:12px; font-weight:800; text-decoration:none;">
                        <i class="fab fa-whatsapp"></i> تجديد الاشتراك الآن
                    </a>
                </div>
            `;
            if (window.showToast) {
                window.showToast(`تنبيه: متبقي ${daysRemaining} أيام على انتهاء اشتراكك الشهري!`, 'warning');
            }
        } else {
            const expiryDate = new Date(user.subscriptionExpiresAt).toLocaleDateString('ar-EG');
            banner.innerHTML = `
                <div style="background:rgba(16,185,129,0.1); border:1px solid rgba(16,185,129,0.3); color:#065f46; padding:12px 18px; border-radius:14px; margin-bottom:18px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; font-weight:700; font-size:14px;">
                    <span><i class="fas fa-clock" style="color:#10b981; margin-left:6px;"></i> حالة الاشتراك الشهري: <strong style="color:#059669;">نشط (متبقي ${daysRemaining} يوم)</strong></span>
                    <span style="opacity:0.85;">ينتهي في: ${expiryDate}</span>
                </div>
            `;
        }
    };

    document.addEventListener('DOMContentLoaded', function () {
        updatePomoUI();
        window.renderTodos();
        window.renderGpaRows();
        window.renderNotes();
        setTimeout(window.renderStudentBadges, 600);
        setTimeout(window.checkMonthlySubscription, 400);
    });
})();

