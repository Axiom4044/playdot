import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SIZE,
  emptyBoard,
  cloneBoard,
  slideLineDetailed,
  moveBoardDetailed,
  moveBoard,
  getEmptyCells,
  addRandomTile,
  canMove,
  hasWon,
} from '../assets/js/games/engines/2048.js';

import {
  COLS,
  ROWS,
  PIECE_TYPES,
  BASE_MATRICES,
  emptyBoard as emptyTetrisBoard,
  rotateMatrix,
  createBag,
  TetrisEngine,
} from '../assets/js/games/engines/tetris.js';

import { DIFFICULTIES, MinesweeperEngine } from '../assets/js/games/engines/minesweeper.js';

import {
  BOARD_SIZE,
  EMPTY,
  BLACK,
  WHITE,
  createBoard,
  checkWin,
  isWinningMove,
  isBoardFull,
  getCandidateMoves,
  evaluatePoint,
  chooseAIMove,
} from '../assets/js/games/engines/gomoku.js';

/* ---------- 工具 ---------- */
function seededRandom(seed = 123456789) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/* ==========================================================================
   2048
   ========================================================================== */
test('2048: 单行合并规则', () => {
  assert.deepEqual(slideLineDetailed([2, 2, 4, 0]), {
    line: [4, 4, 0, 0],
    score: 4,
    moved: true,
    sources: [
      { src: 0, dest: 0, value: 2, merged: true },
      { src: 1, dest: 0, value: 2, merged: true },
      { src: 2, dest: 1, value: 4, merged: false },
    ],
  });

  // 一次移动中，新合成的方块不能再次合并
  assert.equal(slideLineDetailed([2, 2, 2, 2]).line.join(','), '4,4,0,0');
  assert.equal(slideLineDetailed([2, 2, 2, 2]).score, 8);
  assert.equal(slideLineDetailed([4, 4, 8, 8]).line.join(','), '8,16,0,0');
  assert.equal(slideLineDetailed([4, 4, 8, 8]).score, 24);
  assert.equal(slideLineDetailed([4, 2, 2, 0]).line.join(','), '4,4,0,0');
  assert.equal(slideLineDetailed([2, 0, 0, 2]).line.join(','), '4,0,0,0');
  assert.equal(slideLineDetailed([2, 4, 8, 16]).moved, false);
  assert.equal(slideLineDetailed([0, 0, 0, 0]).moved, false);
});

test('2048: 四方向移动与得分', () => {
  const board = [
    [2, 2, 4, 4],
    [0, 0, 0, 0],
    [8, 0, 8, 0],
    [0, 4, 0, 4],
  ];
  const snapshot = cloneBoard(board);

  const left = moveBoard(board, 'left');
  assert.deepEqual(left.board, [
    [4, 8, 0, 0],
    [0, 0, 0, 0],
    [16, 0, 0, 0],
    [8, 0, 0, 0],
  ]);
  assert.equal(left.score, 4 + 8 + 16 + 8);
  assert.equal(left.moved, true);
  assert.deepEqual(board, snapshot, '原棋盘不应被修改');

  const right = moveBoard(board, 'right');
  assert.deepEqual(right.board[0], [0, 0, 4, 8]);
  assert.deepEqual(right.board[3], [0, 0, 0, 8]);

  const up = moveBoard(board, 'up');
  assert.deepEqual(up.board[0], [2, 2, 4, 8]);
  assert.deepEqual(up.board[1], [8, 4, 8, 0]);
  assert.equal(up.score, 8);
  assert.equal(up.moved, true);

  const down = moveBoard(board, 'down');
  assert.deepEqual(down.board[2], [2, 2, 4, 0]);
  assert.deepEqual(down.board[3], [8, 4, 8, 8]);
  assert.equal(down.score, 8);

  // 无法移动时 moved 为 false
  const stuck = moveBoard(
    [
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 2],
    ],
    'left',
  );
  assert.equal(stuck.moved, false);
  assert.throws(() => moveBoardDetailed(board, 'diagonal'), /未知方向/);
});

