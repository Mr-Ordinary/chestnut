/**
 * Pet Entity - Core state container for the desktop pet.
 */
class PetEntity {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.state = 'IDLE';        // IDLE | WALK | SIT | SLEEP | CHAT | THINKING | HAPPY | DRAG
    this.facingRight = true;
    this.width = 80;            // sprite visible width
    this.height = 115;          // sprite visible height
  }

  /**
   * Check if a point (canvas coords) is inside the pet's hitbox.
   * Adds a small margin for easier clicking.
   */
  isPointInside(canvasX, canvasY) {
    const margin = 10;
    return (
      canvasX >= this.x - margin &&
      canvasX <= this.x + this.width + margin &&
      canvasY >= this.y - margin &&
      canvasY <= this.y + this.height + margin
    );
  }

  /**
   * Get center X of the pet.
   */
  get centerX() {
    return this.x + this.width / 2;
  }

  /**
   * Get center Y of the pet.
   */
  get centerY() {
    return this.y + this.height / 2;
  }
}

module.exports = PetEntity;
