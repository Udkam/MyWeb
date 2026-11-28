import { describe, expect, it } from 'vitest';
import { Run } from '../src/core/run';
import { stageSpinCost } from '../src/core/slot';
import { waveTotal } from '../src/data/bosses';
import { qualityRates } from '../src/core/slot';
import { STAR_MULT } from '../src/data/units';
import { emptyMods } from '../src/core/run';

function roster(run: Run, line: 'coder' | 'regex' = 'coder') {
  return run.placeSummon(line, 'normal').unit!;
}

describe('run progression and economy', () => {
  it('starts with 500 token, 0 units and 0 free spins', () => {
    const run = new Run(1);
    expect(run.wave).toBe(1);
    expect(run.gold).toBe(500);
    expect(run.gems).toBe(2);
    expect(run.freeSpins).toBe(0);
    expect(run.fieldCount()).toBe(0);
    expect(run.units).toHaveLength(0);
    expect(run.stageIndex).toBe(0);
    expect(run.stageSpins).toBe(0);
    expect(run.totalThisWave).toBe(0);
    expect(waveTotal(1)).toBe(8);
  });

  it('charges 150/150 for the first two paid spins and blocks the third', () => {
    const run = new Run(2);
    const first = run.spin();
    expect(first?.outcome.free).toBe(false);
    expect(first?.outcome.cost).toBe(150);
    run.overdriveSpins = 0;
    run.freeSpins = 0;
    run.tomeCharge = 0;
    const second = run.spin();
    expect(second?.outcome.cost).toBe(150);
    expect(run.stageSpins).toBe(2);
    run.gold = 100;
    run.overdriveSpins = 0;
    run.freeSpins = 0;
    run.tomeCharge = 0;
    expect(run.spin()).toBeNull();
  });

  it('follows the stage-0 price ladder 150,150,200,200,250,250', () => {
    const run = new Run(102);
    run.gold = 5000;
    const costs: number[] = [];
    for (let i = 0; i < 6; i++) {
      run.overdriveSpins = 0;
      run.freeSpins = 0;
      run.tomeCharge = 0;
      const r = run.spin();
      expect(r).not.toBeNull();
      costs.push(r!.outcome.cost);
    }
    expect(costs).toEqual([150, 150, 200, 200, 250, 250]);
    expect(stageSpinCost(0, 0, 0)).toBe(150);
    expect(stageSpinCost(0, 6, 0)).toBe(300);
    expect(stageSpinCost(1, 0, 0)).toBe(200);
    expect(stageSpinCost(1, 2, 0)).toBe(250);
    expect(stageSpinCost(0, 0, 45)).toBe(105);
    expect(stageSpinCost(0, 0, 999)).toBe(50);
  });

  it('keeps stageSpins across normal waves but resets after boss victory', () => {
    const run = new Run(103);
    run.gold = 5000;
    run.spin();
    run.spin();
    expect(run.stageSpins).toBe(2);
    roster(run);
    run.startBattle()?.debugEndVictory();
    const first = run.finishBattle(true);
    expect(first.won).toBe(true);
    expect(run.wave).toBe(2);
    expect(run.stageSpins).toBe(2);
    expect(run.unitSpinCost()).toBe(200);

    // 跳到第 5 波并模拟击败 Boss
    run.wave = 5;
    run.phase = 'prep';
    run.stageSpins = 5;
    run.battle = null;
    run.startBattle()?.debugEndVictory();
    const bossWin = run.finishBattle(true);
    expect(bossWin.gold).toBe(300);
    expect(run.stageIndex).toBe(1);
    expect(run.stageSpins).toBe(0);
    expect(run.unitSpinCost()).toBe(200);
  });

  it('forces at least one unit line when the roster is empty and broke', () => {
    const run = new Run(104);
    run.gold = 150;
    const result = run.spin();
    expect(result).not.toBeNull();
    expect(run.slot.lastPlan).not.toBeNull();
    expect(run.slot.lastPlan!.wins.some((w) => w.kind === 'unit')).toBe(true);
  });

  it('concurrent ×2 charges 3x cost but doubles summons and rewards', () => {
    const run = new Run(105);
    run.gold = 5000;
    run.setBatch(2);
    const before = run.gold;
    const r = run.spin();
    expect(r).not.toBeNull();
    expect(r!.outcome.cost).toBe(450);
    expect(before - run.gold).toBe(450 - r!.outcome.reward.gold);
    const unitWins = r!.outcome.plan.wins.filter((w) => w.kind === 'unit').length;
    expect(r!.summons.length).toBeGreaterThanOrEqual(unitWins * 2);
    expect(run.stageSpins).toBe(1);
  });

  it('restart checkpoint fully rolls back stage spins and never duplicates rewards', () => {
    const run = new Run(106);
    const prepGold = run.gold;
    expect(run.spin()).not.toBeNull();
    expect(run.stageSpins).toBe(1);
    expect(run.gold).not.toBe(prepGold);
    expect(run.restartPrep()).toBe(true);
    expect(run.gold).toBe(prepGold);
    expect(run.stageSpins).toBe(0);
    expect(run.units).toHaveLength(0);
    const again = run.spin();
    expect(again?.outcome.cost).toBe(150);
    expect(run.stageSpins).toBe(1);
  });

  it('allows prep overcap but never exceeds the 12-unit grass cap', () => {
    const run = new Run(3);
    for (let i = 0; i < 14; i++) run.placeSummon('coder', 'normal');
    expect(run.fieldCount()).toBe(12);
    expect(run.isOverCap()).toBe(true);
    expect(run.gold).toBeGreaterThan(500);
  });

  it('starts battle only with field units and tracks wave targets', () => {
    const run = new Run(4);
    expect(run.startBattle()).toBeNull();
    roster(run);
    const battle = run.startBattle();
    expect(battle).not.toBeNull();
    expect(run.phase).toBe('battle');
    expect(run.totalThisWave).toBe(waveTotal(1));
    expect(battle?.total).toBe(waveTotal(1));
  });

  it('victory rewards, advances wave and keeps free spins at zero', () => {
    const run = new Run(5);
    roster(run);
    run.startBattle()?.debugEndVictory();
    const goldBefore = run.gold;
    const finish = run.finishBattle(true);
    expect(finish.won).toBe(true);
    expect(finish.gold).toBe(133);
    expect(run.gold).toBe(goldBefore + finish.gold);
    expect(run.wave).toBe(2);
    expect(run.phase).toBe('prep');
    expect(run.freeSpins).toBe(0);
    expect(run.paidSpins).toBe(0);
    expect(run.nudgesLeft).toBeGreaterThanOrEqual(1);
  });

  it('persists core damage across waves instead of healing', () => {
    const run = new Run(7);
    roster(run);
    const battle = run.startBattle()!;
    battle.hp = 7;
    battle.coreDamage = 3;
    battle.debugEndVictory();
    const finish = run.finishBattle(true);
    expect(finish.won).toBe(true);
    expect(run.hp).toBe(7);
    expect(run.wave).toBe(2);
    const next = run.startBattle()!;
    expect(next.initialHp).toBe(7);
    expect(next.hp).toBe(7);
  });

  it('defeat ends the run with the correct ending', () => {
    const run = new Run(6);
    roster(run);
    run.startBattle();
    const finish = run.finishBattle(false);
    expect(finish.ending).toBe('弹尽粮绝');
    expect(run.phase).toBe('over');
    expect(run.codex.data.endings).toContain('弹尽粮绝');
  });

  it('reserves an endless-mode handoff after the wave 10 ending', () => {
    const run = new Run(778);
    roster(run);
    run.wave = 10;
    run.phase = 'prep';
    run.stageSpins = 4;
    run.startBattle()?.debugEndVictory();
    const finish = run.finishBattle(true);
    expect(finish.ending).toBe('上市敲钟');
    expect(run.phase).toBe('over');
    expect(run.enterEndlessMode()).toBe(true);
    expect(run.wave).toBe(11);
    expect(run.stageIndex).toBe(2);
    expect(run.stageSpins).toBe(0);
    expect(run.phase).toBe('prep');
  });

  it('deterministic boss pair each run and distinct bosses', () => {
    const a = new Run(777);
    const b = new Run(777);
    expect(a.bossPair.mid.id).toBe(b.bossPair.mid.id);
    expect(a.bossPair.final.id).toBe(b.bossPair.final.id);
    expect(a.bossPair.mid.id).not.toBe(b.bossPair.final.id);
  });
});