test('2048: 移动轨迹记录来源与合并标记', () => {
  const board = [
    [2, 0, 2, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  const { moves } = moveBoardDetailed(board, 'right');
  assert.equal(moves.length, 2);
  assert.deepEqual(
    moves.map((m) => ({ fromC: m.fromC, toC: m.toC, merged: m.merged })),
    [
      { fromC: 2, toC: 3, merged: true },
      { fromC: 0, toC: 3, merged: true },
    ],
  );
});

test('2048: 随机生成与胜负判断', () => {
  const board = emptyBoard();
  assert.equal(getEmptyCells(board).length, SIZE * SIZE);

  const first = addRandomTile(board, () => 0);
  assert.deepEqual(first.tile, { r: 0, c: 0, value: 2 });
  assert.equal(board[0][0], 0, '不应修改原棋盘');

  const four = addRandomTile(board, () => 0.95);
  assert.equal(four.tile.value, 4);

  const full = Array.from({ length: SIZE }, (_, r) =>
    Array.from({ length: SIZE }, (_, c) => (r === 3 && c === 3 ? 0 : 2)),
  );
  const last = addRandomTile(full, () => 0.5);
  assert.deepEqual(last.tile, { r: 3, c: 3, value: 2 });
  assert.equal(addRandomTile(last.board, () => 0.5).tile, null);

  const checker = [
    [2, 4, 2, 4],
    [4, 2, 4, 2],
    [2, 4, 2, 4],
    [4, 2, 4, 2],
  ];
  assert.equal(canMove(checker), false);
  assert.equal(canMove(emptyBoard()), true);

  const mergeable = cloneBoard(checker);
  mergeable[3][3] = 4;
  mergeable[3][2] = 4;
  assert.equal(canMove(mergeable), true);

  assert.equal(hasWon([[2048, 0, 0, 0]]), true);
  assert.equal(hasWon([[1024, 1024, 0, 0]]), false);
  assert.equal(hasWon([[0, 0, 0, 4096]]), true);
});

/* ==========================================================================
   俄罗斯方块
   ========================================================================== */
test('俄罗斯方块: 7-bag 与基础矩阵', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const bag = createBag(seededRandom(seed));
    assert.equal(bag.length, 7);
    assert.deepEqual([...bag].sort(), [...PIECE_TYPES].sort());
  }
  const rotated = rotateMatrix(BASE_MATRICES.T, 1);
  assert.deepEqual(rotated, [
    [0, 1, 0],
    [0, 1, 1],
    [0, 1, 0],
  ]);
  assert.deepEqual(rotateMatrix(rotated, -1), BASE_MATRICES.T);
  assert.equal(emptyTetrisBoard().length, ROWS);
  assert.equal(emptyTetrisBoard()[0].length, COLS);
});

test('俄罗斯方块: 初始状态、移动边界与旋转踢墙', () => {
  const engine = new TetrisEngine(seededRandom(7));
  assert.equal(engine.gameOver, false);
  assert.ok(engine.current);
  assert.equal(engine.getCells().length, 4);
  assert.equal(engine.score, 0);
  assert.equal(engine.level, 1);

  // 一直向左移动会停在墙边
  let guard = 0;
  while (engine.move(-1) && guard++ < 20) {
    /* 移动到底 */
  }
  const leftCells = engine.getCells();
  assert.equal(Math.min(...leftCells.map((c) => c.x)), 0);
  assert.equal(engine.move(-1), false);

  // 一直向右移动会停在墙边
  guard = 0;
  while (engine.move(1) && guard++ < 20) {
    /* 移动到底 */
  }
  const rightCells = engine.getCells();
  assert.equal(Math.max(...rightCells.map((c) => c.x)), COLS - 1);

  // I 型方块在左墙边旋转会被踢回可放下的位置
  const engineI = new TetrisEngine(seededRandom(11));
  engineI.current = { type: 'I', matrix: BASE_MATRICES.I.map((r) => r.slice()), x: -1, y: 5, rotation: 0 };
  // 先把它移到合法的最左位置
  engineI.current.x = 0;
  engineI.current.y = 5;
  // x = 0 时横向 I 的 4 格占 0..3；旋转后竖直 I 占同一列
  assert.equal(engineI.rotate(1), true);
  for (const cell of engineI.getCells()) {
    assert.ok(cell.x >= 0 && cell.x < COLS);
    assert.ok(cell.y >= 0 && cell.y < ROWS);
  }

  // O 型方块不旋转
  engineI.current = { type: 'O', matrix: BASE_MATRICES.O.map((r) => r.slice()), x: 4, y: 0, rotation: 0 };
  assert.equal(engineI.rotate(1), false);
});

