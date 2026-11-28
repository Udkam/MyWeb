# SUBAGENT.OS · UI 审美升级与前端优化方案（v14）

> 范围：只改表现层（`src/styles/main.css`、`index.html`、`src/ui/app.ts` 的 DOM 模板/类名、`src/render/reelCanvas.ts` 与 `worldCanvas.ts` 中纯视觉常量）。
> 禁止改动：`src/core/**`、`src/data/**` 的数值与逻辑；现有 `tests/*.test.ts` 与 `scripts/*-check.mjs` 必须继续通过。

## 0. 现状诊断（基于代码与 5 张截图）

| # | 问题 | 证据 |
|---|------|------|
| P1 | **字重通胀**：`body` 默认 700，按钮 800，全 CSS 有 86 处 800/900，没有层级可言，满屏“都在喊” | `main.css:45,53` |
| P2 | **小字泛滥**：89 处 9–11px 字号，顶栏、概率条、底栏说明在 1080p 下难以辨认 | 截图 1 顶栏/左上概率 |
| P3 | **色彩失控**：仅 18 个 token，却有大量硬编码棕色系（`#3d2c14`×17、`#8a6a42`、`#6b4f2b`…），悬赏页“牛皮纸”与其它页暖灰割裂 | 截图 2 |
| P4 | **页面风格不统一**：战场是 XP 像素风，悬赏是羊皮纸，战报是空白，图鉴是表单，插件铺是插画店——五页像五个产品 | 截图 1–5 |
| P5 | **空状态无设计**：战报页大面积留白，只有一行小字提示 | 截图 3 |
| P6 | **信息密度失衡**：悬赏卡片下半部大片空白；插件铺 3 张卡高度过高、内容挤在顶部；底栏 8 个空插件槽视觉噪音大 | 截图 2、5 |
| P7 | **左侧老虎机**框体偏“表格”，滚筒格线硬、拉杆与机身脱节，缺少实体感 | 全部截图 |
| P8 | **右侧书签**图标+小字竖排，激活态不明显；“战场/插件铺”与“悬赏/战报/图鉴”分两组但无分组语义 | 全部截图 |
| P9 | **可访问性**：0 处 `:focus-visible`、0 处 `prefers-reduced-motion`；`user-select:none` 全局 | grep 结果 |
| P10 | **工程债**：`app.ts` 176KB，43 处内联 `style="`、41 处 `innerHTML`；`main.css` 2000+ 行单文件 | 文件统计 |

## 1. 设计方向：「Warm Workstation · 温润工作站」统一语言

保留现有暖灰基调和像素资产（这是辨识度），统一为 **“一台实体复古工作站 + 屏幕里的像素世界”**：

- **机身层（外壳 UI）**：暖米白塑料外壳，柔和内凹面板、1px 发丝描边、细微颗粒噪点；不再使用牛皮纸棕色。
- **屏幕层（中央舞台）**：所有页面都是“显示器里的窗口”，统一窗口标题栏（像素图标 + 标题 + 副标题 + 右侧元信息），内容区统一 `--surface-card`。
- **强调色只用于语义**：红=拉杆/危险/主行动，绿=Agent/成功，蓝=算力，琥珀=Token，紫=史诗/宝石，品红=棱彩。

## 2. 设计 Token 重构（`main.css :root`）

