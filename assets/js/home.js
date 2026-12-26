/**
 * 首页：精选推荐、最近游玩、游戏库（分类筛选 + 搜索 + 随机抽取）。
 */
import {
  CATEGORIES,
  FEATURED_GAMES,
  GAMES,
  getCategoryLabel,
  getGame,
} from './data/games.js';
import { storage } from './core/storage.js';
import { icon } from './core/icons.js';
import { formatScore, prefersReducedMotion, relativeTime } from './core/format.js';
import { renderCover } from './ui/covers.js';
import { sound } from './core/sound.js';
import { preloadGame } from './games/registry.js';

const DIFFICULTY_TEXT = { 1: '轻松', 2: '适中', 3: '烧脑' };

function diffBars(level) {
  return `<span class="diff-bars" aria-hidden="true">${[1, 2, 3]
    .map((n) => `<i class="${n <= level ? 'on' : ''}"></i>`)
    .join('')}</span>`;
}

function featuredMeta(game) {
  return `
    <span class="meta-item">${diffBars(game.difficulty)}<span>${game.difficultyLabel}</span></span>
    <span class="meta-item">${icon('clock')}<span>${game.duration}</span></span>
    <span class="meta-item">${icon('keyboard')}<span>键盘 &amp; 触控</span></span>
  `;
}

function gameCard(game, best) {
  return `
    <a class="game-card" href="#/play/${game.id}" data-game="${game.id}">
      <div class="card-cover" aria-hidden="true">
        ${renderCover(game.id)}
        <div class="card-badges">
          ${game.featured ? '<span class="badge badge--rec">编辑推荐</span>' : ''}
          ${best > 0 ? `<span class="badge badge--best">${icon('trophy')}<span>${formatScore(best)}</span></span>` : ''}
        </div>
        <span class="card-play" aria-hidden="true">${icon('play')}<span>开玩</span></span>
      </div>
      <div class="card-body">
        <div class="card-title-row">
          <h3 class="card-title">${game.name}</h3>
          <span class="card-arrow" aria-hidden="true">${icon('arrowUpRight')}</span>
        </div>
        <p class="card-tagline">${game.tagline}</p>
        <div class="card-foot">
          <div class="card-tags">
            ${game.tags.map((tag) => `<span class="tag">${tag}</span>`).join('')}
          </div>
          <span class="card-diff" title="难度：${game.difficultyLabel}">${diffBars(game.difficulty)}<span>${game.difficultyLabel}</span></span>
        </div>
      </div>
    </a>`;
}

function recentSection() {
  const recents = storage.getRecents()
    .map((item) => ({ ...item, game: getGame(item.id) }))
    .filter((item) => item.game)
    .slice(0, 4);

  if (!recents.length) {
    return `
    <section class="section container recent-section" id="recent" aria-labelledby="recent-title">
      <div class="section-head">
        <div class="section-head-copy">
          <span class="section-tag">${icon('clock')} 接着玩</span>
          <h2 class="section-title" id="recent-title">最近玩过</h2>
        </div>
        <span class="section-note">记录只保存在这台设备上</span>
      </div>
      <div class="recent-empty">
        <div class="empty-art" aria-hidden="true">
          <span class="empty-tile t-a"></span>
          <span class="empty-tile t-b"></span>
          <span class="empty-tile t-c">${icon('star')}</span>
        </div>
        <div class="recent-empty-copy">
          <h3>还没有开过局</h3>
          <p>随便挑一款开始，玩过的游戏和最高分会留在这里，下次回来接着玩。</p>
        </div>
        <button class="btn btn--surface" type="button" data-scroll="library">去挑一款 ${icon('arrowRight')}</button>
      </div>
    </section>`;
  }

  return `
    <section class="section container recent-section" id="recent" aria-labelledby="recent-title">
      <div class="section-head">
        <div class="section-head-copy">
          <span class="section-tag">${icon('clock')} 接着玩</span>
          <h2 class="section-title" id="recent-title">最近玩过</h2>
        </div>
        <span class="section-note">已记录 ${recents.length} 款 · 只保存在这台设备上</span>
      </div>
      <div class="recent-grid">
        ${recents
          .map(({ game, score, lastPlayed }) => {
            const best = storage.getBest(game.id);
            return `
          <a class="recent-card" href="#/play/${game.id}" data-game="${game.id}">
            <span class="recent-thumb cover-wrap" aria-hidden="true">${renderCover(game.id)}</span>
            <span class="recent-info">
              <span class="recent-title-row">
                <strong class="recent-title">${game.name}</strong>
                <span class="recent-time">${relativeTime(lastPlayed)}</span>
              </span>
              <span class="recent-meta">上次 ${formatScore(score)} 分${best > 0 ? ` · 最高 ${formatScore(best)} 分` : ''}</span>
              <span class="recent-cta">继续玩 ${icon('arrowRight')}</span>
            </span>
          </a>`;
          })
          .join('')}
      </div>
    </section>`;
}