describe('prep change tracking for RESTART', () => {
  it('starts clean, marks spin/nudge commits and clears after restart', () => {
    const run = new Run(90);
    expect(run.hasPrepChanges()).toBe(false);
    run.gold = 5000;
    const staged = run.beginSpinBatch();
    expect(staged).not.toBeNull();
    expect(run.hasPrepChanges()).toBe(false);
    run.commitStagedSpin();
    expect(run.hasPrepChanges()).toBe(true);
    expect(run.restartPrep()).toBe(true);
    expect(run.hasPrepChanges()).toBe(false);

    run.gold = 5000;
    run.spin();
    expect(run.hasPrepChanges()).toBe(false);
    const nudge = run.beginNudge(0);
    expect(nudge).not.toBeNull();
    run.commitStagedNudge();
    expect(run.hasPrepChanges()).toBe(true);
  });

  it('marks position, merge, chips, items, bounties and pet actions', () => {
    const run = new Run(91);
    run.gold = 9999;
    run.gems = 99;

    const placed = run.placeSummon('coder', 'normal').unit!;
    expect(run.hasPrepChanges()).toBe(false);
    run.setPos(placed.uid, 0.61, 0.61);
    expect(run.hasPrepChanges()).toBe(true);
    run.restartPrep();
    expect(run.hasPrepChanges()).toBe(false);

    const a = run.placeSummon('coder', 'normal').unit!;
    const b = run.placeSummon('coder', 'normal').unit!;
    expect(run.tryMerge(a.uid, b.uid)?.kind).toBe('star');
    expect(run.hasPrepChanges()).toBe(true);
    run.restartPrep();


    const c = run.placeSummon('coder', 'normal').unit!;
    expect(run.applyFineTune(c.uid, 'A')).toBe(true);
    expect(run.hasPrepChanges()).toBe(true);
    run.restartPrep();

    run.gold = 9999;
    run.gems = 99;
    expect(run.buyShopItem(0).ok).toBe(true);
    expect(run.hasPrepChanges()).toBe(true);
    run.restartPrep();

    run.gold = 9999;
    run.bountyChoices = ['sla'];
    expect(run.acceptBounty('sla')).toBe(true);
    expect(run.hasPrepChanges()).toBe(true);
    run.restartPrep();

    run.gems = 99;
    expect(run.rerollShop()).toBe(true);
    expect(run.hasPrepChanges()).toBe(true);
    run.restartPrep();

    expect(run.removeSymbol('coder')).toBe(true);
    expect(run.hasPrepChanges()).toBe(true);
    run.restartPrep();

    run.clickPet();
    expect(run.hasPrepChanges()).toBe(true);
    expect(run.phase).toBe('prep');
  });

  it('is never restartable during battle or once a new checkpoint is saved', () => {
    const run = new Run(92);
    run.gold = 5000;
    run.beginSpinBatch();
    run.commitStagedSpin();
    expect(run.hasPrepChanges()).toBe(true);
    if (run.fieldCount() === 0) run.placeSummon('coder', 'normal');
    run.startBattle();
    expect(run.hasPrepChanges()).toBe(false);
    run.battle?.debugEndVictory();
    run.finishBattle(true);
    expect(run.hasPrepChanges()).toBe(false);
  });
});

