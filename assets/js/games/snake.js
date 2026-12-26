/**
 * 贪吃蛇：Canvas 渲染 + 插值移动 + 键盘 / 滑动 / 方向键。
 */
import { icon } from '../core/icons.js';
import { clamp, lerp } from '../core/format.js';

const COLS = 20;
const ROWS = 20;

const KEY_DIR = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  w: { x: 0, y: -1 },
  s: { x: 0, y: 1 },
  a: { x: -1, y: 0 },
  d: { x: 1, y: 0 },
  W: { x: 0, y: -1 },
  S: { x: 0, y: 1 },
  A: { x: -1, y: 0 },
  D: { x: 1, y: 0 },
};

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

class SnakeGame {
  constructor(ctx) {
    this.ctx = ctx;
    this.root = ctx.root;
    this.canvas = null;
    this.g = null;
    this.frameEl = null;
    this.size = 420;
    this.cell = 21;
    this.dpr = 1;
    this.bgCanvas = null;

    this.snake = [];
    this.prevSnake = [];
    this.dir = { x: 1, y: 0 };
    this.queue = [];
    this.food = null;
    this.foodEaten = 0;
    this.score = 0;
    this.tickMs = 155;
    this.accum = 0;
    this.animTime = 0;
    this.particles = [];

    this.running = false;
    this.paused = false;
    this.ended = false;
    this.dead = false;
    this.preview = true;
    this.raf = 0;
    this.lastTs = null;
    this.pointer = null;

    this.loop = this.loop.bind(this);
    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    this.onPointerCancel = this.onPointerCancel.bind(this);
  }

