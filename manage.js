// 管理页面逻辑：添加类别
window.addEventListener('DOMContentLoaded', async function () {
    // 添加元件逻辑
    const addComponentBtn = document.getElementById('add-component');
    if (addComponentBtn) {
        addComponentBtn.addEventListener('click', async function () {
            // 获取类别列表
            let select = document.getElementById('category-select');
            let categories = Array.from(select.options).filter(opt => opt.value).map(opt => opt.value);
            let categoryOptions = categories.length > 0 ? categories.map(c => `<option value='${c}'>${c}</option>`).join('') : '';
            let html = `
                                <form id='add-component-form'>
                                    <div class='mb-2'><label>名称</label><input type='text' class='form-control' id='component-name' required></div>
                                    <div class='mb-2'><label>类别</label><select class='form-select' id='component-category'>${categoryOptions}</select></div>
                                    <div class='mb-2'><label>封装</label><input type='text' class='form-control' id='component-footprint'></div>
                                    <div class='mb-2'><label>数量</label><input type='number' class='form-control' id='component-number' min='0'></div>
                                    <div class='mb-2'><label>描述</label><input type='text' class='form-control' id='component-description'></div>
                                    <div class='mb-2'><label>标识符</label><input type='text' class='form-control' id='component-identifier'></div>
                                </form>`;
            let modalDiv = document.createElement('div');
            modalDiv.innerHTML = `<div class='modal fade' id='add-component-modal' tabindex='-1'><div class='modal-dialog'><div class='modal-content'><div class='modal-header'><h5 class='modal-title'>添加元件</h5><button type='button' class='btn-close' data-bs-dismiss='modal'></button></div><div class='modal-body'>${html}</div><div class='modal-footer'><button type='button' class='btn btn-secondary' data-bs-dismiss='modal'>取消</button><button type='button' class='btn btn-success' id='add-component-confirm'>添加</button></div></div></div></div>`;
            document.body.appendChild(modalDiv);
            let modalEl = modalDiv.querySelector('.modal');
            let bsModal = window.bootstrap ? window.bootstrap.Modal.getOrCreateInstance(modalEl) : null;
            if (bsModal) bsModal.show();
            modalDiv.querySelector('#add-component-confirm').onclick = async function () {
                let name = modalDiv.querySelector('#component-name').value.trim();
                let category = modalDiv.querySelector('#component-category').value;
                let footprint = modalDiv.querySelector('#component-footprint').value.trim();
                let number = parseInt(modalDiv.querySelector('#component-number').value, 10) || 0;
                let description = modalDiv.querySelector('#component-description').value.trim();
                let identifier = modalDiv.querySelector('#component-identifier').value.trim();
                if (!name || !category) {
                    showAlert('名称和类别不能为空', 'danger');
                    return;
                }
                if (!window.electronAPI || typeof window.electronAPI.invoke !== 'function') {
                    showAlert('主进程通信接口不可用', 'danger');
                    return;
                }
                const id = await window.electronAPI.invoke('db-insert-component', { name, category, footprint, number, description, identifier });
                if (id) {
                    showAlert('元件添加成功', 'success');
                    doComponentSearch({ formId: 'search-form', electronAPI: window.electronAPI, render: renderComponentList });
                } else {
                    showAlert('添加失败', 'danger');
                }
                bsModal.hide();
                setTimeout(() => modalDiv.remove(), 500);
            };
            modalEl.addEventListener('hidden.bs.modal', () => setTimeout(() => modalDiv.remove(), 500));
        });
    }
    // 删除类别逻辑
    const deleteCategoryBtn = document.getElementById('delete-category');
    if (deleteCategoryBtn) {
        deleteCategoryBtn.addEventListener('click', async function () {
            // 获取当前类别列表
            let select = document.getElementById('category-select');
            if (!select || select.options.length <= 1) {
                showAlert('无可删除类别', 'warning');
                return;
            }
            // 构造弹窗选择
            let options = Array.from(select.options).filter(opt => opt.value);
            let html = `<select class='form-select' id='delete-category-select'>${options.map(opt => `<option value='${opt.value}'>${opt.value}</option>`).join('')}</select>`;
            // 创建modal
            let modalDiv = document.createElement('div');
            modalDiv.innerHTML = `<div class='modal fade' id='delete-category-modal' tabindex='-1'><div class='modal-dialog'><div class='modal-content'><div class='modal-header'><h5 class='modal-title'>删除类别</h5><button type='button' class='btn-close' data-bs-dismiss='modal'></button></div><div class='modal-body'>${html}</div><div class='modal-footer'><button type='button' class='btn btn-secondary' data-bs-dismiss='modal'>取消</button><button type='button' class='btn btn-danger' id='delete-category-confirm'>删除</button></div></div></div></div>`;
            document.body.appendChild(modalDiv);
            let modalEl = modalDiv.querySelector('.modal');
            let bsModal = window.bootstrap ? window.bootstrap.Modal.getOrCreateInstance(modalEl) : null;
            if (bsModal) bsModal.show();
            modalDiv.querySelector('#delete-category-confirm').onclick = async function () {
                let val = modalDiv.querySelector('#delete-category-select').value;
                if (!val) return;
                if (!window.electronAPI || typeof window.electronAPI.invoke !== 'function') {
                    showAlert('主进程通信接口不可用', 'danger');
                    return;
                }
                const ok = await window.electronAPI.invoke('db-delete-category', val);
                if (ok) {
                    showAlert('类别删除成功', 'success');
                    await refreshCategorySelect('category-select', window.electronAPI);
                } else {
                    showAlert('删除失败或类别不存在', 'danger');
                }
                bsModal.hide();
                setTimeout(() => modalDiv.remove(), 500);
            };
            modalEl.addEventListener('hidden.bs.modal', () => setTimeout(() => modalDiv.remove(), 500));
        });
    }
    var includeDiv = document.getElementById('component-search-include');
    if (includeDiv) {
        await fetch('./component-search.html').then(r => r.text()).then(html => {
            includeDiv.innerHTML = html;
        });
    }

    const addCategoryBtn = document.getElementById('add-category');
    const categoryModal = document.getElementById('category-modal');
    const categoryInput = document.getElementById('category-input');
    const categoryConfirm = document.getElementById('category-confirm');
    let modalInstance = null;
    if (window.bootstrap && window.bootstrap.Modal) {
        modalInstance = window.bootstrap.Modal.getOrCreateInstance(categoryModal);
    }
    if (addCategoryBtn && categoryModal && categoryInput && categoryConfirm) {
        addCategoryBtn.addEventListener('click', function () {
            categoryInput.value = '';
            if (modalInstance) modalInstance.show();
        });
        categoryConfirm.addEventListener('click', async function () {
            const name = categoryInput.value.trim();
            if (!name) return;
            if (!window.electronAPI || typeof window.electronAPI.invoke !== 'function') {
                showAlert('主进程通信接口不可用', 'danger');
                return;
            }
            const ok = await window.electronAPI.invoke('db-insert-category', name);
            if (modalInstance) modalInstance.hide();
            if (ok) {
                showAlert('类别添加成功', 'success');
            } else {
                showAlert('添加失败或类别已存在', 'danger');
            }
        });
    }

    // 搜索功能（抽象调用）
    if (typeof doComponentSearch === 'function' && typeof renderComponentList === 'function') {
        const searchForm = document.getElementById('search-form');
        searchForm.addEventListener('submit', function (e) {
            e.preventDefault();
            doComponentSearch({ formId: 'search-form', electronAPI: window.electronAPI, render: renderComponentList });
        });

        // 绑定搜索框
        const footprintInput = document.getElementById('footprint-input');
        const nameInput = document.getElementById('name-input');
        if (footprintInput) {
            footprintInput.addEventListener('keydown', function (e) {
                if (e.key === 'Enter') {
                    // 查找最近的form并提交
                    let form = footprintInput.closest('form');
                    if (form) {
                        // 阻止默认提交
                        e.preventDefault();
                        // 触发submit事件
                        form.dispatchEvent(new Event('submit', { bubbles: true }));
                    }
                }
            });
        }
        if (nameInput) {
            nameInput.addEventListener('keydown', function (e) {
                if (e.key === 'Enter') {
                    // 查找最近的form并提交
                    let form = nameInput.closest('form');
                    if (form) {
                        // 阻止默认提交
                        e.preventDefault();
                        // 触发submit事件
                        form.dispatchEvent(new Event('submit', { bubbles: true }));
                    }
                }
            });
        }
        // 页面加载时自动执行一次搜索
        doComponentSearch({ formId: 'search-form', electronAPI: window.electronAPI, render: renderComponentList });
    }
    // 页面加载时自动刷新一次类别下拉框
    if (typeof refreshCategorySelect === 'function') {
        await refreshCategorySelect('category-select', window.electronAPI);
        const refreshBtn = document.getElementById('refresh-category');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', function () {
                refreshCategorySelect('category-select', window.electronAPI);
            });
        }
    }
    // 删除元件按钮逻辑
    const delComponentBtn = document.getElementById('delete-component');
    if (delComponentBtn) {
        delComponentBtn.addEventListener('click', async () => {
            const selectedRows = document.querySelectorAll('.component-list tr.selected');
            if (selectedRows.length === 0) {
                window.showAlert('请先选中要删除的元件', 'warning');
                return;
            }
            const ids = Array.from(selectedRows).map(tr => tr.getAttribute('data-id')).filter(Boolean);
            if (ids.length === 0) {
                window.showAlert('未找到元件ID', 'danger');
                return;
            }
            // Bootstrap确认弹窗
            let modalDiv = document.createElement('div');
            modalDiv.innerHTML = `<div class='modal fade' id='delete-component-modal' tabindex='-1'><div class='modal-dialog'><div class='modal-content'><div class='modal-header'><h5 class='modal-title'>确认删除</h5><button type='button' class='btn-close' data-bs-dismiss='modal'></button></div><div class='modal-body'>确定要删除选中的 <b>${ids.length}</b> 个元件吗？</div><div class='modal-footer'><button type='button' class='btn btn-secondary' data-bs-dismiss='modal'>取消</button><button type='button' class='btn btn-danger' id='delete-component-confirm'>删除</button></div></div></div></div>`;
            document.body.appendChild(modalDiv);
            let modalEl = modalDiv.querySelector('.modal');
            let bsModal = window.bootstrap ? window.bootstrap.Modal.getOrCreateInstance(modalEl) : null;
            if (bsModal) bsModal.show();
            modalDiv.querySelector('#delete-component-confirm').onclick = async function () {
                try {
                    await window.electronAPI.invoke('db-delete-components', ids);
                    window.showAlert('删除成功', 'success');
                    if (typeof window.doComponentSearch === 'function') window.doComponentSearch();
                } catch (e) {
                    window.showAlert('删除失败：' + e.message, 'danger');
                }
                bsModal.hide();
                setTimeout(() => modalDiv.remove(), 500);
            };
            modalEl.addEventListener('hidden.bs.modal', () => setTimeout(() => modalDiv.remove(), 500));
        });
    }

    // 修改元件按钮逻辑
    const editComponentBtn = document.getElementById('edit-component');
    if (editComponentBtn) {
        editComponentBtn.addEventListener('click', async () => {
            const selectedRows = document.querySelectorAll('.component-list tr.selected');
            if (selectedRows.length !== 1) {
                window.showAlert('请只选中一个元件进行修改', 'warning');
                return;
            }
            const id = selectedRows[0].getAttribute('data-id');
            if (!id) {
                window.showAlert('未找到元件ID', 'danger');
                return;
            }
            // 获取元件详情
            let component = await window.electronAPI.invoke('db-get-component', id);
            if (!component) {
                window.showAlert('元件信息获取失败', 'danger');
                return;
            }
            // 获取类别列表
            let select = document.getElementById('category-select');
            let categories = Array.from(select.options).filter(opt => opt.value).map(opt => opt.value);
            let categoryOptions = categories.length > 0 ? categories.map(c => `<option value='${c}'${component.category === c ? ' selected' : ''}>${c}</option>`).join('') : '';
            let html = `
                <form id='edit-component-form'>
                    <div class='mb-2'><label>名称</label><input type='text' class='form-control' id='edit-component-name' value='${component.name || ''}' required></div>
                    <div class='mb-2'><label>类别</label><select class='form-select' id='edit-component-category'>${categoryOptions}</select></div>
                    <div class='mb-2'><label>封装</label><input type='text' class='form-control' id='edit-component-footprint' value='${component.footprint || ''}'></div>
                    <div class='mb-2'><label>数量</label><input type='number' class='form-control' id='edit-component-number' min='0' value='${component.number || 0}'></div>
                    <div class='mb-2'><label>描述</label><input type='text' class='form-control' id='edit-component-description' value='${component.description || ''}'></div>
                    <div class='mb-2'><label>标识符</label><input type='text' class='form-control' id='edit-component-identifier' value='${component.identifier || ''}'></div>
                </form>`;
            let modalDiv = document.createElement('div');
            modalDiv.innerHTML = `<div class='modal fade' id='edit-component-modal' tabindex='-1'><div class='modal-dialog'><div class='modal-content'><div class='modal-header'><h5 class='modal-title'>修改元件</h5><button type='button' class='btn-close' data-bs-dismiss='modal'></button></div><div class='modal-body'>${html}</div><div class='modal-footer'><button type='button' class='btn btn-secondary' data-bs-dismiss='modal'>取消</button><button type='button' class='btn btn-primary' id='edit-component-confirm'>保存</button></div></div></div></div>`;
            document.body.appendChild(modalDiv);
            let modalEl = modalDiv.querySelector('.modal');
            let bsModal = window.bootstrap ? window.bootstrap.Modal.getOrCreateInstance(modalEl) : null;
            if (bsModal) bsModal.show();
            modalDiv.querySelector('#edit-component-confirm').onclick = async function () {
                let name = modalDiv.querySelector('#edit-component-name').value.trim();
                let category = modalDiv.querySelector('#edit-component-category').value;
                let footprint = modalDiv.querySelector('#edit-component-footprint').value.trim();
                let number = parseInt(modalDiv.querySelector('#edit-component-number').value, 10) || 0;
                let description = modalDiv.querySelector('#edit-component-description').value.trim();
                let identifier = modalDiv.querySelector('#edit-component-identifier').value.trim();
                if (!name || !category) {
                    window.showAlert('名称和类别不能为空', 'danger');
                    return;
                }
                try {
                    await window.electronAPI.invoke('db-update-component', { id, name, category, footprint, number, description, identifier });
                    window.showAlert('修改成功', 'success');
                    if (typeof window.doComponentSearch === 'function') window.doComponentSearch();
                } catch (e) {
                    window.showAlert('修改失败：' + e.message, 'danger');
                }
                bsModal.hide();
                setTimeout(() => modalDiv.remove(), 500);
            };
            modalEl.addEventListener('hidden.bs.modal', () => setTimeout(() => modalDiv.remove(), 500));
        });
    }

    const backupDatabaseBtn = document.getElementById('backup-database');
    if (backupDatabaseBtn) {
        backupDatabaseBtn.addEventListener('click', async () => {
            const res = await window.electronAPI.invoke('show-save');
            if (!res) return;
            window.electronAPI.invoke('export-database', res)
        });
    }

    const loadDatabaseBtn = document.getElementById('load-database');
    if (loadDatabaseBtn) {
        loadDatabaseBtn.onclick = async function () {
            const file = await window.electronAPI.invoke('show-open');
            if (!file) return;
            window.electronAPI.invoke('update-database', file);
        };
    }

    // 左侧元件列表快捷键：Del删除，Insert添加
    const leftPane = document.getElementById('left-pane');
    if (leftPane) {
        leftPane.tabIndex = 0;
        leftPane.addEventListener('keydown', function (e) {
            if (e.key === 'Delete') {
                // 触发删除元件按钮点击（弹窗确认）
                const delBtn = document.getElementById('delete-component');
                if (delBtn) delBtn.click();
            } else if (e.key === 'Insert') {
                // 触发添加元件按钮点击（弹窗）
                const addBtn = document.getElementById('add-component');
                if (addBtn) addBtn.click();
            }
        });
    }
});