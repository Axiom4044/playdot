/**
 * 扫雷纯逻辑引擎：首击安全、零区扩散、插旗、数字快开（chord）与胜负判断。
 */
export const DIFFICULTIES = {
  easy: { id: 'easy', label: '初级', rows: 9, cols: 9, mines: 10, winBonus: 200 },
  medium: { id: 'medium', label: '中级', rows: 12, cols: 12, mines: 22, winBonus: 400 },
  hard: { id: 'hard', label: '高级', rows: 16, cols: 16, mines: 45, winBonus: 700 },
};

const DIRS = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
];

export class MinesweeperEngine {
  constructor({ rows, cols, mines, random = Math.random }) {
    this.rows = rows;
    this.cols = cols;
    this.mines = mines;
    this.random = random;
    this.reset();
  }

  reset() {
    this.cells = Array.from({ length: this.rows }, () =>
      Array.from({ length: this.cols }, () => ({
        mine: false,
        revealed: false,
        flagged: false,
        adjacent: 0,
      })),
    );
    this.status = 'idle'; // idle | playing | won | lost
    this.flags = 0;
    this.revealedCount = 0;
    this.exploded = null;
  }

  inBounds(r, c) {
    return r >= 0 && r < this.rows && c >= 0 && c < this.cols;
  }

  neighbors(r, c) {
    const out = [];
    for (const [dr, dc] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (this.inBounds(nr, nc)) out.push([nr, nc]);
    }
    return out;
  }

  totalSafe() {
    return this.rows * this.cols - this.mines;
  }

  remainingMines() {
    return this.mines - this.flags;
  }

  _placeMines(safeR, safeC) {
    const all = [];
    const excluded = new Set();
    excluded.add(safeR * this.cols + safeC);
    for (const [nr, nc] of this.neighbors(safeR, safeC)) {
      excluded.add(nr * this.cols + nc);
    }
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cell = this.cells[r][c];
        if (cell.flagged) excluded.add(r * this.cols + c);
      }
    }
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (!excluded.has(r * this.cols + c)) all.push([r, c]);
      }
    }
    let candidates = all;
    if (candidates.length < this.mines) {
      // 极端情况下（大量错误插旗）退化为只避开首击格
      candidates = [];
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          if (r === safeR && c === safeC) continue;
          if (this.cells[r][c].flagged) continue;
          candidates.push([r, c]);
        }
      }
      if (candidates.length < this.mines) {
        candidates = [];
        for (let r = 0; r < this.rows; r++) {
          for (let c = 0; c < this.cols; c++) {
            if (r === safeR && c === safeC) continue;
            candidates.push([r, c]);
          }
        }
      }
    }

    // 尝试若干次，让首击尽可能落在空白区，开局更顺畅
    let chosen = [];
    for (let attempt = 0; attempt < 24; attempt++) {
      const pool = candidates.slice();
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      chosen = pool.slice(0, this.mines);
      this._clearMines();
      for (const [r, c] of chosen) this.cells[r][c].mine = true;
      this._computeAdjacent();
      if (this.cells[safeR][safeC].adjacent === 0) break;
    }
    this.minesPlaced = true;
  }

  _clearMines() {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        this.cells[r][c].mine = false;
        this.cells[r][c].adjacent = 0;
      }
    }
  }

  _computeAdjacent() {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.cells[r][c].mine) continue;
        let count = 0;
        for (const [nr, nc] of this.neighbors(r, c)) {
          if (this.cells[nr][nc].mine) count += 1;
        }
        this.cells[r][c].adjacent = count;
      }
    }
  }

  _floodReveal(startR, startC) {
    const stack = [[startR, startC]];
    const revealedCells = [];
    while (stack.length) {
      const [r, c] = stack.pop();
      const cell = this.cells[r][c];
      if (cell.revealed || cell.flagged) continue;
      cell.revealed = true;
      this.revealedCount += 1;
      revealedCells.push({ r, c });
      if (cell.adjacent === 0 && !cell.mine) {
        for (const [nr, nc] of this.neighbors(r, c)) {
          const neighbor = this.cells[nr][nc];
          if (!neighbor.revealed && !neighbor.flagged) stack.push([nr, nc]);
        }
      }
    }
    return revealedCells;
  }

  _flagRemainingMines() {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cell = this.cells[r][c];
        if (cell.mine && !cell.flagged) {
          cell.flagged = true;
          this.flags += 1;
        }
      }
    }
  }

  reveal(r, c) {
    if (!this.inBounds(r, c)) return { changed: false, lost: false, won: false, revealedCells: [] };
    if (this.status === 'won' || this.status === 'lost') {
      return { changed: false, lost: this.status === 'lost', won: this.status === 'won', revealedCells: [] };
    }
    const cell = this.cells[r][c];
    if (cell.revealed || cell.flagged) {
      return { changed: false, lost: false, won: false, revealedCells: [] };
    }
    if (this.status === 'idle') {
      this._placeMines(r, c);
      this.status = 'playing';
    }
    if (cell.mine) {
      cell.revealed = true;
      this.exploded = { r, c };
      this.status = 'lost';
      return { changed: true, lost: true, won: false, revealedCells: [{ r, c }], exploded: { r, c } };
    }
    const revealedCells = this._floodReveal(r, c);
    if (this.revealedCount >= this.totalSafe()) {
      this.status = 'won';
      this._flagRemainingMines();
      return { changed: true, lost: false, won: true, revealedCells };
    }
    return { changed: true, lost: false, won: false, revealedCells };
  }

  toggleFlag(r, c) {
    if (!this.inBounds(r, c)) return { changed: false, flagged: false, limit: false };
    if (this.status === 'won' || this.status === 'lost') return { changed: false, flagged: false, limit: false };
    const cell = this.cells[r][c];
    if (cell.revealed) return { changed: false, flagged: false, limit: false };
    if (!cell.flagged && this.flags >= this.mines) {
      return { changed: false, flagged: false, limit: true };
    }
    cell.flagged = !cell.flagged;
    this.flags += cell.flagged ? 1 : -1;
    return { changed: true, flagged: cell.flagged, limit: false };
  }

  chord(r, c) {
    if (this.status !== 'playing' || !this.inBounds(r, c)) {
      return { changed: false, lost: false, won: false, revealedCells: [] };
    }
    const cell = this.cells[r][c];
    if (!cell.revealed || cell.adjacent === 0) {
      return { changed: false, lost: false, won: false, revealedCells: [] };
    }
    const neighbors = this.neighbors(r, c);
    let flagged = 0;
    for (const [nr, nc] of neighbors) {
      if (this.cells[nr][nc].flagged) flagged += 1;
    }
    if (flagged !== cell.adjacent) {
      return { changed: false, lost: false, won: false, revealedCells: [] };
    }

    const revealedCells = [];
    for (const [nr, nc] of neighbors) {
      const neighbor = this.cells[nr][nc];
      if (neighbor.flagged || neighbor.revealed) continue;
      if (neighbor.mine) {
        neighbor.revealed = true;
        this.exploded = { r: nr, c: nc };
        this.status = 'lost';
        return { changed: true, lost: true, won: false, revealedCells: [...revealedCells, { r: nr, c: nc }], exploded: this.exploded };
      }
      const cells = this._floodReveal(nr, nc);
      revealedCells.push(...cells);
    }

    if (this.revealedCount >= this.totalSafe()) {
      this.status = 'won';
      this._flagRemainingMines();
      return { changed: revealedCells.length > 0, lost: false, won: true, revealedCells };
    }
    return { changed: revealedCells.length > 0, lost: false, won: false, revealedCells };
  }
}
