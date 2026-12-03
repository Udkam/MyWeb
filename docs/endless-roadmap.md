# I am AgentMan · 无尽模式（Endless Mode）衔接说明

本轮完成 10 波主模式完整闭环（第 10 波通关解锁「上市敲钟」）。
以下契约已写入代码，后续开启无尽模式时按此扩展即可，无需改动主模式逻辑。

## 1. 波次与阶段映射

- `stageIndex = Math.floor((wave - 1) / 5)`（`src/data/bosses.ts` `stageForWave`）。
- 每逢 `wave % 5 === 0` 判定为 Boss 波（`isBossWave`，当前主模式覆盖 5 / 10）。
- 击败 Boss 后 `Run.finishBattle(true)` 执行：
  - `stageIndex += 1`
  - `stageSpins = 0`
  - 下一阶段采样底价 `+50`（`stageSpinCost` 的 `stageBase = 150 + stageIndex * 50`）。

## 2. 主模式通关分流

- 第 10 波通关：`phase = 'over'`，`ending = '上市敲钟'`，并解锁对应图鉴结局。
- 已在 `Run.enterEndlessMode()` 预留接口：
  - 仅在 `phase === 'over' && ending === '上市敲钟'` 时返回 true；
  - 进入后 `wave = 11`、`stageIndex = 2`、`stageSpins = 0`，重置本波悬赏代价锁并刷新商店 / 悬赏。
- 后续只需在「上市敲钟」结算面板增加「进入无尽模式」按钮调用该接口。

## 3. 敌方成长与 Boss 双池

暂停于设计规格，待接入时在 `Battle` 生成敌人处应用：

- 第 11 波起：敌方生命 `× 1.24^(wave - 10)`，攻击 `× 1.14^(wave - 10)`。
- `bossForWave(pair, wave)`：
  - 当前 `wave 5 → pair.mid`，`wave 10 → pair.final`；
  - 无尽模式建议 `wave 15 → pair.mid`、`wave 20 → pair.final`，依次轮换双 Boss 池；
  - Boss 生命建议沿用 `def.hp + 2350 × Math.ceil(stage)` 叠加指数成长。
- 第 15 波起支持双 Boss 同台与双词缀「需求变更」：可在 `Battle.scheduleMutations` 中按 `wave >= 15` 追加同时间轴的第二条事件。

## 4. 经济与奖励

- `stageSpinCost` 已完全由 `stageIndex / stageSpins` 推导，无需额外硬编码。
- 无尽模式每 5 波建议额外掉落 1 次棱彩算物或芯片扩容选秀（可在 `finishBattle` Boss 分支的可选回调中追加）。
- `waveGroups` 对超出 `WAVE_TABLE` 的波次会回落至第 10 波编队；无尽模式可扩展为程序化编队表。

## 5. 兼容性检查

- `RunSnapshot / captureSnapshot / applySnapshot` 已包含 `stageIndex / stageSpins / popLock / tempLocked / healNerf / catQuest / lineStats` 等全部备战期可变状态；
- 进入无尽模式不会影响 `RESTART` 回退语义，新增的备战状态必须在 `enterEndlessMode` 后先 `savePrepCheckpoint()`。
