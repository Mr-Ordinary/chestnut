/**
 * Keychain - Secure API key storage using Electron's safeStorage.
 * Uses OS-level encryption: DPAPI on Windows, Keychain on macOS.
 */

const { safeStorage } = require('electron');
const config = require('./config-store');

/**
 * Encrypt and store the API key.
 * @param {string} plaintext - The plaintext API key.
 */
function setApiKey(plaintext) {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Encryption not available on this system. Cannot securely store API key.');
  }
  const encrypted = safeStorage.encryptString(plaintext);
  config.setApiKeyEncrypted(encrypted.toString('base64'));
}

/**
 * Decrypt and retrieve the stored API key.
 * @returns {string|null} The plaintext API key, or null if not set.
 */
function getApiKey() {
  const b64 = config.getApiKeyEncrypted();
  if (!b64) return null;
  try {
    const buffer = Buffer.from(b64, 'base64');
    return safeStorage.decryptString(buffer);
  } catch {
    return null;
  }
}

/**
 * Check if an API key has been stored.
 */
function hasApiKey() {
  return config.hasApiKeyEncrypted();
}

/**
 * Remove the stored API key.
 */
function clearApiKey() {
  config.clearApiKey();
}

module.exports = {
  setApiKey,
  getApiKey,
  hasApiKey,
  clearApiKey,
};
