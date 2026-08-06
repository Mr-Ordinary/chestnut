/**
 * Codex Robot - Procedural Pixel Art Character
 *
 * A 20×24 pixel robot with blue head, dark body, green LED eyes,
 * red antenna, and gray limbs.
 *
 * Each animation state exports:
 *   - frames: Array of 24×20 2D grids (row, col) -> color string | null
 *   - frameDuration: ms per frame
 *   - loop: boolean
 */

// ─── Color Palette ───────────────────────────────────────────
const PALETTE = {
  transparent: null,
  head:        '#4A90D9',
  headDark:    '#3570A5',
  headLight:   '#6DB3F0',
  body:        '#2C3E50',
  bodyLight:   '#3D566E',
  bodyDark:    '#1A2530',
  eye:         '#2ECC71',
  eyeDim:      '#1A7A44',
  eyeBright:   '#5DFCA0',
  antenna:     '#E74C3C',
  antennaGlow: '#FF6B6B',
  limb:        '#95A5A6',
  limbDark:    '#6C7A7D',
  mouth:       '#1A1A2E',
  cheek:       '#FF9999',
};

const { transparent: _, ...COLORS } = PALETTE;
const COLOR_VALUES = Object.values(COLORS);

// ─── Frame Factory ───────────────────────────────────────────
const W = 20; // columns
const H = 24; // rows

function createFrame() {
  const frame = new Array(H);
  for (let r = 0; r < H; r++) {
    frame[r] = new Array(W).fill(null);
  }
  return frame;
}

function setPixel(frame, col, row, color) {
  if (col >= 0 && col < W && row >= 0 && row < H) {
    frame[row][col] = color;
  }
}

function drawRect(frame, x, y, w, h, color) {
  for (let r = y; r < y + h; r++) {
    for (let c = x; c < x + w; c++) {
      setPixel(frame, c, r, color);
    }
  }
}

function drawHLine(frame, y, x1, x2, color) {
  for (let c = x1; c <= x2; c++) {
    setPixel(frame, c, y, color);
  }
}

function drawVLine(frame, x, y1, y2, color) {
  for (let r = y1; r <= y2; r++) {
    setPixel(frame, x, r, color);
  }
}

// ─── Character Drawing Helpers ───────────────────────────────
// These build the robot on any frame. Animation variants
// can call these with slight parameter changes.

/**
 * Draw the full robot.
 * @param {object} opts
 * @param {number} opts.bodyOffsetY - vertical body bob (0 = normal)
 * @param {boolean} opts.eyesOpen - are the LED eyes lit?
 * @param {string} opts.eyeColor - eye color override
 * @param {boolean} opts.antennaGlow - is the antenna glowing?
 * @param {string} opts.mouthShape - 'neutral' | 'smile' | 'open' | 'o'
 * @param {object} opts.armPose - { left: 'down'|'out'|'up', right: 'down'|'out'|'up' }
 * @param {object} opts.legPose - { left: 'stand'|'step'|'sit'|'extend', right: 'stand'|'step'|'sit'|'extend' }
 * @param {boolean} opts.cheeks - show blush cheeks?
 */
