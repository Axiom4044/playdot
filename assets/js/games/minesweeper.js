/**
 * 扫雷：DOM 棋盘、首击安全、长按/右键插旗、标记模式、键盘方向导航与计时计分。
 */
import { icon } from '../core/icons.js';
import { formatClock } from '../core/format.js';
import { DIFFICULTIES, MinesweeperEngine } from './engines/minesweeper.js';

const LONG_PRESS_MS = 420;

class MinesweeperGame {
  constructor(ctx) {
    this.ctx = ctx;
    this.root = ctx.root;
    this.difficulty = 'easy';
    this.engine = new MinesweeperEngine(DIFFICULTIES.easy);

    this.started = false;
    this.paused = false;
    this.ended = false;
    this.flagMode = false;
    this.clockStarted = false;
    this.elapsedMs = 0;
    this.lastTs = null;
    this.lastShownSec = -1;
    this.raf = 0;
    this.focusPos = { r: 0, c: 0 };
    this.longPress = null;
    this.suppressClickUntil = 0;
    this.contextGuardUntil = 0;

    this.tick = this.tick.bind(this);
    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    this.onContextMenu = this.onContextMenu.bind(this);
  }

  /* ---------- 生命周期 ---------- */
  mount() {
    this.root.innerHTML = `
      <div class="g-mines">
        <div class="g-mines-top">
          <span class="g-mines-level" id="ms-level"></span>
          <button type="button" class="ms-flag-toggle" id="ms-flag-toggle" aria-pressed="false">
            ${icon('flag')}<span>标记模式</span>
          </button>
        </div>
        <div class="g-mines-board cols-9" id="ms-board" role="group" aria-label="扫雷棋盘"></div>
        <p class="g-mines-tip">
          <span class="tip-desktop">左键翻开 · 右键插旗 · 点击数字可展开周围</span>
          <span class="tip-touch">轻点翻开 · 长按插旗 · 开启标记模式后轻点即插旗</span>
        </p>
      </div>`;

    this.boardEl = this.root.querySelector('#ms-board');
    this.levelEl = this.root.querySelector('#ms-level');
    this.flagToggle = this.root.querySelector('#ms-flag-toggle');

    this.boardEl.addEventListener('click', (event) => {
      if (performance.now() < this.suppressClickUntil) return;
      if (!this.started || this.paused || this.ended) return;
      const btn = event.target.closest('.ms-cell');
      if (!btn) return;
      this.primaryAction(Number(btn.dataset.r), Number(btn.dataset.c));
    });
    this.boardEl.addEventListener('contextmenu', this.onContextMenu);
    this.boardEl.addEventListener('pointerdown', this.onPointerDown);
    this.boardEl.addEventListener('focusin', (event) => {
      const btn = event.target.closest('.ms-cell');
      if (!btn) return;
      this.focusPos = { r: Number(btn.dataset.r), c: Number(btn.dataset.c) };
    });
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);

    this.flagToggle.addEventListener('click', () => {
      if (!this.started || this.paused || this.ended) return;
      this.flagMode = !this.flagMode;
      this.updateFlagToggle();
      this.ctx.play('click');
    });

