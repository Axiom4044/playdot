/**
 * 俄罗斯方块：Canvas 渲染、锁定延迟、幽灵方块、暂存与触控键盘双操作。
 */
import { icon } from '../core/icons.js';
import {
  BASE_MATRICES,
  COLS,
  ROWS,
  PIECE_COLORS,
  TetrisEngine,
} from './engines/tetris.js';

const CLEAR_FLASH_MS = 220;
const LOCK_DELAY_MS = 480;
const SOFT_LOCK_MS = 110;

function roundRectPath(g, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + radius, y);
  g.arcTo(x + w, y, x + w, y + h, radius);
  g.arcTo(x + w, y + h, x, y + h, radius);
  g.arcTo(x, y + h, x, y, radius);
  g.arcTo(x, y, x + w, y, radius);
  g.closePath();
}

class TetrisGame {
  constructor(ctx) {
    this.ctx = ctx;
    this.root = ctx.root;
    this.engine = new TetrisEngine();

    this.running = false;
    this.paused = false;
    this.ended = false;
    this.raf = 0;
    this.resizeRaf = 0;
    this.lastTs = null;

    this.dropTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.softDropping = false;
    this.flash = 0;
    this.particles = [];

    this.touchRepeat = null;
    this.metrics = { w: 240, h: 480, cell: 24, ox: 0, oy: 0 };

    this.loop = this.loop.bind(this);
    this.onTouchDown = this.onTouchDown.bind(this);
    this.onTouchUp = this.onTouchUp.bind(this);
    this.onTouchClick = this.onTouchClick.bind(this);
  }

  /* ---------- 生命周期 ---------- */
  mount() {
    this.root.innerHTML = `
      <div class="g-tetris">
        <div class="g-tetris-board-wrap">
          <canvas class="g-tetris-board" aria-label="俄罗斯方块游戏画面"></canvas>
        </div>
        <aside class="g-tetris-aside" aria-label="暂存与预告">
          <div class="g-tetris-box">
            <span class="g-tetris-box-label">暂存</span>
            <canvas class="g-tetris-mini" data-mini="hold"></canvas>
          </div>
          <div class="g-tetris-box g-tetris-next">
            <span class="g-tetris-box-label">接下来</span>
            <canvas class="g-tetris-mini" data-mini="next0"></canvas>
            <canvas class="g-tetris-mini" data-mini="next1"></canvas>
            <canvas class="g-tetris-mini" data-mini="next2"></canvas>
          </div>
        </aside>
        <div class="touch-controls tetris-pad" role="group" aria-label="俄罗斯方块触控按键">
          <div class="tetris-pad-row">
            <button type="button" class="tc-btn tetris-key" data-action="hold" aria-label="暂存方块">${icon('hold')}<span>暂存</span></button>
            <button type="button" class="tc-btn tetris-key" data-action="rotate" aria-label="顺时针旋转">${icon('rotate')}<span>旋转</span></button>
            <button type="button" class="tc-btn tetris-key" data-action="drop" aria-label="直接落下">${icon('drop')}<span>速降</span></button>
          </div>
          <div class="tetris-pad-row tetris-pad-row--move">
            <button type="button" class="tc-btn" data-action="left" aria-label="向左移动">${icon('arrowLeft')}</button>
            <button type="button" class="tc-btn" data-action="down" aria-label="软降">${icon('arrowDown')}</button>
            <button type="button" class="tc-btn" data-action="right" aria-label="向右移动">${icon('arrowRight')}</button>
          </div>
        </div>
      </div>`;

    this.boardCanvas = this.root.querySelector('.g-tetris-board');
    this.g = this.boardCanvas.getContext('2d');
    this.padEl = this.root.querySelector('.tetris-pad');
    this.asideEl = this.root.querySelector('.g-tetris-aside');
    this.wrapEl = this.root.querySelector('.g-tetris');
    this.miniCanvases = {
      hold: this.root.querySelector('[data-mini="hold"]'),
      next0: this.root.querySelector('[data-mini="next0"]'),
      next1: this.root.querySelector('[data-mini="next1"]'),
      next2: this.root.querySelector('[data-mini="next2"]'),
    };

    this.padEl.addEventListener('pointerdown', this.onTouchDown);
    this.padEl.addEventListener('click', this.onTouchClick);
    window.addEventListener('pointerup', this.onTouchUp);
    window.addEventListener('pointercancel', this.onTouchUp);

    this.resizeObserver = new ResizeObserver(() => {
      if (this.resizeRaf) return;
      this.resizeRaf = requestAnimationFrame(() => {
        this.resizeRaf = 0;
        if (this.boardCanvas) this.resizeCanvases();
      });
    });
    this.resizeObserver.observe(this.wrapEl);
    if (this.asideEl) this.resizeObserver.observe(this.asideEl);

    this.reset();
    requestAnimationFrame(() => {
      if (this.boardCanvas) this.resizeCanvases();
    });
  }