function drawRobot(frame, opts = {}) {
  const {
    bodyOffsetY = 0,
    eyesOpen = true,
    eyeColor = PALETTE.eye,
    antennaGlow = false,
    mouthShape = 'neutral',
    armPose = { left: 'down', right: 'down' },
    legPose = { left: 'stand', right: 'stand' },
    cheeks = false,
  } = opts;

  const by = bodyOffsetY; // shorthand

  // ── Antenna ──
  const antColor = antennaGlow ? PALETTE.antennaGlow : PALETTE.antenna;
  setPixel(frame, 10, 0, antColor);  // tip
  setPixel(frame, 10, 1, PALETTE.antenna);
  setPixel(frame, 9, 1, PALETTE.antenna);
  setPixel(frame, 11, 1, PALETTE.antenna);

  // ── Head (rows 1–10) ──
  // Row 1: top of head
  drawHLine(frame, 1 + by, 6, 13, PALETTE.head);
  // Row 2–3: expanding
  drawHLine(frame, 2 + by, 4, 15, PALETTE.head);
  drawHLine(frame, 3 + by, 3, 16, PALETTE.head);
  // Row 4–8: main head
  for (let r = 4; r <= 8; r++) {
    drawHLine(frame, r + by, 2, 17, PALETTE.head);
  }
  // Head border detail (dark edges)
  drawHLine(frame, 2 + by, 4, 4, PALETTE.headDark);
  drawHLine(frame, 2 + by, 15, 15, PALETTE.headDark);
  drawHLine(frame, 3 + by, 3, 3, PALETTE.headDark);
  drawHLine(frame, 3 + by, 16, 16, PALETTE.headDark);
  // Head highlight
  setPixel(frame, 3, 3 + by, PALETTE.headLight);
  setPixel(frame, 3, 4 + by, PALETTE.headLight);
  setPixel(frame, 4, 3 + by, PALETTE.headLight);

  // ── Eyes ──
  const eyeCol = eyesOpen ? eyeColor : PALETTE.eyeDim;
  // Left eye (cols 5–7, row 5)
  drawHLine(frame, 5 + by, 5, 7, eyeCol);
  drawHLine(frame, 6 + by, 5, 7, eyeCol);
  // Right eye (cols 12–14, row 5)
  drawHLine(frame, 5 + by, 12, 14, eyeCol);
  drawHLine(frame, 6 + by, 12, 14, eyeCol);
  // Eye shine
  if (eyesOpen) {
    setPixel(frame, 6, 5 + by, PALETTE.eyeBright);
    setPixel(frame, 13, 5 + by, PALETTE.eyeBright);
  }

  // ── Mouth ──
  switch (mouthShape) {
    case 'neutral':
      drawHLine(frame, 8 + by, 7, 12, PALETTE.mouth);
      setPixel(frame, 6, 8 + by, PALETTE.mouth);
      setPixel(frame, 13, 8 + by, PALETTE.mouth);
      break;
    case 'smile':
      drawHLine(frame, 8 + by, 7, 12, PALETTE.mouth);
      setPixel(frame, 6, 7 + by, PALETTE.mouth);
      setPixel(frame, 13, 7 + by, PALETTE.mouth);
      break;
    case 'open':
      drawRect(frame, 6, 8 + by, 7, 2, PALETTE.mouth);
      setPixel(frame, 6, 8 + by, PALETTE.head);
      setPixel(frame, 12, 8 + by, PALETTE.head);
      break;
    case 'o':
      drawRect(frame, 7, 8 + by, 5, 2, PALETTE.mouth);
      break;
  }

  // ── Cheeks ──
  if (cheeks) {
    setPixel(frame, 3, 7 + by, PALETTE.cheek);
    setPixel(frame, 4, 7 + by, PALETTE.cheek);
    setPixel(frame, 15, 7 + by, PALETTE.cheek);
    setPixel(frame, 16, 7 + by, PALETTE.cheek);
  }

  // ── Neck ──
  drawHLine(frame, 9 + by, 6, 13, PALETTE.body);
  drawHLine(frame, 10 + by, 7, 12, PALETTE.body);

  // ── Body (rows 11–17) ──
  for (let r = 11; r <= 16; r++) {
    drawHLine(frame, r + by, 5, 14, PALETTE.body);
  }
  // Body highlight / chest panel
  for (let r = 11; r <= 14; r++) {
    drawHLine(frame, r + by, 6, 13, PALETTE.bodyLight);
  }
  // Chest detail lines
  drawHLine(frame, 12 + by, 7, 12, PALETTE.bodyDark);
  // Waist
  drawHLine(frame, 17 + by, 6, 13, PALETTE.body);
  drawHLine(frame, 17 + by, 5, 5, PALETTE.body);
  drawHLine(frame, 17 + by, 14, 14, PALETTE.body);

  // ── Arms ──
  drawArm(frame, 4, 11 + by, armPose.left);
  drawArm(frame, 15, 11 + by, armPose.right, true);

  // ── Hips ──
  drawHLine(frame, 18 + by, 5, 14, PALETTE.bodyDark);
  drawHLine(frame, 19 + by, 4, 15, PALETTE.bodyDark);

  // ── Legs ──
  drawLeg(frame, 5, 20 + by, legPose.left);
  drawLeg(frame, 11, 20 + by, legPose.right);
}

