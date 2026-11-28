import type {
  ApexLineId,
  Modifiers,
  Quality,
  RateBuff,
  SpinPlan,
  SpinWin,
  SymbolId,
} from './types';
import type { Rng } from './rng';
import { clamp, pickWeighted, randInt } from './rng';
import {
  BASE_QUALITY_RATES,
  QUALITIES,
  SYMBOLS,
  SYMBOL_BY_ID,
} from '../data/units';

export const PAYLINES: { index: number; cells: [number, number][] }[] = [
  { index: 0, cells: [[0, 0], [0, 1], [0, 2]] },
  { index: 1, cells: [[1, 0], [1, 1], [1, 2]] },
  { index: 2, cells: [[2, 0], [2, 1], [2, 2]] },
  { index: 3, cells: [[0, 0], [1, 0], [2, 0]] },
  { index: 4, cells: [[0, 1], [1, 1], [2, 1]] },
  { index: 5, cells: [[0, 2], [1, 2], [2, 2]] },
  { index: 6, cells: [[0, 0], [1, 1], [2, 2]] },
  { index: 7, cells: [[0, 2], [1, 1], [2, 0]] },
];

export interface QualityRates {
  normal: number;
  rare: number;
  epic: number;
  legendary: number;
  prismatic: number;
}

/**
 * 品质爆率：运行模式（temperature）已彻底解耦，只受插件与工作流悬赏 Buff 影响。
 */
export function qualityRates(mods: Modifiers, overdrive = false, buff?: RateBuff): QualityRates {
  let rare = BASE_QUALITY_RATES.rare + mods.rareBonus / 100;
  let epic = BASE_QUALITY_RATES.epic + mods.epicBonus / 100;
  let legendary = BASE_QUALITY_RATES.legendary + mods.legendBonus / 100;
  let prismatic = BASE_QUALITY_RATES.prismatic + mods.prismBonus / 100;
  if (overdrive) {
    epic *= 3;
    legendary *= 3;
    prismatic *= 3;
  }
  if (buff && buff.spins > 0) {
    if (buff.legendary !== undefined) legendary = Math.max(legendary, buff.legendary);
    if (buff.prismatic !== undefined) prismatic = Math.max(prismatic, buff.prismatic);
  }
  rare = clamp(rare, 0, 0.9);
  epic = clamp(epic, 0, 0.9);
  legendary = clamp(legendary, 0, 0.9);
  prismatic = clamp(prismatic, 0, 0.15);
  const high = rare + epic + legendary + prismatic;
  if (high > 0.94) {
    const k = 0.94 / high;
    rare *= k;
    epic *= k;
    legendary *= k;
    prismatic *= k;
  }
  let normal = Math.max(0, 1 - (rare + epic + legendary + prismatic));
  if (buff && buff.spins > 0 && buff.minRare) {
    rare += normal;
    normal = 0;
  }
  return { normal, rare, epic, legendary, prismatic };
}

export function rollQuality(
  rng: Rng,
  mods: Modifiers,
  overdrive: boolean,
  buff?: RateBuff,
): Quality {
  const rates = qualityRates(mods, overdrive, buff);
  let roll = rng();
  for (const q of QUALITIES) {
    roll -= rates[q];
    if (roll <= 0) return q;
  }
  return 'normal';
}

/**
 * 纯正三连判定：一条连线只有「三个完全相同」或「两张相同 + 1 张 WILD」才算中奖；
 * 任何 A-A-B / 散落组合一律无效。
 */
export function evaluateGrid(grid: SymbolId[][]): SpinWin[] {
  const wins: SpinWin[] = [];
  for (const line of PAYLINES) {
    const ids = line.cells.map(([r, c]) => grid[r][c]);
    const nonWild = ids.filter((id) => id !== 'wild');
    let target: SymbolId | null = null;
    if (nonWild.length === 0) {
      target = 'wild';
    } else if (nonWild.length === 1) {
      target = null;
    } else if (nonWild.every((id) => id === nonWild[0])) {
      target = nonWild[0];
    }
    if (!target) continue;
    const def = SYMBOL_BY_ID[target];
    if (!def) continue;
    wins.push({
      line: line.index,
      cells: line.cells.map(([r, c]) => [r, c] as [number, number]),
      symbol: target,
      kind: def.kind,
      quality: def.tier,
      lineId: def.lineId,
    });
  }
  return wins;
}

/** 九宫同源：9 格（允许万能牌补位）全部为同一种符号。 */
export function nineSameSymbol(grid: SymbolId[][]): SymbolId | null {
  const flat = grid.flat();
  const nonWild = flat.filter((id) => id !== 'wild');
  if (nonWild.length === 0) return null;
  const first = nonWild[0];
  return nonWild.every((id) => id === first) ? first : null;
}

