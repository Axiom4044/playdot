/**
 * 俄罗斯方块纯逻辑引擎：7-bag 随机、碰撞、旋转踢墙、消行、计分与暂存。
 * 棋盘 board[row][col] 存方块类型字母或 null。
 */
export const COLS = 10;
export const ROWS = 20;
export const PIECE_TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

export const PIECE_COLORS = {
  I: '#5CE1FF',
  O: '#FFD84D',
  T: '#B48CFF',
  S: '#5BE49B',
  Z: '#FF6B5E',
  J: '#5B7CFF',
  L: '#FF9D3D',
};

export const BASE_MATRICES = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

const LINE_SCORES = [0, 100, 300, 500, 800];
const KICKS = [
  [0, 0],
  [-1, 0],
  [1, 0],
  [-2, 0],
  [2, 0],
  [0, -1],
];

export function emptyBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

export function rotateMatrix(matrix, dir = 1) {
  const n = matrix.length;
  const out = Array.from({ length: n }, () => Array(n).fill(0));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!matrix[r][c]) continue;
      if (dir >= 0) out[c][n - 1 - r] = matrix[r][c];
      else out[n - 1 - c][r] = matrix[r][c];
    }
  }
  return out;
}

export function createBag(random = Math.random) {
  const bag = [...PIECE_TYPES];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

export class TetrisEngine {
  constructor(random = Math.random) {
    this.random = random;
    this.reset();
  }

  reset() {
    this.board = emptyBoard();
    this.bag = [];
    this.queue = [];
    this.hold = null;
    this.canHold = true;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.gameOver = false;
    this.current = null;
    this._refillQueue();
    this._spawnNext();
  }

  _refillQueue() {
    while (this.queue.length < 6) {
      if (!this.bag.length) this.bag = createBag(this.random);
      this.queue.push(this.bag.pop());
    }
  }

  _spawnType(type) {
    const matrix = BASE_MATRICES[type].map((row) => row.slice());
    const x = Math.floor((COLS - matrix[0].length) / 2);
    const y = 0;
    if (!this._fits(matrix, x, y)) {
      this.current = null;
      this.gameOver = true;
      return null;
    }
    this.current = { type, matrix, x, y, rotation: 0 };
    return this.current;
  }

  _spawnNext() {
    this._refillQueue();
    const type = this.queue.shift();
    this._refillQueue();
    this.canHold = true;
    return this._spawnType(type);
  }

  _fits(matrix, x, y) {
    for (let row = 0; row < matrix.length; row++) {
      for (let col = 0; col < matrix[row].length; col++) {
        if (!matrix[row][col]) continue;
        const bx = x + col;
        const by = y + row;
        if (bx < 0 || bx >= COLS || by >= ROWS) return false;
        if (by >= 0 && this.board[by][bx]) return false;
      }
    }
    return true;
  }

  getCells(piece = this.current) {
    if (!piece) return [];
    const cells = [];
    for (let row = 0; row < piece.matrix.length; row++) {
      for (let col = 0; col < piece.matrix[row].length; col++) {
        if (piece.matrix[row][col]) {
          cells.push({ x: piece.x + col, y: piece.y + row, type: piece.type });
        }
      }
    }
    return cells;
  }

  canMoveDown() {
    return Boolean(this.current) && this._fits(this.current.matrix, this.current.x, this.current.y + 1);
  }

  move(dx) {
    if (!this.current || this.gameOver) return false;
    if (this._fits(this.current.matrix, this.current.x + dx, this.current.y)) {
      this.current.x += dx;
      return true;
    }
    return false;
  }

  rotate(dir = 1) {
    if (!this.current || this.gameOver) return false;
    if (this.current.type === 'O') return false;
    const rotated = rotateMatrix(this.current.matrix, dir);
    for (const [dx, dy] of KICKS) {
      if (this._fits(rotated, this.current.x + dx, this.current.y + dy)) {
        this.current.matrix = rotated;
        this.current.x += dx;
        this.current.y += dy;
        this.current.rotation = (this.current.rotation + (dir >= 0 ? 1 : 3)) % 4;
        return true;
      }
    }
    return false;
  }

  stepDown() {
    if (!this.current) return false;
    if (this.canMoveDown()) {
      this.current.y += 1;
      return true;
    }
    return false;
  }

  softDropStep() {
    if (this.stepDown()) {
      this.score += 1;
      return true;
    }
    return false;
  }

  getGhostY() {
    if (!this.current) return 0;
    let y = this.current.y;
    while (this._fits(this.current.matrix, this.current.x, y + 1)) y += 1;
    return y;
  }

  hardDrop() {
    if (!this.current) return { distance: 0, event: null };
    const ghostY = this.getGhostY();
    const distance = ghostY - this.current.y;
    this.current.y = ghostY;
    this.score += distance * 2;
    const event = this.lock();
    return { distance, event };
  }

  lock() {
    if (!this.current) return null;
    const piece = this.current;
    for (const cell of this.getCells(piece)) {
      if (cell.y >= 0 && cell.y < ROWS && cell.x >= 0 && cell.x < COLS) {
        this.board[cell.y][cell.x] = piece.type;
      }
    }

    const fullRows = [];
    for (let r = 0; r < ROWS; r++) {
      if (this.board[r].every(Boolean)) fullRows.push(r);
    }

    let scoreGain = 0;
    let levelUp = false;
    if (fullRows.length) {
      const fullSet = new Set(fullRows);
      const nextBoard = this.board.filter((_, index) => !fullSet.has(index));
      while (nextBoard.length < ROWS) nextBoard.unshift(Array(COLS).fill(null));
      this.board = nextBoard;

      const scoringLevel = this.level;
      scoreGain = LINE_SCORES[Math.min(fullRows.length, 4)] * scoringLevel;
      this.score += scoreGain;
      this.lines += fullRows.length;
      const previousLevel = this.level;
      this.level = Math.floor(this.lines / 10) + 1;
      levelUp = this.level > previousLevel;
    }

    this.current = null;
    this._spawnNext();

    return {
      locked: true,
      cleared: fullRows.length,
      rows: fullRows,
      scoreGain,
      levelUp,
      gameOver: this.gameOver,
      lines: this.lines,
      level: this.level,
    };
  }

  holdPiece() {
    if (!this.current || !this.canHold || this.gameOver) return { held: false, gameOver: this.gameOver };
    const currentType = this.current.type;
    if (this.hold == null) {
      this.hold = currentType;
      this._spawnNext();
      this.canHold = false;
    } else {
      const swapType = this.hold;
      this.hold = currentType;
      this.canHold = false;
      this._spawnType(swapType);
    }
    return { held: true, gameOver: this.gameOver };
  }
}
