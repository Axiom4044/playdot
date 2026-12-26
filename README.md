# 玩点 PLAYDOT · 打开就玩的迷你游戏合集

一个**纯前端、零依赖、零构建**的浏览器小游戏合集：8 款完整可玩的经典小游戏，统一的街机舞台外壳，桌面端与移动端都顺手，可直接免费部署到 **Cloudflare Pages**。

- 在线地址：<https://game.axiom.qzz.io/>（Cloudflare Pages 托管，push 到 `main` 自动部署）
- 设计方向：印刷海报 × 街机厅 —— 冷调纸底、墨线描边、硬投影、糖果撞色，8 张纯 CSS/SVG 手绘封面。
- 技术栈：原生 HTML + CSS + ES Modules，**没有框架、没有打包器、没有后端、没有任何第三方运行时请求**。
- 数据：最高分、最近游玩、音效偏好全部保存在浏览器 `localStorage`，不上传、不追踪。

---

## 一、功能亮点

**首页**

- 编辑推荐：3 款精选游戏轮播大卡，支持标签切换、键盘方向键切换。
- 最近玩过：自动记录最近玩过的游戏、上次得分与最高分，可一键继续；没有记录时显示引导空状态。
- 游戏库：8 款游戏卡片、分类筛选（全部 / 益智 / 街机 / 棋牌 / 反应）、实时搜索（匹配名称、简介、关键词与标签）、结果计数、空结果重置、卡片悬停预加载。
- 随机一局：顶栏、Hero 与页脚都可以一键随机进入一款游戏；音效开关全局生效并持久化。

**每款游戏统一具备**

- 准备 / 进行中 / 暂停 / 结算 完整状态流：开始、暂停（`P` / `Esc`）、继续、重新开始（`R`）、结算浮层、再来一局、更改设置。
- 实时计分 + 本机最高分 + 破纪录徽章；多数游戏实时保存最高分，打地鼠在回合结束时按最终得分结算。
- 游戏内选项：难度 / 规模 / 棋盘大小（扫雷、记忆翻牌、五子棋）。
- 合成音效：Web Audio API 实时合成，无音频文件；右上角一键开关。
- 键盘 + 触控双支持：方向键 / WASD、触屏方向键、滑动、拖动、长按插旗、数字键等。
- 切到后台自动暂停；支持 `prefers-reduced-motion` 减少动效。

**八款游戏**

| 游戏 | 分类 | 核心玩法 | 计分规则 | 键盘 | 触控 |
| --- | --- | --- | --- | --- | --- |
| 2048 | 益智 | 4×4 滑动合并，合成 2048 后可继续挑战 | 合并出的数字即得分 | 方向键 / WASD | 棋盘滑动 + 方向键 |
| 贪吃蛇 | 街机 | 吃苹果变长，每 3 个加速一档（最高 5×） | 每个苹果 +10 | 方向键 / WASD | 滑动 + 方向键 |
| 俄罗斯方块 | 街机 | 7-bag 随机、暂存、幽灵落点、踢墙旋转 | 消 1/2/3/4 行 = 100/300/500/800 × 等级；软降 +1/格、硬降 +2/格；每 10 行升级 | ←→ 移动、↑/X/Z 旋转、↓ 软降、空格 硬降、C 暂存 | 暂存 / 旋转 / 速降 + 方向键 |
| 扫雷 | 益智 | 首击安全、零区扩散、右键 / 长按 / F 插旗、数字快开、标记模式 | 每翻开安全格 +10；通关奖励 200 / 400 / 700 + 最高 300 的用时奖励 | 方向键 + Enter / F | 轻点翻开、长按插旗、标记模式 |
| 记忆翻牌 | 益智 | 6 / 8 / 12 对三档规模，3D 翻牌、连击加成 | 每次配对 +100，连续配对每次 +20 起（最高 +80）；通关按用时与步数奖励 | 方向键 + Enter | 直接点按卡牌 |
| 打砖块 | 街机 | 4 关阵型、3 条命、拖动球拍、反弹角度控制、粒子与拖尾 | 砖块按行 50 / 40 / 30 / 20 / 10；过一关 +200 + 剩余生命 × 50 | ←→ / AD 移动、空格发球 | 画面拖动 / 方向键 + 发球键 |
| 五子棋 | 棋牌 | 15×15 人机对战，简单 / 标准 / 困难三档 AI，胜线高亮、最近一步标记 | 每子 +10；获胜 +300 + 落子越少奖励越高（最高 +290）；同会话连胜累计 | 方向键移动 + Enter 落子 | 直接点按交叉点 |
| 打地鼠 | 反应 | 45 秒限时、3×3 洞、地鼠 / 金色地鼠 / 炸弹、1.5 秒连击窗口 | 普通 +10、金色 +30、炸弹 −20（最低扣到 0）；连击每次 +2（最高 +8） | 数字键 1–9 | 直接点按地鼠 |

