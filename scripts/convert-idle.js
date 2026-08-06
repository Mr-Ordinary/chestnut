/**
 * 读取文件中的像素数据并生成精灵表
 * 用法: node scripts/convert-idle.js <像素数据文件>
 *
 * 文件格式（每行64个颜色编号，空格分隔）：
 *   C11 C11 C11 ...  (共64个)
 */

const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

const PALETTE = {
  C0:  '#000000', C1: '#22191C', C2: '#3A2E31', C3: '#F7D9CC',
  C4: '#E6B8A9', C5: '#FF3344', C6: '#CC1122', C7: '#F2E9DD',
  C8: '#DCD0C3', C9: '#885544', C10:'#FFFFFF', C11: null,
};

const OUT_DIR = path.join(__dirname, '..', 'assets', 'sprites', 'my-girl');
const OUT_FILE = path.join(OUT_DIR, 'sprite.png');
const FW = 64, FH = 64, TOTAL_FRAMES = 18;

const inputFile = process.argv[2];
if (!inputFile) {
  console.log('用法: node scripts/convert-idle.js pixel_data.txt');
  console.log('每行64个颜色编号(C0~C11)，空格分隔，共64行');
  process.exit(1);
}

// 读取文件
const text = fs.readFileSync(inputFile, 'utf-8');
const lines = text.split('\n')
  .map(l => l.trim())
  .filter(l => l && !l.startsWith('#') && !l.startsWith('//'));

if (lines.length < FH) {
  console.error('行数不足：需要', FH, '行，实际', lines.length, '行');
  process.exit(1);
}

// 取前64行
const rows = lines.slice(0, FH).map(line => {
  const tokens = line.trim().split(/\s+/);
  return tokens.map(t => PALETTE[t] !== undefined ? PALETTE[t] : null);
});

// 生成精灵表（18帧，目前都用同一帧）
const canvas = createCanvas(FW * TOTAL_FRAMES, FH);
const ctx = canvas.getContext('2d');

for (let f = 0; f < TOTAL_FRAMES; f++) {
  for (let y = 0; y < FH; y++) {
    for (let x = 0; x < FW; x++) {
      const color = (rows[y] && rows[y][x]) ? rows[y][x] : null;
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(f * FW + x, y, 1, 1);
      }
    }
  }
}

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT_FILE, canvas.toBuffer('image/png'));
console.log('Done:', OUT_FILE, '(' + (FW * TOTAL_FRAMES) + 'x' + FH + ')');
