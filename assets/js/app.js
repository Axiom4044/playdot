/**
 * 应用入口：hash 路由（首页 / 游戏页）、顶栏音效开关、随机抽取与锚点滚动。
 */
import { GAMES, getGame } from './data/games.js';
import { mountHome } from './home.js';
import { mountGamePage } from './game-page.js';
import { sound } from './core/sound.js';
import { icon } from './core/icons.js';
import { prefersReducedMotion } from './core/format.js';

const main = document.getElementById('main');
const header = document.getElementById('site-header');
const soundToggle = document.getElementById('sound-toggle');
const soundIcon = soundToggle.querySelector('.sound-icon');
const soundState = soundToggle.querySelector('.sound-state');

let currentCleanup = null;
let currentRoute = 'home';
let currentGameId = null;
let pendingScroll = null;

/* -------------------- 顶栏与音效 -------------------- */
function syncSoundToggle() {
  const enabled = sound.enabled;
  soundIcon.innerHTML = icon(enabled ? 'volume' : 'volumeOff');
  soundToggle.setAttribute('aria-pressed', String(enabled));
  soundToggle.title = enabled ? '音效已开启，点击关闭' : '音效已关闭，点击开启';
  soundState.textContent = enabled ? '开' : '关';
}

soundToggle.addEventListener('click', () => {
  if (sound.enabled) {
    sound.play('click');
    sound.setEnabled(false);
  } else {
    sound.setEnabled(true);
    sound.play('click');
  }
  syncSoundToggle();
});

function unlockSound() {
  sound.unlock();
}

document.addEventListener('pointerdown', unlockSound, { once: true, passive: true });
document.addEventListener('keydown', unlockSound, { once: true });

function onScroll() {
  header.classList.toggle('is-scrolled', window.scrollY > 10);
}

window.addEventListener('scroll', onScroll, { passive: true });

/* -------------------- 图标占位 -------------------- */
document.querySelectorAll('[data-icon]').forEach((el) => {
  el.innerHTML = icon(el.dataset.icon);
});

/* -------------------- 路由 -------------------- */
function parseHash() {
  const raw = window.location.hash.replace(/^#/, '');
  const parts = raw.split('/').filter(Boolean);
  if (parts[0] === 'play' && parts[1]) {
    return { route: 'game', id: decodeURIComponent(parts[1]) };
  }
  return { route: 'home', id: null };
}

// 页面切换时立即回到顶部：全局 scroll-behavior: smooth 会让 scrollTo 变成慢速滚动
function jumpToTop() {
  const rootStyle = document.documentElement.style;
  const previous = rootStyle.scrollBehavior;
  rootStyle.scrollBehavior = 'auto';
  window.scrollTo(0, 0);
  rootStyle.scrollBehavior = previous;
}

function scrollToTarget(id) {
  const target = document.getElementById(id);
  if (!target) return;
  target.scrollIntoView({
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    block: 'start',
  });
}

async function handleRoute() {
  const parsed = parseHash();
  const isGame = parsed.route === 'game';

  if (currentCleanup) {
    try {
      currentCleanup();
    } catch (error) {
      console.warn('[玩点] 页面清理失败：', error);
    }
    currentCleanup = null;
  }

  currentRoute = parsed.route;
  currentGameId = isGame ? parsed.id : null;
  document.body.classList.toggle('is-game', isGame);

  const scrollTarget = pendingScroll;
  pendingScroll = null;

  if (!isGame) {
    if (!scrollTarget) jumpToTop();
    document.title = '玩点 PLAYDOT · 打开就玩的迷你游戏合集';
    currentCleanup = mountHome(main);
    if (scrollTarget) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => scrollToTarget(scrollTarget));
      });
    }
  } else {
    jumpToTop();
    currentCleanup = mountGamePage(main, parsed.id);
  }

  onScroll();
}

window.addEventListener('hashchange', handleRoute);

/* -------------------- 全局点击委托 -------------------- */
function pickRandomGame() {
  let pool = GAMES;
  if (currentGameId) {
    const others = GAMES.filter((game) => game.id !== currentGameId);
    if (others.length) pool = others;
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

document.addEventListener('click', (event) => {
  if (event.defaultPrevented) return;
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;

  // 顶部 Logo：在首页时回到顶部
  const brand = target.closest('a.brand');
  if (brand && currentRoute === 'home') {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    return;
  }

  // 随机抽取（首页主按钮自行处理动画并阻止冒泡）
  const randomBtn = target.closest('[data-random]');
  if (randomBtn && !randomBtn.disabled) {
    event.preventDefault();
    const game = pickRandomGame();
    if (!game) return;
    sound.play('click');
    window.location.hash = `#/play/${game.id}`;
    return;
  }

  // 锚点滚动：在游戏页点击“游戏库 / 最近玩过 / 返回游戏库”时先回首页再滚动
  const scrollEl = target.closest('[data-scroll]');
  if (scrollEl) {
    event.preventDefault();
    const id = scrollEl.dataset.scroll;
    if (currentRoute === 'home') {
      scrollToTarget(id);
    } else {
      pendingScroll = id;
      window.location.hash = '#/';
    }
  }
});

/* -------------------- 启动 -------------------- */
syncSoundToggle();
onScroll();
handleRoute();
