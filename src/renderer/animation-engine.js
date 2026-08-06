/**
 * Animation Engine - Manages animation state, frame timing, and transitions.
 */

class AnimationEngine {
  constructor(animationDefinitions) {
    this.definitions = animationDefinitions;
    this.currentState = 'IDLE';
    this.currentAnimation = animationDefinitions.IDLE;
    this.currentFrameIndex = 0;
    this.elapsedInFrame = 0;
    this.onComplete = null; // callback for non-looping animation completion
  }

  /**
   * Set the current animation state.
   * Only transitions if the state is actually different.
   */
  setState(newState) {
    if (newState === this.currentState) return;
    if (!this.definitions[newState]) return;

    this.currentState = newState;
    this.currentAnimation = this.definitions[newState];
    this.currentFrameIndex = 0;
    this.elapsedInFrame = 0;
    this.onComplete = null;
  }

  /**
   * Set a callback for when a non-looping animation completes.
   */
  onAnimationComplete(callback) {
    this.onComplete = callback;
  }

  /**
   * Update animation frame timing. Call each frame with dt (ms).
   */
  update(dt) {
    const anim = this.currentAnimation;
    if (!anim || anim.frameDuration <= 0) return;

    this.elapsedInFrame += dt;

    if (this.elapsedInFrame >= anim.frameDuration) {
      this.elapsedInFrame -= anim.frameDuration;
      this.currentFrameIndex++;

      if (this.currentFrameIndex >= anim.frames.length) {
        if (anim.loop) {
          this.currentFrameIndex = 0;
        } else {
          this.currentFrameIndex = anim.frames.length - 1;
          if (this.onComplete) {
            const cb = this.onComplete;
            this.onComplete = null;
            cb();
          }
        }
      }
    }
  }

  /**
   * Get the current frame pixel grid.
   */
  getCurrentFrame() {
    const anim = this.currentAnimation;
    if (!anim || !anim.frames) return null;
    return anim.frames[this.currentFrameIndex] || null;
  }
}

module.exports = AnimationEngine;
