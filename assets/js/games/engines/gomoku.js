/**
 * 五子棋纯逻辑引擎：胜负判定、候选点生成、棋型评分与三档 AI。
 * 棋盘值：0 空、1 黑（玩家）、2 白（电脑）。
 */
export const BOARD_SIZE = 15;
export const EMPTY = 0;
export const BLACK = 1;
export const WHITE = 2;

const DIRECTIONS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

const WIN_SCORE = 1_000_000;

// 按优先级从高到低匹配；每个方向取命中的最高分棋型
const PATTERNS = [
  [/11111/, 1_000_000],
  [/011110/, 100_000],
  [/11011|10111|11101/, 20_000],
  [/011112|211110|11110|01111/, 10_000],
  [/001110|011100|011010|010110|0011010|0101100|0110100|0010110/, 8_000],
  [/211100|001112|211010|010112|11010|01011|10110|01101|01110|11100|00111/, 800],
  [/001100|011000|000110|010100|001010|010010/, 300],
  [/110|011|101|1001|10001/, 50],
  [/1/, 5],
];

export function createBoard(size = BOARD_SIZE) {
  return Array.from({ length: size }, () => Array(size).fill(EMPTY));
}

export function cloneBoard(board) {
  return board.map((row) => row.slice());
}

export function inBounds(board, r, c) {
  return r >= 0 && r < board.length && c >= 0 && c < board[0].length;
}

export function checkWin(board, r, c, player) {
  if (!inBounds(board, r, c) || board[r][c] !== player) return null;
  for (const [dr, dc] of DIRECTIONS) {
    const line = [{ r, c }];
    for (const sign of [-1, 1]) {
      let nr = r + dr * sign;
      let nc = c + dc * sign;
      while (inBounds(board, nr, nc) && board[nr][nc] === player) {
        if (sign === -1) line.unshift({ r: nr, c: nc });
        else line.push({ r: nr, c: nc });
        nr += dr * sign;
        nc += dc * sign;
      }
    }
    if (line.length >= 5) return { winner: player, line };
  }
  return null;
}

export function isWinningMove(board, r, c, player) {
  if (!inBounds(board, r, c) || board[r][c] !== EMPTY) return false;
  for (const [dr, dc] of DIRECTIONS) {
    let count = 1;
    for (const sign of [-1, 1]) {
      let nr = r + dr * sign;
      let nc = c + dc * sign;
      while (inBounds(board, nr, nc) && board[nr][nc] === player) {
        count += 1;
        nr += dr * sign;
        nc += dc * sign;
      }
    }
    if (count >= 5) return true;
  }
  return false;
}

export function isBoardFull(board) {
  return board.every((row) => row.every((v) => v !== EMPTY));
}

export function getCandidateMoves(board, radius = 2) {
  const size = board.length;
  let hasStone = false;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c] !== EMPTY) {
        hasStone = true;
        break;
      }
    }
    if (hasStone) break;
  }
  const center = Math.floor(size / 2);
  if (!hasStone) return [{ r: center, c: center }];

  const seen = new Set();
  const moves = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c] !== EMPTY) continue;
      let near = false;
      for (let dr = -radius; dr <= radius && !near; dr++) {
        for (let dc = -radius; dc <= radius; dc++) {
          if (!dr && !dc) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (inBounds(board, nr, nc) && board[nr][nc] !== EMPTY) {
            near = true;
            break;
          }
        }
      }
      if (near) {
        const key = r * size + c;
        if (!seen.has(key)) {
          seen.add(key);
          moves.push({ r, c });
        }
      }
    }
  }
  return moves;
}

function lineString(board, r, c, dr, dc, player) {
  const opponent = player === BLACK ? WHITE : BLACK;
  let s = '';
  for (let offset = -4; offset <= 4; offset++) {
    if (offset === 0) {
      s += '1';
      continue;
    }
    const rr = r + dr * offset;
    const cc = c + dc * offset;
    if (!inBounds(board, rr, cc)) {
      s += '2';
    } else {
      const value = board[rr][cc];
      if (value === EMPTY) s += '0';
      else if (value === player) s += '1';
      else if (value === opponent) s += '2';
      else s += '0';
    }
  }
  return s;
}

/**
 * 评估在 (r, c) 落子对 player 的价值（仅看该点周围棋型，不修改棋盘）。
 */
export function evaluatePoint(board, r, c, player) {
  if (!inBounds(board, r, c) || board[r][c] !== EMPTY) return 0;
  let total = 0;
  for (const [dr, dc] of DIRECTIONS) {
    const s = lineString(board, r, c, dr, dc, player);
    for (const [re, score] of PATTERNS) {
      if (re.test(s)) {
        total += score;
        break;
      }
    }
  }
  const size = board.length;
  const center = Math.floor(size / 2);
  const dist = Math.max(Math.abs(r - center), Math.abs(c - center));
  total += Math.max(0, center - dist) * 2;
  return total;
}