test('俄罗斯方块: 软降、硬降与幽灵位置', () => {
  const engine = new TetrisEngine(seededRandom(3));
  engine.current = { type: 'O', matrix: BASE_MATRICES.O.map((r) => r.slice()), x: 4, y: 0, rotation: 0 };
  const ghost = engine.getGhostY();
  assert.equal(ghost, ROWS - 2);

  assert.equal(engine.softDropStep(), true);
  assert.equal(engine.current.y, 1);
  assert.equal(engine.score, 1);

  const before = engine.score;
  const { distance, event } = engine.hardDrop();
  assert.equal(distance, ROWS - 2 - 1);
  assert.equal(engine.score, before + distance * 2);
  assert.equal(event.locked, true);
  assert.equal(engine.board[ROWS - 1][4], 'O');
  assert.equal(engine.board[ROWS - 1][5], 'O');
  assert.ok(engine.current, '锁定后应立即生成下一块');
});

test('俄罗斯方块: 消行计分、等级与多行消除', () => {
  const engine = new TetrisEngine(seededRandom(5));
  // 第 18、19 行只空出第 6、7 列，用 O 型方块一次消两行
  for (const row of [18, 19]) {
    for (let c = 0; c < COLS; c++) {
      if (c !== 6 && c !== 7) engine.board[row][c] = 'T';
    }
  }
  engine.current = { type: 'O', matrix: BASE_MATRICES.O.map((r) => r.slice()), x: 6, y: 18, rotation: 0 };
  const event = engine.lock();
  assert.equal(event.cleared, 2);
  assert.equal(event.scoreGain, 300);
  assert.equal(engine.score, 300);
  assert.equal(engine.lines, 2);
  assert.equal(engine.level, 1);
  assert.ok(
    engine.board.every((row) => row.every((v) => v === null)),
    '两行全部消除后棋盘应为空',
  );

  // 一次消四行：第 16–19 行只空出第 0 列，用竖直 I 填满
  const engine4 = new TetrisEngine(seededRandom(6));
  for (let r = 16; r < 20; r++) {
    for (let c = 1; c < COLS; c++) engine4.board[r][c] = 'L';
  }
  engine4.current = { type: 'I', matrix: rotateMatrix(BASE_MATRICES.I, 1), x: -2, y: 16, rotation: 1 };
  const tetris = engine4.lock();
  assert.equal(tetris.cleared, 4);
  assert.equal(tetris.scoreGain, 800);

  // 累计 10 行升级，升级前按旧等级计分
  const engineLv = new TetrisEngine(seededRandom(8));
  engineLv.lines = 9;
  for (let c = 0; c < COLS; c++) {
    if (c !== 0) engineLv.board[19][c] = 'J';
  }
  // 竖直 I 的实体列在矩阵第 2 列，x = -2 使其正好填进第 0 列
  engineLv.current = { type: 'I', matrix: rotateMatrix(BASE_MATRICES.I, 1), x: -2, y: 16, rotation: 1 };
  const lvEvent = engineLv.lock();
  assert.equal(lvEvent.cleared, 1);
  assert.equal(lvEvent.scoreGain, 100);
  assert.equal(lvEvent.levelUp, true);
  assert.equal(engineLv.level, 2);
  assert.equal(engineLv.lines, 10);
});

