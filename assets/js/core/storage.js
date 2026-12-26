/**
 * 本地存储封装：最高分、最近游玩、音效偏好。
 * 所有数据仅保存在当前浏览器；在隐私模式或禁用存储时自动降级为内存存储。
 */
const PREFIX = 'wandian:v1:';
const KEYS = {
  best: `${PREFIX}best`,
  recent: `${PREFIX}recent`,
  sound: `${PREFIX}sound`,
};

const memory = new Map();
let warned = false;

function readRaw(key) {
  try {
    const value = window.localStorage.getItem(key);
    return value === null ? memory.get(key) ?? null : value;
  } catch {
    if (!warned) {
      warned = true;
      console.warn('[玩点] 本地存储不可用，记录仅保留在本次会话中。');
    }
    return memory.get(key) ?? null;
  }
}

function writeRaw(key, value) {
  memory.set(key, value);
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // 内存中的副本已写入，忽略持久化失败
  }
}

function readJSON(key, fallback) {
  const raw = readRaw(key);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export const storage = {
  getBestMap() {
    const map = readJSON(KEYS.best, {});
    return map && typeof map === 'object' && !Array.isArray(map) ? map : {};
  },

  getBest(gameId) {
    const value = Number(this.getBestMap()[gameId] || 0);
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  },

  /** 仅在更高时写入；返回当前最高分 */
  setBest(gameId, score) {
    const value = Math.max(0, Math.floor(Number(score) || 0));
    const map = this.getBestMap();
    if (value <= Number(map[gameId] || 0)) return Number(map[gameId] || 0);
    map[gameId] = value;
    writeRaw(KEYS.best, JSON.stringify(map));
    return value;
  },

  /** 返回按最近游玩时间倒序的数组：[{ id, score, lastPlayed }] */
  getRecents() {
    const list = readJSON(KEYS.recent, []);
    if (!Array.isArray(list)) return [];
    return list
      .filter((item) => item && typeof item.id === 'string' && Number.isFinite(Number(item.lastPlayed)))
      .map((item) => ({
        id: item.id,
        score: Math.max(0, Math.floor(Number(item.score) || 0)),
        lastPlayed: Number(item.lastPlayed),
      }))
      .sort((a, b) => b.lastPlayed - a.lastPlayed);
  },

  /**
   * 记录一次游玩。若已经存在同一游戏，则更新得分与时间。
   * 可传入 score 更新当前得分；不传则保留旧分数，仅刷新时间。
   */
  recordPlay(gameId, score, { touchTime = true } = {}) {
    const list = this.getRecents();
    const existing = list.find((item) => item.id === gameId);
    const now = Date.now();
    if (existing) {
      if (score !== undefined) existing.score = Math.max(0, Math.floor(Number(score) || 0));
      if (touchTime) existing.lastPlayed = now;
    } else {
      list.unshift({
        id: gameId,
        score: Math.max(0, Math.floor(Number(score) || 0)),
        lastPlayed: now,
      });
    }
    const trimmed = list.sort((a, b) => b.lastPlayed - a.lastPlayed).slice(0, 12);
    writeRaw(KEYS.recent, JSON.stringify(trimmed));
  },

  removeRecent(gameId) {
    const list = this.getRecents().filter((item) => item.id !== gameId);
    writeRaw(KEYS.recent, JSON.stringify(list));
  },

  getSoundEnabled() {
    return readRaw(KEYS.sound) !== '0';
  },

  setSoundEnabled(enabled) {
    writeRaw(KEYS.sound, enabled ? '1' : '0');
  },
};
