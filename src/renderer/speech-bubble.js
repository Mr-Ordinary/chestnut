/**
 * 栗子的漫画气泡 — 从精灵旁边"啵"地弹出，与精灵联动拖动。
 */

const Interaction = require('./interaction.js');

class SpeechBubble {
  constructor(pet) {
    this.pet = pet;
    this.isVisible = false;
    this.messages = [];
    this.currentStreamText = '';
    this.dismissTimer = null;
    this.dismissDuration = 30000;
    this._showTime = 0;

    // 拖动状态
    this._dragging = false;
    this._dragStartX = 0;
    this._dragStartY = 0;
    this._bubbleStartX = 0;
    this._bubbleStartY = 0;
    this._petStartX = 0;
    this._petStartY = 0;

    this._createDOM();
    this._bindEvents();
  }

  _createDOM() {
    this.bubble = document.createElement('div');
    this.bubble.id = 'speech-bubble';
    this.bubble.style.display = 'none';
    document.body.appendChild(this.bubble);

    // 拖动条
    this.dragHandle = document.createElement('div');
    this.dragHandle.className = 'bubble-drag-handle';
    this.dragHandle.textContent = '✦ 栗子的对话 ✦';
    this.bubble.appendChild(this.dragHandle);

    // 消息区
    this.messageEl = document.createElement('div');
    this.messageEl.className = 'bubble-messages';
    this.bubble.appendChild(this.messageEl);

    // 输入区
    const inputRow = document.createElement('div');
    inputRow.className = 'bubble-input-row';

    this.inputEl = document.createElement('input');
    this.inputEl.type = 'text';
    this.inputEl.placeholder = '和栗子说点什么...';
    this.inputEl.className = 'bubble-input';
    inputRow.appendChild(this.inputEl);

    this.closeBtn = document.createElement('button');
    this.closeBtn.className = 'bubble-btn';
    this.closeBtn.textContent = '✕';
    this.closeBtn.title = '关闭';
    inputRow.appendChild(this.closeBtn);

    this.bubble.appendChild(inputRow);

    // 右下角拖拽手柄（调整尺寸）
    this.resizeHandle = document.createElement('div');
    this.resizeHandle.className = 'bubble-resize-handle';
    this.bubble.appendChild(this.resizeHandle);
  }

