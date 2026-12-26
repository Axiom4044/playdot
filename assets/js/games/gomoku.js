/**
 * 五子棋：15×15 棋盘、人机对战三档难度、落子/胜线高亮、键盘与触控操作。
 */
import {
  BOARD_SIZE,
  BLACK,
  EMPTY,
  WHITE,
  checkWin,
  chooseAIMove,
  createBoard,
  isBoardFull,
} from './engines/gomoku.js';

const STAR_POINTS = new Set(['3,3', '3,11', '11,3', '11,11', '7,7']);
const PREVIEW_STONES = [
  [7, 7, BLACK],
  [7, 8, WHITE],
  [8, 7, BLACK],
  [6, 7, WHITE],
  [8, 8, BLACK],
  [6, 8, WHITE],
  [8, 6, BLACK],
];

const AI_DELAYS = { easy: 280, normal: 380, hard: 460 };

const DIFFICULTY_CHOICES = [
  { value: 'easy', label: '简单' },
  { value: 'normal', label: '标准' },
  { value: 'hard', label: '困难' },
];

class GomokuGame {
  constructor(ctx) {
    this.ctx = ctx;
    this.root = ctx.root;
    this.difficulty = 'normal';
    this.board = createBoard(BOARD_SIZE);
    this.streak = 0;

    this.started = false;
    this.paused = false;
    this.ended = false;
    this.turn = BLACK;
    this.aiPending = false;
    this.aiTimer = null;
    this.finishTimer = null;
    this.lastResult = null;

    this.playerMoves = 0;
    this.totalMoves = 0;
    this.score = 0;
    this.lastMove = null;
    this.winCells = new Set();
    this.focusPos = { r: 7, c: 7 };
    this.cellEls = [];
  }

  /* ---------- 生命周期 ---------- */
  mount() {
    this.root.innerHTML = `
      <div class="g-gomoku">
        <div class="g-gomoku-top">
          <div class="g-gomoku-turn" id="gmk-turn">
            <span class="turn-stone" id="gmk-turn-stone"></span>
            <span id="gmk-turn-text">轮到你落子</span>
          </div>
          <span class="g-gomoku-badge">人机对战 · 你执黑先行</span>
        </div>
        <div class="g-gomoku-board" id="gmk-board" role="group" aria-label="五子棋棋盘，15 行 15 列">
          <div class="g-gomoku-grid" id="gmk-grid"></div>
        </div>
        <p class="g-gomoku-tip">
          <span class="tip-desktop">点击交叉点落子 · 方向键移动，回车落子</span>
          <span class="tip-touch">点击棋盘交叉点落子 · 先连成五子获胜</span>
        </p>
      </div>`;

    this.boardEl = this.root.querySelector('#gmk-board');
    this.gridEl = this.root.querySelector('#gmk-grid');
    this.turnEl = this.root.querySelector('#gmk-turn');
    this.turnStoneEl = this.root.querySelector('#gmk-turn-stone');
    this.turnTextEl = this.root.querySelector('#gmk-turn-text');

    this.buildCells();
    this.boardEl.addEventListener('click', (event) => {
      const btn = event.target.closest('.gmk-cell');
      if (!btn) return;
      this.onCellClick(Number(btn.dataset.r), Number(btn.dataset.c));
    });
    this.boardEl.addEventListener('focusin', (event) => {
      const btn = event.target.closest('.gmk-cell');
      if (!btn) return;
      this.focusPos = { r: Number(btn.dataset.r), c: Number(btn.dataset.c) };
    });

    this.setupPreview();
  }

