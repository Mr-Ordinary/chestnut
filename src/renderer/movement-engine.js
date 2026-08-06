/**
 * Movement Engine - Handles pet roaming (random walk) and boundary clamping.
 */

const { randomRange, lerp, clamp } = require('./utils.js');

class MovementEngine {
  constructor(pet, screenBounds) {
    this.pet = pet;
    this.bounds = screenBounds; // { width, height }
    this.targetX = pet.x;
    this.targetY = pet.y;
    this.speed = 1.5;           // pixels per tick (normalized to 60fps)
    this.destinationThreshold = 15; // px — consider "arrived" within this
    this.margin = 60;           // stay this many px from screen edges
  }

  /**
   * Set screen bounds (for resize/multi-monitor).
   */
  setBounds(bounds) {
    this.bounds = bounds;
  }

  /**
   * Set movement speed multiplier.
   */
  setSpeed(speed) {
    this.speed = speed;
  }

  /**
   * Pick a random destination within screen bounds.
   */
  pickRandomDestination() {
    this.targetX = randomRange(this.margin, this.bounds.width - this.margin - this.pet.width);
    this.targetY = randomRange(this.margin, this.bounds.height - this.margin - this.pet.height);
  }

  /**
   * Set a specific destination (e.g. from drag).
   */
  setDestination(x, y) {
    this.targetX = clamp(x, this.margin, this.bounds.width - this.margin - this.pet.width);
    this.targetY = clamp(y, this.margin, this.bounds.height - this.margin - this.pet.height);
  }

  /**
   * Move the pet toward the target. Call each frame.
   * @param {number} dt - Delta time in ms.
   * @returns {string} 'MOVING' | 'ARRIVED'
   */
  update(dt) {
    const dx = this.targetX - this.pet.x;
    const dy = this.targetY - this.pet.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < this.destinationThreshold) {
      this.pet.vx = 0;
      this.pet.vy = 0;
      return 'ARRIVED';
    }

    // Easing: slow down when close to target
    const slowDownRange = 200;
    const t = dist < slowDownRange ? dist / slowDownRange : 1;
    const speed = lerp(this.speed * 0.3, this.speed, t);

    const nx = dx / dist;
    const ny = dy / dist;

    this.pet.vx = nx * speed;
    this.pet.vy = ny * speed;

    // Normalize movement to ~60fps
    const factor = dt / 16.67;
    this.pet.x += this.pet.vx * factor;
    this.pet.y += this.pet.vy * factor;

    // Update facing direction
    if (Math.abs(dx) > 1) {
      this.pet.facingRight = dx > 0;
    }

    // Clamp to bounds
    this.pet.x = clamp(this.pet.x, this.margin, this.bounds.width - this.margin - this.pet.width);
    this.pet.y = clamp(this.pet.y, this.margin, this.bounds.height - this.margin - this.pet.height);

    return 'MOVING';
  }

  /**
   * Check if pet is at destination.
   */
  isAtDestination() {
    const dx = this.targetX - this.pet.x;
    const dy = this.targetY - this.pet.y;
    return Math.sqrt(dx * dx + dy * dy) < this.destinationThreshold;
  }
}

module.exports = MovementEngine;