function libraryCardList(games) {
  return games
    .map((game) => gameCard(game, storage.getBest(game.id)))
    .join('');
}

export function mountHome(root) {
  const featured = FEATURED_GAMES.length ? FEATURED_GAMES : GAMES.slice(0, 3);
  let featureIndex = 0;
  let activeCategory = 'all';
  let query = '';
  let spinTimers = [];
  let spinning = false;

  root.innerHTML = `
  <div class="page home-page">
    <section class="hero container" aria-labelledby="hero-title">
      <div class="hero-copy">
        <span class="hero-kicker"><i class="pulse-dot" aria-hidden="true"></i>${GAMES.length} 款精选小游戏 · 打开就玩</span>
        <h1 class="hero-title" id="hero-title">
          <span class="hero-line">今天，</span>
          <span class="hero-line">来<span class="hero-underline">玩点<svg viewBox="0 0 250 26" aria-hidden="true" preserveAspectRatio="none"><path d="M5 17C55 5 128 3 182 10c24 3 44 7 62 11" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round"/></svg></span>什么？</span>
        </h1>
        <p class="hero-lead">八款经典小游戏，点开就能玩。没有广告，<span class="nowrap">不用注册</span>，手机和键盘都<span class="nowrap">顺手</span>——给忙碌按个<span class="nowrap">暂停键</span>。</p>
        <div class="hero-actions">
          <button class="btn btn--primary btn--lg hero-random" id="hero-random" type="button" data-random>
            <span class="hero-random-icon" data-icon="dice"></span>
            <span class="hero-random-label">随机来一局</span>
          </button>
          <a class="btn btn--surface btn--lg" href="#/" data-scroll="library">逛逛游戏库 ${icon('arrowDown')}</a>
        </div>
        <ul class="hero-points" aria-label="站点特点">
          <li>${icon('check')}最高分保存在本机</li>
          <li>${icon('check')}手机 / 键盘都能玩</li>
          <li>${icon('check')}免费，无广告</li>
        </ul>
        <span class="hero-spark spark-1" aria-hidden="true">✦</span>
        <span class="hero-spark spark-2" aria-hidden="true">✦</span>
      </div>

      <div class="hero-showcase">
        <div class="showcase-stack stack-a" aria-hidden="true"></div>
        <div class="showcase-stack stack-b" aria-hidden="true"></div>
        <article class="feature-card" id="feature-card" aria-label="编辑推荐">
          <div class="feature-cover cover-wrap" id="feature-cover"></div>
          <span class="feature-badge pill pill--butter">${icon('star')} 编辑推荐</span>
          <span class="feature-index" id="feature-index"></span>
          <div class="feature-body">
            <div class="feature-title-row">
              <h2 class="feature-title" id="feature-title"></h2>
              <span class="feature-cat" id="feature-cat"></span>
            </div>
            <p class="feature-tagline" id="feature-tagline"></p>
            <div class="feature-meta" id="feature-meta"></div>
            <a class="btn btn--ink feature-cta" id="feature-cta" href="#/play/${featured[0].id}">
              <span>马上开玩</span>${icon('arrowRight')}
            </a>
          </div>
        </article>
        <div class="feature-tabs" id="feature-tabs" role="group" aria-label="切换推荐游戏">
          ${featured
            .map(
              (game, index) => `
            <button class="feature-tab" type="button" data-feature-index="${index}" aria-pressed="${index === 0}">
              <span class="feature-tab-num">0${index + 1}</span>
              <span>${game.name}</span>
            </button>`,
            )
            .join('')}
        </div>
      </div>
    </section>

    <div class="ticker" aria-hidden="true">
      <div class="ticker-track">
        ${[0, 1]
          .map(
            () => `
          <div class="ticker-group">
            <span>打开就玩</span><i>✦</i>
            <span>${GAMES.length} 款精选小游戏</span><i>✦</i>
            <span>免费 · 无广告</span><i>✦</i>
            <span>最高分存在本机</span><i>✦</i>
            <span>手机键盘都能玩</span><i>✦</i>
            <span>不用注册</span><i>✦</i>
          </div>`,
          )
          .join('')}
      </div>
    </div>

    <div id="recent-slot">${recentSection()}</div>

    <section class="section container library-section" id="library" aria-labelledby="library-title">
      <div class="library-head">
        <div class="section-head-copy">
          <span class="section-tag">${icon('grid')} 游戏库</span>
          <h2 class="section-title" id="library-title">挑一款，现在开玩</h2>
          <p class="section-sub">从三分钟解压到烧脑挑战，按心情来选。</p>
        </div>
        <div class="search-box">
          <span class="search-icon" aria-hidden="true">${icon('search')}</span>
          <label class="sr-only" for="game-search">搜索游戏</label>
          <input id="game-search" class="search-input" type="search" placeholder="搜游戏，比如 2048、贪吃蛇…" autocomplete="off" enterkeyhint="search">
          <button class="search-clear" id="search-clear" type="button" aria-label="清空搜索" hidden>${icon('close')}</button>
        </div>
      </div>
      <div class="filter-row">
        <div class="category-pills" id="category-pills" role="group" aria-label="按分类筛选"></div>
        <span class="result-count" id="result-count" aria-live="polite"></span>
      </div>
      <div class="game-grid" id="game-grid"></div>
      <div class="library-empty" id="library-empty" hidden>
        <div class="empty-art empty-art--search" aria-hidden="true">
          <span class="empty-tile t-a"></span>
          <span class="empty-tile t-b">${icon('search')}</span>
        </div>
        <div>
          <h3>没找到这款游戏</h3>
          <p>换个关键词试试，或者回到全部游戏慢慢逛。</p>
        </div>
        <button class="btn btn--surface" id="reset-filters" type="button">${icon('refresh')} 重置筛选</button>
      </div>
    </section>
  </div>`;

  const $ = (sel) => root.querySelector(sel);
  const featureCard = $('#feature-card');
  const featureCover = $('#feature-cover');
  const featureTitle = $('#feature-title');
  const featureCat = $('#feature-cat');
  const featureTagline = $('#feature-tagline');
  const featureMeta = $('#feature-meta');
  const featureCta = $('#feature-cta');
  const featureIndexEl = $('#feature-index');
  const featureTabs = $('#feature-tabs');
  const grid = $('#game-grid');
  const empty = $('#library-empty');
  const resultCount = $('#result-count');
  const searchInput = $('#game-search');
  const searchClear = $('#search-clear');
  const categoryPills = $('#category-pills');
  const heroRandom = $('#hero-random');

  // 填充静态图标占位
  root.querySelectorAll('[data-icon]').forEach((el) => {
    el.innerHTML = icon(el.dataset.icon);
  });

  function paintFeature(index) {
    featureIndex = ((index % featured.length) + featured.length) % featured.length;
    const game = featured[featureIndex];
    featureCover.innerHTML = renderCover(game.id);
    featureCover.className = `feature-cover cover-wrap cover-bg-${game.id}`;
    featureTitle.textContent = game.name;
    featureCat.textContent = getCategoryLabel(game.category);
    featureTagline.textContent = game.tagline;
    featureMeta.innerHTML = featuredMeta(game);
    featureCta.href = `#/play/${game.id}`;
    featureIndexEl.textContent = `0${featureIndex + 1} / 0${featured.length}`;
    featureTabs.querySelectorAll('.feature-tab').forEach((tab, i) => {
      tab.setAttribute('aria-pressed', String(i === featureIndex));
    });
    if (!prefersReducedMotion()) {
      featureCard.classList.remove('is-swapping');
      void featureCard.offsetWidth;
      featureCard.classList.add('is-swapping');
    }
  }

  featureTabs.addEventListener('click', (event) => {
    const tab = event.target.closest('[data-feature-index]');
    if (!tab) return;
    sound.play('click');
    paintFeature(Number(tab.dataset.featureIndex));
  });

  featureTabs.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    let next = featureIndex;
    if (event.key === 'ArrowLeft') next = (featureIndex - 1 + featured.length) % featured.length;
    if (event.key === 'ArrowRight') next = (featureIndex + 1) % featured.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = featured.length - 1;
    paintFeature(next);
    sound.play('click');
    featureTabs.querySelectorAll('.feature-tab')[next]?.focus();
  });

  paintFeature(0);

  function paintCategories() {
    const counts = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]));
    counts.all = GAMES.length;
    GAMES.forEach((game) => {
      counts[game.category] = (counts[game.category] || 0) + 1;
    });
    categoryPills.innerHTML = CATEGORIES.map(
      (cat) => `
      <button class="category-pill" type="button" data-category="${cat.id}" aria-pressed="${cat.id === activeCategory}">
        ${cat.label}<span class="category-count">${counts[cat.id] || 0}</span>
      </button>`,
    ).join('');
  }

  function filteredGames() {
    const q = query.trim().toLowerCase();
    return GAMES.filter((game) => {
      if (activeCategory !== 'all' && game.category !== activeCategory) return false;
      if (!q) return true;
      const haystack = [
        game.name,
        game.tagline,
        game.description,
        getCategoryLabel(game.category),
        ...game.tags,
        ...game.keywords,
      ]
        .join(' ')
        .toLowerCase();
      return q.split(/\s+/).every((token) => haystack.includes(token));
    });
  }

  function paintLibrary() {
    const games = filteredGames();
    const hasFilter = activeCategory !== 'all' || query.trim() !== '';
    grid.innerHTML = libraryCardList(games);
    empty.hidden = games.length > 0;
    grid.hidden = games.length === 0;
    resultCount.textContent = hasFilter ? `找到 ${games.length} 款` : `共 ${games.length} 款`;
    searchClear.hidden = query === '';
    categoryPills.querySelectorAll('.category-pill').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.category === activeCategory));
    });
  }

  paintCategories();
  paintLibrary();

  categoryPills.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-category]');
    if (!btn) return;
    activeCategory = btn.dataset.category;
    sound.play('click');
    paintLibrary();
  });

  searchInput.addEventListener('input', () => {
    query = searchInput.value;
    paintLibrary();
  });

  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && searchInput.value) {
      event.preventDefault();
      searchInput.value = '';
      query = '';
      paintLibrary();
    }
  });

  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    query = '';
    paintLibrary();
    searchInput.focus();
  });

  $('#reset-filters').addEventListener('click', () => {
    activeCategory = 'all';
    query = '';
    searchInput.value = '';
    paintLibrary();
    searchInput.focus();
  });

  // 悬停 / 聚焦时预取游戏模块，点开更快
  const pageEl = root.querySelector('.home-page');
  const preloadFromEvent = (event) => {
    const card = event.target.closest?.('[data-game]');
    if (card) preloadGame(card.dataset.game);
  };
  pageEl.addEventListener('pointerover', preloadFromEvent);
  pageEl.addEventListener('focusin', preloadFromEvent);

  // 首页主按钮：老虎机式随机抽取
  heroRandom.addEventListener('click', (event) => {
    event.stopPropagation();
    if (spinning) return;
    sound.play('click');
    const names = GAMES.map((g) => g.name);
    const target = GAMES[Math.floor(Math.random() * GAMES.length)];
    const label = heroRandom.querySelector('.hero-random-label');
    if (prefersReducedMotion()) {
      window.location.hash = `#/play/${target.id}`;
      return;
    }
    spinning = true;
    heroRandom.disabled = true;
    heroRandom.classList.add('is-spinning');
    let ticks = 0;
    const interval = window.setInterval(() => {
      ticks += 1;
      label.textContent = names[(ticks * 3 + Math.floor(Math.random() * 2)) % names.length];
    }, 65);
    spinTimers.push(interval);
    const timeout = window.setTimeout(() => {
      window.clearInterval(interval);
      label.textContent = target.name;
      window.location.hash = `#/play/${target.id}`;
    }, 430);
    spinTimers.push(timeout);
  });

  return function cleanup() {
    spinTimers.forEach((id) => {
      window.clearInterval(id);
      window.clearTimeout(id);
    });
    spinTimers = [];
  };
}