  buildCells() {
    this.gridEl.innerHTML = '';
    this.cellEls = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));
    const frag = document.createDocumentFragment();
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gmk-cell';
        btn.dataset.r = String(r);
        btn.dataset.c = String(c);
        btn.tabIndex = r === 7 && c === 7 ? 0 : -1;
        const key = `${r},${c}`;
        btn.innerHTML = `${STAR_POINTS.has(key) ? '<span class="gmk-star" aria-hidden="true"></span>' : ''}<span class="gmk-stone" aria-hidden="true"></span>`;
        this.cellEls[r][c] = btn;
        frag.appendChild(btn);
      }
    }
    this.gridEl.appendChild(frag);
  }

  clearTimers() {
    if (this.aiTimer) window.clearTimeout(this.aiTimer);
    if (this.finishTimer) window.clearTimeout(this.finishTimer);
    this.aiTimer = null;
    this.finishTimer = null;
  }

  setupPreview() {
    this.clearTimers();
    this.started = false;
    this.paused = false;
    this.ended = false;
    this.aiPending = false;
    this.turn = BLACK;
    this.board = createBoard(BOARD_SIZE);
    this.playerMoves = 0;
    this.totalMoves = 0;
    this.score = 0;
    this.lastMove = null;
    this.winCells = new Set();
    this.lastResult = null;
    this.focusPos = { r: 7, c: 7 };
    this.renderAll();
    this.paintPreviewStones();
    this.resetRoving();
    this.ctx.setScore(0);
    this.ctx.setStats({ 手数: '0', 连胜: String(this.streak) });
    this.updateStatus();
  }

  reset() {
    this.setupPreview();
  }

  start() {
    this.clearTimers();
    this.started = true;
    this.paused = false;
    this.ended = false;
    this.aiPending = false;
    this.turn = BLACK;
    this.board = createBoard(BOARD_SIZE);
    this.playerMoves = 0;
    this.totalMoves = 0;
    this.score = 0;
    this.lastMove = null;
    this.winCells = new Set();
    this.lastResult = null;
    this.focusPos = { r: 7, c: 7 };
    this.renderAll();
    this.resetRoving();
    this.ctx.setScore(0);
    this.ctx.setStats({ 手数: '0', 连胜: String(this.streak) });
    this.updateStatus();
  }

  pause() {
    if (this.ended) return;
    this.paused = true;
    if (this.aiTimer) {
      window.clearTimeout(this.aiTimer);
      this.aiTimer = null;
    }
  }

  resume() {
    if (this.ended) return;
    this.paused = false;
    if (this.aiPending) this.scheduleAI(120);
  }

  destroy() {
    this.clearTimers();
    this.aiPending = false;
  }

  getOptions() {
    return [
      {
        key: 'difficulty',
        label: '电脑水平',
        value: this.difficulty,
        choices: DIFFICULTY_CHOICES,
      },
    ];
  }

  setOption(key, value) {
    if (key !== 'difficulty' || !AI_DELAYS[value]) return;
    this.difficulty = value;
    this.setupPreview();
  }

  /* ---------- 渲染 ---------- */
  paintPreviewStones() {
    for (const [r, c, player] of PREVIEW_STONES) {
      const el = this.cellEls[r]?.[c];
      if (!el) continue;
      el.classList.add('has-stone', player === BLACK ? 'stone-black' : 'stone-white');
      el.setAttribute('aria-label', `第 ${r + 1} 行第 ${c + 1} 列，${player === BLACK ? '黑子' : '白子'}`);
    }
  }

  paintCell(r, c) {
    const el = this.cellEls[r]?.[c];
    if (!el) return;
    const value = this.board[r][c];
    const key = `${r},${c}`;
    let cls = 'gmk-cell';
    if (STAR_POINTS.has(key)) cls += ' has-star';
    if (value === BLACK) cls += ' has-stone stone-black';
    else if (value === WHITE) cls += ' has-stone stone-white';
    if (this.lastMove && this.lastMove.r === r && this.lastMove.c === c) cls += ' is-last';
    if (this.winCells.has(key)) cls += ' is-win';
    el.className = cls;
    let label = `第 ${r + 1} 行第 ${c + 1} 列，${value === BLACK ? '黑子' : value === WHITE ? '白子' : '空位'}`;
    if (this.winCells.has(key)) label += '，获胜棋子';
    el.setAttribute('aria-label', label);
  }

  renderAll() {
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) this.paintCell(r, c);
    }
  }

  updateStatus() {
    if (!this.turnEl) return;
    const playerTurn = this.started && !this.ended && !this.paused && this.turn === BLACK && !this.aiPending;
    this.boardEl.classList.toggle('is-player-turn', playerTurn);
    this.turnEl.classList.toggle('is-player-turn', playerTurn);
    this.turnEl.classList.toggle('is-thinking', this.aiPending || (this.started && !this.ended && this.turn === WHITE));
    this.turnStoneEl.classList.toggle('is-white', this.aiPending || this.turn === WHITE);

    if (this.ended) {
      if (this.lastResult === 'human') this.turnTextEl.textContent = '你赢了！';
      else if (this.lastResult === 'ai') this.turnTextEl.textContent = '电脑赢了';
      else this.turnTextEl.textContent = '平局';
      return;
    }
    if (this.aiPending || (this.started && this.turn === WHITE)) {
      this.turnTextEl.textContent = '电脑思考中…';
    } else {
      this.turnTextEl.textContent = '轮到你落子';
    }
  }

  /* ---------- 对局流程 ---------- */
  onCellClick(r, c) {
    if (!this.started || this.paused || this.ended || this.aiPending) return;
    if (this.turn !== BLACK) return;
    if (this.board[r]?.[c] !== EMPTY) return;
    this.placeStone(r, c, BLACK);
  }

  placeStone(r, c, player) {
    const previousLast = this.lastMove;
    this.board[r][c] = player;
    this.totalMoves += 1;
    this.lastMove = { r, c };
    if (player === BLACK) {
      this.playerMoves += 1;
      this.score = this.playerMoves * 10;
      this.ctx.setScore(this.score);
    }
    this.ctx.play('place');
    this.paintCell(r, c);
    if (previousLast && (previousLast.r !== r || previousLast.c !== c)) {
      this.paintCell(previousLast.r, previousLast.c);
    }
    this.ctx.setStats({ 手数: String(this.totalMoves), 连胜: String(this.streak) });

    const win = checkWin(this.board, r, c, player);
    if (win) {
      this.handleEnd(player, win);
      return;
    }
    if (isBoardFull(this.board)) {
      this.handleEnd(null, null);
      return;
    }

    if (player === BLACK) {
      this.turn = WHITE;
      this.aiPending = true;
      this.scheduleAI();
      this.updateStatus();
    } else {
      this.turn = BLACK;
      this.aiPending = false;
      this.updateStatus();
    }
  }

  scheduleAI(delay = AI_DELAYS[this.difficulty] || 380) {
    if (this.ended || !this.started) return;
    if (this.aiTimer) window.clearTimeout(this.aiTimer);
    this.aiPending = true;
    this.aiTimer = window.setTimeout(() => {
      this.aiTimer = null;
      if (this.paused || this.ended || !this.started) return;
      this.aiPending = false;
      this.performAIMove();
    }, delay);
  }

  performAIMove() {
    if (this.ended || this.paused) return;
    const move = chooseAIMove(this.board, this.difficulty, Math.random, WHITE);
    if (!move) {
      this.handleEnd(null, null);
      return;
    }
    if (this.ended) return;
    this.placeStone(move.r, move.c, WHITE);
  }

  handleEnd(winner, winInfo) {
    this.ended = true;
    this.started = false;
    this.aiPending = false;
    this.clearTimers();
    if (winInfo?.line) {
      this.winCells = new Set(winInfo.line.map((p) => `${p.r},${p.c}`));
      for (const p of winInfo.line) this.paintCell(p.r, p.c);
    }
    this.lastResult = winner === BLACK ? 'human' : winner === WHITE ? 'ai' : 'draw';

    let result;
    if (winner === BLACK) {
      this.streak += 1;
      const bonus = 300 + Math.max(0, (30 - this.totalMoves) * 10);
      this.score += bonus;
      this.ctx.setScore(this.score);
      this.ctx.setStats({ 手数: String(this.totalMoves), 连胜: String(this.streak) });
      result = {
        outcome: 'won',
        title: '五子连珠！',
        message: `你在第 ${this.totalMoves} 手连成五子，收下 ${bonus} 分获胜奖励。`,
      };
    } else if (winner === WHITE) {
      this.streak = 0;
      this.ctx.setStats({ 手数: String(this.totalMoves), 连胜: '0' });
      result = {
        outcome: 'over',
        title: '惜败一子',
        message: '电脑先连成了五子。再来一局，把场子找回来。',
      };
    } else {
      result = {
        outcome: 'over',
        title: '平分秋色',
        message: '棋盘下满了，谁也没能连成五子。',
      };
    }

    this.updateStatus();
    this.finishTimer = window.setTimeout(() => {
      this.finishTimer = null;
      this.ctx.finish(result);
    }, 680);
  }

  /* ---------- 键盘 ---------- */
  handleKeyDown(event) {
    if (!this.started || this.paused || this.ended) return;
    const active = document.activeElement;
    const onCell = active instanceof Element && active.closest('.gmk-cell');
    if (event.key === 'Enter' || event.key === ' ') {
      if (onCell) return; // 焦点在交叉点上时交给按钮原生点击
      event.preventDefault();
      if (!event.repeat) this.onCellClick(this.focusPos.r, this.focusPos.c);
      return;
    }
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    let r = this.focusPos.r;
    let c = this.focusPos.c;
    if (onCell) {
      r = Number(active.dataset.r);
      c = Number(active.dataset.c);
    }
    if (event.key === 'ArrowUp') r -= 1;
    if (event.key === 'ArrowDown') r += 1;
    if (event.key === 'ArrowLeft') c -= 1;
    if (event.key === 'ArrowRight') c += 1;
    r = Math.max(0, Math.min(BOARD_SIZE - 1, r));
    c = Math.max(0, Math.min(BOARD_SIZE - 1, c));
    this.setRoving(r, c, true);
  }

  resetRoving() {
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        this.cellEls[r][c].tabIndex = -1;
      }
    }
    this.focusPos = { r: 7, c: 7 };
    this.cellEls[7][7].tabIndex = 0;
  }

  setRoving(r, c, focus = true) {
    const prev = this.cellEls[this.focusPos.r]?.[this.focusPos.c];
    const next = this.cellEls[r]?.[c];
    if (!next) return;
    if (prev && prev !== next) prev.tabIndex = -1;
    next.tabIndex = 0;
    this.focusPos = { r, c };
    if (focus) next.focus({ preventScroll: true });
  }
}

export function createGame(ctx) {
  return new GomokuGame(ctx);
}