describe('merge and devour', () => {
  it('merges same line + quality into a star up', () => {
    const run = new Run(10);
    const summon = run.placeSummon('coder', 'normal');
    expect(summon.unit).not.toBeNull();
    const starter = summon.unit!;
    const second = run.placeSummon('coder', 'normal').unit!;
    const atkBefore = starter.atk;
    const result = run.tryMerge(starter.uid, second.uid);
    expect(result?.kind).toBe('star');
    expect(starter.star).toBe(2);
    expect(starter.atk).toBeGreaterThan(atkBefore * 1.5);
    expect(run.units.some((u) => u.uid === second.uid)).toBe(false);
  });

  it('devours different lines, absorbs stats and inherits a mark', () => {
    const run = new Run(11);
    const starter = roster(run);
    const sniper = run.placeSummon('regex', 'rare').unit!;
    const atkBefore = starter.atk;
    const result = run.tryMerge(starter.uid, sniper.uid);
    expect(result?.kind).toBe('devour');
    expect(starter.atk).toBeGreaterThan(atkBefore);
    expect(starter.maxHp).toBeGreaterThan(78);
    expect(starter.marks).toContain('pierce');
    expect(run.units.some((u) => u.uid === sniper.uid)).toBe(false);
  });

  it('caps inherited marks at three by default', () => {
    const run = new Run(12);
    const feeder = roster(run);
    for (const line of ['regex', 'coder', 'firewall', 'rag'] as const) {
      const target = run.units[0];
      const source = run.placeSummon(line, 'legendary').unit!;
      run.tryMerge(target.uid, source.uid);
    }
    const main = run.units[0];
    expect(main.uid).toBe(feeder.uid);
    expect(main.marks.length).toBeLessThanOrEqual(3);
  });

  it('devour rewards items grant gems and gold', () => {
    const run = new Run(13);
    const target = roster(run);
    run.addItem('soul_contract');
    run.addItem('mouth_mask');
    const sniper = run.placeSummon('regex', 'rare').unit!;
    const gems = run.gems;
    const gold = run.gold;
    run.tryMerge(target.uid, sniper.uid);
    expect(run.gems).toBeGreaterThanOrEqual(gems + 1);
    expect(run.gold).toBeGreaterThanOrEqual(gold + 10);
  });

  it('devouring a hallucinated subagent washes away the side effect', () => {
    const run = new Run(14);
    const target = roster(run);
    const source = run.placeSummon('regex', 'rare', true).unit!;
    const result = run.tryMerge(target.uid, source.uid);
    expect(result?.kind).toBe('devour');
    expect(result?.washed).toBe(true);
    expect(target.hallucinated).toBe(false);
  });
});