function drawArm(frame, shoulderX, shoulderY, pose, isRight = false) {
  const color = PALETTE.limb;
  const dark = PALETTE.limbDark;
  const dir = isRight ? 1 : -1;

  switch (pose) {
    case 'down':
      drawVLine(frame, shoulderX, shoulderY, shoulderY + 4, color);
      setPixel(frame, shoulderX + dir, shoulderY + 3, dark);
      // hand
      setPixel(frame, shoulderX, shoulderY + 5, dark);
      break;
    case 'out':
      drawHLine(frame, shoulderY, shoulderX, shoulderX + dir * 4, color);
      setPixel(frame, shoulderX + dir * 4, shoulderY, color);
      break;
    case 'up':
      drawVLine(frame, shoulderX, shoulderY, shoulderY - 3, color);
      setPixel(frame, shoulderX, shoulderY - 4, color);
      break;
    case 'forward':
      drawVLine(frame, shoulderX, shoulderY, shoulderY + 3, color);
      setPixel(frame, shoulderX + dir, shoulderY + 4, dark);
      break;
    default:
      break;
  }
}

function drawLeg(frame, hipX, hipY, pose) {
  const color = PALETTE.limb;
  const dark = PALETTE.limbDark;

  switch (pose) {
    case 'stand':
      drawVLine(frame, hipX, hipY, hipY + 2, color);
      drawVLine(frame, hipX + 1, hipY, hipY + 2, color);
      // foot
      drawHLine(frame, hipY + 3, hipX - 1, hipX + 2, dark);
      break;
    case 'step':
      drawVLine(frame, hipX, hipY, hipY + 1, color);
      drawHLine(frame, hipY + 1, hipX + 1, hipX + 3, color);
      setPixel(frame, hipX + 3, hipY + 1, dark);
      break;
    case 'forward':
      drawVLine(frame, hipX, hipY, hipY + 1, color);
      drawHLine(frame, hipY + 2, hipX + 1, hipX + 4, color);
      setPixel(frame, hipX + 4, hipY + 2, dark);
      break;
    case 'back':
      drawVLine(frame, hipX, hipY, hipY + 1, color);
      drawHLine(frame, hipY + 2, hipX - 3, hipX, color);
      setPixel(frame, hipX - 3, hipY + 2, dark);
      break;
    case 'sit':
      // legs folded in sitting position
      drawHLine(frame, hipY, hipX, hipX + 3, color);
      drawHLine(frame, hipY + 1, hipX - 1, hipX + 4, color);
      drawHLine(frame, hipY + 1, hipX - 2, hipX - 1, dark);
      break;
    default:
      break;
  }
}

// ─── Animation Frame Builders ────────────────────────────────

// IDLE frames: subtle body bob for breathing
function buildIdleFrame(bobOffset) {
  const frame = createFrame();
  drawRobot(frame, {
    bodyOffsetY: bobOffset,
    eyesOpen: true,
    mouthShape: 'neutral',
    armPose: { left: 'down', right: 'down' },
    legPose: { left: 'stand', right: 'stand' },
  });
  return frame;
}

// WALK frames: 4-frame walk cycle
function buildWalkFrame(phase) {
  const frame = createFrame();
  // phase 0: right leg forward, left arm forward
  // phase 1: neutral stand
  // phase 2: left leg forward, right arm forward
  // phase 3: neutral stand
  const poses = {
    0: { left: 'forward', right: 'back', leftArm: 'forward', rightArm: 'down' },
    1: { left: 'stand', right: 'stand', leftArm: 'down', rightArm: 'down' },
    2: { left: 'back', right: 'forward', leftArm: 'down', rightArm: 'forward' },
    3: { left: 'stand', right: 'stand', leftArm: 'down', rightArm: 'down' },
  };
  const p = poses[phase];
  drawRobot(frame, {
    bodyOffsetY: phase === 1 ? -1 : phase === 3 ? 1 : 0,
    eyesOpen: true,
    mouthShape: 'neutral',
    armPose: { left: p.leftArm, right: p.rightArm },
    legPose: { left: p.left, right: p.right },
  });
  return frame;
}