    this.setupBoard();
  }

  setupBoard() {
    this.stopClock();
    this.engine = new MinesweeperEngine(DIFFICULTIES[this.difficulty]);
    this.started = false;
    this.paused = false;
    this.ended = false;
    this.flagMode = false;
    this.clockStarted = false;
    this.elapsedMs = 0;
    this.lastTs = null;
    this.lastShownSec = -1;
    this.focusPos = { r: 0, c: 0 };
    this.clearLongPress();
    this.suppressClickUntil = 0;
    this.contextGuardUntil = 0;

    const { rows, cols, mines } = this.engine;
    const { label } = DIFFICULTIES[this.difficulty];
    this.boardEl.className = `g-mines-board cols-${cols}`;
    this.boardEl.style.setProperty('--cols', String(cols));
    this.boardEl.setAttribute('aria-label', `扫雷棋盘，${label}难度，${rows} 行 ${cols} 列`);
    this.boardEl.innerHTML = '';
    this.cellEls = Array.from({ length: rows }, () => Array(cols).fill(null));
    const frag = document.createDocumentFragment();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ms-cell';
        btn.dataset.r = String(r);
        btn.dataset.c = String(c);
        btn.tabIndex = r === 0 && c === 0 ? 0 : -1;
        this.cellEls[r][c] = btn;
        frag.appendChild(btn);
      }
    }
    this.boardEl.appendChild(frag);

    this.levelEl.textContent = `${label} · ${rows}×${cols} · ${mines} 雷`;
    this.updateFlagToggle();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) this.renderCell(r, c);
    }
    this.ctx.setScore(0);
    this.ctx.setStats({ 用时: '00:00', 剩余雷数: String(mines) });
  }

  reset() {
    this.setupBoard();
  }

  start() {
    this.setupBoard();
    this.started = true;
  }

  pause() {
    if (this.ended) return;
    this.paused = true;
    this.stopClock();
    this.clearLongPress();
  }

  resume() {
    if (this.ended) return;
    this.paused = false;
    if (this.clockStarted) this.scheduleClock();
  }

  destroy() {
    this.stopClock();
    this.clearLongPress();
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
  }

  getOptions() {
    return [
      {
        key: 'difficulty',
        label: '难度',
        value: this.difficulty,
        choices: Object.values(DIFFICULTIES).map((d) => ({
          value: d.id,
          label: `${d.label} ${d.rows}×${d.cols}`,
        })),
      },
    ];
  }

  setOption(key, value) {
    if (key !== 'difficulty' || !DIFFICULTIES[value]) return;
    this.difficulty = value;
    this.setupBoard();
  }

  /* ---------- 计时 ---------- */
  startClock() {
    if (this.clockStarted) return;
    this.clockStarted = true;
    this.elapsedMs = 0;
    this.lastShownSec = -1;
    this.updateClockDisplay();
    this.scheduleClock();
  }

  scheduleClock() {
    this.stopClock();
    this.lastTs = null;
    this.raf = requestAnimationFrame(this.tick);
  }

  tick(ts) {
    if (!this.clockStarted || this.paused || this.ended) return;
    if (this.lastTs == null) this.lastTs = ts;
    let dt = ts - this.lastTs;
    this.lastTs = ts;
    if (dt > 150) dt = 150;
    this.elapsedMs += dt;
    this.updateClockDisplay();
    this.raf = requestAnimationFrame(this.tick);
  }

  stopClock() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.lastTs = null;
  }

  updateClockDisplay() {
    const sec = Math.floor(this.elapsedMs / 1000);
    if (sec !== this.lastShownSec) {
      this.lastShownSec = sec;
      this.ctx.setStats({ 用时: formatClock(this.elapsedMs) });
    }
  }

  updateStats() {
    this.ctx.setStats({
      用时: formatClock(this.elapsedMs),
      剩余雷数: String(this.engine.remainingMines()),
    });
  }

  updateFlagToggle() {
    this.flagToggle.setAttribute('aria-pressed', String(this.flagMode));
    this.flagToggle.classList.toggle('is-active', this.flagMode);
  }

  /* ---------- 渲染 ---------- */
  renderCell(r, c) {
    const btn = this.cellEls?.[r]?.[c];
    if (!btn) return;
    const cell = this.engine.cells[r][c];
    const lost = this.engine.status === 'lost';
    const exploded = this.engine.exploded && this.engine.exploded.r === r && this.engine.exploded.c === c;
    const wrongFlag = lost && cell.flagged && !cell.mine;
    const showMine = cell.mine && (cell.revealed || (lost && !cell.flagged));
    let className = 'ms-cell';
    let content = '';
    let label = `第 ${r + 1} 行第 ${c + 1} 列，`;

    if (cell.revealed || showMine) {
      className += ' is-open';
      if (cell.mine) {
        className += ' is-mine';
        if (exploded) className += ' is-exploded';
        content = icon('bomb');
        label += '地雷';
      } else if (cell.adjacent > 0) {
        className += ` n${cell.adjacent}`;
        content = String(cell.adjacent);
        label += `已翻开，周围 ${cell.adjacent} 颗雷`;
      } else {
        className += ' is-blank';
        label += '已翻开，周围没有雷';
      }
    } else if (cell.flagged) {
      className += ' is-flagged';
      if (wrongFlag) className += ' is-wrong';
      content = icon('flag');
      label += wrongFlag ? '插旗错误' : '已插旗';
    } else {
      label += '未翻开';
    }

    btn.className = className;
    btn.innerHTML = content;
    btn.setAttribute('aria-label', label);
  }

  renderAll() {
    const { rows, cols } = this.engine;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) this.renderCell(r, c);
    }
  }

  /* ---------- 操作 ---------- */
  primaryAction(r, c) {
    if (!this.started || this.paused || this.ended) return;
    const cell = this.engine.cells[r]?.[c];
    if (!cell) return;
    if (cell.revealed) {
      this.chordCell(r, c);
    } else if (this.flagMode) {
      this.toggleFlag(r, c);
    } else {
      this.revealCell(r, c);
    }
  }

  toggleFlag(r, c) {
    if (!this.started || this.paused || this.ended) return;
    const res = this.engine.toggleFlag(r, c);
    if (!res.changed) {
      if (res.limit) this.ctx.play('tick');
      return;
    }
    this.ctx.play('flag');
    this.renderCell(r, c);
    this.updateStats();
  }

  revealCell(r, c) {
    const wasIdle = this.engine.status === 'idle';
    const res = this.engine.reveal(r, c);
    if (!res.changed) return;
    if (wasIdle) this.startClock();
    this.handleResult(res);
  }

  chordCell(r, c) {
    const res = this.engine.chord(r, c);
    if (!res.changed && !res.lost && !res.won) return;
    this.handleResult(res);
  }

  handleResult(res) {
    if (res.lost || res.won) {
      this.renderAll();
    } else {
      for (const { r, c } of res.revealedCells) this.renderCell(r, c);
    }

    const liveScore = this.engine.revealedCount * 10;
    this.ctx.setScore(liveScore);
    this.updateStats();

    if (res.lost) {
      this.ended = true;
      this.started = false;
      this.stopClock();
      this.updateStats();
      this.boardEl.classList.add('is-shaking');
      this.ctx.play('explode');
      this.ctx.finish({
        outcome: 'over',
        tone: 'none',
        title: '踩到地雷了',
        message: `已经翻开了 ${this.engine.revealedCount} 个安全格，下一局再小心一点。`,
      });
      return;
    }

    if (res.won) {
      this.ended = true;
      this.started = false;
      this.stopClock();
      const diff = DIFFICULTIES[this.difficulty];
      const seconds = Math.floor(this.elapsedMs / 1000);
      const timeBonus = Math.max(0, 300 - seconds * 4);
      const finalScore = liveScore + diff.winBonus + timeBonus;
      this.ctx.setScore(finalScore);
      this.updateStats();
      this.ctx.finish({
        outcome: 'won',
        title: '扫雷成功！',
        message: `用时 ${formatClock(this.elapsedMs)}，${diff.label}难度的地雷全被你找出来了。`,
      });
    }
  }

  /* ---------- 键盘 ---------- */
  handleKeyDown(event) {
    if (!this.started || this.paused || this.ended) return;
    const key = event.key;
    const active = document.activeElement;
    const onCell = active instanceof Element && active.closest('.ms-cell');
    if (key === 'Enter' || key === ' ') {
      if (onCell) return; // 焦点在格子上时交给按钮原生点击
      event.preventDefault();
      if (!event.repeat) this.primaryAction(this.focusPos.r, this.focusPos.c);
      return;
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) {
      event.preventDefault();
      let r = this.focusPos.r;
      let c = this.focusPos.c;
      if (onCell) {
        r = Number(active.dataset.r);
        c = Number(active.dataset.c);
      }
      if (key === 'ArrowUp') r -= 1;
      if (key === 'ArrowDown') r += 1;
      if (key === 'ArrowLeft') c -= 1;
      if (key === 'ArrowRight') c += 1;
      r = Math.max(0, Math.min(this.engine.rows - 1, r));
      c = Math.max(0, Math.min(this.engine.cols - 1, c));
      this.focusCell(r, c);
      return;
    }
    if (key === 'f' || key === 'F') {
      event.preventDefault();
      if (onCell) {
        this.focusPos = { r: Number(active.dataset.r), c: Number(active.dataset.c) };
      }
      this.toggleFlag(this.focusPos.r, this.focusPos.c);
    }
  }

  focusCell(r, c) {
    const prev = this.cellEls[this.focusPos.r]?.[this.focusPos.c];
    const next = this.cellEls[r]?.[c];
    if (!next) return;
    if (prev && prev !== next) prev.tabIndex = -1;
    next.tabIndex = 0;
    this.focusPos = { r, c };
    next.focus({ preventScroll: true });
  }

  /* ---------- 长按插旗 ---------- */
  onPointerDown(event) {
    if (event.pointerType === 'mouse') return;
    if (!this.started || this.paused || this.ended) return;
    const btn = event.target.closest('.ms-cell');
    if (!btn) return;
    const r = Number(btn.dataset.r);
    const c = Number(btn.dataset.c);
    this.clearLongPress();
    this.longPress = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      r,
      c,
      timer: window.setTimeout(() => {
        const current = this.longPress;
        if (!current || this.paused || this.ended || !this.started) return;
        this.contextGuardUntil = performance.now() + 900;
        this.suppressClickUntil = performance.now() + 750;
        current.timer = null;
        this.toggleFlag(current.r, current.c);
        if (navigator.vibrate) {
          try {
            navigator.vibrate(12);
          } catch {
            /* ignore */
          }
        }
      }, LONG_PRESS_MS),
    };
  }

  onPointerMove(event) {
    if (!this.longPress || event.pointerId !== this.longPress.pointerId) return;
    const dx = event.clientX - this.longPress.x;
    const dy = event.clientY - this.longPress.y;
    if (Math.hypot(dx, dy) > 12) this.clearLongPress();
  }

  onPointerUp(event) {
    if (!this.longPress || event.pointerId !== this.longPress.pointerId) return;
    this.clearLongPress();
  }

  clearLongPress() {
    if (this.longPress?.timer) window.clearTimeout(this.longPress.timer);
    this.longPress = null;
  }

  onContextMenu(event) {
    event.preventDefault();
    if (performance.now() < this.contextGuardUntil) return;
    if (!this.started || this.paused || this.ended) return;
    const btn = event.target.closest('.ms-cell');
    if (!btn) return;
    this.toggleFlag(Number(btn.dataset.r), Number(btn.dataset.c));
  }
}

export function createGame(ctx) {
  return new MinesweeperGame(ctx);
}
