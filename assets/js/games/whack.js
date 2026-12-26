/**
 * 打地鼠：45 秒限时、三类型角色、连击加成、键盘 1–9 与触控敲击。
 */
import { CRITTER_SVGS } from '../ui/critters.js';
import { clamp, lerp } from '../core/format.js';

const HOLE_COUNT = 9;
const DURATION = 45_000;
const COMBO_WINDOW = 1500;
const MAX_ACTIVE = 5;
const HIT_FREE_MS = 160;

const KEY_INDEX = {
  1: 0,
  2: 1,
  3: 2,
  4: 3,
  5: 4,
  6: 5,
  7: 6,
  8: 7,
  9: 8,
};

class WhackGame {
  constructor(ctx) {
    this.ctx = ctx;
    this.root = ctx.root;
    this.finalBestOnly = true;

    this.started = false;
    this.paused = false;
    this.ended = false;
    this.running = false;
    this.raf = 0;
    this.lastTs = null;
    this.now = 0;

    this.score = 0;
    this.hits = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.lastHitAt = -Infinity;
    this.nextSpawnAt = 0;
    this.lastHole = -1;
    this.lastShownSec = -1;
    this.shakeTimer = null;
    this.holes = [];

    this.loop = this.loop.bind(this);
  }

  /* ---------- 生命周期 ---------- */
  mount() {
    this.root.innerHTML = `
      <div class="g-whack">
        <div class="g-whack-hudline">
          <div class="g-whack-timebar" id="whack-timebar" aria-hidden="true"><i id="whack-time-fill"></i></div>
          <div class="g-whack-combo" id="whack-combo" aria-hidden="true">连击 ×2</div>
        </div>
        <div class="g-whack-board" id="whack-board" role="group" aria-label="打地鼠九宫格">
          ${Array.from(
            { length: HOLE_COUNT },
            (_, i) => `
            <button type="button" class="whack-hole" data-index="${i}" aria-label="${i + 1} 号洞，空">
              <span class="whack-hole-back" aria-hidden="true"></span>
              <span class="whack-critter" aria-hidden="true"></span>
              <span class="whack-hole-front" aria-hidden="true"></span>
              <span class="whack-key" aria-hidden="true">${i + 1}</span>
              <span class="whack-pop" aria-hidden="true"></span>
            </button>`,
          ).join('')}
        </div>
        <p class="g-whack-tip">
          <span class="tip-desktop">按数字键 1–9 或点击地鼠 · 金色 +30 · 炸弹 −20</span>
          <span class="tip-touch">点击地鼠 · 金色 +30 · 炸弹 −20</span>
        </p>
      </div>`;

    this.boardEl = this.root.querySelector('#whack-board');
    this.timebarEl = this.root.querySelector('#whack-timebar');
    this.timeFillEl = this.root.querySelector('#whack-time-fill');
    this.comboEl = this.root.querySelector('#whack-combo');

    this.holes = [...this.root.querySelectorAll('.whack-hole')].map((el, index) => ({
      index,
      el,
      critterEl: el.querySelector('.whack-critter'),
      popEl: el.querySelector('.whack-pop'),
      state: 'empty',
      type: null,
      upAt: 0,
      hideAt: 0,
      freeAt: 0,
    }));

    this.boardEl.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const hole = event.target.closest('.whack-hole');
      if (!hole) return;
      event.preventDefault();
      this.hitHole(Number(hole.dataset.index));
    });
    this.boardEl.addEventListener('click', (event) => {
      if (event.detail !== 0) return;
      const hole = event.target.closest('.whack-hole');
      if (!hole) return;
      this.hitHole(Number(hole.dataset.index));
    });

    this.setupPreview();
  }

  resetHoles() {
    for (const hole of this.holes) {
      hole.state = 'empty';
      hole.type = null;
      hole.upAt = 0;
      hole.hideAt = 0;
      hole.freeAt = 0;
      hole.el.classList.remove('is-up', 'is-hit', 'is-gold', 'is-bomb');
      hole.critterEl.innerHTML = '';
      hole.popEl.textContent = '';
      hole.popEl.classList.remove('is-show', 'is-bad');
      hole.el.setAttribute('aria-label', `${hole.index + 1} 号洞，空`);
    }
    this.boardEl.classList.remove('is-shaking');
  }

  setPreviewHole(index, type) {
    const hole = this.holes[index];
    if (!hole) return;
    hole.type = type;
    hole.state = 'up';
    hole.critterEl.innerHTML = CRITTER_SVGS[type];
    hole.el.classList.add('is-up');
    if (type === 'gold') hole.el.classList.add('is-gold');
    if (type === 'bomb') hole.el.classList.add('is-bomb');
    hole.el.setAttribute('aria-label', `${index + 1} 号洞，${this.typeName(type)}`);
  }

  typeName(type) {
    if (type === 'gold') return '金色地鼠';
    if (type === 'bomb') return '炸弹';
    return '地鼠';
  }

  setupPreview() {
    this.stopLoop();
    this.clearShake();
    this.started = false;
    this.paused = false;
    this.ended = false;
    this.running = false;
    this.now = 0;
    this.score = 0;
    this.hits = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.lastHitAt = -Infinity;
    this.lastShownSec = -1;
    this.resetHoles();
    this.setPreviewHole(1, 'mole');
    this.setPreviewHole(4, 'gold');
    this.setPreviewHole(7, 'bomb');
    this.timeFillEl.style.width = '100%';
    this.timebarEl.classList.remove('is-urgent');
    this.hideCombo();
    this.ctx.setScore(0);
    this.ctx.setStats({ 剩余时间: '45s', 命中: '0' });
  }

  reset() {
    this.setupPreview();
  }

  start() {
    this.stopLoop();
    this.clearShake();
    this.started = true;
    this.paused = false;
    this.ended = false;
    this.running = true;
    this.now = 0;
    this.score = 0;
    this.hits = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.lastHitAt = -Infinity;
    this.lastHole = -1;
    this.nextSpawnAt = 320;
    this.lastShownSec = -1;
    this.resetHoles();
    this.hideCombo();
    this.timeFillEl.style.width = '100%';
    this.timebarEl.classList.remove('is-urgent');
    this.ctx.setScore(0);
    this.ctx.setStats({ 剩余时间: '45s', 命中: '0' });
    this.lastTs = null;
    this.raf = requestAnimationFrame(this.loop);
  }

  pause() {
    if (this.ended) return;
    this.paused = true;
    this.running = false;
    this.stopLoop();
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
    this.clearShake();
  }

  stopLoop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  clearShake() {
    if (this.shakeTimer) window.clearTimeout(this.shakeTimer);
    this.shakeTimer = null;
    this.boardEl?.classList.remove('is-shaking');
  }

  /* ---------- 主循环 ---------- */
  loop(ts) {
    if (!this.running) return;
    if (this.lastTs == null) this.lastTs = ts;
    let dt = ts - this.lastTs;
    this.lastTs = ts;
    if (dt > 120) dt = 120;
    this.now += dt;

    if (this.now >= DURATION) {
      this.now = DURATION;
      this.updateTimerUI();
      this.finishRound();
      return;
    }

    this.processHoles();
    this.maybeSpawn();
    this.updateTimerUI();
    this.raf = requestAnimationFrame(this.loop);
  }

  processHoles() {
    for (const hole of this.holes) {
      if (hole.state === 'up' && this.now >= hole.hideAt) {
        this.freeHole(hole);
      } else if (hole.state === 'hit' && this.now >= hole.freeAt) {
        this.freeHole(hole);
      }
    }
    if (this.combo > 0 && this.now - this.lastHitAt > COMBO_WINDOW) {
      this.combo = 0;
      this.hideCombo();
    }
  }

  freeHole(hole) {
    hole.state = 'empty';
    hole.type = null;
    hole.el.classList.remove('is-up', 'is-hit', 'is-gold', 'is-bomb');
    hole.el.setAttribute('aria-label', `${hole.index + 1} 号洞，空`);
  }

  maybeSpawn() {
    if (this.now < this.nextSpawnAt) return;
    const progress = clamp(this.now / DURATION, 0, 1);
    const active = this.holes.filter((h) => h.state === 'up').length;
    if (active >= MAX_ACTIVE) {
      this.nextSpawnAt = this.now + 120;
      return;
    }

    const empty = this.holes.filter((h) => h.state === 'empty' && h.index !== this.lastHole);
    const pool = empty.length ? empty : this.holes.filter((h) => h.state === 'empty');
    if (!pool.length) {
      this.nextSpawnAt = this.now + 100;
      return;
    }
    const hole = pool[Math.floor(Math.random() * pool.length)];
    this.lastHole = hole.index;

    const roll = Math.random();
    const allowBomb = this.now > 5000;
    let type = 'mole';
    if (allowBomb && roll < 0.15) type = 'bomb';
    else if (roll < (allowBomb ? 0.27 : 0.12)) type = 'gold';

    let upTime;
    if (type === 'gold') upTime = lerp(820, 540, progress);
    else if (type === 'bomb') upTime = lerp(960, 680, progress);
    else upTime = lerp(1080, 640, progress);

    hole.state = 'up';
    hole.type = type;
    hole.upAt = this.now;
    hole.hideAt = this.now + upTime;
    hole.el.classList.remove('is-up', 'is-hit', 'is-gold', 'is-bomb');
    hole.critterEl.innerHTML = CRITTER_SVGS[type];
    if (type === 'gold') hole.el.classList.add('is-gold');
    if (type === 'bomb') hole.el.classList.add('is-bomb');
    hole.el.setAttribute('aria-label', `${hole.index + 1} 号洞，${this.typeName(type)}`);
    // 强制回流，让弹出过渡从洞口下方开始
    void hole.el.offsetWidth;
    hole.el.classList.add('is-up');

    const interval = lerp(640, 300, progress) * (0.78 + Math.random() * 0.44);
    this.nextSpawnAt = this.now + interval;
  }

  updateTimerUI() {
    const remaining = Math.max(0, DURATION - this.now);
    const pct = (remaining / DURATION) * 100;
    this.timeFillEl.style.width = `${pct.toFixed(2)}%`;
    this.timebarEl.classList.toggle('is-urgent', remaining <= 10_000);
    const sec = Math.ceil(remaining / 1000);
    if (sec !== this.lastShownSec) {
      this.lastShownSec = sec;
      this.ctx.setStats({ 剩余时间: `${sec}s` });
    }
  }

  /* ---------- 敲击与计分 ---------- */
  hitHole(index) {
    if (!this.started || this.paused || this.ended || !this.running) return;
    const hole = this.holes[index];
    if (!hole || hole.state !== 'up') return;

    const type = hole.type;
    hole.state = 'hit';
    hole.freeAt = this.now + HIT_FREE_MS;
    hole.el.classList.add('is-hit');
    hole.el.setAttribute('aria-label', `${hole.index + 1} 号洞，空`);

    if (type === 'bomb') {
      const penalty = Math.min(20, this.score);
      this.score -= penalty;
      this.combo = 0;
      this.lastHitAt = -Infinity;
      this.hideCombo();
      this.ctx.setScore(this.score);
      this.ctx.play('bomb');
      this.showPop(hole, penalty > 0 ? `-${penalty}` : '0', true);
      this.boardEl.classList.remove('is-shaking');
      void this.boardEl.offsetWidth;
      this.boardEl.classList.add('is-shaking');
      if (this.shakeTimer) window.clearTimeout(this.shakeTimer);
      this.shakeTimer = window.setTimeout(() => {
        this.boardEl?.classList.remove('is-shaking');
        this.shakeTimer = null;
      }, 320);
      return;
    }

    const base = type === 'gold' ? 30 : 10;
    if (this.now - this.lastHitAt <= COMBO_WINDOW) this.combo += 1;
    else this.combo = 1;
    this.lastHitAt = this.now;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    const bonus = Math.min(this.combo - 1, 4) * 2;
    const gain = base + bonus;
    this.score += gain;
    this.hits += 1;

    this.ctx.setScore(this.score);
    this.ctx.setStats({ 剩余时间: `${Math.ceil(Math.max(0, DURATION - this.now) / 1000)}s`, 命中: String(this.hits) });
    this.ctx.play(type === 'gold' ? 'gold' : 'hit');
    this.showPop(hole, `+${gain}`, false);
    this.updateCombo();
  }

  showPop(hole, text, bad) {
    const el = hole.popEl;
    el.textContent = text;
    el.classList.remove('is-show', 'is-bad');
    void el.offsetWidth;
    if (bad) el.classList.add('is-bad');
    el.classList.add('is-show');
  }

  updateCombo() {
    if (this.combo >= 2) {
      this.comboEl.textContent = `连击 ×${this.combo}`;
      this.comboEl.classList.add('is-active');
      this.comboEl.classList.remove('is-bump');
      void this.comboEl.offsetWidth;
      this.comboEl.classList.add('is-bump');
    } else {
      this.hideCombo();
    }
  }

  hideCombo() {
    if (!this.comboEl) return;
    this.comboEl.classList.remove('is-active', 'is-bump');
  }

  finishRound() {
    if (this.ended) return;
    this.ended = true;
    this.started = false;
    this.running = false;
    this.stopLoop();
    this.clearShake();
    this.hideCombo();
    this.ctx.setStats({ 剩余时间: '0s', 命中: String(this.hits) });
    this.ctx.finish({
      outcome: 'won',
      kicker: '时间到',
      title: '时间到！',
      message: `45 秒内敲中 ${this.hits} 只${this.maxCombo >= 2 ? `，最高连击 ×${this.maxCombo}` : ''}。`,
    });
  }

  /* ---------- 键盘 ---------- */
  handleKeyDown(event) {
    if (!this.started || this.paused || this.ended) return;
    const index = KEY_INDEX[event.key];
    if (index === undefined) return;
    event.preventDefault();
    if (event.repeat) return;
    this.hitHole(index);
  }
}

export function createGame(ctx) {
  return new WhackGame(ctx);
}
