/**
 * 记忆翻牌：3D 翻牌动画、连续配对加分、暂停感知计时、难度切换与键盘网格导航。
 */
import { icon } from '../core/icons.js';
import { formatClock } from '../core/format.js';
import { MEMORY_ICONS } from '../ui/memory-icons.js';

const LEVELS = {
  easy: { pairs: 6, label: '轻松 6 对' },
  normal: { pairs: 8, label: '标准 8 对' },
  hard: { pairs: 12, label: '挑战 12 对' },
};

const MATCH_DELAY = 260;
const MISMATCH_DELAY = 760;

function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

class MemoryGame {
  constructor(ctx) {
    this.ctx = ctx;
    this.root = ctx.root;
    this.difficulty = 'normal';
    this.pairs = LEVELS.normal.pairs;
    this.cards = [];
    this.cardEls = [];

    this.started = false;
    this.paused = false;
    this.ended = false;
    this.locked = false;
    this.firstIndex = null;
    this.moves = 0;
    this.matches = 0;
    this.streak = 0;
    this.score = 0;
    this.focusIndex = 0;

    this.clockStarted = false;
    this.elapsedMs = 0;
    this.gameTime = 0;
    this.lastTs = null;
    this.lastShownSec = -1;
    this.raf = 0;
    this.pending = null;

    this.loop = this.loop.bind(this);
  }

  /* ---------- 生命周期 ---------- */
  mount() {
    this.root.innerHTML = `
      <div class="g-memory">
        <div class="g-memory-board" id="mem-board" data-size="normal" role="group" aria-label="记忆翻牌棋盘"></div>
        <p class="g-memory-tip">记住图案的位置，连续配对会获得额外加分</p>
      </div>`;

    this.boardEl = this.root.querySelector('#mem-board');
    this.boardEl.addEventListener('click', (event) => {
      const btn = event.target.closest('.mem-card');
      if (!btn) return;
      this.onCardClick(Number(btn.dataset.index));
    });
    this.boardEl.addEventListener('focusin', (event) => {
      const btn = event.target.closest('.mem-card');
      if (!btn) return;
      this.focusIndex = Number(btn.dataset.index);
    });

    this.setupPreview();
  }

  buildDeck(pairs) {
    const icons = MEMORY_ICONS.slice(0, pairs);
    const deck = [];
    icons.forEach((_, pairId) => {
      deck.push({ pairId, iconIndex: pairId, state: 'hidden', wrong: false });
      deck.push({ pairId, iconIndex: pairId, state: 'hidden', wrong: false });
    });
    return shuffle(deck);
  }

  buildBoard(previewOnly = true) {
    this.boardEl.dataset.size = this.difficulty;
    this.boardEl.innerHTML = '';
    this.cardEls = [];
    this.cards.forEach((card, index) => {
      const meta = MEMORY_ICONS[card.iconIndex];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mem-card';
      btn.dataset.index = String(index);
      btn.tabIndex = index === 0 ? 0 : -1;
      btn.setAttribute('aria-label', `第 ${index + 1} 张牌，未翻开`);
      btn.innerHTML = `
        <span class="mem-card-inner">
          <span class="mem-face mem-back"><span class="mem-back-star" aria-hidden="true">✦</span></span>
          <span class="mem-face mem-front" style="--icon-color:${meta.color};--icon-bg:${meta.bg}">
            <span class="mem-icon">${meta.svg}</span>
            <span class="mem-match-mark" aria-hidden="true">${icon('check')}</span>
          </span>
        </span>`;
      this.cardEls.push(btn);
      this.boardEl.appendChild(btn);
    });
    this.focusIndex = 0;
    this.cards.forEach((_, index) => this.renderCard(index));
  }

  prepare() {
    this.stopLoop();
    this.started = false;
    this.paused = false;
    this.ended = false;
    this.locked = false;
    this.firstIndex = null;
    this.moves = 0;
    this.matches = 0;
    this.streak = 0;
    this.score = 0;
    this.clockStarted = false;
    this.elapsedMs = 0;
    this.gameTime = 0;
    this.lastTs = null;
    this.lastShownSec = -1;
    this.pending = null;
    this.pairs = LEVELS[this.difficulty].pairs;
    this.cards = this.buildDeck(this.pairs);
    this.buildBoard(true);
    this.ctx.setScore(0);
    this.ctx.setStats({ 用时: '00:00', 步数: '0' });
  }