> 所有游戏都支持：`P` / `Esc` 暂停与继续，`R` 立即重开；准备、暂停、结算浮层里按 `Enter` 触发主按钮。

---

## 二、本地运行

环境要求：**Node.js ≥ 18**（仅用于本地静态服务器与单元测试；运行网站本身不需要 Node）。

```bash
npm run dev
```

打开终端提示的地址即可：<http://localhost:4173>（无需 `npm install`，项目没有任何依赖）。

- 换端口：`PORT=8080 npm run dev`
- 用手机在同一局域网访问：`HOST=0.0.0.0 npm run dev`，然后访问 `http://<电脑局域网 IP>:4173`
- 不想用 Node 也可以：`python3 -m http.server 4173`，或 `npx serve . -l 4173`
- **不要直接双击 `index.html`**：站点使用 ES Modules 与 `@font-face`，`file://` 协议下浏览器会拦截模块加载，请通过任意 HTTP 静态服务器访问。

运行单元测试（Node 内置测试运行器，覆盖 4 个纯逻辑引擎，共 23 项）：

```bash
npm test
```

---

## 三、部署到 Cloudflare Pages（免费）

站点是纯静态文件，没有构建步骤，不需要 Functions、KV、数据库或环境变量。以下三种方式任选其一。

### 方式一：连接 Git 自动部署（推荐，后续 push 即更新）

1. 把本项目推送到 GitHub 或 GitLab 仓库。
2. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**，授权并选择仓库。
3. 填写项目名（例如 `wandian-arcade`，默认域名为 `https://wandian-arcade.pages.dev`），生产分支选 `main`。
4. 构建设置按下表填写：

   | 配置项 | 填写内容 |
   | --- | --- |
   | Framework preset | `None` |
   | Build command | 留空（无需构建） |
   | Build output directory | `/` |
   | Root directory | 留空（仓库根目录即站点根目录） |

5. 点击 **Save and Deploy**，约半分钟即可上线。之后每次向生产分支 push 都会自动重新部署，其他分支 / PR 会生成预览地址。

### 方式二：Wrangler 命令行直接上传（不经过 Git）

先安装并登录 Wrangler（也可以把下面命令里的 `wrangler` 换成 `npx wrangler`）：

```bash
npm install -g wrangler
```

```bash
wrangler login
```

在项目根目录执行（首次部署若项目不存在会提示创建，按提示确认即可）：

```bash
wrangler pages deploy . --project-name=wandian-arcade
```

终端会输出形如 `https://<hash>.wandian-arcade.pages.dev` 的部署地址，正式地址为 `https://wandian-arcade.pages.dev`。

### 方式三：控制台直接上传（Direct Upload）

1. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Upload assets**（Direct Upload）。
2. 输入项目名，把整个项目文件夹拖入上传区域后部署。
3. 上传整个文件夹即可（多出的 `README.md`、`tests/`、`scripts/` 不会影响运行）；若希望只上传站点文件，可新建一个目录，仅复制 `index.html`、`assets/`、`_headers`、`robots.txt`、`sitemap.xml`、`site.webmanifest` 后再上传。

### 站点域名（已配置）

站点当前使用自定义域名 `https://game.axiom.qzz.io/`，以下位置已经写好，无需再改：

