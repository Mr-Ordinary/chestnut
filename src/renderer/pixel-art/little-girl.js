/**
 * 小栗 — 一个可爱的 chibi 小女孩精灵
 * 22×28 像素
 */

const W = 22, H = 28;

// ─── Palette ─────────────────────────────────────────────────
const C = {
  _: null,
  // 头发
  hair:     '#5C3D2E',  // 棕色
  hairDark: '#3E2518',
  hairLight:'#7A5A4A',
  // 皮肤
  skin:     '#FFDCC8',
  skinDark: '#F0C8B0',
  // 眼睛
  eye:      '#2D1B2E',
  eyeShine: '#FFFFFF',
  // 表情
  mouth:    '#D4786E',
  cheek:    '#FFC0B8',
  // 连衣裙
  dress:    '#89CFF0',  // 婴儿蓝
  dressDark:'#6BA8D0',
  dressLight:'#ADE4F8',
  // 鞋袜
  sock:     '#FFFFFF',
  shoe:     '#5A4A42',
  // 装饰
  ribbon:   '#FF9EB5',
  sparkle:  '#FFF5BA',
};

// ─── Helpers ─────────────────────────────────────────────────
function mk() { const f=[]; for(let r=0;r<H;r++)f[r]=new Array(W).fill(null); return f; }
function px(f,x,y,c){ if(x>=0&&x<W&&y>=0&&y<H)f[y][x]=c; }
function hline(f,y,x1,x2,c){ for(let x=x1;x<=x2;x++)px(f,x,y,c); }
function vline(f,x,y1,y2,c){ for(let y=y1;y<=y2;y++)px(f,x,y,c); }
function rect(f,x,y,w,h,c){ for(let r=y;r<y+h;r++)for(let c2=x;c2<x+w;c2++)px(f,c2,r,c); }

