// Bootstrap风格弹窗，自动消失
function showAlert(msg, type = 'info', timeout = 2000) {
    const area = document.getElementById('alert-area');
    if (!area) return;
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `<div class="alert alert-${type} alert-dismissible fade show custom-alert-popup" role="alert">
      ${msg}
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="关闭"></button>
    </div>`;
    const alertDiv = wrapper.firstChild;
    area.appendChild(alertDiv);
    setTimeout(() => {
        if (alertDiv) alertDiv.classList.remove('show');
        setTimeout(() => alertDiv && alertDiv.remove(), 500);
    }, timeout);
}
// 刷新类别下拉框工具函数
async function refreshCategorySelect(selectId = 'category-select', electronAPI = window.electronAPI) {
    if (electronAPI && typeof electronAPI.invoke === 'function') {
        try {
            const categories = await electronAPI.invoke('db-get-categories');
            const select = document.getElementById(selectId);
            if (select && Array.isArray(categories)) {
                select.innerHTML = '<option value="">全部类别</option>' + categories.map(c => `<option value="${c}">${c}</option>`).join('');
            }
        } catch (e) {
            showAlert('加载类别失败：' + e.message, 'danger');
        }
    }
}

// 元件搜索功能抽象
async function doComponentSearch({
    formId = 'search-form',
    electronAPI = window.electronAPI,
    render = renderComponentList
} = {}) {
    const searchForm = document.getElementById(formId);
    if (!searchForm) return;
    if (!electronAPI || typeof electronAPI.invoke !== 'function') {
        showAlert('未检测到主进程通信接口，无法搜索。', 'danger');
        return;
    }
    const category = document.getElementById('category-select').value;
    const footprint = document.getElementById('footprint-input').value.trim();
    const footprintFuzzy = document.getElementById('footprint-mode').value === 'fuzzy';
    // 名称相关搜索条件
    const name = document.getElementById('name-input').value.trim();
    const nameFuzzy = document.getElementById('name-mode').value === 'fuzzy';
    // 标识符相关搜索条件
    const identifier = document.getElementById('identifier-input')?.value?.trim() || '';
    const identifierFuzzy = document.getElementById('identifier-mode')?.value === 'fuzzy';
    const query = { category, footprint, footprintFuzzy, name, nameFuzzy, identifier, identifierFuzzy };
    const result = await electronAPI.invoke('db-query-components', query);
    if (typeof render === 'function') render(result);
}

// 元件列表渲染抽象
function renderComponentList(data) {
    const listDiv = document.querySelector('.component-search-list');
    if (!listDiv) return;
    while (listDiv.firstChild) listDiv.removeChild(listDiv.firstChild);
    const table = document.createElement('table');
    table.className = 'table table-hover mb-0';
    table.id = 'component-table';
    const thead = document.createElement('thead');
    thead.innerHTML = '<tr><th>名称</th><th>封装</th><th>类别</th><th>数量</th><th>备注</th><th>标识符</th></tr>';
    table.appendChild(thead);
    const tbody = document.createElement('tbody');
    if (Array.isArray(data) && data.length > 0) {
        for (const item of data) {
            const tr = document.createElement('tr');
            tr.setAttribute('data-id', item.id);
            tr.innerHTML = `<td>${item.name || ''}</td><td>${item.footprint || ''}</td><td>${item.category || ''}</td><td>${item.number ?? ''}</td><td>${item.description || ''}</td><td>${item.identifier || ''}</td>`;
            // 选中/多选逻辑
            tr.addEventListener('click', function (e) {
                const isCtrl = e.ctrlKey || e.metaKey;
                if (!isCtrl) {
                    // 单选，清除所有选中
                    Array.from(tbody.querySelectorAll('tr.selected')).forEach(row => row.classList.remove('selected'));
                    tr.classList.add('selected');
                } else {
                    // Ctrl多选
                    tr.classList.toggle('selected');
                }
            });
            tbody.appendChild(tr);
        }
    } else {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.className = 'text-muted';
        td.colSpan = 6;
        td.textContent = '无匹配元件';
        tr.appendChild(td);
        tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    listDiv.appendChild(table);
}
