import type {
  ApexLineId,
  BagEntry,
  PipeLink,
  BountyDef,
  BountyId,
  ItemDef,
  MarkId,
  Modifiers,
  Quality,
  RateBuff,
  ShopItem,
  SpinOutcome,
  SpinPlan,
  SpinWin,
  SummonSpot,
  SymbolId,
  Unit,
  UnitLineDef,
  UnitLineId,
} from './types';
import { clamp, mulberry32, pickWeighted, randInt, type Rng } from './rng';
import {
  BASE_UNIT_LINES,
  FINE_TUNE,
  QUALITY_MULT,
  STAR_MULT,
  SYMBOLS,
  SYMBOL_BY_ID,
  UNIT_LINE_BY_ID,
  QUALITY_META,
  MARKS,
  isApexLine,
} from '../data/units';
import { ITEMS, ITEM_BY_ID, SHOP_ITEM_POOL } from '../data/items';
import {
  BOSS_WAVE_GEMS,
  WAVE_GOLD_BASE,
  actForWave,
  bossForWave,
  isBossWave,
  rollBossPair,
  waveGroups,
  waveTotal,
  type BossPair,
} from '../data/bosses';
import { Battle } from './battle';
import {
  SlotMachine,
  CONCURRENT_MODES,
  plannedRewards,
  qualityRates,
  stageSpinCost,
  type QualityRates,
} from './slot';
import { Codex } from './codex';
import type { Quality as Q } from './types';
import {
  CALM_HALLU_REDUCE,
  HALLU_OVERLOAD,
  HALLU_UNIT_CHANCE,
  HALLU_UNIT_MULT,
  HEAT_HALLU_GAIN,
  TEMPS,
  type TempPreset,
} from '../data/temperature';

export function emptyMods(): Modifiers {
  return {
    rareBonus: 0,
    epicBonus: 0,
    legendBonus: 0,
    prismBonus: 0,
    nudgeBonus: 0,
    coinPerTriple: 0,
    tomeMult: 0,
    spinDiscount: 0,
    rerollDiscount: 0,
    devourRatio: 0,
    gemPerDevour: 0,
    devourGrowth: 0,
    devourHeal: 0,
    goldPerDevour: 0,
    markCapBonus: 0,
    popBonus: 0,
    benchBonus: 0,
    armyAtkPerUnit: 0,
    allySpeed: 0,
    allAtk: 0,
    allyRegen: 0,
    mechaBonus: 0,
    energyGainBonus: 0,
    startEnergyBonus: 0,
    skillCrit: 0,
    lifesteal: 0,
    critChance: 0,
    critDmg: 0,
    skillDmg: 0,
    dmgReduction: 0,
    tacticBeacon: 0,
    frontRearResonance: 0,
    shieldBreak: 0,
    jellyHaste: 0,
    multiBeam: 0,
    vulnDust: 0,
    radar: 0,
    ghostReveal: 0,
    waveGold: 0,
    revive: 0,
    maxHpBonus: 0,
    oracle: 0,
    maxwell: 0,
    godel: 0,
    vonNeumann: 0,
    auditShield: 0,
  };
}

export const BOUNTIES: BountyDef[] = [
  {
    id: 'sla',
    name: '零事故 SLA 交付',
    costDesc: '接单立即押注 80 Token（若本波掉血则押金不退）',
    desc: '本波核心 0 掉血通关',
    reward: '退还押金并净得 +160 Token · 下 2 次采样必出稀有以上且棱彩率跃迁至 1.5%',
  },
  {
    id: 'elite',
    name: '全歼压测',
    costDesc: '本波额外增派 2 只精英阻塞体且全体敌军移速 +15%',
    desc: '全歼本波敌军',
    reward: '+2 算力晶石 · +1 张 🃏 万能牌',
  },
  {
    id: 'multiclass',
    name: '精简三人敏捷小组',
    costDesc: '本波临时锁定上阵人口上限为 3（需合并/回收多余单位）',
    desc: '仅靠 ≤3 名智能体赢下本波',
    reward: '+1 张 🃏 万能牌 · 下 2 次采样传说率 ↑6%',
  },
  {
    id: 'overclock',
    name: '全超频高压压测',
    costDesc: '本波锁定 1.8 超频模式不可切回，且开战即注入 +30% 过热度',
    desc: '22 秒内速通本波',
    reward: '全军永久攻击力 +12% · +110 Token',
  },
  {
    id: 'pipeline',
    name: '前后端解耦架构',
    costDesc: '本波前排近战受到的治疗与护盾效果 -25%',
    desc: '左后排（x < 0.28）≥2 名远程且右前排（x ≥ 0.34）≥1 名近战存活获胜',
    reward: '下 3 次采样传说率 ↑5% · 棱彩率 ↑1.2% · +1 张 🃏 万能牌',
  },
  {
    id: 'devour2',
    name: '吞并重组指标',
    costDesc: '本波备战期必须已至少完成 1 次异种吞并（消耗 1 名队友）',
    desc: '打赢本波',
    reward: '+150 Token · +1 算力晶石 · +1 张 🃏 万能牌',
  },
  {
    id: 'solo',
    name: '守卫零阵亡',
    costDesc: '本波不允许任何友军阵亡（含复活）',
    desc: '全队零阵亡赢下本波',
    reward: '+2 算力晶石 · +1 张 🃏 万能牌',
  },
  {
    id: 'noNudge',
    name: '零微调盲盒冲刺',
    costDesc: '接单即清空本波微调次数，只能靠一次成型',
    desc: '不使用任何微调赢下本波',
    reward: '+120 Token · +1 张 🃏 万能牌',
  },
  {
    id: 'flash',
    name: '快速清场闪电战',
    costDesc: '本波敌军持续保持高压推进（移速小幅提升）',
    desc: '18 秒内结束本波战斗',
    reward: '+140 Token · +2 算力晶石',
  },
  {
    id: 'wild2',
    name: '双管道串联验收',
    costDesc: '接单需已建立 2 条首尾相接的工作流管道',
    desc: '以 A → B → C 三级工作流赢下本波',
    reward: '+1 张 🃏 万能牌 · 下 3 次采样传说率 ↑5%',
  },
  {
    id: 'breaker',
    name: '热修破盾攻坚',
    costDesc: '本波前 4 名入场敌军自带 35% 生命护盾',
    desc: '击破至少 3 层敌方护盾并获胜',
    reward: '+2 算力晶石 · +1 张 🃏 万能牌',
  },
  {
    id: 'bossrush',
    name: 'Boss 速杀令',
    costDesc: '仅 Boss 波可接（第 5 / 10 波）',
    desc: '35 秒内击破本波 Boss 并清场',
    reward: '+150 Token · +1 张 🃏 万能牌',
  },
]

const AUTO_SPOTS = [
  { x: 0.38, y: 0.66 },
  { x: 0.26, y: 0.58 },
  { x: 0.26, y: 0.76 },
  { x: 0.42, y: 0.54 },
  { x: 0.42, y: 0.8 },
  { x: 0.18, y: 0.67 },
  { x: 0.33, y: 0.5 },
  { x: 0.33, y: 0.84 },
  { x: 0.2, y: 0.52 },
  { x: 0.2, y: 0.86 },
  { x: 0.48, y: 0.64 },
  { x: 0.55, y: 0.56 },
  { x: 0.55, y: 0.8 },
  { x: 0.62, y: 0.68 },
];

/** 无待命席后，备战期草地上允许临时站立的最大超编人数。 */
export const PREP_FIELD_CAP = 12;

export interface RunSpinResult {
  outcome: SpinOutcome;
  summons: { lineId: UnitLineId; quality: Quality; cell: [number, number]; hallucinated: boolean }[];
  overdriveTriggered: boolean;
  apex: ApexLineId | null;
}

export interface RunNudgeResult {
  grid: SymbolId[][];
  wins: SpinWin[];
  winCount: number;
  summons: { lineId: UnitLineId; quality: Quality; cell: [number, number]; hallucinated: boolean }[];
  overdriveTriggered: boolean;
  jackpot: boolean;
  apex: ApexLineId | null;
}