describe('side-effect-free merge preview', () => {
  it('previews same-line star merge without mutating units', () => {
    const run = new Run(30);
    const target = roster(run);
    const source = run.placeSummon('coder', 'normal').unit!;
    const hp = target.maxHp;
    const atk = target.atk;
    const count = run.units.length;
    const preview = run.previewMerge(target.uid, source.uid);
    expect(preview?.kind).toBe('star');
    expect(preview?.nextStar).toBe(2);
    expect(preview?.hpAfter).toBe(Math.round(hp * STAR_MULT));
    expect(preview?.atkAfter).toBeCloseTo(Math.round(atk * STAR_MULT * 10) / 10, 5);
    expect(target.star).toBe(1);
    expect(target.maxHp).toBe(hp);
    expect(run.units.length).toBe(count);
  });

  it('predicts inherited marks and full mark slots', () => {
    const run = new Run(31);
    const target = roster(run);
    const sniper = run.placeSummon('regex', 'rare').unit!;
    const preview = run.previewMerge(target.uid, sniper.uid);
    expect(preview?.kind).toBe('devour');
    expect(preview?.markInherited).toBe(true);
    expect(preview?.markId).toBe('pierce');
    expect(target.marks).toHaveLength(0);
    for (const line of ['regex', 'firewall', 'rag'] as const) {
      const src = run.placeSummon(line, 'normal').unit!;
      run.tryMerge(target.uid, src.uid);
    }
    expect(target.marks).toHaveLength(3);
    const extra = run.placeSummon('crawler', 'normal').unit!;
    const full = run.previewMerge(target.uid, extra.uid);
    expect(full?.markInherited).toBe(false);
    expect(full?.markFull).toBe(true);
    expect(target.marks).toHaveLength(3);
  });
});