  _bindEvents() {
    // Enter 发送
    this.inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && this.inputEl.value.trim()) {
        const text = this.inputEl.value.trim();
        this.inputEl.value = '';
        this._addMessage('user', text);
        this._setThinking();
        if (this._onSendMessage) this._onSendMessage(text);
      }
      e.stopPropagation();
    });

    // 关闭按钮
    this.closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.hide();
      if (this._onDismiss) this._onDismiss();
    });

    // 拖动条 — 栗子和气泡一起拖
    this.resizeHandle.addEventListener('mousedown', (e) => {
      e.stopPropagation(); e.preventDefault();
      this._resizing = true;
      this._resizeStartX = e.clientX; this._resizeStartY = e.clientY;
      const r = this.bubble.getBoundingClientRect();
      this._resizeStartW = r.width; this._resizeStartH = r.height;
    });

    this.dragHandle.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      this._dragging = true;
      this._dragStartX = e.clientX;
      this._dragStartY = e.clientY;
      const r = this.bubble.getBoundingClientRect();
      this._bubbleStartX = r.left;
      this._bubbleStartY = r.top;
      this._petStartX = this.pet.x;
      this._petStartY = this.pet.y;
    });

    // 阻止气泡上的 mousedown 穿透
    this.bubble.addEventListener('mousedown', (e) => {
      e.stopPropagation();
    });

    // 全局 mousemove — 拖动 / 调整大小
    document.addEventListener('mousemove', (e) => {
      if (this._resizing) {
        const dw = e.clientX - this._resizeStartX;
        const dh = e.clientY - this._resizeStartY;
        const w = Math.max(220, this._resizeStartW + dw);
        const h = Math.max(150, this._resizeStartH + dh);
        this.bubble.style.width = w + 'px';
        this.bubble.style.maxHeight = h + 'px';
        return;
      }
      if (!this._dragging) return;
      const dx = e.clientX - this._dragStartX;
      const dy = e.clientY - this._dragStartY;
      this.bubble.style.left = (this._bubbleStartX + dx) + 'px';
      this.bubble.style.top = (this._bubbleStartY + dy) + 'px';
      this.pet.x = this._petStartX + dx;
      this.pet.y = this._petStartY + dy;
    });

    // 全局 mouseup — 结束拖动/调整 / 点击外部关闭
    document.addEventListener('mouseup', (e) => {
      if (this._resizing) {
        this._resizing = false;
        // 保存尺寸
        const r = this.bubble.getBoundingClientRect();
        this._savedWidth = r.width;
        this._savedHeight = r.height;
        return;
      }
      if (this._dragging) {
        this._dragging = false;
        const dx = e.clientX - this._dragStartX;
        const dy = e.clientY - this._dragStartY;
        if (Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
      }
      if (!this.isVisible) return;
      if (Date.now() - this._showTime < 300) return;
      if (!this.bubble.contains(e.target) && !this.pet.isPointInside(e.clientX, e.clientY)) {
        if (this._onDismiss) this._onDismiss();
        this.hide();
      }
    });
  }

  // ═══════════════════════════════════════════════

  show() {
    this.isVisible = true;
    this._showTime = Date.now();
    this.bubble.style.display = 'flex';
    // 恢复已保存的尺寸
    if (this._savedWidth) this.bubble.style.width = this._savedWidth + 'px';
    if (this._savedHeight) this.bubble.style.maxHeight = this._savedHeight + 'px';
    // 漫画弹出动画
    this.bubble.classList.add('bubble-pop');
    setTimeout(() => this.bubble.classList.remove('bubble-pop'), 350);

    Interaction.uiVisible = true;
    if (window.codexAPI) window.codexAPI.setIgnoreMouseEvents(false);
    this._resetDismissTimer();
    this._updatePosition();
    setTimeout(() => {
      this.messageEl.scrollTop = this.messageEl.scrollHeight;
      this.inputEl.focus();
    }, 200);
  }

  /** 加载历史消息到气泡显示 */
  loadMessages(messages) {
    if (!messages || !Array.isArray(messages)) return;
    this.messages = [];
    this.messageEl.innerHTML = '';
    for (const msg of messages) {
      if (msg.role === 'user' || msg.role === 'assistant') {
        const el = document.createElement('div');
        el.className = 'bubble-msg msg-' + msg.role;
        if (msg.role === 'assistant') {
          el.innerHTML = this._markdownToHtml(msg.content);
          this._addCodeCopyBtns(el);
          const btn = this._makeCopyBtn(msg.content);
          el.appendChild(btn);
        } else {
          el.textContent = msg.content;
        }
        this.messageEl.appendChild(el);
        this.messages.push(msg);
      }
    }
    if (this.messageEl.lastChild) {
      this.messageEl.scrollTop = this.messageEl.scrollHeight;
    }
  }

  _makeCopyBtn(text) {
    const btn = document.createElement('button');
    btn.className = 'msg-copy-btn';
    btn.textContent = '';
    btn.title = '复制';
    btn.innerHTML = '<span class="copy-icon"><span></span><span></span></span>';
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      navigator.clipboard.writeText(text).then(() => {
        btn.innerHTML = '✓';
        setTimeout(() => { btn.innerHTML = '<span class="copy-icon"><span></span><span></span></span>'; }, 1500);
      });
    });
    return btn;
  }

  hide() {
    this.isVisible = false;
    this.bubble.style.display = 'none';
    this._clearDismissTimer();
    Interaction.uiVisible = false;
    if (window.codexAPI) window.codexAPI.setIgnoreMouseEvents(true, { forward: true });
  }

  appendStreamChunk(text) {
    this._removeThinking();
    this.currentStreamText += text;
    let last = this.bubble.querySelector('.msg-assistant:last-child');
    if (!last) {
      last = document.createElement('div');
      last.className = 'bubble-msg msg-assistant';
      this.messageEl.appendChild(last);
    }
    last.innerHTML = this._markdownToHtml(this.currentStreamText);
    this._addCodeCopyBtns(last);
    this.messageEl.scrollTop = this.messageEl.scrollHeight;
    this._resetDismissTimer();
  }

  _markdownToHtml(text) {
    let html = text;
    html = html.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) => {
      return '<pre><code>' + code.trim() + '</code></pre>';
    });
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\n/g, '<br>');
    return html;
  }

  /** 给元素中的代码块加复制按钮 */
  _addCodeCopyBtns(el) {
    const pres = el.querySelectorAll('pre');
    pres.forEach(pre => {
      if (pre.querySelector('.code-copy-btn')) return;
      const btn = document.createElement('button');
      btn.className = 'code-copy-btn';
      btn.innerHTML = '<span class="copy-icon"><span></span><span></span></span>';
      btn.title = '复制代码';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const code = pre.querySelector('code')?.textContent || pre.textContent;
        navigator.clipboard.writeText(code).then(() => {
          btn.innerHTML = '✓';
          setTimeout(() => { btn.innerHTML = '<span class="copy-icon"><span></span><span></span></span>'; }, 1500);
        });
      });
      pre.appendChild(btn);
    });
  }

  onStreamComplete() {
    this._removeThinking();
    if (this.currentStreamText) {
      this._addMessage('assistant', this.currentStreamText, true);
      // 给最后一条 assistant 消息加复制按钮
      const lastMsg = this.bubble.querySelector('.msg-assistant:last-child');
      if (lastMsg && !lastMsg.querySelector('.msg-copy-btn')) {
        lastMsg.appendChild(this._makeCopyBtn(this.currentStreamText));
      }
    }
    this.currentStreamText = '';
    this._resetDismissTimer();
  }

  showError(msg) {
    this._removeThinking();
    this._addMessage('system', '错误：' + msg);
    this._resetDismissTimer();
  }

  onSendMessage(cb) { this._onSendMessage = cb; }
  onDismiss(cb) { this._onDismiss = cb; }

  /** 提醒模式：显示消息 + "知道了"按钮 */
  showReminder(msg, onConfirm) {
    this.isVisible = true;
    this._showTime = Date.now();
    this.bubble.style.display = 'flex';
    this.messageEl.innerHTML = '<div class="bubble-msg msg-assistant" style="font-size:13px;text-align:center;">' + msg + '</div>';
    // 替换输入区为确认按钮
    const inputRow = this.bubble.querySelector('.bubble-input-row');
    inputRow.innerHTML = '<button class="btn-primary" id="reminder-ok" style="width:100%;">知道了 👍</button>';
    inputRow.querySelector('#reminder-ok').addEventListener('click', () => {
      this.hide();
      if (onConfirm) onConfirm();
    });
    Interaction.uiVisible = true;
    if (window.codexAPI) window.codexAPI.setIgnoreMouseEvents(false);
    this._updatePosition();
  }

  setPetName(name) {
    this.dragHandle.textContent = '✦ ' + name + '的对话 ✦';
  }

  // ═══════════════════════════════════════════════

  _addMessage(role, text, skipDOM) {
    this.messages.push({ role, text });
    if (this.messages.length > 50) this.messages.shift();
    if (!skipDOM) {
      const el = document.createElement('div');
      el.className = 'bubble-msg msg-' + role;
      el.innerHTML = (role === 'assistant') ? this._markdownToHtml(text) : text;
      this.messageEl.appendChild(el);
      this.messageEl.scrollTop = this.messageEl.scrollHeight;
    }
  }

  _setThinking() {
    const el = document.createElement('div');
    el.className = 'bubble-msg msg-thinking';
    el.innerHTML = '<span class="dot-pulse"></span>';
    this.messageEl.appendChild(el);
    this.messageEl.scrollTop = this.messageEl.scrollHeight;
  }

  _removeThinking() {
    const t = this.bubble.querySelector('.msg-thinking');
    if (t) t.remove();
  }

  _resetDismissTimer() {
    this._clearDismissTimer();
    this.dismissTimer = setTimeout(() => {
      if (this._onDismiss) this._onDismiss();
      this.hide();
    }, this.dismissDuration);
  }

  _clearDismissTimer() {
    if (this.dismissTimer) { clearTimeout(this.dismissTimer); this.dismissTimer = null; }
  }

  _updatePosition() {
    if (!this.isVisible || this._dragging) return;
    const petRight = this.pet.x + this.pet.width;
    const petTop = this.pet.y;
    const bubbleW = 260;
    const gap = 14; // 气泡与精灵的间距

    // 默认放在精灵右上方，如果屏幕不够就放左上方
    let left = petRight + gap;
    if (left + bubbleW > window.innerWidth - 10) {
      left = this.pet.x - bubbleW - gap;
    }
    // 如果左边也不够，放正上方
    if (left < 10) {
      left = Math.max(10, this.pet.x + this.pet.width / 2 - bubbleW / 2);
    }

    const top = Math.max(10, petTop - 20);
    this.bubble.style.left = left + 'px';
    this.bubble.style.top = top + 'px';

    // 尾巴方向：气泡在右边 → 尾巴指向左（指向精灵）
    const tailSide = left > this.pet.x ? 'left' : 'right';
    this.bubble.classList.remove('tail-left', 'tail-right');
    this.bubble.classList.add('tail-' + tailSide);
  }

  updatePosition() {
    this._updatePosition();
  }
}

module.exports = SpeechBubble;