export interface MergeResult {
  kind: 'star' | 'devour';
  targetName: string;
  star?: number;
  mark?: MarkId;
  gold: number;
  gems: number;
  washed: boolean;
  refund?: boolean;
  fineTune?: boolean;
}

export interface MergePreview {
  kind: 'star' | 'devour';
  targetUid: number;
  sourceUid: number;
  targetName: string;
  sourceName: string;
  targetStar: number;
  nextStar: number;
  hpBefore: number;
  hpAfter: number;
  atkBefore: number;
  atkAfter: number;
  markId?: MarkId;
  markName?: string;
  markDesc?: string;
  markInherited: boolean;
  markRepeated: boolean;
  markFull: boolean;
  markCap: number;
  markCount: number;
  washed: boolean;
  gold: number;
  gems: number;
  refund: boolean;
  fineTune: boolean;
}

export interface WaveReportRow {
  uid: number;
  lineId: UnitLineId;
  quality: Quality;
  star: number;
  damage: number;
  kills: number;
}

export interface WaveReport {
  waveCleared: number;
  gold: number;
  gems: number;
  freeSpins: number;
  rows: WaveReportRow[];
  mvp: WaveReportRow | null;
  bounty: { name: string; reward: string } | null;
}

export interface BattleFinish {
  won: boolean;
  gold: number;
  gems: number;
  ending: string | null;
  revived: boolean;
  bounty: { name: string; reward: string } | null;
}

export type CatQuestId = 'noise' | 'fish' | 'marks';

export interface BountyChoiceState {
  id: BountyId;
  accepted: boolean;
}

export interface RunSnapshot {
  rngState: number;
  slotGrid: SymbolId[][] | null;
  slotPlan: SpinPlan | null;
  wave: number;
  gold: number;
  gems: number;
  hp: number;
  maxHp: number;
  units: Unit[];
  bag: BagEntry[];
  mods: Modifiers;
  lineStats: Record<string, { summons: number; bestStar: number; damage: number }>;
  catQuest: CatQuestId;
  catQuestClaimed: boolean;
  fishFed: number;
  popLock: number;
  tempLocked: boolean;
  healNerf: boolean;
  freeSpins: number;
  paidSpins: number;
  stageIndex: number;
  stageSpins: number;
  nudgesLeft: number;
  nudgesUsedThisWave: number;
  tomeCharge: number;
  overdriveSpins: number;
  spinCount: number;
  paidSpinCount: number;
  batch: 1 | 2 | 3;
  phase: 'prep' | 'battle' | 'over';
  ending: string | null;
  killsThisWave: number;
  totalThisWave: number;
  pendingBonusGold: number;
  wavesCleared: number;
  shopItems: ShopItem[];
  removedSymbols: SymbolId[];
  removalUsed: boolean;
  usedRevives: number;
  lastQuality: Quality;
  petClicks: number;
  petRewarded: boolean;
  bestQuality: Quality;
  tempIndex: 0 | 1 | 2;
  hallucination: number;
  bountyChoices: BountyId[];
  activeBounty: BountyId | null;
  lastBountyResult: { name: string; reward: string } | null;
  pendingFineTune: number | null;
  rateBuff: RateBuff;
  devoursThisWave: number;
  bountyAtkBuff: number;
  apexAwakened: ApexLineId[];
  nextUid: number;
  wildCards: number;
  armedWild: boolean;
  pipes: PipeLink[];
}

export class Run {
  readonly rng: Rng;
  readonly codex: Codex;
  readonly slot: SlotMachine;

  wave = 1;
  gold = 500;
  gems = 2;
  hp = 10;
  maxHp = 10;
  units: Unit[] = [];
  bag: BagEntry[] = [];
  mods: Modifiers = emptyMods();
  /** 图册履历：每序列已召唤次数 / 历史最高星级 / 累计总伤害 */
  lineStats: Record<string, { summons: number; bestStar: number; damage: number }> = {};
  /** 黑客猫店长小委托 */
  catQuest: CatQuestId = 'noise';
  catQuestClaimed = false;
  fishFed = 0;
  /** 本波悬赏代价锁 */
  popLock = 0;
  tempLocked = false;
  healNerf = false;

  freeSpins = 0;
  paidSpins = 0;
  stageIndex = 0;
  stageSpins = 0;
  nudgesLeft = 1;
  nudgesUsedThisWave = 0;
  tomeCharge = 0;
  overdriveSpins = 0;
  spinCount = 0;
  paidSpinCount = 0;
  batch: 1 | 2 | 3 = 1;

  bossPair: BossPair;
  phase: 'prep' | 'battle' | 'over' = 'prep';
  ending: string | null = null;
  killsThisWave = 0;
  totalThisWave = 0;
  pendingBonusGold = 0;
  wavesCleared = 0;
  shopItems: ShopItem[] = [];
  removedSymbols = new Set<SymbolId>();
  removalUsed = false;
  usedRevives = 0;
  battle: Battle | null = null;
  lastWaveReport: WaveReport | null = null;
  lastQuality: Quality = 'normal';
  petClicks = 0;
  petRewarded = false;
  bestQuality: Quality = 'normal';
  tempIndex: 0 | 1 | 2 = 1;
  hallucination = 0;

  /** 工作流悬赏 */
  bountyChoices: BountyId[] = [];
  activeBounty: BountyId | null = null;
  lastBountyResult: { name: string; reward: string } | null = null;


  /** 微调与棱彩 */
  pendingFineTune: number | null = null;
  rateBuff: RateBuff = { spins: 0 };
  devoursThisWave = 0;
  bountyAtkBuff = 0;
  apexAwakened: ApexLineId[] = [];
  /** 悬赏令产出的万能牌（上限 3 张），备战期可装填到下一抽中心格。 */
  wildCards = 0;
  armedWild = false;
  wildCap = 3;

  private nextUid = 1;
  private prepCheckpoint: RunSnapshot | null = null;
  private prepDirty = false;
  private stagedSpin: { results: RunSpinResult[]; postState: RunSnapshot } | null = null;
  private stagedNudge: { result: RunNudgeResult; postState: RunSnapshot } | null = null;

  constructor(seed = Date.now() >>> 0) {
    this.rng = mulberry32(seed);
    this.codex = new Codex();
    this.slot = new SlotMachine(this.rng);
    this.bossPair = rollBossPair(this.rng);
    this.recomputeMods();
    this.rollShop();
    this.rollBounties();
    this.catQuest = (['fish', 'marks'] as const)[randInt(this.rng, 2)];
    this.freeSpins = this.waveFreeSpins();
    this.savePrepCheckpoint();
  }

  captureSnapshot(): RunSnapshot {
    return {
      rngState: this.rng.getState(),
      slotGrid: this.slot.lastGrid ? this.slot.lastGrid.map((r) => r.slice()) : null,
      slotPlan: this.slot.lastPlan
        ? {
            ...this.slot.lastPlan,
            grid: this.slot.lastPlan.grid.map((r) => r.slice()),
            wins: this.slot.lastPlan.wins.map((w) => ({
              ...w,
              cells: w.cells.map(([r, c]) => [r, c] as [number, number]),
            })),
          }
        : null,
      wave: this.wave,
      gold: this.gold,
      gems: this.gems,
      hp: this.hp,
      maxHp: this.maxHp,
      units: this.units.map((u) => ({
        ...u,
        marks: [...u.marks],
        pos: { ...u.pos },
      })),
      bag: this.bag.map((b) => ({ ...b })),
      mods: { ...this.mods },
      lineStats: Object.fromEntries(Object.entries(this.lineStats).map(([k, v]) => [k, { ...v }])),
      catQuest: this.catQuest,
      catQuestClaimed: this.catQuestClaimed,
      fishFed: this.fishFed,
      popLock: this.popLock,
      tempLocked: this.tempLocked,
      healNerf: this.healNerf,
      freeSpins: this.freeSpins,
      paidSpins: this.paidSpins,
      stageIndex: this.stageIndex,
      stageSpins: this.stageSpins,
      nudgesLeft: this.nudgesLeft,
      nudgesUsedThisWave: this.nudgesUsedThisWave,
      tomeCharge: this.tomeCharge,
      overdriveSpins: this.overdriveSpins,
      spinCount: this.spinCount,
      paidSpinCount: this.paidSpinCount,
      batch: this.batch,
      phase: this.phase,
      ending: this.ending,
      killsThisWave: this.killsThisWave,
      totalThisWave: this.totalThisWave,
      pendingBonusGold: this.pendingBonusGold,
      wavesCleared: this.wavesCleared,
      shopItems: this.shopItems.map((s) => ({ ...s, price: { ...s.price } })),
      removedSymbols: [...this.removedSymbols],
      removalUsed: this.removalUsed,
      usedRevives: this.usedRevives,
      lastQuality: this.lastQuality,
      petClicks: this.petClicks,
      petRewarded: this.petRewarded,
      bestQuality: this.bestQuality,
      tempIndex: this.tempIndex,
      hallucination: this.hallucination,
      bountyChoices: [...this.bountyChoices],
      activeBounty: this.activeBounty,
      lastBountyResult: this.lastBountyResult ? { ...this.lastBountyResult } : null,
      pendingFineTune: this.pendingFineTune,
      rateBuff: { ...this.rateBuff },
      devoursThisWave: this.devoursThisWave,
      bountyAtkBuff: this.bountyAtkBuff,
      apexAwakened: [...this.apexAwakened],
      nextUid: this.nextUid,
      wildCards: this.wildCards,
      armedWild: this.armedWild,
      pipes: this.pipes.map((p) => ({ ...p })),
    };
  }

