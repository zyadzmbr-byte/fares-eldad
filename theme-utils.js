/**
 * theme-utils.js
 * نظام الوضع الليلي والنهاري (Dark / Light Mode) لجميع صفحات المنصة
 */
(function () {
    const STORAGE_KEY = 'fares_theme';

    function applyTheme(theme) {
        if (theme === 'dark') {
            document.documentElement.classList.add('dark-mode');
            document.body && document.body.classList.add('dark-mode');
        } else {
            document.documentElement.classList.remove('dark-mode');
            document.body && document.body.classList.remove('dark-mode');
        }
        const btn = document.getElementById('global-theme-toggle');
        if (btn) {
            btn.innerHTML = theme === 'dark'
                ? '<i class="fas fa-sun"></i>'
                : '<i class="fas fa-moon"></i>';
            btn.title = theme === 'dark' ? 'التبديل للوضع النهاري' : 'التبديل للوضع الليلي';
        }
    }

    window.togglePlatformTheme = function () {
        const current = localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        localStorage.setItem(STORAGE_KEY, next);
        applyTheme(next);
        if (window.showToast) {
            window.showToast(next === 'dark' ? 'تم تفعيل الوضع الليلي 🌙' : 'تم تفعيل الوضع النهاري ☀️', 'info');
        }
    };

    // Apply immediately on script load
    const saved = localStorage.getItem(STORAGE_KEY) || 'light';
    applyTheme(saved);

    document.addEventListener('DOMContentLoaded', function () {
        applyTheme(localStorage.getItem(STORAGE_KEY) || 'light');

        if (!document.getElementById('global-theme-toggle')) {
            const btn = document.createElement('button');
            btn.id = 'global-theme-toggle';
            btn.type = 'button';
            btn.onclick = window.togglePlatformTheme;
            btn.style.cssText = `
                position: fixed;
                bottom: 20px;
                left: 20px;
                z-index: 99998;
                width: 52px;
                height: 52px;
                border-radius: 50%;
                border: 2px solid rgba(255,255,255,0.25);
                background: linear-gradient(135deg, #12b8c5, #1e3c72);
                color: #fff;
                font-size: 20px;
                cursor: pointer;
                box-shadow: 0 8px 20px rgba(0,0,0,0.25);
                display: flex;
                align-items: center;
                justify-content: center;
                transition: transform 0.25s ease, box-shadow 0.25s ease;
            `;
            btn.onmouseover = () => btn.style.transform = 'scale(1.08)';
            btn.onmouseout = () => btn.style.transform = 'scale(1)';
            document.body.appendChild(btn);
            applyTheme(localStorage.getItem(STORAGE_KEY) || 'light');
        }
    });
})();

