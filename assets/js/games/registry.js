/**
 * 游戏模块懒加载注册表：首页只加载元数据与封面，进入游戏时才按需载入对应模块。
 */
const LOADERS = {
  '2048': () => import('./2048.js'),
  snake: () => import('./snake.js'),
  tetris: () => import('./tetris.js'),
  minesweeper: () => import('./minesweeper.js'),
  memory: () => import('./memory.js'),
  breakout: () => import('./breakout.js'),
  gomoku: () => import('./gomoku.js'),
  whack: () => import('./whack.js'),
};

const preloaded = new Map();

export function preloadGame(id) {
  const loader = LOADERS[id];
  if (!loader) return;
  if (!preloaded.has(id)) {
    preloaded.set(id, loader().catch(() => {}));
  }
}

export async function createGameInstance(id, ctx) {
  const loader = LOADERS[id];
  if (!loader) throw new Error(`未知游戏：${id}`);
  const mod = await loader();
  if (typeof mod.createGame !== 'function') throw new Error(`游戏模块缺少 createGame：${id}`);
  return mod.createGame(ctx);
}