  private applySnapshot(snap: RunSnapshot): void {
    this.rng.setState(snap.rngState);
    this.slot.lastGrid = snap.slotGrid ? snap.slotGrid.map((r) => r.slice()) : null;
    this.slot.lastPlan = snap.slotPlan
      ? {
          ...snap.slotPlan,
          grid: snap.slotPlan.grid.map((r) => r.slice()),
          wins: snap.slotPlan.wins.map((w) => ({
            ...w,
            cells: w.cells.map(([r, c]) => [r, c] as [number, number]),
          })),
        }
      : null;
    this.wave = snap.wave;
    this.gold = snap.gold;
    this.gems = snap.gems;
    this.hp = snap.hp;
    this.maxHp = snap.maxHp;
    this.units = snap.units.map((u) => ({
      ...u,
      marks: [...u.marks],
      pos: { ...u.pos },
    }));
    this.bag = snap.bag.map((b) => ({ ...b }));
    this.mods = { ...snap.mods };
    this.lineStats = Object.fromEntries(Object.entries(snap.lineStats).map(([k, v]) => [k, { ...v }]));
    this.catQuest = snap.catQuest;
    this.catQuestClaimed = snap.catQuestClaimed;
    this.fishFed = snap.fishFed;
    this.popLock = snap.popLock;
    this.tempLocked = snap.tempLocked;
    this.healNerf = snap.healNerf;
    this.freeSpins = snap.freeSpins;
    this.paidSpins = snap.paidSpins;
    this.stageIndex = snap.stageIndex;
    this.stageSpins = snap.stageSpins;
    this.nudgesLeft = snap.nudgesLeft;
    this.nudgesUsedThisWave = snap.nudgesUsedThisWave;
    this.tomeCharge = snap.tomeCharge;
    this.overdriveSpins = snap.overdriveSpins;
    this.spinCount = snap.spinCount;
    this.paidSpinCount = snap.paidSpinCount;
    this.batch = snap.batch;
    this.phase = snap.phase;
    this.ending = snap.ending;
    this.killsThisWave = snap.killsThisWave;
    this.totalThisWave = snap.totalThisWave;
    this.pendingBonusGold = snap.pendingBonusGold;
    this.wavesCleared = snap.wavesCleared;
    this.shopItems = snap.shopItems.map((s) => ({ ...s, price: { ...s.price } }));
    this.removedSymbols = new Set(snap.removedSymbols);
    this.removalUsed = snap.removalUsed;
    this.usedRevives = snap.usedRevives;
    this.lastQuality = snap.lastQuality;
    this.petClicks = snap.petClicks;
    this.petRewarded = snap.petRewarded;
    this.bestQuality = snap.bestQuality;
    this.tempIndex = snap.tempIndex;
    this.hallucination = snap.hallucination;
    this.bountyChoices = [...snap.bountyChoices];
    this.activeBounty = snap.activeBounty;
    this.lastBountyResult = snap.lastBountyResult ? { ...snap.lastBountyResult } : null;
    this.pendingFineTune = snap.pendingFineTune;
    this.rateBuff = { ...snap.rateBuff };
    this.devoursThisWave = snap.devoursThisWave;
    this.bountyAtkBuff = snap.bountyAtkBuff;
    this.apexAwakened = [...snap.apexAwakened];
    this.nextUid = snap.nextUid;
    this.wildCards = snap.wildCards;
    this.armedWild = snap.armedWild;
    this.pipes = snap.pipes.map((p) => ({ ...p }));
  }

  hasPrepChanges(): boolean {
    return this.phase === 'prep' && this.prepDirty;
  }

  private markPrepDirty(): void {
    if (this.phase === 'prep') this.prepDirty = true;
  }

  savePrepCheckpoint(): void {
    if (this.phase === 'prep') {
      this.prepCheckpoint = this.captureSnapshot();
      this.prepDirty = false;
    }
  }

  restartPrep(): boolean {
    if (this.phase !== 'prep' || !this.prepCheckpoint) return false;
    this.stagedSpin = null;
    this.stagedNudge = null;
    this.battle = null;
    this.applySnapshot(this.prepCheckpoint);
    this.prepDirty = false;
    return true;
  }

  // ── 温度 / 运行模式（只影响战斗，不改爆率） ─────────────────
  get temp(): TempPreset {
    return TEMPS[this.tempIndex];
  }

  get isHeat(): boolean {
    return this.tempIndex === 2;
  }

  get isCalm(): boolean {
    return this.tempIndex === 0;
  }

  get hallucinationOverload(): boolean {
    return this.hallucination > HALLU_OVERLOAD;
  }

  setTemp(index: number): void {
    if (this.tempLocked && this.phase !== 'over') return;
    this.tempIndex = Math.max(0, Math.min(2, Math.round(index))) as 0 | 1 | 2;
  }

  addHallucination(amount: number): void {
    this.hallucination = Math.max(0, Math.min(100, this.hallucination + amount));
  }

  tickHallucination(dt: number): void {
    if (this.phase === 'over') return;
    const ragOnField = this.fieldUnits().some((u) => u.lineId === 'rag');
    if (ragOnField) this.hallucination = Math.max(0, this.hallucination - 1.2 * dt);
  }

  private rollHallucinated(): boolean {
    return this.isHeat && this.rng() < HALLU_UNIT_CHANCE;
  }

  // ── 容量与修正 ──────────────────────────────────────────────
  get popCap(): number {
    const base = 5 + Math.floor(this.mods.popBonus);
    return this.popLock > 0 ? Math.min(base, this.popLock) : base;
  }

  get bagCap(): number {
    return 8;
  }

  hasItem(id: string): boolean {
    return this.bag.some((b) => b.itemId === id);
  }

  fieldUnits(): Unit[] {
    return this.units;
  }

  fieldCount(): number {
    return this.units.length;
  }

  /** 备战期超编：允许 < 12 人站立，但开战前必须压回 popCap。 */
  isOverCap(): boolean {
    return this.fieldCount() > this.popCap;
  }

  /** MCP 工作流管道（上游 → 下游）。 */
  pipes: PipeLink[] = [];

  get maxPipes(): number {
    return this.wave > 5 ? 3 : 2;
  }

  pipeRole(uid: number): UnitLineDef | null {
    const u = this.units.find((x) => x.uid === uid);
    return u ? UNIT_LINE_BY_ID[u.lineId] : null;
  }

