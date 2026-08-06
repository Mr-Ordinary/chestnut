/**
 * 行为状态机 — 按精灵表9行触发：
 * IDLE(idle) | WALK_R(running-right) | WALK_L(running-left) |
 * CHAT(waving,单击一次) | HAPPY(jumping,回答完成) |
 * SLEEP(failed,5分钟无点击) | WAITING(waiting,对话框无输入) |
 * THINKING(review,思考中) | DRAG
 */

class BehaviorFSM {
  constructor(pet, animEngine, movementEngine) {
    this.pet = pet;
    this.anim = animEngine;
    this.move = movementEngine;
    this.state = 'IDLE';

    // 计时器
    this.idleTimer = 0;
    this.idleDuration = 3000 + Math.random() * 5000;
    this.inactiveTimer = 0;
    this.sleepThreshold = 300000; // 5分钟
    this.sitTimer = 0;
    this.sitDuration = 10000 + Math.random() * 20000;

    // 回调
    this.onChatRequest = null;   // 点击 → 播放waving
    this.onChatDismiss = null;   // 关闭对话框
    this.onStateChange = null;
    this.onThinkingStart = null; // 用户提问 → THINKING
    this.onThinkingEnd = null;   // 思考结束 → HAPPY
  }

  start() {
    this.state = 'IDLE';
    this._enterState('IDLE');
  }

  send(event) {
    const prev = this.state;
    const next = this._transition(event);
    if (next && next !== prev) {
      this._exitState(prev, next);
      this.state = next;
      this._enterState(next);
      if (this.onStateChange) this.onStateChange(prev, next);
    }
  }

  update(dt) {
    // 无点击计时器（只在 SLEEP 状态外计时，click 时清零）
    if (this.state !== 'SLEEP') this.inactiveTimer += dt;
    if (this.inactiveTimer >= this.sleepThreshold && this.state !== 'SLEEP') {
      this.send('inactive');
      return;
    }

    switch (this.state) {
      case 'IDLE':
      case 'WAITING':
        if (!window._roamingEnabled) break;
        this.idleTimer += dt;
        if (this.idleTimer >= this.idleDuration) {
          this.move.pickRandomDestination();
          this.send(this.move.targetX >= this.pet.x ? 'wander_right' : 'wander_left');
        }
        break;

      case 'WALK_R':
      case 'WALK_L': {
        const r = this.move.update(dt);
        if (r === 'ARRIVED') this.send('arrived');
        break;
      }

      case 'SLEEP':
        break;

      case 'THINKING':
      case 'CHAT':
      case 'HAPPY':
      case 'DRAG':
        break;
    }
  }

  // ═══════════════════════════════════════════════
  _transition(event) {
    const s = this.state;
    switch (event) {
      // 漫游（方向已在 update 中根据 targetX 决定）
      case 'wander_right': return s === 'IDLE' ? 'WALK_R' : null;
      case 'wander_left':  return s === 'IDLE' ? 'WALK_L' : null;
      case 'arrived':
        return (s === 'WALK_R' || s === 'WALK_L') ? 'IDLE' : null;
      case 'sit_down': return s === 'IDLE' ? 'WAITING' : null;

      // 点击 → waving (一次)
      case 'click':
        this.inactiveTimer = 0; // 重置休眠计时器
        if (s === 'SLEEP') return 'IDLE';  // 睡眠中点击 → 醒来
        if (s === 'CHAT' || s === 'THINKING' || s === 'WAITING') return null;
        return 'CHAT';

      // 睡眠 — 任何状态5分钟无点击都触发
      case 'inactive': return s !== 'SLEEP' ? 'SLEEP' : null;
      case 'wake_up':  return s === 'SLEEP' ? 'IDLE' : null;

      // 对话框
      case 'chat_open':  return s === 'CHAT' ? 'WAITING' : null;
      case 'chat_done':  return (s === 'WAITING' || s === 'CHAT' || s === 'THINKING' || s === 'HAPPY') ? 'IDLE' : null;

      // 思考 → 回答完成
      case 'thinking':   return s === 'WAITING' ? 'THINKING' : null;
      case 'stream_done':return s === 'THINKING' ? 'HAPPY' : null;
      case 'happy_done': return s === 'HAPPY' ? (this._bubbleOpen ? 'WAITING' : 'IDLE') : null;

      // 拖拽
      case 'drag_start': return s !== 'DRAG' ? 'DRAG' : null;
      case 'drag_end':   return s === 'DRAG' ? 'IDLE' : null;

      default: return null;
    }
  }

  // ═══════════════════════════════════════════════
  _enterState(state) {
    this.pet.state = state;
    // 只有 SLEEP→IDLE (点击唤醒) 才清零休眠计时器
    // 其他自动状态切换不清零

    switch (state) {
      case 'IDLE':
        this.anim.setState('IDLE');
        this.idleTimer = 0;
        this.idleDuration = 3000 + Math.random() * 5000;
        break;
      case 'WALK_R':
      case 'WALK_L':
        this.anim.setState(state);
        // 目标已在 IDLE update 中设定，不要重新选
        break;
      case 'CHAT':
        // 立即打开对话框 + 同时播放 waving
        this.anim.setState('CHAT');
        if (this.onChatRequest) this.onChatRequest();
        this._bubbleOpen = true;
        this.anim.onAnimationComplete(() => {
          this.send('chat_open');
        });
        break;
      case 'WAITING':
        this.anim.setState('WAITING');
        this._bubbleOpen = true;
        this.idleTimer = 0;
        this.idleDuration = 3000 + Math.random() * 5000;
        break;
      case 'THINKING':
        this.anim.setState('THINKING');
        break;
      case 'HAPPY':
        this.anim.setState('HAPPY');
        this.anim.onAnimationComplete(() => {
          this._bubbleOpen = false;
          this.send('happy_done');
        });
        break;
      case 'SLEEP':
        this.anim.setState('SLEEP');
        break;
      case 'DRAG':
        this.anim.setState('IDLE');
        break;
    }
  }

  _exitState(state, nextState) {
    switch (state) {
      case 'WALK_R': case 'WALK_L':
        this.pet.vx = 0; this.pet.vy = 0;
        break;
      case 'WAITING':
      case 'CHAT':
        // 只有离开聊天流程（回到 IDLE）才关闭气泡
        if (nextState === 'IDLE' || nextState === 'DRAG') {
          if (this.onChatDismiss) this.onChatDismiss();
          this._bubbleOpen = false;
        }
        break;
    }
  }
}

module.exports = BehaviorFSM;
