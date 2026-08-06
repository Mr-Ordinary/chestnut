/**
 * App - Renderer entry point.
 * Wires together all modules and runs the main animation loop.
 *
 * 角色模式：
 *   程序化精灵: CHAR_NAME = 'little-girl'  → 加载 pixel-art/little-girl.js
 *   PNG精灵表:  CHAR_NAME = '@sprites/my-girl' → 加载 assets/sprites/my-girl/
 */

// ★ 改这里切换角色 ★
const CHAR_NAME = '@sprites/current';
// 改成 '@sprites/my-girl' 使用 PNG 精灵表

const path = require('path');
const SpriteRenderer = require('./sprite-renderer.js');
const PetEntity = require('./pet-entity.js');
const AnimationEngine = require('./animation-engine.js');
const MovementEngine = require('./movement-engine.js');
const Interaction = require('./interaction.js');
const BehaviorFSM = require('./behavior-fsm.js');
const SpeechBubble = require('./speech-bubble.js');
const SpriteSheet = require('./sprite-sheet.js');

// ─── Core references ─────────────────────────────────────────
let canvas, ctx, spriteRenderer, pet, animEngine;
let movementEngine, interaction, fsm, speechBubble;
let ANIMATIONS, spriteW, spriteH;

let lastTimestamp = 0;
let screenWidth = 1920;
let screenHeight = 1080;
let frameCount = 0;

// IPC listeners cleanup
let cleanupStreamChunk = null;
let cleanupStreamDone = null;
let cleanupStreamError = null;

// ─── Initialization ──────────────────────────────────────────
async function init() {
  canvas = document.getElementById('pet-canvas');
  ctx = canvas.getContext('2d', { alpha: true });
  ctx.imageSmoothingEnabled = false;
  spriteRenderer = new SpriteRenderer(canvas, ctx);

  // 加载角色
  try {
    if (CHAR_NAME.startsWith('@')) {
      // PNG 精灵表模式
      const dirName = CHAR_NAME.slice(1); // '@sprites/my-girl' → 'sprites/my-girl'
      // 开发用本地 assets/，打包后用 userData（通过 IPC 获取）
      let spriteDir = path.join(__dirname, '..', '..', 'assets', dirName);
      try {
        const dataPath = await window.codexAPI.getUserDataPath();
        const userDir = path.join(dataPath, dirName);
        const fs = require('fs');
        if (fs.existsSync(userDir + '/config.json')) spriteDir = userDir;
      } catch(e) { /* 用默认路径 */ }
      const sheet = new SpriteSheet(spriteDir);
      await sheet.load();
      ANIMATIONS = sheet.getAnimationDefs();
      const size = sheet.getFrameSize();
      spriteW = size.width;
      spriteH = size.height;
      spriteRenderer.pixelScale = 1;
      spriteRenderer.imageScale = sheet.getScale();
      window._petDisplayName = sheet.getDisplayName();
      window.codexAPI.setPetName(window._petDisplayName); // PNG already at native resolution
    } else {
      // 程序化像素精灵
      const mod = require('./pixel-art/' + CHAR_NAME + '.js');
      ANIMATIONS = mod.ANIMATIONS;
      spriteW = (mod.W || 22) * spriteRenderer.pixelScale;
      spriteH = (mod.H || 28) * spriteRenderer.pixelScale;
    }
    console.log('[App] Character loaded:', CHAR_NAME, spriteW + 'x' + spriteH);
  } catch (e) {
    console.error('[App] Failed to load character:', e);
    // 回退到程序化精灵
    const mod = require('./pixel-art/mochi-cat.js');
    ANIMATIONS = mod.ANIMATIONS;
    spriteW = (mod.W || 24) * spriteRenderer.pixelScale;
    spriteH = (mod.H || 24) * spriteRenderer.pixelScale;
  }

  // 获取屏幕尺寸
  let bounds;
  try { bounds = await window.codexAPI.getScreenBounds(); } catch (e) { /* fallback */ }
  if (bounds) { screenWidth = bounds.width; screenHeight = bounds.height; }
  else { screenWidth = window.innerWidth; screenHeight = window.innerHeight; }
  console.log('[App] Screen bounds:', screenWidth, 'x', screenHeight, 'window:', window.innerWidth, 'x', window.innerHeight);

  setupPet();
  setupIPC();
}