  addPipe(fromUid: number, toUid: number): { ok: boolean; reason?: string } {
    if (this.phase !== 'prep') return { ok: false, reason: '仅备战期可连线' };
    if (fromUid === toUid) return { ok: false, reason: '不能连接自己' };
    const from = this.units.find((u) => u.uid === fromUid);
    const to = this.units.find((u) => u.uid === toUid);
    if (!from || !to) return { ok: false, reason: '目标单位不存在' };
    if (this.pipes.length >= this.maxPipes) return { ok: false, reason: `管道上限 ${this.maxPipes} 条` };
    if (this.pipes.some((p) => p.fromUid === fromUid && p.toUid === toUid)) {
      return { ok: false, reason: '这条管道已存在' };
    }
    if (this.pipes.some((p) => p.fromUid === toUid && p.toUid === fromUid)) {
      return { ok: false, reason: '不能形成直接双向死循环' };
    }
    if (this.pipes.some((p) => p.fromUid === fromUid)) return { ok: false, reason: '每名单位只能有 1 条下游管道' };
    if (this.pipes.some((p) => p.toUid === toUid)) return { ok: false, reason: '每名单位只能有 1 条上游管道' };
    this.pipes.push({ fromUid, toUid });
    this.markPrepDirty();
    return { ok: true };
  }

  removePipe(index: number): boolean {
    if (index < 0 || index >= this.pipes.length) return false;
    this.pipes.splice(index, 1);
    this.markPrepDirty();
    return true;
  }

  clearPipes(): void {
    if (this.pipes.length === 0) return;
    this.pipes = [];
    this.markPrepDirty();
  }

  /** 三级串联 A → B → C 的终端节点（C）获得终端汇总加成。 */
  pipeTerminal(uid: number): boolean {
    const incoming = this.pipes.find((p) => p.toUid === uid);
    if (!incoming) return false;
    const incomingFrom = this.pipes.find((p) => p.toUid === incoming.fromUid);
    return !!incomingFrom;
  }

  /** 低阶 Subagent 拖入算力回收槽：按星级返还 Token。 */
  recycleUnit(uid: number): { ok: boolean; gold: number } {
    const unit = this.units.find((u) => u.uid === uid);
    if (!unit) return { ok: false, gold: 0 };
    const gold = unit.star >= 3 ? 260 : unit.star === 2 ? 120 : 50;
    this.removeUnit(uid);
    this.gold += gold;
    this.markPrepDirty();
    return { ok: true, gold };
  }

  setArmedWild(on: boolean): void {
    this.armedWild = on;
    this.markPrepDirty();
  }

  addWildCards(n: number): void {
    this.wildCards = clamp(this.wildCards + n, 0, this.wildCap);
  }

  recomputeMods(): void {
    const previous = this.mods;
    const prevMaxBonus = previous.maxHpBonus;
    const next = emptyMods();
    for (const entry of this.bag) {
      const def = ITEM_BY_ID[entry.itemId];
      if (!def) continue;
      for (const key of Object.keys(def.mods) as (keyof Modifiers)[]) {
        next[key] += (def.mods[key] ?? 0) * entry.level;
      }
    }
    this.mods = next;
    const delta = next.maxHpBonus - prevMaxBonus;
    if (delta !== 0) {
      this.maxHp += delta;
      this.hp = Math.min(this.maxHp, this.hp + delta);
    }
  }

  waveFreeSpins(): number {
    return this.hasItem('godel_wedge') ? 1 : 0;
  }

  /** 当前单次采样单价（未含并发费用倍率）。 */
  unitSpinCost(): number {
    return stageSpinCost(this.stageIndex, this.stageSpins, this.mods.spinDiscount);
  }

  concurrentMode(): { mult: number; costMult: number } {
    return CONCURRENT_MODES[Math.max(0, Math.min(2, this.batch - 1))];
  }

  spinCostPreview(): { free: boolean; cost: number; unitCost: number; costMult: number; resultMult: number } {
    const mode = this.concurrentMode();
    const unitCost = this.unitSpinCost();
    if (this.overdriveSpins > 0 || this.freeSpins > 0) {
      return { free: true, cost: 0, unitCost: 0, costMult: mode.costMult, resultMult: mode.mult };
    }
    return { free: false, cost: unitCost * mode.costMult, unitCost, costMult: mode.costMult, resultMult: mode.mult };
  }

  rates(): QualityRates {
    return qualityRates(this.mods, this.overdriveSpins > 0, this.rateBuff);
  }

  wavesToBoss(): number {
    if (this.wave <= 5) return 5 - this.wave;
    return 10 - this.wave;
  }

  act(): 1 | 2 | 3 {
    return actForWave(this.wave);
  }

  setBatch(n: number): void {
    this.batch = (n === 2 ? 2 : n === 3 ? 3 : 1) as 1 | 2 | 3;
  }

  // ── 工作流悬赏 ──────────────────────────────────────────────
  rollBounties(): void {
    const pool = BOUNTIES.filter((b) => b.id !== 'bossrush' || this.isBossWave());
    const picked: BountyId[] = [];
    const copy = [...pool];
    while (picked.length < 3 && copy.length > 0) {
      picked.push(copy.splice(randInt(this.rng, copy.length), 1)[0].id);
    }
    this.bountyChoices = picked;
    this.activeBounty = null;
  }

  bountyDef(id: BountyId): BountyDef {
    return BOUNTIES.find((b) => b.id === id) ?? BOUNTIES[0];
  }

  acceptBounty(id: BountyId): boolean {
    if (this.phase !== 'prep' || this.activeBounty) return false;
    if (!this.bountyChoices.includes(id)) return false;
    switch (id) {
      case 'sla':
        if (this.gold < 80) return false;
        this.gold -= 80;
        break;
      case 'multiclass':
        this.popLock = 3;
        break;
      case 'overclock':
        this.tempIndex = 2;
        this.tempLocked = true;
        break;
      case 'pipeline':
        this.healNerf = true;
        break;
      case 'devour2':
        if (this.devoursThisWave < 1) return false;
        break;
      case 'noNudge':
        if (this.nudgesUsedThisWave > 0) return false;
        this.nudgesLeft = 0;
        break;
      case 'wild2':
        if (this.pipes.length < 2 || !this.units.some((u) => this.pipeTerminal(u.uid))) return false;
        break;
      case 'bossrush':
        if (!this.isBossWave()) return false;
        break;
      default:
        break;
    }
    this.activeBounty = id;
    this.markPrepDirty();
    return true;
  }

  /** 备战期阵型连线预览（前后端流水线）。 */
  pipelineFormationOk(): boolean {
    const field = this.fieldUnits();
    const back = field.filter((u) => u.range > 0.1 && u.pos.x < 0.28).length;
    const front = field.filter((u) => u.range <= 0.1 && u.pos.x >= 0.34).length;
    return back >= 2 && front >= 1;
  }

  // ── 召唤 ────────────────────────────────────────────────────
  private makeUnit(lineId: UnitLineId, quality: Quality, hallucinated = false): Unit {
    const line = UNIT_LINE_BY_ID[lineId];
    const mult = QUALITY_MULT[quality] * (hallucinated ? HALLU_UNIT_MULT : 1);
    return {
      uid: this.nextUid++,
      lineId,
      quality,
      star: 1,
      maxHp: Math.round(line.hp * mult),
      atk: Math.round(line.atk * mult * 10) / 10,
      range: line.range,
      speed: line.speed,
      interval: line.interval,
      maxEnergy: line.maxEnergy,
      startEnergy: line.startEnergy,
      marks: [],
      pos: { x: 0.7, y: 0.7 },
      damage: 0,
      kills: 0,
      absorbHp: 0,
      absorbAtk: 0,
      devourCount: 0,
      hallucinated,
    };
  }

  private autoSpot(): { x: number; y: number } {
    const taken = this.fieldUnits().map((u) => u.pos);
    for (const spot of AUTO_SPOTS) {
      if (!taken.some((p) => Math.hypot(p.x - spot.x, p.y - spot.y) < 0.06)) return { ...spot };
    }
    return { x: 0.5 + this.rng() * 0.4, y: 0.5 + this.rng() * 0.4 };
  }

