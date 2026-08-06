/**
 * 定时提醒引擎 — 支持循环提醒和一次性定时提醒
 */
const { BrowserWindow } = require('electron');
const config = require('./config-store');

class Reminder {
  constructor() {
    this._timer = null;
  }

  start() {
    this._timer = setInterval(() => this._check(), 30000);
    console.log('[Reminder] Started');
  }

  _check() {
    const list = config.get('reminders') || [];
    const now = Date.now();
    let changed = false;

    list.forEach(r => {
      if (!r.enabled) return;

      if (r.type === 'once') {
        // 一次性定时提醒
        if (!r.triggered && now >= r.triggerAt) {
          r.triggered = true;
          r.enabled = false;
          changed = true;
          this._trigger(r);
        }
      } else {
        // 循环提醒
        const last = r.lastTrigger || 0;
        if (now - last >= r.interval * 60000) {
          r.lastTrigger = now;
          changed = true;
          this._trigger(r);
        }
      }
    });

    if (changed) config.set('reminders', list);
  }

  _trigger(r) {
    BrowserWindow.getAllWindows().forEach(w => {
      if (!w.isDestroyed()) {
        w.webContents.send('reminder:trigger', r.msg);
      }
    });
  }

  getList() { return config.get('reminders') || []; }
  saveList(list) { config.set('reminders', list); }

  stop() {
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
  }
}

module.exports = Reminder;
