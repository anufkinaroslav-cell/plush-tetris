const CELL = 30;
const BOARD_PX_WIDTH = BOARD_WIDTH * CELL;
const BOARD_PX_HEIGHT = BOARD_VISIBLE_HEIGHT * CELL;
const SIDE_PANEL_WIDTH = 170;
const FUR_STRANDS = 10;

function hash2(x, y) {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}

function shade(hex, amount) {
  const num = parseInt(hex.slice(1), 16);
  let r = (num >> 16) + amount;
  let g = ((num >> 8) & 0x00ff) + amount;
  let b = (num & 0x0000ff) + amount;
  r = Math.min(255, Math.max(0, r));
  g = Math.min(255, Math.max(0, g));
  b = Math.min(255, Math.max(0, b));
  return `rgb(${r},${g},${b})`;
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPlushCell(ctx, px, py, size, color, cellSeedX, cellSeedY) {
  const pad = 2;
  const x = px + pad;
  const y = py + pad;
  const w = size - pad * 2;
  const h = size - pad * 2;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const radius = Math.min(w, h) / 2;

  // fuzzy wisps around the perimeter, drawn first so the body overlaps their base
  for (let i = 0; i < FUR_STRANDS; i++) {
    const jitter = hash2(cellSeedX + i * 3.1, cellSeedY + i * 7.7);
    const angle = (i / FUR_STRANDS) * Math.PI * 2 + (jitter - 0.5) * 0.6;
    const len = 3 + jitter * 4;
    const sx = cx + Math.cos(angle) * (radius - 1);
    const sy = cy + Math.sin(angle) * (radius - 1);
    const ex = cx + Math.cos(angle) * (radius + len);
    const ey = cy + Math.sin(angle) * (radius + len);
    ctx.strokeStyle = shade(color, (jitter - 0.5) * 40);
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  roundRectPath(ctx, x, y, w, h, 7);
  ctx.fillStyle = color;
  ctx.fill();

  ctx.save();
  roundRectPath(ctx, x, y, w, h, 7);
  ctx.clip();

  const highlight = ctx.createRadialGradient(
    x + w * 0.35, y + h * 0.3, 0,
    x + w * 0.35, y + h * 0.3, w * 0.9
  );
  highlight.addColorStop(0, 'rgba(255,255,255,0.35)');
  highlight.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = highlight;
  ctx.fillRect(x, y, w, h);

  const shadow = ctx.createRadialGradient(
    x + w * 0.7, y + h * 0.8, 0,
    x + w * 0.7, y + h * 0.8, w * 0.9
  );
  shadow.addColorStop(0, 'rgba(0,0,0,0.18)');
  shadow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shadow;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  ctx.strokeStyle = shade(color, -55);
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([3, 3]);
  roundRectPath(ctx, x + 2, y + 2, w - 4, h - 4, 6);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

function drawFace(ctx, cx, cy) {
  const eyeDx = 8;
  const eyeY = cy - 2;

  for (const dir of [-1, 1]) {
    const ex = cx + dir * eyeDx;
    ctx.fillStyle = '#3f3f46';
    ctx.beginPath();
    ctx.arc(ex, eyeY, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(ex - 1, eyeY - 1, 1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#3f3f46';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy + 3, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

class CanvasRenderer {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.game = game;
    this.ctx = canvas.getContext('2d');
    canvas.width = BOARD_PX_WIDTH + SIDE_PANEL_WIDTH;
    canvas.height = BOARD_PX_HEIGHT;
  }

  render() {
    const { ctx } = this;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    ctx.fillStyle = '#fdf6ec';
    ctx.fillRect(0, 0, BOARD_PX_WIDTH, BOARD_PX_HEIGHT);

    this._drawGrid();
    this._drawLockedCells();
    this._drawGhost();
    this._drawActivePiece();
    this._drawSidePanel();

    if (this.game.gameOver) this._drawGameOver();
  }

  _drawGrid() {
    const { ctx } = this;
    ctx.strokeStyle = 'rgba(0,0,0,0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= BOARD_WIDTH; x++) {
      ctx.beginPath();
      ctx.moveTo(x * CELL, 0);
      ctx.lineTo(x * CELL, BOARD_PX_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= BOARD_VISIBLE_HEIGHT; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * CELL);
      ctx.lineTo(BOARD_PX_WIDTH, y * CELL);
      ctx.stroke();
    }
  }

  _cell(ctx, x, y, color, alpha = 1) {
    const px = x * CELL;
    const py = (y - BOARD_BUFFER_ROWS) * CELL;
    if (py + CELL <= 0 || py >= BOARD_PX_HEIGHT) return;
    if (alpha < 1) {
      ctx.globalAlpha = alpha;
      roundRectPath(ctx, px + 2, py + 2, CELL - 4, CELL - 4, 7);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }
    drawPlushCell(ctx, px, py, CELL, color, x, y);
  }

  _drawLockedCells() {
    const { board } = this.game;
    for (let y = BOARD_BUFFER_ROWS; y < board.totalRows; y++) {
      for (let x = 0; x < board.width; x++) {
        const type = board.grid[y][x];
        if (type) this._cell(this.ctx, x, y, PIECE_COLORS[type]);
      }
    }
  }

  _drawActivePiece() {
    const piece = this.game.current;
    const color = PIECE_COLORS[piece.type];
    const cells = piece.getCells();
    for (const [x, y] of cells) {
      this._cell(this.ctx, x, y, color);
    }

    const visible = cells.filter(([, y]) => y >= BOARD_BUFFER_ROWS);
    if (visible.length > 0) {
      const cxSum = visible.reduce((sum, [x]) => sum + x * CELL + CELL / 2, 0);
      const cySum = visible.reduce((sum, [, y]) => sum + (y - BOARD_BUFFER_ROWS) * CELL + CELL / 2, 0);
      this._faceCx = cxSum / visible.length;
      this._faceCy = cySum / visible.length;
      drawFace(this.ctx, this._faceCx, this._faceCy);
    }
  }

  _drawGhost() {
    const cells = this.game.getGhostCells();
    const color = PIECE_COLORS[this.game.current.type];
    for (const [x, y] of cells) {
      this._cell(this.ctx, x, y, color, 0.3);
    }
  }

  _drawSidePanel() {
    const { ctx, game } = this;
    const panelX = BOARD_PX_WIDTH + 16;
    ctx.fillStyle = '#3f3f46';
    ctx.font = 'bold 16px sans-serif';
    ctx.textBaseline = 'top';

    ctx.fillText('СЧЁТ', panelX, 10);
    ctx.font = '20px sans-serif';
    ctx.fillText(String(game.score), panelX, 32);

    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('УРОВЕНЬ', panelX, 70);
    ctx.font = '20px sans-serif';
    ctx.fillText(String(game.level), panelX, 92);

    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('ЛИНИИ', panelX, 130);
    ctx.font = '20px sans-serif';
    ctx.fillText(String(game.lines), panelX, 152);

    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('HOLD', panelX, 190);
    this._drawMiniPiece(panelX, 212, game.hold);

    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('СЛЕДУЮЩИЕ', panelX, 300);
    let previewY = 322;
    for (const type of game.nextQueue.slice(0, 4)) {
      this._drawMiniPiece(panelX, previewY, type);
      previewY += 70;
    }
  }

  _drawMiniPiece(originX, originY, type) {
    if (!type) return;
    const { ctx } = this;
    const miniCell = 16;
    const { states } = PIECE_SHAPES[type];
    const cells = states['0'];
    const color = PIECE_COLORS[type];
    for (const [cx, cy] of cells) {
      drawPlushCell(ctx, originX + cx * miniCell, originY + cy * miniCell, miniCell, color, cx * 5, cy * 5);
    }
  }

  _drawGameOver() {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, BOARD_PX_WIDTH, BOARD_PX_HEIGHT);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ИГРА ОКОНЧЕНА', BOARD_PX_WIDTH / 2, BOARD_PX_HEIGHT / 2 - 10);
    ctx.font = '16px sans-serif';
    ctx.fillText('Нажмите R для рестарта', BOARD_PX_WIDTH / 2, BOARD_PX_HEIGHT / 2 + 24);
    ctx.textAlign = 'left';
  }
}
