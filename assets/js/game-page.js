/**
 * 游戏页外壳：统一的 HUD、开始 / 暂停 / 重开流程、结算浮层、本地最高分、
 * 侧栏说明与键盘快捷键。具体玩法由 assets/js/games/*.js 实现。
 */
import { getGame, getCategoryLabel, getOtherGames } from './data/games.js';
import { storage } from './core/storage.js';
import { icon } from './core/icons.js';
import { formatScore, prefersReducedMotion } from './core/format.js';
import { sound } from './core/sound.js';
import { createGameInstance } from './games/registry.js';

const DIFFICULTY_LEVELS = { 1: 1, 2: 2, 3: 3 };

function diffBars(level) {
  return `<span class="diff-bars" aria-hidden="true">${[1, 2, 3]
    .map((n) => `<i class="${n <= level ? 'on' : ''}"></i>`)
    .join('')}</span>`;
}

function renderNotFound(root) {
  root.innerHTML = `
    <div class="page not-found container">
      <div class="not-found-card">
        <span class="not-found-mark" aria-hidden="true">?</span>
        <span class="section-tag">${icon('info')} 404 · 没找到</span>
        <h1>这局游戏还没上架</h1>
        <p>链接可能写错了，或者这款游戏已经搬走了。回游戏库看看其他好玩的吧。</p>
        <a class="btn btn--primary btn--lg" href="#/">${icon('arrowLeft')} 返回游戏库</a>
      </div>
    </div>`;
}

function renderControls(controls) {
  return controls
    .map(
      (item) => `
      <li class="control-row">
        <span class="control-action">${item.action}</span>
        <span class="control-inputs">
          ${item.keys?.length ? `<span class="control-keys">${item.keys.map((k) => `<kbd>${k}</kbd>`).join('')}</span>` : ''}
          ${item.touch ? `<span class="control-touch">${icon('touch')}<span>${item.touch}</span></span>` : ''}
        </span>
      </li>`,
    )
    .join('');
}

function renderSideGames(game) {
  return getOtherGames(game.id, 3)
    .map(
      (g) => `
      <a class="side-game" href="#/play/${g.id}">
        <span class="side-mark" style="background:${g.coverBg}">${g.mark}</span>
        <span class="side-game-info">
          <strong>${g.name}</strong>
          <small>${getCategoryLabel(g.category)} · ${g.difficultyLabel}</small>
        </span>
        <span class="side-arrow">${icon('arrowRight')}</span>
      </a>`,
    )
    .join('');
}

