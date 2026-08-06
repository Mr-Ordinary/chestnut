/**
 * Mochi - A cute round kawaii creature.
 * 24×24 pixel grid, pastel pink color scheme.
 */

// ─── Color Palette — 清新薄荷风 ──────────────────────────────
const P = {
  _: null,
  // Body — soft mint / cream
  body:       '#C8EDE4',  // mint
  bodyDark:   '#A8DCD4',  // shadow mint
  bodyLight:  '#E8F8F4',  // highlight
  // Face
  eye:        '#3D5060',  // dark navy (eyes)
  eyeShine:   '#FFFFFF',  // white sparkle
  mouth:      '#7EB8B0',  // mouth teal
  cheek:      '#F0C8C0',  // blush (warm accent)
  // Ears
  ear:        '#B8E0D8',
  earIn:      '#E0F4F0',
  // Paws
  paw:        '#F0F8F6',
  // Sparkle
  sparkle:    '#FFF8DC',  // warm sparkle
  outline:    '#90C4BA',  // soft outline
};

// ─── Frame Factory ───────────────────────────────────────────
const W = 24, H = 24;

function createFrame() {
  const f = new Array(H);
  for (let r = 0; r < H; r++) f[r] = new Array(W).fill(null);
  return f;
}

function px(f, x, y, c) { if (x>=0&&x<W&&y>=0&&y<H) f[y][x]=c; }
function hline(f, y, x1, x2, c) { for (let x=x1;x<=x2;x++) px(f,x,y,c); }
function vline(f, x, y1, y2, c) { for (let y=y1;y<=y2;y++) px(f,x,y,c); }
function rect(f, x, y, w, h, c) { for (let r=y;r<y+h;r++) for(let c2=x;c2<x+w;c2++) px(f,c2,r,c); }

// ─── Draw Mochi ──────────────────────────────────────────────
function drawMochi(f, opts = {}) {
  const {
    bodyY = 0,        // vertical bounce offset
    eyeOpen = 2,      // 0=closed, 1=half, 2=open
    mouthType = 0,    // 0=smile, 1=open, 2=o
    ears = true,
    blush = true,
    sparkles = false,
    pawY = 0,         // paw offset (for walk)
    squish = 0,       // squish factor (0=none, 1=squished)
  } = opts;

  const by = bodyY;

  // ── Ears ──
  if (ears) {
    // Left ear
    px(f, 4, 3+by, P.ear); px(f, 3, 3+by, P.ear); px(f, 4, 2+by, P.ear);
    px(f, 5, 2+by, P.earIn); px(f, 4, 3+by, P.earIn);
    // Right ear
    px(f, 19, 3+by, P.ear); px(f, 20, 3+by, P.ear); px(f, 19, 2+by, P.ear);
    px(f, 18, 2+by, P.earIn); px(f, 19, 3+by, P.earIn);
  }

  // ── Body (round) ──
  // Top dome
  hline(f, 4+by, 6, 17, P.body);
  hline(f, 5+by, 4, 19, P.body);
  for (let r = 6; r <= 14; r++) {
    hline(f, r+by, 2, 21, P.body);
  }
  hline(f, 15+by, 3, 20, P.body);
  hline(f, 16+by, 4, 19, P.body);
  hline(f, 17+by, 5, 18, P.body);
  hline(f, 18+by-squish, 6, 17, P.body);
  hline(f, 19+by-squish, 7, 16, P.body);

  // Body highlight (top-left)
  for (let r = 5; r <= 10; r++) {
    hline(f, r+by, 5, 8, P.bodyLight);
  }
  px(f, 3, 8+by, P.bodyLight); px(f, 4, 9+by, P.bodyLight);

  // Body shadow (bottom-right)
  for (let r = 12; r <= 17; r++) {
    hline(f, r+by-squish, 16, 19, P.bodyDark);
  }

  // ── Eyes ──
  if (eyeOpen === 2) {
    // Big sparkly eyes
    rect(f, 7, 9+by, 3, 3, P.eye);
    rect(f, 14, 9+by, 3, 3, P.eye);
    // Eye sparkles
    px(f, 9, 9+by, P.eyeShine); px(f, 16, 9+by, P.eyeShine);
    px(f, 8, 10+by, P.eyeShine); px(f, 15, 10+by, P.eyeShine);
  } else if (eyeOpen === 1) {
    // Half-closed (happy)
    hline(f, 9+by, 7, 9, P.eye);
    hline(f, 9+by, 14, 16, P.eye);
  } else {
    // Closed (sleeping)
    hline(f, 10+by, 7, 9, P.eye);
    hline(f, 10+by, 14, 16, P.eye);
  }

  // ── Mouth ──
  if (mouthType === 0) {
    // ^_^ smile
    px(f, 9, 12+by, P.mouth); px(f, 11, 12+by, P.mouth);
    px(f, 10, 13+by, P.mouth);
    px(f, 14, 12+by, P.mouth);
  } else if (mouthType === 1) {
    // Open mouth (chatting)
    rect(f, 9, 12+by, 6, 3, P.mouth);
    px(f, 8, 12+by, P.mouth); px(f, 15, 12+by, P.mouth);
  } else {
    // O mouth (surprised)
    rect(f, 9, 12+by, 5, 3, P.mouth);
    px(f, 10, 12+by, P.body); px(f, 11, 12+by, P.body); px(f, 12, 12+by, P.body);
    px(f, 10, 14+by, P.body); px(f, 11, 14+by, P.body); px(f, 12, 14+by, P.body);
  }

  // ── Blush ──
  if (blush) {
    rect(f, 4, 12+by, 3, 2, P.cheek);
    rect(f, 17, 12+by, 3, 2, P.cheek);
  }

  // ── Paws ──
  // Left paw
  hline(f, 17+by-squish+pawY, 7, 9, P.paw);
  hline(f, 18+by-squish+pawY, 7, 9, P.paw);
  // Right paw
  hline(f, 17+by-squish-pawY, 14, 16, P.paw);
  hline(f, 18+by-squish-pawY, 14, 16, P.paw);

  // ── Sparkles ──
  if (sparkles) {
    px(f, 21, 3+by, P.sparkle); px(f, 22, 2+by, P.sparkle);
    px(f, 1, 1+by, P.sparkle); px(f, 22, 5+by, P.sparkle);
    px(f, 0, 5+by, P.sparkle);
  }
}