```css
:root {
  /* 表面（5 级） */
  --bg-app:#e7e3da; --surface-shell:#efebe3; --surface-main:#f6f4ef;
  --surface-card:#fcfbf8; --surface-sunken:#e1ddd3; --surface-inset:#d6d1c5;
  /* 墨色（4 级） */
  --ink:#1d222c; --ink-2:#4b5464; --ink-3:#7c8595; --ink-4:#a7aebb;
  /* 描边 */
  --line:#d3cec2; --line-strong:#b9b3a5; --line-ink:#2c3340;
  /* 语义色：base / soft(背景) / deep(文字/阴影) */
  --red:#e04832; --red-soft:#fde7e2; --red-deep:#9e2518;
  --green:#149660; --green-soft:#dcf3e8; --green-deep:#0e6b45;
  --blue:#2563eb; --blue-soft:#e0eafe; --blue-deep:#1e40af;
  --amber:#c87a0a; --amber-soft:#fcefd6; --amber-deep:#8a5307;
  --violet:#7c3aed; --violet-soft:#ede5fe; --violet-deep:#5b21b6;
  --prism:#c026d3;
  /* 间距 4pt 栅格 */
  --s1:4px; --s2:8px; --s3:12px; --s4:16px; --s5:20px; --s6:24px; --s8:32px;
  /* 圆角 */
  --r-sm:6px; --r-md:10px; --r-lg:14px; --r-xl:18px;
  /* 阴影：凸起 / 内凹 / 浮层 */
  --sh-raise:0 1px 0 rgba(255,255,255,.8) inset, 0 1px 2px rgba(40,34,20,.08), 0 2px 6px rgba(40,34,20,.06);
  --sh-inset:inset 0 1px 2px rgba(40,34,20,.10), inset 0 0 0 1px var(--line);
  --sh-float:0 10px 30px rgba(30,26,18,.16), 0 2px 6px rgba(30,26,18,.08);
  /* 字号阶梯（最小 12px） */
  --fs-xs:12px; --fs-sm:13px; --fs-md:14px; --fs-lg:16px; --fs-xl:20px; --fs-2xl:28px;
  /* 动效 */
  --ease-out:cubic-bezier(.2,.8,.2,1); --t-fast:120ms; --t-mid:220ms;
}
```

规则：
- 所有硬编码颜色替换为 token（悬赏页棕色系 → `--amber*` / `--surface-*`）。
- `body` 字重改 **500**；标题 700；数值/按钮 700；仅品牌字与大数字允许 800。
- 字号下限 12px（像素数字徽标除外），`font-variant-numeric: tabular-nums` 用于所有数值。
- 中文字体链加入 `'HarmonyOS Sans SC','MiSans'` 在前（本地有则用，无则回退），数字使用 `--mono`。

## 3. 布局与组件升级

### 3.1 顶栏 `#topbar`
- 左：品牌 + WAVE 胶囊（`WAVE 1/10` 做成进度胶囊带 10 格刻度）。
- 中：5 个资源指标改为统一 **Stat Chip**（图标 20px + 标签 12px + 数值 18px tabular），等宽排列，Hover 显示 tooltip 说明。
- 右：运行模式分段控件（0.1/0.7/1.8）统一为 segmented control，激活态绿底白字，音量滑条与规则按钮成组。
- 底部 1px 发丝线 + 极淡阴影，取代硬边。

### 3.2 左侧采样机 `#machine-frame`
- 机身：`--surface-shell` + 圆角 18 + `--sh-raise`，顶部加“铭牌条”（Token 余额 + 单抽按钮）。
- 概率条：改为一条分段彩色进度条 + 下方 5 个图例，字号 12px。
- 滚筒窗：内凹 `--sh-inset`，列分隔线改为渐变阴影（玻璃筒感），中线加淡红“赢线”。
- 拉杆：与机身右侧用金属底座连接（canvas 内绘制），按下时机身轻微下沉 2px。
- 底部 3 个“锁定”按钮 + 倍率徽章统一成 ghost 按钮组。

### 3.3 中央舞台 `#stage-frame` —— 统一窗口外壳
新增通用类 `.os-window` / `.os-window__bar` / `.os-window__body`，悬赏、战报、图鉴、插件铺四个 layer 全部套用：
- 标题栏 44px：像素图标 + 标题(16/700) + 英文副标题(12 mono, ink-3) + 右侧元信息 chip。
- 内容区内边距 `--s5`，滚动条细化（6px，圆角，`--line-strong`）。

各页：
- **战场**：保留 XP 背景；顶部关卡进度条改玻璃胶囊（半透明白 + blur 8px）；底部任务栏 RESTART/提示/时钟统一高度 40px，提示文字 13px。
- **悬赏令**：去掉牛皮纸底，卡片改 `--surface-card` + 顶部 3px 语义色条（难度：绿/琥珀/红）；奖励区用 `--amber-soft` 底；卡片高度自适应内容（`align-items:start`），“揭榜接单”为主按钮。
- **战报（空状态）**：设计 `.empty-state` 组件——居中像素插画（复用 boot 小电脑 canvas 或 `pix.ts` 图标 64px）+ 标题“暂无战报” + 说明 + 次按钮“返回战场”。
- **图鉴**：左列表 / 右详情两栏改为 `minmax(0,1.15fr) minmax(360px,1fr)`；角色格统一 1:1 方卡，未解锁用 `--surface-sunken` + 剪影 35% 不透明；选中态 2px `--line-ink` + 内发光；右侧属性用 4 列 Stat Chip，星级成长表改为三列小卡。
- **插件铺**：左侧店员插画区收窄至 42%，右侧商品改为 2×N 网格卡片、高度按内容；价格徽章统一右下；“出售/刷新”合并为底部操作条。