function setupPet() {
  // 全屏画布模式
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const startX = (screenWidth - spriteW) / 2;
  const startY = (screenHeight - spriteH) / 2;

  pet = new PetEntity(startX, startY);
  pet.width = spriteW;
  pet.height = spriteH;
  animEngine = new AnimationEngine(ANIMATIONS);
  movementEngine = new MovementEngine(pet, { width: screenWidth, height: screenHeight });

  // Speech bubble
  speechBubble = new SpeechBubble(pet);
  if (window._petDisplayName) speechBubble.setPetName(window._petDisplayName);
  speechBubble.onSendMessage((text) => {
    fsm.send('thinking'); // 用户提问 → 进入 THINKING
    window.codexAPI.sendMessage(text);
  });
  speechBubble.onDismiss(() => {
    fsm.send('chat_done');
  });

  // Behavior state machine
  fsm = new BehaviorFSM(pet, animEngine, movementEngine);

  // 点击 → CHAT 播放 waving → 回调打开气泡 → WAITING
  fsm.onChatRequest = () => {
    window.codexAPI.hasApiKey().then((hasKey) => {
      if (!hasKey) {
        // 未配置 API → 打开主窗口
        window.codexAPI.showMainWindow();
      } else {
        window.codexAPI.getChatHistory().then((history) => {
          if (history && history.length > 0) speechBubble.loadMessages(history);
          speechBubble.show();
        }).catch(() => speechBubble.show());
      }
    });
  };

  fsm.onChatDismiss = () => speechBubble.hide();

  fsm.onStateChange = (from, to) => console.log('Pet:', from, '->', to);

  // Tray action listener
  window.codexAPI.onTrayAction((action) => {
    switch (action) {
      case 'open-settings':
        window.codexAPI.showMainWindow();
        break;
      case 'reset-position': {
        pet.x = (screenWidth - spriteW) / 2;
        pet.y = (screenHeight - spriteH) / 2;
        break;
      }
      case 'new-session':
        window.codexAPI.cancelChat();
        window.codexAPI.newSession().then(() => {
          if (speechBubble) {
            speechBubble.messages = [];
            if (speechBubble.messageEl) speechBubble.messageEl.innerHTML = '';
            speechBubble.hide();
          }
        });
        break;
    }
  });

  // 漫游开关（默认开启，从配置读取）
  window._roamingEnabled = true;
  window.codexAPI.getConfig('roamingEnabled').then((val) => {
    window._roamingEnabled = val !== false;
  });

  // 提醒触发：走到中央 → waving → 气泡 → 点"知道了" → jumping
  window.codexAPI.onReminderTrigger((msg) => {
    fsm._bubbleOpen = true;
    const tx = (screenWidth - spriteW) / 2;
    const ty = (screenHeight - spriteH) / 2;
    movementEngine.setDestination(tx, ty);
    function step() {
      const dx = tx - pet.x, dy = ty - pet.y;
      if (Math.sqrt(dx*dx+dy*dy) < 10) {
        animEngine.setState('CHAT');
        pet.state = 'CHAT';
        speechBubble.showReminder(msg, () => {
          animEngine.setState('HAPPY');
          animEngine.onAnimationComplete(() => {
            animEngine.setState('IDLE');
            pet.state = 'IDLE';
            fsm._bubbleOpen = false;
            speechBubble.hide();
          });
        });
        return;
      }
      pet.x += dx * 0.1; pet.y += dy * 0.1;
      pet.facingRight = dx > 0;
      requestAnimationFrame(step);
    }
    step();
  });

  // Start the behavior FSM
  fsm.start();

  // Interaction: click/drag/rightclick
  interaction = new Interaction(
    canvas,
    pet,
    () => fsm.send('drag_start'),
    () => fsm.send('drag_end'),
    () => fsm.send('click')
  );
  interaction.onContextMenu = (x, y) => {
    window.codexAPI.showContextMenuAt(x, y);
  };

  // Start the loop
  lastTimestamp = performance.now();
  requestAnimationFrame(tick);
}

// ─── IPC Setup ───────────────────────────────────────────────
function setupIPC() {
  cleanupStreamChunk = window.codexAPI.onStreamChunk((chunk) => {
    speechBubble.appendStreamChunk(chunk);
  });

  cleanupStreamDone = window.codexAPI.onStreamDone(() => {
    speechBubble.onStreamComplete();
    fsm.send('stream_done'); // 回答完成 → HAPPY (jumping)
  });

  cleanupStreamError = window.codexAPI.onStreamError((err) => {
    speechBubble.showError(err);
    fsm.send('stream_done');
  });
}

// ─── Main Loop ───────────────────────────────────────────────
function tick(timestamp) {
  const dt = Math.min(timestamp - lastTimestamp, 100);
  lastTimestamp = timestamp;
  frameCount++;

  update(dt);
  render();

  requestAnimationFrame(tick);
}

function update(dt) {
  animEngine.update(dt);
  fsm.update(dt);

  if (speechBubble && speechBubble.isVisible) {
    speechBubble.updatePosition();
  }

  // 边界限制（紧贴屏幕边缘）
  const margin = 2;
  if (pet.x < margin) pet.x = margin;
  if (pet.y < margin) pet.y = margin;
  if (pet.x + pet.width > screenWidth - margin) pet.x = screenWidth - margin - pet.width;
  if (pet.y + pet.height > screenHeight - margin) pet.y = screenHeight - margin - pet.height;
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const frame = animEngine.getCurrentFrame();
  if (frame) {
    // WALK_R/WALK_L 精灵自带朝向，不镜像
    const state = pet.state;
    let faceRight = pet.facingRight;
    if (state === 'WALK_R' || state === 'WALK_L') faceRight = true;
    spriteRenderer.draw(frame, pet.x, pet.y, faceRight);
  }
}

// ─── Resize Handler ──────────────────────────────────────────
function handleResize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  // 用 IPC 获取全屏边界
  window.codexAPI.getScreenBounds().then((bounds) => {
    if (bounds) { screenWidth = bounds.width; screenHeight = bounds.height; }
    else { screenWidth = window.innerWidth; screenHeight = window.innerHeight; }
    if (movementEngine) movementEngine.setBounds({ width: screenWidth, height: screenHeight });
  }).catch(() => {
    screenWidth = window.innerWidth; screenHeight = window.innerHeight;
    if (movementEngine) movementEngine.setBounds({ width: screenWidth, height: screenHeight });
  });
}

window.addEventListener('resize', handleResize);

// ─── Boot ────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  canvas = document.getElementById('pet-canvas');
  init().catch(e => console.error('[App] init failed:', e));
});