  placeSummon(lineId: UnitLineId, quality: Quality, hallucinated = false): SummonSpot {
    this.codex.seeUnit(lineId);
    const stat = this.lineStats[lineId] ?? { summons: 0, bestStar: 1, damage: 0 };
    stat.summons += 1;
    stat.bestStar = Math.max(stat.bestStar, 1);
    this.lineStats[lineId] = stat;
    const rank = ['normal', 'rare', 'epic', 'legendary', 'prismatic'].indexOf(quality);
    const bestRank = ['normal', 'rare', 'epic', 'legendary', 'prismatic'].indexOf(this.bestQuality);
    if (rank > bestRank) this.bestQuality = quality;
    this.lastQuality = quality;
    if (isApexLine(lineId) && !this.apexAwakened.includes(lineId)) this.apexAwakened.push(lineId);
    if (this.units.length < PREP_FIELD_CAP) {
      const unit = this.makeUnit(lineId, quality, hallucinated);
      unit.pos = this.autoSpot();
      this.units.push(unit);
      return { lineId, quality, cell: [1, 1], target: unit.pos, unit };
    }
    this.gold += 25;
    return { lineId, quality, cell: [1, 1], target: { x: 0.72, y: 0.72 }, unit: null };
  }

  setPos(uid: number, x: number, y: number): void {
    const unit = this.units.find((u) => u.uid === uid);
    if (!unit) return;
    const next = { x: clamp(x, 0.08, 0.94), y: clamp(y, 0.44, 0.92) };
    if (Math.abs(next.x - unit.pos.x) < 0.0005 && Math.abs(next.y - unit.pos.y) < 0.0005) return;
    unit.pos = next;
    this.markPrepDirty();
  }

  /** 无副作用的升星/吞并预览，供拖拽悬停预示卡使用。 */
  previewMerge(targetUid: number, sourceUid: number): MergePreview | null {
    if (targetUid === sourceUid) return null;
    const target = this.units.find((u) => u.uid === targetUid);
    const source = this.units.find((u) => u.uid === sourceUid);
    if (!target || !source) return null;
    if (target.devourCount >= 5) return null;
    const targetLine = UNIT_LINE_BY_ID[target.lineId];
    const sourceLine = UNIT_LINE_BY_ID[source.lineId];
    const atkBefore = Math.round(target.atk * 10) / 10;
    if (target.lineId === source.lineId && target.quality === source.quality && target.star < 3) {
      const baseTurn = !isApexLine(target.lineId) && target.star + 1 === 2 && !target.branch;
      return {
        kind: 'star',
        targetUid,
        sourceUid,
        targetName: targetLine.name,
        sourceName: sourceLine.name,
        targetStar: target.star,
        nextStar: target.star + 1,
        hpBefore: target.maxHp,
        hpAfter: Math.round(target.maxHp * STAR_MULT),
        atkBefore,
        atkAfter: Math.round(target.atk * STAR_MULT * 10) / 10,
        markInherited: false,
        markRepeated: false,
        markFull: false,
        markCap: 3 + Math.floor(this.mods.markCapBonus),
        markCount: target.marks.length,
        washed: false,
        gold: 0,
        gems: 0,
        refund: false,
        fineTune: baseTurn,
      };
    }
    const ratio = Math.min(0.5, 0.25 + this.mods.devourRatio);
    const growth = 1 + this.mods.devourGrowth;
    const hpGain = source.maxHp * ratio * growth;
    const atkGain = source.atk * ratio * growth;
    const cap = 3 + Math.floor(this.mods.markCapBonus);
    const sourceMark = sourceLine.mark;
    const repeated = target.marks.includes(sourceMark);
    const full = target.marks.length >= cap;
    const inherits = !repeated && !full;
    return {
      kind: 'devour',
      targetUid,
      sourceUid,
      targetName: targetLine.name,
      sourceName: sourceLine.name,
      targetStar: target.star,
      nextStar: target.star,
      hpBefore: target.maxHp,
      hpAfter: Math.round(target.maxHp + hpGain + source.maxHp * this.mods.devourHeal),
      atkBefore,
      atkAfter: Math.round((target.atk + atkGain) * 10) / 10,
      markId: sourceMark,
      markName: MARKS[sourceMark].name,
      markDesc: MARKS[sourceMark].desc,
      markInherited: inherits,
      markRepeated: repeated,
      markFull: !repeated && full,
      markCap: cap,
      markCount: target.marks.length,
      washed: source.hallucinated,
      gold: this.mods.goldPerDevour,
      gems: this.mods.gemPerDevour,
      refund: false,
      fineTune: false,
    };
  }

  tryMerge(targetUid: number, sourceUid: number): MergeResult | null {
    if (targetUid === sourceUid) return null;
    const target = this.units.find((u) => u.uid === targetUid);
    const source = this.units.find((u) => u.uid === sourceUid);
    if (!target || !source) return null;
    if (target.devourCount >= 5) return null;
    this.markPrepDirty();
    const line = UNIT_LINE_BY_ID[target.lineId];
    if (target.lineId === source.lineId && target.quality === source.quality && target.star < 3) {
      target.star += 1;
      {
        const st = this.lineStats[target.lineId] ?? { summons: 1, bestStar: 1, damage: 0 };
        st.bestStar = Math.max(st.bestStar, target.star);
        this.lineStats[target.lineId] = st;
      }
      target.maxHp = Math.round(target.maxHp * STAR_MULT);
      target.atk = Math.round(target.atk * STAR_MULT * 10) / 10;
      target.absorbHp = Math.round(target.absorbHp * STAR_MULT);
      target.absorbAtk = Math.round(target.absorbAtk * STAR_MULT * 10) / 10;
      this.removeUnit(source.uid);
      let fineTune = false;
      if (target.star === 2 && !isApexLine(target.lineId) && !target.branch) {
        this.pendingFineTune = target.uid;
        fineTune = true;
      }
      return { kind: 'star', targetName: line.name, star: target.star, gold: 0, gems: 0, washed: false, fineTune };
    }
    const ratio = Math.min(0.5, 0.25 + this.mods.devourRatio);
    const growth = 1 + this.mods.devourGrowth;
    const hpGain = source.maxHp * ratio * growth;
    const atkGain = source.atk * ratio * growth;
    target.maxHp = Math.round(target.maxHp + hpGain + source.maxHp * this.mods.devourHeal);
    target.atk = Math.round((target.atk + atkGain) * 10) / 10;
    target.absorbHp += Math.round(hpGain);
    target.absorbAtk += Math.round(atkGain * 10) / 10;
    target.devourCount += 1;
    const cap = 3 + Math.floor(this.mods.markCapBonus);
    const sourceMark = UNIT_LINE_BY_ID[source.lineId].mark;
    let inherited: MarkId | undefined;
    if (!target.marks.includes(sourceMark) && target.marks.length < cap) {
      target.marks.push(sourceMark);
      inherited = sourceMark;
    }
    const gold = this.mods.goldPerDevour;
    const gems = this.mods.gemPerDevour;
    this.gold += gold;
    this.gems += gems;
    const washed = source.hallucinated;
    this.devoursThisWave += 1;
    this.removeUnit(source.uid);
    return { kind: 'devour', targetName: line.name, mark: inherited, gold, gems, washed, refund: false };
  }

  applyFineTune(uid: number, branch: 'A' | 'B'): boolean {
    const unit = this.units.find((u) => u.uid === uid);
    if (!unit || unit.branch || isApexLine(unit.lineId)) return false;
    unit.branch = branch;
    this.pendingFineTune = null;
    this.markPrepDirty();
    return true;
  }

  fineTuneBranches(lineId: UnitLineId): { A: { name: string; desc: string; skill: string }; B: { name: string; desc: string; skill: string } } | null {
    if (isApexLine(lineId)) return null;
    return FINE_TUNE[lineId];
  }

  private removeUnit(uid: number): void {
    this.units = this.units.filter((u) => u.uid !== uid);
    this.pipes = this.pipes.filter((p) => p.fromUid !== uid && p.toUid !== uid);
  }

  markLabel(mark: MarkId): string {
    return MARKS[mark].name;
  }

  // ── 抽奖 ────────────────────────────────────────────────────
  beginSpinBatch(): { results: RunSpinResult[]; partial: boolean } | null {
    if (this.phase !== 'prep' || this.stagedSpin) return null;
    const preState = this.captureSnapshot();
    const r = this.spin();
    if (!r) {
      this.applySnapshot(preState);
      return null;
    }
    const postState = this.captureSnapshot();
    this.applySnapshot(preState);
    this.stagedSpin = { results: [r], postState };
    return { results: [r], partial: false };
  }

