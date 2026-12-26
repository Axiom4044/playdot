/**
 * 打砖块：Canvas 物理、四关阵型、鼠标 / 触控拖动、键盘与触控按钮、粒子反馈。
 */
import { icon } from '../core/icons.js';
import { clamp } from '../core/format.js';

const W = 600;
const H = 480;
const BRICK_SIDE = 40;
const BRICK_TOP = 58;
const BRICK_COLS = 8;
const BRICK_GAP = 7;
const BRICK_W = (W - BRICK_SIDE * 2 - (BRICK_COLS - 1) * BRICK_GAP) / BRICK_COLS;
const BRICK_H = 21;
const BRICK_ROW_GAP = 8;
const ROW_COLORS = ['#FF5B35', '#FF9D3D', '#FFD84D', '#2ED3A3', '#7CD4FF', '#B9AAFF'];
const ROW_POINTS = [50, 40, 30, 20, 10, 10];

const LEVELS = [
  {
    name: '开场',
    rows: ['11111111', '11111111', '11111111', '11111111', '11111111'],
  },
  {
    name: '棋盘',
    rows: ['10101010', '01010101', '10101010', '01010101', '10101010', '01010101'],
  },
  {
    name: '拱门',
    rows: ['11111111', '11111111', '11000011', '11000011', '11000011', '11111111'],
  },
  {
    name: '爱心',
    rows: ['01100110', '11111111', '11111111', '01111110', '00111100', '00011000'],
  },
];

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

class BreakoutGame {
  constructor(ctx) {
    this.ctx = ctx;
    this.root = ctx.root;
    this.canvas = null;
    this.g = null;
    this.frameEl = null;
    this.metrics = { w: 600, h: 480, dpr: 1 };

    this.started = false;
    this.paused = false;
    this.ended = false;
    this.running = false;
    this.raf = 0;
    this.lastTs = null;
    this.time = 0;

    this.levelIndex = 0;
    this.lives = 3;
    this.score = 0;
    this.bricksBroken = 0;
    this.bricks = [];
    this.particles = [];
    this.trail = [];
    this.keys = { left: false, right: false };
    this.paddle = { x: W / 2, y: H - 32, w: 104, h: 14, speed: 520 };
    this.ball = { x: W / 2, y: H - 50, r: 7, vx: 0, vy: 0, attached: true, speed: 330 };
    this.banner = null;
    this.launchSign = 1;
    this.dragging = false;
    this.dragPointer = null;

    this.stars = Array.from({ length: 42 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 0.7 + Math.random() * 1.5,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 1.1,
    }));

