/**
 * 新版精灵表转换器 — 从 webp spritesheet 提取帧生成 PNG 精灵条
 * 布局: 9行×12列, 每帧128×208
 * 行顺序: idle, running-right, running-left, waving, jumping,
 *          failed, waiting, running, review
 * 用法: node scripts/convert-v2.js [pet_dir]
 */

const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const PET_DIR = process.argv[2] || path.join(__dirname, '..', 'imgs');
const OUT_DIR = path.join(__dirname, '..', 'assets', 'sprites', 'lian');
const FW = 192, FH = 208;
const FRAMES_PER_ROW = 8;

// 9状态映射 (每行8帧)
const STATE_MAP = [
  { key: 'idle',          state: 'IDLE',     take: [0, 1, 2],    dur: 500,  loop: true },
  { key: 'running-right', state: 'WALK_R',   take: [0, 1, 2],    dur: 150,  loop: true },
  { key: 'running-left',  state: 'WALK_L',   take: [0, 1, 2],    dur: 150,  loop: true },
  { key: 'waving',        state: 'CHAT',     take: [0, 1],       dur: 350,  loop: true },
  { key: 'jumping',       state: 'HAPPY',    take: [0, 1],       dur: 200,  loop: true },
  { key: 'failed',        state: 'SLEEP',    take: [0, 1, 2],    dur: 2200, loop: true },
  { key: 'waiting',       state: 'SIT',      take: [0],          dur: 0,    loop: false },
  { key: 'running',       state: 'WALK',     take: [0, 1, 2],    dur: 150,  loop: true },
  { key: 'review',        state: 'THINKING', take: [0, 1],       dur: 650,  loop: true },
];

async function convert() {
  const srcPath = path.join(PET_DIR, 'spritesheet.webp');
  if (!fs.existsSync(srcPath)) {
    console.error('Not found:', srcPath);
    process.exit(1);
  }

  console.log('Loading:', srcPath);
  const src = sharp(srcPath);

  // Extract each needed frame
  const allFrames = [];
  const animConfig = {};

  for (const entry of STATE_MAP) {
    const startIdx = allFrames.length;
    for (const fi of entry.take) {
      const left = fi * FW;
      const top = STATE_MAP.indexOf(entry) * FH;
      const buf = await src.clone()
        .extract({ left, top, width: FW, height: FH })
        .png()
        .toBuffer();
      allFrames.push(buf);
    }
    animConfig[entry.state] = {
      startFrame: startIdx,
      count: entry.take.length,
      frameDuration: entry.dur,
      loop: entry.loop,
    };
    console.log(`  ${entry.key} → ${entry.state} (${entry.take.length}f)`);
  }

  // Assemble horizontal strip
  const totalW = FW * allFrames.length;
  const { createCanvas, loadImage } = require('canvas');
  const canvas = createCanvas(totalW, FH);
  const ctx = canvas.getContext('2d');

  for (let i = 0; i < allFrames.length; i++) {
    const img = await loadImage(allFrames[i]);
    ctx.drawImage(img, i * FW, 0);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const outFile = path.join(OUT_DIR, 'sprite.png');
  fs.writeFileSync(outFile, canvas.toBuffer('image/png'));

  // Config
  const config = { frameWidth: FW, frameHeight: FH, animations: animConfig };
  fs.writeFileSync(path.join(OUT_DIR, 'config.json'), JSON.stringify(config, null, 2));

  console.log('Done:', outFile, '(' + totalW + 'x' + FH + ')');
}

convert().catch(e => { console.error(e); process.exit(1); });
