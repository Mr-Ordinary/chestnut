const { Tray, Menu, nativeImage, app } = require('electron');
const path = require('path');

class TrayManager {
  constructor(windowManager) {
    this.windowManager = windowManager;
    this.tray = null;
  }

  create() {
    const icon = this._createTrayIcon();
    this.tray = new Tray(icon);
    this._petName = '栗子';
    this._updateTooltip();
    this._updateMenu();
    this.tray.on('double-click', () => this._toggleVisibility());
  }

  _updateMenu() {
    const displays = this.windowManager.getDisplayList();
    const displayMenu = displays.map((d) => ({
      label: d.label,
      type: 'radio',
      checked: d.id === this.windowManager._currentDisplay?.id,
      click: () => {
        this.windowManager.switchToDisplay(d.id);
        this._updateMenu(); // 刷新选中状态
      },
    }));

    const contextMenu = Menu.buildFromTemplate([
      {
        label: '打开主界面',
        click: () => this._openSettings(),
      },
      { type: 'separator' },
      {
        label: '显示 / 隐藏',
        click: () => this._toggleVisibility(),
      },
      {
        label: '选择显示器',
        submenu: displayMenu,
      },
      { type: 'separator' },
      {
        label: '退出' + this._petName,
        click: () => { app.exit(0); },
      },
    ]);

    this.tray.setContextMenu(contextMenu);
    this._lastMenu = contextMenu;  // 保存引用供右键弹出
  }

  setPetName(name) {
    this._petName = name;
    this._updateTooltip();
    this._updateMenu();
  }

  _updateTooltip() {
    if (this.tray) this.tray.setToolTip(this._petName + ' · 桌面宠物');
  }

  _toggleVisibility() {
    const win = this.windowManager.win;
    if (!win) return;
    win.isVisible() ? win.hide() : win.show();
  }

  _openSettings() {
    // 打开主窗口（如果存在），否则用 pet 窗口打开设置
    if (global._mainWindow && global._mainWindow.win) {
      global._mainWindow.show();
    } else {
      const win = this.windowManager.win;
      if (win) win.webContents.send('tray:action', 'open-settings');
    }
  }

  _newSession() {
    if (global._mainWindow && global._mainWindow.win) {
      global._mainWindow.show();
    }
    const win = this.windowManager.win;
    if (win) win.webContents.send('tray:action', 'new-session');
  }

  _createTrayIcon() {
    const size = 16;
    const canvas = Buffer.alloc(size * size * 4, 0);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        if (x >= 2 && x < 14 && y >= 1 && y < 15) {
          canvas[idx] = 104; canvas[idx+1] = 181; canvas[idx+2] = 173; canvas[idx+3] = 255;
        }
        if (y === 5 && ((x >= 4 && x <= 5) || (x >= 10 && x <= 11))) {
          canvas[idx] = 46; canvas[idx+1] = 204; canvas[idx+2] = 113; canvas[idx+3] = 255;
        }
        if (y === 0 && x === 7) {
          canvas[idx] = 231; canvas[idx+1] = 76; canvas[idx+2] = 60; canvas[idx+3] = 255;
        }
      }
    }
    return nativeImage.createFromBuffer(canvas, { width: size, height: size });
  }

  destroy() {
    if (this.tray) { this.tray.destroy(); this.tray = null; }
  }
}

module.exports = TrayManager;
