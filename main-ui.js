function createList() {
    return {
        customListData: [],
        selectedRows: [],
        selectedCols: [],
        colWidths: [],
        markedRows: new Set(),
        list: null,
        getMinWidth: function getMinWidth(data, bold = true) {
            const tempSpan = document.createElement('span');
            tempSpan.style.visibility = 'hidden';
            tempSpan.style.position = 'absolute';
            tempSpan.style.whiteSpace = 'nowrap';
            if (bold) {
                tempSpan.style.fontWeight = 'bold';
            }
            tempSpan.textContent = data;
            document.body.appendChild(tempSpan);
            result = tempSpan.offsetWidth + 10
            document.body.removeChild(tempSpan);
            return result;
        },
        makeCellEditable: function makeCellEditable(td) {
            if (td.querySelector('input')) return;
            const row = parseInt(td.getAttribute('data-row'));
            const col = parseInt(td.getAttribute('data-col'));
            const oldValue = td.textContent;
            const input = document.createElement('input');
            input.type = 'text';
            input.value = oldValue;
            input.className = 'form-control form-control-sm';
            input.style.minWidth = '60px';
            td.innerHTML = '';
            td.appendChild(input);
            input.focus();
            input.select();
            input.addEventListener('blur', function () {
                const newValue = input.value;
                customListData[row][col] = newValue;
                td.innerHTML = newValue.replace(/</g, '&lt;').replace(/>/g, '&gt;');
            });
        },
        makeHeaderEditable: function makeHeaderEditable(th) {
            if (th.querySelector('input')) return;
            const col = parseInt(th.getAttribute('data-colhead'));
            const oldValue = th.textContent;
            const input = document.createElement('input');
            input.type = 'text';
            input.value = oldValue;
            input.className = 'form-control form-control-sm';
            input.style.minWidth = '60px';
            th.innerHTML = '';
            th.appendChild(input);
            input.focus();
            input.select();
            input.addEventListener('blur', function () {
                const newValue = input.value;
                customListData[0][col] = newValue;
            });
        },
        makeColResizable: function makeColResizable() {
            let resizingCol = null;
            let startX = 0;
            let startWidth = 0;
            let thEl = null;
            let tdEls = null;
            this.list.addEventListener('mousedown', function (e) {
                if (e.target.classList.contains('col-resizer')) {
                    resizingCol = parseInt(e.target.getAttribute('data-resize-col'));
                    thEl = e.target.closest('th');
                    startX = e.clientX;
                    startWidth = thEl.offsetWidth;
                    // 选中所有td
                    tdEls = Array.from(this.list.querySelectorAll(`td[data-col="${resizingCol}"]`));
                    document.body.style.cursor = 'col-resize';
                    // 初始化全局列宽存储
                    if (!this.colWidths[resizingCol]) this.colWidths[resizingCol] = startWidth;
                    e.preventDefault();
                }
            }.bind(this));
            document.addEventListener('mousemove', function onColResizeMove(e) {
                if (resizingCol !== null && thEl) {
                    const delta = e.clientX - startX;
                    let newWidth = startWidth + delta;
                    // 只用表头内容宽度做最小宽度
                    let minContentWidth = parseFloat(thEl.style.minWidth);
                    if (newWidth < minContentWidth) newWidth = minContentWidth;
                    thEl.style.width = newWidth + 'px';
                    thEl.style.minWidth = minContentWidth + 'px';
                    if (tdEls) {
                        tdEls.forEach(td => {
                            td.style.width = newWidth + 'px';
                            td.style.minWidth = minContentWidth + 'px';
                        });
                    }
                    let totalWidth = 0;
                    const allThs = Array.from(this.list.querySelectorAll('th'));
                    allThs.forEach(th => {
                        let w = parseFloat(th.style.width);
                        totalWidth += w;
                    });
                    this.list.style.width = totalWidth + 'px';
                }
            }.bind(this));
            document.addEventListener('mouseup', function onColResizeUp(e) {
                if (resizingCol !== null && thEl) {
                    const finalWidth = thEl.offsetWidth;
                    this.colWidths[resizingCol] = finalWidth;
                    resizingCol = null;
                    thEl = null;
                    tdEls = null;
                    document.body.style.cursor = '';
                }
            }.bind(this));
        },
        createList: function createList(container) {
            this.list = document.createElement('table');
            this.list.className = 'table table-bordered table-sm mb-0';
            container.appendChild(this.list);
        },
        addRow: function () {
            const colCount = this.customListData[0]?.length || 1;
            this.customListData.push(Array(colCount).fill(''));
            this.updateList(this.customListData);
        },
        delRow: function () {
            if (this.selectedRows.length > 0 && this.customListData.length > 2) {
                this.selectedRows.sort((a, b) => b - a).forEach(rowIdx => {
                    if (rowIdx > 0 && this.customListData.length > 2) {
                        this.customListData.splice(rowIdx, 1);
                    }
                });
                this.selectedRows = [];
                this.updateList(this.customListData);
            }
        },
        addCol: function () {
            this.customListData.forEach(row => row.push(''));
            this.updateList(this.customListData);
        },
        delCol: function () {
            if (this.selectedCols.length > 0 && this.customListData[0] && this.customListData[0].length > 1) {
                this.selectedCols.sort((a, b) => b - a).forEach(colIdx => {
                    if (this.customListData[0].length > 1) {
                        this.customListData.forEach(row => row.splice(colIdx, 1));
                    }
                });
                this.selectedCols = [];
                this.updateList(this.customListData);
            }
        },
        uploadCSV: function (e, callback = null) {
            const uploadInput = document.getElementById('upload-csv');
            const file = uploadInput.files[0];
            if (!file) return;
            uploadInput.value = '';
            const reader = new FileReader();
            reader.onload = (evt) => {
                const text = evt.target.result;
                const rows = text.split(/\r?\n/).filter(row => row.trim() !== '');
                const data = rows.map(row => row.split('\t'));
                this.updateList(data);
                if (callback) callback();
            };
            reader.readAsText(file, 'utf-8');
        },
        updateList: function updateList(newData) {
            this.customListData = newData;
            this.list.innerHTML = '';

            // 表头
            const thead = document.createElement('thead');
            const trHead = document.createElement('tr');
            this.customListData[0].forEach((cell, j) => {
                const th = document.createElement('th');
                th.setAttribute('data-colhead', j);
                th.className = `col-head${this.selectedCols.includes(j) ? ' table-primary' : ''} th-resizable`;
                th.tabIndex = 0;

                let cellText = cell;
                if (typeof cell === 'object' && cell !== null && cell.type === 'html') {
                    cellText = cell.html || '';
                }
                minWidth = Math.max(this.getMinWidth(typeof cellText === 'string' ? cellText : ''), 40);
                if (!this.colWidths[j] || this.colWidths[j] < minWidth) this.colWidths[j] = minWidth;
                th.style.width = this.colWidths[j] + 'px';
                th.style.minWidth = minWidth + 'px';
                th.style.whiteSpace = 'normal';

                const span = document.createElement('span');
                if (typeof cell === 'object' && cell !== null && cell.type === 'html') {
                    span.innerHTML = cell.html || '';
                } else {
                    span.textContent = cell;
                }
                th.appendChild(span);
                const resizer = document.createElement('div');
                resizer.className = 'col-resizer';
                resizer.setAttribute('data-resize-col', j);
                th.appendChild(resizer);
                trHead.appendChild(th);
            });
            thead.appendChild(trHead);
            this.list.appendChild(thead);

            // 表体
            const tbody = document.createElement('tbody');
            for (let i = 1; i < this.customListData.length; i++) {
                const tr = document.createElement('tr');
                // 优先显示选中（蓝色），否则显示标记（绿色）
                let isSelected = this.selectedRows.includes(i);
                let isMarked = this.markedRows.has(i);
                if (isSelected) {
                    tr.classList.add('table-primary');
                } else if (isMarked) {
                    tr.classList.add('row-marked');
                }
                this.customListData[i].forEach((cell, j) => {
                    const td = document.createElement('td');
                    td.setAttribute('data-row', i);
                    td.setAttribute('data-col', j);
                    td.tabIndex = 0;
                    if (!this.colWidths[j]) td.style.width = td.style.minWidth;
                    else td.style.width = this.colWidths[j] + 'px';
                    td.style.whiteSpace = 'normal';
                    if (typeof cell === 'object' && cell !== null && cell.type === 'html') {
                        td.innerHTML = cell.html || '';
                    } else {
                        td.textContent = cell;
                    }
                    // 优先显示选中（蓝色），否则显示标记（绿色）
                    if (isSelected) {
                        td.classList.add('table-primary');
                    } else if (isMarked) {
                        td.classList.add('row-marked');
                    }
                    tr.appendChild(td);
                });
                tbody.appendChild(tr);
            }
            this.list.appendChild(tbody);

            let totalWidth = 0;
            const allThs = Array.from(this.list.querySelectorAll('th'));
            allThs.forEach(th => {
                totalWidth += th.style.width ? parseFloat(th.style.width) : 40;
            });
            this.list.style.width = totalWidth + 'px'; // 让表格重新计算宽度

            this.addBindingEvents();
            this.makeColResizable();
        },
        addBindingEvents: function () {
            // 绑定可编辑事件
            this.list.addEventListener('dblclick', function (e) {
                if (e.target.tagName === 'TD') this.makeCellEditable(e.target);
                // 双击th任意区域（文字或空白）都可唤起表头编辑
                if (e.target.tagName === 'TH') this.makeHeaderEditable(e.target);
                if (e.target.parentElement && e.target.parentElement.tagName === 'TH') this.makeHeaderEditable(e.target.parentElement);
            }.bind(this));
            this.list.addEventListener('keydown', function (e) {
                if (e.target.tagName === 'INPUT' && (e.key === 'Enter' || e.key === 'Tab')) {
                    e.preventDefault();
                    e.target.blur();
                }
            }.bind(this));
            // 多选逻辑：Ctrl多选，普通点击单选
            this.list.addEventListener('click', function (e) {
                let needUpdate = false;
                if (e.target.hasAttribute('data-colhead')) {
                    const colIdx = parseInt(e.target.getAttribute('data-colhead'));
                    if (e.ctrlKey) {
                        if (this.selectedCols.includes(colIdx)) {
                            this.selectedCols = this.selectedCols.filter(c => c !== colIdx);
                        } else {
                            this.selectedCols = [...this.selectedCols, colIdx];
                        }
                    } else {
                        this.selectedCols = [colIdx];
                    }
                    this.selectedRows = [];
                    needUpdate = true;
                } else if (e.target.tagName === 'TD') {
                    const row = parseInt(e.target.getAttribute('data-row'));
                    if (!isNaN(row) && row > 0) {
                        if (e.ctrlKey) {
                            if (this.selectedRows.includes(row)) {
                                this.selectedRows = this.selectedRows.filter(r => r !== row);
                            } else {
                                this.selectedRows = [...this.selectedRows, row];
                            }
                        } else {
                            this.selectedRows = [row];
                        }
                        this.selectedCols = [];
                        needUpdate = true;
                    }
                }
                if (needUpdate) {
                    // 只刷新高亮class
                    // 表头
                    const ths = this.list.querySelectorAll('th[data-colhead]');
                    ths.forEach(th => {
                        const col = parseInt(th.getAttribute('data-colhead'));
                        if (this.selectedCols.includes(col)) {
                            if (!th.classList.contains('table-primary')) th.classList.add('table-primary');
                        } else {
                            th.classList.remove('table-primary');
                        }
                    });
                    // 表体
                    const trs = this.list.querySelectorAll('tbody tr');
                    trs.forEach((tr, idx) => {
                        // idx+1 对应数据行号
                        if (this.selectedRows.includes(idx + 1)) {
                            if (!tr.classList.contains('table-primary')) tr.classList.add('table-primary');
                        } else {
                            tr.classList.remove('table-primary');
                        }
                    });
                }
            }.bind(this));
            this.list.onkeydown = function (e) {
                if (e.key === 'Delete') {
                    // 优先删除选中行
                    if (this.selectedRows.length > 0 && this.customListData.length > 2) {
                        this.selectedRows.sort((a, b) => b - a).forEach(rowIdx => {
                            if (rowIdx > 0 && this.customListData.length > 2) {
                                this.customListData.splice(rowIdx, 1);
                            }
                        });
                        this.selectedRows = [];
                        this.updateList(this.customListData);
                    } else if (this.selectedCols.length > 0 && this.customListData[0] && this.customListData[0].length > 1) {
                        this.selectedCols.sort((a, b) => b - a).forEach(colIdx => {
                            if (this.customListData[0].length > 1) {
                                this.customListData.forEach(row => row.splice(colIdx, 1));
                            }
                        });
                        this.selectedCols = [];
                        this.updateList(this.customListData);
                    }
                } else if (e.key === 'Insert') {
                    const colCount = this.customListData[0]?.length || 1;
                    this.customListData.push(Array(colCount).fill(''));
                    this.updateList(this.customListData);
                }
            }.bind(this);
        },
        markFunction: function () {
            // 标记/取消标记当前选中的行
            if (Array.isArray(this.selectedRows) && this.selectedRows.length > 0) {
                this.selectedRows.forEach(idx => {
                    if (this.markedRows.has(idx)) {
                        this.markedRows.delete(idx);
                    } else {
                        this.markedRows.add(idx);
                    }
                });
                this.selectedRows = []; // 清空选中状态
                this.updateList(this.customListData);
            }
        }
    }
}