1. **`sitemap.xml`**：`<loc>` 为 `https://game.axiom.qzz.io/`。
2. **`robots.txt`**：`Sitemap:` 指向 `https://game.axiom.qzz.io/sitemap.xml`。
3. **`index.html`**：`<link rel="canonical">`、`og:url` 与 `og:image`（绝对地址 `https://game.axiom.qzz.io/assets/og-cover.png`）。

以后如果更换域名，把这三处文件里的 `game.axiom.qzz.io` 全部替换成新域名即可（`grep -rl game.axiom.qzz.io index.html robots.txt sitemap.xml` 可一次找全）。

**自定义域名**：进入 Pages 项目 → **Custom domains** → **Set up a custom domain**。域名托管在 Cloudflare 时会自动添加 DNS 记录；否则按提示添加 CNAME 指向 `<项目名>.pages.dev`。HTTPS 证书自动签发。

**缓存与响应头**：根目录的 `_headers` 会被 Cloudflare Pages 自动识别——HTML / CSS / JS 每次协商缓存（更新后立即生效），字体与图片长期缓存，并附带 `X-Content-Type-Options`、`Referrer-Policy`、`X-Frame-Options`、`Permissions-Policy` 等安全响应头。

**免费额度**：Cloudflare Pages 免费计划对静态资源请求与带宽不设上限，每月 500 次 Git 构建，单次部署最多 20,000 个文件、单文件 25 MiB；本项目总计约 0.5 MB、50 个文件左右，完全在免费额度内。因为使用 hash 路由（`#/play/2048`），不需要 `_redirects` 重写规则，任何静态托管平台（Netlify、GitHub Pages、Vercel、对象存储）也都能直接运行。

---

## 四、项目结构

```text
wandian-arcade/
├── index.html                  # 唯一 HTML 外壳：顶栏、页脚、<main> 挂载点、SEO / OG 元信息
├── _headers                    # Cloudflare Pages 响应头（缓存策略与安全头）
├── robots.txt                  # 爬虫规则（Sitemap 指向 game.axiom.qzz.io）
├── sitemap.xml                 # 站点地图（game.axiom.qzz.io）
├── site.webmanifest            # PWA 清单：名称、主题色、图标
├── package.json                # 仅包含 dev / start / test 脚本，无任何依赖
├── .gitignore
├── assets/
│   ├── favicon.svg             # 品牌图标
│   ├── og-cover.png            # 1200×630 社交分享封面
│   ├── css/
│   │   ├── base.css            # 设计令牌、重置、排版、按钮、顶栏、页脚、动效降级
│   │   ├── home.css            # 首页：Hero、推荐卡、跑马灯、最近游玩、游戏库、8 套封面插画
│   │   ├── game.css            # 游戏页外壳：标题、HUD、街机舞台、浮层、操作栏、侧栏
│   │   └── games.css           # 8 款游戏各自的界面样式与触控按键
│   ├── fonts/
│   │   ├── wandian-display.woff2  # 得意黑子集（重命名为 Wandian Display，约 97 KB）
│   │   ├── OFL.txt             # SIL Open Font License 1.1 全文
│   │   └── README.md           # 字体来源、改名原因与重新裁剪说明
│   └── js/
│       ├── app.js              # 入口：hash 路由、音效开关、随机抽取、锚点滚动
│       ├── home.js             # 首页渲染与交互：推荐轮播、筛选、搜索、最近游玩
│       ├── game-page.js        # 游戏页外壳：状态机、HUD、浮层、键盘、最高分与最近记录
│       ├── data/
│       │   └── games.js        # 8 款游戏的元数据（文案、分类、玩法、计分、操作、HUD 字段）
│       ├── core/
│       │   ├── storage.js      # localStorage 封装（最高分 / 最近游玩 / 音效），失败时降级内存
│       │   ├── sound.js        # Web Audio 合成音效库
│       │   ├── icons.js        # 内联 SVG 图标集
│       │   └── format.js       # 数字 / 时间格式化、相对时间、洗牌、减少动效检测
│       ├── ui/
│       │   ├── covers.js       # 8 套首页封面插画（纯 HTML + CSS）
│       │   ├── critters.js     # 打地鼠角色 SVG（地鼠 / 金色地鼠 / 炸弹）
│       │   └── memory-icons.js # 记忆翻牌 12 个图案 SVG
│       └── games/
│           ├── registry.js     # 游戏模块懒加载与实例化（悬停卡片时预加载）
│           ├── 2048.js         # 2048 界面与滑动动画
│           ├── snake.js        # 贪吃蛇（Canvas + 插值动画）
│           ├── tetris.js       # 俄罗斯方块（Canvas + 暂存 / 预告 / 幽灵）
│           ├── minesweeper.js  # 扫雷（DOM 棋盘 + 长按插旗 + 计时）
│           ├── memory.js       # 记忆翻牌（3D 翻牌 + 连击 + 计时）
│           ├── breakout.js     # 打砖块（Canvas 物理 + 4 关 + 粒子）
│           ├── gomoku.js       # 五子棋（15×15 DOM 棋盘 + 三档 AI）
│           ├── whack.js        # 打地鼠（限时回合 + 连击 + 浮动得分）
│           └── engines/
│               ├── 2048.js         # 2048 纯逻辑：滑动合并、随机生成、胜负判断
│               ├── tetris.js       # 俄罗斯方块纯逻辑：7-bag、碰撞、踢墙、消行计分、暂存
│               ├── minesweeper.js  # 扫雷纯逻辑：布雷、首击安全、零区扩散、插旗、快开
│               └── gomoku.js       # 五子棋纯逻辑：胜负判断、棋型评分、三档 AI
├── scripts/
│   ├── dev-server.mjs          # 零依赖本地静态服务器（默认 127.0.0.1:4173）
│   └── subset-font.py          # 重新裁剪展示字体（fonttools + brotli，可选）
└── tests/
    └── engines.test.mjs        # 4 个逻辑引擎的 23 项单元测试（node --test）
```