  reset() {
    this.stopLoop();
    this.clearTouchRepeat();
    this.engine.reset();
    this.running = false;
    this.paused = false;
    this.ended = false;
    this.softDropping = false;
    this.dropTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.flash = 0;
    this.particles = [];
    this.ctx.setScore(0);
    this.ctx.setStats({ 等级: '1', 消行: '0' });
    this.resizeCanvases();
    this.updatePreviews();
  }

  start() {
    this.stopLoop();
    this.clearTouchRepeat();
    this.engine.reset();
    this.running = true;
    this.paused = false;
    this.ended = false;
    this.softDropping = false;
    this.dropTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.flash = 0;
    this.particles = [];
    this.lastTs = null;
    this.ctx.setScore(0);
    this.ctx.setStats({ 等级: '1', 消行: '0' });
    this.resizeCanvases();
    this.updatePreviews();
    this.raf = requestAnimationFrame(this.loop);
  }

  pause() {
    if (this.ended) return;
    this.paused = true;
    this.running = false;
    this.softDropping = false;
    this.clearTouchRepeat();
    this.stopLoop();
    this.draw();
  }

  resume() {
    if (this.ended) return;
    this.paused = false;
    this.running = true;
    this.lastTs = null;
    this.stopLoop();
    this.raf = requestAnimationFrame(this.loop);
  }

  destroy() {
    this.stopLoop();
    if (this.resizeRaf) cancelAnimationFrame(this.resizeRaf);
    this.clearTouchRepeat();
    this.resizeObserver?.disconnect();
    this.padEl?.removeEventListener('pointerdown', this.onTouchDown);
    this.padEl?.removeEventListener('click', this.onTouchClick);
    window.removeEventListener('pointerup', this.onTouchUp);
    window.removeEventListener('pointercancel', this.onTouchUp);
  }

  stopLoop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /* ---------- 时间与主循环 ---------- */
  gravityMs() {
    return Math.max(70, 800 * Math.pow(0.84, this.engine.level - 1));
  }

  emitScore() {
    this.ctx.setScore(this.engine.score);
  }

  loop(ts) {
    if (!this.running) return;
    if (this.lastTs == null) this.lastTs = ts;
    let dt = ts - this.lastTs;
    this.lastTs = ts;
    if (dt > 60) dt = 60;

    this.updateEffects(dt);

    if (this.running && this.engine.current && !this.engine.gameOver) {
      const grounded = !this.engine.canMoveDown();
      if (grounded) {
        this.dropTimer = 0;
        this.lockTimer += dt;
        const threshold = this.softDropping ? SOFT_LOCK_MS : LOCK_DELAY_MS;
        if (this.lockTimer >= threshold) {
          this.lockCurrent();
        }
      } else {
        this.lockTimer = 0;
        this.lockResets = 0;
        const interval = this.softDropping ? 42 : this.gravityMs();
        this.dropTimer += dt;
        let steps = 0;
        while (this.dropTimer >= interval && steps < 5 && this.engine.current && !this.engine.gameOver) {
          this.dropTimer -= interval;
          steps += 1;
          if (this.softDropping) {
            if (this.engine.softDropStep()) this.emitScore();
            else break;
          } else if (!this.engine.stepDown()) {
            break;
          }
          if (!this.engine.canMoveDown()) break;
        }
      }
    }

    this.draw();
    if (this.running) this.raf = requestAnimationFrame(this.loop);
  }