    this.loop = this.loop.bind(this);
    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    this.onTouchDown = this.onTouchDown.bind(this);
    this.onTouchUp = this.onTouchUp.bind(this);
    this.onTouchClick = this.onTouchClick.bind(this);
  }

  /* ---------- 生命周期 ---------- */
  mount() {
    this.root.innerHTML = `
      <div class="g-breakout">
        <div class="g-breakout-frame">
          <canvas class="g-breakout-canvas" aria-label="打砖块游戏画面"></canvas>
        </div>
        <div class="touch-controls breakout-pad" role="group" aria-label="打砖块触控按键">
          <button type="button" class="tc-btn" data-action="left" aria-label="向左移动球拍">${icon('arrowLeft')}</button>
          <button type="button" class="tc-btn tc-launch" data-action="launch" aria-label="发球">${icon('play')}<span>发球</span></button>
          <button type="button" class="tc-btn" data-action="right" aria-label="向右移动球拍">${icon('arrowRight')}</button>
        </div>
      </div>`;

    this.frameEl = this.root.querySelector('.g-breakout-frame');
    this.canvas = this.root.querySelector('.g-breakout-canvas');
    this.g = this.canvas.getContext('2d');
    this.padEl = this.root.querySelector('.breakout-pad');

    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerUp);
    this.padEl.addEventListener('pointerdown', this.onTouchDown);
    this.padEl.addEventListener('click', this.onTouchClick);
    window.addEventListener('pointerup', this.onTouchUp);
    window.addEventListener('pointercancel', this.onTouchUp);

    this.resizeObserver = new ResizeObserver(() => {
      if (this.canvas) this.resizeCanvas();
    });
    this.resizeObserver.observe(this.frameEl);

    this.setupPreview();
    requestAnimationFrame(() => {
      if (this.canvas) this.resizeCanvas();
    });
  }

  setupPreview() {
    this.stopLoop();
    this.started = false;
    this.paused = false;
    this.ended = false;
    this.running = false;
    this.time = 0;
    this.levelIndex = 0;
    this.lives = 3;
    this.score = 0;
    this.bricksBroken = 0;
    this.particles = [];
    this.trail = [];
    this.keys = { left: false, right: false };
    this.launchSign = 1;
    this.dragging = false;
    this.setupLevel(0, true);
    this.ctx.setScore(0);
    this.ctx.setStats({ 关卡: `1 / ${LEVELS.length}`, 生命: '3' });
    if (this.g) this.draw();
  }

  reset() {
    this.setupPreview();
  }

  start() {
    this.stopLoop();
    this.started = true;
    this.paused = false;
    this.ended = false;
    this.running = true;
    this.time = 0;
    this.levelIndex = 0;
    this.lives = 3;
    this.score = 0;
    this.bricksBroken = 0;
    this.particles = [];
    this.trail = [];
    this.keys = { left: false, right: false };
    this.launchSign = 1;
    this.dragging = false;
    this.ctx.setScore(0);
    this.setupLevel(0, false);
    this.ctx.setStats({ 关卡: `1 / ${LEVELS.length}`, 生命: '3' });
    this.resizeCanvas();
    this.lastTs = null;
    this.raf = requestAnimationFrame(this.loop);
  }

  pause() {
    if (this.ended) return;
    this.paused = true;
    this.running = false;
    this.keys = { left: false, right: false };
    this.dragging = false;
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
    this.resizeObserver?.disconnect();
    this.canvas?.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas?.removeEventListener('pointermove', this.onPointerMove);
    this.canvas?.removeEventListener('pointerup', this.onPointerUp);
    this.canvas?.removeEventListener('pointercancel', this.onPointerUp);
    this.padEl?.removeEventListener('pointerdown', this.onTouchDown);
    this.padEl?.removeEventListener('click', this.onTouchClick);
    window.removeEventListener('pointerup', this.onTouchUp);
    window.removeEventListener('pointercancel', this.onTouchUp);
  }

  stopLoop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /* ---------- 关卡与状态 ---------- */
  setupLevel(index, preview) {
    this.levelIndex = index;
    const level = LEVELS[index];
    this.bricks = [];
    level.rows.forEach((row, r) => {
      [...row].forEach((ch, c) => {
        if (ch !== '1') return;
        this.bricks.push({
          x: BRICK_SIDE + c * (BRICK_W + BRICK_GAP),
          y: BRICK_TOP + r * (BRICK_H + BRICK_ROW_GAP),
          w: BRICK_W,
          h: BRICK_H,
          row: r,
          col: c,
          color: ROW_COLORS[r % ROW_COLORS.length],
          points: ROW_POINTS[Math.min(r, ROW_POINTS.length - 1)],
          alive: true,
        });
      });
    });
    this.paddle.x = W / 2;
    this.paddle.y = H - 32;
    this.ball.speed = 330 + index * 36;
    this.ball.r = 7;
    this.ball.attached = true;
    this.particles = [];
    this.trail = [];
    this.attachBall();
    this.ctx.setStats({ 关卡: `${index + 1} / ${LEVELS.length}`, 生命: String(this.lives) });
    if (!preview) {
      this.banner = { text: `第 ${index + 1} 关 · ${level.name}`, until: this.time + 1500 };
    } else {
      this.banner = null;
    }
  }

  attachBall() {
    this.ball.attached = true;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.x = this.paddle.x;
    this.ball.y = this.paddle.y - this.ball.r - 3;
    this.trail = [];
  }

  launch() {
    if (!this.started || this.paused || this.ended || !this.running) return;
    if (!this.ball.attached) return;
    this.ball.attached = false;
    const sign = this.keys.left ? -1 : this.keys.right ? 1 : this.launchSign;
    this.launchSign *= -1;
    const angle = 0.22 * sign;
    this.ball.vx = this.ball.speed * Math.sin(angle);
    this.ball.vy = -this.ball.speed * Math.cos(angle);
    this.trail = [];
    this.ctx.play('launch');
  }

  handleLevelClear() {
    const bonus = 200 + this.lives * 50;
    this.score += bonus;
    this.ctx.setScore(this.score);
    if (this.levelIndex >= LEVELS.length - 1) {
      this.ended = true;
      this.started = false;
      this.running = false;
      this.stopLoop();
      this.draw();
      this.ctx.finish({
        outcome: 'won',
        title: '全部通关！',
        message: `四关全部击破，还剩 ${this.lives} 条命，收下 ${bonus} 分通关奖励。`,
      });
      return;
    }
    this.setupLevel(this.levelIndex + 1, false);
    this.ctx.play('levelup');
    this.draw();
  }

  handleLifeLost() {
    this.lives -= 1;
    this.ctx.setStats({ 关卡: `${this.levelIndex + 1} / ${LEVELS.length}`, 生命: String(Math.max(0, this.lives)) });
    this.trail = [];
    this.ctx.play('hurt');
    if (this.lives <= 0) {
      this.ended = true;
      this.started = false;
      this.running = false;
      this.stopLoop();
      this.draw();
      this.ctx.finish({
        outcome: 'over',
        title: '小球掉光了',
        message: `打到第 ${this.levelIndex + 1} 关，一共击碎了 ${this.bricksBroken} 块砖。`,
      });
      return;
    }
    this.paddle.x = W / 2;
    this.ball.speed = 330 + this.levelIndex * 36;
    this.attachBall();
    this.draw();
  }

  /* ---------- 主循环 ---------- */
  loop(ts) {
    if (!this.running) return;
    if (this.lastTs == null) this.lastTs = ts;
    let dt = ts - this.lastTs;
    this.lastTs = ts;
    if (dt > 40) dt = 40;
    this.time += dt;

    this.updatePaddle(dt);
    this.updateBall(dt);
    this.updateParticles(dt);
    this.draw();

    if (this.running) this.raf = requestAnimationFrame(this.loop);
  }

  updatePaddle(dt) {
    let moved = false;
    if (this.keys.left) {
      this.paddle.x -= this.paddle.speed * (dt / 1000);
      moved = true;
    }
    if (this.keys.right) {
      this.paddle.x += this.paddle.speed * (dt / 1000);
      moved = true;
    }
    if (moved) {
      this.paddle.x = clamp(this.paddle.x, this.paddle.w / 2 + 8, W - this.paddle.w / 2 - 8);
      if (this.ball.attached) this.attachBall();
    }
  }

  updateBall(dt) {
    if (!this.running || this.ended) return;
    const ball = this.ball;
    if (ball.attached) {
      ball.x = this.paddle.x;
      ball.y = this.paddle.y - ball.r - 3;
      return;
    }

    const speed = Math.hypot(ball.vx, ball.vy) || ball.speed;
    const dtSec = dt / 1000;
    const totalDist = speed * dtSec;
    const steps = Math.max(1, Math.ceil(totalDist / 4));
    const stepSec = dtSec / steps;

    for (let step = 0; step < steps; step++) {
      ball.x += ball.vx * stepSec;
      ball.y += ball.vy * stepSec;

      // 墙壁
      if (ball.x - ball.r < 0) {
        ball.x = ball.r;
        ball.vx = Math.abs(ball.vx);
      } else if (ball.x + ball.r > W) {
        ball.x = W - ball.r;
        ball.vx = -Math.abs(ball.vx);
      }
      if (ball.y - ball.r < 0) {
        ball.y = ball.r;
        ball.vy = Math.abs(ball.vy);
      }

      // 球拍
      const p = this.paddle;
      if (
        ball.vy > 0 &&
        ball.y + ball.r >= p.y &&
        ball.y - ball.r <= p.y + p.h &&
        ball.x >= p.x - p.w / 2 - ball.r &&
        ball.x <= p.x + p.w / 2 + ball.r
      ) {
        ball.y = p.y - ball.r;
        const hit = clamp((ball.x - p.x) / (p.w / 2), -1, 1);
        let angle = hit * 1.05;
        if (Math.abs(angle) < 0.12) angle = 0.12 * (hit >= 0 ? 1 : -1);
        ball.speed = Math.min(540, ball.speed + 5);
        const newSpeed = ball.speed;
        ball.vx = newSpeed * Math.sin(angle);
        ball.vy = -newSpeed * Math.cos(angle);
        this.ctx.play('bounce');
        this.spawnParticles(ball.x, p.y, ['#FFF9EC', '#FFD84D'], 4, 80);
      }

      // 砖块
      for (const brick of this.bricks) {
        if (!brick.alive) continue;
        const cx = clamp(ball.x, brick.x, brick.x + brick.w);
        const cy = clamp(ball.y, brick.y, brick.y + brick.h);
        const dx = ball.x - cx;
        const dy = ball.y - cy;
        if (dx * dx + dy * dy > ball.r * ball.r) continue;

        brick.alive = false;
        this.bricksBroken += 1;
        this.score += brick.points;
        this.ctx.setScore(this.score);
        this.ctx.play('brick');
        this.spawnParticles(brick.x + brick.w / 2, brick.y + brick.h / 2, [brick.color, '#FFF9EC', '#FFD84D'], 9, 190);

        const overlapX = brick.w / 2 + ball.r - Math.abs(ball.x - (brick.x + brick.w / 2));
        const overlapY = brick.h / 2 + ball.r - Math.abs(ball.y - (brick.y + brick.h / 2));
        if (overlapX < overlapY) {
          ball.vx = -ball.vx;
          ball.x += ball.vx > 0 ? overlapX + 0.2 : -(overlapX + 0.2);
        } else {
          ball.vy = -ball.vy;
          ball.y += ball.vy > 0 ? overlapY + 0.2 : -(overlapY + 0.2);
        }
        break;
      }

      // 掉出底部
      if (ball.y - ball.r > H + 4) {
        this.handleLifeLost();
        return;
      }

      // 全部击碎
      if (!this.bricks.some((b) => b.alive)) {
        this.handleLevelClear();
        return;
      }
    }

    this.trail.push({ x: ball.x, y: ball.y });
    if (this.trail.length > 9) this.trail.shift();
  }

  spawnParticles(x, y, colors, count, speed = 160) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.6;
      const v = speed * (0.35 + Math.random() * 0.75);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 40,
        life: 0,
        maxLife: 300 + Math.random() * 300,
        size: 2 + Math.random() * 3.4,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  }

  updateParticles(dt) {
    if (!this.particles.length) return;
    for (const p of this.particles) {
      p.life += dt;
      p.x += (p.vx * dt) / 1000;
      p.y += (p.vy * dt) / 1000;
      p.vy += 320 * (dt / 1000);
    }
    this.particles = this.particles.filter((p) => p.life < p.maxLife);
  }

  /* ---------- 输入 ---------- */
  handleKeyDown(event) {
    if (!this.started || this.paused || this.ended) return;
    const key = event.key;
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
      event.preventDefault();
      this.keys.left = true;
    } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
      event.preventDefault();
      this.keys.right = true;
    } else if (key === ' ') {
      event.preventDefault();
      if (!event.repeat) this.launch();
    }
  }

  handleKeyUp(event) {
    const key = event.key;
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') this.keys.left = false;
    if (key === 'ArrowRight' || key === 'd' || key === 'D') this.keys.right = false;
  }

  movePaddleTo(clientX) {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width) return;
    const logicalX = ((clientX - rect.left) / rect.width) * W;
    this.paddle.x = clamp(logicalX, this.paddle.w / 2 + 8, W - this.paddle.w / 2 - 8);
    if (this.ball.attached) this.attachBall();
  }

  onPointerDown(event) {
    if (!this.started || this.paused || this.ended) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    this.dragging = true;
    this.dragPointer = event.pointerId;
    this.keys.left = false;
    this.keys.right = false;
    try {
      this.canvas.setPointerCapture(event.pointerId);
    } catch {
      /* ignore */
    }
    this.movePaddleTo(event.clientX);
    if (this.ball.attached) this.launch();
  }

  onPointerMove(event) {
    if (!this.started || this.paused || this.ended) return;
    if (event.pointerType === 'mouse' || this.dragging) {
      this.keys.left = false;
      this.keys.right = false;
      this.movePaddleTo(event.clientX);
    }
  }

  onPointerUp(event) {
    if (this.dragPointer === event.pointerId) {
      this.dragging = false;
      this.dragPointer = null;
      try {
        this.canvas.releasePointerCapture(event.pointerId);
      } catch {
        /* ignore */
      }
    }
  }

  onTouchDown(event) {
    if (!this.started || this.paused || this.ended) return;
    const btn = event.target.closest('[data-action]');
    if (!btn) return;
    event.preventDefault();
    const action = btn.dataset.action;
    if (action === 'left') this.keys.left = true;
    else if (action === 'right') this.keys.right = true;
    else if (action === 'launch') this.launch();
  }

  onTouchUp() {
    this.keys.left = false;
    this.keys.right = false;
  }

  onTouchClick(event) {
    if (event.detail !== 0) return;
    if (!this.started || this.paused || this.ended) return;
    const btn = event.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'launch') this.launch();
    else if (action === 'left') this.movePaddleBy(-24);
    else if (action === 'right') this.movePaddleBy(24);
  }

  movePaddleBy(dx) {
    this.paddle.x = clamp(this.paddle.x + dx, this.paddle.w / 2 + 8, W - this.paddle.w / 2 - 8);
    if (this.ball.attached) this.attachBall();
  }

  /* ---------- 画布 ---------- */
  resizeCanvas() {
    if (!this.canvas || !this.frameEl) return;
    const rect = this.frameEl.getBoundingClientRect();
    const w = Math.max(200, Math.round(rect.width || 600));
    const h = Math.max(160, Math.round(rect.height || (w * 4) / 5));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pxW = Math.round(w * dpr);
    const pxH = Math.round(h * dpr);
    if (this.canvas.width !== pxW || this.canvas.height !== pxH) {
      this.canvas.width = pxW;
      this.canvas.height = pxH;
    }
    this.metrics = { w, h, dpr };
    this.draw();
  }

  draw() {
    if (!this.g || !this.canvas) return;
    const g = this.g;
    const { w, h, dpr } = this.metrics;
    g.setTransform((dpr * w) / W, 0, 0, (dpr * h) / H, 0, 0);
    g.clearRect(0, 0, W, H);

    // 背景
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#11162B');
    bg.addColorStop(0.55, '#0C1020');
    bg.addColorStop(1, '#080B16');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    const glow = g.createRadialGradient(W * 0.78, H * 0.16, 0, W * 0.78, H * 0.16, W * 0.72);
    glow.addColorStop(0, 'rgba(124, 212, 255, 0.15)');
    glow.addColorStop(1, 'rgba(124, 212, 255, 0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, W, H);

    // 星点
    for (const s of this.stars) {
      const twinkle = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(this.time / 900 + s.phase));
      g.globalAlpha = twinkle;
      g.fillStyle = '#FFF9EC';
      g.beginPath();
      g.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;

    // 砖块
    for (const b of this.bricks) {
      if (!b.alive) continue;
      g.save();
      g.shadowColor = 'rgba(0,0,0,0.35)';
      g.shadowBlur = 6;
      g.shadowOffsetY = 2;
      g.fillStyle = b.color;
      roundRectPath(g, b.x, b.y, b.w, b.h, 6);
      g.fill();
      g.restore();

      g.fillStyle = 'rgba(255, 255, 255, 0.36)';
      roundRectPath(g, b.x + 5, b.y + 3.5, b.w - 10, 4, 2);
      g.fill();

      g.fillStyle = 'rgba(20, 24, 36, 0.18)';
      roundRectPath(g, b.x + 4, b.y + b.h - 6, b.w - 8, 3, 1.5);
      g.fill();

      g.strokeStyle = 'rgba(20, 24, 36, 0.72)';
      g.lineWidth = 1.5;
      roundRectPath(g, b.x, b.y, b.w, b.h, 6);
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

    // 球尾迹
    for (let i = 0; i < this.trail.length; i++) {
      const t = this.trail[i];
      const alpha = ((i + 1) / this.trail.length) * 0.28;
      g.globalAlpha = alpha;
      g.fillStyle = '#FFD84D';
      g.beginPath();
      g.arc(t.x, t.y, this.ball.r * (0.35 + 0.5 * ((i + 1) / this.trail.length)), 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;

    // 球拍
    const p = this.paddle;
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.5)';
    g.shadowBlur = 10;
    g.shadowOffsetY = 4;
    g.fillStyle = '#FFF9EC';
    roundRectPath(g, p.x - p.w / 2, p.y, p.w, p.h, p.h / 2);
    g.fill();
    g.restore();
    g.strokeStyle = '#141824';
    g.lineWidth = 2;
    roundRectPath(g, p.x - p.w / 2, p.y, p.w, p.h, p.h / 2);
    g.stroke();
    g.fillStyle = '#FF5B35';
    roundRectPath(g, p.x - 16, p.y + p.h / 2 - 2.5, 32, 5, 2.5);
    g.fill();

    // 小球
    const ball = this.ball;
    g.save();
    g.shadowColor = 'rgba(255, 216, 77, 0.9)';
    g.shadowBlur = 16;
    g.fillStyle = '#FFD84D';
    g.beginPath();
    g.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    g.fill();
    g.restore();
    g.strokeStyle = '#141824';
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = 'rgba(255, 249, 236, 0.8)';
    g.beginPath();
    g.arc(ball.x - 2.2, ball.y - 2.4, 2, 0, Math.PI * 2);
    g.fill();

    // 发球提示
    if (ball.attached && this.started && !this.ended) {
      const touchOnly = window.matchMedia?.('(hover: none), (pointer: coarse)').matches;
      const text = touchOnly ? '点击画面或「发球」' : '点击画面或按空格发球';
      const pulse = 0.72 + 0.28 * (0.5 + 0.5 * Math.sin(this.time / 280));
      g.save();
      g.globalAlpha = pulse;
      g.font = '600 15px "PingFang SC", "Microsoft YaHei", sans-serif';
      const tw = g.measureText(text).width;
      const bx = W / 2 - tw / 2 - 16;
      const by = H - 106;
      g.fillStyle = 'rgba(255, 249, 236, 0.12)';
      roundRectPath(g, bx, by, tw + 32, 32, 16);
      g.fill();
      g.strokeStyle = 'rgba(255, 249, 236, 0.3)';
      g.lineWidth = 1.2;
      roundRectPath(g, bx, by, tw + 32, 32, 16);
      g.stroke();
      g.fillStyle = '#FFF9EC';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(text, W / 2, by + 16.5);
      g.restore();
    }

    // 关卡横幅
    if (this.banner && this.time < this.banner.until) {
      const remain = this.banner.until - this.time;
      const alpha = Math.min(1, remain / 320);
      g.save();
      g.globalAlpha = alpha;
      g.font = '400 36px "Wandian Display", "PingFang SC", "Microsoft YaHei", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = 6;
      g.strokeStyle = 'rgba(8, 10, 18, 0.85)';
      g.strokeText(this.banner.text, W / 2, 318);
      g.fillStyle = '#FFF9EC';
      g.fillText(this.banner.text, W / 2, 318);
      g.restore();
    }
  }
}

export function createGame(ctx) {
  return new BreakoutGame(ctx);
}
