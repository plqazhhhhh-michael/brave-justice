// 統一掌機輸入系統：虛擬大十字鍵（支援滑指換向）、取消／確定按鈕、以及鍵盤對應

const KEY_MAP = {
  ArrowUp: 'UP',
  KeyW: 'UP',
  ArrowDown: 'DOWN',
  KeyS: 'DOWN',
  ArrowLeft: 'LEFT',
  KeyA: 'LEFT',
  ArrowRight: 'RIGHT',
  KeyD: 'RIGHT',
  Enter: 'CONFIRM',
  Space: 'CONFIRM',
  KeyZ: 'CONFIRM',
  KeyJ: 'CONFIRM',
  Escape: 'CANCEL',
  Backspace: 'CANCEL',
  KeyX: 'CANCEL',
  KeyK: 'CANCEL',
};

const KEY_LABELS = {
  UP: '▲ 上',
  DOWN: '▼ 下',
  LEFT: '◀ 左',
  RIGHT: '▶ 右',
  CONFIRM: 'A 確定',
  CANCEL: 'B 取消',
};

export class InputController {
  constructor(onCommand) {
    this.onCommand = onCommand;
    this.activePointers = new Map();
    this.repeatTimer = null;
    this.repeatTimeout = null;
    this.readoutEl = document.getElementById('input-readout');
    this.buttons = Array.from(document.querySelectorAll('[data-key]'));
    this.dpadEl = document.getElementById('dpad');

    this._bindTouchControls();
    this._bindKeyboard();
  }

  _emit(key) {
    if (this.readoutEl) {
      this.readoutEl.textContent = KEY_LABELS[key] || key;
    }
    if (navigator.vibrate) {
      try {
        navigator.vibrate(10);
      } catch (_) {}
    }
    this.onCommand(key);
  }

  _setVisualPressed(key, pressed) {
    for (const btn of this.buttons) {
      if (btn.dataset.key === key) {
        btn.classList.toggle('is-pressed', pressed);
      }
    }
  }

  _clearRepeat() {
    if (this.repeatTimeout) {
      clearTimeout(this.repeatTimeout);
      this.repeatTimeout = null;
    }
    if (this.repeatTimer) {
      clearInterval(this.repeatTimer);
      this.repeatTimer = null;
    }
  }

  _startRepeat(key) {
    this._clearRepeat();
    if (!['UP', 'DOWN', 'LEFT', 'RIGHT'].includes(key)) return;
    this.repeatTimeout = setTimeout(() => {
      this.repeatTimer = setInterval(() => this._emit(key), 130);
    }, 320);
  }

  _resolveDpadDirection(clientX, clientY) {
    if (!this.dpadEl) return null;
    const rect = this.dpadEl.getBoundingClientRect();
    const dx = clientX - (rect.left + rect.width / 2);
    const dy = clientY - (rect.top + rect.height / 2);
    if (Math.hypot(dx, dy) < rect.width * 0.1) return null;
    if (Math.abs(dx) > Math.abs(dy)) {
      return dx > 0 ? 'RIGHT' : 'LEFT';
    }
    return dy > 0 ? 'DOWN' : 'UP';
  }

  _bindTouchControls() {
    // 大十字鍵支援單指按住並滑動換向
    if (this.dpadEl) {
      this.dpadEl.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.dpadEl.setPointerCapture(e.pointerId);
        const dir = this._resolveDpadDirection(e.clientX, e.clientY);
        if (!dir) return;
        this.activePointers.set(e.pointerId, dir);
        this._setVisualPressed(dir, true);
        this._emit(dir);
        this._startRepeat(dir);
      });

      this.dpadEl.addEventListener('pointermove', (e) => {
        if (!this.activePointers.has(e.pointerId)) return;
        const prev = this.activePointers.get(e.pointerId);
        const next = this._resolveDpadDirection(e.clientX, e.clientY);
        if (next && next !== prev) {
          this._setVisualPressed(prev, false);
          this.activePointers.set(e.pointerId, next);
          this._setVisualPressed(next, true);
          this._emit(next);
          this._startRepeat(next);
        }
      });

      const endDpad = (e) => {
        const prev = this.activePointers.get(e.pointerId);
        if (!prev) return;
        this._setVisualPressed(prev, false);
        this.activePointers.delete(e.pointerId);
        this._clearRepeat();
      };

      this.dpadEl.addEventListener('pointerup', endDpad);
      this.dpadEl.addEventListener('pointercancel', endDpad);
    }

    // 右側「取消」「確定」主按鍵
    for (const btn of document.querySelectorAll('.action-btn')) {
      const key = btn.dataset.key;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        btn.setPointerCapture(e.pointerId);
        this._setVisualPressed(key, true);
        this._emit(key);
      });
      const release = () => this._setVisualPressed(key, false);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
    }
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      const mapped = KEY_MAP[e.code];
      if (!mapped) return;
      e.preventDefault();
      this._setVisualPressed(mapped, true);
      this._emit(mapped);
    });
    window.addEventListener('keyup', (e) => {
      const mapped = KEY_MAP[e.code];
      if (!mapped) return;
      this._setVisualPressed(mapped, false);
    });
  }
}
