const BOARD_WIDTH = 10;
const BOARD_VISIBLE_HEIGHT = 20;
const BOARD_BUFFER_ROWS = 4;
const BOARD_TOTAL_ROWS = BOARD_VISIBLE_HEIGHT + BOARD_BUFFER_ROWS;

class Board {
  constructor(width = BOARD_WIDTH, totalRows = BOARD_TOTAL_ROWS) {
    this.width = width;
    this.totalRows = totalRows;
    this.grid = Array.from({ length: totalRows }, () => new Array(width).fill(null));
  }

  isValidPosition(cells) {
    return cells.every(([x, y]) => {
      if (x < 0 || x >= this.width || y >= this.totalRows) return false;
      if (y < 0) return true;
      return this.grid[y][x] === null;
    });
  }

  lock(cells, type) {
    for (const [x, y] of cells) {
      if (y >= 0 && y < this.totalRows) this.grid[y][x] = type;
    }
  }

  getFullRows() {
    const rows = [];
    for (let y = 0; y < this.totalRows; y++) {
      if (this.grid[y].every((cell) => cell !== null)) rows.push(y);
    }
    return rows;
  }

  clearRows(rows) {
    if (rows.length === 0) return;
    const rowSet = new Set(rows);
    this.grid = this.grid.filter((_, y) => !rowSet.has(y));
    while (this.grid.length < this.totalRows) {
      this.grid.unshift(new Array(this.width).fill(null));
    }
  }

  isSpawnBlocked(cells) {
    return cells.some(([x, y]) => y >= 0 && y < this.totalRows && this.grid[y][x] !== null);
  }
}
