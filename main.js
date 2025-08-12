const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const Database = require('better-sqlite3');
const fs = require('fs');
let db;

// 初始化数据库
function initDatabase() {
    const userDataPath = app.getPath('userData');
    const dbPath = path.join(userDataPath, 'database.db');
    db = new Database(dbPath);

    // 元件表
    db.prepare(`CREATE TABLE IF NOT EXISTS components (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        category TEXT,
        footprint TEXT,
        number INTEGER,
        description TEXT
    )`).run();
    // 类别表
    db.prepare(`CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL
    )`).run();

    // 检查并迁移components表结构，添加identifier字段
    const pragma = db.prepare("PRAGMA table_info(components)").all();
    const hasIdentifier = pragma.some(col => col.name === 'identifier');
    if (!hasIdentifier) {
        db.prepare('ALTER TABLE components ADD COLUMN identifier TEXT').run();
        // 新字段默认值为NULL，无需额外设置
    }

    // 新增类别
    ipcMain.handle('db-insert-category', (event, name) => {
        if (!name || typeof name !== 'string' || !name.trim()) return false;
        try {
            const stmt = db.prepare('INSERT OR IGNORE INTO categories (name) VALUES (?)');
            const info = stmt.run(name.trim());
            return info.changes > 0;
        } catch (e) {
            return false;
        }
    });
}

const createWindow = () => {
    const win = new BrowserWindow({
        width: 800,
        height: 600,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        },
    });
    // win.setMenu(null); // 隐藏菜单栏

    win.loadFile(path.join(__dirname, 'index.html'))
}

app.whenReady().then(() => {
    initDatabase();
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});


app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit()
    }
})

// 插入元件
ipcMain.handle('db-insert-component', (event, { name, category, footprint, number, description, identifier }) => {
    const stmt = db.prepare('INSERT INTO components (name, category, footprint, number, description, identifier) VALUES (?, ?, ?, ?, ?, ?)');
    const info = stmt.run(name, category, footprint, number, description, identifier);
    return info.lastInsertRowid;
});

// 删除元件（按id）
ipcMain.handle('db-delete-component', (event, id) => {
    const stmt = db.prepare('DELETE FROM components WHERE id = ?');
    const info = stmt.run(id);
    return info.changes > 0;
});

// 查询元件，类别只支持精确，footprint/description/identifier支持精确或模糊查询
// query: { category, footprint, footprintFuzzy, description, descriptionFuzzy, identifier, identifierFuzzy, name, nameFuzzy }
ipcMain.handle('db-query-components', (event, query) => {
    let sql = 'SELECT * FROM components WHERE 1=1';
    const params = [];
    if (query.category) {
        sql += ' AND category = ?';
        params.push(query.category);
    }
    if (query.footprint) {
        if (query.footprintFuzzy) {
            sql += ' AND footprint LIKE ?';
            params.push(`%${query.footprint}%`);
        } else {
            sql += ' AND footprint = ?';
            params.push(query.footprint);
        }
    }
    if (query.name) {
        if (query.nameFuzzy) {
            sql += ' AND name LIKE ?';
            params.push(`%${query.name}%`);
        } else {
            sql += ' AND name = ?';
            params.push(query.name);
        }
    }
    if (query.description) {
        if (query.descriptionFuzzy) {
            sql += ' AND description LIKE ?';
            params.push(`%${query.description}%`);
        } else {
            sql += ' AND description = ?';
            params.push(query.description);
        }
    }
    if (query.identifier) {
        if (query.identifierFuzzy) {
            sql += ' AND identifier LIKE ?';
            params.push(`%${query.identifier}%`);
        } else {
            sql += ' AND identifier = ?';
            params.push(query.identifier);
        }
    }
    return db.prepare(sql).all(...params);
});

// 获取全部类别（从categories表）
ipcMain.handle('db-get-categories', () => {
    const rows = db.prepare("SELECT name FROM categories ORDER BY id ASC").all();
    return rows.map(r => r.name);
});

// 打开管理元件窗口（带preload）
ipcMain.handle('open-manage-window', () => {
    const win = new BrowserWindow({
        width: 600,
        height: 500,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });
    // win.setMenu(null); // 隐藏菜单栏

    win.loadFile('manage.html');
});

// 删除类别
ipcMain.handle('db-delete-category', (event, name) => {
    if (!name || typeof name !== 'string' || !name.trim()) return false;
    try {
        // 删除类别表中的类别
        const stmt = db.prepare('DELETE FROM categories WHERE name = ?');
        const info = stmt.run(name.trim());
        return info.changes > 0;
    } catch (e) {
        return false;
    }
});
// 批量删除元件
ipcMain.handle('db-delete-components', async (event, ids) => {
    if (!Array.isArray(ids) || ids.length === 0) return false;
    const stmt = db.prepare('DELETE FROM components WHERE id IN (' + ids.map(() => '?').join(',') + ')');
    const info = stmt.run(...ids);
    return info.changes > 0;
});

// 获取元件详情（根据id返回一条记录）
ipcMain.handle('db-get-component', (event, id) => {
    if (!id) return null;
    const stmt = db.prepare('SELECT * FROM components WHERE id = ?');
    return stmt.get(id);
});

// 更新元件（根据id更新所有字段）
ipcMain.handle('db-update-component', (event, data) => {
    if (!data || !data.id) return false;
    // 新增 identifier 字段
    const stmt = db.prepare('UPDATE components SET name = ?, category = ?, footprint = ?, number = ?, description = ?, identifier = ? WHERE id = ?');
    const info = stmt.run(data.name, data.category, data.footprint, data.number, data.description, data.identifier, data.id);
    return info.changes > 0;
});
ipcMain.handle('update-database', (event, filename) => {
    db.close();

    const userDataPath = app.getPath('userData');
    const dbPath = path.join(userDataPath, 'database.db');

    fs.copyFileSync(filename, dbPath);

    db = new Database(dbPath);
})
ipcMain.handle('export-database', (event, filename) => {
    db.close();

    const userDataPath = app.getPath('userData');
    const dbPath = path.join(userDataPath, 'database.db');

    fs.copyFileSync(dbPath, filename);

    db = new Database(dbPath);
})
ipcMain.handle('show-save', async event => {
    const res = await dialog.showSaveDialog(
        {
            title: '保存数据库',
            defaultPath: 'database.db',
            filters: [{ name: '数据库文件', extensions: ['db'] }]
        }
    );
    return res.filePath || null;
})
ipcMain.handle('show-open', async event => {
    const res = await dialog.showOpenDialog(
        {
            title: '加载数据库',
            filters: [{ name: '数据库文件', extensions: ['db'] }]
        }
    );
    if (res.canceled) return null;
    return res.filePaths[0];
})