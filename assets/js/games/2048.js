/**
 * 2048 游戏界面：DOM 方块 + 位移动画 + 滑动/方向键操作。
 */
import { icon } from '../core/icons.js';
import {
  SIZE,
  emptyBoard,
  moveBoardDetailed,
  addRandomTile,
  canMove,
  hasWon,
} from './engines/2048.js';

const MOVE_MS = 120;

const PREVIEW = [
  [2, 4, 0, 0],
  [0, 8, 16, 0],
  [0, 0, 32, 64],
  [0, 0, 0, 128],
];

const KEY_DIR = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  a: 'left',
  d: 'right',
  w: 'up',
  s: 'down',
  A: 'left',
  D: 'right',
  W: 'up',
  S: 'down',
};

function emptyGrid() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
}

class Game2048 {
  constructor(ctx) {
    this.ctx = ctx;
    this.root = ctx.root;
    this.timers = new Set();
    this.values = emptyBoard();
    this.grid = emptyGrid();
    this.score = 0;
    this.moves = 0;
    this.busy = false;
    this.pendingDir = null;
    this.paused = false;
    this.ended = false;
    this.wonShown = false;
    this.nextId = 1;
    this.pointer = null;

    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    this.onPointerCancel = this.onPointerCancel.bind(this);
  }