  updateEffects(dt) {
    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt / CLEAR_FLASH_MS);
    }
    if (!this.particles.length) return;
    for (const p of this.particles) {
      p.life += dt;
      p.x += (p.vx * dt) / 1000;
      p.y += (p.vy * dt) / 1000;
      p.vy += 420 * (dt / 1000);
    }
    this.particles = this.particles.filter((p) => p.life < p.maxLife);
  }

  /* ---------- 动作 ---------- */
  resetLockDelay() {
    if (this.engine.current && !this.engine.canMoveDown() && this.lockResets < 15) {
      this.lockTimer = 0;
      this.lockResets += 1;
    }
  }

  moveHorizontal(dir) {
    if (!this.running || this.paused || this.ended) return;
    if (this.engine.move(dir)) {
      this.ctx.play('move');
      this.resetLockDelay();
      this.draw();
    }
  }

  rotatePiece(dir = 1) {
    if (!this.running || this.paused || this.ended) return;
    if (this.engine.rotate(dir)) {
      this.ctx.play('rotate');
      this.resetLockDelay();
      this.draw();
    }
  }

  startSoftDrop() {
    if (!this.running || this.paused || this.ended || this.softDropping) return;
    this.softDropping = true;
    this.dropTimer = 0;
    if (this.engine.softDropStep()) {
      this.emitScore();
      this.resetLockDelay();
    }
  }

  stopSoftDrop() {
    this.softDropping = false;
  }

  hardDrop() {
    if (!this.running || this.paused || this.ended || !this.engine.current) return;
    const { event } = this.engine.hardDrop();
    this.emitScore();
    this.handleLockEvent(event, true);
  }

  lockCurrent() {
    if (!this.engine.current || this.ended) return;
    const event = this.engine.lock();
    this.emitScore();
    this.handleLockEvent(event, false);
  }

  holdCurrent() {
    if (!this.running || this.paused || this.ended) return;
    const result = this.engine.holdPiece();
    if (!result.held) return;
    this.ctx.play('flip');
    this.dropTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.updatePreviews();
    if (result.gameOver) {
      this.handleGameOver();
      return;
    }
    this.draw();
  }

  handleLockEvent(event, isHardDrop) {
    if (!event) return;
    this.dropTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.updatePreviews();

    if (event.cleared > 0) {
      this.flash = 1;
      this.spawnClearParticles(event.rows);
      this.ctx.play(event.cleared === 4 ? 'tetris' : 'line');
      if (event.levelUp) this.ctx.play('levelup');
    } else {
      this.ctx.play(isHardDrop ? 'drop' : 'lock');
    }

    this.ctx.setStats({ 等级: String(event.level), 消行: String(event.lines) });
    this.draw();

    if (event.gameOver) {
      this.handleGameOver();
    }
  }

  handleGameOver() {
    if (this.ended) return;
    this.ended = true;
    this.running = false;
    this.softDropping = false;
    this.clearTouchRepeat();
    this.stopLoop();
    this.draw();
    this.ctx.finish({
      outcome: 'over',
      title: '方块堆到顶了',
      message: `坚持到第 ${this.engine.level} 级，消除了 ${this.engine.lines} 行。`,
    });
  }

  spawnClearParticles(rows) {
    if (!rows?.length) return;
    const { cell, ox, oy } = this.metrics;
    const colors = Object.values(PIECE_COLORS);
    for (const row of rows) {
      for (let c = 0; c < COLS; c++) {
        const count = c % 2 === 0 ? 2 : 1;
        for (let n = 0; n < count; n++) {
          this.particles.push({
            x: ox + (c + 0.5) * cell + (Math.random() - 0.5) * cell * 0.6,
            y: oy + (row + 0.5) * cell + (Math.random() - 0.5) * cell * 0.5,
            vx: (Math.random() - 0.5) * 190,
            vy: -60 - Math.random() * 160,
            life: 0,
            maxLife: 340 + Math.random() * 240,
            size: Math.max(2, cell * (0.12 + Math.random() * 0.12)),
            color: colors[Math.floor(Math.random() * colors.length)],
          });
        }
      }
    }
  }

  /* ---------- 输入 ---------- */
  handleKeyDown(event) {
    if (!this.running || this.paused || this.ended) return;
    const key = event.key;
    let handled = true;
    switch (key) {
      case 'ArrowLeft':
      case 'a':
      case 'A':
        this.moveHorizontal(-1);
        break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        this.moveHorizontal(1);
        break;
      case 'ArrowUp':
      case 'x':
      case 'X':
        if (!event.repeat) this.rotatePiece(1);
        break;
      case 'z':
      case 'Z':
        if (!event.repeat) this.rotatePiece(-1);
        break;
      case 'ArrowDown':
      case 's':
      case 'S':
        if (!event.repeat) this.startSoftDrop();
        break;
      case ' ':
        if (!event.repeat) this.hardDrop();
        break;
      case 'c':
      case 'C':
        if (!event.repeat) this.holdCurrent();
        break;
      default:
        handled = false;
    }
    if (handled) event.preventDefault();
  }

  handleKeyUp(event) {
    if (['ArrowDown', 's', 'S'].includes(event.key)) {
      this.stopSoftDrop();
    }
  }

  onTouchDown(event) {
    if (!this.running || this.paused || this.ended) return;
    const btn = event.target.closest('[data-action]');
    if (!btn) return;
    event.preventDefault();
    const action = btn.dataset.action;
    this.clearTouchRepeat();
    if (action === 'left' || action === 'right') {
      const step = () => this.moveHorizontal(action === 'left' ? -1 : 1);
      step();
      const delay = window.setTimeout(() => {
        this.touchRepeat.interval = window.setInterval(step, 55);
      }, 170);
      this.touchRepeat = { action, delay, interval: null };
    } else if (action === 'down') {
      this.startSoftDrop();
      this.touchRepeat = { action: 'down', delay: null, interval: null };
    } else if (action === 'rotate') {
      this.rotatePiece(1);
    } else if (action === 'drop') {
      this.hardDrop();
    } else if (action === 'hold') {
      this.holdCurrent();
    }
  }

  onTouchUp() {
    this.clearTouchRepeat();
  }

  onTouchClick(event) {
    // 仅响应键盘 / 辅助技术触发的 click（detail === 0），避免与 pointerdown 重复
    if (event.detail !== 0) return;
    if (!this.running || this.paused || this.ended) return;
    const btn = event.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'left') this.moveHorizontal(-1);
    else if (action === 'right') this.moveHorizontal(1);
    else if (action === 'down') this.startSoftDrop();
    else if (action === 'rotate') this.rotatePiece(1);
    else if (action === 'drop') this.hardDrop();
    else if (action === 'hold') this.holdCurrent();
  }

  clearTouchRepeat() {
    if (!this.touchRepeat) return;
    const { delay, interval, action } = this.touchRepeat;
    if (delay) window.clearTimeout(delay);
    if (interval) window.clearInterval(interval);
    if (action === 'down') this.softDropping = false;
    this.touchRepeat = null;
  }

  /* ---------- 画布尺寸与预览 ---------- */
  resizeCanvases() {
    if (!this.boardCanvas) return;
    const rect = this.boardCanvas.getBoundingClientRect();
    const w = Math.max(120, Math.round(rect.width || 240));
    const h = Math.max(240, Math.round(rect.height || 480));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pxW = Math.round(w * dpr);
    const pxH = Math.round(h * dpr);
    if (this.boardCanvas.width !== pxW || this.boardCanvas.height !== pxH) {
      this.boardCanvas.width = pxW;
      this.boardCanvas.height = pxH;
    }
    const cell = Math.min(w / COLS, h / ROWS);
    this.metrics = {
      w,
      h,
      dpr,
      cell,
      ox: (w - cell * COLS) / 2,
      oy: (h - cell * ROWS) / 2,
    };
    this.draw();
    this.updatePreviews();
  }

  draw() {
    if (!this.g || !this.boardCanvas) return;
    const g = this.g;
    const { w, h, dpr, cell, ox, oy } = this.metrics;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);

    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#101425');
    bg.addColorStop(1, '#080A13');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 网格
    g.strokeStyle = 'rgba(255, 249, 236, 0.05)';
    g.lineWidth = 1;
    for (let c = 1; c < COLS; c++) {
      const x = Math.round(ox + c * cell) + 0.5;
      g.beginPath();
      g.moveTo(x, oy);
      g.lineTo(x, oy + cell * ROWS);
      g.stroke();
    }
    for (let r = 1; r < ROWS; r++) {
      const y = Math.round(oy + r * cell) + 0.5;
      g.beginPath();
      g.moveTo(ox, y);
      g.lineTo(ox + cell * COLS, y);
      g.stroke();
    }

    // 已固定的方块
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const type = this.engine.board[r][c];
        if (type) {
          this.drawBlock(g, ox + c * cell, oy + r * cell, cell, PIECE_COLORS[type]);
        }
      }
    }

    // 幽灵方块与当前方块
    const current = this.engine.current;
    if (current) {
      const ghostY = this.engine.getGhostY();
      if (ghostY > current.y) {
        const ghostPiece = { ...current, y: ghostY };
        for (const cellPos of this.engine.getCells(ghostPiece)) {
          if (cellPos.y < 0) continue;
          this.drawGhost(g, ox + cellPos.x * cell, oy + cellPos.y * cell, cell, PIECE_COLORS[cellPos.type]);
        }
      }
      for (const cellPos of this.engine.getCells(current)) {
        if (cellPos.y < 0) continue;
        this.drawBlock(g, ox + cellPos.x * cell, oy + cellPos.y * cell, cell, PIECE_COLORS[cellPos.type]);
      }
    }

    // 消行粒子
    for (const p of this.particles) {
      const alpha = 1 - p.life / p.maxLife;
      g.globalAlpha = Math.max(0, alpha);
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;

    // 消行闪光
    if (this.flash > 0) {
      g.fillStyle = `rgba(255, 249, 236, ${this.flash * 0.26})`;
      g.fillRect(0, 0, w, h);
    }
  }

  drawBlock(g, x, y, size, color) {
    const pad = Math.max(1, size * 0.055);
    const s = size - pad * 2;
    const rx = Math.max(2, size * 0.18);
    const bx = x + pad;
    const by = y + pad;

    g.fillStyle = color;
    roundRectPath(g, bx, by, s, s, rx);
    g.fill();

    g.fillStyle = 'rgba(255, 255, 255, 0.34)';
    roundRectPath(g, bx + s * 0.14, by + s * 0.12, s * 0.52, s * 0.19, rx * 0.5);
    g.fill();

    g.fillStyle = 'rgba(20, 24, 36, 0.24)';
    roundRectPath(g, bx + s * 0.13, by + s * 0.73, s * 0.74, s * 0.15, rx * 0.4);
    g.fill();

    g.strokeStyle = 'rgba(8, 10, 18, 0.72)';
    g.lineWidth = Math.max(1, size * 0.055);
    roundRectPath(g, bx, by, s, s, rx);
    g.stroke();
  }

  drawGhost(g, x, y, size, color) {
    const pad = Math.max(1, size * 0.075);
    const s = size - pad * 2;
    const rx = Math.max(2, size * 0.18);
    g.save();
    g.globalAlpha = 0.16;
    g.fillStyle = color;
    roundRectPath(g, x + pad, y + pad, s, s, rx);
    g.fill();
    g.globalAlpha = 0.72;
    g.strokeStyle = color;
    g.lineWidth = Math.max(1.4, size * 0.075);
    g.setLineDash([Math.max(2, size * 0.16), Math.max(2, size * 0.12)]);
    roundRectPath(g, x + pad, y + pad, s, s, rx);
    g.stroke();
    g.restore();
  }

  updatePreviews() {
    if (!this.miniCanvases?.hold) return;
    const holdDim = this.engine.hold != null && !this.engine.canHold;
    this.drawMini(this.miniCanvases.hold, this.engine.hold, holdDim);
    const next = this.engine.queue.slice(0, 3);
    for (let i = 0; i < 3; i++) {
      this.drawMini(this.miniCanvases[`next${i}`], next[i] || null, false);
    }
  }

  drawMini(canvas, type, dim = false) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(40, Math.round(rect.width || 90));
    const h = Math.max(30, Math.round(rect.height || 60));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pxW = Math.round(w * dpr);
    const pxH = Math.round(h * dpr);
    if (canvas.width !== pxW || canvas.height !== pxH) {
      canvas.width = pxW;
      canvas.height = pxH;
    }
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);

    if (!type) {
      g.save();
      g.strokeStyle = 'rgba(255, 249, 236, 0.16)';
      g.lineWidth = 1.5;
      g.setLineDash([4, 4]);
      roundRectPath(g, w / 2 - Math.min(w, h) * 0.24, h / 2 - Math.min(w, h) * 0.24, Math.min(w, h) * 0.48, Math.min(w, h) * 0.48, 6);
      g.stroke();
      g.restore();
      return;
    }

    const base = BASE_MATRICES[type];
    let minR = Infinity;
    let maxR = -Infinity;
    let minC = Infinity;
    let maxC = -Infinity;
    for (let r = 0; r < base.length; r++) {
      for (let c = 0; c < base[r].length; c++) {
        if (!base[r][c]) continue;
        minR = Math.min(minR, r);
        maxR = Math.max(maxR, r);
        minC = Math.min(minC, c);
        maxC = Math.max(maxC, c);
      }
    }
    const cols = maxC - minC + 1;
    const rows = maxR - minR + 1;
    const cell = Math.min((w - 8) / Math.max(cols + 0.6, 4), (h - 8) / Math.max(rows + 0.5, 2.6));
    const totalW = cols * cell;
    const totalH = rows * cell;
    const startX = (w - totalW) / 2 - minC * cell;
    const startY = (h - totalH) / 2 - minR * cell;

    g.save();
    if (dim) g.globalAlpha = 0.38;
    for (let r = 0; r < base.length; r++) {
      for (let c = 0; c < base[r].length; c++) {
        if (!base[r][c]) continue;
        this.drawBlock(g, startX + c * cell, startY + r * cell, cell, PIECE_COLORS[type]);
      }
    }
    g.restore();
  }
}

export function createGame(ctx) {
  return new TetrisGame(ctx);
}