// ─── Character Drawing ───────────────────────────────────────
function drawGirl(f, opts = {}) {
  const {
    bodyY = 0,       // 整体上下浮动
    eyesOpen = true,
    mouthType = 'smile', // 'smile'|'open'|'o'|'neutral'
    blush = true,
    armPose = 'down',   // 'down'|'up'|'forward'|'back'
    legPose = 'stand',  // 'stand'|'stepR'|'stepL'|'sit'|'sleep'
    sparkles = false,
    hairBob = 0,     // 头发飘动偏移（走路时）
    zzz = false,     // 睡觉 Zzz
  } = opts;

  const by = bodyY;

  // ── 头发（后面部分） ──
  // 长发披肩
  for (let r = 8; r <= 16; r++) {
    hline(f, r+by, 2, 4, C.hair);
    hline(f, r+by, 17, 19, C.hair);
  }
  // 刘海
  hline(f, 3+by, 5, 16, C.hair);
  hline(f, 4+by, 4, 17, C.hair);
  hline(f, 5+by, 3, 18, C.hair);
  hline(f, 6+by, 3, 18, C.hair);
  // 头发高光
  hline(f, 4+by, 5, 7, C.hairLight);
  hline(f, 5+by, 4, 6, C.hairLight);

  // ── 脸 ──
  for (let r = 5; r <= 11; r++) {
    hline(f, r+by, 5, 16, C.skin);
  }
  // 脸颊轮廓
  hline(f, 12+by, 5, 6, C.skinDark);
  hline(f, 12+by, 15, 16, C.skinDark);

  // ── 眼睛 ──
  if (eyesOpen) {
    // 左眼
    rect(f, 7, 8+by, 3, 3, C.eye);
    px(f, 9, 8+by, C.eyeShine);
    px(f, 8, 9+by, C.eyeShine);
    // 右眼
    rect(f, 12, 8+by, 3, 3, C.eye);
    px(f, 14, 8+by, C.eyeShine);
    px(f, 13, 9+by, C.eyeShine);
  } else {
    // 闭眼（睡觉/开心）
    hline(f, 9+by, 7, 9, C.eye);
    hline(f, 9+by, 12, 14, C.eye);
  }

  // ── 眉毛 ──
  hline(f, 7+by, 7, 9, C.hair);
  hline(f, 7+by, 12, 14, C.hair);

  // ── 腮红 ──
  if (blush) {
    rect(f, 5, 10+by, 3, 2, C.cheek);
    rect(f, 14, 10+by, 3, 2, C.cheek);
  }

  // ── 嘴 ──
  switch (mouthType) {
    case 'smile':
      px(f, 9, 11+by, C.mouth);
      hline(f, 12+by, 10, 11, C.mouth);
      px(f, 12, 11+by, C.mouth);
      break;
    case 'open':
      rect(f, 9, 11+by, 4, 3, C.mouth);
      px(f, 10, 12+by, C.skin); // 牙齿缝
      px(f, 11, 12+by, C.skin);
      break;
    case 'o':
      rect(f, 9, 11+by, 4, 3, C.mouth);
      px(f, 10, 11+by, C.skin); px(f, 11, 11+by, C.skin);
      px(f, 10, 13+by, C.skin); px(f, 11, 13+by, C.skin);
      break;
    case 'neutral':
      hline(f, 12+by, 10, 11, C.mouth);
      break;
  }

  // ── 身体/连衣裙 ──
  // 领口
  hline(f, 13+by, 8, 13, C.skin);
  // 裙子
  for (let r = 14; r <= 19; r++) {
    hline(f, r+by, 6, 15, C.dress);
  }
  // 裙摆
  hline(f, 20+by, 5, 16, C.dress);
  hline(f, 21+by, 4, 17, C.dress);
  // 裙褶
  hline(f, 15+by, 8, 13, C.dressLight);
  hline(f, 18+by, 7, 14, C.dressDark);
  // 蝴蝶结
  rect(f, 8, 14+by, 5, 2, C.ribbon);
  px(f, 10, 16+by, C.ribbon);

  // ── 手臂 ──
  // 左臂
  if (armPose === 'down') {
    vline(f, 5, 14+by, 17+by, C.skin);
    hline(f, 18+by, 4, 6, C.skin);
  } else if (armPose === 'up') {
    vline(f, 4, 12+by, 14+by, C.skin);
    hline(f, 12+by, 2, 5, C.skin);
    // 手张开（开心）
    px(f, 1, 11+by, C.skin); px(f, 1, 13+by, C.skin);
  } else if (armPose === 'forward') {
    hline(f, 14+by, 3, 6, C.skin);
    hline(f, 15+by, 2, 6, C.skin);
  } else if (armPose === 'back') {
    hline(f, 14+by, 5, 8, C.skin);
    hline(f, 15+by, 5, 9, C.skin);
  }

  // 右臂
  if (armPose === 'down') {
    vline(f, 16, 14+by, 17+by, C.skin);
    hline(f, 18+by, 15, 17, C.skin);
  } else if (armPose === 'up') {
    vline(f, 17, 12+by, 14+by, C.skin);
    hline(f, 12+by, 16, 19, C.skin);
    px(f, 20, 11+by, C.skin); px(f, 20, 13+by, C.skin);
  } else if (armPose === 'forward') {
    hline(f, 14+by, 15, 18, C.skin);
    hline(f, 15+by, 15, 19, C.skin);
  } else if (armPose === 'back') {
    hline(f, 14+by, 13, 16, C.skin);
    hline(f, 15+by, 12, 16, C.skin);
  }

  // ── 腿 ──
  if (legPose === 'stand') {
    // 左腿
    vline(f, 8, 22+by, 24+by, C.skin);
    vline(f, 9, 22+by, 24+by, C.skin);
    hline(f, 25+by, 7, 10, C.shoe);
    hline(f, 26+by, 7, 10, C.shoe);
    // 袜子
    hline(f, 22+by, 7, 10, C.sock);
    // 右腿
    vline(f, 12, 22+by, 24+by, C.skin);
    vline(f, 13, 22+by, 24+by, C.skin);
    hline(f, 25+by, 11, 14, C.shoe);
    hline(f, 26+by, 11, 14, C.shoe);
    hline(f, 22+by, 11, 14, C.sock);
  } else if (legPose === 'stepR') {
    // 走路右腿前
    vline(f, 8, 22+by, 24+by, C.skin);
    vline(f, 9, 22+by, 24+by, C.skin);
    hline(f, 25+by, 7, 10, C.shoe);
    // 右腿前移
    hline(f, 22+by, 12, 16, C.skin);
    hline(f, 23+by, 13, 17, C.skin);
    hline(f, 24+by, 14, 17, C.shoe);
  } else if (legPose === 'stepL') {
    // 走路左腿前
    hline(f, 22+by, 5, 9, C.skin);
    hline(f, 23+by, 4, 8, C.skin);
    hline(f, 24+by, 4, 7, C.shoe);
    // 右腿站立
    vline(f, 12, 22+by, 24+by, C.skin);
    vline(f, 13, 22+by, 24+by, C.skin);
    hline(f, 25+by, 11, 14, C.shoe);
  } else if (legPose === 'sit') {
    // 屈膝坐下
    hline(f, 21+by, 7, 11, C.skin);
    hline(f, 22+by, 6, 12, C.skin);
    hline(f, 21+by, 13, 16, C.skin);
    hline(f, 22+by, 12, 17, C.skin);
    hline(f, 23+by, 7, 10, C.shoe);
    hline(f, 23+by, 11, 14, C.shoe);
  } else if (legPose === 'sleep') {
    // 蜷缩睡姿
    hline(f, 20+by, 5, 11, C.dress);
    hline(f, 21+by, 5, 10, C.dress);
    hline(f, 22+by, 6, 9, C.skin);
    hline(f, 23+by, 6, 9, C.skin);
  }

  // ── Zzz ──
  if (zzz) {
    px(f, 17, 4+by, C.sparkle); px(f, 18, 3+by, C.sparkle);
    px(f, 19, 5+by, C.sparkle); px(f, 20, 3+by, C.sparkle);
  }

  // ── 闪亮 ✨ ──
  if (sparkles) {
    px(f, 19, 4, C.sparkle); px(f, 20, 2, C.sparkle);
    px(f, 1, 5, C.sparkle); px(f, 20, 6, C.sparkle);
    px(f, 0, 8, C.sparkle);
  }
}