export function mountGamePage(root, gameId) {
  const gameMeta = getGame(gameId);
  if (!gameMeta) {
    document.title = '没找到游戏 · 玩点 PLAYDOT';
    renderNotFound(root);
    return () => {};
  }

  document.title = `${gameMeta.name} · 玩点 PLAYDOT`;

  const bestInitial = storage.getBest(gameMeta.id);
  const statDefaults = Object.fromEntries(gameMeta.stats.map((s) => [s.label, s.value]));

  root.innerHTML = `
  <div class="page game-page" data-game-page="${gameMeta.id}">
    <div class="container">
      <div class="game-top">
        <a class="back-link" href="#/" data-scroll="library">${icon('arrowLeft')} 全部游戏</a>
        <span class="crumb-sep" aria-hidden="true">/</span>
        <span class="crumb-cat">${getCategoryLabel(gameMeta.category)}</span>
      </div>

      <header class="game-head">
        <div class="game-head-main">
          <div class="game-title-row">
            <h1 class="game-title">${gameMeta.name}</h1>
            <span class="pill">${getCategoryLabel(gameMeta.category)}</span>
            ${gameMeta.featured ? `<span class="pill pill--butter">${icon('star')} 编辑推荐</span>` : ''}
          </div>
          <p class="game-tagline">${gameMeta.tagline}</p>
        </div>
        <div class="game-head-meta">
          <span class="meta-chip">${diffBars(DIFFICULTY_LEVELS[gameMeta.difficulty] || 2)} ${gameMeta.difficultyLabel}</span>
          <span class="meta-chip">${icon('clock')} ${gameMeta.duration}</span>
          <span class="meta-chip">${icon('keyboard')} 键盘 &amp; 触控</span>
        </div>
      </header>

      <div class="game-layout">
        <div class="game-main">
          <div class="hud" id="hud" aria-label="计分板">
            <div class="hud-item hud-item--score">
              <span class="hud-label">本局得分</span>
              <strong class="hud-value" id="hud-score">0</strong>
            </div>
            <div class="hud-item hud-item--best">
              <span class="hud-label">${icon('trophy')} 最高分 <span class="new-record" id="new-record" hidden>${icon('sparkle')} 新纪录</span></span>
              <strong class="hud-value" id="hud-best">${formatScore(bestInitial)}</strong>
            </div>
            ${gameMeta.stats
              .map(
                (stat) => `
              <div class="hud-item">
                <span class="hud-label">${stat.label}</span>
                <strong class="hud-value hud-value--stat" data-stat="${stat.label}">${stat.value}</strong>
              </div>`,
              )
              .join('')}
          </div>

          <div class="stage-card" id="stage-card" data-game="${gameMeta.id}" tabindex="-1" style="--accent:${gameMeta.accent}">
            <div class="game-root" id="game-root"></div>
            <div class="overlay-layer" id="overlay-layer" hidden></div>
          </div>

          <div class="game-actions">
            <button class="btn btn--primary btn--lg action-primary" id="action-primary" type="button" disabled>
              ${icon('play')}<span>开始游戏</span>
            </button>
            <button class="btn btn--surface btn--lg action-restart" id="action-restart" type="button" disabled>
              ${icon('restart')}<span>重新开始</span>
            </button>
            <span class="action-hint"><kbd>P</kbd> / <kbd>Esc</kbd> 暂停 <span aria-hidden="true">·</span> <kbd>R</kbd> 重开</span>
          </div>
        </div>

        <aside class="game-side" aria-label="玩法与操作说明">
          <section class="side-card">
            <h2 class="side-title">玩法说明</h2>
            <p class="side-desc">${gameMeta.description}</p>
            <ol class="how-list">
              ${gameMeta.howTo
                .map(
                  (step, index) => `
                <li><span class="how-num" aria-hidden="true">${index + 1}</span><span>${step}</span></li>`,
                )
                .join('')}
            </ol>
            <div class="scoring-note">
              <span class="scoring-tag">${icon('star')} 计分规则</span>
              <p>${gameMeta.scoring}</p>
            </div>
          </section>

          <section class="side-card">
            <h2 class="side-title">操作方式</h2>
            <ul class="control-list">${renderControls(gameMeta.controls)}</ul>
            <p class="side-footnote">${icon('info')} 按 <kbd>P</kbd> 或 <kbd>Esc</kbd> 暂停，按 <kbd>R</kbd> 重新开始。</p>
          </section>

          <section class="side-card side-card--more">
            <h2 class="side-title">换一款玩玩</h2>
            <div class="side-games">${renderSideGames(gameMeta)}</div>
          </section>
        </aside>
      </div>
    </div>
  </div>`;

  const $ = (sel) => root.querySelector(sel);
  const stageCard = $('#stage-card');
  const gameRoot = $('#game-root');
  const overlayLayer = $('#overlay-layer');
  const scoreEl = $('#hud-score');
  const bestEl = $('#hud-best');
  const newRecordEl = $('#new-record');
  const primaryAction = $('#action-primary');
  const restartAction = $('#action-restart');
  const statEls = new Map([...root.querySelectorAll('[data-stat]')].map((el) => [el.dataset.stat, el]));

  let game = null;
  let state = 'loading'; // loading | ready | playing | paused | over | error
  let score = 0;
  let best = bestInitial;
  let bestAtStart = bestInitial;
  let recordBroken = false;
  let finalBestOnly = false;
  let options = [];
  let lastResult = null;
  let destroyed = false;
  let focusRaf = 0;

  const reducedMotion = prefersReducedMotion();

  /* -------------------- HUD -------------------- */
  function paintScore(value) {
    scoreEl.textContent = formatScore(value);
    if (!reducedMotion) {
      scoreEl.classList.remove('is-bumped');
      void scoreEl.offsetWidth;
      scoreEl.classList.add('is-bumped');
    }
  }

  function paintBest() {
    bestEl.textContent = formatScore(best);
  }

  function resetHudForReady() {
    score = 0;
    bestAtStart = best;
    recordBroken = false;
    lastResult = null;
    scoreEl.textContent = '0';
    scoreEl.classList.remove('is-bumped');
    bestEl.textContent = formatScore(best);
    newRecordEl.hidden = true;
    for (const [label, value] of Object.entries(statDefaults)) {
      if (statEls.has(label)) statEls.get(label).textContent = value;
    }
  }

  function setScore(raw) {
    const value = Math.max(0, Math.floor(Number(raw) || 0));
    score = value;
    paintScore(score);
    if (!finalBestOnly && score > best) {
      best = score;
      storage.setBest(gameMeta.id, best);
      paintBest();
    }
    if (!finalBestOnly && score > bestAtStart && score > 0) {
      recordBroken = true;
      newRecordEl.hidden = false;
    }
    if (state === 'playing' || state === 'paused' || state === 'over') {
      storage.recordPlay(gameMeta.id, score);
    }
  }

  function setStats(values = {}) {
    for (const [label, raw] of Object.entries(values)) {
      if (!statEls.has(label)) continue;
      statEls.get(label).textContent = String(raw);
    }
  }

  /* -------------------- 浮层 -------------------- */
  function renderOptions() {
    if (!options.length) return '';
    return `
      <div class="overlay-options">
        ${options
          .map(
            (opt) => `
          <div class="overlay-option">
            <span class="overlay-option-label">${opt.label}</span>
            <div class="overlay-option-pills" role="group" aria-label="${opt.label}">
              ${opt.choices
                .map(
                  (choice) => `
                <button type="button" class="overlay-option-btn" data-option-key="${opt.key}" data-option-value="${choice.value}" aria-pressed="${choice.value === opt.value}">
                  ${choice.label}
                </button>`,
                )
                .join('')}
            </div>
          </div>`,
          )
          .join('')}
      </div>`;
  }

  function renderOverlay(kind, result = null) {
    const emblem = `<div class="overlay-emblem" aria-hidden="true">${gameMeta.mark}</div>`;
    if (kind === 'ready') {
      return `
        <div class="overlay-card" role="dialog" aria-labelledby="overlay-title" aria-describedby="overlay-message">
          ${emblem}
          <span class="overlay-kicker">准备开局</span>
          <h2 class="overlay-title" id="overlay-title">准备好了吗？</h2>
          <p class="overlay-message" id="overlay-message">${gameMeta.startTip}</p>
          ${renderOptions()}
          <div class="overlay-actions">
            <button type="button" class="btn btn--overlay-primary" id="overlay-primary" data-overlay-action="start" data-autofocus>
              ${icon('play')}<span>开始游戏</span>
            </button>
          </div>
          <p class="overlay-hint">按 <kbd>Enter</kbd> 开始 · <kbd>P</kbd> 暂停 · <kbd>R</kbd> 重开</p>
        </div>`;
    }

    if (kind === 'paused') {
      return `
        <div class="overlay-card" role="dialog" aria-labelledby="overlay-title" aria-describedby="overlay-message">
          ${emblem}
          <span class="overlay-kicker">暂停中</span>
          <h2 class="overlay-title" id="overlay-title">游戏已暂停</h2>
          <p class="overlay-message" id="overlay-message">喝口水，回来接着玩。</p>
          <div class="overlay-actions">
            <button type="button" class="btn btn--overlay-primary" id="overlay-primary" data-overlay-action="resume" data-autofocus>
              ${icon('play')}<span>继续游戏</span>
            </button>
            <button type="button" class="btn btn--overlay-ghost" data-overlay-action="restart">
              ${icon('restart')}<span>重新开始</span>
            </button>
          </div>
          ${options.length ? `<button type="button" class="overlay-text-btn" data-overlay-action="settings">更改设置</button>` : ''}
          <p class="overlay-hint">按 <kbd>P</kbd> 或 <kbd>Esc</kbd> 继续 · <kbd>R</kbd> 重开</p>
        </div>`;
    }

    if (kind === 'loading') {
      return `
        <div class="overlay-card overlay-card--loading" role="status">
          <div class="overlay-spinner" aria-hidden="true"></div>
          <p class="overlay-message">正在准备游戏…</p>
        </div>`;
    }

    if (kind === 'error') {
      return `
        <div class="overlay-card" role="alert">
          ${emblem}
          <span class="overlay-kicker">加载失败</span>
          <h2 class="overlay-title" id="overlay-title">游戏没能启动</h2>
          <p class="overlay-message" id="overlay-message">可能是网络开小差了。刷新页面再试一次，或者先回去玩别的。</p>
          <div class="overlay-actions">
            <button type="button" class="btn btn--overlay-primary" data-overlay-action="reload" data-autofocus>${icon('refresh')}<span>重新加载</span></button>
            <a class="btn btn--overlay-ghost" href="#/">${icon('arrowLeft')}<span>返回游戏库</span></a>
          </div>
        </div>`;
    }

    // over
    const outcome = result?.outcome === 'won' ? 'won' : 'over';
    const kicker = result?.kicker || (outcome === 'won' ? '挑战成功' : '本局结束');
    const title = result?.title || (outcome === 'won' ? '漂亮的一局！' : '游戏结束');
    const message = result?.message || (outcome === 'won' ? '手感在线，再来一局？' : '没关系，下一局找回场子。');
    const canContinue = Boolean(result?.canContinue);
    const recordMeta = recordBroken
      ? `<span class="overlay-record">${icon('sparkle')} 新纪录！</span><span>最高分 ${formatScore(best)}</span>`
      : `<span>最高分 ${formatScore(best)}</span>`;
    return `
      <div class="overlay-card overlay-card--result ${outcome === 'won' ? 'is-win' : ''}" role="dialog" aria-labelledby="overlay-title" aria-describedby="overlay-message">
        ${emblem}
        <span class="overlay-kicker">${kicker}</span>
        <h2 class="overlay-title" id="overlay-title">${title}</h2>
        <p class="overlay-message" id="overlay-message">${message}</p>
        <div class="overlay-result">
          <span class="overlay-result-label">本局得分</span>
          <strong class="overlay-result-score">${formatScore(score)}</strong>
          <span class="overlay-result-meta">${recordMeta}</span>
        </div>
        <div class="overlay-actions">
          ${
            canContinue
              ? `<button type="button" class="btn btn--overlay-primary" id="overlay-primary" data-overlay-action="continue" data-autofocus>${icon('play')}<span>继续挑战</span></button>
                 <button type="button" class="btn btn--overlay-ghost" data-overlay-action="restart">${icon('restart')}<span>重新开始</span></button>`
              : `<button type="button" class="btn btn--overlay-primary" id="overlay-primary" data-overlay-action="restart" data-autofocus>${icon('restart')}<span>再来一局</span></button>
                 ${options.length ? `<button type="button" class="btn btn--overlay-ghost" data-overlay-action="settings">${icon('grid')}<span>更改设置</span></button>` : ''}`
          }
        </div>
        ${canContinue && options.length ? `<button type="button" class="overlay-text-btn" data-overlay-action="settings">更改设置</button>` : ''}
        <a class="overlay-home" href="#/">${icon('arrowLeft')} 返回游戏库</a>
        <p class="overlay-hint">${canContinue ? '按 <kbd>Enter</kbd> 继续挑战' : '按 <kbd>Enter</kbd> 再来一局'}</p>
      </div>`;
  }

  function focusOverlayPrimary() {
    cancelAnimationFrame(focusRaf);
    focusRaf = requestAnimationFrame(() => {
      if (destroyed) return;
      const target = overlayLayer.querySelector('[data-autofocus]') || overlayLayer.querySelector('#overlay-primary');
      target?.focus({ preventScroll: true });
    });
  }

  function showOverlay(kind, result = null) {
    overlayLayer.hidden = false;
    overlayLayer.innerHTML = renderOverlay(kind, result);
    focusOverlayPrimary();
  }

  function hideOverlay() {
    overlayLayer.hidden = true;
    overlayLayer.innerHTML = '';
  }

  function focusStage() {
    stageCard.focus({ preventScroll: true });
  }

  /* -------------------- 状态与动作 -------------------- */
  function updateActionBar() {
    const ready = Boolean(game) && state !== 'loading' && state !== 'error';
    primaryAction.disabled = !ready;
    restartAction.disabled = !ready || state === 'ready';

    if (state === 'playing') {
      primaryAction.className = 'btn btn--primary btn--lg action-primary';
      primaryAction.innerHTML = `${icon('pause')}<span>暂停</span>`;
    } else if (state === 'paused') {
      primaryAction.className = 'btn btn--orange btn--lg action-primary';
      primaryAction.innerHTML = `${icon('play')}<span>继续游戏</span>`;
    } else if (state === 'over') {
      primaryAction.className = 'btn btn--primary btn--lg action-primary';
      primaryAction.innerHTML = `${icon('restart')}<span>再来一局</span>`;
    } else {
      primaryAction.className = 'btn btn--primary btn--lg action-primary';
      primaryAction.innerHTML = `${icon('play')}<span>开始游戏</span>`;
    }
  }

  function startGame() {
    if (!game || state === 'loading' || state === 'error') return;
    resetHudForReady();
    storage.recordPlay(gameMeta.id, 0);
    state = 'playing';
    hideOverlay();
    updateActionBar();
    game.start?.();
    sound.play('start');
    focusStage();
  }

  function pauseGame() {
    if (!game || state !== 'playing') return;
    game.pause?.();
    state = 'paused';
    updateActionBar();
    showOverlay('paused');
    sound.play('pause');
  }

  function resumeGame() {
    if (!game || state !== 'paused') return;
    state = 'playing';
    hideOverlay();
    updateActionBar();
    game.resume?.();
    sound.play('resume');
    focusStage();
  }

  function continueGame() {
    if (!game || state !== 'over' || !lastResult?.canContinue) return;
    state = 'playing';
    hideOverlay();
    updateActionBar();
    lastResult.onContinue?.();
    sound.play('start');
    focusStage();
  }

  function resetToReady() {
    if (!game) return;
    resetHudForReady();
    state = 'ready';
    game.reset?.();
    options = game.getOptions?.() || options;
    updateActionBar();
    showOverlay('ready');
    sound.play('click');
  }

  function finish(result = {}) {
    if (!game || state === 'ready' || state === 'loading' || state === 'error' || state === 'over') return;
    const outcome = result.outcome === 'won' ? 'won' : 'over';
    if (typeof result.score === 'number') {
      setScore(result.score);
    }
    if (finalBestOnly && score > best) {
      best = score;
      storage.setBest(gameMeta.id, best);
      paintBest();
    }
    if (score > bestAtStart && score > 0) {
      recordBroken = true;
      newRecordEl.hidden = false;
    }
    storage.recordPlay(gameMeta.id, score);
    lastResult = { ...result, outcome };
    state = 'over';
    updateActionBar();
    showOverlay('over', lastResult);
    const tone = result.tone === 'none' ? null : result.tone || (outcome === 'won' ? 'win' : 'lose');
    if (tone) sound.play(tone);
  }

  function handleOptionClick(btn) {
    if (!game?.setOption) return;
    const key = btn.dataset.optionKey;
    const value = btn.dataset.optionValue;
    resetHudForReady();
    game.setOption(key, value);
    options = game.getOptions?.() || options;
    overlayLayer.querySelectorAll(`[data-option-key="${key}"]`).forEach((el) => {
      el.setAttribute('aria-pressed', String(el.dataset.optionValue === value));
    });
    sound.play('click');
  }

  /* -------------------- 事件绑定 -------------------- */
  overlayLayer.addEventListener('click', (event) => {
    const optBtn = event.target.closest('[data-option-key]');
    if (optBtn) {
      handleOptionClick(optBtn);
      return;
    }
    const actionBtn = event.target.closest('[data-overlay-action]');
    if (!actionBtn) return;
    const action = actionBtn.dataset.overlayAction;
    if (action === 'start' || action === 'restart') {
      startGame();
    } else if (action === 'resume') {
      resumeGame();
    } else if (action === 'continue') {
      continueGame();
    } else if (action === 'settings') {
      resetToReady();
    } else if (action === 'reload') {
      window.location.reload();
    }
  });

  primaryAction.addEventListener('click', () => {
    if (!game) return;
    if (state === 'playing') pauseGame();
    else if (state === 'paused') resumeGame();
    else if (state === 'over' || state === 'ready') startGame();
  });

  restartAction.addEventListener('click', () => {
    if (!game || state === 'ready' || state === 'loading' || state === 'error') return;
    startGame();
  });

  function isOutsideInteractive(target) {
    if (!target || target === document.body || target === stageCard) return false;
    if (!(target instanceof Element)) return false;
    if (target.closest('.stage-card')) return false;
    return Boolean(target.closest('a, button, input, select, textarea, [role="button"]'));
  }

  function onKeyDown(event) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target instanceof Element && event.target.closest('input, textarea, select')) return;

    const key = event.key;
    const lower = key.toLowerCase();

    if (lower === 'p' || key === 'Escape') {
      if (state === 'playing') {
        event.preventDefault();
        pauseGame();
      } else if (state === 'paused') {
        event.preventDefault();
        resumeGame();
      }
      return;
    }

    if (lower === 'r') {
      if (state === 'playing' || state === 'paused' || state === 'over') {
        event.preventDefault();
        startGame();
      }
      return;
    }

    if (state === 'playing') {
      if (isOutsideInteractive(event.target)) return;
      game?.handleKeyDown?.(event);
      return;
    }

    if ((state === 'ready' || state === 'paused' || state === 'over') && (key === 'Enter' || key === ' ')) {
      const active = document.activeElement;
      const interactive = active instanceof Element && active.closest('button, a, input, select, textarea');
      if (!interactive) {
        event.preventDefault();
        overlayLayer.querySelector('#overlay-primary')?.click();
      }
    }
  }

  function onKeyUp(event) {
    if (state !== 'playing') return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    game?.handleKeyUp?.(event);
  }

  function onVisibilityChange() {
    if (document.hidden && state === 'playing') pauseGame();
  }

  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup', onKeyUp);
  document.addEventListener('visibilitychange', onVisibilityChange);

  /* -------------------- 加载游戏模块 -------------------- */
  overlayLayer.hidden = false;
  overlayLayer.innerHTML = renderOverlay('loading');

  const ctx = {
    root: gameRoot,
    stage: stageCard,
    play: (name) => sound.play(name),
    setScore,
    setStats,
    finish,
    isReducedMotion: () => prefersReducedMotion(),
  };

  createGameInstance(gameMeta.id, ctx)
    .then((instance) => {
      if (destroyed) {
        try {
          instance.destroy?.();
        } catch {
          /* ignore */
        }
        return;
      }
      game = instance;
      finalBestOnly = Boolean(game.finalBestOnly);
      game.mount?.();
      if (destroyed) return;
      options = game.getOptions?.() || [];
      state = 'ready';
      updateActionBar();
      showOverlay('ready');
    })
    .catch((error) => {
      console.error('[玩点] 游戏加载失败：', error);
      if (destroyed) return;
      state = 'error';
      updateActionBar();
      overlayLayer.hidden = false;
      overlayLayer.innerHTML = renderOverlay('error');
      focusOverlayPrimary();
    });

  return function cleanup() {
    destroyed = true;
    cancelAnimationFrame(focusRaf);
    document.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('keyup', onKeyUp);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    try {
      game?.destroy?.();
    } catch (error) {
      console.warn('[玩点] 清理游戏时出错：', error);
    }
  };
}