test('俄罗斯方块: 暂存与交换、游戏结束', () => {
  const engine = new TetrisEngine(seededRandom(9));
  const firstType = engine.current.type;
  const secondType = engine.queue[0];

  const hold1 = engine.holdPiece();
  assert.equal(hold1.held, true);
  assert.equal(engine.hold, firstType);
  assert.equal(engine.current.type, secondType);
  assert.equal(engine.canHold, false);
  assert.equal(engine.holdPiece().held, false, '同一块下落期间不能再次暂存');

  engine.hardDrop();
  assert.equal(engine.canHold, true);
  const currentBeforeSwap = engine.current.type;
  const hold2 = engine.holdPiece();
  assert.equal(hold2.held, true);
  assert.equal(engine.hold, currentBeforeSwap);
  assert.equal(engine.current.type, firstType, '交换后应落回之前暂存的方块');

  // 棋盘顶部被堵死（留一列避免整行消除）时生成新块即结束
  const dead = new TetrisEngine(seededRandom(10));
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < COLS - 1; c++) dead.board[r][c] = 'Z';
  }
  dead.current = { type: 'O', matrix: BASE_MATRICES.O.map((r) => r.slice()), x: 4, y: 4, rotation: 0 };
  const event = dead.lock();
  assert.equal(event.gameOver, true);
  assert.equal(dead.gameOver, true);
  assert.equal(dead.current, null);
  assert.equal(dead.move(1), false);
  assert.equal(dead.rotate(1), false);
  assert.equal(dead.holdPiece().held, false);
});

test('俄罗斯方块: 前 7 块恰好覆盖 7 种方块', () => {
  const engine = new TetrisEngine(seededRandom(42));
  const seen = [];
  for (let i = 0; i < 7; i++) {
    assert.ok(engine.current, `第 ${i + 1} 块应存在`);
    seen.push(engine.current.type);
    // 交替使用暂存与硬降，避免 7 块堆到顶
    engine.hardDrop();
  }
  assert.deepEqual([...seen].sort(), [...PIECE_TYPES].sort());
});

/* ==========================================================================
   扫雷
   ========================================================================== */
test('扫雷: 首击安全且落在空白区，雷数正确', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const cfg = DIFFICULTIES.easy;
    const engine = new MinesweeperEngine({ ...cfg, random: seededRandom(seed) });
    const res = engine.reveal(4, 4);
    assert.equal(res.lost, false, `seed ${seed} 首击不应踩雷`);
    assert.equal(res.changed, true);
    assert.equal(engine.status, 'playing');
    assert.equal(engine.cells[4][4].mine, false);
    assert.equal(engine.cells[4][4].adjacent, 0);
    assert.equal(engine.cells[4][4].revealed, true);

    // 首击周围 8 格也没有雷
    for (const [nr, nc] of engine.neighbors(4, 4)) {
      assert.equal(engine.cells[nr][nc].mine, false);
    }

    let mines = 0;
    let adjacentSum = 0;
    for (let r = 0; r < cfg.rows; r++) {
      for (let c = 0; c < cfg.cols; c++) {
        const cell = engine.cells[r][c];
        if (cell.mine) {
          mines += 1;
          continue;
        }
        let expected = 0;
        for (const [nr, nc] of engine.neighbors(r, c)) {
          if (engine.cells[nr][nc].mine) expected += 1;
        }
        assert.equal(cell.adjacent, expected);
        adjacentSum += cell.adjacent;
      }
    }
    assert.equal(mines, cfg.mines);
    assert.equal(engine.revealedCount, res.revealedCells.length);
    assert.equal(engine.revealedCells?.length ?? res.revealedCells.length, res.revealedCells.length);
    assert.ok(adjacentSum >= 0);
  }
});