export function detectApex(grid: SymbolId[][], wins: SpinWin[]): ApexLineId | null {
  const same = nineSameSymbol(grid);
  if (same && SYMBOL_BY_ID[same]?.kind === 'unit') return 'rsi';
  const prism = wins.find((w) => w.kind === 'unit' && w.quality === 'prismatic' && w.lineId);
  if (prism?.lineId === 'rsi' || prism?.lineId === 'pnp' || prism?.lineId === 'turing') return prism.lineId;
  return null;
}

export interface LineAward {
  win: SpinWin;
  quality?: Quality;
}

export interface SpinAwards {
  wins: SpinWin[];
  gold: number;
  gems: number;
  tome: number;
  jackpot: boolean;
  jokerEgg: boolean;
}

/** 三连奖励严格按符号内禀品阶结算；无三连即 0 产出。 */
export function awardForPlan(grid: SymbolId[][]): SpinAwards {
  const wins = evaluateGrid(grid);
  let gold = 0;
  let gems = 0;
  let tome = 0;
  let jokerEgg = false;
  for (const win of wins) {
    if (win.kind === 'gold') gold += 165;
    else if (win.kind === 'gem') gems += 4;
    else if (win.kind === 'tome') tome += 1;
    else if (win.kind === 'joker') jokerEgg = true;
  }
  const unitWins = wins.filter((w) => w.kind === 'unit');
  const jackpot = wins.length >= 3 || grid.every((row) => row.every((id) => id === grid[0][0]));
  if (jackpot) gold += 40;
  for (const w of unitWins) {
    if (!w.quality) w.quality = SYMBOL_BY_ID[w.symbol]?.tier ?? 'normal';
  }
  return { wins, gold, gems, tome, jackpot, jokerEgg };
}

/** 并发采样档位：费用倍率与结果倍率（可在顶部配置表一键微调）。 */
export const CONCURRENT_MODES = [
  { mult: 1, costMult: 1 },
  { mult: 2, costMult: 3 },
  { mult: 3, costMult: 6 },
] as const;

/** 阶段递增计费：每阶段底价 +50，本阶段每抽满 2 次单价 +50。 */
export function stageSpinCost(stageIndex: number, stageSpins: number, discount: number): number {
  const stageBase = 150 + stageIndex * 50;
  const stepIncrease = Math.floor(stageSpins / 2) * 50;
  return Math.max(50, stageBase + stepIncrease - discount);
}

export function plannedRewards(
  plan: SpinPlan,
  mods: Modifiers,
): { gold: number; gems: number; tome: number; jokerEgg: boolean } {
  let gold = 0;
  let gems = 0;
  let tome = 0;
  let jokerEgg = false;
  for (const win of plan.wins) {
    if (win.kind === 'unit') gold += mods.coinPerTriple;
    if (win.kind === 'gold') gold += 165;
    if (win.kind === 'gem') gems += 4;
    if (win.kind === 'tome') tome += 1;
    if (win.kind === 'joker') jokerEgg = true;
  }
  if (plan.jackpot) gold += 40;
  return { gold, gems, tome, jokerEgg };
}

/** 连线生成率：0 线 28% · 1 线 56% · 2 线 13% · 3+ 线 3%。 */
const NO_WIN_WEIGHTS = [
  { value: 0, weight: 0.28 },
  { value: 1, weight: 0.56 },
  { value: 2, weight: 0.13 },
  { value: 3, weight: 0.03 },
];

export interface SpinOptions {
  removed: ReadonlySet<SymbolId>;
  mods: Modifiers;
  overdrive: boolean;
  buff?: RateBuff;
  /** 装填的万能牌：必定落在中心格 [1,1]，覆盖中横/中竖/双斜线。 */
  centerWild?: boolean;
  /** 第 1 波防死档保底：空阵容且已无力再抽时强制至少命中 1 条单位三连。 */
  forceAtLeastOneUnit?: boolean;
}

export class SlotMachine {
  readonly rng: Rng;
  lastGrid: SymbolId[][] | null = null;
  lastPlan: SpinPlan | null = null;

  constructor(rng: Rng) {
    this.rng = rng;
  }