**分层思路**

- **外壳与游戏解耦**：`game-page.js` 负责所有游戏共用的状态机、HUD、浮层、快捷键、最高分与最近记录；每款游戏只需实现自己的 `mount / start / pause / resume / reset / destroy` 与计分逻辑。
- **逻辑与渲染分离**：2048、俄罗斯方块、扫雷、五子棋把纯规则放进 `games/engines/`，与 DOM 无关，可在 Node 中直接测试；其余游戏逻辑较依赖 Canvas / 帧循环，直接在模块内实现。
- **按需加载**：首页只加载元数据与封面，不加载任何游戏代码；进入游戏页或悬停 / 聚焦卡片时才 `import()` 对应模块，首屏更轻。

---

## 五、核心设计说明

### 1. 游戏外壳契约

`game-page.js` 为每个游戏实例提供 `ctx`：

| 成员 | 作用 |
| --- | --- |
| `ctx.root` / `ctx.stage` | 游戏挂载节点（`.game-root`）与舞台节点（`.stage-card`） |
| `ctx.play(name)` | 播放合成音效：`move / merge / eat / drop / lock / brick / hit / bomb / flip / match / place / win / lose` 等 |
| `ctx.setScore(n)` | 更新 HUD 得分；除打地鼠外，会实时刷新最高分与最近记录 |
| `ctx.setStats({ 标签: 值 })` | 更新 HUD 附加统计（步数、长度、等级、剩余雷数、连胜、命中……） |
| `ctx.finish(result)` | 进入结算状态并展示浮层；`result` 支持 `outcome`（`won` / `over`）、`title`、`message`、`kicker`、`tone`（`'none'` 可静音）、`score`、`canContinue` 与 `onContinue` |
| `ctx.isReducedMotion()` | 是否开启“减少动态效果” |

外壳状态机：`loading → ready → playing ⇄ paused → over → playing（继续挑战 / 再来一局）`。切到后台自动暂停，页面卸载时调用 `destroy()` 清理循环、计时器与事件监听。

### 2. 路由与部署