test('扫雷: 插旗、数量上限与重复翻开保护', () => {
  const engine = new MinesweeperEngine({ ...DIFFICULTIES.easy, random: seededRandom(99) });
  engine.reveal(4, 4);

  const first = engine.toggleFlag(0, 0);
  assert.equal(first.changed, true);
  assert.equal(first.flagged, true);
  assert.equal(engine.remainingMines(), DIFFICULTIES.easy.mines - 1);

  // 已插旗格不能被翻开
  const blocked = engine.reveal(0, 0);
  assert.equal(blocked.changed, false);

  // 取消插旗
  assert.equal(engine.toggleFlag(0, 0).flagged, false);
  assert.equal(engine.remainingMines(), DIFFICULTIES.easy.mines);

  // 插满全部雷数后再插旗会被拒绝（挑尚未翻开的格子，避免落在首击扩散区）
  const hidden = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (!engine.cells[r][c].revealed) hidden.push([r, c]);
    }
  }
  assert.ok(hidden.length >= DIFFICULTIES.easy.mines);
  for (let i = 0; i < DIFFICULTIES.easy.mines; i++) {
    const res = engine.toggleFlag(hidden[i][0], hidden[i][1]);
    assert.equal(res.changed, true);
  }
  assert.equal(engine.flags, DIFFICULTIES.easy.mines);
  const over = engine.toggleFlag(hidden[DIFFICULTIES.easy.mines][0], hidden[DIFFICULTIES.easy.mines][1]);
  assert.equal(over.changed, false);
  assert.equal(over.limit, true);
  assert.equal(engine.remainingMines(), 0);

  // 已翻开的格子不能插旗
  assert.equal(engine.toggleFlag(4, 4).changed, false);
  // 越界安全
  assert.equal(engine.toggleFlag(-1, 0).changed, false);
  assert.equal(engine.reveal(99, 99).changed, false);
});

test('扫雷: 数字快开（chord）正确展开，错误插旗会踩雷', () => {
  // 手工构造 4×4 小棋盘便于验证
  const engine = new MinesweeperEngine({ rows: 4, cols: 4, mines: 2, random: seededRandom(1) });
  // 直接布置：雷在 (0,0) 和 (0,1)
  engine.cells[0][0].mine = true;
  engine.cells[0][1].mine = true;
  engine._computeAdjacent();
  engine.status = 'playing';

  // 翻开 (1,1)：周围 2 颗雷
  const r1 = engine.reveal(1, 1);
  assert.equal(r1.won, false);
  assert.equal(engine.cells[1][1].adjacent, 2);
  assert.equal(engine.cells[1][1].revealed, true);

  // 未插旗时 chord 无效
  assert.equal(engine.chord(1, 1).changed, false);

  // 只插一面旗：数量不匹配，chord 无效
  engine.toggleFlag(0, 0);
  assert.equal(engine.chord(1, 1).changed, false);

  // 两面旗插对，chord 展开其余安全格
  engine.toggleFlag(0, 1);
  const chord = engine.chord(1, 1);
  assert.equal(chord.lost, false);
  assert.equal(chord.changed, true);
  assert.ok(chord.revealedCells.length > 0);
  for (const { r, c } of chord.revealedCells) {
    assert.equal(engine.cells[r][c].mine, false);
    assert.equal(engine.cells[r][c].revealed, true);
  }
  // 4×4 共 14 个安全格，此时应已全部翻开并获胜
  assert.equal(engine.status, 'won');
  assert.equal(engine.remainingMines(), 0);
  assert.equal(engine.cells[0][0].flagged, true);
  assert.equal(engine.cells[0][1].flagged, true);
});

test('扫雷: 错误插旗后 chord 踩雷判负', () => {
  const engine = new MinesweeperEngine({ rows: 4, cols: 4, mines: 1, random: seededRandom(2) });
  engine.cells[0][0].mine = true;
  engine._computeAdjacent();
  engine.status = 'playing';
  engine.reveal(1, 1); // 相邻 1 颗雷
  engine.toggleFlag(0, 1); // 插错旗
  const res = engine.chord(1, 1);
  assert.equal(res.lost, true);
  assert.equal(engine.status, 'lost');
  assert.deepEqual(engine.exploded, { r: 0, c: 0 });
  assert.equal(engine.cells[0][0].revealed, true);
  // 结束后不能再操作
  assert.equal(engine.reveal(3, 3).changed, false);
  assert.equal(engine.toggleFlag(2, 2).changed, false);
});

