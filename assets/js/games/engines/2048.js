/**
 * 2048 纯逻辑引擎（与 DOM 无关，可被 Node 测试直接导入）。
 * 棋盘为 n×n 的二维数字数组，0 表示空格。
 */
export const SIZE = 4;

export function emptyBoard(size = SIZE) {
  return Array.from({ length: size }, () => Array(size).fill(0));
}

export function cloneBoard(board) {
  return board.map((row) => row.slice());
}

/**
 * 对单行执行“向左合并”，并记录每个源方块的来源与目标位置，供动画使用。
 */
export function slideLineDetailed(line) {
  const items = [];
  line.forEach((value, index) => {
    if (value) items.push({ value, src: index });
  });

  const out = [];
  const sources = [];
  let score = 0;

  for (let i = 0; i < items.length; ) {
    if (i + 1 < items.length && items[i].value === items[i + 1].value) {
      const value = items[i].value * 2;
      const dest = out.length;
      out.push(value);
      score += value;
      sources.push({ src: items[i].src, dest, value: items[i].value, merged: true });
      sources.push({ src: items[i + 1].src, dest, value: items[i + 1].value, merged: true });
      i += 2;
    } else {
      const dest = out.length;
      out.push(items[i].value);
      sources.push({ src: items[i].src, dest, value: items[i].value, merged: false });
      i += 1;
    }
  }

  while (out.length < line.length) out.push(0);
  const moved = out.some((value, index) => value !== line[index]);
  return { line: out, score, moved, sources };
}

/**
 * 执行一次移动。返回新棋盘、得分、是否发生移动，以及用于动画的方块轨迹。
 * @param {number[][]} board
 * @param {'left'|'right'|'up'|'down'} dir
 */
export function moveBoardDetailed(board, dir) {
  const size = board.length;
  const next = emptyBoard(size);
  const moves = [];
  let score = 0;
  let moved = false;

  if (dir === 'left' || dir === 'right') {
    for (let r = 0; r < size; r++) {
      const reversed = dir === 'right';
      const line = reversed ? board[r].slice().reverse() : board[r].slice();
      const res = slideLineDetailed(line);
      score += res.score;
      if (res.moved) moved = true;
      next[r] = reversed ? res.line.slice().reverse() : res.line;
      for (const src of res.sources) {
        moves.push({
          fromR: r,
          fromC: reversed ? size - 1 - src.src : src.src,
          toR: r,
          toC: reversed ? size - 1 - src.dest : src.dest,
          value: src.value,
          merged: src.merged,
        });
      }
    }
  } else if (dir === 'up' || dir === 'down') {
    for (let c = 0; c < size; c++) {
      const reversed = dir === 'down';
      const line = [];
      for (let r = 0; r < size; r++) line.push(board[r][c]);
      if (reversed) line.reverse();
      const res = slideLineDetailed(line);
      score += res.score;
      if (res.moved) moved = true;
      const outLine = reversed ? res.line.slice().reverse() : res.line;
      for (let r = 0; r < size; r++) next[r][c] = outLine[r];
      for (const src of res.sources) {
        moves.push({
          fromR: reversed ? size - 1 - src.src : src.src,
          fromC: c,
          toR: reversed ? size - 1 - src.dest : src.dest,
          toC: c,
          value: src.value,
          merged: src.merged,
        });
      }
    }
  } else {
    throw new Error(`未知方向：${dir}`);
  }

  return { board: next, score, moved, moves };
}

export function moveBoard(board, dir) {
  const { board: next, score, moved } = moveBoardDetailed(board, dir);
  return { board: next, score, moved };
}

export function getEmptyCells(board) {
  const cells = [];
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      if (board[r][c] === 0) cells.push({ r, c });
    }
  }
  return cells;
}

export function addRandomTile(board, random = Math.random) {
  const next = cloneBoard(board);
  const empty = getEmptyCells(next);
  if (!empty.length) return { board: next, tile: null };
  const index = Math.min(empty.length - 1, Math.floor(random() * empty.length));
  const cell = empty[index];
  const value = random() < 0.9 ? 2 : 4;
  next[cell.r][cell.c] = value;
  return { board: next, tile: { r: cell.r, c: cell.c, value } };
}

export function canMove(board) {
  const size = board.length;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const value = board[r][c];
      if (value === 0) return true;
      if (c + 1 < size && board[r][c + 1] === value) return true;
      if (r + 1 < size && board[r + 1][c] === value) return true;
    }
  }
  return false;
}

export function hasWon(board, target = 2048) {
  return board.some((row) => row.some((value) => value >= target));
}