- 使用 hash 路由：`#/` 为首页，`#/play/:id` 为游戏页，未知 id 显示 404 页。任何静态服务器都不需要重写规则，刷新与分享链接都不会 404。
- 页面切换使用即时回到顶部（临时覆盖 `scroll-behavior: smooth`），避免长页面切换时出现慢速滚动。
- 站点所有资源使用相对路径，部署在域名根目录或子路径均可运行。

### 3. 数据存储

`assets/js/core/storage.js` 使用统一前缀 `wandian:v1:`：

| 键 | 内容 |
| --- | --- |
| `wandian:v1:best` | 最高分映射，如 `{"2048": 1840, "tetris": 3600}` |
| `wandian:v1:recent` | 最近游玩列表（最多 12 条，首页展示前 4 条） |
| `wandian:v1:sound` | 音效开关偏好（`"true"` / `"false"`） |

- 写入失败（隐私模式、存储被禁用）时自动降级为内存存储，本次会话仍可正常游玩。
- 打地鼠的得分可能被炸弹扣减，因此标记了 `finalBestOnly = true`：最高分只在回合结束时按最终得分结算一次。
- 清除记录：浏览器开发者工具 → Application → Local Storage 删除 `wandian:v1:*`，或清除该站点数据。

### 4. 视觉与动效

- 设计令牌集中在 `base.css` 的 `:root`：墨色 `#141824`、冷纸底 `#EEF2EC`、钴蓝 `#2848FF`、橙 `#FF5B35`、奶油黄 `#FFD84D`、薄荷绿 `#2ED3A3` 等；展示字体为得意黑子集，正文使用系统中文无衬线字体。
- 游戏舞台统一为深色渐变底 + 光晕 + 点阵纹理，浅色棋盘 / 高饱和方块与页面形成强对比；每款游戏只使用自己的强调色。
- 封面插画全部是 HTML + CSS（容器查询单位 `cqw` 自适应尺寸），无位图；图标与角色为内联 SVG。
- 动效只用于反馈：翻牌、合并、消行、弹出得分、连击徽章、按钮按压、浮层进入等；`prefers-reduced-motion: reduce` 时全局关闭动画与过渡。

### 5. 移动端与无障碍

- 触屏或窄窗口（≤ 640px）自动显示触控按键，并隐藏桌面按键提示；方向键、旋转键、发球键等点击区域不小于 44px。
- 棋盘类游戏支持直接点按 / 滑动 / 拖动 / 长按；交互元素统一 `touch-action: manipulation` 关闭双击缩放（保留双指缩放）。
- 键盘：所有游戏可完全用键盘操作（方向键 / Enter / 空格 / 数字键等）；焦点可见环、浮层 `role="dialog"` 与自动聚焦、棋盘与格子的 `aria-label` 实时更新、`aria-live` 结果计数。
- 颜色对比度按 WCAG AA 校验，首页、404 页与 8 款游戏的准备 / 进行状态经 axe-core 扫描无违规项。

---

## 六、如何新增一款游戏

1. **加元数据**：在 `assets/js/data/games.js` 的 `GAMES` 中追加一项（`id / order / name / mark / category / accent / coverBg / tagline / description / keywords / tags / difficulty / difficultyLabel / duration / featured / startTip / howTo / scoring / controls / stats`）。
2. **注册加载器**：在 `assets/js/games/registry.js` 的 `LOADERS` 中加入 `'your-game': () => import('./your-game.js')`。
3. **编写模块**：新建 `assets/js/games/your-game.js`，导出 `createGame(ctx)`：

```js
export function createGame(ctx) {
  let running = false;
  let raf = 0;
  let score = 0;

  function loop() {
    if (!running) return;
    // 更新与绘制……
    raf = requestAnimationFrame(loop);
  }

  return {
    mount() {
      ctx.root.innerHTML = '<div class="g-yours">…</div>';
      ctx.setScore(0);
      ctx.setStats({ 步数: '0' });
    },
    reset() { /* 回到准备画面 */ },
    start() { running = true; raf = requestAnimationFrame(loop); },
    pause() { running = false; cancelAnimationFrame(raf); },
    resume() { running = true; raf = requestAnimationFrame(loop); },
    destroy() { running = false; cancelAnimationFrame(raf); },
    handleKeyDown(event) { /* 处理游戏按键 */ },
    // 可选：handleKeyUp / getOptions / setOption
  };
}
```