  commitStagedSpin(): RunSpinResult[] | null {
    if (!this.stagedSpin) return null;
    const { results, postState } = this.stagedSpin;
    this.stagedSpin = null;
    this.applySnapshot(postState);
    this.markPrepDirty();
    return results;
  }

  beginNudge(col: number): RunNudgeResult | null {
    if (this.phase !== 'prep' || this.nudgesLeft <= 0 || this.stagedNudge || this.stagedSpin) return null;
    const preState = this.captureSnapshot();
    const result = this.nudge(col);
    if (!result) {
      this.applySnapshot(preState);
      return null;
    }
    const postState = this.captureSnapshot();
    this.applySnapshot(preState);
    this.stagedNudge = { result, postState };
    return result;
  }

  commitStagedNudge(): RunNudgeResult | null {
    if (!this.stagedNudge) return null;
    const { result, postState } = this.stagedNudge;
    this.stagedNudge = null;
    this.applySnapshot(postState);
    this.markPrepDirty();
    return result;
  }

  spin(): RunSpinResult | null {
    if (this.phase !== 'prep') return null;
    const mode = this.concurrentMode();
    let free = false;
    let overdriveUsed = false;
    let cost = 0;
    if (this.overdriveSpins > 0) {
      this.overdriveSpins -= 1;
      free = true;
      overdriveUsed = true;
    } else if (this.freeSpins > 0) {
      this.freeSpins -= 1;
      free = true;
    } else {
      // 并发采样：费用×costMult，但只计 1 次阶段抽数与 1 层概率 Buff
      cost = this.unitSpinCost() * mode.costMult;
      if (this.gold < cost) return null;
      this.gold -= cost;
      this.paidSpins += 1;
      this.paidSpinCount += 1;
      this.stageSpins += 1;
    }

    if (this.isHeat) this.addHallucination(HEAT_HALLU_GAIN);
    else if (this.isCalm) this.addHallucination(-CALM_HALLU_REDUCE);

    const nextUnitCost = stageSpinCost(this.stageIndex, this.stageSpins, this.mods.spinDiscount) * mode.costMult;
    const emptyRoster = this.fieldCount() === 0;
    const forceAtLeastOneUnit = emptyRoster && (free || this.gold < nextUnitCost);
    const buff = this.rateBuff.spins > 0 ? this.rateBuff : undefined;
    const centerWild = this.armedWild && this.wildCards > 0;
    const plan = this.slot.generate({
      removed: this.removedSymbols,
      mods: this.mods,
      overdrive: overdriveUsed,
      buff,
      centerWild,
      forceAtLeastOneUnit,
    });
    if (centerWild) {
      this.wildCards -= 1;
      this.armedWild = false;
    }
    if (this.rateBuff.spins > 0) {
      this.rateBuff.spins -= 1;
      if (this.rateBuff.spins <= 0) this.rateBuff = { spins: 0 };
    }
    const mult = mode.mult;
    const rewards = plannedRewards(plan, this.mods);
    const goldGain = rewards.gold * mult;
    const gemGain = rewards.gems * mult;
    this.gold += goldGain;
    this.gems += gemGain;
    const tomeTriples = plan.wins.filter((w) => w.kind === 'tome').length;
    const triggered = tomeTriples > 0 ? this.chargeTome(5 * tomeTriples) : false;
    this.spinCount += 1;

    const baseSummons: RunSpinResult['summons'] = [];
    const pushSummon = (lineId: UnitLineId, quality: Quality, cell: [number, number] = [1, 0]): void => {
      baseSummons.push({
        lineId,
        quality,
        cell,
        hallucinated: quality !== 'prismatic' && this.rollHallucinated(),
      });
    };
    for (const win of plan.wins) {
      if (win.kind !== 'unit' || !win.lineId) continue;
      if (plan.nineSame) continue;
      pushSummon(win.lineId, win.quality ?? SYMBOL_BY_ID[win.symbol]?.tier ?? 'normal', win.cells[1]);
    }
    if (plan.nineSame) pushSummon('rsi', 'prismatic');
    if (plan.jokerEgg) {
      const pool = BASE_UNIT_LINES.filter((l) => l.tier === 'legendary');
      const line = pool.length > 0 ? pool[randInt(this.rng, pool.length)] : BASE_UNIT_LINES[0];
      pushSummon(line.id, this.rng() < 0.3 ? 'prismatic' : 'legendary');
      this.codex.unlockEgg('prompt_rainbow');
    }

    // 并发结果倍率：完全同名同品质的召唤体 ×mult（可直接合成 ★2）
    const summons: RunSpinResult['summons'] = [];
    for (const s of baseSummons) {
      for (let i = 0; i < mult; i++) summons.push({ ...s, cell: [s.cell[0], s.cell[1]] as [number, number] });
    }

    const outcome: SpinOutcome = {
      free,
      cost,
      plan,
      overdriveSpin: overdriveUsed,
      reward: {
        gold: goldGain,
        gems: gemGain,
        tome: 0,
        summons: summons.map((s) => ({
          lineId: s.lineId,
          quality: s.quality,
          hallucinated: s.hallucinated,
        })),
        overdrive: triggered,
        jackpot: plan.jackpot,
        jokerEgg: plan.jokerEgg,
        goldenEgg: false,
      },
    };
    return { outcome, summons, overdriveTriggered: triggered, apex: plan.apex };
  }

  chargeTome(amount: number): boolean {
    if (amount <= 0) return false;
    this.tomeCharge += amount;
    let triggered = false;
    while (this.tomeCharge >= 5) {
      this.tomeCharge -= 5;
      this.overdriveSpins += 3;
      triggered = true;
    }
    return triggered;
  }

  nudge(col: number): RunNudgeResult | null {
    if (this.phase !== 'prep' || this.nudgesLeft <= 0) return null;
    const buff = this.rateBuff.spins > 0 ? this.rateBuff : undefined;
    const res = this.slot.nudge(col, this.mods, this.overdriveSpins > 0, buff);
    if (!res) return null;
    this.nudgesLeft -= 1;
    this.nudgesUsedThisWave += 1;
    if (this.rateBuff.spins > 0) {
      this.rateBuff.spins -= 1;
      if (this.rateBuff.spins <= 0) this.rateBuff = { spins: 0 };
    }
    this.gold += res.awards.gold;
    this.gems += res.awards.gems;
    const summons: RunNudgeResult['summons'] = [];
    const pushSummon = (lineId: UnitLineId, quality: Quality, cell: [number, number] = [1, 0]): void => {
      summons.push({
        lineId,
        quality,
        cell,
        hallucinated: quality !== 'prismatic' && this.rollHallucinated(),
      });
    };
    let apex: ApexLineId | null = null;
    for (const win of res.awards.wins) {
      if (win.kind !== 'unit' || !win.lineId) continue;
      pushSummon(win.lineId, win.quality ?? SYMBOL_BY_ID[win.symbol]?.tier ?? 'normal', win.cells[1]);
      if (win.quality === 'prismatic' && (win.lineId === 'rsi' || win.lineId === 'pnp' || win.lineId === 'turing')) {
        apex = win.lineId;
      }
    }
    if (res.awards.jokerEgg) {
      const pool = BASE_UNIT_LINES.filter((l) => l.tier === 'legendary');
      const line = pool.length > 0 ? pool[randInt(this.rng, pool.length)] : BASE_UNIT_LINES[0];
      pushSummon(line.id, 'legendary');
      this.codex.unlockEgg('prompt_rainbow');
    }
    const tomeTriples = res.awards.tome;
    const triggered = tomeTriples > 0 ? this.chargeTome(5 * tomeTriples) : false;
    return {
      grid: res.grid,
      wins: res.awards.wins,
      winCount: res.awards.wins.length,
      summons,
      overdriveTriggered: triggered,
      jackpot: res.awards.jackpot,
      apex,
    };
  }

