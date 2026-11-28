import { describe, expect, it } from 'vitest';
import {
  PAYLINES,
  SlotMachine,
  CONCURRENT_MODES,
  evaluateGrid,
  plannedRewards,
  qualityRates,
  rollQuality,
  detectApex,
  stageSpinCost,
} from '../src/core/slot';
import { emptyMods } from '../src/core/run';
import { mulberry32 } from '../src/core/rng';
import { ITEMS, ITEM_BY_ID } from '../src/data/items';
import { SYMBOLS, QUALITIES } from '../src/data/units';
import type { Modifiers, Quality, SpinPlan, SymbolId } from '../src/core/types';

function modsWith(overrides: Partial<Modifiers>): Modifiers {
  return { ...emptyMods(), ...overrides };
}

describe('slot paylines', () => {
  it('has 8 paylines (3 rows, 3 columns, 2 diagonals)', () => {
    expect(PAYLINES).toHaveLength(8);
    for (const line of PAYLINES) expect(line.cells).toHaveLength(3);
  });

  it('only strict A-A-A or A-A-WILD triples win', () => {
    const strict: SymbolId[][] = [
      ['coder', 'coder', 'coder'],
      ['regex', 'regex', 'docker'],
      ['rag', 'gem_cluster', 'rag'],
    ];
    const wins = evaluateGrid(strict);
    expect(wins.some((w) => w.symbol === 'coder' && w.line === 0)).toBe(true);
    // A-A-B 与 A-B-A 散列一律无效
    expect(wins.some((w) => w.line === 1 || w.line === 2)).toBe(false);
    const wildLine = evaluateGrid([
      ['coder', 'coder', 'wild'],
      ['regex', 'wild', 'regex'],
      ['gold_bag', 'gold_bag', 'gold_bag'],
    ]);
    expect(wildLine.some((w) => w.symbol === 'coder' && w.line === 0)).toBe(true);
    expect(wildLine.some((w) => w.symbol === 'regex' && w.line === 1)).toBe(true);
    expect(wildLine.some((w) => w.symbol === 'gold_bag' && w.kind === 'gold')).toBe(true);
  });

  it('three wild cards trigger the joker egg line', () => {
    const wins = evaluateGrid([
      ['wild', 'wild', 'wild'],
      ['coder', 'firewall', 'coder'],
      ['gem_cluster', 'gem_cluster', 'gem_cluster'],
    ]);
    expect(wins.some((w) => w.kind === 'joker')).toBe(true);
    expect(wins.some((w) => w.kind === 'gem')).toBe(true);
  });

  it('no triple means zero utility — no scattered token/gem/tome rewards', () => {
    const plan: SpinPlan = {
      grid: [
        ['gold_bag', 'gem_cluster', 'tome'],
        ['coder', 'regex', 'coder'],
        ['tome', 'gold_bag', 'gem_cluster'],
      ],
      wins: [],
      jackpot: false,
      jokerEgg: false,
      nineSame: false,
      apex: null,
    };
    const rewards = plannedRewards(plan, emptyMods());
    expect(rewards.gold).toBe(0);
    expect(rewards.gems).toBe(0);
    expect(rewards.tome).toBe(0);
  });
});

