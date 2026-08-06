/**
 * Preload - With contextIsolation: false, we can directly set window properties.
 * All IPC communication is handled here.
 */
const { ipcRenderer } = require('electron');

window.codexAPI = {
  // ── Window controls ──
  setIgnoreMouseEvents: (ignore, opts) =>
    ipcRenderer.invoke('window:set-ignore-mouse-events', ignore, opts),
  getScreenBounds: () =>
    ipcRenderer.invoke('window:get-screen-bounds'),
  notifyPetMoved: (x, y) =>
    ipcRenderer.send('window:pet-moved', x, y),

  // ── Chat ──
  sendMessage: (text) =>
    ipcRenderer.invoke('chat:send', text),
  onStreamChunk: (callback) => {
    const listener = (_, chunk) => callback(chunk);
    ipcRenderer.on('chat:stream-chunk', listener);
    return () => ipcRenderer.removeListener('chat:stream-chunk', listener);
  },
  onStreamDone: (callback) => {
    const listener = () => callback();
    ipcRenderer.on('chat:stream-done', listener);
    return () => ipcRenderer.removeListener('chat:stream-done', listener);
  },
  onStreamError: (callback) => {
    const listener = (_, err) => callback(err);
    ipcRenderer.on('chat:stream-error', listener);
    return () => ipcRenderer.removeListener('chat:stream-error', listener);
  },
  cancelChat: () =>
    ipcRenderer.send('chat:cancel'),
  newSession: () =>
    ipcRenderer.invoke('chat:new-session'),
  getChatHistory: () =>
    ipcRenderer.invoke('chat:load'),

  // ── API Key ──
  hasApiKey: () =>
    ipcRenderer.invoke('api-key:has'),
  setApiKey: (key) =>
    ipcRenderer.invoke('api-key:set', key),
  clearApiKey: () =>
    ipcRenderer.invoke('api-key:clear'),

  // ── Config ──
  getConfig: (key) =>
    ipcRenderer.invoke('config:get', key),
  setConfig: (key, value) =>
    ipcRenderer.invoke('config:set', key, value),
  updateSystemPrompt: (prompt) =>
    ipcRenderer.invoke('config:update-system-prompt', prompt),
  pickDirectory: () =>
    ipcRenderer.invoke('dialog:pick-dir'),
  convertSprite: (petDir) =>
    ipcRenderer.invoke('convert:run', petDir || ''),
  installPetdex: (url) =>
    ipcRenderer.invoke('petdex:install', url),
  setPetName: (name) =>
    ipcRenderer.send('app:set-pet-name', name),
  getUserDataPath: () =>
    ipcRenderer.invoke('app:get-user-data-path'),
  showContextMenuAt: (x, y) =>
    ipcRenderer.send('app:show-context-menu', x, y),
  hideMainWindow: () =>
    ipcRenderer.send('app:hide-main-window'),
  togglePet: () =>
    ipcRenderer.send('app:toggle-pet'),
  showMainWindow: () =>
    ipcRenderer.send('app:show-main-window'),
  // 提醒
  getReminders: () => ipcRenderer.invoke('reminder:list'),
  saveReminders: (list) => ipcRenderer.invoke('reminder:save', list),
  onReminderTrigger: (cb) => {
    const l = (_, msg) => cb(msg);
    ipcRenderer.on('reminder:trigger', l);
    return () => ipcRenderer.removeListener('reminder:trigger', l);
  },

  // ── Tray events ──
  onTrayAction: (callback) => {
    const listener = (_, action) => callback(action);
    ipcRenderer.on('tray:action', listener);
    return () => ipcRenderer.removeListener('tray:action', listener);
  },
  onWindowOffset: (callback) => {
    const listener = (_, dx, dy) => callback(dx, dy);
    ipcRenderer.on('window:offset-changed', listener);
    return () => ipcRenderer.removeListener('window:offset-changed', listener);
  },
};