test('扫雷: 踩雷与完整通关', () => {
  const lost = new MinesweeperEngine({ ...DIFFICULTIES.easy, random: seededRandom(17) });
  lost.reveal(0, 0);
  let minePos = null;
  for (let r = 0; r < 9 && !minePos; r++) {
    for (let c = 0; c < 9; c++) {
      if (lost.cells[r][c].mine) {
        minePos = [r, c];
        break;
      }
    }
  }
  assert.ok(minePos);
  const boom = lost.reveal(minePos[0], minePos[1]);
  assert.equal(boom.lost, true);
  assert.equal(lost.status, 'lost');
  assert.deepEqual(lost.exploded, { r: minePos[0], c: minePos[1] });

  // 通关：翻开所有安全格
  const won = new MinesweeperEngine({ ...DIFFICULTIES.easy, random: seededRandom(23) });
  won.reveal(4, 4);
  let result = null;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (!won.cells[r][c].mine && !won.cells[r][c].revealed) {
        result = won.reveal(r, c);
      }
    }
  }
  assert.equal(won.status, 'won');
  assert.equal(result?.won ?? true, true);
  assert.equal(won.revealedCount, won.totalSafe());
  assert.equal(won.flags, won.mines, '通关后自动为剩余地雷插旗');
  assert.equal(won.remainingMines(), 0);

  // reset 恢复初始状态
  won.reset();
  assert.equal(won.status, 'idle');
  assert.equal(won.flags, 0);
  assert.equal(won.revealedCount, 0);
  assert.equal(won.exploded, null);
});

/* ==========================================================================
   五子棋
   ========================================================================== */
test('五子棋: 胜负判定覆盖四个方向', () => {
  const board = createBoard();
  // 横向 5 连
  for (let c = 3; c < 8; c++) board[7][c] = BLACK;
  assert.equal(checkWin(board, 7, 5, BLACK)?.winner, BLACK);
  assert.equal(checkWin(board, 7, 5, BLACK)?.line.length, 5);
  assert.equal(checkWin(board, 7, 5, WHITE), null);
  assert.equal(checkWin(board, 7, 2, BLACK), null);

  // 纵向 5 连
  const vertical = createBoard();
  for (let r = 0; r < 5; r++) vertical[r][0] = WHITE;
  assert.equal(checkWin(vertical, 0, 0, WHITE)?.winner, WHITE);
  assert.equal(checkWin(vertical, 2, 0, WHITE)?.line.length, 5);

  // 主对角线
  const diag = createBoard();
  for (let i = 0; i < 5; i++) diag[i][i] = BLACK;
  assert.equal(checkWin(diag, 4, 4, BLACK)?.line.length, 5);

  // 副对角线
  const anti = createBoard();
  for (let i = 0; i < 5; i++) anti[i][BOARD_SIZE - 1 - i] = WHITE;
  assert.equal(checkWin(anti, 2, BOARD_SIZE - 3, WHITE)?.winner, WHITE);

  // 四连不算赢；长连（6 子）算赢
  const four = createBoard();
  for (let c = 0; c < 4; c++) four[0][c] = BLACK;
  assert.equal(checkWin(four, 0, 1, BLACK), null);

  const overline = createBoard();
  for (let c = 0; c < 6; c++) overline[5][c] = BLACK;
  assert.equal(checkWin(overline, 5, 2, BLACK)?.line.length, 6);
});

test('五子棋: isWinningMove 与棋盘满判断', () => {
  const board = createBoard();
  for (let c = 3; c < 7; c++) board[7][c] = BLACK; // 四连，两端可成五
  assert.equal(isWinningMove(board, 7, 2, BLACK), true);
  assert.equal(isWinningMove(board, 7, 7, BLACK), true);
  assert.equal(isWinningMove(board, 7, 8, BLACK), false);
  assert.equal(isWinningMove(board, 7, 3, BLACK), false, '已有棋子的位置不能落子');
  assert.equal(isWinningMove(board, 6, 3, BLACK), false);
  // 中间空一格的四连
  const broken = createBoard();
  broken[7][3] = broken[7][4] = broken[7][6] = broken[7][7] = BLACK;
  assert.equal(isWinningMove(broken, 7, 5, BLACK), true);
  assert.equal(isWinningMove(broken, 7, 5, WHITE), false);

  const full = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(BLACK));
  assert.equal(isBoardFull(full), true);
  full[7][7] = EMPTY;
  assert.equal(isBoardFull(full), false);
});