describe('quality rolls', () => {
  it('respects base rates approximately', () => {
    const rng = mulberry32(42);
    const mods = emptyMods();
    const counts: Record<Quality, number> = {
      normal: 0,
      rare: 0,
      epic: 0,
      legendary: 0,
      prismatic: 0,
    };
    const N = 20000;
    for (let i = 0; i < N; i++) counts[rollQuality(rng, mods, false)] += 1;
    expect(counts.normal / N).toBeGreaterThan(0.66);
    expect(counts.normal / N).toBeLessThan(0.75);
    expect(counts.rare / N).toBeGreaterThan(0.18);
    expect(counts.rare / N).toBeLessThan(0.24);
    expect(counts.epic / N).toBeGreaterThan(0.06);
    expect(counts.legendary / N).toBeGreaterThan(0.007);
    expect(counts.prismatic / N).toBeGreaterThan(0);
  });

  it('items increase high-tier rates', () => {
    const base = qualityRates(emptyMods(), false);
    const lucky = qualityRates(
      modsWith({ rareBonus: 12, epicBonus: 8, legendBonus: 3, prismBonus: 2 }),
      false,
    );
    expect(lucky.rare).toBeGreaterThan(base.rare);
    expect(lucky.epic).toBeGreaterThan(base.epic);
    expect(lucky.legendary).toBeGreaterThan(base.legendary);
    expect(lucky.prismatic).toBeGreaterThan(base.prismatic);
    const total = lucky.normal + lucky.rare + lucky.epic + lucky.legendary + lucky.prismatic;
    expect(total).toBeCloseTo(1, 5);
  });

  it('overdrive triples epic and above', () => {
    const base = qualityRates(emptyMods(), false);
    const hot = qualityRates(emptyMods(), true);
    expect(hot.prismatic).toBeCloseTo(base.prismatic * 3, 6);
    expect(hot.legendary).toBeCloseTo(base.legendary * 3, 6);
  });

  it('workflow bounty buffs legendary and prismatic rates without touching battle mode', () => {
    const buffed = qualityRates(emptyMods(), false, { spins: 3, legendary: 0.05, prismatic: 0.01 });
    expect(buffed.legendary).toBeGreaterThanOrEqual(0.05);
    expect(buffed.prismatic).toBeGreaterThanOrEqual(0.01);
    const total = buffed.normal + buffed.rare + buffed.epic + buffed.legendary + buffed.prismatic;
    expect(total).toBeCloseTo(1, 5);
  });

  it('all qualities reachable in many rolls', () => {
    const rng = mulberry32(7);
    const seen = new Set<Quality>();
    for (let i = 0; i < 8000; i++) seen.add(rollQuality(rng, emptyMods(), false));
    for (const q of QUALITIES) expect(seen.has(q)).toBe(true);
  });
});