  setupPreview() {
    this.prepare();
  }

  reset() {
    this.prepare();
  }

  start() {
    this.prepare();
    this.started = true;
  }

  pause() {
    if (this.ended) return;
    this.paused = true;
    this.stopLoop();
  }

  resume() {
    if (this.ended) return;
    this.paused = false;
    if (this.clockStarted) this.scheduleLoop();
  }

  destroy() {
    this.stopLoop();
    this.pending = null;
  }

  getOptions() {
    return [
      {
        key: 'difficulty',
        label: '牌局规模',
        value: this.difficulty,
        choices: Object.entries(LEVELS).map(([value, cfg]) => ({ value, label: cfg.label })),
      },
    ];
  }

  setOption(key, value) {
    if (key !== 'difficulty' || !LEVELS[value]) return;
    this.difficulty = value;
    this.prepare();
  }

  /* ---------- 计时与任务 ---------- */
  startClock() {
    if (this.clockStarted) return;
    this.clockStarted = true;
    this.elapsedMs = 0;
    this.gameTime = 0;
    this.lastShownSec = -1;
    this.lastTs = null;
    this.updateClockDisplay(true);
    this.scheduleLoop();
  }

  scheduleLoop() {
    this.stopLoop();
    this.lastTs = null;
    this.raf = requestAnimationFrame(this.loop);
  }

  loop(ts) {
    if (!this.clockStarted || this.paused || this.ended) return;
    if (this.lastTs == null) this.lastTs = ts;
    let dt = ts - this.lastTs;
    this.lastTs = ts;
    if (dt > 120) dt = 120;
    this.elapsedMs += dt;
    this.gameTime += dt;
    this.updateClockDisplay();

    if (this.pending && this.gameTime >= this.pending.at) {
      const task = this.pending;
      this.pending = null;
      task.fn();
      if (this.ended) return;
    }

    if (this.clockStarted && !this.paused && !this.ended) {
      this.raf = requestAnimationFrame(this.loop);
    }
  }

