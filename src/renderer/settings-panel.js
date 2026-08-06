/**
 * 设置面板 — 可拖动，右上角关闭
 */
const Interaction = require('./interaction.js');

class SettingsPanel {
  constructor() {
    this.isVisible = false;
    this._dragging = false;
    this._dx = 0; this._dy = 0;
    this._createDOM();
    this._bindEvents();
  }

  _createDOM() {
    this.overlay = document.createElement('div');
    this.overlay.id = 'settings-overlay';
    this.overlay.style.display = 'none';
    this.overlay.innerHTML = `
      <div class="settings-panel" id="settings-panel-inner">
        <button class="settings-x-btn" id="settings-x" title="关闭">✕</button>
        <h2 id="settings-drag-handle">✨ 栗子 · 设置 ✨</h2>

        <div class="settings-section">
          <label>AI 人设（System Prompt）</label>
          <textarea id="settings-prompt" rows="3" placeholder="描述栗子的性格和说话方式..."></textarea>
          <button id="settings-save-prompt" style="margin-top:4px;">保存人设</button>
          <span class="settings-hint" id="settings-prompt-status"></span>
        </div>

        <div class="settings-section">
          <label>API Key</label>
          <div class="settings-row">
            <input type="password" id="settings-apikey" placeholder="输入你的 DeepSeek API key...">
            <button id="settings-save-key">保存</button>
            <button id="settings-clear-key">清除</button>
          </div>
          <span class="settings-hint" id="settings-key-status"></span>
        </div>

        <div class="settings-section">
          <label>
            <input type="checkbox" id="settings-roaming">
            允许漫游
          </label>
        </div>

        <div class="settings-section">
          <label>移动速度：<span id="settings-speed-val">1.5</span>x</label>
          <input type="range" id="settings-speed" min="0.5" max="4" step="0.1" value="1.5">
        </div>

        <div class="settings-section">
          <label>动画帧速：<span id="settings-framedur-val">120</span>ms</label>
          <input type="range" id="settings-framedur" min="50" max="300" step="10" value="120">
        </div>

        <div class="settings-section">
          <label>代理地址（可选）</label>
          <input type="text" id="settings-proxy" class="settings-input" placeholder="如 http://proxy:8080，留空自动检测">
          <span class="settings-hint">公司网络无法直连时填写，重启生效</span>
        </div>

        <div class="settings-section">
          <label>精灵文件包</label>
          <div class="settings-row">
            <span class="settings-hint" id="settings-pet-path">默认: imgs/</span>
          </div>
          <button id="settings-pick-dir">选择文件夹</button>
          <button id="settings-convert" style="margin-left:6px;">重新生成精灵</button>
        </div>
      </div>
    `;
    document.body.appendChild(this.overlay);
  }