### 3.4 右侧书签 `#tabs`
- 两组之间加 `--s4` 间隔与细分隔线（主场景 / 信息面板）。
- 激活态：卡片凸起 + 左侧 3px 红色指示条 + 与舞台边框“连通”（去掉与舞台相邻边的描边）。
- 新消息点保留，改为 8px 带白描边。

### 3.5 底部 Dock（`#wild-dock` / `#plugin-dock`）
- 两个 dock 等高 72px，统一 `.dock-panel`。
- 空插件槽：虚线框 + 极淡 `+`，透明度 .6；已装插件槽实底；数量满时计数变红。
- 管道/回收两个战术按钮改为左右并排的“图标 + 两行文字”卡，拖拽悬停时回收槽高亮绿色描边 + 轻微放大。

### 3.6 Boot 启动页
- 标题字体改为像素/等宽混排（`SUBAGENT` 用 `--font-display`，`.OS` 红）；背景加 4% 颗粒噪点 + 极淡点阵网格。
- START 主按钮保留实体按压感，Hover 增加 120ms 上浮。

## 4. 动效规范
- 面板切换：`opacity + translateY(6px)` 220ms `--ease-out`。
- 按钮：hover 上浮 1px，active 下沉 2px，120ms。
- 卡片 hover：阴影 `--sh-raise → --sh-float`。
- 全部包裹在 `@media (prefers-reduced-motion: no-preference)` 中；reduce 时关闭 `floaty` 与切换位移。

## 5. 前端工程优化
1. **CSS 拆分**（Vite 原生支持 `@import`）：`styles/tokens.css`、`base.css`、`components.css`（button/chip/window/dock/empty-state）、`layout.css`、`pages/{boot,battle,bounty,report,codex,shop}.css`，`main.css` 只做汇总导入。
2. **去内联样式**：`app.ts` 中 43 处 `style="..."` 改为类名或 `--var` 传参（如 `style="--pct:42%"` 允许保留）。
3. **模板工具**：在 `src/ui/` 新增 `dom.ts`，提供 `html` 转义模板函数与 `chip()/btn()/windowShell()` 组件函数，新改页面一律使用；不做全量重写。
4. **渲染性能**：Canvas 统一 `devicePixelRatio` 上限 2；`ResizeObserver` 节流到 rAF；隐藏 layer 时停止其 rAF 循环（检查 `worldCanvas.ts` / `reelCanvas.ts`）。
5. **可访问性**：全局 `:focus-visible` 2px 蓝色外环；书签使用 `role="tablist"/"tab"` + `aria-selected`；`user-select:none` 只作用于 `#game canvas` 与按钮，文本说明允许选中。
6. **响应式**：保留现有 4 个断点，新增 `min-width:1920px` 档放大字号阶梯 1.1 倍；≤1280 时左侧机身收窄、底栏改单行滚动。

## 6. 执行阶段与验收

| 阶段 | 内容 | 验收 |
|------|------|------|
| A | Token + 基础排版（§2）、CSS 拆分（§5.1） | `npm run build` 通过；视觉无布局错位 |
| B | 通用组件：button / chip / os-window / dock / empty-state / tabs | 五页均使用 `.os-window` |
| C | 页面逐个落地：顶栏 → 采样机 → 战场 → 悬赏 → 战报 → 图鉴 → 插件铺 → Boot | 每页 1920×1080 与 1366×768 截图对比 |
| D | 动效 + 可访问性 + 去内联样式 + Canvas 性能 | grep `style="` ≤ 10；有 focus-visible 与 reduced-motion |
| E | 回归 | `npm test`、`npm run build`、`npm run verify:play`、`npm run verify:v121` 全通过 |

截图证据存放：`verification/ui-v14/{before,after}/`，完成后清理临时文件。
