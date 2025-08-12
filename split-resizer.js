// 分割线拖拽调整左右宽度，适用于index.html/manage.html
/**
 * 分割线拖拽调整左右宽度，适用于index.html/manage.html
 * @param {Object} opts
 * @param {string|HTMLElement} opts.resizer 分割线元素或ID
 * @param {string|HTMLElement} opts.leftPane 左侧元素或ID
 * @param {string|HTMLElement} opts.rightPane 右侧元素或ID
 * @param {string|HTMLElement} opts.container 容器元素或ID
 * @param {number} opts.minLeft 左侧最小宽度(px)
 * @param {number} opts.minRight 右侧最小宽度(px)
 */
function setupResizer(opts) {
    opts = opts || {};
    var resizer = typeof opts.resizer === 'string' ? document.getElementById(opts.resizer) : opts.resizer;
    var leftPane = typeof opts.leftPane === 'string' ? document.getElementById(opts.leftPane) : opts.leftPane;
    var rightPane = typeof opts.rightPane === 'string' ? document.getElementById(opts.rightPane) : opts.rightPane;
    var container = typeof opts.container === 'string' ? document.getElementById(opts.container) : opts.container;
    var minLeft = typeof opts.minLeft === 'number' ? opts.minLeft : 320;
    var minRight = typeof opts.minRight === 'number' ? opts.minRight : 320;
    if (resizer && leftPane && rightPane && container) {
        let isDragging = false;
        resizer.addEventListener('mousedown', function (e) {
            isDragging = true;
            document.body.style.cursor = 'col-resize';
        });
        document.addEventListener('mousemove', function (e) {
            if (!isDragging) return;
            const containerRect = container.getBoundingClientRect();
            let newLeftWidth = e.clientX - containerRect.left;
            const totalWidth = container.getBoundingClientRect().width;
            if (newLeftWidth < minLeft) newLeftWidth = minLeft;
            if (totalWidth - newLeftWidth < minRight) newLeftWidth = totalWidth - minRight;
            leftPane.style.flex = newLeftWidth / totalWidth * 100 + '%';
            rightPane.style.flex = (totalWidth - newLeftWidth) / totalWidth * 100 + '%';
        });
        document.addEventListener('mouseup', function () {
            isDragging = false;
            document.body.style.cursor = '';
        });
    }
}