  // ── 商店 ────────────────────────────────────────────────────
  rollShop(): void {
    const qualityWeight: Record<Q, number> = {
      normal: 14,
      rare: 9,
      epic: 5,
      legendary: 2,
      prismatic: 0.35,
    };
    const picked: ItemDef[] = [];
    const pool = [...SHOP_ITEM_POOL];
    let guard = 0;
    while (picked.length < 3 && guard++ < 60) {
      const def = pickWeighted(
        this.rng,
        pool.map((p) => ({ value: p, weight: qualityWeight[p.quality] })),
      );
      if (picked.some((p) => p.id === def.id)) continue;
      picked.push(def);
    }
    this.shopItems = picked.map((def) => {
      let price = { ...def.price };
      if (def.quality !== 'prismatic' && this.rng() < 0.3) {
        price =
          def.price.kind === 'gem'
            ? { kind: 'gold', amount: def.price.amount * 35 }
            : { kind: 'gem', amount: Math.max(1, Math.round(def.price.amount / 40)) };
      }
      return { itemId: def.id, price, sold: false };
    });
    void ITEMS;
  }

  rerollCost(): number {
    return Math.max(0, 2 - Math.floor(this.mods.rerollDiscount));
  }

  rerollShop(): boolean {
    const cost = this.rerollCost();
    if (this.gems < cost) return false;
    this.gems -= cost;
    this.rollShop();
    this.markPrepDirty();
    return true;
  }

  canAfford(price: { kind: 'gem' | 'gold'; amount: number }): boolean {
    return price.kind === 'gem' ? this.gems >= price.amount : this.gold >= price.amount;
  }

  addItem(itemId: string): { ok: boolean; reason?: 'full' | 'max' | 'unknown'; level?: number } {
    const def = ITEM_BY_ID[itemId];
    if (!def) return { ok: false, reason: 'unknown' };
    const existing = this.bag.find((b) => b.itemId === itemId);
    if (existing) {
      if (existing.level >= 3) return { ok: false, reason: 'max' };
      existing.level += 1;
      this.recomputeMods();
      this.codex.seeItem(itemId);
      return { ok: true, level: existing.level };
    }
    if (this.bag.length >= this.bagCap && itemId !== 'rm_medal') return { ok: false, reason: 'full' };
    this.bag.push({ itemId, level: 1 });
    this.recomputeMods();
    this.codex.seeItem(itemId);
    return { ok: true, level: 1 };
  }

  buyShopItem(index: number): { ok: boolean; item?: ItemDef; reason?: string; level?: number } {
    const entry = this.shopItems[index];
    if (!entry || entry.sold) return { ok: false, reason: '售罄' };
    if (!this.canAfford(entry.price)) return { ok: false, reason: '货币不足' };
    const def = ITEM_BY_ID[entry.itemId];
    if (!def) return { ok: false, reason: '未知商品' };
    const existing = this.bag.find((b) => b.itemId === def.id);
    if (!existing && this.bag.length >= this.bagCap) return { ok: false, reason: '背包已满' };
    if (existing && existing.level >= 3) return { ok: false, reason: '已满级' };
    if (entry.price.kind === 'gem') this.gems -= entry.price.amount;
    else this.gold -= entry.price.amount;
    entry.sold = true;
    const added = this.addItem(def.id);
    this.markPrepDirty();
    return { ok: added.ok, item: def, level: added.level, reason: added.reason };
  }

  removeCost(_sym: SymbolId): number {
    if (this.removalUsed) return 1;
    return 0;
  }

  canRemoveSymbol(sym: SymbolId): boolean {
    const def = SYMBOLS.find((s) => s.id === sym);
    if (!def || this.removedSymbols.has(sym) || sym === 'wild') return false;
    return SYMBOLS.length - this.removedSymbols.size > 8;
  }

  removeSymbol(sym: SymbolId): boolean {
    if (!this.canRemoveSymbol(sym)) return false;
    const cost = this.removeCost(sym);
    if (this.gems < cost) return false;
    this.gems -= cost;
    this.removedSymbols.add(sym);
    this.removalUsed = true;
    this.markPrepDirty();
    return true;
  }

  symbolChance(sym: SymbolId): number {
    return this.slot.probability(sym, this.removedSymbols, this.mods);
  }

  // ── 战斗 ────────────────────────────────────────────────────
  startBattle(): Battle | null {
    if (this.phase !== 'prep') return null;
    const field = this.fieldUnits();
    if (field.length === 0) return null;
    if (field.length > this.popCap) return null;
    this.phase = 'battle';
    this.killsThisWave = 0;
    this.totalThisWave = waveTotal(this.wave);
    if (this.activeBounty === 'overclock') this.addHallucination(30);
    const activeBountyDef = this.activeBounty ? this.bountyDef(this.activeBounty) : null;
    const boss = bossForWave(this.bossPair, this.wave);
    if (boss) this.codex.seeBoss(boss.id);
    for (const group of waveGroups(this.wave)) this.codex.seeMob(group.mob);
    this.battle = new Battle({
      wave: this.wave,
      units: field,
      mods: this.bountyAtkBuff > 0 ? { ...this.mods, allAtk: this.mods.allAtk + this.bountyAtkBuff } : this.mods,
      boss,
      groups: waveGroups(this.wave),
      rng: this.rng,
      hp: this.hp,
      tempIndex: this.tempIndex,
      hallucinationOverload: this.hallucinationOverload,
      pipeline: this.activeBounty === 'pipeline',
      pipes: this.pipes.map((p) => ({ ...p })),
      terminalUids: this.units.filter((u) => this.pipeTerminal(u.uid)).map((u) => u.uid),
      healNerf: this.healNerf,
      pressure: this.activeBounty === 'elite',
      bountyNote: activeBountyDef?.name,
      breakerShields: this.activeBounty === 'breaker',
    });
    return this.battle;
  }

  private checkBounty(battle: Battle | null, won: boolean): { name: string; reward: string } | null {
    if (!battle || !this.activeBounty) return null;
    const id = this.activeBounty;
    const def = this.bountyDef(id);
    if (!won) {
      // 本波失败（含复活重开）即作废悬赏，押金与代价不退
      this.activeBounty = null;
      this.bountyChoices = [];
      return null;
    }
    const field = battle.allies.filter((a) => !a.temp);
    let done = false;
    switch (id) {
      case 'pipeline': {
        const deployed = field.filter((a) => !!a.unit);
        done =
          deployed.filter((a) => a.range > 0.1 && a.unit!.pos.x < 0.28).length >= 2 &&
          deployed.filter((a) => a.range <= 0.1 && a.unit!.pos.x >= 0.34).length >= 1;
        break;
      }
      case 'elite':
        done = true;
        break;
      case 'multiclass':
        done = field.length <= 3;
        break;
      case 'overclock':
        done = this.tempIndex === 2 && battle.elapsed <= 22;
        break;
      case 'sla':
        done = battle.coreDamage === 0;
        break;
      case 'devour2':
        done = true;
        break;
      case 'solo':
        done = battle.unitDeaths === 0;
        break;
      case 'noNudge':
        done = this.nudgesUsedThisWave === 0;
        break;
      case 'flash':
        done = battle.elapsed <= 18;
        break;
      case 'wild2':
        done = this.pipes.length >= 2 && this.units.some((u) => this.pipeTerminal(u.uid));
        break;
      case 'breaker':
        done = battle.shieldsBroken >= 3;
        break;
      case 'bossrush':
        done = !!battle.boss && battle.elapsed <= 35;
        break;
    }
    this.activeBounty = null;
    this.bountyChoices = [];
    if (!done) {
      this.lastBountyResult = null;
      return null;
    }
    switch (id) {
      case 'pipeline':
        this.rateBuff = { spins: 3, legendary: 0.05, prismatic: 0.012 };
        this.addWildCards(1);
        break;
      case 'elite':
        this.gems += 2;
        this.addWildCards(1);
        break;
      case 'multiclass':
        this.addWildCards(1);
        this.rateBuff = { spins: 2, legendary: 0.06 };
        break;
      case 'overclock':
        this.bountyAtkBuff += 0.12;
        this.gold += 110;
        break;
      case 'sla':
        this.gold += 80 + 160;
        this.rateBuff = { spins: 2, minRare: true, prismatic: 0.015 };
        break;
      case 'devour2':
        this.gold += 150;
        this.gems += 1;
        this.addWildCards(1);
        break;
      case 'solo':
        this.gems += 2;
        this.addWildCards(1);
        break;
      case 'noNudge':
        this.gold += 120;
        this.addWildCards(1);
        break;
      case 'flash':
        this.gold += 140;
        this.gems += 2;
        break;
      case 'wild2':
        this.addWildCards(1);
        this.rateBuff = { spins: 3, legendary: 0.05 };
        break;
      case 'breaker':
        this.gems += 2;
        this.addWildCards(1);
        break;
      case 'bossrush':
        this.gold += 150;
        this.addWildCards(1);
        break;
    }
    this.lastBountyResult = { name: def.name, reward: def.reward };
    return this.lastBountyResult;
  }