  /** 按五阶实时爆率换算各符号权重（同阶均分；已格式化符号不参与）。 */
  symbolEntries(
    removed: ReadonlySet<SymbolId>,
    mods?: Modifiers,
    overdrive = false,
    buff?: RateBuff,
  ): { value: SymbolId; weight: number }[] {
    const rates = mods ? qualityRates(mods, overdrive, buff) : BASE_QUALITY_RATES;
    const alive = SYMBOLS.filter((s) => !removed.has(s.id) && s.weight > 0 && s.id !== 'wild');
    const counts: Record<Quality, number> = { normal: 0, rare: 0, epic: 0, legendary: 0, prismatic: 0 };
    for (const s of alive) counts[s.tier] += 1;
    return alive.map((s) => ({
      value: s.id,
      weight: counts[s.tier] > 0 ? rates[s.tier] / counts[s.tier] : 0,
    }));
  }

  probability(id: SymbolId, removed: ReadonlySet<SymbolId>, mods?: Modifiers): number {
    if (removed.has(id)) return 0;
    const def = SYMBOL_BY_ID[id];
    if (!def || def.weight <= 0) return 0;
    const entries = this.symbolEntries(removed, mods);
    const hit = entries.find((e) => e.value === id);
    return hit ? hit.weight : 0;
  }

  generate(opts: SpinOptions): SpinPlan {
    const removed = opts.removed;
    const entries = this.symbolEntries(removed, opts.mods, opts.overdrive, opts.buff);
    const grid: SymbolId[][] = Array.from({ length: 3 }, () =>
      Array.from({ length: 3 }, () => (entries.length ? pickWeighted(this.rng, entries) : 'gold_bag')),
    );

    const unitEntries = entries.filter((e) => SYMBOL_BY_ID[e.value].kind === 'unit');
    const targetLines = Math.round(pickWeighted(this.rng, NO_WIN_WEIGHTS));
    const lineCount = opts.forceAtLeastOneUnit
      ? Math.max(1, targetLines)
      : opts.overdrive
        ? Math.max(1, targetLines)
        : targetLines;
    const lines = new Set<number>();
    let guard = 0;
    while (lines.size < lineCount && guard++ < 40) {
      lines.add(randInt(this.rng, PAYLINES.length));
    }
    const pool = opts.forceAtLeastOneUnit && unitEntries.length > 0 ? unitEntries : entries;
    for (const lineIndex of lines) {
      if (pool.length === 0) break;
      const symbol = pickWeighted(this.rng, pool);
      for (const [r, c] of PAYLINES[lineIndex].cells) {
        grid[r][c] = symbol;
      }
    }

    // 极小奇迹概率：欧皇狂热下的「九宫同源共振」
    if (unitEntries.length > 0 && this.rng() < (opts.overdrive ? 0.0045 : 0.0008)) {
      const sym = pickWeighted(this.rng, unitEntries);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) grid[r][c] = sym;
    }

    // 悬赏万能牌：只落中心格，绝非自然滚出
    if (opts.centerWild) grid[1][1] = 'wild';

    const awards = awardForPlan(grid);
    const plan: SpinPlan = {
      grid,
      wins: awards.wins,
      jackpot: awards.jackpot,
      jokerEgg: awards.jokerEgg,
      nineSame: false,
      apex: detectApex(grid, awards.wins),
    };
    plan.nineSame = plan.apex === 'rsi';
    this.lastGrid = grid;
    this.lastPlan = plan;
    return plan;
  }

  nudge(
    col: number,
    _mods: Modifiers,
    _overdrive: boolean,
    _buff?: RateBuff,
  ): { grid: SymbolId[][]; awards: SpinAwards } | null {
    if (!this.lastGrid) return null;
    const grid = this.lastGrid.map((row) => row.slice()) as SymbolId[][];
    const old = this.lastGrid;
    const a = old[2][col];
    const b = old[0][col];
    const c = old[1][col];
    grid[0][col] = a;
    grid[1][col] = b;
    grid[2][col] = c;
    const oldWins = new Set((this.lastPlan?.wins ?? []).map((w) => `${w.line}:${w.symbol}:${w.kind}`));
    const awards = awardForPlan(grid);
    awards.wins = awards.wins.filter((w) => !oldWins.has(`${w.line}:${w.symbol}:${w.kind}`));
    this.lastGrid = grid;
    this.lastPlan = {
      grid,
      wins: [...(this.lastPlan?.wins ?? []), ...awards.wins],
      jackpot: (this.lastPlan?.jackpot ?? false) || awards.jackpot,
      jokerEgg: this.lastPlan?.jokerEgg ?? false,
      nineSame: this.lastPlan?.nineSame ?? false,
      apex: this.lastPlan?.apex ?? detectApex(grid, awards.wins),
    };
    return { grid, awards };
  }
}