  _bindEvents() {
    // X关闭按钮
    this.overlay.querySelector('#settings-x').addEventListener('click', () => this.hide());

    // System Prompt
    const promptEl = this.overlay.querySelector('#settings-prompt');
    window.codexAPI.getConfig('systemPrompt').then((val) => { if (val) promptEl.value = val; });
    this.overlay.querySelector('#settings-save-prompt').addEventListener('click', () => {
      const val = promptEl.value.trim();
      if (!val) return;
      window.codexAPI.setConfig('systemPrompt', val);
      window.codexAPI.updateSystemPrompt(val).then(() => { window.codexAPI.newSession(); });
      this.overlay.querySelector('#settings-prompt-status').textContent = '已保存 ✓';
      this.overlay.querySelector('#settings-prompt-status').style.color = '#2ECC71';
    });

    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.hide();
    });

    // API Key
    this.overlay.querySelector('#settings-save-key').addEventListener('click', () => {
      const key = this.overlay.querySelector('#settings-apikey').value.trim();
      if (!key) return;
      window.codexAPI.setApiKey(key).then((result) => {
        const st = this.overlay.querySelector('#settings-key-status');
        if (result.success) { st.textContent = 'API key 已加密保存！'; st.style.color = '#2ECC71'; }
        else { st.textContent = '错误：' + result.error; st.style.color = '#E74C3C'; }
        this.overlay.querySelector('#settings-apikey').value = '';
      });
    });
    this.overlay.querySelector('#settings-clear-key').addEventListener('click', () => {
      window.codexAPI.clearApiKey();
      const st = this.overlay.querySelector('#settings-key-status');
      st.textContent = 'API key 已清除'; st.style.color = '#F39C12';
    });

    // 漫游
    const roamingCheck = this.overlay.querySelector('#settings-roaming');
    window.codexAPI.getConfig('roamingEnabled').then((v) => { roamingCheck.checked = v !== false; });
    roamingCheck.addEventListener('change', () => {
      window._roamingEnabled = roamingCheck.checked;
      window.codexAPI.setConfig('roamingEnabled', roamingCheck.checked);
    });

    // 移动速度
    const speedSlider = this.overlay.querySelector('#settings-speed');
    const speedVal = this.overlay.querySelector('#settings-speed-val');
    window.codexAPI.getConfig('movementSpeed').then((v) => { speedSlider.value = v||1.5; speedVal.textContent = v||1.5; });
    speedSlider.addEventListener('input', () => {
      speedVal.textContent = speedSlider.value;
      window.codexAPI.setConfig('movementSpeed', parseFloat(speedSlider.value));
    });

    // 帧速
    const frameDurSlider = this.overlay.querySelector('#settings-framedur');
    const frameDurVal = this.overlay.querySelector('#settings-framedur-val');
    window.codexAPI.getConfig('frameDuration').then((v) => { frameDurSlider.value = v||120; frameDurVal.textContent = v||120; });
    frameDurSlider.addEventListener('input', () => {
      frameDurVal.textContent = frameDurSlider.value;
      window.codexAPI.setConfig('frameDuration', parseInt(frameDurSlider.value));
    });

    // 代理
    const proxyEl = this.overlay.querySelector('#settings-proxy');
    window.codexAPI.getConfig('proxyUrl').then((v) => { if (v) proxyEl.value = v; });
    proxyEl.addEventListener('change', () => { window.codexAPI.setConfig('proxyUrl', proxyEl.value.trim()); });

    // 精灵包
    let petPath = '';
    this.overlay.querySelector('#settings-pick-dir').addEventListener('click', () => {
      window.codexAPI.pickDirectory().then((dir) => {
        if (dir) { petPath = dir; this.overlay.querySelector('#settings-pet-path').textContent = dir; }
      });
    });
    this.overlay.querySelector('#settings-convert').addEventListener('click', () => {
      const btn = this.overlay.querySelector('#settings-convert');
      btn.textContent = '生成中...'; btn.disabled = true;
      window.codexAPI.convertSprite(petPath).then((res) => {
        btn.textContent = '重新生成精灵'; btn.disabled = false;
        alert(res.success ? '精灵生成成功！重启生效。' : '失败：'+(res.error||''));
      }).catch((e) => {
        btn.textContent = '重新生成精灵'; btn.disabled = false;
        alert('出错：'+e.message);
      });
    });

    // 拖动
    const panel = this.overlay.querySelector('#settings-panel-inner');
    const handle = this.overlay.querySelector('#settings-drag-handle');
    handle.style.cursor = 'grab';
    handle.addEventListener('mousedown', (e) => {
      if (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      const rect = panel.getBoundingClientRect();
      this._dragging = true;
      this._dx = e.clientX - rect.left;
      this._dy = e.clientY - rect.top;
      // 记录当前位置并锁定
      panel.style.position = 'fixed';
      panel.style.left = rect.left + 'px';
      panel.style.top = rect.top + 'px';
      panel.style.margin = '0';
      handle.style.cursor = 'grabbing';
      e.preventDefault();
    });
    document.addEventListener('mousemove', (e) => {
      if (!this._dragging) return;
      panel.style.marginLeft = '0';
      panel.style.marginTop = '0';
      panel.style.left = (e.clientX - this._dx) + 'px';
      panel.style.top = (e.clientY - this._dy) + 'px';
    });
    document.addEventListener('mouseup', () => {
      this._dragging = false;
      handle.style.cursor = 'grab';
    });
  }

  show() {
    this.isVisible = true;
    const panel = this.overlay.querySelector('#settings-panel-inner');
    panel.style.left = ''; panel.style.top = ''; // 复位
    this.overlay.style.display = 'flex';
    Interaction.uiVisible = true;
    if (window.codexAPI) window.codexAPI.setIgnoreMouseEvents(false);

    window.codexAPI.hasApiKey().then((hasKey) => {
      const st = this.overlay.querySelector('#settings-key-status');
      if (hasKey) { st.textContent = 'API key 已配置 ✓'; st.style.color = '#2ECC71'; }
      else { st.textContent = '尚未配置 API key'; st.style.color = '#F39C12'; }
    });
  }

  hide() {
    this.isVisible = false;
    this.overlay.style.display = 'none';
    Interaction.uiVisible = false;
    if (window.codexAPI) window.codexAPI.setIgnoreMouseEvents(true, { forward: true });
  }
}

module.exports = SettingsPanel;