  finishBattle(won: boolean): BattleFinish {
    const battle = this.battle;
    const clearedWave = this.wave;
    let gold = 0;
    let gems = 0;
    let revived = false;
    let report: WaveReport | null = null;
    const bounty = this.checkBounty(battle, won);
    if (battle) {
      const rows: WaveReportRow[] = battle.allies
        .filter((a) => a.unit)
        .map((a) => ({
          uid: a.id,
          lineId: a.lineId,
          quality: (a.quality as Quality) ?? 'normal',
          star: a.star,
          damage: Math.round(a.dealt),
          kills: a.kills,
        }))
        .sort((x, y) => y.damage - x.damage);
      const mvp = rows.length > 0 && rows[0].damage > 0 ? rows[0] : null;
      for (const row of rows) {
        const st = this.lineStats[row.lineId] ?? { summons: 0, bestStar: 1, damage: 0 };
        st.damage += row.damage;
        st.bestStar = Math.max(st.bestStar, row.star);
        this.lineStats[row.lineId] = st;
      }
      report = {
        waveCleared: clearedWave,
        gold: 0,
        gems: 0,
        freeSpins: this.freeSpins,
        rows,
        mvp,
        bounty,
      };
      this.hp = Math.max(0, battle.hp);
      battle.finalize();
      this.battle = null;
    }
    if (won) {
      const boss = bossForWave(this.bossPair, this.wave);
      gold = Math.round((WAVE_GOLD_BASE + clearedWave * 18 + (boss ? 95 : 0)) * (1 + this.mods.waveGold)) + this.pendingBonusGold;
      gems = 1 + (boss ? BOSS_WAVE_GEMS : 0);
      this.pendingBonusGold = 0;
      this.gold += gold;
      this.gems += gems;
      this.wavesCleared += 1;
      if (boss !== null) {
        // 击败 Boss 才进入下一阶段：底价 +50，本阶段抽数归零
        this.stageIndex += 1;
        this.stageSpins = 0;
      }
      if (this.wave >= 10) {
        this.phase = 'over';
        this.ending = '上市敲钟';
        this.codex.unlockEnding('上市敲钟');
      } else {
        this.wave += 1;
        this.phase = 'prep';
        this.freeSpins = this.waveFreeSpins();
        this.paidSpins = 0;
        this.nudgesLeft = 1 + Math.floor(this.mods.nudgeBonus);
        this.nudgesUsedThisWave = 0;
        this.devoursThisWave = 0;
        this.rollShop();
        this.rollBounties();
        if (report) {
          report.gold = gold;
          report.gems = gems;
          report.freeSpins = this.freeSpins;
          this.lastWaveReport = report;
        }
      }
    } else if (this.usedRevives < this.mods.revive) {
      this.usedRevives += 1;
      this.hp = this.maxHp;
      this.phase = 'prep';
      revived = true;
      this.devoursThisWave = 0;
    } else {
      this.phase = 'over';
      this.ending = '弹尽粮绝';
      this.codex.unlockEnding('弹尽粮绝');
    }
    this.popLock = 0;
    this.tempLocked = false;
    this.healNerf = false;
    if (this.phase === 'prep') {
      this.savePrepCheckpoint();
    }
    return { won, gold, gems, ending: this.ending, revived, bounty };
  }

  // ── 黑客猫店长小委托 & 大肥鱼 ───────────────────────────────
  catQuestReady(): boolean {
    switch (this.catQuest) {
      case 'noise':
        return this.removedSymbols.size > 0;
      case 'marks':
        return this.units.some((u) => u.marks.length >= 2);
      default:
        return this.fishFed >= 2;
    }
  }

  claimCatQuest(): { ok: boolean; reward: string } {
    if (this.catQuestClaimed) return { ok: false, reward: '本局店长谢礼已领取' };
    if (this.catQuest === 'fish') return { ok: false, reward: '投喂满 2 次后大肥鱼会自动吐宝' };
    if (!this.catQuestReady()) return { ok: false, reward: '委托条件尚未达成' };
    this.catQuestClaimed = true;
    this.markPrepDirty();
    if (this.catQuest === 'noise') {
      this.gems += 1;
      const pool = ITEMS.filter((i) => i.quality === 'normal' && i.id !== 'rm_medal' && !this.hasItem(i.id));
      if (pool.length > 0 && this.bag.length < this.bagCap) {
        const item = pool[randInt(this.rng, pool.length)];
        this.addItem(item.id);
        return { ok: true, reward: `店长谢礼：+1 晶石 +【${item.name}】` };
      }
      this.gold += 40;
      return { ok: true, reward: '店长谢礼：+1 晶石 · 背包已满折现 +40 Token' };
    }
    this.gold += this.firstUnsoldFree();
    return { ok: true, reward: '店长免单：本波第 1 件未售插件已直接入库' };
  }

  private firstUnsoldFree(): number {
    const idx = this.shopItems.findIndex((s) => !s.sold);
    if (idx < 0) {
      this.gold += 60;
      return 0;
    }
    const entry = this.shopItems[idx];
    if (this.bag.length >= this.bagCap && !this.hasItem(entry.itemId)) {
      this.shopItems[idx].sold = true;
      this.gold += 60;
      return 0;
    }
    entry.sold = true;
    this.addItem(entry.itemId);
    return 0;
  }

  feedFish(): { ok: boolean; done: boolean; reward: string } {
    if (this.catQuestClaimed) return { ok: false, done: false, reward: '大肥鱼已经吃饱打嗝了' };
    if (this.gold < 40) return { ok: false, done: false, reward: 'Token 不足 40' };
    this.gold -= 40;
    this.fishFed += 1;
    this.markPrepDirty();
    if (this.fishFed >= 2) {
      this.catQuestClaimed = true;
      this.gems += 2;
      this.addWildCards(1);
      this.codex.unlockEgg('fat_fish');
      return { ok: true, done: true, reward: '🍚 大肥鱼干掉第二碗白米饭！回赠 +2 算力晶石 +1 张 🃏 万能牌' };
    }
    return { ok: true, done: false, reward: `🍚 大肥鱼捧着大碗扒饭中…（${this.fishFed}/2）` };
  }

  // ── 彩蛋 ────────────────────────────────────────────────────
  clickPet(): { rewarded: boolean; gems: number; item: string | null } {
    this.petClicks += 1;
    this.markPrepDirty();
    if (this.petClicks >= 5 && !this.petRewarded) {
      this.petRewarded = true;
      this.gems += 3;
      this.addItem('rm_medal');
      this.codex.unlockEgg('pet_medal');
      return { rewarded: true, gems: 3, item: '摸鱼免死金牌' };
    }
    return { rewarded: false, gems: 0, item: null };
  }

  deleteDatabase(): string {
    this.phase = 'over';
    this.ending = '删库跑路';
    this.codex.unlockEnding('删库跑路');
    this.codex.unlockEgg('rm_rf');
    return '删库跑路';
  }

  qualityColor(q: Quality): string {
    return QUALITY_META[q].color;
  }

  isBossWave(): boolean {
    return isBossWave(this.wave);
  }

  /** 无尽模式接口预留：第 10 波上市敲钟后可无缝续接第 11 波起无尽挑战。 */
  enterEndlessMode(): boolean {
    if (this.phase !== 'over' || this.ending !== '上市敲钟') return false;
    this.ending = null;
    this.phase = 'prep';
    this.wave = 11;
    this.stageIndex = 2;
    this.stageSpins = 0;
    this.popLock = 0;
    this.tempLocked = false;
    this.healNerf = false;
    this.rollShop();
    this.rollBounties();
    this.savePrepCheckpoint();
    return true;
  }
}
