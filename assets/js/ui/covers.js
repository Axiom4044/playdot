/**
 * 八款游戏的定制封面插画（纯 HTML + CSS，使用 cqw 容器单位自适应任意尺寸）。
 * 同一份结构同时用于首页卡片、精选大卡与最近游玩缩略图。
 */
import { icon } from '../core/icons.js';
import { CRITTER_SVGS } from './critters.js';

const spark = (cls = '') => `<span class="cover-spark ${cls}" aria-hidden="true">✦</span>`;

const COVERS = {
  '2048': () => `
    <div class="cover-art cover--2048">
      <span class="c-ghost" aria-hidden="true">2048</span>
      <span class="cover-orbit c-orbit-a"></span>
      <span class="cover-orbit c-orbit-b"></span>
      <div class="c2048-board">
        <span class="c2048-tile v2">2</span>
        <span class="c2048-tile v4">4</span>
        <span class="c2048-tile v8">8</span>
        <span class="c2048-tile v16">16</span>
        <span class="c2048-tile v32">32</span>
        <span class="c2048-tile v64">64</span>
        <span class="c2048-tile v128">128</span>
        <span class="c2048-tile v256">256</span>
        <span class="c2048-tile v2048">2048</span>
      </div>
      ${spark('spark-a')}${spark('spark-b')}
    </div>`,

  snake: () => `
    <div class="cover-art cover--snake">
      <span class="cover-orbit c-orbit-a"></span>
      <span class="cover-orbit c-orbit-b"></span>
      <div class="c-snake-board">
        <span class="c-snake-seg c-snake-head" style="--x:70%;--y:30%"><i></i><i></i></span>
        <span class="c-snake-seg" style="--x:56%;--y:30%"></span>
        <span class="c-snake-seg" style="--x:42%;--y:30%"></span>
        <span class="c-snake-seg" style="--x:28%;--y:30%"></span>
        <span class="c-snake-seg" style="--x:28%;--y:52%"></span>
        <span class="c-snake-seg" style="--x:28%;--y:74%"></span>
        <span class="c-snake-seg c-snake-tail" style="--x:14%;--y:74%"></span>
        <span class="c-snake-apple"><i></i></span>
      </div>
      ${spark('spark-a')}${spark('spark-b')}
    </div>`,

  tetris: () => {
    const cells = [
      '', '', '', '', '', '', '', '',
      '', '', 'y', 'y', 'y', '', '', '',
      '', '', '', '', '', '', '', '',
      '', '', '', '', '', '', 'p', 'p',
      '', '', 'm', 'm', '', '', 'p', 'p',
      '', 'c', 'c', 'm', 'm', 'y', 'y', 'y',
      's', 's', 'c', 'c', 'b', 'b', 'y', 'y',
    ];
    return `
    <div class="cover-art cover--tetris">
      <span class="cover-orbit c-orbit-a"></span>
      <span class="cover-orbit c-orbit-b"></span>
      <div class="c-tetris-panel">
        <div class="c-tetris-grid">
          ${cells.map((c) => `<span class="c-blk ${c ? `c-blk--${c}` : 'c-blk--empty'}"></span>`).join('')}
        </div>
        <div class="c-tetris-fall">
          <span class="c-blk c-blk--o"></span>
          <span class="c-blk c-blk--o"></span>
          <span class="c-blk c-blk--o"></span>
          <span class="c-blk c-blk--o"></span>
        </div>
      </div>
      ${spark('spark-a')}${spark('spark-b')}
    </div>`;
  },

  minesweeper: () => {
    const cells = [
      ['open', '1'], ['open', ''], ['covered', ''], ['flag', ''],
      ['open', '2'], ['open', '1'], ['covered', ''], ['covered', ''],
      ['covered', ''], ['covered', ''], ['mine', ''], ['covered', ''],
      ['flag', ''], ['covered', ''], ['covered', ''], ['open', '3'],
    ];
    return `
    <div class="cover-art cover--mines">
      <span class="cover-orbit c-orbit-a"></span>
      <span class="cover-orbit c-orbit-b"></span>
      <div class="c-mines-board">
        ${cells.map(([kind, value]) => {
          if (kind === 'open') return `<span class="c-ms-cell is-open ${value ? `n${value}` : ''}">${value}</span>`;
          if (kind === 'flag') return `<span class="c-ms-cell is-flag">${icon('flag')}</span>`;
          if (kind === 'mine') return `<span class="c-ms-cell is-mine">${icon('bomb')}</span>`;
          return `<span class="c-ms-cell is-covered"></span>`;
        }).join('')}
      </div>
      ${spark('spark-a')}${spark('spark-b')}
    </div>`;
  },

  memory: () => `
    <div class="cover-art cover--memory">
      <span class="cover-orbit c-orbit-a"></span>
      <span class="cover-orbit c-orbit-b"></span>
      <div class="c-memory-cards">
        <span class="c-mem-card c-mem-back"><span>✦</span></span>
        <span class="c-mem-card c-mem-front c-mem-star">${icon('star')}</span>
        <span class="c-mem-card c-mem-front c-mem-heart">${icon('heart')}</span>
        <span class="c-mem-card c-mem-back c-mem-last"><span>✦</span></span>
      </div>
      ${spark('spark-a')}${spark('spark-b')}
    </div>`,

  breakout: () => `
    <div class="cover-art cover--breakout">
      <span class="cover-orbit c-orbit-a"></span>
      <span class="cover-orbit c-orbit-b"></span>
      <div class="c-breakout-panel">
        <div class="c-bricks">
          <span class="c-brick b-coral"></span><span class="c-brick b-coral"></span><span class="c-brick b-coral"></span><span class="c-brick b-coral"></span><span class="c-brick b-coral"></span>
          <span class="c-brick b-butter"></span><span class="c-brick b-butter"></span><span class="c-brick b-butter"></span><span class="c-brick b-butter"></span><span class="c-brick b-butter"></span>
          <span class="c-brick b-mint"></span><span class="c-brick b-mint"></span><span class="c-brick b-mint"></span><span class="c-brick b-mint"></span><span class="c-brick b-empty"></span>
          <span class="c-brick b-sky"></span><span class="c-brick b-sky"></span><span class="c-brick b-empty"></span><span class="c-brick b-sky"></span><span class="c-brick b-empty"></span>
        </div>
        <svg class="c-breakout-trail" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M80 44 Q 74 22 56 29" fill="none" stroke="#FFD84D" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="1 5"/>
        </svg>
        <span class="c-breakout-ball"></span>
        <span class="c-breakout-paddle"></span>
      </div>
      ${spark('spark-a')}${spark('spark-b')}
    </div>`,

  gomoku: () => {
    const stones = [
      ['black', 25, 50], ['black', 37.5, 50], ['black', 50, 50], ['black', 62.5, 50], ['black', 75, 50, 'win'],
      ['white', 25, 37.5], ['white', 37.5, 37.5], ['white', 50, 37.5], ['white', 62.5, 37.5], ['white', 50, 62.5],
      ['black', 37.5, 62.5], ['white', 62.5, 62.5], ['black', 62.5, 37.5],
    ];
    return `
    <div class="cover-art cover--gomoku">
      <span class="cover-orbit c-orbit-a"></span>
      <span class="cover-orbit c-orbit-b"></span>
      <div class="c-gomoku-board">
        <div class="c-gomoku-grid">
          <span class="c-gomoku-star" style="--x:25%;--y:25%"></span>
          <span class="c-gomoku-star" style="--x:75%;--y:25%"></span>
          <span class="c-gomoku-star" style="--x:50%;--y:50%"></span>
          <span class="c-gomoku-star" style="--x:25%;--y:75%"></span>
          <span class="c-gomoku-star" style="--x:75%;--y:75%"></span>
          ${stones.map(([color, x, y, extra = '']) => `<span class="c-stone c-stone--${color} ${extra ? 'is-win' : ''}" style="--x:${x}%;--y:${y}%"></span>`).join('')}
        </div>
      </div>
      ${spark('spark-a')}${spark('spark-b')}
    </div>`;
  },

  whack: () => `
    <div class="cover-art cover--whack">
      <span class="cover-orbit c-orbit-a"></span>
      <span class="cover-orbit c-orbit-b"></span>
      <div class="c-whack-scene">
        <div class="c-whack-hole h1"><span class="c-whack-dirt"></span><span class="c-whack-mole">${CRITTER_SVGS.mole}</span></div>
        <div class="c-whack-hole h2 is-gold"><span class="c-whack-dirt"></span><span class="c-whack-mole">${CRITTER_SVGS.gold}</span></div>
        <div class="c-whack-hole h3"><span class="c-whack-dirt"></span><span class="c-whack-mole c-whack-bomb">${CRITTER_SVGS.bomb}</span></div>
        <span class="c-whack-pow">POW!</span>
      </div>
      ${spark('spark-a')}${spark('spark-b')}
    </div>`,
};

export function renderCover(id) {
  const factory = COVERS[id];
  return factory ? factory() : '';
}
