/**
 * Sprite Renderer — 支持像素数组（程序化）和 Canvas/Image 帧（精灵表）。
 */

class SpriteRenderer {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.pixelScale = 3; // 程序化精灵的放大倍率
    this.imageScale = 0.67; // PNG精灵缩放（默认缩小1/3）
  }

  /**
   * 绘制一帧。自动判断帧类型。
   * @param {Array|HTMLCanvasElement|HTMLImageElement} frame
   */
  draw(frame, x, y, facingRight = true) {
    if (!frame) return;
    const ctx = this.ctx;
    ctx.save();

    // 判断帧类型
    if (frame instanceof HTMLCanvasElement || frame instanceof HTMLImageElement) {
      // PNG 精灵帧（带缩放）
      const fw = frame.width;
      const fh = frame.height;
      const s = this.imageScale;
      const dw = fw * s;
      const dh = fh * s;
      if (!facingRight) {
        ctx.translate(x + dw, y);
        ctx.scale(-1, 1);
        ctx.drawImage(frame, 0, 0, fw, fh, 0, 0, dw, dh);
      } else {
        ctx.drawImage(frame, x, y, dw, dh);
      }
    } else if (Array.isArray(frame) && frame.length > 0 && Array.isArray(frame[0])) {
      // 程序化像素数组
      const scale = this.pixelScale;
      ctx.translate(x, y);

      if (!facingRight) {
        const fw = (frame[0]?.length || 0) * scale;
        ctx.translate(fw, 0);
        ctx.scale(-1, 1);
      }

      for (let row = 0; row < frame.length; row++) {
        const rowData = frame[row];
        if (!rowData) continue;
        for (let col = 0; col < rowData.length; col++) {
          const color = rowData[col];
          if (!color) continue;
          ctx.fillStyle = color;
          ctx.fillRect(col * scale, row * scale, scale, scale);
        }
      }
    }

    ctx.restore();
  }

  /** 获取精灵帧的可见尺寸 */
  getSpriteSize(frame) {
    if (!frame) return { width: 0, height: 0 };
    if (frame instanceof HTMLCanvasElement || frame instanceof HTMLImageElement) {
      return { width: frame.width, height: frame.height };
    }
    if (Array.isArray(frame) && frame.length > 0 && Array.isArray(frame[0])) {
      return {
        width: (frame[0]?.length || 0) * this.pixelScale,
        height: frame.length * this.pixelScale,
      };
    }
    return { width: 0, height: 0 };
  }
}

module.exports = SpriteRenderer;