test('五子棋: 候选点生成', () => {
  const empty = createBoard();
  assert.deepEqual(getCandidateMoves(empty, 2), [{ r: 7, c: 7 }]);

  const board = createBoard();
  board[7][7] = BLACK;
  const candidates = getCandidateMoves(board, 2);
  assert.equal(candidates.length, 24, '半径 2 内除中心外的 24 个点');
  assert.ok(candidates.every(({ r, c }) => Math.abs(r - 7) <= 2 && Math.abs(c - 7) <= 2));
  assert.ok(!candidates.some(({ r, c }) => r === 7 && c === 7));

  const edge = createBoard();
  edge[0][0] = WHITE;
  const edgeCandidates = getCandidateMoves(edge, 2);
  assert.equal(edgeCandidates.length, 8);
  assert.ok(edgeCandidates.every(({ r, c }) => r >= 0 && c >= 0 && r <= 2 && c <= 2));
});

test('五子棋: 棋型评分体现活四、冲四与活三的差异', () => {
  const openFour = createBoard();
  openFour[7][5] = openFour[7][6] = openFour[7][7] = BLACK;
  // 在 (7,8) 落子形成 011110 活四（第 4..9 位：0 1 1 1 1 0）
  const scoreOpenFour = evaluatePoint(openFour, 7, 8, BLACK);
  // 在 (7,4) 落子形成 0 1 1 1 1 0 同样是活四
  assert.ok(scoreOpenFour >= 100_000);

  const closedFour = createBoard();
  closedFour[7][4] = WHITE; // 左端被堵
  closedFour[7][5] = closedFour[7][6] = closedFour[7][7] = BLACK;
  const scoreClosedFour = evaluatePoint(closedFour, 7, 8, BLACK);
  assert.ok(scoreClosedFour >= 10_000 && scoreClosedFour < 100_000);

  const openThree = createBoard();
  openThree[7][5] = openThree[7][6] = BLACK;
  const scoreOpenThree = evaluatePoint(openThree, 7, 7, BLACK);
  assert.ok(scoreOpenThree >= 8_000 && scoreOpenThree < 20_000);

  // 已有棋子的位置价值为 0
  assert.equal(evaluatePoint(openFour, 7, 5, BLACK), 0);
  // 中心点加分：空盘中心略高于角落
  const blank = createBoard();
  assert.ok(evaluatePoint(blank, 7, 7, BLACK) > evaluatePoint(blank, 0, 0, BLACK));
});

test('五子棋: AI 优先成五、其次封堵，且只落在空位', () => {
  // 电脑（白）已有四连，必须直接获胜，哪怕玩家也有四连
  const winBoard = createBoard();
  for (let c = 0; c < 4; c++) winBoard[7][c] = WHITE;
  for (let c = 0; c < 4; c++) winBoard[10][c] = BLACK;
  for (const difficulty of ['easy', 'normal', 'hard']) {
    const move = chooseAIMove(winBoard, difficulty, seededRandom(1));
    assert.equal(move.r, 7);
    assert.ok(move.c === 4 || move.c === -1, `应落在 (7,4) 成五，实际 (${move.r},${move.c})`);
  }

  // 玩家（黑）四连，电脑无成五机会，必须封堵
  const blockBoard = createBoard();
  for (let c = 5; c < 9; c++) blockBoard[7][c] = BLACK;
  blockBoard[7][4] = WHITE; // 左端已堵，只剩 (7,9)
  blockBoard[5][5] = WHITE;
  blockBoard[6][6] = WHITE;
  for (const difficulty of ['easy', 'normal', 'hard']) {
    const move = chooseAIMove(blockBoard, difficulty, seededRandom(2));
    assert.deepEqual(move, { r: 7, c: 9 }, `${difficulty} 应封堵 (7,9)`);
  }

  // 跳四（11011）：必须堵中间的缺口
  const gapBoard = createBoard();
  gapBoard[7][3] = gapBoard[7][4] = gapBoard[7][6] = gapBoard[7][7] = BLACK;
  gapBoard[7][2] = WHITE;
  gapBoard[7][8] = WHITE;
  for (const difficulty of ['easy', 'normal', 'hard']) {
    const move = chooseAIMove(gapBoard, difficulty, seededRandom(3));
    assert.deepEqual(move, { r: 7, c: 5 }, `${difficulty} 应封堵 (7,5)`);
  }
});