  stopLoop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.lastTs = null;
  }

  updateClockDisplay(force = false) {
    const sec = Math.floor(this.elapsedMs / 1000);
    if (force || sec !== this.lastShownSec) {
      this.lastShownSec = sec;
      this.ctx.setStats({ 用时: formatClock(this.elapsedMs) });
    }
  }

  /* ---------- 翻牌逻辑 ---------- */
  onCardClick(index) {
    if (!this.started || this.paused || this.ended || this.locked) return;
    const card = this.cards[index];
    if (!card || card.state !== 'hidden') return;
    if (this.firstIndex === index) return;

    if (!this.clockStarted) this.startClock();

    card.state = 'flipped';
    this.focusIndex = index;
    this.renderCard(index);
    this.ctx.play('flip');

    if (this.firstIndex == null) {
      this.firstIndex = index;
      return;
    }

    const firstIndex = this.firstIndex;
    const first = this.cards[firstIndex];
    this.moves += 1;
    this.ctx.setStats({ 步数: String(this.moves) });
    this.locked = true;

    if (first.pairId === card.pairId) {
      this.pending = {
        at: this.gameTime + MATCH_DELAY,
        fn: () => this.resolveMatch(firstIndex, index),
      };
    } else {
      first.wrong = true;
      card.wrong = true;
      this.renderCard(firstIndex);
      this.renderCard(index);
      this.pending = {
        at: this.gameTime + MISMATCH_DELAY,
        fn: () => this.resolveMismatch(firstIndex, index),
      };
    }
  }

  resolveMatch(a, b) {
    if (this.ended) return;
    const first = this.cards[a];
    const second = this.cards[b];
    if (!first || !second || first.state !== 'flipped' || second.state !== 'flipped') return;
    first.state = 'matched';
    second.state = 'matched';
    this.matches += 1;
    this.streak += 1;
    const comboBonus = Math.min(this.streak - 1, 4) * 20;
    this.score += 100 + comboBonus;
    this.ctx.setScore(this.score);
    this.ctx.play('match');
    this.renderCard(a);
    this.renderCard(b);
    this.firstIndex = null;
    this.locked = false;

    if (this.matches >= this.pairs) {
      this.finishWin();
    }
  }

  resolveMismatch(a, b) {
    if (this.ended) return;
    const first = this.cards[a];
    const second = this.cards[b];
    if (!first || !second) return;
    first.state = 'hidden';
    second.state = 'hidden';
    first.wrong = false;
    second.wrong = false;
    this.streak = 0;
    this.renderCard(a);
    this.renderCard(b);
    this.firstIndex = null;
    this.locked = false;
    this.ctx.play('mismatch');
  }

  finishWin() {
    if (this.ended) return;
    this.ended = true;
    this.started = false;
    this.locked = true;
    this.stopLoop();
    this.updateClockDisplay(true);

    const seconds = Math.floor(this.elapsedMs / 1000);
    const timeBonus = Math.max(0, 300 - seconds * 4);
    const efficiencyBonus = Math.max(0, 200 - Math.max(0, this.moves - this.pairs) * 10);
    const bonus = timeBonus + efficiencyBonus;
    if (bonus > 0) {
      this.score += bonus;
      this.ctx.setScore(this.score);
    }
    this.ctx.setStats({ 用时: formatClock(this.elapsedMs), 步数: String(this.moves) });
    this.ctx.finish({
      outcome: 'won',
      title: '全部配对成功！',
      message: `用时 ${formatClock(this.elapsedMs)} · ${this.moves} 步${bonus > 0 ? `，结算奖励 +${bonus} 分` : ''}。`,
    });
  }

  /* ---------- 渲染 ---------- */
  renderCard(index) {
    const card = this.cards[index];
    const el = this.cardEls[index];
    if (!card || !el) return;
    const meta = MEMORY_ICONS[card.iconIndex];
    const flipped = card.state === 'flipped' || card.state === 'matched';
    el.classList.toggle('is-flipped', flipped);
    el.classList.toggle('is-matched', card.state === 'matched');
    el.classList.toggle('is-wrong', Boolean(card.wrong));
    el.setAttribute('aria-disabled', card.state === 'matched' ? 'true' : 'false');
    if (card.state === 'hidden') {
      el.setAttribute('aria-label', `第 ${index + 1} 张牌，未翻开`);
    } else if (card.state === 'matched') {
      el.setAttribute('aria-label', `第 ${index + 1} 张牌，${meta.name}，已配对`);
    } else {
      el.setAttribute('aria-label', `第 ${index + 1} 张牌，${meta.name}`);
    }
  }

  /* ---------- 键盘导航 ---------- */
  handleKeyDown(event) {
    if (!this.started || this.paused || this.ended) return;
    const key = event.key;
    const active = document.activeElement;
    const onCard = active instanceof Element && active.closest('.mem-card');
    if (key === 'Enter' || key === ' ') {
      if (onCard) return; // 焦点在卡牌按钮上时交给原生点击
      event.preventDefault();
      if (!event.repeat) this.onCardClick(this.focusIndex);
      return;
    }
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) return;
    event.preventDefault();

    let index = this.focusIndex;
    if (onCard) {
      index = Number(active.dataset.index);
    }
    const cols = Math.max(
      1,
      getComputedStyle(this.boardEl).gridTemplateColumns.split(' ').filter(Boolean).length || 4,
    );
    const total = this.cards.length;
    let row = Math.floor(index / cols);
    let col = index % cols;
    if (key === 'ArrowLeft') col -= 1;
    if (key === 'ArrowRight') col += 1;
    if (key === 'ArrowUp') row -= 1;
    if (key === 'ArrowDown') row += 1;
    const maxRow = Math.ceil(total / cols) - 1;
    row = Math.max(0, Math.min(maxRow, row));
    col = Math.max(0, Math.min(cols - 1, col));
    let next = row * cols + col;
    if (next >= total) next = total - 1;
    this.focusCard(next);
  }

  focusCard(index) {
    const prev = this.cardEls[this.focusIndex];
    const next = this.cardEls[index];
    if (!next) return;
    if (prev && prev !== next) prev.tabIndex = -1;
    next.tabIndex = 0;
    this.focusIndex = index;
    next.focus({ preventScroll: true });
  }
}

export function createGame(ctx) {
  return new MemoryGame(ctx);
}
