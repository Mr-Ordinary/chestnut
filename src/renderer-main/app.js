// ══════════════════════════════════════════════════════
//  主控制窗口
// ══════════════════════════════════════════════════════

const api = window.codexAPI;

// ── Toast 提示 ──
function showToast(msg) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = msg;
  document.body.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 2500);
}

// ── 首页：精灵预览 ──
(async function loadPreview() {
  try {
    const dataPath = await api.getUserDataPath();
    const fs = require('fs');
    const path = require('path');
    // Try userData first, then assets
    let spritePath = path.join(dataPath, 'sprites', 'current', 'sprite.png');
    if (!fs.existsSync(spritePath)) {
      spritePath = path.join(__dirname, '..', 'assets', 'sprites', 'current', 'sprite.png');
    }
    if (!fs.existsSync(spritePath)) {
      spritePath = path.join(__dirname, '..', '..', 'assets', 'sprites', 'current', 'sprite.png');
    }
    if (fs.existsSync(spritePath)) {
      const img = new Image();
      img.onload = () => {
        const canvas = document.getElementById('preview-canvas');
        const ctx = canvas.getContext('2d');
        // Draw first idle frame (0, 0)
        ctx.drawImage(img, 0, 0, 192, 208, 0, 10, 180, 195);
      };
      img.src = 'file:///' + spritePath.replace(/\\/g, '/');
    }
  } catch(e) { /* no preview */ }
})();

// ── API 状态 ──
api.hasApiKey().then(has => {
  const st = document.getElementById('status-api');
  st.textContent = '🔑 API: ' + (has ? '已配置 ✓' : '未配置');
  st.style.color = has ? '#5A9E97' : '#F39C12';
}).catch(() => {
  document.getElementById('status-api').textContent = '🔑 API: 未知';
});

// ── 导航 ──
document.querySelectorAll('.nav-tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('page-' + btn.dataset.page).classList.add('active');
    if (btn.dataset.page === 'chat') loadChatHistory();
  });
});

// ── 显示/隐藏精灵 ──
document.getElementById('btn-toggle-pet').addEventListener('click', () => {
  api.togglePet();
});

// ── 确认框 ──
function showConfirm(msg, cb) {
  const ov = document.createElement('div');
  ov.className = 'confirm-overlay';
  ov.innerHTML = `<div class="confirm-box"><p>${msg}</p>
    <button class="btn-primary" id="cf-ok">确认</button>
    <button class="btn" id="cf-cancel">取消</button></div>`;
  document.body.appendChild(ov);
  ov.querySelector('#cf-ok').onclick = () => { ov.remove(); cb(true); };
  ov.querySelector('#cf-cancel').onclick = () => { ov.remove(); cb(false); };
}

// ═══════════════════════════════════════════
//  对话
// ═══════════════════════════════════════════

document.getElementById('btn-new-session').addEventListener('click', () => {
  showConfirm('开启新会话将清空当前对话历史，确认？', (ok) => {
    if (ok) {
      api.cancelChat();
      api.newSession().then(() => {
        document.getElementById('chat-messages').innerHTML = '<div class="chat-empty">新会话已开启 💬</div>';
      });
    }
  });
});

document.getElementById('chat-send').addEventListener('click', sendChat);
document.getElementById('chat-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendChat();
});

function sendChat() {
  const input = document.getElementById('chat-input');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  addChatMsg('user', text);
  // 显示思考中
  const el = document.getElementById('chat-messages');
  el.querySelector('.chat-empty')?.remove();
  const think = document.createElement('div');
  think.className = 'chat-msg assistant thinking';
  think.id = 'chat-thinking';
  think.innerHTML = '<span class="dot-pulse"></span>';
  el.appendChild(think);
  el.scrollTop = el.scrollHeight;
  api.sendMessage(text);
}

function addChatMsg(role, text) {
  const el = document.getElementById('chat-messages');
  el.querySelector('.chat-empty')?.remove();
  const div = document.createElement('div');
  div.className = 'chat-msg ' + role;
  div.innerHTML = text.replace(/\n/g, '<br>');
  el.appendChild(div);
  el.scrollTop = el.scrollHeight;
}

