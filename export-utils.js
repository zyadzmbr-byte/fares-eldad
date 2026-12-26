/**
 * export-utils.js
 * أدوات تصدير البيانات (Excel & PDF) والإشعارات السريعة لمنصة فارس الضاد التعليمية
 */

(function () {
    // Toast notification helper
    window.showToast = function (message, type = 'success') {
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            container.style.cssText = 'position:fixed; bottom:25px; left:25px; z-index:999999; display:flex; flex-direction:column; gap:10px; max-width:90vw;';
            document.body.appendChild(container);
        }

        const colors = {
            success: 'linear-gradient(135deg, #10b981, #059669)',
            error: 'linear-gradient(135deg, #ef4444, #dc2626)',
            info: 'linear-gradient(135deg, #12b8c5, #1e3c72)',
            warning: 'linear-gradient(135deg, #f59e0b, #d97706)'
        };
        const icons = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            info: 'fa-info-circle',
            warning: 'fa-bell'
        };

        const toast = document.createElement('div');
        toast.style.cssText = `
            background: ${colors[type] || colors.info};
            color: #fff;
            padding: 14px 22px;
            border-radius: 14px;
            font-family: 'Tajawal', sans-serif;
            font-weight: 700;
            font-size: 15px;
            box-shadow: 0 12px 30px rgba(0,0,0,0.2);
            display: flex;
            align-items: center;
            gap: 10px;
            opacity: 0;
            transform: translateY(15px);
            transition: all 0.3s ease;
            direction: rtl;
        `;
        toast.innerHTML = `<i class="fas ${icons[type] || icons.info}" style="font-size:18px;"></i><span>${message}</span>`;
        container.appendChild(toast);

        requestAnimationFrame(() => {
            toast.style.opacity = '1';
            toast.style.transform = 'translateY(0)';
        });

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(15px)';
            setTimeout(() => toast.remove(), 300);
        }, 3200);
    };

    // Extract clean 2D array from an HTML table (skipping action columns like حذف/إجراء)
    function extractTableData(tableId) {
        const table = document.getElementById(tableId);
        if (!table) return { headers: [], rows: [] };

        const trs = Array.from(table.querySelectorAll('tr')).filter(tr => tr.style.display !== 'none');
        if (trs.length === 0) return { headers: [], rows: [] };

        const firstCells = Array.from(trs[0].querySelectorAll('th, td'));
        const skipIndices = new Set();
        const headers = [];

        firstCells.forEach((cell, idx) => {
            const text = cell.innerText.trim();
            if (text === 'حذف' || text === 'إجراء' || text === 'تعديل' || text === 'التحكم' || text === 'إجراءات') {
                skipIndices.add(idx);
            } else {
                headers.push(text);
            }
        });

        const rows = [];
        for (let i = 1; i < trs.length; i++) {
            const cells = Array.from(trs[i].querySelectorAll('td, th'));
            if (cells.length === 0) continue;
            // Skip "no data" colspan rows
            if (cells.length === 1 && cells[0].hasAttribute('colspan')) continue;

            const row = [];
            cells.forEach((cell, idx) => {
                if (!skipIndices.has(idx)) {
                    // Clean button text if a cell only has a link/button, or keep innerText
                    row.push(cell.innerText.replace(/\s+/g, ' ').trim());
                }
            });
            if (row.length > 0) rows.push(row);
        }

        return { headers, rows };
    }

    // Export HTML Table to Excel (.xlsx)
    window.exportTableToExcel = function (tableId, fileName = 'تقرير_المنصة', sheetName = 'البيانات') {
        const { headers, rows } = extractTableData(tableId);
        if (rows.length === 0) {
            window.showToast('لا توجد بيانات متاحة للتصدير حالياً', 'warning');
            return;
        }

        if (typeof XLSX === 'undefined') {
            // Fallback to CSV with UTF-8 BOM if SheetJS didn't load
            const csvRows = [headers, ...rows].map(r =>
                r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')
            );
            const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${fileName}_${new Date().toISOString().slice(0, 10)}.csv`;
            a.click();
            URL.revokeObjectURL(url);
            window.showToast('تم تصدير البيانات بصيغة CSV بنجاح!', 'success');
            return;
        }

        const aoa = [headers, ...rows];
        const ws = XLSX.utils.aoa_to_sheet(aoa);

        // Auto-fit column widths
        const colWidths = headers.map((h, i) => {
            let maxLen = h.length;
            rows.forEach(r => {
                if (r[i] && String(r[i]).length > maxLen) {
                    maxLen = String(r[i]).length;
                }
            });
            return { wch: Math.min(Math.max(maxLen + 5, 14), 45) };
        });
        ws['!cols'] = colWidths;

        const wb = XLSX.utils.book_new();
        wb.Workbook = { Views: [{ RTL: true }] };
        XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
        XLSX.writeFile(wb, `${fileName}_${new Date().toISOString().slice(0, 10)}.xlsx`);
        window.showToast('تم تنزيل ملف Excel بنجاح!', 'success');
    };

    // Export generic JS array of objects to Excel (.xlsx)
    window.exportDataToExcel = function (headers, rows, fileName = 'تقرير_المنصة', sheetName = 'البيانات') {
        if (!rows || rows.length === 0) {
            window.showToast('لا توجد بيانات للتصدير حالياً', 'warning');
            return;
        }
        if (typeof XLSX === 'undefined') {
            const csvRows = [headers, ...rows].map(r =>
                r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')
            );
            const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${fileName}_${new Date().toISOString().slice(0, 10)}.csv`;
            a.click();
            URL.revokeObjectURL(url);
            window.showToast('تم تصدير البيانات بنجاح!', 'success');
            return;
        }

        const aoa = [headers, ...rows];
        const ws = XLSX.utils.aoa_to_sheet(aoa);
        ws['!cols'] = headers.map((h, i) => {
            let maxLen = h.length;
            rows.forEach(r => { if (r[i] && String(r[i]).length > maxLen) maxLen = String(r[i]).length; });
            return { wch: Math.min(Math.max(maxLen + 5, 14), 45) };
        });

        const wb = XLSX.utils.book_new();
        wb.Workbook = { Views: [{ RTL: true }] };
        XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
        XLSX.writeFile(wb, `${fileName}_${new Date().toISOString().slice(0, 10)}.xlsx`);
        window.showToast('تم تنزيل ملف Excel بنجاح!', 'success');
    };

    // Open clean RTL Printable PDF Report for a Table
    window.exportTableToPDF = function (tableId, title = 'تقرير منصة فارس الضاد التعليمية', subtitle = '') {
        const { headers, rows } = extractTableData(tableId);
        if (rows.length === 0) {
            window.showToast('لا توجد بيانات متاحة للطباعة أو الحفظ كـ PDF', 'warning');
            return;
        }
        openPrintWindow(title, subtitle, `
            <table>
                <thead>
                    <tr>${headers.map(h => `<th>${escapeHtml(h)}</th>`).join('')}</tr>
                </thead>
                <tbody>
                    ${rows.map(r => `<tr>${r.map(c => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('')}
                </tbody>
            </table>
        `);
    };

    // Open clean RTL Printable PDF Report for Custom HTML / Cards
    window.exportHtmlToPDF = function (title, subtitle, bodyHtml) {
        if (!bodyHtml || !bodyHtml.trim()) {
            window.showToast('لا يوجد محتوى لتصديره كـ PDF', 'warning');
            return;
        }
        openPrintWindow(title, subtitle, bodyHtml);
    };

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    function openPrintWindow(title, subtitle, contentHtml) {
        const nowStr = new Date().toLocaleString('ar-EG');
        const printWin = window.open('', '_blank', 'width=950,height=750');
        if (!printWin) {
            window.showToast('يرجى السماح بالنوافذ المنبثقة (Pop-ups) لتنزيل ملف PDF', 'error');
            return;
        }

        printWin.document.write(`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <title>${escapeHtml(title)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800;900&display=swap" rel="stylesheet">
    <style>
        * { box-sizing: border-box; font-family: 'Tajawal', sans-serif; }
        body { margin: 0; padding: 30px; color: #121e33; background: #fff; }
        .pdf-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 3px solid #12b8c5;
            padding-bottom: 18px;
            margin-bottom: 24px;
        }
        .pdf-brand h1 { margin: 0; font-size: 24px; color: #12b8c5; font-weight: 900; }
        .pdf-brand p { margin: 4px 0 0; color: #6a7c92; font-size: 14px; font-weight: 600; }
        .pdf-meta { text-align: left; font-size: 13px; color: #6a7c92; }
        .pdf-title { font-size: 20px; font-weight: 800; color: #1e3c72; margin: 0 0 6px; }
        .pdf-sub { font-size: 14px; color: #6a7c92; margin: 0 0 20px; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
        th { background: #12b8c5; color: #fff; padding: 11px 12px; text-align: right; font-weight: 800; border: 1px solid #0e9ba6; }
        td { padding: 10px 12px; border: 1px solid #e2e8f0; text-align: right; font-weight: 600; }
        tr:nth-child(even) td { background: #f8fafc; }
        .card-item { border: 1px solid #e2e8f0; border-right: 4px solid #12b8c5; border-radius: 10px; padding: 14px; margin-bottom: 12px; background: #f9fbfd; }
        .pdf-footer { margin-top: 30px; padding-top: 12px; border-top: 1px solid #e2e8f0; text-align: center; font-size: 12px; color: #94a3b8; }
        @media print {
            body { padding: 10px; }
            .no-print { display: none !important; }
        }
    </style>
</head>
<body>
    <div class="pdf-header">
        <div class="pdf-brand">
            <h1>منصة فارس الضاد التعليمية</h1>
            <p>أستاذ عماد سعدون - معلم خبير لغة عربية</p>
        </div>
        <div class="pdf-meta">
            <div>تاريخ التقرير: ${nowStr}</div>
        </div>
    </div>
    <h2 class="pdf-title">${escapeHtml(title)}</h2>
    ${subtitle ? `<p class="pdf-sub">${escapeHtml(subtitle)}</p>` : ''}
    ${contentHtml}
    <div class="pdf-footer">تم استخراج هذا التقرير آلياً من منصة فارس الضاد التعليمية</div>
    <script>
        window.onload = function() {
            setTimeout(function() { window.print(); }, 450);
        };
    <\/script>
</body>
</html>`);
        printWin.document.close();
        window.showToast('تم تجهيز التقرير للطباعة أو الحفظ كـ PDF', 'info');
    }
})();