// ─── Animation Frame Builders ────────────────────────────────

function idleFrame(phase) {
  const f = createFrame();
  const bob = [0, -1, 0, 1][phase];
  drawMochi(f, { bodyY: bob, eyeOpen: 2, mouthType: 0, ears: true, blush: true });
  return f;
}

function walkFrame(phase) {
  const f = createFrame();
  const paws = { 0: [1,0], 1: [0,0], 2: [0,1], 3: [0,0] };
  const p = paws[phase];
  drawMochi(f, { bodyY: -1, eyeOpen: 2, mouthType: 0, pawY: 1,
    ears: true, blush: true });
  // Override paws
  // Left paw step
  hline(f, 18-p[0], 7, 9, P.paw); hline(f, 19-p[0], 7, 9, P.paw);
  // Right paw step
  hline(f, 18-p[1], 14, 16, P.paw); hline(f, 19-p[1], 14, 16, P.paw);
  return f;
}

function sitFrame() {
  const f = createFrame();
  drawMochi(f, { bodyY: 2, squish: 1, eyeOpen: 1, mouthType: 0, ears: true, blush: true });
  return f;
}

function sleepFrame(phase) {
  const f = createFrame();
  drawMochi(f, { bodyY: 3, eyeOpen: 0, mouthType: 2, ears: false, blush: true, squish: 1 });
  // Zzz particles
  const zY = [0, 3, 1][phase];
  px(f, 18, zY, P.eyeShine); px(f, 19, zY+1, P.eyeShine);
  px(f, 20, zY, P.eyeShine); px(f, 17, zY+2, P.eyeShine);
  return f;
}

function chatFrame(mouthOpen) {
  const f = createFrame();
  drawMochi(f, { eyeOpen: 2, mouthType: mouthOpen ? 1 : 0, ears: true, blush: true });
  return f;
}

function happyFrame(jumpUp) {
  const f = createFrame();
  drawMochi(f, {
    bodyY: jumpUp ? -3 : 0,
    eyeOpen: 1, mouthType: 0, ears: true, blush: true,
    sparkles: jumpUp,
  });
  return f;
}

function thinkingFrame(phase) {
  const f = createFrame();
  drawMochi(f, { eyeOpen: phase === 0 ? 1 : 2, mouthType: 0, ears: true, blush: true });
  if (phase === 1) {
    px(f, 20, 3, P.sparkle); px(f, 21, 5, P.sparkle);
  }
  return f;
}

// ─── Animation Definitions ───────────────────────────────────
const ANIMATIONS = {
  IDLE: {
    frames: [idleFrame(0), idleFrame(1), idleFrame(0), idleFrame(3)],
    frameDuration: 400,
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
    frameDuration: 2000,
    loop: true,
  },
  CHAT: {
    frames: [chatFrame(false), chatFrame(true), chatFrame(false), chatFrame(true)],
    frameDuration: 350,
    loop: true,
  },
  HAPPY: {
    frames: [happyFrame(true), happyFrame(false)],
    frameDuration: 180,
    loop: true,
  },
  THINKING: {
    frames: [thinkingFrame(0), thinkingFrame(1)],
    frameDuration: 600,
    loop: true,
  },
};

module.exports = { ANIMATIONS, W, H };
