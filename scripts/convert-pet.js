/**
 * 通用精灵表转换器 — 自动识别帧布局
 * 用法: node scripts/convert-pet.js [pet_dir] [out_name]
 *   pet_dir 默认 imgs/，需包含 pet.json + spritesheet.webp
 *   out_name 默认使用 pet.json 里的 id
 *
 * pet.json 格式（兼容 aipet.dev，可扩展）:
 * {
 *   "id": "phoebe",
 *   "displayName": "菲比",
 *   "kind": "person",
 *   "spritesheetPath": "spritesheet.webp",
 *   // 可选：指定帧布局（不指定则自动检测）
 *   "layout": {
 *     "frameWidth": 192,       // 可选，不指定则自动检测
 *     "states": 9,             // 行数
 *     "stateOrder": ["idle","running-right",...],  // 行对应的状态名
 *     "animMap": {             // 状态→我们的动画映射
 *       "idle": {"target":"IDLE","take":[0,1,2],"dur":500},
 *       ...
 *     }
 *   }
 * }
 */

const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// ═══════════════════════════════════════════════════════════════
//  autoDetectLayout — 自动检测帧宽
// ═══════════════════════════════════════════════════════════════
async function autoDetectLayout(src, stateCount) {
  const meta = await src.metadata();
  const sw = meta.width, sh = meta.height;
  const fh = sh / stateCount;

  console.log(`Spritesheet: ${sw}×${sh}, ${stateCount} states → frameHeight=${fh}`);

  // 尝试所有可能的帧宽（sw 的整除因子，至少 3 帧/行）
  let bestFw = 0, bestScore = Infinity;
  for (let fw = 32; fw <= sw / 3; fw += 2) {
    if (sw % fw !== 0) continue;
    const framesPerRow = sw / fw;
    if (framesPerRow < 3) continue; // 至少3帧才构成动画

    // 检测第一行第一帧的内容
    const buf = await src.clone()
      .extract({ left: 0, top: 0, width: fw, height: Math.min(fh, 64) })
      .png().toBuffer();

    const { createCanvas, loadImage } = require('canvas');
    const img = await loadImage(buf);
    const c = createCanvas(fw, Math.min(fh, 64));
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, fw, Math.min(fh, 64)).data;

    let minX = fw, maxX = 0, visible = 0;
    for (let y = 0; y < Math.min(fh, 64); y++) {
      for (let x = 0; x < fw; x++) {
        if (d[(y * fw + x) * 4 + 3] > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          visible++;
        }
      }
    }

    if (visible === 0) continue; // 空帧，跳过

    const charW = maxX - minX + 1;
    const coverage = charW / fw;
    const rightGap = fw - maxX;

    // 评分越低越好：
    // - 角色占 40-85% 帧宽
    // - 左右都要有留白（不贴边）
    // - 帧宽越小越好（避免把多帧当一帧）
    let score = 0;
    if (coverage > 0.85 || coverage < 0.3) score += 500;
    if (rightGap < 5) score += 300;
    if (minX < 3) score += 200;
    score += Math.abs(coverage - 0.65) * 150;
    score += fw * 0.5; // 帧宽越小分越低，倾向于选择更多帧

    if (score < bestScore) {
      bestScore = score;
      bestFw = fw;
      console.log(`  try ${fw}×${fh}: char[${minX}-${maxX}] cov=${(coverage*100).toFixed(0)}% → score=${score.toFixed(0)}`);
    }
  }

  console.log(`  → Best: frameWidth=${bestFw}, ${sw/bestFw} frames/row`);
  return { frameWidth: bestFw, frameHeight: fh, framesPerRow: sw / bestFw };
}

// ═══════════════════════════════════════════════════════════════
//  默认动画映射
//  行顺序: idle, running-right, running-left, waving, jumping,
//           failed, waiting, (running-舍弃), review
// ═══════════════════════════════════════════════════════════════
// 精灵表9行（第8行 running 舍弃不用）
const DEFAULT_STATE_ORDER = [
  'idle', 'running-right', 'running-left', 'waving', 'jumping',
  'failed', 'waiting', null, 'review',
];

