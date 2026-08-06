const { ipcMain } = require('electron');
const path = require('path');
const keychain = require('./keychain');

class IPCRegistry {
  constructor(windowManager, aiService) {
    this.windowManager = windowManager;
    this.aiService = aiService;
    this._registered = false;
  }

  register() {
    if (this._registered) return;
    this._registered = true;

    // ── Window ──
    ipcMain.handle('window:set-ignore-mouse-events', (_, ignore, opts) => {
      this.windowManager.setIgnoreMouseEvents(ignore, opts);
    });

    ipcMain.handle('app:get-user-data-path', () => {
      const { app } = require('electron');
      return app.getPath('userData');
    });

    ipcMain.handle('window:get-screen-bounds', () => {
      return this.windowManager.getBounds();
    });

    ipcMain.on('window:pet-moved', (_, x, y) => {
      this.windowManager.moveWindow(x, y);
    });

    ipcMain.on('app:set-pet-name', (_, name) => {
      if (global._trayManager) global._trayManager.setPetName(name);
    });

    const { BrowserWindow } = require('electron');

    ipcMain.on('app:hide-main-window', (event) => {
      const win = BrowserWindow.fromWebContents(event.sender);
      if (win) win.hide();
    });

    ipcMain.on('app:show-main-window', () => {
      if (global._mainWindow) global._mainWindow.show();
    });

    ipcMain.on('app:toggle-pet', () => {
      const petWin = this.windowManager.win;
      if (!petWin) return;
      petWin.isVisible() ? petWin.hide() : petWin.show();
    });

    // ── 提醒 ──
    ipcMain.handle('reminder:list', () => {
      return global._reminder ? global._reminder.getList() : [];
    });
    ipcMain.handle('reminder:save', (_, list) => {
      if (global._reminder) global._reminder.saveList(list);
    });

    ipcMain.on('app:show-context-menu', (event, x, y) => {
      if (global._trayManager) {
        global._trayManager._updateMenu();
        if (global._trayManager._lastMenu) {
          const { BrowserWindow } = require('electron');
          const win = BrowserWindow.fromWebContents(event.sender);
          global._trayManager._lastMenu.popup({ window: win, x: Math.round(x), y: Math.round(y) });
        }
      }
    });

    // ── Chat ──
    const config = require('./config-store');

    ipcMain.handle('chat:send', async (event, userMessage) => {
      const win = this.windowManager.win;
      if (!win) return;
      try {
        for await (const chunk of this.aiService.streamChat(userMessage)) {
          if (chunk.type === 'chunk') {
            // 广播到所有窗口
            const { BrowserWindow } = require('electron');
            BrowserWindow.getAllWindows().forEach(w => {
              if (!w.isDestroyed()) w.webContents.send('chat:stream-chunk', chunk.text);
            });
          } else if (chunk.type === 'done') {
            const { BrowserWindow } = require('electron');
            BrowserWindow.getAllWindows().forEach(w => {
              if (!w.isDestroyed()) w.webContents.send('chat:stream-done');
            });
            // 自动保存会话
            config.set('conversation', this.aiService.getConversation());
          } else if (chunk.type === 'error') {
            const { BrowserWindow } = require('electron');
            BrowserWindow.getAllWindows().forEach(w => {
              if (!w.isDestroyed()) w.webContents.send('chat:stream-error', chunk.message);
            });
          }
        }
      } catch (err) {
        win.webContents.send('chat:stream-error', err.message);
      }
    });

    ipcMain.on('chat:cancel', () => {
      this.aiService.cancel();
    });

    // ── Conversation persistence ──
    ipcMain.handle('chat:save', () => {
      const conv = this.aiService.getConversation();
      config.set('conversation', conv);
    });

    ipcMain.handle('chat:load', () => {
      const conv = config.get('conversation');
      if (conv && Array.isArray(conv)) {
        this.aiService.setConversation(conv);
        return conv;
      }
      return [];
    });

    ipcMain.handle('chat:new-session', () => {
      this.aiService.resetConversation();
      config.set('conversation', []);
      return { success: true };
    });

    // ── API Key ──
    ipcMain.handle('api-key:has', () => {
      return keychain.hasApiKey();
    });

    ipcMain.handle('api-key:set', (_, plaintext) => {
      try {
        keychain.setApiKey(plaintext);
        this.aiService.init(plaintext);
        return { success: true };
      } catch (err) {
        return { success: false, error: err.message };
      }
    });

    ipcMain.handle('api-key:clear', () => {
      keychain.clearApiKey();
      return { success: true };
    });

    // ── Config ──
    ipcMain.handle('config:get', (_, key) => {
      return config.get(key);
    });

    ipcMain.handle('config:set', (_, key, value) => {
      config.set(key, value);
    });

    ipcMain.handle('config:update-system-prompt', (_, prompt) => {
      console.log('[IPC] update-system-prompt called, length:', prompt?.length);
      this.aiService.setSystemPrompt(prompt);
      config.set('systemPrompt', prompt);
      return true;
    });

    // ── petdex.dev 下载 ──
    ipcMain.handle('petdex:install', async (_, url) => {
      try {
        const { net } = require('electron');

        // 用 net.fetch（走 Chromium 网络栈，支持代理）
        const fetchUrl = async (u, opts = {}) => {
          return new Promise((resolve, reject) => {
            const req = net.request({ method: 'GET', url: u, headers: opts.headers || {} });
            req.on('response', (res) => {
              const chunks = [];
              res.on('data', (chunk) => chunks.push(chunk));
              res.on('end', () => resolve({ ok: res.statusCode === 200, status: res.statusCode, data: Buffer.concat(chunks) }));
            });
            req.on('error', (e) => reject(e));
            req.end();
          });
        };

        // 1. 获取 install 脚本
        const psUrl = url.replace(/\/pets\//, '/install/') + '?platform=ps1';
        const resp1 = await fetchUrl(psUrl);
        if (!resp1.ok) return { success: false, error: '无法获取安装脚本: HTTP ' + resp1.status };
        const script = resp1.data.toString();

        // 2. 解析脚本中的下载 URL（兼容 petjson.json 和 pet.json）
        let petjsonMatch = script.match(/-Uri '([^']+petjson\.json[^']*)'/);
        if (!petjsonMatch) petjsonMatch = script.match(/-Uri '([^']+pet\.json[^']*)'/);
        const spriteMatch = script.match(/-Uri '([^']+spritesheet\.webp[^']*)'/);
        if (!spriteMatch) {
          const spriteMatch2 = script.match(/-Uri '([^']+sprite\.webp[^']*)'/);
          if (spriteMatch2) {
            // sprintsheet.webp 没匹配到，用 sprite.webp
            // (赋值给同一个变量)
          }
        }
        const finalSpriteMatch = spriteMatch || script.match(/-Uri '([^']+sprite\.webp[^']*)'/);
        if (!petjsonMatch || !finalSpriteMatch) {
          return { success: false, error: '无法解析安装脚本中的下载链接' };
        }

        // 3. 下载文件到用户目录
        const fs = require('fs');
        const { app } = require('electron');
        const targetDir = path.join(app.getPath('userData'), 'imgs');
        fs.mkdirSync(targetDir, { recursive: true });

        const headers = { Referer: 'https://petdex.dev/' };
        const resp2 = await fetchUrl(petjsonMatch[1], { headers });
        const resp3 = await fetchUrl(finalSpriteMatch[1], { headers });

        if (!resp2.ok || !resp3.ok) {
          return { success: false, error: '下载文件失败' };
        }

        fs.writeFileSync(path.join(targetDir, 'pet.json'), resp2.data);
        fs.writeFileSync(path.join(targetDir, 'spritesheet.webp'), resp3.data);

        return { success: true, output: '下载成功！请点击"重新生成精灵"应用新形象' };
      } catch (e) {
        console.error('[Petdex] Error:', e.message);
        return { success: false, error: e.message };
      }
    });

    // ── 文件夹选择 ──
    const { dialog } = require('electron');
    ipcMain.handle('dialog:pick-dir', async () => {
      const win = this.windowManager.win;
      const result = await dialog.showOpenDialog(win, {
        properties: ['openDirectory'],
      });
      return result.canceled ? '' : result.filePaths[0];
    });

    // ── 重新生成精灵表（由渲染器执行转换，回传 PNG 数据） ──
    ipcMain.handle('convert:run', async (_, petDir) => {
      const win = this.windowManager.win;
      if (!win) return { success: false, error: 'Window not ready' };
      const targetDir = petDir || path.join(require('electron').app.getPath('userData'), 'imgs');

      return new Promise((resolve) => {
        // 在渲染器里执行转换（利用浏览器 Canvas API）
        win.webContents.executeJavaScript(
          `(${convertInRenderer.toString()})(${JSON.stringify(targetDir)}, ${require('./config-store').get('frameDuration') || 120})`
        ).then(result => {
          if (!result || !result.success) {
            resolve({ success: false, error: result?.error || 'Unknown error' });
            return;
          }

          try {
            const fs = require('fs');
            const { app } = require('electron');
            const outDir = path.join(app.getPath('userData'), 'sprites', 'current');
            fs.mkdirSync(outDir, { recursive: true });

            // 写入 PNG
            const pngBuf = Buffer.from(result.pngBuffer);
            fs.writeFileSync(path.join(outDir, 'sprite.png'), pngBuf);

            // 写入 config.json
            const config = {
              frameWidth: result.fw,
              frameHeight: result.fh,
              animations: result.animConfig,
              displayName: result.displayName,
            };
            fs.writeFileSync(path.join(outDir, 'config.json'), JSON.stringify(config, null, 2));

            resolve({ success: true, output: '精灵「' + (result.displayName || '') + '」生成成功！' });
          } catch (e) {
            resolve({ success: false, error: e.message });
          }
        }).catch(e => {
          resolve({ success: false, error: e.message });
        });
      });
    });

    // 渲染器内运行的转换函数（字符串形式，通过 executeJavaScript 注入）
    function convertInRenderer(petDir, animDuration) {
      const STATE_ORDER = ['idle','running-right','running-left','waving','jumping','failed','waiting',null,'review'];
      const ANIM_MAP = {
        idle:           { target:'IDLE',     loop:true },
        'running-right':{ target:'WALK_R',   loop:true },
        'running-left': { target:'WALK_L',   loop:true },
        waving:         { target:'CHAT',     loop:false },
        jumping:        { target:'HAPPY',    loop:false },
        failed:         { target:'SLEEP',    loop:true },
        waiting:        { target:'WAITING',  loop:true },
        review:         { target:'THINKING', loop:true },
      };

      return (async () => {
        try {
          const resp = await fetch('file:///' + petDir.replace(/\\/g,'/') + '/pet.json');
          if (!resp.ok) throw new Error('Cannot load pet.json');
          const petData = await resp.json();

          const img = await new Promise((resolve, reject) => {
            const i = new Image();
            i.onload = () => resolve(i);
            i.onerror = () => reject(new Error('Cannot load spritesheet'));
            i.src = 'file:///' + petDir.replace(/\\/g,'/') + '/' + (petData.spritesheetPath || 'spritesheet.webp');
          });

          const sw = img.width, sh = img.height, stateCount = 9;
          const fh = Math.round(sh / stateCount);
          let bestFw = 0, bestScore = Infinity;

          const probe = document.createElement('canvas');
          const probeCtx = probe.getContext('2d');

          for (let fw = 80; fw <= sw / 3; fw += 2) {
            if (sw % fw !== 0) continue;
            probe.width = fw; probe.height = Math.min(fh, 80);
            probeCtx.drawImage(img, 0, 0, fw, Math.min(fh, 80), 0, 0, fw, Math.min(fh, 80));
            const d = probeCtx.getImageData(0, 0, fw, Math.min(fh, 80)).data;
            let minX = fw, maxX = 0, visible = 0;
            for (let i = 3; i < d.length; i += 4) {
              if (d[i] > 20) { const x = Math.floor(i/4) % fw; if (x < minX) minX = x; if (x > maxX) maxX = x; visible++; }
            }
            if (visible === 0) continue;
            const cov = (maxX - minX + 1) / fw;
            // 偏好：覆盖率 55-78%，左右都有留白
            let score = fw * 1.5;
            if (cov > 0.82 || cov < 0.3) score += 800;
            if ((fw - maxX) < 5 || minX < 3) score += 500;
            if (minX > fw * 0.25) score += 400;
            score += Math.abs(cov - 0.65) * 200;
            // 最少 6 帧每行
            if (sw / fw < 6) score += 600;
            if (score < bestScore) { bestScore = score; bestFw = fw; }
          }

          const fw = bestFw || 192;
          const maxCols = sw / fw;

          // 探测每行实际有多少帧（非空白列数）
          const rowFrameCounts = [];
          for (let row = 0; row < stateCount; row++) {
            let frameCount = 0;
            for (let col = 0; col < maxCols; col++) {
              probe.width = fw; probe.height = Math.min(fh, 120);
              probeCtx.drawImage(img, col*fw, row*fh, fw, Math.min(fh,120), 0, 0, fw, Math.min(fh,120));
              const d = probeCtx.getImageData(0, 0, fw, Math.min(fh,120)).data;
              let visible = 0;
              for (let i = 3; i < d.length; i += 4) if (d[i] > 20) visible++;
              if (visible > 30) frameCount++; // 至少 30 个可见像素
            }
            rowFrameCounts.push(frameCount || 1);
          }

          // 用全部帧（animDuration 已从主进程传入）
          let totalFrames = 0;
          const animConfig = {};
          for (let row = 0; row < STATE_ORDER.length; row++) {
            const sk = STATE_ORDER[row];
            const map = ANIM_MAP[sk];
            if (!map) continue;
            const count = rowFrameCounts[row];
            animConfig[map.target] = {
              startFrame: totalFrames,
              count: count,
              frameDuration: animDuration,
              loop: map.loop,
            };
            totalFrames += count;
          }

          const strip = document.createElement('canvas');
          strip.width = fw * totalFrames; strip.height = fh;
          const sctx = strip.getContext('2d');

          let fi = 0;
          for (let row = 0; row < STATE_ORDER.length; row++) {
            const sk = STATE_ORDER[row];
            if (!sk || !ANIM_MAP[sk]) continue;
            for (let col = 0; col < rowFrameCounts[row]; col++) {
              sctx.drawImage(img, col * fw, row * fh, fw, fh, fi * fw, 0, fw, fh);
              fi++;
            }
          }

          return new Promise(resolve => {
            strip.toBlob(async blob => {
              const buf = await blob.arrayBuffer();
              resolve({
                success: true,
                pngBuffer: Array.from(new Uint8Array(buf)),
                fw, fh,
                animConfig,
                displayName: petData.displayName || petData.id,
                frameCounts: rowFrameCounts,
              });
            }, 'image/png');
          });
        } catch (e) {
          return { success: false, error: e.message };
        }
      })();
    }
  }
}

module.exports = IPCRegistry;
