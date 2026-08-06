/**
 * Clamp a value between min and max.
 */
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Linear interpolation between a and b by factor t.
 */
function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Random number between min and max (inclusive of min, exclusive of max).
 */
function randomRange(min, max) {
  return Math.random() * (max - min) + min;
}

/**
 * Random integer between min and max (inclusive).
 */
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

module.exports = { clamp, lerp, randomRange, randomInt };