describe('spin economy', () => {
  it('follows the stage ladder 150,150,200,200,250,250 and floors at 50', () => {
    expect(stageSpinCost(0, 0, 0)).toBe(150);
    expect(stageSpinCost(0, 1, 0)).toBe(150);
    expect(stageSpinCost(0, 2, 0)).toBe(200);
    expect(stageSpinCost(0, 3, 0)).toBe(200);
    expect(stageSpinCost(0, 4, 0)).toBe(250);
    expect(stageSpinCost(0, 5, 0)).toBe(250);
    expect(stageSpinCost(1, 0, 0)).toBe(200);
    expect(stageSpinCost(1, 2, 0)).toBe(250);
    expect(stageSpinCost(0, 0, 45)).toBe(105);
    expect(stageSpinCost(0, 0, 999)).toBe(50);
    expect(CONCURRENT_MODES.map((m) => `${m.mult}:${m.costMult}`)).toEqual(['1:1', '2:3', '3:6']);
  });

  it('forces at least one unit triple when requested', () => {
    const slot = new SlotMachine(mulberry32(808));
    for (let i = 0; i < 30; i++) {
      const plan = slot.generate({ removed: new Set(), mods: emptyMods(), overdrive: false, forceAtLeastOneUnit: true });
      expect(plan.wins.some((w) => w.kind === 'unit')).toBe(true);
    }
  });

  it('never rolls WILD naturally, but the armed wild lands on the center cell', () => {
    const slot = new SlotMachine(mulberry32(909));
    for (let i = 0; i < 200; i++) {
      const plan = slot.generate({ removed: new Set(), mods: emptyMods(), overdrive: false });
      expect(plan.grid.flat()).not.toContain('wild');
    }
    const armed = slot.generate({ removed: new Set(), mods: emptyMods(), overdrive: false, centerWild: true });
    expect(armed.grid[1][1]).toBe('wild');
  });

  it('unit-wins carry their intrinsic tier, not a random quality', () => {
    const slot = new SlotMachine(mulberry32(99));
    let unitWins = 0;
    for (let i = 0; i < 160; i++) {
      const plan = slot.generate({ removed: new Set(), mods: emptyMods(), overdrive: false });
      for (const win of plan.wins) {
        if (win.kind !== 'unit') continue;
        unitWins += 1;
        const def = SYMBOLS.find((s) => s.id === win.symbol)!;
        expect(win.quality).toBe(def.tier);
      }
    }
    expect(unitWins).toBeGreaterThan(40);
  });

  it('nudge rotates one column and only awards new lines', () => {
    const slot = new SlotMachine(mulberry32(5));
    const plan = slot.generate({ removed: new Set(), mods: emptyMods(), overdrive: false });
    const nudge = slot.nudge(0, emptyMods(), false);
    expect(nudge).not.toBeNull();
    if (!nudge) return;
    expect(nudge.grid).toHaveLength(3);
    const oldCol = plan.grid.map((r) => r[0]);
    expect(nudge.grid.map((r) => r[0])).toEqual([oldCol[2], oldCol[0], oldCol[1]]);
  });

  it('detects RSI via nine-same and prismatic unit wins', () => {
    const nine: SymbolId[][] = [
      ['regex', 'regex', 'regex'],
      ['regex', 'wild', 'regex'],
      ['regex', 'regex', 'regex'],
    ];
    expect(detectApex(nine, [])).toBe('rsi');
    const prismWin = [
      { line: 0, cells: [[0, 0], [0, 1], [0, 2]] as [number, number][], symbol: 'turing' as SymbolId, kind: 'unit' as const, quality: 'prismatic' as Quality, lineId: 'turing' as const },
    ];
    expect(
      detectApex(
        [
          ['turing', 'turing', 'turing'],
          ['coder', 'coder', 'firewall'],
          ['gold_bag', 'gem_cluster', 'tome'],
        ],
        prismWin,
      ),
    ).toBe('turing');
  });

  it('20 natural symbols + WILD, with fixed intrinsic tiers', () => {
    const ids = new Set<string>();
    for (const sym of SYMBOLS) {
      expect(ids.has(sym.id)).toBe(false);
      ids.add(sym.id);
    }
    expect(SYMBOLS).toHaveLength(21);
    expect(SYMBOLS.filter((s) => s.id !== 'wild')).toHaveLength(20);
    const wild = SYMBOLS.find((s) => s.id === 'wild')!;
    expect(wild.weight).toBe(0);
    for (const sym of SYMBOLS.filter((s) => s.id !== 'wild')) expect(sym.weight).toBeGreaterThan(0);
    expect(SYMBOLS.filter((s) => s.tier === 'normal' && s.id !== 'wild')).toHaveLength(5);
    expect(SYMBOLS.filter((s) => s.tier === 'rare')).toHaveLength(5);
    expect(SYMBOLS.filter((s) => s.tier === 'epic')).toHaveLength(4);
    expect(SYMBOLS.filter((s) => s.tier === 'legendary' && s.id !== 'wild')).toHaveLength(3);
    expect(SYMBOLS.filter((s) => s.tier === 'prismatic')).toHaveLength(3);
  });

  it('plan rewards only pay strict triple bonuses', () => {
    const plan: SpinPlan = {
      grid: [
        ['gold_bag', 'gold_bag', 'gold_bag'],
        ['gem_cluster', 'gem_cluster', 'gem_cluster'],
        ['tome', 'tome', 'tome'],
      ],
      wins: [
        { line: 0, cells: [[0, 0], [0, 1], [0, 2]], symbol: 'gold_bag', kind: 'gold', quality: 'normal' },
        { line: 1, cells: [[1, 0], [1, 1], [1, 2]], symbol: 'gem_cluster', kind: 'gem', quality: 'rare' },
        { line: 2, cells: [[2, 0], [2, 1], [2, 2]], symbol: 'tome', kind: 'tome', quality: 'epic' },
      ],
      jackpot: true,
      jokerEgg: false,
      nineSame: false,
      apex: null,
    };
    const rewards = plannedRewards(plan, emptyMods());
    expect(rewards.gold).toBe(165 + 40);
    expect(rewards.gems).toBe(4);
    expect(rewards.tome).toBe(1);
  });

  it('item pool has at least 45 unique items and valid icons', () => {
    expect(ITEMS.length).toBeGreaterThanOrEqual(45);
    const ids = new Set<string>();
    for (const item of ITEMS) {
      expect(ids.has(item.id)).toBe(false);
      ids.add(item.id);
      expect(ITEM_BY_ID[item.id]).toBe(item);
      for (const value of Object.values(item.mods)) {
        expect(typeof value).toBe('number');
      }
    }
  });
});