describe('temperature valve and hallucination gauge', () => {
  it('defaults to 0.7 standard and decouples 1.8 heat from sampler rates', () => {
    const run = new Run(40);
    expect(run.tempIndex).toBe(1);
    expect(run.temp.label).toBe('0.7');
    const base = qualityRates(emptyMods(), false);
    run.setTemp(2);
    const heat = run.rates();
    expect(heat.epic).toBeCloseTo(base.epic, 5);
    expect(heat.legendary).toBeCloseTo(base.legendary, 5);
    expect(heat.prismatic).toBeCloseTo(base.prismatic, 5);
  });

  it('heat spins add 12% overheat and calm spins reduce 8%', () => {
    const run = new Run(41);
    run.gold = 5000;
    run.setTemp(2);
    run.spin();
    expect(Math.round(run.hallucination)).toBe(12);
    run.setTemp(0);
    for (let i = 0; i < 4; i++) run.spin();
    expect(Math.round(run.hallucination)).toBe(0);
    run.hallucination = 50;
    run.spin();
    expect(Math.round(run.hallucination)).toBe(42);
  });

  it('calm spins never produce hallucinated subagents', () => {
    const run = new Run(42);
    run.gold = 5000;
    run.setTemp(0);
    for (let i = 0; i < 5; i++) run.spin();
    expect(run.units.every((u) => !u.hallucinated)).toBe(true);
  });

  it('hallucinated summons have 1.8x hp and atk', () => {
    const run = new Run(43);
    run.setTemp(2);
    const spot = run.placeSummon('coder', 'normal', true);
    expect(spot.unit?.hallucinated).toBe(true);
    expect(spot.unit?.maxHp).toBe(Math.round(78 * 1.8));
    expect(spot.unit?.atk).toBeCloseTo(17.1, 5);
  });

  it('RAG scholar suppresses hallucination and overload threshold is 80', () => {
    const run = new Run(44);
    run.hallucination = 85;
    expect(run.hallucinationOverload).toBe(true);
    run.placeSummon('rag', 'rare');
    run.tickHallucination(1);
    expect(run.hallucination).toBeCloseTo(83.8, 5);
    run.hallucination = 50;
    run.tickHallucination(10);
    expect(run.hallucination).toBeCloseTo(38, 5);
    expect(run.hallucinationOverload).toBe(false);
  });

  it('pending reply bonus gold is paid on victory', () => {
    const run = new Run(45);
    run.pendingBonusGold = 30;
    roster(run);
    const before = run.gold;
    const battle = run.startBattle();
    battle?.debugEndVictory();
    const finish = run.finishBattle(true);
    expect(finish.gold).toBe(163);
    expect(run.gold).toBe(before + finish.gold);
    expect(run.pendingBonusGold).toBe(0);
  });
});

