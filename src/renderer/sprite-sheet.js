/**
 * Sprite Sheet Loader — 加载 PNG 精灵表并切帧。
 *
 * 精灵表规格：横向排列所有帧，从左到右。
 * 帧顺序：IDLE×4, WALK×4, SIT×1, SLEEP×3, CHAT×2, HAPPY×2, THINKING×2 = 18帧
 */

const path = require('path');
const fs = require('fs');

class SpriteSheet {
  /**
   * @param {string} dirPath — 精灵目录路径（含 sprite.png 和 config.json）
   */
  constructor(dirPath) {
    this.dirPath = dirPath;
    this.loaded = false;
    this.config = null;
    this.spriteImage = null;    // HTMLImageElement
    this.frames = {};           // state -> [ImageBitmap, ...]
  }

  /** 加载精灵表（必须在 DOMContentLoaded 之后调用） */
  async load() {
    // 读取配置
    const configPath = path.join(this.dirPath, 'config.json');
    const configText = fs.readFileSync(configPath, 'utf-8');
    this.config = JSON.parse(configText);

    // 加载 PNG
    const imgPath = path.join(this.dirPath, 'sprite.png');
    this.spriteImage = await this._loadImage(imgPath);

    // 切帧
    this._sliceFrames();

    this.loaded = true;
    return this;
  }

  _loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = (e) => reject(new Error('Failed to load: ' + src));
      img.src = 'file:///' + src.replace(/\\/g, '/');
    });
  }

  _sliceFrames() {
    const { frameWidth: fw, frameHeight: fh, animations } = this.config;

    for (const [state, anim] of Object.entries(animations)) {
      const frames = [];
      for (let i = 0; i < anim.count; i++) {
        const frameIndex = anim.startFrame + i;
        const sx = frameIndex * fw;
        const sy = 0;

        // 创建临时 canvas 提取单帧
        const canvas = document.createElement('canvas');
        canvas.width = fw;
        canvas.height = fh;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(this.spriteImage, sx, sy, fw, fh, 0, 0, fw, fh);
        frames.push(canvas); // canvas 可以直接传给 drawImage
      }
      this.frames[state] = frames;
    }
  }

  /** 获取某个动画状态的全部帧 */
  getFrames(state) {
    return this.frames[state] || [];
  }

  /** 获取动画定义（帧时长、是否循环等） */
  getAnimationDefs() {
    const defs = {};
    for (const [state, anim] of Object.entries(this.config.animations)) {
      defs[state] = {
        frames: this.frames[state],
        frameDuration: anim.frameDuration,
        loop: anim.loop,
      };
    }
    return defs;
  }

  /** 获取帧尺寸（含缩放） */
  getFrameSize() {
    const scale = this.config.scale || 0.67; // 默认缩小1/3
    return {
      width: Math.round(this.config.frameWidth * scale),
      height: Math.round(this.config.frameHeight * scale),
    };
  }

  /** 获取缩放比例 */
  getScale() {
    return this.config.scale || 0.67;
  }

  /** 获取宠物显示名称 */
  getDisplayName() {
    return this.config.displayName || '栗子';
  }
}

module.exports = SpriteSheet;
