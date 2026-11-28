import { describe, expect, it } from 'vitest';
import { Battle } from '../src/core/battle';
import { emptyMods } from '../src/core/run';
import { mulberry32 } from '../src/core/rng';
import { BOSSES, waveGroups } from '../src/data/bosses';
import type { Unit } from '../src/core/types';

function hero(partial: Partial<Unit> = {}): Unit {
  return {
    uid: 1,
    lineId: 'coder',
    quality: 'legendary',
    star: 1,
    maxHp: 600,
    atk: 60,
    range: 0.035,
    speed: 0.06,
    interval: 0.5,
    skillCd: 5,
    marks: [],
    pos: { x: 0.6, y: 0.7 },
    damage: 0,
    kills: 0,
    absorbHp: 0,
    absorbAtk: 0,
    devourCount: 0,
    hallucinated: false,
    ...partial,
  };
}

describe('battle simulation', () => {
  it('clears wave 1 with a strong squad and records damage', () => {
    const units = [hero({ uid: 1 }), hero({ uid: 2, lineId: 'regex', range: 0.2 })];
    const battle = new Battle({
      wave: 1,
      units,
      mods: emptyMods(),
      boss: null,
      groups: waveGroups(1),
      rng: mulberry32(3),
      hp: 10,
    });
    expect(battle.total).toBe(8);
    let steps = 0;
    while (battle.status === 'fighting' && steps < 4000) {
      battle.update(0.05);
      steps += 1;
    }
    expect(battle.status).toBe('victory');
    expect(battle.kills).toBeGreaterThanOrEqual(8);
    battle.finalize();
    expect(units[0].damage + units[1].damage).toBeGreaterThan(0);
  });

  it('allies lose and enemies overwhelm the core without defenders', () => {
    const units = [hero({ uid: 1, maxHp: 1, atk: 0.01, quality: 'normal' })];
    const battle = new Battle({
      wave: 1,
      units,
      mods: emptyMods(),
      boss: null,
      groups: [{ mob: 'voice', count: 2 }],
      rng: mulberry32(5),
      hp: 10,
    });
    let steps = 0;
    while (battle.status === 'fighting' && steps < 3000) {
      battle.update(0.05);
      steps += 1;
    }
    expect(battle.status).toBe('defeat');
    expect(battle.hp).toBe(0);
  });

  it('spotlight buffs allies without breaking the sim', () => {
    const units = [hero({ uid: 1, atk: 10, maxHp: 300 })];
    const battle = new Battle({
      wave: 1,
      units,
      mods: emptyMods(),
      boss: null,
      groups: waveGroups(1),
      rng: mulberry32(11),
      hp: 10,
    });
    battle.setSpotlight(units[0].pos.x, units[0].pos.y, true);
    for (let i = 0; i < 40; i++) battle.update(0.05);
    expect(battle.status).toBe('fighting');
    expect(battle.allies.length).toBeGreaterThan(0);
  });

  it('boss spawns are included and mechanics tick for every boss type', () => {
    for (const boss of BOSSES) {
      const units = [hero({ uid: 1, maxHp: 2000, atk: 5 })];
      const battle = new Battle({
        wave: 10,
        units,
        mods: emptyMods(),
        boss,
        groups: [],
        rng: mulberry32(31),
        hp: 10,
      });
      expect(battle.enemies.some((e) => e.isBoss)).toBe(true);
      for (let i = 0; i < 160; i++) battle.update(0.05);
      expect(battle.elapsed).toBeGreaterThan(6);
      expect(['fighting', 'victory', 'defeat']).toContain(battle.status);
    }
  });

  it('skills and projectiles apply damage to enemies', () => {
    const units = [hero({ uid: 1, lineId: 'rag', atk: 20, range: 0.2 })];
    const battle = new Battle({
      wave: 2,
      units,
      mods: emptyMods(),
      boss: null,
      groups: waveGroups(2),
      rng: mulberry32(13),
      hp: 10,
    });
    for (let i = 0; i < 200; i++) battle.update(0.05);
    const totalEnemyHp = battle.enemies.reduce((s, e) => s + Math.max(0, e.hp), 0);
    expect(battle.kills > 0 || totalEnemyHp < battle.enemies.reduce((s, e) => s + e.maxHp, 0)).toBe(true);
  });
});

describe('temperature modifiers and hallucination', () => {
  it('1.8 heat shortens attack interval by 35%', () => {
    const build = (tempIndex: 0 | 1 | 2) =>
      new Battle({
        wave: 1,
        units: [hero({ uid: 1 })],
        mods: emptyMods(),
        boss: null,
        groups: [],
        rng: mulberry32(9),
        hp: 10,
        tempIndex,
      });
    const standard = build(1);
    const heat = build(2);
    expect(heat.allies[0].interval).toBeCloseTo(standard.allies[0].interval / 1.35, 5);
  });

  it('overloaded hallucinated units get distracted by rainbow fireworks', () => {
    const hot = new Battle({
      wave: 1,
      units: [hero({ uid: 1, hallucinated: true })],
      mods: emptyMods(),
      boss: null,
      groups: [{ mob: 'voice', count: 1 }],
      rng: mulberry32(21),
      hp: 10,
      tempIndex: 2,
      hallucinationOverload: true,
    });
    hot.allies[0].distractCd = 0.01;
    for (let i = 0; i < 120 && hot.allies[0].distractT <= 0; i++) {
      hot.allies[0].distractCd = Math.min(hot.allies[0].distractCd, 0.01);
      hot.update(0.05);
    }
    expect(hot.allies[0].distractT).toBeGreaterThan(0);
    expect(hot.effects.some((e) => e.kind === 'rainbow')).toBe(true);

    const calm = new Battle({
      wave: 1,
      units: [hero({ uid: 1, hallucinated: true })],
      mods: emptyMods(),
      boss: null,
      groups: [{ mob: 'voice', count: 1 }],
      rng: mulberry32(21),
      hp: 10,
      tempIndex: 1,
      hallucinationOverload: false,
    });
    calm.allies[0].distractCd = 0.01;
    for (let i = 0; i < 20; i++) calm.update(0.05);
    expect(calm.allies[0].distractT).toBe(0);
  });
});

describe('reply-to-client battle actions', () => {
  it('rush spawns extra mobs, logs pauses and slows, quantum purges', () => {
    const battle = new Battle({
      wave: 2,
      units: [hero({ uid: 1, maxHp: 2400, atk: 2 })],
      mods: emptyMods(),
      boss: null,
      groups: [{ mob: 'voice', count: 8 }],
      rng: mulberry32(77),
      hp: 10,
      tempIndex: 1,
    });
    const totalBefore = battle.total;
    battle.spawnExtra(3, 'voice');
    expect(battle.total).toBe(totalBefore + 3);
    expect(battle.spawnQueue.length).toBeGreaterThan(0);

    battle.pauseSpawns(3);
    const at = battle.spawnQueue[0].at;
    battle.update(0.05);
    expect(battle.spawnQueue[0].at).toBeGreaterThan(at);

    for (let i = 0; i < 100; i++) battle.update(0.05);
    expect(battle.enemies.length).toBeGreaterThan(0);
    battle.confuseEnemies(3.5);
    expect(battle.enemies.every((e) => e.slowT >= 3.4)).toBe(true);

    const killsBefore = battle.kills;
    const purged = battle.purgeNormals(0.35);
    expect(purged.killed).toBeGreaterThan(0);
    battle.update(0.05);
    expect(battle.kills).toBeGreaterThan(killsBefore);

    battle.rushEnemies(3);
    expect(battle.rushT).toBeGreaterThan(0);
  });
});
