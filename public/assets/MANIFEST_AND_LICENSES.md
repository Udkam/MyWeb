# `SubagentGame` 外部开源美术与音频素材包清单（v13）

本目录（`E:\Proj\Active\Earnings\SubagentGame-QA\assets-pack`）已收集、裁剪、像素化预处理并校验了全部商用友好/宽松开源协议（**MIT / CC0-1.0 Public Domain**）资源。Qoder 执行 v13 迭代时，请将所需资源同步至 `E:\Proj\Active\Earnings\SubagentGame\public\assets\` 下按需加载。

---

## 1. 插件铺老板「蓝色大肥鱼 · DeepSeek 鲸鱼娘」（MIT License）

- **上游来源**：`Sutera-Diffusus/dsh-whale-musume`（MIT License，许可证原件见 `dafeiyu/LICENSE-dsh-whale-musume.txt`）
- **双规格就绪**：
  - `dafeiyu/clean-png/dafeiyu-*.png`：去空白边、透明通道高清立绘（适合高分 UI 卡片、对白头像、悬赏签发章、图册彩蛋页）
  - `dafeiyu/pixel/dafeiyu-*-pixel.png`：`136px` 硬边缘 Alpha 阈值 + 32 色调色板量化的原生像素风立绘（适合 `imageSmoothingEnabled = false` 直接绘入像素风插件铺柜台后方，零贴图违和感！）
- **状态映射表**：
  - `dafeiyu-greet`：刚切入插件铺时的挥手迎宾态（1.8s 后切回 `idle`）
  - `dafeiyu-idle`：柜台常态待机（配合轻微呼吸上下浮动 `±2px`）
  - `dafeiyu-eat-rice`：玩家点击「投喂白米饭」时的端大白碗扒饭态（核心梗还原！）
  - `dafeiyu-eat-snack`：日常偷吃小零食态
  - `dafeiyu-wink` / `dafeiyu-teasing`：鼠标悬停史诗/传说/棱彩商品时的得意眨眼态
  - `dafeiyu-celebrate` / `dafeiyu-heart`：成功购买插件或投喂满额领奖时的撒花比心态
  - `dafeiyu-broke`：Token 或算力晶石不足点击购买时的翻空口袋吃土态
  - `dafeiyu-smug`：重 Roll 货架或格式化删符成功时的叉腰得意态
  - `dafeiyu-coffee` / `dafeiyu-work-boss` / `dafeiyu-work-idea`：长时停留闲置轮播彩蛋态
  - `dafeiyu-peek`：新手引导或图册角落探头态

---

## 2. 背景音乐 BGM（CC0 1.0 Public Domain）

- **上游来源**：
  - Pixel-Boy `NinjaAdventure`（CC0 1.0 Universal）：`bgm-prep-village.ogg`、`bgm-shop-dream.ogg`
  - Juhani Junkala / SubspaceAudio `Chiptune Adventures`（CC0 1.0 Universal）：`bgm-battle-stage1.ogg`、`bgm-battle-stage2.ogg`、`bgm-boss-fight.ogg`
- **曲目场景映射（位于 `audio/bgm/`）**：
  - `bgm-prep-village.ogg`：备战阶段（轻快温润的复古工作台节奏，音量基准 `0.34`）
  - `bgm-shop-dream.ogg`：插件铺 / 悬赏令 / 图册浏览（舒缓空灵的摸鱼小店旋律，音量基准 `0.32`）
  - `bgm-battle-stage1.ogg`：第 1~4 波常规战斗（紧凑明快的 8-bit 推进曲，音量基准 `0.38`）
  - `bgm-battle-stage2.ogg`：第 6~9 波及无尽高波次战斗（高速高压合成器战斗曲，音量基准 `0.40`）
  - `bgm-boss-fight.ogg`：第 5 波 / 第 10 波 Boss 攻坚战（高燃压迫感 Boss 战曲，音量基准 `0.44`）

---

## 3. 音效库 SFX（CC0 1.0 Public Domain）

- **上游来源**：
  - Juhani Junkala `The Essential Retro Video Game Sound Effects Collection [512 sounds]`（CC0 1.0 Universal）
  - Kenney `Interface Sounds` via `Calinou/kenney-interface-sounds`（CC0 1.0 Universal）
- **文件清单（位于 `audio/sfx/`）**：
  - **采样机（Slot）**：`lever-pull.wav`（拉杆机械咬合）、`reel-tick.wav`（滚轮高速转动刻度声）、`reel-stop.wav`（单列停稳落锁）、`nudge-step.wav`（微调步进）、`win-normal.wav` / `win-rare.wav` / `win-epic.wav` / `win-legendary.wav` / `win-prismatic.wav`（五阶三连专属音效）、`coin-triple.wav`（Token 三连爆币）、`gem-triple.wav`（晶石三连）、`tome-overdrive.wav`（秘典满充狂热）
  - **养成与编排**：`star-up-2.wav`（升 2 星进化）、`star-up-3.wav`（升 3 星觉醒号角）、`devour-absorb.wav`（吞并吸收印记）、`pipe-connect.wav`（工作流连线插拔）、`shop-buy.wav`（购买插件）、`rice-feed.wav`（投喂大肥鱼白米饭）
  - **v15 重制与补齐（本项目原创程序化合成，CC0 1.0 等效放弃版权）**：`win-normal.wav`（轻快双音）、`win-rare.wav`（清脆三音）、`win-epic.wav`（华丽琶音）、`win-legendary.wav`（铜管式和弦）、`win-prismatic.wav`（全息高频泛音脉冲）、`star-up-2.wav`（清亮上行音）、`tome-overdrive.wav`（秘典满充蓄力爆发），以及新增 `energy-full.wav`（满能提示）、`card-arm.wav`（万能牌推入插槽）、`gate-open.wav`（拉闸接单机械合闸）、`page-flip.wav`（图册翻页纸张声）。上述 11 枚音效由 v15 迭代用 22050Hz PCM 合成脚本重新生成，已与旧素材哈希解耦，保证五阶三连与升星/秘典/插卡/拉闸/翻页一听即辨。
  - **战斗与反馈**：`hit-melee.wav`（近战劈砍）、`shoot-sniper.wav`（远程狙击/激光）、`shoot-orb.wav`（法球/投射物）、`skill-cast.wav`（主动大招释放）、`shield-up.wav`（护盾展开）、`explosion.wav`（陨石/范围爆炸）、`boss-warning.wav`（Boss 登场/需求变更警报）、`core-hit.wav`（核心受损警报）、`wave-victory.wav`（波次通关）、`wave-defeat.wav`（防线崩溃）
  - **UI 交互**：`ui-click_001.wav`、`ui-click_003.wav`、`ui-confirmation_001.wav`、`ui-confirmation_002.wav`、`ui-drop_002.wav`、`ui-error_004.wav`、`ui-bong_001.wav`

---

## 4. 战场背景：原构图像素重制版 Windows XP *Bliss*（位于 `backgrounds/`）

- `xp-bliss-original-ref.jpg`：原图构图/地平线/山脊光照/云层分布核对参考（仅供构图色彩对照，请勿直接原图贴入游戏）
- `xp-bliss-pixel-480x270.png` / `xp-bliss-pixel-360x202.png`：严格对齐原图地平线曲率、左侧高光草坡、右侧缓谷、远山蓝脊与高积云层次的 **36 色像素化抖动重制底图**（配合底部 Luna 任务栏与微调草地暗角，既 100% 一眼认出 Windows XP 经典桌面，又保持纯正像素风且绝不抢夺战场单位与血条视线）。
