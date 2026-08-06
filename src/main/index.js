const { app } = require('electron');
const path = require('path');

// ── 开发模式用本地目录，打包后用系统 AppData ──
const isDev = !app.isPackaged;
if (isDev) {
  const projectRoot = path.join(__dirname, '..', '..');
  const userDataPath = path.join(projectRoot, 'userdata');
  app.setPath('userData', userDataPath);
  app.setPath('cache', path.join(userDataPath, 'Cache'));
  app.commandLine.appendSwitch('disk-cache-dir', path.join(userDataPath, 'Cache'));
  app.commandLine.appendSwitch('disk-cache-size', '10485760');
}

// ── Disable sandbox for Windows compatibility ──
app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-gpu-sandbox');

// ── Proxy — 环境变量 > 用户设置 > 系统默认 ──
function setupProxy() {
  const config = require('./config-store');
  let rawProxy = process.env.HTTPS_PROXY || process.env.HTTP_PROXY || '';
  if (!rawProxy) rawProxy = config.get('proxyUrl') || '';
  if (rawProxy) {
    try {
      const url = new URL(rawProxy);
      const hostOnly = `${url.protocol}//${url.host}`;
      app.commandLine.appendSwitch('proxy-server', hostOnly);
      console.log('[Main] Proxy:', url.host);
    } catch (e) {
      console.log('[Main] Proxy parse error:', e.message);
    }
  }
}
setupProxy();

const WindowManager = require('./window-manager');
const MainWindow = require('./window-main');
const IPCRegistry = require('./ipc-registry');
const AIService = require('./ai-service');
const TrayManager = require('./tray-manager');
const Reminder = require('./reminder');
const keychain = require('./keychain');

let windowManager;
let mainWindow;
let ipcRegistry;
let aiService;
let trayManager;
let reminder;

function bootstrap() {
  // Initialize AI service with stored key + conversation
  aiService = new AIService();
  const existingKey = keychain.getApiKey();
  if (existingKey) {
    aiService.init(existingKey);
  }
  // 加载保存的聊天记录
  const config = require('./config-store');
  const savedConv = config.get('conversation');
  if (savedConv && Array.isArray(savedConv)) {
    aiService.setConversation(savedConv);
    console.log('[Main] Loaded', savedConv.length, 'chat messages');
  }
  // 加载自定义 System Prompt
  const savedPrompt = config.get('systemPrompt');
  if (savedPrompt) {
    aiService.setSystemPrompt(savedPrompt);
    console.log('[Main] Loaded custom system prompt');
  }

  // Create transparent desktop window
  windowManager = new WindowManager();
  windowManager.create();

  // Create main control window
  mainWindow = new MainWindow();
  global._mainWindow = mainWindow;
  mainWindow.create();

  // Register IPC handlers
  ipcRegistry = new IPCRegistry(windowManager, aiService);
  ipcRegistry.register();

  // Create system tray
  trayManager = new TrayManager(windowManager);
  global._trayManager = trayManager;
  trayManager.create();

  // 启动定时提醒
  reminder = new Reminder();
  global._reminder = reminder;
  reminder.start();
}

// ── 防止多开 ──
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    // 第二次启动时，激活已有窗口
    if (windowManager && windowManager.win) {
      if (windowManager.win.isMinimized()) windowManager.win.restore();
      windowManager.win.show();
      windowManager.win.focus();
    }
  });

  app.whenReady().then(bootstrap);
}

app.on('window-all-closed', () => {
  // Don't quit; pet keeps running in tray
});

app.on('activate', () => {
  if (windowManager && windowManager.win) {
    windowManager.win.show();
  } else {
    bootstrap();
  }
});

app.on('before-quit', () => {
  if (trayManager) trayManager.destroy();
  if (windowManager) windowManager.destroy();
});
