/**
 * Config Store - Persistent JSON settings using electron-store.
 */

const Store = require('electron-store');

const store = new Store({
  name: 'config',
  defaults: {
    petName: '栗安',
    petPosition: null,
    petFacingRight: true,
    roamingEnabled: true,
    movementSpeed: 1.5,
    speechBubbleDuration: 30000,
    autoStart: false,
    firstRun: true,
    theme: 'default',
    systemPrompt: '',  // empty = use built-in default
    petJsonPath: '',   // empty = use built-in
    proxyUrl: '',      // 用户手动设置的代理
  },
});

function get(key) {
  return store.get(key);
}

function set(key, value) {
  store.set(key, value);
}

function has(key) {
  return store.has(key);
}

function getApiKeyEncrypted() {
  return store.get('apiKeyEncrypted');
}

function setApiKeyEncrypted(value) {
  store.set('apiKeyEncrypted', value);
}

function hasApiKeyEncrypted() {
  return store.has('apiKeyEncrypted');
}

function clearApiKey() {
  store.delete('apiKeyEncrypted');
}

module.exports = {
  get,
  set,
  has,
  getApiKeyEncrypted,
  setApiKeyEncrypted,
  hasApiKeyEncrypted,
  clearApiKey,
};