// ─── Animation Frames ────────────────────────────────────────

function idleFrame(phase) {
  const f = mk();
  const bob = [0, -1, 0, 1][phase]; // 呼吸起伏
  drawGirl(f, { bodyY: bob, eyesOpen: true, mouthType: 'smile', armPose: 'down', legPose: 'stand' });
  return f;
}

function walkFrame(phase) {
  const f = mk();
  const poses = {
    0: { legPose: 'stepR', armPose: 'back', bob: 0, hairBob: 0 },
    1: { legPose: 'stand', armPose: 'down', bob: 1, hairBob: 0 },
    2: { legPose: 'stepL', armPose: 'forward', bob: 0, hairBob: 1 },
    3: { legPose: 'stand', armPose: 'down', bob: -1, hairBob: 0 },
  };
  const p = poses[phase];
  drawGirl(f, { bodyY: p.bob, eyesOpen: true, mouthType: 'neutral', armPose: p.armPose, legPose: p.legPose, hairBob: p.hairBob });
  return f;
}

function sitFrame() {
  const f = mk();
  drawGirl(f, { bodyY: 2, eyesOpen: true, mouthType: 'smile', armPose: 'down', legPose: 'sit' });
  return f;
}

function sleepFrame(phase) {
  const f = mk();
  drawGirl(f, { bodyY: 3, eyesOpen: false, mouthType: 'o', armPose: 'down', legPose: 'sleep', zzz: phase < 2 });
  if (phase === 2) {
    // 偶尔动一下
    px(f, 18, 2, C.sparkle); px(f, 19, 4, C.sparkle);
  }
  return f;
}

function chatFrame(mouthOpen) {
  const f = mk();
  drawGirl(f, { eyesOpen: true, mouthType: mouthOpen ? 'open' : 'smile', armPose: 'down', legPose: 'stand' });
  return f;
}

function happyFrame(jump) {
  const f = mk();
  drawGirl(f, {
    bodyY: jump ? -3 : 0,
    eyesOpen: jump ? false : true,  // 跳起时眯眼笑
    mouthType: 'smile',
    armPose: 'up',
    legPose: jump ? 'stepR' : 'stand',
    sparkles: jump,
    blush: true,
  });
  return f;
}

function thinkingFrame(phase) {
  const f = mk();
  drawGirl(f, {
    bodyY: phase === 1 ? -1 : 0,
    eyesOpen: true,
    mouthType: 'neutral',
    armPose: phase === 0 ? 'down' : 'forward', // 手放到下巴
    legPose: 'stand',
    hairBob: phase,
  });
  return f;
}

// ─── Export ───────────────────────────────────────────────────
const ANIMATIONS = {
  IDLE: {
    frames: [idleFrame(0), idleFrame(1), idleFrame(0), idleFrame(3)],
    frameDuration: 500,
    loop: true,
  },
  WALK: {
    frames: [walkFrame(0), walkFrame(1), walkFrame(2), walkFrame(3)],
    frameDuration: 180,
    loop: true,
  },
  SIT: {
    frames: [sitFrame()],
    frameDuration: 0,
    loop: false,
  },
  SLEEP: {
    frames: [sleepFrame(0), sleepFrame(1), sleepFrame(2)],
    frameDuration: 2200,
    loop: true,
  },
  CHAT: {
    frames: [chatFrame(false), chatFrame(true), chatFrame(false), chatFrame(true)],
    frameDuration: 350,
    loop: true,
  },
  HAPPY: {
    frames: [happyFrame(true), happyFrame(false)],
    frameDuration: 200,
    loop: true,
  },
  THINKING: {
    frames: [thinkingFrame(0), thinkingFrame(1)],
    frameDuration: 650,
    loop: true,
  },
};

module.exports = { ANIMATIONS, W, H };