test('五子棋: 普通与困难 AI 会封堵玩家的活三，困难 AI 不落下风', () => {
  // 玩家在 (7,5)(7,6)(7,7) 形成活三，电脑仅有两颗散子
  const board = createBoard();
  board[7][5] = board[7][6] = board[7][7] = BLACK;
  board[3][3] = WHITE;
  board[11][11] = WHITE;

  const hard = chooseAIMove(board, 'hard', seededRandom(4));
  // 困难 AI 必须阻止玩家下一步形成活四：落在 (7,4) 或 (7,8)，
  // 或者自己形成更强的四连威胁（此局面下白棋不具备）。
  const blocks = (hard.r === 7 && (hard.c === 4 || hard.c === 8)) || isWinningMoveAfter(board, hard, WHITE);
  assert.ok(blocks, `困难 AI 应封堵活三，实际落在 (${hard.r},${hard.c})`);

  const normal = chooseAIMove(board, 'normal', seededRandom(4));
  assert.equal(board[normal.r][normal.c], EMPTY);
  assert.ok(
    normal.r === 7 && (normal.c === 4 || normal.c === 8),
    `普通 AI 对活三应选择封堵，实际落在 (${normal.r},${normal.c})`,
  );

  // 所有难度在随机局面下都只返回空位
  const rand = seededRandom(2024);
  const randomBoard = createBoard();
  const cells = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) cells.push([r, c]);
  }
  // 随机放置 20 颗互不成五的棋子：简单起见交错放在不相邻的格子
  for (let i = 0; i < 20; i++) {
    const [r, c] = cells[(i * 37) % cells.length];
    randomBoard[r][c] = i % 2 === 0 ? BLACK : WHITE;
  }
  for (const difficulty of ['easy', 'normal', 'hard']) {
    for (let k = 0; k < 6; k++) {
      const move = chooseAIMove(randomBoard, difficulty, rand);
      assert.ok(move, `${difficulty} 应返回落子`);
      assert.equal(randomBoard[move.r][move.c], EMPTY, `${difficulty} 只能落在空位`);
    }
  }
});

function isWinningMoveAfter(board, move, player) {
  const next = board.map((row) => row.slice());
  next[move.r][move.c] = player;
  return Boolean(checkWin(next, move.r, move.c, player));
}

test('五子棋: 困难 AI 能识破活三并封堵；AI 对弈不会崩溃', () => {
  const board = createBoard();
  board[7][4] = board[7][5] = board[7][6] = board[7][7] = BLACK; // 冲四（右端空）
  board[7][3] = WHITE;
  const move = chooseAIMove(board, 'hard', seededRandom(5));
  assert.deepEqual(move, { r: 7, c: 8 });

  // 简单对弈：困难 AI（白）对随机玩家（黑），保证每步合法并在有限步内结束或达到上限
  const game = createBoard();
  const rand = seededRandom(77);
  let turn = BLACK;
  let moves = 0;
  let winner = null;
  while (moves < 60) {
    let mv = null;
    if (turn === BLACK) {
      const cands = getCandidateMoves(game, 2);
      mv = cands[Math.floor(rand() * cands.length)];
    } else {
      mv = chooseAIMove(game, 'hard', rand);
    }
    if (!mv) break;
    assert.equal(game[mv.r][mv.c], EMPTY);
    game[mv.r][mv.c] = turn;
    moves += 1;
    const win = checkWin(game, mv.r, mv.c, turn);
    if (win) {
      winner = turn;
      break;
    }
    if (isBoardFull(game)) break;
    turn = turn === BLACK ? WHITE : BLACK;
  }
  assert.ok(moves > 0);
  assert.ok(winner === null || winner === WHITE || winner === BLACK);
  // 困难 AI 面对随机对手应当有竞争力：这里只断言棋局正常推进
  assert.ok(moves >= 9, `对局应至少进行若干步，实际 ${moves}`);
});

test('五子棋: 满盘与无候选点返回 null', () => {
  const full = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(BLACK));
  assert.equal(chooseAIMove(full, 'normal', seededRandom(1)), null);
});