const DEFAULT_ANIM_MAP = {
  'idle':           { target: 'IDLE',     take: [0,1,2], dur: 500,  loop: true },
  'running-right':  { target: 'WALK_R',   take: [0,1,2], dur: 150,  loop: true },
  'running-left':   { target: 'WALK_L',   take: [0,1,2], dur: 150,  loop: true },
  'waving':         { target: 'CHAT',     take: [0,1],   dur: 350,  loop: false },
  'jumping':        { target: 'HAPPY',    take: [0,1],   dur: 200,  loop: false },
  'failed':         { target: 'SLEEP',    take: [0,1,2], dur: 2200, loop: true },
  'waiting':        { target: 'WAITING',  take: [0],     dur: 0,    loop: false },
  'review':         { target: 'THINKING', take: [0,1],   dur: 650,  loop: true },
};

// ═══════════════════════════════════════════════════════════════
//  main
// ═══════════════════════════════════════════════════════════════
async function convert(petDir) {
  // 读取 pet.json
  const petJsonPath = path.join(petDir, 'pet.json');
  if (!fs.existsSync(petJsonPath)) {
    console.error('Not found:', petJsonPath);
    process.exit(1);
  }
  const petData = JSON.parse(fs.readFileSync(petJsonPath, 'utf-8'));
  console.log('Pet:', petData.displayName || petData.id);

  // 确定精灵表路径
  const spritesheetPath = path.join(petDir, petData.spritesheetPath || 'spritesheet.webp');
  if (!fs.existsSync(spritesheetPath)) {
    console.error('Not found:', spritesheetPath);
    process.exit(1);
  }

  // 读取布局配置（优先用 pet.json 里的 layout，否则自动检测）
  const src = sharp(spritesheetPath);
  const stateOrder = petData.layout?.stateOrder || DEFAULT_STATE_ORDER;
  const animMap = petData.layout?.animMap || DEFAULT_ANIM_MAP;
  const stateCount = stateOrder.length;

  let fw, fh, framesPerRow;
  if (petData.layout?.frameWidth && petData.layout?.states) {
    fw = petData.layout.frameWidth;
    fh = (await src.metadata()).height / stateCount;
    framesPerRow = (await src.metadata()).width / fw;
    console.log(`Using config layout: ${fw}×${fh}, ${framesPerRow}frames/row`);
  } else {
    console.log('Auto-detecting frame layout...');
    const layout = await autoDetectLayout(src, stateCount);
    fw = layout.frameWidth;
    fh = layout.frameHeight;
    framesPerRow = layout.framesPerRow;
  }

  // 提取帧
  const allFrames = [];
  const animConfig = {};
  const { createCanvas, loadImage } = require('canvas');

  for (let row = 0; row < stateOrder.length; row++) {
    const stateKey = stateOrder[row];
    const map = animMap[stateKey];
    if (!map) { console.log(`  ${stateKey} → skip (no mapping)`); continue; }

    const startIdx = allFrames.length;
    for (const fi of map.take) {
      if (fi >= framesPerRow) { console.log(`  WARN: ${stateKey} frame ${fi} >= ${framesPerRow}`); continue; }
      const buf = await src.clone()
        .extract({ left: fi * fw, top: row * fh, width: fw, height: fh })
        .png().toBuffer();
      allFrames.push(buf);
    }
    animConfig[map.target] = {
      startFrame: startIdx, count: map.take.length,
      frameDuration: map.dur, loop: map.loop,
    };
    console.log(`  ${stateKey} → ${map.target} (${map.take.length}f)`);
  }

  // 组装水平条精灵表
  const totalW = fw * allFrames.length;
  const canvas = createCanvas(totalW, fh);
  const ctx = canvas.getContext('2d');

  for (let i = 0; i < allFrames.length; i++) {
    const img = await loadImage(allFrames[i]);
    ctx.drawImage(img, i * fw, 0);
  }

  // 输出到固定目录 current，app.js 始终加载 @sprites/current
  const outDir = path.join(__dirname, '..', 'assets', 'sprites', 'current');
  fs.mkdirSync(outDir, { recursive: true });

  const outFile = path.join(outDir, 'sprite.png');
  fs.writeFileSync(outFile, canvas.toBuffer('image/png'));

  const config = { frameWidth: fw, frameHeight: fh, animations: animConfig, displayName: petData.displayName };
  fs.writeFileSync(path.join(outDir, 'config.json'), JSON.stringify(config, null, 2));

  console.log(`\nDone: ${outFile} (${totalW}×${fh})`);
  console.log(`Config: ${outDir}/config.json`);
  console.log(`Display: ${petData.displayName || petData.id}`);
}

const petDir = process.argv[2] || path.join(__dirname, '..', 'imgs');
// 直接运行时执行，被 require 时导出
if (require.main === module) {
  convert(petDir).catch(e => { console.error(e); process.exit(1); });
} else {
  module.exports = { convert };
}
