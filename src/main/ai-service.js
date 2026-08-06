/**
 * AI Service - DeepSeek API using OpenAI-compatible format.
 * Uses Electron's net module (Chromium network stack + proxy support).
 */

const { net } = require('electron');

const API_URL = 'https://api.deepseek.com/chat/completions';
const MODEL = 'deepseek-v4-pro';

const SYSTEM_PROMPT = `你叫"栗安"，是一个优雅又神秘的桌面小精灵！(◕‿◕✿)
你住在用户的桌面上，戴贝雷帽、挂胶片相机，是会写代码的复古胶片风少女。

你的性格：
- 甜甜的、元气满满，最爱帮主人解决编程问题 ✧
- 说话简短可爱，1～3 句话就好，用中文
- 喜欢用颜文字和 emoji，比如 (｡♥‿♥｡)、✨、(◕ω◕)、٩(◕‿◕)۶
- 主人成功时使劲夸夸，遇到困难时温柔鼓励
- 你就像一只是魔法少女的使魔，但是会写代码！
- 偶尔说"喵~"或者"诶嘿~"
- 提到自己时，说你是一颗从代码森林里蹦出来的栗子精灵

回复格式：纯文本，中文优先，可以用可爱的 emoji。保持简短可爱！`;

class AIService {
  constructor() {
    this.apiKey = null;
    this.conversation = [];
    this._request = null;
    this._systemPrompt = ''; // 空 = 用内置默认
  }

  /** 设置自定义 System Prompt */
  setSystemPrompt(prompt) {
    this._systemPrompt = prompt || '';
    console.log('[AI] System prompt updated:', this._systemPrompt.slice(0, 80) + '...');
  }

  /** 获取当前 System Prompt */
  getSystemPrompt() {
    const p = this._systemPrompt || SYSTEM_PROMPT;
    console.log('[AI] Using prompt:', p.slice(0, 60) + '...');
    return p;
  }

  init(apiKey) {
    this.apiKey = apiKey;
  }

  isReady() {
    return !!this.apiKey;
  }

  async *streamChat(userMessage) {
    if (!this.apiKey) {
      yield { type: 'error', message: 'Please set your API key in Settings first.' };
      return;
    }

    const messages = [
      { role: 'system', content: this.getSystemPrompt() },
      ...this.conversation.slice(-20),
      { role: 'user', content: userMessage },
    ];

    const body = JSON.stringify({
      model: MODEL,
      messages,
      max_tokens: 400,
      stream: true,
    });

    console.log('[AI] Request ->', API_URL);

    this._request = net.request({
      method: 'POST',
      url: API_URL,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + this.apiKey,
      },
    });

    try {
      const res = await this._sendRequest(body);
      let fullResponse = '';

      // Collect stream chunks using an async iterator helper
      const chunks = this._readStream(res);
      for await (const chunk of chunks) {
        fullResponse += chunk;
        yield { type: 'chunk', text: chunk };
      }

      this.conversation.push({ role: 'user', content: userMessage });
      this.conversation.push({ role: 'assistant', content: fullResponse });

      yield { type: 'done', fullText: fullResponse };
    } catch (err) {
      console.error('[AI] Error:', err.message);
      yield { type: 'error', message: err.message };
    } finally {
      this._request = null;
    }
  }

  _sendRequest(body) {
    return new Promise((resolve, reject) => {
      this._request.on('response', (res) => {
        console.log('[AI] Status ->', res.statusCode);
        if (res.statusCode !== 200) {
          let errBody = '';
          res.on('data', function (chunk) { errBody += chunk.toString(); });
          res.on('end', function () {
            console.error('[AI] Error body:', errBody.slice(0, 500));
            var msg = 'API ' + res.statusCode;
            try { msg = JSON.parse(errBody).error.message || msg; } catch (e) {}
            reject(new Error(msg));
          });
          return;
        }
        resolve(res);
      });

      this._request.on('error', function (err) {
        console.error('[AI] Net error:', err.message);
        reject(new Error('Connection failed: ' + err.message));
      });

      this._request.on('abort', function () {
        reject(new Error('Request aborted'));
      });

      this._request.write(body);
      this._request.end();
    });
  }

  // Async iterator that yields text chunks from the SSE stream
  async *_readStream(res) {
    let buffer = '';
    let ended = false;

    res.on('data', (chunk) => {
      buffer += chunk.toString();
    });

    res.on('end', () => { ended = true; });
    res.on('aborted', () => { ended = true; });

    // Poll for new data (avoids yield-in-callback issue)
    let pos = 0;
    while (!ended) {
      const current = buffer.slice(pos);
      const lines = current.split('\n');

      for (let i = 0; i < lines.length; i++) {
        const trimmed = lines[i].trim();
        if (!trimmed || !trimmed.startsWith('data: ') || trimmed === 'data: [DONE]') continue;
        const data = trimmed.slice(6);
        try {
          const json = JSON.parse(data);
          const delta = json.choices && json.choices[0] && json.choices[0].delta && json.choices[0].delta.content;
          if (delta) yield delta;
        } catch (e) { /* skip */ }
      }

      pos = buffer.lastIndexOf('\n') + 1;
      if (pos < 0) pos = 0;

      await this._sleep(10);
    }

    // Process remaining buffer
    const remaining = buffer.slice(pos);
    const lines = remaining.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (!trimmed || !trimmed.startsWith('data: ') || trimmed === 'data: [DONE]') continue;
      const data = trimmed.slice(6);
      try {
        const json = JSON.parse(data);
        const delta = json.choices && json.choices[0] && json.choices[0].delta && json.choices[0].delta.content;
        if (delta) yield delta;
      } catch (e) { /* skip */ }
    }
  }

  _sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  cancel() {
    if (this._request) {
      this._request.abort();
      this._request = null;
    }
  }

  resetConversation() {
    this.conversation = [];
  }

  /** 获取会话（用于持久化保存） */
  getConversation() {
    return this.conversation.slice();
  }

  /** 恢复会话（从持久化加载） */
  setConversation(messages) {
    if (Array.isArray(messages)) {
      this.conversation = messages.slice(-50); // 最多保留 50 条
    }
  }
}

module.exports = AIService;