describe('items, shop and card pool', () => {
  it('stacks items and applies capacity modifiers', () => {
    const run = new Run(20);
    expect(run.popCap).toBe(5);
    expect(run.addItem('blueprint').ok).toBe(true);
    expect(run.popCap).toBe(6);
    expect(run.addItem('blueprint').ok).toBe(true);
    expect(run.popCap).toBe(7);
    expect(run.addItem('blueprint').ok).toBe(true);
    const capped = run.addItem('blueprint');
    expect(capped.ok).toBe(false);
    expect(capped.reason).toBe('max');
    expect(run.bag[0].level).toBe(3);
  });

  it('bag holds at most 8 distinct items', () => {
    const run = new Run(21);
    const ids = ['clover', 'prism_lens', 'lucky_coin', 'windup_wrench', 'tome_bookmark', 'star_chart', 'horseshoe', 'abacus'];
    for (const id of ids) expect(run.addItem(id).ok).toBe(true);
    expect(run.addItem('golden_dice').ok).toBe(false);
    expect(run.addItem('golden_dice').reason).toBe('full');
  });

  it('buys shop stock and rerolls with gems', () => {
    const run = new Run(22);
    run.gems = 80;
    run.gold = 999;
    const stock = run.shopItems[0];
    const result = run.buyShopItem(0);
    expect(result.ok).toBe(true);
    expect(stock.sold).toBe(true);
    expect(run.bag.length).toBe(1);
    expect(run.rerollShop()).toBe(true);
    expect(run.shopItems.every((s) => !s.sold)).toBe(true);
  });

  it('removes a symbol from the pool once', () => {
    const run = new Run(23);
    expect(run.canRemoveSymbol('coder')).toBe(true);
    const before = run.symbolChance('coder');
    expect(before).toBeGreaterThan(0);
    expect(run.removeSymbol('coder')).toBe(true);
    expect(run.symbolChance('coder')).toBe(0);
    expect(run.removeCost('coder')).toBe(1);
    expect(run.removeSymbol('regex')).toBe(true);
    expect(run.removedSymbols.has('regex')).toBe(true);
  });

  it('fate tome triggers overdrive and gives free boosted spins', () => {
    const run = new Run(24);
    const gems = run.gems;
    expect(run.chargeTome(4)).toBe(false);
    expect(run.overdriveSpins).toBe(0);
    expect(run.chargeTome(2)).toBe(true);
    expect(run.tomeCharge).toBe(1);
    expect(run.overdriveSpins).toBeGreaterThanOrEqual(3);
    expect(run.gems).toBe(gems);
    const spin = run.spin();
    expect(spin?.outcome.free).toBe(true);
    expect(spin?.outcome.overdriveSpin).toBe(true);
  });

  it('medal revives once after defeat', () => {
    const run = new Run(25);
    run.addItem('rm_medal');
    roster(run);
    expect(run.mods.revive).toBe(1);
    run.startBattle();
    const finish = run.finishBattle(false);
    expect(finish.revived).toBe(true);
    expect(run.phase).toBe('prep');
    expect(run.hp).toBe(run.maxHp);
    run.startBattle();
    const second = run.finishBattle(false);
    expect(second.revived).toBe(false);
    expect(run.phase).toBe('over');
  });

  it('AI pet easter egg gives medal and gems at five clicks', () => {
    const run = new Run(26);
    const gems = run.gems;
    for (let i = 0; i < 4; i++) expect(run.clickPet().rewarded).toBe(false);
    const fifth = run.clickPet();
    expect(fifth.rewarded).toBe(true);
    expect(run.gems).toBe(gems + 3);
    expect(run.bag.some((b) => b.itemId === 'rm_medal')).toBe(true);
    expect(run.codex.data.eggs).toContain('pet_medal');
  });

  it('rm -rf easter egg ends the run', () => {
    const run = new Run(27);
    expect(run.deleteDatabase()).toBe('删库跑路');
    expect(run.phase).toBe('over');
    expect(run.ending).toBe('删库跑路');
    expect(run.codex.data.endings).toContain('删库跑路');
  });

  it('nudge consumes a use and rotates the column', () => {
    const run = new Run(28);
    run.spin();
    const before = run.slot.lastGrid?.map((row) => row[0]);
    const nudges = run.nudgesLeft;
    const result = run.nudge(0);
    expect(result).not.toBeNull();
    expect(run.nudgesLeft).toBe(nudges - 1);
    if (before && result) {
      expect(result.grid.map((row) => row[0])).toEqual([before[2], before[0], before[1]]);
    }
    expect(run.nudge(1)).toBeNull();
  });
});
