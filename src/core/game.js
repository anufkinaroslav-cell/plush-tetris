const NEXT_QUEUE_SIZE = 5;
const LOCK_DELAY_MS = 500;
const LINES_PER_LEVEL = 10;
const LINE_SCORES = [0, 100, 300, 500, 800];

function dropIntervalForLevel(level) {
  return Math.max(1000 - (level - 1) * 75, 100);
}

class Game {
  constructor() {
    this.board = new Board();
    this.bag = createBagGenerator();
    this.nextQueue = [];
    this.hold = null;
    this.canHold = true;
    this.score = 0;
    this.level = 1;
    this.lines = 0;
    this.gameOver = false;
    this.gravityAcc = 0;
    this.lockTimer = 0;
    this.isGrounded = false;
    this.listeners = {};

    this._fillQueue();
    this.current = this._takeFromQueue();
  }

  on(event, cb) {
    (this.listeners[event] ??= []).push(cb);
  }

  emit(event, payload) {
    for (const cb of this.listeners[event] ?? []) cb(payload);
  }

  _fillQueue() {
    while (this.nextQueue.length < NEXT_QUEUE_SIZE) this.nextQueue.push(this.bag.next());
  }

  _takeFromQueue() {
    const type = this.nextQueue.shift();
    this._fillQueue();
    const piece = new ActivePiece(type);
    if (this.board.isSpawnBlocked(piece.getCells())) {
      this.gameOver = true;
      this.emit('gameover');
    }
    this.lockTimer = 0;
    this.isGrounded = false;
    this.canHold = true;
    return piece;
  }

  getGhostCells() {
    let dy = 0;
    while (this.current.canMove(this.board, 0, dy + 1)) dy++;
    return this.current.getCells(this.current.rotation, this.current.x, this.current.y + dy);
  }

  moveLeft() {
    if (this.gameOver) return;
    if (this.current.tryMove(this.board, -1, 0)) this._onPieceMoved();
  }

  moveRight() {
    if (this.gameOver) return;
    if (this.current.tryMove(this.board, 1, 0)) this._onPieceMoved();
  }

  softDrop() {
    if (this.gameOver) return;
    if (this.current.tryMove(this.board, 0, 1)) {
      this.score += 1;
      this.gravityAcc = 0;
      this._onPieceMoved();
    }
  }

  hardDrop() {
    if (this.gameOver) return;
    let cells = 0;
    while (this.current.tryMove(this.board, 0, 1)) cells++;
    this.score += cells * 2;
    this._lockPiece();
  }

  rotateCW() {
    if (this.gameOver) return;
    if (this.current.tryRotate(this.board, 'CW')) this._onPieceMoved();
  }

  rotateCCW() {
    if (this.gameOver) return;
    if (this.current.tryRotate(this.board, 'CCW')) this._onPieceMoved();
  }

  holdPiece() {
    if (this.gameOver || !this.canHold) return;
    const currentType = this.current.type;
    if (this.hold === null) {
      this.hold = currentType;
      this.current = this._takeFromQueue();
    } else {
      const swapType = this.hold;
      this.hold = currentType;
      this.current = new ActivePiece(swapType);
    }
    this.canHold = false;
    this.gravityAcc = 0;
    this.lockTimer = 0;
    this.isGrounded = false;
  }

  _onPieceMoved() {
    this.isGrounded = !this.current.canMove(this.board, 0, 1);
    if (this.isGrounded) this.lockTimer = 0;
  }

  _lockPiece() {
    const cells = this.current.getCells();
    this.board.lock(cells, this.current.type);
    this.emit('lock', { type: this.current.type });

    const fullRows = this.board.getFullRows();
    if (fullRows.length > 0) {
      this.board.clearRows(fullRows);
      this.lines += fullRows.length;
      this.score += (LINE_SCORES[fullRows.length] ?? 0) * this.level;
      const newLevel = Math.floor(this.lines / LINES_PER_LEVEL) + 1;
      if (newLevel !== this.level) this.level = newLevel;
      this.emit('lineclear', { count: fullRows.length });
    }

    this.gravityAcc = 0;
    this.lockTimer = 0;
    if (!this.gameOver) this.current = this._takeFromQueue();
  }

  update(dtMs) {
    if (this.gameOver) return;

    this.isGrounded = !this.current.canMove(this.board, 0, 1);

    if (this.isGrounded) {
      this.lockTimer += dtMs;
      if (this.lockTimer >= LOCK_DELAY_MS) {
        this._lockPiece();
      }
      return;
    }

    this.gravityAcc += dtMs;
    const interval = dropIntervalForLevel(this.level);
    while (this.gravityAcc >= interval) {
      this.gravityAcc -= interval;
      if (!this.current.tryMove(this.board, 0, 1)) {
        this.isGrounded = true;
        break;
      }
    }
  }
}