function scoreCandidate(board, r, c, aiPlayer) {
  const human = aiPlayer === BLACK ? WHITE : BLACK;
  const attack = evaluatePoint(board, r, c, aiPlayer);
  const defense = evaluatePoint(board, r, c, human);
  return { r, c, attack, defense, base: attack + defense * 0.88 };
}

function pickWeighted(list, weights, random) {
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = random() * total;
  for (let i = 0; i < list.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return list[i];
  }
  return list[list.length - 1];
}

function simulate(board, r, c, player) {
  board[r][c] = player;
}

function undo(board, r, c) {
  board[r][c] = EMPTY;
}

function hardLookahead(board, scored, aiPlayer) {
  const human = aiPlayer === BLACK ? WHITE : BLACK;
  const top = scored.slice(0, 10);
  let best = null;
  let bestValue = -Infinity;

  for (const move of top) {
    const winsNow = isWinningMove(board, move.r, move.c, aiPlayer);
    simulate(board, move.r, move.c, aiPlayer);
    if (winsNow) {
      undo(board, move.r, move.c);
      return move;
    }
    // 对手是否有立即获胜点；没有的话找对手最强回应
    const replyCandidates = getCandidateMoves(board, 2);
    let humanWin = false;
    let humanBest = null;
    let humanBestScore = -Infinity;
    for (const rc of replyCandidates) {
      if (isWinningMove(board, rc.r, rc.c, human)) {
        humanWin = true;
        break;
      }
      const attack = evaluatePoint(board, rc.r, rc.c, human);
      const defense = evaluatePoint(board, rc.r, rc.c, aiPlayer);
      const score = attack + defense * 0.55;
      if (score > humanBestScore) {
        humanBestScore = score;
        humanBest = rc;
      }
    }

    if (humanWin) {
      undo(board, move.r, move.c);
      continue;
    }

    let followUp = 0;
    if (humanBest) {
      simulate(board, humanBest.r, humanBest.c, human);
      const nextCandidates = getCandidateMoves(board, 2);
      for (const nc of nextCandidates) {
        if (isWinningMove(board, nc.r, nc.c, aiPlayer)) {
          followUp = WIN_SCORE;
          break;
        }
        const attack = evaluatePoint(board, nc.r, nc.c, aiPlayer);
        if (attack > followUp) followUp = attack;
      }
      undo(board, humanBest.r, humanBest.c);
    }

    const value = move.base + followUp * 0.55 - humanBestScore * 0.42;
    undo(board, move.r, move.c);
    if (value > bestValue) {
      bestValue = value;
      best = move;
    }
  }

  return best || top[0];
}

/**
 * 选择电脑落子。difficulty: 'easy' | 'normal' | 'hard'
 */
export function chooseAIMove(board, difficulty = 'normal', random = Math.random, aiPlayer = WHITE) {
  const human = aiPlayer === BLACK ? WHITE : BLACK;
  if (isBoardFull(board)) return null;
  const candidates = getCandidateMoves(board, 2);
  if (!candidates.length) return null;

  const scored = candidates.map(({ r, c }) => scoreCandidate(board, r, c, aiPlayer));
  scored.sort((a, b) => b.base - a.base || a.r - b.r || a.c - b.c);

  // 1. 能赢立刻赢
  const winning = scored.filter((m) => m.attack >= WIN_SCORE);
  if (winning.length) return { r: winning[0].r, c: winning[0].c };

  // 2. 必须挡住对手的成五
  const blocks = scored.filter((m) => m.defense >= WIN_SCORE);
  if (blocks.length) {
    blocks.sort((a, b) => b.attack + b.defense - (a.attack + a.defense) || a.r - b.r || a.c - b.c);
    return { r: blocks[0].r, c: blocks[0].c };
  }

  if (difficulty === 'easy') {
    const top = scored.slice(0, 6);
    const weights = [0.45, 0.24, 0.15, 0.09, 0.05, 0.02].slice(0, top.length);
    const pick = pickWeighted(top, weights, random);
    return { r: pick.r, c: pick.c };
  }

  if (difficulty === 'hard') {
    const pick = hardLookahead(board, scored, aiPlayer);
    return { r: pick.r, c: pick.c };
  }

  // normal：在最高分的三个候选中带一点随机性；遇到强威胁时保持最优
  if (scored[0].base >= 8_000) return { r: scored[0].r, c: scored[0].c };
  const top = scored.slice(0, 3);
  const weights = [0.7, 0.2, 0.1].slice(0, top.length);
  const pick = pickWeighted(top, weights, random);
  return { r: pick.r, c: pick.c };
}