  /* ---------- 生命周期 ---------- */
  mount() {
    this.root.innerHTML = `
      <div class="g2048">
        <div class="g2048-board" id="g2048-board" role="group" tabindex="-1" aria-label="2048 棋盘">
          <div class="g2048-cells" aria-hidden="true">${'<span></span>'.repeat(SIZE * SIZE)}</div>
          <div class="g2048-tiles" id="g2048-tiles" aria-hidden="true"></div>
        </div>
        <div class="touch-controls g2048-pad" role="group" aria-label="方向键">
          <button type="button" class="tc-btn tc-up" data-dir="up" aria-label="向上移动">${icon('arrowUp')}</button>
          <button type="button" class="tc-btn tc-left" data-dir="left" aria-label="向左移动">${icon('arrowLeft')}</button>
          <button type="button" class="tc-btn tc-down" data-dir="down" aria-label="向下移动">${icon('arrowDown')}</button>
          <button type="button" class="tc-btn tc-right" data-dir="right" aria-label="向右移动">${icon('arrowRight')}</button>
        </div>
      </div>`;

    this.boardEl = this.root.querySelector('#g2048-board');
    this.tilesEl = this.root.querySelector('#g2048-tiles');
    this.padEl = this.root.querySelector('.g2048-pad');

    this.boardEl.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerCancel);
    this.padEl.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-dir]');
      if (!btn) return;
      this.ctx.play('move');
      this.move(btn.dataset.dir);
    });

    this.reset();
  }

  reset() {
    this.clearTimers();
    this.paused = false;
    this.ended = false;
    this.wonShown = false;
    this.busy = false;
    this.pendingDir = null;
    this.score = 0;
    this.moves = 0;
    this.values = PREVIEW.map((row) => row.slice());
    this.grid = emptyGrid();
    this.tilesEl.innerHTML = '';
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const value = this.values[r][c];
        if (value) {
          this.grid[r][c] = this.createTile(value, r, c, null);
        }
      }
    }
    this.ctx.setScore(0);
    this.ctx.setStats({ 步数: '0' });
    this.updateAria();
  }

  start() {
    this.clearTimers();
    this.paused = false;
    this.ended = false;
    this.wonShown = false;
    this.busy = false;
    this.pendingDir = null;
    this.score = 0;
    this.moves = 0;
    this.values = emptyBoard();
    this.grid = emptyGrid();
    this.tilesEl.innerHTML = '';
    this.ctx.setScore(0);
    this.ctx.setStats({ 步数: '0' });
    this.spawnRandom(true);
    this.spawnRandom(true);
    this.updateAria();
  }

  pause() {
    this.paused = true;
  }

  resume() {
    this.paused = false;
    this.flushPending();
  }

  destroy() {
    this.clearTimers();
    this.boardEl?.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerCancel);
  }

  /* ---------- 绘制 ---------- */
  createTile(value, r, c, animation) {
    const el = document.createElement('div');
    const digits = String(value).length;
    el.className = `g2048-tile ${value <= 2048 ? `v-${value}` : 'v-super'} len-${Math.min(digits, 6)}${
      animation === 'new' ? ' is-new' : animation === 'merged' ? ' is-merged' : ''
    }`;
    el.textContent = String(value);
    el.dataset.value = String(value);
    this.setTilePos(el, r, c);
    this.tilesEl.appendChild(el);
    return { id: this.nextId++, value, r, c, el };
  }

  setTilePos(el, r, c) {
    el.style.setProperty('--r', String(r));
    el.style.setProperty('--c', String(c));
  }

  spawnRandom(animate = true) {
    const { board, tile } = addRandomTile(this.values);
    this.values = board;
    if (!tile) return null;
    const tileObj = this.createTile(tile.value, tile.r, tile.c, animate ? 'new' : null);
    this.grid[tile.r][tile.c] = tileObj;
    return tileObj;
  }

  updateAria() {
    if (!this.boardEl) return;
    const rows = this.values
      .map((row) => row.map((v) => (v === 0 ? '空' : v)).join('、'))
      .join('；');
    this.boardEl.setAttribute('aria-label', `2048 棋盘，得分 ${this.score}。从上到下：${rows}`);
  }

  nudge() {
    if (!this.boardEl) return;
    this.boardEl.classList.remove('is-nudging');
    void this.boardEl.offsetWidth;
    this.boardEl.classList.add('is-nudging');
  }

  /* ---------- 操作 ---------- */
  handleKeyDown(event) {
    const dir = KEY_DIR[event.key];
    if (!dir) return;
    event.preventDefault();
    this.move(dir);
  }

  move(dir) {
    if (this.paused || this.ended) return;
    if (this.busy) {
      this.pendingDir = dir;
      return;
    }
    const result = moveBoardDetailed(this.values, dir);
    if (!result.moved) {
      this.nudge();
      return;
    }

    this.busy = true;
    const mergedGroups = new Map();
    const survivors = [];

    for (const item of result.moves) {
      const tile = this.grid[item.fromR][item.fromC];
      if (!tile) continue;
      tile.r = item.toR;
      tile.c = item.toC;
      this.setTilePos(tile.el, item.toR, item.toC);
      tile.el.classList.add('is-moving');
      if (item.merged) {
        const key = `${item.toR},${item.toC}`;
        if (!mergedGroups.has(key)) mergedGroups.set(key, []);
        mergedGroups.get(key).push(tile);
      } else {
        survivors.push(tile);
      }
    }

    this.values = result.board;
    this.score += result.score;
    this.moves += 1;
    this.ctx.setScore(this.score);
    this.ctx.setStats({ 步数: String(this.moves) });
    this.updateAria();
    if (result.score > 0) this.ctx.play('merge');
    else this.ctx.play('move');

    this.later(() => this.finishMove(mergedGroups, survivors), MOVE_MS);
  }

  finishMove(mergedGroups, survivors) {
    const nextGrid = emptyGrid();
    for (const tile of survivors) {
      tile.el.classList.remove('is-moving');
      nextGrid[tile.r][tile.c] = tile;
    }
    for (const [key, tiles] of mergedGroups.entries()) {
      const [r, c] = key.split(',').map(Number);
      for (const tile of tiles) tile.el.remove();
      const value = this.values[r][c];
      nextGrid[r][c] = this.createTile(value, r, c, 'merged');
    }
    this.grid = nextGrid;

    this.spawnRandom(true);
    this.busy = false;
    this.updateAria();
    this.checkState();
  }

  checkState() {
    if (this.ended) return;
    const wonNow = !this.wonShown && hasWon(this.values);
    const movable = canMove(this.values);

    if (wonNow) {
      this.wonShown = true;
      this.pendingDir = null;
      this.ctx.finish({
        outcome: 'won',
        title: '2048 达成！',
        message: movable
          ? '漂亮！你可以继续挑战 4096，或者见好就收。'
          : '漂亮！棋盘刚好填满，这一局就到这儿。',
        canContinue: movable,
        onContinue: () => {
          this.paused = false;
          this.ended = false;
          this.pendingDir = null;
        },
      });
      return;
    }

    if (!movable) {
      this.ended = true;
      this.pendingDir = null;
      this.ctx.finish({
        outcome: 'over',
        title: '无路可走',
        message: `棋盘已经填满，这一局走了 ${this.moves} 步。再来一局刷新纪录吧。`,
      });
      return;
    }

    this.flushPending();
  }

  flushPending() {
    if (!this.pendingDir || this.busy || this.paused || this.ended) return;
    const dir = this.pendingDir;
    this.pendingDir = null;
    this.move(dir);
  }

  /* ---------- 滑动 ---------- */
  onPointerDown(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (this.paused || this.ended) return;
    this.pointer = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    };
  }

  onPointerUp(event) {
    if (!this.pointer || this.pointer.id !== event.pointerId) return;
    const { x, y } = this.pointer;
    this.pointer = null;
    const dx = event.clientX - x;
    const dy = event.clientY - y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (Math.max(absX, absY) < 22) return;
    if (absX > absY) {
      this.move(dx > 0 ? 'right' : 'left');
    } else {
      this.move(dy > 0 ? 'down' : 'up');
    }
  }

  onPointerCancel() {
    this.pointer = null;
  }

  /* ---------- 工具 ---------- */
  later(fn, ms) {
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      fn();
    }, ms);
    this.timers.add(id);
    return id;
  }

  clearTimers() {
    for (const id of this.timers) window.clearTimeout(id);
    this.timers.clear();
  }
}

export function createGame(ctx) {
  return new Game2048(ctx);
}