function loadChatHistory() {
  api.getChatHistory().then(messages => {
    const el = document.getElementById('chat-messages');
    if (!messages || messages.length === 0) {
      el.innerHTML = '<div class="chat-empty">点击桌面精灵开始聊天 💬</div>';
      return;
    }
    el.innerHTML = messages.filter(m => m.role === 'user' || m.role === 'assistant')
      .map(m => {
        let c = m.content;
        c = c.replace(/```(\w*)\n?([\s\S]*?)```/g, '<pre><code>$2</code></pre>');
        c = c.replace(/`([^`]+)`/g, '<code>$1</code>');
        c = c.replace(/\n/g, '<br>');
        return `<div class="chat-msg ${m.role}">${c}</div>`;
      }).join('');
    el.scrollTop = el.scrollHeight;
  });
}

// Listen for stream chunks to update chat page
let streamBuf = '';
api.onStreamChunk((chunk) => {
  // 移除思考指示器
  const thinkEl = document.getElementById('chat-thinking');
  if (thinkEl) thinkEl.remove();
  streamBuf += chunk;
  const el = document.getElementById('chat-messages');
  el.querySelector('.chat-empty')?.remove();
  let last = el.querySelector('.chat-msg.assistant:last-child');
  if (!last || last.dataset.done === '1') {
    last = document.createElement('div');
    last.className = 'chat-msg assistant';
    last.dataset.done = '0';
    el.appendChild(last);
    streamBuf = chunk;
  }
  last.innerHTML = streamBuf.replace(/\n/g, '<br>');
  el.scrollTop = el.scrollHeight;
});
api.onStreamDone(() => {
  const last = document.getElementById('chat-messages')?.querySelector('.chat-msg.assistant:last-child');
  if (last) last.dataset.done = '1';
  streamBuf = '';
});

// ═══════════════════════════════════════════
//  系统设置
// ═══════════════════════════════════════════

api.hasApiKey().then(has => {
  const st = document.getElementById('set-key-status');
  st.textContent = has ? '已配置 ✓' : '未配置';
  st.style.color = has ? '#5A9E97' : '#F39C12';
});
document.getElementById('set-save-key').addEventListener('click', () => {
  const key = document.getElementById('set-apikey').value.trim();
  if (!key) return;
  api.setApiKey(key).then(r => {
    document.getElementById('set-key-status').textContent = r.success ? '已保存 ✓' : '错误';
    document.getElementById('set-apikey').value = '';
  });
});
document.getElementById('set-clear-key').addEventListener('click', () => {
  api.clearApiKey();
  document.getElementById('set-key-status').textContent = '已清除';
});

api.getConfig('proxyUrl').then(v => { if (v) document.getElementById('set-proxy').value = v; });
document.getElementById('set-proxy').addEventListener('change', function() {
  api.setConfig('proxyUrl', this.value.trim());
});

// ═══════════════════════════════════════════
//  精灵设置
// ═══════════════════════════════════════════

api.getConfig('systemPrompt').then(v => { if (v) document.getElementById('set-prompt').value = v; });
document.getElementById('set-save-prompt').addEventListener('click', () => {
  const val = document.getElementById('set-prompt').value.trim();
  if (!val) return;
  api.setConfig('systemPrompt', val);
  api.updateSystemPrompt(val).then(() => api.newSession());
  document.getElementById('set-prompt-status').textContent = '已保存 ✓';
});

api.getConfig('frameDuration').then(v => {
  document.getElementById('set-framedur').value = v || 120;
  document.getElementById('set-framedur-val').textContent = v || 120;
});
document.getElementById('set-framedur').addEventListener('input', function() {
  document.getElementById('set-framedur-val').textContent = this.value;
  api.setConfig('frameDuration', parseInt(this.value));
});

api.getConfig('roamingEnabled').then(v => {
  document.getElementById('set-roaming').checked = v !== false;
});
document.getElementById('set-roaming').addEventListener('change', function() {
  window._roamingEnabled = this.checked;
  api.setConfig('roamingEnabled', this.checked);
});

api.getConfig('movementSpeed').then(v => {
  document.getElementById('set-speed').value = v || 1.5;
  document.getElementById('set-speed-val').textContent = v || 1.5;
});
document.getElementById('set-speed').addEventListener('input', function() {
  document.getElementById('set-speed-val').textContent = this.value;
  api.setConfig('movementSpeed', parseFloat(this.value));
});

let petPath = '';
document.getElementById('set-pick-dir').addEventListener('click', () => {
  api.pickDirectory().then(dir => {
    if (dir) { petPath = dir; document.getElementById('set-pet-path').textContent = dir; }
  });
});
// petdex.dev 一键安装
document.getElementById('set-petdex-install').addEventListener('click', () => {
  const url = document.getElementById('set-petdex-url').value.trim();
  if (!url) return;
  const btn = document.getElementById('set-petdex-install');
  btn.textContent = '下载中...'; btn.disabled = true;
  api.installPetdex(url).then(r => {
    btn.textContent = '安装'; btn.disabled = false;
    if (r.success) {
      showToast('下载成功！请点击下方"重新生成精灵" ✨');
    } else {
      showToast('下载失败：' + (r.error || ''));
    }
  });
});

document.getElementById('set-convert').addEventListener('click', () => {
  const btn = document.getElementById('set-convert');
  btn.textContent = '生成中...'; btn.disabled = true;
  api.convertSprite(petPath).then(r => {
    btn.textContent = '重新生成精灵'; btn.disabled = false;
    showToast(r.success ? '精灵生成成功！重启后生效 ✨' : '生成失败：' + (r.error || ''));
  });
});

// ═══════════════════════════════════════════
//  定时提醒
// ═══════════════════════════════════════════

function renderReminders() {
  api.getReminders().then(list => {
    // 循环提醒
    const repeat = list.filter(r => r.type !== 'once');
    const el = document.getElementById('reminder-list');
    if (repeat.length === 0) {
      el.innerHTML = '<p class="hint">暂无循环提醒</p>';
    } else {
      el.innerHTML = repeat.map((r, i) => {
        const idx = list.indexOf(r);
        return `<div class="reminder-row">
          <label><input type="checkbox" data-idx="${idx}" class="rem-enable" ${r.enabled ? 'checked' : ''}></label>
          <span class="rem-msg">${r.msg}</span>
          <span class="rem-interval">每 ${r.interval} 分钟</span>
          <button data-idx="${idx}" class="rem-del">✕</button>
        </div>`;
      }).join('');
    }

    // 定时提醒
    const once = list.filter(r => r.type === 'once');
    const oel = document.getElementById('once-list');
    if (once.length === 0) {
      oel.innerHTML = '<p class="hint">暂无定时提醒</p>';
    } else {
      oel.innerHTML = once.map((r, i) => {
        const idx = list.indexOf(r);
        const d = new Date(r.triggerAt);
        const ds = d.getFullYear()+'/'+(d.getMonth()+1)+'/'+d.getDate()+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
        return `<div class="reminder-row">
          <label><input type="checkbox" data-idx="${idx}" class="rem-enable" ${r.enabled ? 'checked' : ''}></label>
          <span class="rem-msg">${r.msg}</span>
          <span class="rem-interval">${ds}</span>
          <button data-idx="${idx}" class="rem-del">✕</button>
        </div>`;
      }).join('');
    }

    // 绑定事件
    document.querySelectorAll('.rem-enable').forEach(cb => {
      cb.onchange = function() {
        list[this.dataset.idx].enabled = this.checked;
        api.saveReminders(list);
      };
    });
    document.querySelectorAll('.rem-del').forEach(btn => {
      btn.onclick = function() {
        list.splice(this.dataset.idx, 1);
        api.saveReminders(list).then(renderReminders);
      };
    });
  });
}

// 添加循环提醒
document.getElementById('reminder-add').addEventListener('click', () => {
  const msg = document.getElementById('reminder-msg').value.trim();
  const interval = parseInt(document.getElementById('reminder-interval').value) || 60;
  if (!msg) return;
  api.getReminders().then(list => {
    list.push({ type:'repeat', msg, interval, enabled:true, lastTrigger:0 });
    api.saveReminders(list).then(() => {
      document.getElementById('reminder-msg').value = '';
      renderReminders();
    });
  });
});

// 添加定时提醒
document.getElementById('once-add').addEventListener('click', () => {
  const msg = document.getElementById('once-msg').value.trim();
  const timeVal = document.getElementById('once-time').value;
  if (!msg || !timeVal) return;
  const triggerAt = new Date(timeVal).getTime();
  if (triggerAt <= Date.now()) { showToast('提醒时间必须在将来！'); return; }
  api.getReminders().then(list => {
    list.push({ type:'once', msg, triggerAt, enabled:true, triggered:false });
    api.saveReminders(list).then(() => {
      document.getElementById('once-msg').value = '';
      document.getElementById('once-time').value = '';
      renderReminders();
    });
  });
});

// 切换到提醒页时刷新
document.querySelector('[data-page="more"]').addEventListener('click', () => setTimeout(renderReminders, 100));