window.addEventListener('DOMContentLoaded', async function () {
    function syncTable(left_list, right_list) {
        // 如果行数不同，放弃同步
        if (left_list.customListData.length !== right_list.customListData.length) {
            return;
        }

        right_list.colWidths = left_list.colWidths.slice(0, rightHeader.length);
        // 同步每一行高度
        const leftRows = left_list.list.querySelectorAll('tbody tr');
        const rightRows = right_list.list.querySelectorAll('tbody tr');
        for (let i = 0; i < leftRows.length && i < rightRows.length; i++) {
            const leftHeight = leftRows[i].getBoundingClientRect().height;
            const rightHeight = rightRows[i].getBoundingClientRect().height;
            const maxHeight = Math.max(leftHeight, rightHeight);
            leftRows[i].style.height = rightRows[i].style.height = maxHeight + 'px';
        }
        // 同步表头高度
        const leftHead = left_list.list.querySelector('thead tr');
        const rightHead = right_list.list.querySelector('thead tr');
        if (leftHead && rightHead) {
            const leftHeadHeight = leftHead.getBoundingClientRect().height;
            const rightHeadHeight = rightHead.getBoundingClientRect().height;
            const maxHeadHeight = Math.max(leftHeadHeight, rightHeadHeight);
            leftHead.style.height = rightHead.style.height = maxHeadHeight + 'px';
        }
    }
    // 管理元件弹窗逻辑
    {
        const manageBtn = document.getElementById('manage-component');
        if (manageBtn && window.electronAPI && typeof window.electronAPI.invoke === 'function') {
            manageBtn.addEventListener('click', () => {
                // 通过主进程创建新窗口，保证preload生效
                window.electronAPI.invoke('open-manage-window');
            });
        }
    }

    const left_list = createList();
    const custom_list_container = this.document.getElementById("custom-list-container");
    left_list.createList(custom_list_container);
    const colCount = 4;
    const header = Array.from({ length: colCount }, (_, i) => `列${i + 1}`);
    const row = Array(colCount).fill('');
    left_list.customListData = [header, row];
    left_list.updateList(left_list.customListData);

    // 右侧列表也使用createList
    const right_list = createList();
    const right_list_container = document.querySelector('.component-list');
    right_list.createList(right_list_container);
    // 初始化右侧表头
    const rightHeader = ['名称', '封装', '类别', '备注', '标识符', '操作'];
    // 保证右侧表头宽度与左侧一致
    right_list.colWidths = left_list.colWidths.slice(0, rightHeader.length);
    right_list.customListData = [rightHeader];
    // 行数与左侧同步
    for (let i = 1; i < left_list.customListData.length; i++) {
        right_list.customListData.push(Array(rightHeader.length).fill(''));
    }
    right_list.updateList(right_list.customListData);

    // 监听左侧表格更新时自动同步右侧
    const origUpdateList = left_list.updateList.bind(left_list);
    left_list.updateList = function (newData) {
        origUpdateList(newData);
        syncTable(left_list, right_list);
    };

    // 操作按钮事件绑定
    const markBtn = document.getElementById('mark-row');
    const addRowBtn = document.getElementById('add-row');
    const delRowBtn = document.getElementById('del-row');
    const addColBtn = document.getElementById('add-col');
    const delColBtn = document.getElementById('del-col');
    const uploadBtn = document.getElementById('upload-csv-btn');
    const uploadInput = document.getElementById('upload-csv');
    if (addRowBtn) addRowBtn.onclick = function () {
        left_list.addRow();
        // 同步右侧表格行数
        const rightColCount = right_list.customListData[0].length;
        // 新增一行，内容为空
        right_list.customListData.push(Array(rightColCount).fill(''));
        right_list.updateList(right_list.customListData);
        syncTable(left_list, right_list);
    };
    if (delRowBtn) delRowBtn.onclick = function () {
        // 先删除左侧选中行
        const leftSelected = left_list.selectedRows.slice();
        left_list.delRow();
        // 删除右侧对应行（行号一致，排除表头）
        if (leftSelected.length > 0 && right_list.customListData.length > 2) {
            leftSelected.sort((a, b) => b - a).forEach(rowIdx => {
                if (rowIdx > 0 && right_list.customListData.length > 2) {
                    right_list.customListData.splice(rowIdx, 1);
                }
            });
            right_list.updateList(right_list.customListData);
            syncTable(left_list, right_list);
        }
    };
    if (addColBtn) addColBtn.onclick = left_list.addCol.bind(left_list)
    if (delColBtn) delColBtn.onclick = left_list.delCol.bind(left_list);
    if (uploadBtn && uploadInput) {
        uploadBtn.onclick = function () { uploadInput.click(); };
        uploadInput.addEventListener('change', function (e) {
            // 先上传左侧
            left_list.uploadCSV.call(left_list, e,
                function () {
                    // 同步右侧行数
                    const leftRowCount = left_list.customListData.length;
                    const rightColCount = right_list.customListData[0].length;
                    // 保留右侧表头
                    right_list.customListData = [right_list.customListData[0].slice()];
                    for (let i = 1; i < leftRowCount; i++) {
                        right_list.customListData.push(Array(rightColCount).fill(''));
                    }
                    right_list.updateList(right_list.customListData);
                    syncTable(left_list, right_list);
                }
            );
        });
    }
    if (markBtn) {
        markBtn.onclick = left_list.markFunction.bind(left_list);
    }
    // 自动匹配功能
    const autoMatchBtn = document.getElementById('auto-match');
    if (autoMatchBtn) {
        autoMatchBtn.addEventListener('click', async function () {
            // 查找customListData中内容为C\d+的列（排除表头和全空列）
            if (!Array.isArray(left_list.customListData) || left_list.customListData.length < 2) return;
            const colCount = left_list.customListData[0].length;
            let matchCol = -1;
            for (let j = 0; j < colCount; j++) {
                let hasValue = false;
                let allMatch = true;
                for (let i = 1; i < left_list.customListData.length; i++) {
                    const val = left_list.customListData[i][j];
                    if (val && val.trim() !== '') hasValue = true;
                    if (val && !/^C\d+$/.test(val.trim())) {
                        allMatch = false;
                        break;
                    }
                }
                if (hasValue && allMatch) {
                    matchCol = j;
                    break;
                }
            }
            if (matchCol === -1) return;
            // 依次查找数据库
            for (let i = 1; i < left_list.customListData.length && i < right_list.customListData.length; i++) {
                const identifier = left_list.customListData[i][matchCol] || '';
                let info = ['-', '-', '-', '-', identifier];
                let isError = false;
                if (identifier) {
                    try {
                        // 查询数据库（主进程）
                        const result = await window.electronAPI.invoke('db-query-components', { identifier });
                        if (Array.isArray(result) && result.length === 1) {
                            const comp = result[0];
                            info = [comp.name || '-', comp.footprint || '-', comp.category || '-', comp.description || '-', comp.identifier || identifier];
                        }
                    } catch (e) {
                    }
                }
                // 填入右侧表格
                for (let k = 0; k < 5; k++) {
                    right_list.customListData[i][k] = info[k];
                }
                // 操作列添加“更换”按钮
                right_list.customListData[i][5] = {
                    'type': 'html',
                    'html': '<button type="button" class="btn btn-sm btn-warning change-btn">更换</button>'
                };
            }
            right_list.updateList(right_list.customListData);
            syncTable(left_list, right_list);
            // 绑定“更换”按钮事件

            (function addClick() {
                setTimeout(() => {
                    const btns = right_list.list.querySelectorAll('.change-btn');
                    btns.forEach((btn, idx) => {
                        btn.onclick = function (e) {
                            // 创建弹窗div
                            let modalDiv = document.createElement('div');
                            modalDiv.innerHTML = `<div class='modal fade' id='select-component-modal' tabindex='-1'><div class='modal-dialog modal-lg'><div class='modal-content'><div class='modal-header'><h5 class='modal-title'>选择元件</h5><button type='button' class='btn-close' data-bs-dismiss='modal'></button></div><div class='modal-body'><div id='component-search-include'></div></div><div class='modal-footer'><button type='button' class='btn btn-secondary' data-bs-dismiss='modal'>取消</button><button type='button' class='btn btn-success' id='select-component-confirm'>确定</button></div></div></div></div>`;
                            document.body.appendChild(modalDiv);
                            // 加载component-search.html内容
                            fetch('./component-search.html').then(r => r.text()).then(html => {
                                modalDiv.querySelector('#component-search-include').innerHTML = html;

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
                            });
                            let modalEl = modalDiv.querySelector('.modal');
                            let bsModal = window.bootstrap ? window.bootstrap.Modal.getOrCreateInstance(modalEl) : null;
                            if (bsModal) bsModal.show();
                            // 确认选择
                            modalDiv.querySelector('#select-component-confirm').onclick = function () {
                                // 获取选中的元件行
                                const selected = modalDiv.querySelector('.component-search-list tr.selected');
                                if (!selected) {
                                    alert('请先选中一个元件');
                                    return;
                                }
                                // 读取元件信息
                                const tds = selected.querySelectorAll('td');
                                // 名称、封装、类别、备注、标识符
                                const info = [tds[0]?.textContent || '', tds[1]?.textContent || '', tds[2]?.textContent || '', tds[4]?.textContent || '', tds[5]?.textContent || ''];
                                // 填入右侧表格
                                for (let k = 0; k < 5; k++) {
                                    right_list.customListData[idx + 1][k] = info[k];
                                }
                                // 操作列保留更换按钮
                                right_list.customListData[idx + 1][5] = { type: 'html', html: '<button type="button" class="btn btn-sm btn-warning change-btn">更换</button>' };
                                right_list.updateList(right_list.customListData);
                                addClick(); // 重新绑定更换按钮事件
                                syncTable(left_list, right_list);
                                bsModal.hide();
                                setTimeout(() => modalDiv.remove(), 500);
                            };
                            modalEl.addEventListener('hidden.bs.modal', () => setTimeout(() => modalDiv.remove(), 500));
                        };
                    });
                }, 0);
            })()
        });
    }

    // 监听左侧滚动，右侧跟随
    const leftPane = document.querySelector('.custom-list-container');
    const rightPane = document.querySelector('.component-list');
    if (leftPane && rightPane) {
        leftPane.addEventListener('scroll', function () {
            rightPane.scrollTop = leftPane.scrollTop;
        });
        rightPane.addEventListener('scroll', function () {
            leftPane.scrollTop = rightPane.scrollTop;
        });
    } else {
        console.warn('左侧或右侧面板未找到');
    }

    // 分割线拖拽调整左右宽度（抽象为独立函数，参数化调用）
    if (typeof setupResizer === 'function') {
        setupResizer({
            resizer: 'resizer',
            leftPane: 'left-pane',
            rightPane: 'right-pane',
            container: 'split-container',
            minLeft: 320,
            minRight: 320
        });
    }
});
