const HANDLED_CODES = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp',
  'Space', 'KeyX', 'KeyZ', 'KeyC', 'ShiftLeft', 'KeyP', 'Escape',
]);

class KeyboardInput {
  constructor(game, options = {}) {
    this.game = game;
    this.das = options.das ?? 170;
    this.arr = options.arr ?? 40;
    this.softDropInterval = options.softDropInterval ?? 30;
    this.onPauseToggle = null;

    this.left = { held: false, dasTimer: 0, arrTimer: 0, dasTriggered: false };
    this.right = { held: false, dasTimer: 0, arrTimer: 0, dasTriggered: false };
    this.down = { held: false, timer: 0 };

    this._handleKeyDown = this._handleKeyDown.bind(this);
    this._handleKeyUp = this._handleKeyUp.bind(this);
  }

  attach() {
    window.addEventListener('keydown', this._handleKeyDown);
    window.addEventListener('keyup', this._handleKeyUp);
  }

  detach() {
    window.removeEventListener('keydown', this._handleKeyDown);
    window.removeEventListener('keyup', this._handleKeyUp);
  }

  _handleKeyDown(e) {
    if (HANDLED_CODES.has(e.code)) e.preventDefault();

    switch (e.code) {
      case 'ArrowLeft':
        if (!e.repeat) {
          this.game.moveLeft();
          this.left = { held: true, dasTimer: 0, arrTimer: 0, dasTriggered: false };
        }
        break;
      case 'ArrowRight':
        if (!e.repeat) {
          this.game.moveRight();
          this.right = { held: true, dasTimer: 0, arrTimer: 0, dasTriggered: false };
        }
        break;
      case 'ArrowDown':
        if (!e.repeat) {
          this.down.held = true;
          this.down.timer = 0;
          this.game.softDrop();
        }
        break;
      case 'ArrowUp':
      case 'KeyX':
        if (!e.repeat) this.game.rotateCW();
        break;
      case 'KeyZ':
        if (!e.repeat) this.game.rotateCCW();
        break;
      case 'Space':
        if (!e.repeat) this.game.hardDrop();
        break;
      case 'KeyC':
      case 'ShiftLeft':
        if (!e.repeat) this.game.holdPiece();
        break;
      case 'KeyP':
      case 'Escape':
        if (!e.repeat) this.onPauseToggle?.();
        break;
    }
  }

  _handleKeyUp(e) {
    switch (e.code) {
      case 'ArrowLeft': this.left.held = false; break;
      case 'ArrowRight': this.right.held = false; break;
      case 'ArrowDown': this.down.held = false; break;
    }
  }

  update(dtMs) {
    if (this.left.held && !this.right.held) {
      this._updateDas(this.left, dtMs, () => this.game.moveLeft());
    }
    if (this.right.held && !this.left.held) {
      this._updateDas(this.right, dtMs, () => this.game.moveRight());
    }
    if (this.down.held) {
      this.down.timer += dtMs;
      while (this.down.timer >= this.softDropInterval) {
        this.down.timer -= this.softDropInterval;
        this.game.softDrop();
      }
    }
  }

  _updateDas(state, dtMs, action) {
    if (!state.dasTriggered) {
      state.dasTimer += dtMs;
      if (state.dasTimer >= this.das) {
        state.dasTriggered = true;
        state.arrTimer = 0;
        action();
      }
    } else {
      state.arrTimer += dtMs;
      while (state.arrTimer >= this.arr) {
        state.arrTimer -= this.arr;
        action();
      }
    }
  }
}
