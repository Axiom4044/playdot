/**
 * 站点内容与游戏元数据。
 * 所有游戏共享同一套字段，首页卡片、游戏外壳与侧栏说明都由这里驱动。
 */
export const CATEGORIES = [
  { id: 'all', label: '全部' },
  { id: 'puzzle', label: '益智' },
  { id: 'arcade', label: '街机' },
  { id: 'board', label: '棋牌' },
  { id: 'reflex', label: '反应' },
];

export const CATEGORY_LABELS = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]));

export const GAMES = [
  {
    id: '2048',
    order: 1,
    name: '2048',
    mark: '2',
    category: 'puzzle',
    accent: '#FFD84D',
    coverBg: '#FFD84D',
    tagline: '滑一滑，把数字合成 2048',
    description:
      '经典数字合并游戏。每次滑动，相同数字会合成更大的方块。在棋盘被填满之前，试着合出 2048 吧。',
    keywords: ['2048', '数字', '合并', '益智', '经典', '解压'],
    tags: ['数字', '合并', '经典'],
    difficulty: 2,
    difficultyLabel: '适中',
    duration: '随玩随停',
    featured: true,
    startTip: '滑动方块，让相同数字相遇并合并。',
    howTo: [
      '用方向键、WASD 或滑动棋盘，让所有方块朝同一方向移动。',
      '两个相同数字相撞会合并成它们的和，并计入得分。',
      '每次有效移动后，棋盘会随机出现一个新的 2 或 4。',
      '合成 2048 即可达成目标，也可以继续挑战更大的数字。',
    ],
    scoring: '合并出的数字就是得分。例如 4 + 4 合成 8，得 8 分。最高分自动保存在本机。',
    controls: [
      { action: '移动方块', keys: ['↑', '↓', '←', '→'], touch: '在棋盘上滑动或点方向键' },
      { action: '暂停 / 继续', keys: ['P', 'Esc'], touch: '点下方按钮' },
      { action: '重新开始', keys: ['R'], touch: '点下方按钮' },
    ],
    stats: [{ label: '步数', value: '0' }],
  },
  {
    id: 'snake',
    order: 2,
    name: '贪吃蛇',
    mark: '蛇',
    category: 'arcade',
    accent: '#2ED3A3',
    coverBg: '#2ED3A3',
    tagline: '吃掉苹果，别撞墙也别咬到自己',
    description:
      '街机厅的常驻嘉宾。带着小蛇吃掉苹果、慢慢变长，速度会越来越快——别撞墙，也别咬到自己。',
    keywords: ['贪吃蛇', 'snake', '街机', '苹果', '经典', '反应'],
    tags: ['街机', '经典', '反应'],
    difficulty: 1,
    difficultyLabel: '轻松',
    duration: '约 3 分钟',
    featured: true,
    startTip: '控制小蛇吃掉苹果，身体会越来越长。',
    howTo: [
      '用方向键、WASD、滑动屏幕或屏幕方向键控制小蛇转向。',
      '每吃到一个苹果 +10 分，身体加长一节。',
      '每吃 3 个苹果速度升一级，最高 5 倍速。',
      '撞到墙壁或自己的身体，本局结束。',
    ],
    scoring: '每个苹果 +10 分。吃得越多，速度越快，挑战也越大。',
    controls: [
      { action: '转向', keys: ['↑', '↓', '←', '→'], touch: '滑动屏幕或点方向键' },
      { action: '暂停 / 继续', keys: ['P', 'Esc'], touch: '点下方按钮' },
      { action: '重新开始', keys: ['R'], touch: '点下方按钮' },
    ],
    stats: [
      { label: '长度', value: '3' },
      { label: '速度', value: '1×' },
    ],
  },
  {
    id: 'tetris',
    order: 3,
    name: '俄罗斯方块',
    mark: '块',
    category: 'arcade',
    accent: '#5B7CFF',
    coverBg: '#2848FF',
    tagline: '旋转、落下，把每一行填得严丝合缝',
    description:
      '七种方块从顶端落下，旋转、移动、落下，把每一行填满就能消除。随着等级提升，方块会越落越快。',
    keywords: ['俄罗斯方块', 'tetris', '街机', '方块', '消除', '经典', '烧脑'],
    tags: ['街机', '消除', '经典'],
    difficulty: 3,
    difficultyLabel: '烧脑',
    duration: '随玩随停',
    featured: true,
    startTip: '把方块摆进空位，填满一整行就能消除。',
    howTo: [
      '左右移动并旋转方块，让它严丝合缝地落下。',
      '填满一整行即可消除；一次消 4 行得分最高。',
      '每消除 10 行升一级，下落速度随之加快。',
      '方块堆到顶端时游戏结束，记得用「暂存」救急。',
    ],
    scoring: '消除 1 / 2 / 3 / 4 行分别得 100 / 300 / 500 / 800 × 当前等级；软降每格 +1，硬降每格 +2。',
    controls: [
      { action: '左右移动', keys: ['←', '→'], touch: '底部方向键' },
      { action: '旋转方块', keys: ['↑', 'X', 'Z'], touch: '旋转键' },
      { action: '软降 / 硬降', keys: ['↓', '空格'], touch: '按住 ↓ / 速降键' },
      { action: '暂存方块', keys: ['C'], touch: '暂存键' },
      { action: '暂停 / 继续', keys: ['P', 'Esc'], touch: '点下方按钮' },
      { action: '重新开始', keys: ['R'], touch: '点下方按钮' },
    ],
    stats: [
      { label: '等级', value: '1' },
      { label: '消行', value: '0' },
    ],
  },
  {
    id: 'minesweeper',
    order: 4,
    name: '扫雷',
    mark: '雷',
    category: 'puzzle',
    accent: '#B9AAFF',
    coverBg: '#B9AAFF',
    tagline: '翻开安全格，把地雷一颗颗标出来',
    description:
      '翻开所有安全格，别踩到地雷。数字代表周围八格的地雷数量，善用插旗标记，再靠推理清空棋盘。',
    keywords: ['扫雷', 'minesweeper', '益智', '推理', '地雷', '经典', '烧脑'],
    tags: ['益智', '推理', '经典'],
    difficulty: 3,
    difficultyLabel: '烧脑',
    duration: '约 5 分钟',
    featured: false,
    startTip: '第一下永远安全。翻开所有安全格就算赢。',
    howTo: [
      '左键或轻点翻开格子；第一下永远安全。',
      '数字表示周围 8 格中地雷的数量。',
      '右键、长按或按 F 插旗；点击已翻开的数字可快速展开周围。',
      '翻开所有安全格即获胜；踩中地雷则失败。',
    ],
    scoring: '每翻开一个安全格 +10 分；通关后再按难度与用时获得奖励。',
    controls: [
      { action: '选择格子', keys: ['↑', '↓', '←', '→'], touch: '轻点格子' },
      { action: '翻开', keys: ['Enter'], touch: '轻点格子' },
      { action: '插旗', keys: ['F'], touch: '长按格子 / 标记模式' },
      { action: '暂停 / 继续', keys: ['P', 'Esc'], touch: '点下方按钮' },
      { action: '重新开始', keys: ['R'], touch: '点下方按钮' },
    ],
    stats: [
      { label: '用时', value: '00:00' },
      { label: '剩余雷数', value: '10' },
    ],
  },
  {
    id: 'memory',
    order: 5,
    name: '记忆翻牌',
    mark: '牌',
    category: 'puzzle',
    accent: '#FF93A8',
    coverBg: '#FF93A8',
    tagline: '记住图案位置，把每一对都找出来',
    description:
      '翻开两张牌，图案相同就能配对。记住每一张牌的位置，用更少的步数清空牌桌。',
    keywords: ['记忆翻牌', 'memory', '益智', '记忆', '配对', '翻牌', '休闲'],
    tags: ['益智', '记忆', '配对'],
    difficulty: 1,
    difficultyLabel: '轻松',
    duration: '约 3 分钟',
    featured: false,
    startTip: '翻开两张牌，图案相同就能配成一对。',
    howTo: [
      '每次翻开两张牌，图案相同即配对成功并保持翻开。',
      '图案不同会自动盖回，记住它们的位置。',
      '连续配对成功会获得额外加分。',
      '把所有牌配对完成即获胜。',
    ],
    scoring: '每次配对 +100 分，连续配对额外 +20 起（最高 +80）；通关后按用时与步数再给奖励。',
    controls: [
      { action: '选择卡牌', keys: ['↑', '↓', '←', '→'], touch: '直接点击卡牌' },
      { action: '翻牌', keys: ['Enter'], touch: '直接点击卡牌' },
      { action: '暂停 / 继续', keys: ['P', 'Esc'], touch: '点下方按钮' },
      { action: '重新开始', keys: ['R'], touch: '点下方按钮' },
    ],
    stats: [
      { label: '用时', value: '00:00' },
      { label: '步数', value: '0' },
    ],
  },
  {
    id: 'breakout',
    order: 6,
    name: '打砖块',
    mark: '砖',
    category: 'arcade',
    accent: '#7CD4FF',
    coverBg: '#7CD4FF',
    tagline: '移动球拍，把整面砖墙敲个干净',
    description:
      '经典打砖块。移动球拍接住小球，把它弹向砖墙。四关不同阵型，砖块会越来越难缠。',
    keywords: ['打砖块', 'breakout', '街机', '弹球', '砖块', '经典', '解压'],
    tags: ['街机', '弹球', '经典'],
    difficulty: 2,
    difficultyLabel: '适中',
    duration: '约 5 分钟',
    featured: false,
    startTip: '移动球拍接住小球，点击或按空格发球。',
    howTo: [
      '移动球拍接住小球，别让它掉出底部。',
      '点击画面或按空格发球；球落在球拍不同位置会改变反弹角度。',
      '击碎全部砖块进入下一关，共 4 关。',
      '共有 3 条命，全部用完则游戏结束。',
    ],
    scoring: '砖块按行计分：50 / 40 / 30 / 20 / 10 分；每过一关额外奖励 200 + 剩余生命 × 50。',
    controls: [
      { action: '移动球拍', keys: ['←', '→', 'A', 'D'], touch: '在画面上拖动或点方向键' },
      { action: '发球', keys: ['空格'], touch: '点击画面或「发球」' },
      { action: '暂停 / 继续', keys: ['P', 'Esc'], touch: '点下方按钮' },
      { action: '重新开始', keys: ['R'], touch: '点下方按钮' },
    ],
    stats: [
      { label: '关卡', value: '1 / 4' },
      { label: '生命', value: '3' },
    ],
  },
  {
    id: 'gomoku',
    order: 7,
    name: '五子棋',
    mark: '棋',
    category: 'board',
    accent: '#FFC078',
    coverBg: '#FFC078',
    tagline: '你执黑先行，和电脑来一场五子连珠',
    description:
      '和电脑来一局五子棋。你执黑先行，横、竖、斜任意方向先连成五子就获胜。三档难度，随时来挑战。',
    keywords: ['五子棋', 'gomoku', '棋牌', '人机对战', '五子连珠', '策略', '烧脑'],
    tags: ['棋牌', '人机', '策略'],
    difficulty: 3,
    difficultyLabel: '烧脑',
    duration: '约 5 分钟',
    featured: false,
    startTip: '你执黑棋先行，先连成五子就赢了。',
    howTo: [
      '你执黑棋先行，点击棋盘交叉点落子。',
      '横、竖或斜线方向先连成五子的一方获胜。',
      '电脑落子前会思考片刻，耐心等它一下。',
      '可以选择简单、标准或困难三档电脑水平。',
    ],
    scoring: '每落一子 +10 分；获胜额外 +300，落子越少奖励越高。',
    controls: [
      { action: '移动光标', keys: ['↑', '↓', '←', '→'], touch: '直接点击棋盘' },
      { action: '落子', keys: ['Enter'], touch: '直接点击棋盘' },
      { action: '暂停 / 继续', keys: ['P', 'Esc'], touch: '点下方按钮' },
      { action: '重新开始', keys: ['R'], touch: '点下方按钮' },
    ],
    stats: [
      { label: '手数', value: '0' },
      { label: '连胜', value: '0' },
    ],
  },
  {
    id: 'whack',
    order: 8,
    name: '打地鼠',
    mark: '锤',
    category: 'reflex',
    accent: '#A6E36B',
    coverBg: '#A6E36B',
    tagline: '45 秒限时，看准了再敲下去',
    description:
      '45 秒限时打地鼠！地鼠、金色地鼠和炸弹随机冒出，眼疾手快才能拿高分，手滑敲到炸弹可是要扣分的。',
    keywords: ['打地鼠', 'whack', '反应', '休闲', '手速', '限时', '解压'],
    tags: ['反应', '手速', '休闲'],
    difficulty: 1,
    difficultyLabel: '轻松',
    duration: '45 秒一局',
    featured: false,
    startTip: '地鼠会从洞里冒出来，看准了再敲！',
    howTo: [
      '45 秒内敲击从洞里冒出来的地鼠。',
      '普通地鼠 +10，金色地鼠 +30，炸弹 −20。',
      '1.5 秒内连续命中会累积连击，每次最多额外 +8。',
      '时间结束时结算得分。',
    ],
    scoring: '普通地鼠 +10，金色地鼠 +30，炸弹 −20（最低扣到 0 分）；连击奖励每次最高 +8。',
    controls: [
      { action: '敲击地鼠', keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9'], touch: '直接点击地鼠' },
      { action: '暂停 / 继续', keys: ['P', 'Esc'], touch: '点下方按钮' },
      { action: '重新开始', keys: ['R'], touch: '点下方按钮' },
    ],
    stats: [
      { label: '剩余时间', value: '45s' },
      { label: '命中', value: '0' },
    ],
  },
];

export const GAME_MAP = Object.fromEntries(GAMES.map((game) => [game.id, game]));

export const FEATURED_GAMES = GAMES.filter((game) => game.featured);

export function getGame(id) {
  return GAME_MAP[id] || null;
}

export function getCategoryLabel(id) {
  return CATEGORY_LABELS[id] || '全部';
}

export function getOtherGames(id, count = 3) {
  const featured = GAMES.filter((g) => g.id !== id && g.featured);
  const rest = GAMES.filter((g) => g.id !== id && !g.featured);
  return [...featured, ...rest].slice(0, count);
}
