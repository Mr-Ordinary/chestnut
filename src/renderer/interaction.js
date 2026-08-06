/**
 * Interaction — 鼠标：点击/拖拽/穿透/右键菜单
 */
class Interaction {
  static uiVisible = false;

  constructor(canvas, pet, onDragStart, onDragEnd, onClick) {
    this.canvas = canvas;
    this.pet = pet;
    this.onDragStart = onDragStart;
    this.onDragEnd = onDragEnd;
    this.onClick = onClick;
    this.onContextMenu = null;

    this.isDragging = false;
    this.dragStartX = 0; this.dragStartY = 0;
    this.dragPetStartX = 0; this.dragPetStartY = 0;
    this.hasMoved = false;
    this.dragThreshold = 3;
    this.lastHitState = false;

    this._onMouseMove = this._onMouseMove.bind(this);
    this._onMouseDown = this._onMouseDown.bind(this);
    this._onMouseUp = this._onMouseUp.bind(this);
    this._onMouseLeave = this._onMouseLeave.bind(this);

    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
    canvas.addEventListener('mouseup', this._onMouseUp);
    canvas.addEventListener('mouseleave', this._onMouseLeave);
  }

  _checkHit(cx, cy) { return this.pet.isPointInside(cx, cy); }

  _onMouseMove(e) {
    if (Interaction.uiVisible) return;
    const hit = this._checkHit(e.clientX, e.clientY);
    if (hit !== this.lastHitState) {
      this.lastHitState = hit;
      if (window.codexAPI) window.codexAPI.setIgnoreMouseEvents(!hit, { forward: true });
    }
    if (this.isDragging) {
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      if (Math.abs(dx) > this.dragThreshold || Math.abs(dy) > this.dragThreshold) this.hasMoved = true;
      if (this.hasMoved) {
        this.pet.x = this.dragPetStartX + dx;
        this.pet.y = this.dragPetStartY + dy;
        this.pet.state = 'DRAG';
      }
    }
  }

  _onMouseDown(e) {
    // 只有左键才触发拖拽/跟随
    if (e.button !== 0) return;
    if (!this._checkHit(e.clientX, e.clientY)) return;
    this.isDragging = true; this.hasMoved = false;
    this.dragStartX = e.clientX; this.dragStartY = e.clientY;
    this.dragPetStartX = this.pet.x; this.dragPetStartY = this.pet.y;
    if (this.onDragStart) this.onDragStart();
  }

  _onMouseUp(e) {
    // 右键菜单
    if (e.button === 2 && this._checkHit(e.clientX, e.clientY)) {
      if (this.onContextMenu) this.onContextMenu(e.clientX, e.clientY);
      return;
    }
    if (!this.isDragging) return;
    this.isDragging = false;
    if (this.hasMoved && this.onDragEnd) this.onDragEnd();
    else if (!this.hasMoved && this.onClick) this.onClick();
    if (!Interaction.uiVisible) {
      const hit = this._checkHit(e.clientX, e.clientY);
      if (!hit && window.codexAPI) {
        window.codexAPI.setIgnoreMouseEvents(true, { forward: true });
        this.lastHitState = false;
      }
    }
  }

  _onMouseLeave() {
    if (this.isDragging) { this.isDragging = false; if (this.hasMoved && this.onDragEnd) this.onDragEnd(); }
    if (!Interaction.uiVisible && window.codexAPI) {
      window.codexAPI.setIgnoreMouseEvents(true, { forward: true });
      this.lastHitState = false;
    }
  }

  destroy() {
    const c = this.canvas;
    c.removeEventListener('mousemove', this._onMouseMove);
    c.removeEventListener('mousedown', this._onMouseDown);
    c.removeEventListener('mouseup', this._onMouseUp);
    c.removeEventListener('mouseleave', this._onMouseLeave);
  }
}

module.exports = Interaction;
