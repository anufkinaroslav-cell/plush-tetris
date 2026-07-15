class ActivePiece {
  constructor(type) {
    this.type = type;
    this.rotation = '0';
    const { size } = PIECE_SHAPES[type];
    this.x = Math.floor((BOARD_WIDTH - size) / 2);
    this.y = BOARD_BUFFER_ROWS - 2;
  }

  getCells(rotation = this.rotation, x = this.x, y = this.y) {
    return PIECE_SHAPES[this.type].states[rotation].map(([cx, cy]) => [cx + x, cy + y]);
  }

  clone() {
    const copy = new ActivePiece(this.type);
    copy.rotation = this.rotation;
    copy.x = this.x;
    copy.y = this.y;
    return copy;
  }

  tryMove(board, dx, dy) {
    const cells = this.getCells(this.rotation, this.x + dx, this.y + dy);
    if (!board.isValidPosition(cells)) return false;
    this.x += dx;
    this.y += dy;
    return true;
  }

  tryRotate(board, direction) {
    const from = this.rotation;
    const to = nextRotationState(from, direction);
    const kicks = getKicks(this.type, from, to);
    for (const [kx, ky] of kicks) {
      const cells = this.getCells(to, this.x + kx, this.y + ky);
      if (board.isValidPosition(cells)) {
        this.rotation = to;
        this.x += kx;
        this.y += ky;
        return true;
      }
    }
    return false;
  }

  canMove(board, dx, dy) {
    return board.isValidPosition(this.getCells(this.rotation, this.x + dx, this.y + dy));
  }
}