  /* ---------- 生命周期 ---------- */
  mount() {
    this.root.innerHTML = `
      <div class="g-snake">
        <div class="g-snake-frame">
          <canvas class="g-snake-canvas" aria-label="贪吃蛇游戏画面"></canvas>
        </div>
        <div class="touch-controls snake-pad" role="group" aria-label="方向键">
          <button type="button" class="tc-btn tc-up" data-dir="up" aria-label="向上">${icon('arrowUp')}</button>
          <button type="button" class="tc-btn tc-left" data-dir="left" aria-label="向左">${icon('arrowLeft')}</button>
          <button type="button" class="tc-btn tc-down" data-dir="down" aria-label="向下">${icon('arrowDown')}</button>
          <button type="button" class="tc-btn tc-right" data-dir="right" aria-label="向右">${icon('arrowRight')}</button>
        </div>
      </div>`;

    this.frameEl = this.root.querySelector('.g-snake-frame');
    this.canvas = this.root.querySelector('.g-snake-canvas');
    this.g = this.canvas.getContext('2d');
    this.padEl = this.root.querySelector('.snake-pad');

    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerCancel);
    this.padEl.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-dir]');
      if (!btn) return;
      const map = {
        up: { x: 0, y: -1 },
        down: { x: 0, y: 1 },
        left: { x: -1, y: 0 },
        right: { x: 1, y: 0 },
      };
      this.setDirection(map[btn.dataset.dir]);
    });

    this.resizeObserver = new ResizeObserver(() => {
      if (!this.canvas) return;
      this.resizeCanvas();
    });
    this.resizeObserver.observe(this.frameEl);

    this.setupPreview();
    requestAnimationFrame(() => {
      if (this.canvas) this.resizeCanvas();
    });
  }

  setupPreview() {
    this.stopLoop();
    this.running = false;
    this.paused = false;
    this.ended = false;
    this.dead = false;
    this.preview = true;
    this.queue = [];
    this.dir = { x: 1, y: 0 };
    this.snake = [
      { x: 9, y: 10 },
      { x: 8, y: 10 },
      { x: 7, y: 10 },
      { x: 6, y: 10 },
      { x: 6, y: 11 },
      { x: 6, y: 12 },
      { x: 7, y: 12 },
    ];
    this.prevSnake = this.snake.map((s) => ({ ...s }));
    this.food = { x: 13, y: 7 };
    this.foodEaten = 0;
    this.score = 0;
    this.tickMs = 155;
    this.accum = 0;
    this.animTime = 0;
    this.particles = [];
    this.ctx.setScore(0);
    this.ctx.setStats({ 长度: '3', 速度: '1×' });
    if (this.g) this.resizeCanvas();
  }

  reset() {
    this.setupPreview();
  }

  start() {
    this.stopLoop();
    this.running = true;
    this.paused = false;
    this.ended = false;
    this.dead = false;
    this.preview = false;
    this.queue = [];
    this.dir = { x: 1, y: 0 };
    this.snake = [
      { x: 8, y: 10 },
      { x: 7, y: 10 },
      { x: 6, y: 10 },
    ];
    this.prevSnake = this.snake.map((s) => ({ ...s }));
    this.foodEaten = 0;
    this.score = 0;
    this.tickMs = 155;
    this.accum = 0;
    this.animTime = 0;
    this.particles = [];
    this.placeFood();
    this.ctx.setScore(0);
    this.ctx.setStats({ 长度: '3', 速度: '1×' });
    this.resizeCanvas();
    this.lastTs = null;
    this.raf = requestAnimationFrame(this.loop);
  }

  pause() {
    if (this.ended) return;
    this.paused = true;
    this.running = false;
    this.queue = [];
    this.stopLoop();
    this.draw(1);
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
    this.resizeObserver?.disconnect();
    this.canvas?.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerCancel);
  }

  stopLoop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /* ---------- 游戏逻辑 ---------- */
  placeFood() {
    const occupied = new Set(this.snake.map((s) => `${s.x},${s.y}`));
    const empty = [];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (!occupied.has(`${x},${y}`)) empty.push({ x, y });
      }
    }
    this.food = empty.length ? empty[Math.floor(Math.random() * empty.length)] : null;
  }

  setDirection(dir) {
    if (!this.running || this.paused || this.ended || !dir) return;
    const last = this.queue.length ? this.queue[this.queue.length - 1] : this.dir;
    if (dir.x === -last.x && dir.y === -last.y) return;
    if (dir.x === last.x && dir.y === last.y) return;
    if (this.queue.length < 2) this.queue.push(dir);
  }

  step() {
    if (this.ended) return;
    if (this.queue.length) {
      const next = this.queue.shift();
      if (!(next.x === -this.dir.x && next.y === -this.dir.y)) this.dir = next;
    }

    const head = this.snake[0];
    const nextHead = { x: head.x + this.dir.x, y: head.y + this.dir.y };
    const willEat = Boolean(this.food && nextHead.x === this.food.x && nextHead.y === this.food.y);

    if (nextHead.x < 0 || nextHead.x >= COLS || nextHead.y < 0 || nextHead.y >= ROWS) {
      this.die('wall');
      return;
    }

    const limit = willEat ? this.snake.length : this.snake.length - 1;
    for (let i = 0; i < limit; i++) {
      if (this.snake[i].x === nextHead.x && this.snake[i].y === nextHead.y) {
        this.die('self');
        return;
      }
    }

    this.prevSnake = this.snake.map((s) => ({ ...s }));
    this.snake.unshift(nextHead);

    if (willEat) {
      this.foodEaten += 1;
      this.score += 10;
      this.ctx.setScore(this.score);
      this.ctx.play('eat');
      this.spawnParticles(this.food.x, this.food.y);
      const level = Math.min(5, 1 + Math.floor(this.foodEaten / 3));
      this.tickMs = 155 - (level - 1) * 20;
      this.ctx.setStats({ 长度: String(this.snake.length), 速度: `${level}×` });
      if (this.snake.length >= COLS * ROWS) {
        this.win();
        return;
      }
      this.placeFood();
    } else {
      this.snake.pop();
    }
  }

  win() {
    this.ended = true;
    this.running = false;
    this.stopLoop();
    this.prevSnake = this.snake.map((s) => ({ ...s }));
    this.draw(1);
    this.ctx.finish({
      outcome: 'won',
      title: '满屏啦！',
      message: '整块场地都被你吃满了，真正的贪吃蛇大师。',
    });
  }

  die(cause) {
    this.ended = true;
    this.running = false;
    this.dead = true;
    this.stopLoop();
    this.prevSnake = this.snake.map((s) => ({ ...s }));
    this.draw(1);
    this.ctx.finish({
      outcome: 'over',
      title: cause === 'wall' ? '撞到墙了' : '咬到自己了',
      message: `本局吃了 ${this.foodEaten} 个苹果，蛇身长到 ${this.snake.length} 节。`,
    });
  }

  loop(ts) {
    if (!this.running) return;
    if (this.lastTs == null) this.lastTs = ts;
    let dt = ts - this.lastTs;
    this.lastTs = ts;
    if (dt > 120) dt = 120;
    this.animTime += dt;
    this.accum += dt;

    let guard = 0;
    while (this.accum >= this.tickMs && this.running && guard < 4) {
      guard += 1;
      this.accum -= this.tickMs;
      this.step();
    }

    this.updateParticles(dt);
    this.draw(this.running ? clamp(this.accum / this.tickMs, 0, 1) : 1);
    if (this.running) this.raf = requestAnimationFrame(this.loop);
  }

  spawnParticles(cx, cy) {
    const px = (cx + 0.5) * this.cell;
    const py = (cy + 0.5) * this.cell;
    const colors = ['#FF5B35', '#FFD84D', '#FFF9EC', '#FF9D3D'];
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.5;
      const speed = 50 + Math.random() * 120;
      this.particles.push({
        x: px,
        y: py,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 420 + Math.random() * 260,
        size: Math.max(2, this.cell * (0.08 + Math.random() * 0.1)),
        color: colors[i % colors.length],
      });
    }
  }

  updateParticles(dt) {
    if (!this.particles.length) return;
    for (const p of this.particles) {
      p.life += dt;
      p.x += (p.vx * dt) / 1000;
      p.y += (p.vy * dt) / 1000;
      p.vy += 260 * (dt / 1000);
    }
    this.particles = this.particles.filter((p) => p.life < p.maxLife);
  }

  /* ---------- 输入 ---------- */
  handleKeyDown(event) {
    const dir = KEY_DIR[event.key];
    if (!dir) return;
    event.preventDefault();
    if (event.repeat) return;
    this.setDirection(dir);
  }

  onPointerDown(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (!this.running || this.paused || this.ended) return;
    this.pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  onPointerUp(event) {
    if (!this.pointer || this.pointer.id !== event.pointerId) return;
    const { x, y } = this.pointer;
    this.pointer = null;
    const dx = event.clientX - x;
    const dy = event.clientY - y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
    if (Math.abs(dx) > Math.abs(dy)) this.setDirection({ x: dx > 0 ? 1 : -1, y: 0 });
    else this.setDirection({ x: 0, y: dy > 0 ? 1 : -1 });
  }

  onPointerCancel() {
    this.pointer = null;
  }

  /* ---------- 渲染 ---------- */
  resizeCanvas() {
    if (!this.canvas || !this.frameEl) return;
    const rect = this.frameEl.getBoundingClientRect();
    const cssSize = Math.max(200, Math.round(rect.width || 420));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pxSize = Math.round(cssSize * dpr);
    this.size = cssSize;
    this.cell = cssSize / COLS;
    this.dpr = dpr;
    if (this.canvas.width !== pxSize || this.canvas.height !== pxSize) {
      this.canvas.width = pxSize;
      this.canvas.height = pxSize;
    }
    this.buildBackground();
    const progress = this.running ? clamp(this.accum / this.tickMs, 0, 1) : 1;
    this.draw(progress);
  }

  buildBackground() {
    const c = document.createElement('canvas');
    c.width = this.canvas.width;
    c.height = this.canvas.height;
    const g = c.getContext('2d');
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const s = this.size;
    const grad = g.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, '#10271F');
    grad.addColorStop(1, '#0A1714');
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);

    const glow = g.createRadialGradient(s * 0.72, s * 0.18, 0, s * 0.72, s * 0.18, s * 0.85);
    glow.addColorStop(0, 'rgba(46, 211, 163, 0.16)');
    glow.addColorStop(1, 'rgba(46, 211, 163, 0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, s, s);

    g.fillStyle = 'rgba(255, 249, 236, 0.11)';
    const step = s / COLS;
    const dot = Math.max(0.7, step * 0.036);
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        g.beginPath();
        g.arc((x + 0.5) * step, (y + 0.5) * step, dot, 0, Math.PI * 2);
        g.fill();
      }
    }
    this.bgCanvas = c;
  }

  draw(progress = 1) {
    if (!this.g || !this.canvas) return;
    const g = this.g;
    const s = this.size;
    const cell = this.cell;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, s, s);
    if (this.bgCanvas) g.drawImage(this.bgCanvas, 0, 0, s, s);

    // 苹果
    if (this.food) {
      const pulse = 1 + 0.055 * Math.sin(this.animTime / 170);
      const fx = (this.food.x + 0.5) * cell;
      const fy = (this.food.y + 0.5) * cell;
      const r = cell * 0.33 * pulse;
      g.save();
      g.shadowColor = 'rgba(255, 91, 53, 0.65)';
      g.shadowBlur = cell * 0.7;
      g.fillStyle = '#FF5B35';
      g.beginPath();
      g.arc(fx, fy + cell * 0.03, r, 0, Math.PI * 2);
      g.fill();
      g.restore();
      g.fillStyle = 'rgba(255, 249, 236, 0.72)';
      g.beginPath();
      g.ellipse(fx - r * 0.32, fy - r * 0.34, r * 0.26, r * 0.16, -0.5, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#5FBF6E';
      g.strokeStyle = '#141824';
      g.lineWidth = Math.max(1, cell * 0.045);
      g.beginPath();
      g.ellipse(fx + r * 0.34, fy - r * 0.88, r * 0.42, r * 0.2, -0.55, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.strokeStyle = '#7A4A2A';
      g.lineWidth = Math.max(1.2, cell * 0.06);
      g.beginPath();
      g.moveTo(fx, fy - r * 0.8);
      g.quadraticCurveTo(fx + r * 0.12, fy - r * 1.18, fx + r * 0.3, fy - r * 1.22);
      g.stroke();
    }

    // 粒子
    for (const p of this.particles) {
      const alpha = 1 - p.life / p.maxLife;
      g.globalAlpha = Math.max(0, alpha);
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;

    // 蛇身（从尾到头绘制，头在最上层）
    const len = this.snake.length;
    for (let i = len - 1; i >= 0; i--) {
      const cur = this.snake[i];
      const prev = this.prevSnake[i] || cur;
      const x = lerp(prev.x, cur.x, progress);
      const y = lerp(prev.y, cur.y, progress);
      const px = (x + 0.5) * cell;
      const py = (y + 0.5) * cell;
      const ratio = len <= 1 ? 0 : i / (len - 1);
      const size = i === 0 ? cell * 0.9 : cell * (0.86 - ratio * 0.1);

      if (i === 0) {
        g.save();
        g.shadowColor = 'rgba(255, 216, 77, 0.45)';
        g.shadowBlur = cell * 0.65;
        g.fillStyle = '#FFE45C';
        roundRect(g, px - size / 2, py - size / 2, size, size, cell * 0.3);
        g.fill();
        g.restore();
        g.strokeStyle = 'rgba(20, 24, 36, 0.55)';
        g.lineWidth = Math.max(1.2, cell * 0.055);
        roundRect(g, px - size / 2, py - size / 2, size, size, cell * 0.3);
        g.stroke();
        // 高光
        g.fillStyle = 'rgba(255, 249, 236, 0.55)';
        roundRect(g, px - size * 0.32, py - size * 0.34, size * 0.34, size * 0.16, cell * 0.09);
        g.fill();

        // 眼睛朝向移动方向
        const dx = this.dir.x;
        const dy = this.dir.y;
        const perpX = -dy;
        const perpY = dx;
        const forward = cell * 0.17;
        const side = cell * 0.17;
        const eyeR = cell * 0.1;
        for (const sign of [-1, 1]) {
          const ex = px + dx * forward + perpX * side * sign;
          const ey = py + dy * forward + perpY * side * sign;
          if (this.dead) {
            g.strokeStyle = '#141824';
            g.lineWidth = Math.max(1.6, cell * 0.075);
            g.beginPath();
            g.moveTo(ex - eyeR * 0.7, ey - eyeR * 0.7);
            g.lineTo(ex + eyeR * 0.7, ey + eyeR * 0.7);
            g.moveTo(ex + eyeR * 0.7, ey - eyeR * 0.7);
            g.lineTo(ex - eyeR * 0.7, ey + eyeR * 0.7);
            g.stroke();
          } else {
            g.fillStyle = '#FFF9EC';
            g.beginPath();
            g.arc(ex, ey, eyeR, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#141824';
            g.beginPath();
            g.arc(ex + dx * eyeR * 0.35, ey + dy * eyeR * 0.35, eyeR * 0.52, 0, Math.PI * 2);
            g.fill();
          }
        }
      } else {
        const light = 60 - ratio * 22;
        g.fillStyle = `hsl(160, 68%, ${light}%)`;
        roundRect(g, px - size / 2, py - size / 2, size, size, cell * 0.28);
        g.fill();
        g.fillStyle = 'rgba(255, 255, 255, 0.22)';
        roundRect(g, px - size * 0.3, py - size * 0.32, size * 0.38, size * 0.16, cell * 0.08);
        g.fill();
        g.strokeStyle = 'rgba(20, 24, 36, 0.28)';
        g.lineWidth = Math.max(1, cell * 0.045);
        roundRect(g, px - size / 2, py - size / 2, size, size, cell * 0.28);
        g.stroke();
      }
    }
  }
}

export function createGame(ctx) {
  return new SnakeGame(ctx);
}
