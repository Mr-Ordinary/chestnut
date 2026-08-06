const { BrowserWindow, screen } = require('electron');
const path = require('path');

class WindowManager {
  constructor() {
    this.win = null;
  }

  create() {
    const primary = screen.getPrimaryDisplay();
    this._setDisplay(primary);
    return this.win;
  }

  /** 切换到指定显示器 */
  _setDisplay(display) {
    const { x, y, width, height } = display.workArea;
    if (this.win && !this.win.isDestroyed()) {
      this.win.setBounds({ x, y, width, height });
    } else {
      this.win = new BrowserWindow({
        x, y, width, height,
        transparent: true,
        frame: false,
        alwaysOnTop: true,
        resizable: false,
        skipTaskbar: true,
        hasShadow: false,
        webPreferences: {
          preload: path.join(__dirname, '..', 'preload', 'preload.js'),
          contextIsolation: false,
          nodeIntegration: true,
          sandbox: false,
        },
      });
      this.win.setAlwaysOnTop(true, 'screen-saver');
      this.win.setIgnoreMouseEvents(true, { forward: true });
      this.win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
      this.win.on('close', (e) => { e.preventDefault(); this.win.hide(); });
    }
    this._currentDisplay = display;
  }

  /** 切换到指定ID的显示器 */
  switchToDisplay(displayId) {
    const displays = screen.getAllDisplays();
    const d = displays.find(dd => dd.id === displayId);
    if (d) this._setDisplay(d);
  }

  /** 获取所有显示器列表 */
  getDisplayList() {
    return screen.getAllDisplays().map((d, i) => ({
      id: d.id,
      label: `显示器 ${i + 1} (${d.size.width}×${d.size.height})`,
      bounds: d.workArea,
    }));
  }

  setIgnoreMouseEvents(ignore, opts) {
    try {
      if (this.win && !this.win.isDestroyed()) {
        this.win.setIgnoreMouseEvents(ignore, opts);
      }
    } catch (e) { /* window closing */ }
  }

  getBounds() {
    return this._currentDisplay?.workArea || screen.getPrimaryDisplay().workArea;
  }

  destroy() {
    if (this.win) { this.win.destroy(); this.win = null; }
  }
}

module.exports = WindowManager;
