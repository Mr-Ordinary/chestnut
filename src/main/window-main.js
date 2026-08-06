/**
 * 主控制窗口
 */
const { BrowserWindow, screen } = require('electron');
const path = require('path');

class MainWindow {
  constructor() {
    this.win = null;
  }

  create() {
    const primary = screen.getPrimaryDisplay();
    const { width, height } = primary.workArea;

    this.win = new BrowserWindow({
      width: 820,
      height: 600,
      minWidth: 640,
      minHeight: 480,
      x: Math.round((width - 820) / 2),
      y: Math.round((height - 600) / 2),
      title: '栗子桌面宠物',
      show: false,
      webPreferences: {
        preload: path.join(__dirname, '..', 'preload', 'preload.js'),
        contextIsolation: false,
        nodeIntegration: true,
        sandbox: false,
      },
    });

    this.win.setMenuBarVisibility(false);
    this.win.setAlwaysOnTop(true, 'screen-saver');
    this.win.loadFile(path.join(__dirname, '..', 'renderer-main', 'index.html'));

    this.win.once('ready-to-show', () => {
      this.win.show();
    });

    this.win.on('blur', () => {
      this.win.setAlwaysOnTop(false);
    });
    this.win.on('focus', () => {
      this.win.setAlwaysOnTop(true, 'screen-saver');
    });
    this.win.on('close', (e) => {
      e.preventDefault();
      this.win.hide();
      this.win.setAlwaysOnTop(false);
    });

    return this.win;
  }

  show() {
    if (this.win) { this.win.show(); this.win.focus(); }
  }

  toggle() {
    if (!this.win) return;
    this.win.isVisible() ? this.win.hide() : this.show();
  }
}

module.exports = MainWindow;