// SIT frame
function buildSitFrame() {
  const frame = createFrame();
  drawRobot(frame, {
    bodyOffsetY: 3,
    eyesOpen: true,
    mouthShape: 'smile',
    armPose: { left: 'down', right: 'down' },
    legPose: { left: 'sit', right: 'sit' },
  });
  return frame;
}

// SLEEP frames
function buildSleepFrame(phase) {
  const frame = createFrame();
  drawRobot(frame, {
    bodyOffsetY: 3,
    eyesOpen: false,
    mouthShape: 'o',
    armPose: { left: 'down', right: 'down' },
    legPose: { left: 'sit', right: 'sit' },
  });
  // Zzz particles
  if (phase === 0) {
    setPixel(frame, 16, 0, PALETTE.headLight);
    setPixel(frame, 17, 1, PALETTE.headLight);
    setPixel(frame, 18, 0, PALETTE.headLight);
    setPixel(frame, 16, 2, PALETTE.headLight);
  } else if (phase === 1) {
    setPixel(frame, 17, 0, PALETTE.headLight);
    setPixel(frame, 18, 1, PALETTE.headLight);
    setPixel(frame, 19, 2, PALETTE.headLight);
  } else {
    setPixel(frame, 16, 1, PALETTE.headLight);
    setPixel(frame, 17, 2, PALETTE.headLight);
    setPixel(frame, 18, 3, PALETTE.headLight);
  }
  return frame;
}

// CHAT frames: mouth opens and closes
function buildChatFrame(mouthOpen) {
  const frame = createFrame();
  drawRobot(frame, {
    eyesOpen: true,
    mouthShape: mouthOpen ? 'open' : 'neutral',
    armPose: { left: 'out', right: 'down' },
    legPose: { left: 'stand', right: 'stand' },
  });
  if (mouthOpen) {
    setPixel(frame, 9, 8, PALETTE.cheek);
    setPixel(frame, 10, 8, PALETTE.cheek);
  }
  return frame;
}

// HAPPY frames
function buildHappyFrame(jumpUp) {
  const frame = createFrame();
  drawRobot(frame, {
    bodyOffsetY: jumpUp ? -2 : 0,
    eyesOpen: true,
    mouthShape: 'smile',
    armPose: { left: 'up', right: 'up' },
    legPose: { left: jumpUp ? 'step' : 'stand', right: jumpUp ? 'step' : 'stand' },
    cheeks: true,
  });
  return frame;
}

// THINKING frames
function buildThinkingFrame(phase) {
  const frame = createFrame();
  drawRobot(frame, {
    eyesOpen: phase === 0,
    mouthShape: 'neutral',
    antennaGlow: true,
    armPose: { left: 'out', right: 'down' },
    legPose: { left: 'stand', right: 'stand' },
  });
  return frame;
}

// ─── Exported Animation Definitions ──────────────────────────

const ANIMATIONS = {
  IDLE: {
    frames: [
      buildIdleFrame(0),
      buildIdleFrame(-1),
      buildIdleFrame(0),
      buildIdleFrame(1),
    ],
    frameDuration: 500,
    loop: true,
  },
  WALK: {
    frames: [
      buildWalkFrame(0),
      buildWalkFrame(1),
      buildWalkFrame(2),
      buildWalkFrame(3),
    ],
    frameDuration: 150,
    loop: true,
  },
  SIT: {
    frames: [buildSitFrame()],
    frameDuration: 0,
    loop: false,
  },
  SLEEP: {
    frames: [
      buildSleepFrame(0),
      buildSleepFrame(1),
      buildSleepFrame(2),
    ],
    frameDuration: 2000,
    loop: true,
  },
  CHAT: {
    frames: [
      buildChatFrame(false),
      buildChatFrame(true),
      buildChatFrame(false),
      buildChatFrame(true),
    ],
    frameDuration: 400,
    loop: true,
  },
  HAPPY: {
    frames: [
      buildHappyFrame(true),
      buildHappyFrame(false),
    ],
    frameDuration: 200,
    loop: true,
  },
  THINKING: {
    frames: [
      buildThinkingFrame(0),
      buildThinkingFrame(1),
    ],
    frameDuration: 800,
    loop: true,
  },
};

module.exports = { ANIMATIONS, COLOR_VALUES, W, H };