4. **加封面与样式**：在 `assets/js/ui/covers.js` 增加封面结构、`assets/css/home.css` 增加对应 `.cover--your-game` 样式；游戏内样式写进 `assets/css/games.css`。
5. **补测试**：如果拆出了纯逻辑引擎，在 `tests/` 增加对应测试文件（`npm test` 会自动运行 `tests/*.test.mjs`）。

可选项说明：`finalBestOnly = true`（实例属性）表示最高分只在 `ctx.finish()` 时按最终得分结算；`getOptions()` 返回 `[{ key, label, value, choices: [{ value, label }] }]` 即可在准备 / 暂停 / 结算浮层自动生成选项按钮；`setOption(key, value)` 中调用自身的重置逻辑即可。

---

## 七、测试与质量

- **单元测试**：`npm test` 运行 23 项测试，覆盖 2048（合并规则、四方向、随机生成、胜负判断）、俄罗斯方块（7-bag、碰撞与踢墙、软 / 硬降、消行计分与升级、暂存、游戏结束）、扫雷（首击安全、雷数与邻数、插旗上限、快开、错误插旗、踩雷与通关）、五子棋（四方向胜负、长连、候选点、棋型评分、AI 成五 / 封堵 / 活三防守、AI 对弈稳定性）。
- **浏览器端验证**（开发过程中使用无头 Chrome 完成，脚本未随项目分发）：
  - 首页筛选、搜索、空状态、随机、最近游玩、音效持久化与 404；
  - 8 款游戏的开始 / 暂停 / 继续 / 重开 / 计分 / 最高分写入与读取 / 结算浮层（含 2048 达成 2048 与继续挑战、扫雷踩雷、记忆翻牌通关、五子棋获胜、打砖块耗尽生命、打地鼠 45 秒结束、俄罗斯方块堆顶、贪吃蛇撞墙）；
  - 390×844 移动端视口无横向溢出、触控按键可见且尺寸达标、点按 / 触控操作生效；
  - axe-core（WCAG 2.0 / 2.1 A、AA 与 best-practice）扫描首页、404、8 款游戏准备与进行状态：0 项违规。
- **推荐浏览器**：Chrome / Edge 105+、Safari 16+、Firefox 110+（需要 ES Modules、CSS 容器查询单位 `cqw`、`backdrop-filter`）。更旧的浏览器可玩，但封面与部分布局可能退化。

---

## 八、自定义与维护

- **改主题色 / 字体**：编辑 `assets/css/base.css` 顶部的 `:root` 令牌即可全站生效；`--font-display` 指向展示字体，`--font-body` 指向正文字体。
- **展示字体缺字**：站点只内嵌了用到的约 800 个字符（97 KB）。新增中文文案后若标题出现回退字体，可执行 `python3 scripts/subset-font.py --source <得意黑完整字体>` 重新生成（需 `pip install fonttools brotli`），详见 `assets/fonts/README.md`。
- **替换社交封面**：直接替换 `assets/og-cover.png`（建议保持 1200×630）。
- **调整缓存策略**：修改 `_headers`；因为 CSS / JS 文件名不带哈希，默认采用 `max-age=0, must-revalidate`，保证部署后立即生效。
- **部署域名**：`sitemap.xml`、`robots.txt`、`index.html` 的 `canonical` / `og:url` / `og:image` 已统一为 `https://game.axiom.qzz.io/`；更换域名时按上文“站点域名（已配置）”替换即可。

---

## 九、字体与许可

- 展示字体来自 **得意黑 Smiley Sans**（Copyright © 2022–2024 atelierAnchor，SIL Open Font License 1.1）。本项目按 OFL 要求对子集化后的修改版本重命名为 `Wandian Display`，版权、作者与许可信息保留在字体元数据中，许可全文见 `assets/fonts/OFL.txt`。
- 其余代码、文案、封面插画与音效均为本项目原创实现；音效由 Web Audio API 实时合成，不包含任何第三方音频或图片素材。
