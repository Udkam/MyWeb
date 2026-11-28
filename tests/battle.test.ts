import { describe, expect, it } from 'vitest';
import { Battle } from '../src/core/battle';
import { emptyMods } from '../src/core/run';
import { mulberry32 } from '../src/core/rng';
import { BOSSES, waveGroups } from '../src/data/bosses';
import { UNIT_LINE_BY_ID } from '../src/data/units';
import type { Unit, UnitLineId } from '../src/core/types';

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
    maxEnergy: 70,
    startEnergy: 20,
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

let nextUid = 50;
function lineUnit(lineId: UnitLineId, star = 1, partial: Partial<Unit> = {}): Unit {
  const line = UNIT_LINE_BY_ID[lineId];
  const mult = star >= 3 ? 1.52 * 1.52 : star === 2 ? 1.52 : 1;
  return hero({
    uid: nextUid++,
    lineId,
    quality: line.tier,
    star,
    maxHp: Math.round(line.hp * mult),
    atk: Math.round(line.atk * mult * 10) / 10,
    range: line.range,
    speed: line.speed,
    interval: line.interval,
    maxEnergy: line.maxEnergy,
    startEnergy: line.startEnergy,
    marks: [],
    pos: { x: line.range > 0.1 ? 0.66 : 0.5, y: 0.7 },
    ...partial,
  });
}

function simulate(battle: Battle, maxSeconds = 90): Battle {
  const steps = Math.ceil(maxSeconds / 0.05);
  for (let i = 0; i < steps && battle.status === 'fighting'; i++) battle.update(0.05);
  return battle;
}

function tick(battle: Battle, seconds = 0.35): void {
  const steps = Math.ceil(seconds / 0.05);
  for (let i = 0; i < steps && battle.status === 'fighting'; i++) battle.update(0.05);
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
    simulate(battle);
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
    simulate(battle, 60);
    expect(battle.status).toBe('defeat');
    expect(battle.hp).toBe(0);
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

describe('v15 energy-based active skills', () => {
  it('auto-casts when energy fills and resets energy with a cast lock', () => {
    const unit = lineUnit('coder', 1, { maxHp: 600, atk: 20, pos: { x: 0.6, y: 0.7 } });
    const battle = new Battle({
      wave: 1,
      units: [unit],
      mods: emptyMods(),
      boss: null,
      groups: [{ mob: 'voice', count: 1 }],
      rng: mulberry32(101),
      hp: 10,
    });
    tick(battle);
    const ally = battle.allies[0];
    ally.energy = ally.maxEnergy;
    battle.update(0.05);
    expect(ally.energy).toBe(0);
    expect(ally.castT).toBeGreaterThan(0);
    expect(battle.skillCasts).toBe(1);
  });

  it('gains energy from normal attacks and from taking hits', () => {
    const unit = lineUnit('firewall', 1, { pos: { x: 0.5, y: 0.7 } });
    const battle = new Battle({
      wave: 1,
      units: [unit],
      mods: emptyMods(),
      boss: null,
      groups: [{ mob: 'voice', count: 1 }],
      rng: mulberry32(102),
      hp: 10,
    });
    for (let i = 0; i < 260; i++) battle.update(0.05);
    const ally = battle.allies[0];
    expect(ally.energy > unit.startEnergy || battle.skillCasts > 0).toBe(true);
  });

  it('skills do not tick down over time while no enemy exists', () => {
    const unit = lineUnit('firewall', 1);
    const battle = new Battle({
      wave: 1,
      units: [unit],
      mods: emptyMods(),
      boss: null,
      groups: [],
      rng: mulberry32(103),
      hp: 10,
    });
    const start = battle.allies[0].energy;
    for (let i = 0; i < 100; i++) battle.update(0.05);
    expect(battle.allies[0].energy).toBe(start);
    expect(battle.skillCasts).toBe(0);
  });
});

describe('v15 core durability rules', () => {
  it('popup flyers bypass the front line, damage the core and count as processed', () => {
    const unit = lineUnit('firewall', 1, { maxHp: 5000, atk: 0.01, pos: { x: 0.5, y: 0.7 } });
    const battle = new Battle({
      wave: 1,
      units: [unit],
      mods: emptyMods(),
      boss: null,
      groups: [{ mob: 'popup', count: 1 }],
      rng: mulberry32(201),
      hp: 10,
    });
    simulate(battle, 30);
    expect(battle.hp).toBeLessThan(10);
    expect(battle.kills).toBe(1);
    expect(battle.enemies).toHaveLength(0);
  });

  it('melee orders beyond block capacity breach and chew the core', () => {
    const unit = lineUnit('regex', 1, { maxHp: 900, atk: 1, range: 0.48, pos: { x: 0.66, y: 0.7 } });
    const battle = new Battle({
      wave: 1,
      units: [unit],
      mods: emptyMods(),
      boss: null,
      groups: [{ mob: 'voice', count: 6 }],
      rng: mulberry32(202),
      hp: 10,
    });
    simulate(battle, 15);
    expect(battle.hp).toBeLessThan(10);
    expect(battle.enemies.some((e) => e.breached) || battle.coreDamage > 0).toBe(true);
  });

  it('core at zero ends the wave in defeat even with living allies', () => {
    const unit = lineUnit('firewall', 1, { maxHp: 5000 });
    const battle = new Battle({
      wave: 1,
      units: [unit],
      mods: emptyMods(),
      boss: null,
      groups: [],
      rng: mulberry32(203),
      hp: 10,
    });
    battle.hp = 0;
    battle.update(0.05);
    expect(battle.status).toBe('defeat');
    expect(battle.allies.length).toBeGreaterThan(0);
  });

  it('clearing the wave with a positive core counts as victory even after all allies fall', () => {
    const unit = lineUnit('coder', 1, { maxHp: 1 });
    const battle = new Battle({
      wave: 1,
      units: [unit],
      mods: emptyMods(),
      boss: null,
      groups: [{ mob: 'voice', count: 1 }],
      rng: mulberry32(204),
      hp: 10,
    });
    tick(battle);
    for (const e of battle.enemies) e.hp = 0;
    battle.allies[0].hp = 0;
    battle.update(0.05);
    expect(battle.status).toBe('victory');
    expect(battle.kills).toBe(1);
  });
});

describe('v15 spotlight-free mutation migrations', () => {
  it('recon basic attacks shatter hotfix shields with 250% shield damage', () => {
    const unit = lineUnit('regex', 1, { atk: 40, range: 0.48, pos: { x: 0.6, y: 0.7 } });
    const battle = new Battle({
      wave: 2,
      units: [unit],
      mods: emptyMods(),
      boss: null,
      groups: [{ mob: 'legacy', count: 1 }],
      rng: mulberry32(301),
      hp: 10,
    });
    battle.debugActivateMutation('hotfix');
    battle.spawnExtra(1, 'legacy');
    for (const e of battle.enemies) e.shield = Math.max(e.shield, 60);
    for (let i = 0; i < 200; i++) battle.update(0.05);
    expect(battle.shieldsBroken).toBeGreaterThan(0);
  });

  it('audit resolves without a spotlight: guard proximity saves the top damage ally', () => {
    const guard = lineUnit('firewall', 1, { pos: { x: 0.5, y: 0.7 } });
    const main = lineUnit('coder', 1, { pos: { x: 0.53, y: 0.71 } });
    const battle = new Battle({
      wave: 2,
      units: [guard, main],
      mods: emptyMods(),
      boss: null,
      groups: [{ mob: 'voice', count: 1 }],
      rng: mulberry32(302),
      hp: 10,
    });
    battle.allies[1].dealt = 100;
    battle.debugActivateMutation('audit');
    expect(battle.audit).not.toBeNull();
    for (let i = 0; i < 70; i++) battle.update(0.05);
    expect(battle.audit?.saved).toBe(true);
    expect(battle.allies[1].bannedT).toBe(0);
  });

  it('notfound fog is revealed by a nearby recon sensor and takes +25% vulnerability', () => {
    const unit = lineUnit('regex', 1, { atk: 0.01, pos: { x: 0.5, y: 0.7 } });
    const battle = new Battle({
      wave: 2,
      units: [unit],
      mods: emptyMods(),
      boss: null,
      groups: [{ mob: 'notfound', count: 1 }],
      rng: mulberry32(303),
      hp: 10,
    });
    tick(battle);
    const fog = battle.enemies[0];
    fog.x = 0.55;
    fog.y = 0.7;
    fog.stealthOn = true;
    battle.update(0.05);
    expect(fog.stealth).toBe(false);
    expect(fog.vulnT).toBeGreaterThan(0);
  });

  it('dualpms fake clone can be revealed by accumulated damage without a spotlight', () => {
    const unit = lineUnit('coder', 1, { maxHp: 5000, atk: 1 });
    const battle = new Battle({
      wave: 10,
      units: [unit],
      mods: emptyMods(),
      boss: BOSSES.find((b) => b.id === 'dualpms')!,
      groups: [],
      rng: mulberry32(304),
      hp: 10,
    });
    const boss = battle.enemies.find((e) => e.isBoss)!;
    boss.hp = boss.maxHp * 0.45;
    battle.update(0.05);
    expect(battle.enemies.length).toBe(2);
    const twin = battle.enemies.find((e) => e.id !== boss.id)!;
    twin.fake = true;
    twin.fakeRevealed = false;
    twin.hp -= twin.maxHp * 0.07;
    battle.update(0.05);
    expect(twin.fakeRevealed).toBe(true);
  });
});

describe('v15 git blame rework', () => {
  it('pulls the closest enemy to the core and applies a Commit mark', () => {
    const git = lineUnit('git', 1, { atk: 30, range: 0.36, pos: { x: 0.7, y: 0.7 } });
    const battle = new Battle({
      wave: 1,
      units: [git],
      mods: emptyMods(),
      boss: null,
      groups: [{ mob: 'voice', count: 1 }],
      rng: mulberry32(401),
      hp: 10,
    });
    tick(battle);
    const enemy = battle.enemies[0];
    enemy.x = 0.5;
    enemy.y = 0.7;
    const xBefore = enemy.x;
    const ally = battle.allies[0];
    ally.energy = ally.maxEnergy;
    battle.update(0.05);
    expect(enemy.x).toBeGreaterThan(xBefore);
    expect(enemy.commitT).toBeGreaterThan(3);
  });
});

describe('v15 early balance A/B', () => {
  it('A: a lone rare unit cannot clear waves 1-2 without core damage or death', () => {
    for (const lineId of ['git', 'daemon', 'docker'] as const) {
      let hp = 10;
      for (const wave of [1, 2] as const) {
        const battle = new Battle({
          wave,
          units: [lineUnit(lineId, 1, { pos: { x: lineId === 'docker' ? 0.5 : 0.55, y: 0.7 } })],
          mods: emptyMods(),
          boss: null,
          groups: waveGroups(wave),
          rng: mulberry32(500 + wave),
          hp,
        });
        simulate(battle, 60);
        const noDamageCleanWin = battle.status === 'victory' && battle.coreDamage === 0 && battle.unitDeaths === 0;
        expect(noDamageCleanWin).toBe(false);
        if (battle.status !== 'victory') break;
        hp = battle.hp;
      }
    }
  });

  it('B: a normal 3-draw squad (5 units after wave income) clears waves 1-3 with the core intact', () => {
    const squad = [
      lineUnit('firewall', 1, { pos: { x: 0.52, y: 0.68 } }),
      lineUnit('coder', 1, { pos: { x: 0.47, y: 0.76 } }),
      lineUnit('crawler', 1, { pos: { x: 0.45, y: 0.6 } }),
      lineUnit('regex', 1, { pos: { x: 0.7, y: 0.62 } }),
      lineUnit('barista', 1, { pos: { x: 0.78, y: 0.78 } }),
    ];
    // 正常备战会顺手买下 2~3 件常用插件（护盾芯片 / 战争手套 / 急救插件箱）
    const mods = { ...emptyMods(), allAtk: 0.1, dmgReduction: 0.08, allyRegen: 0.5 };
    let hp = 10;
    let casts = 0;
    for (const wave of [1, 2, 3] as const) {
      const battle = new Battle({
        wave,
        units: squad.map((u) => ({ ...u, uid: nextUid++ })),
        mods,
        boss: null,
        groups: waveGroups(wave),
        rng: mulberry32(600 + wave),
        hp,
      });
      simulate(battle, 120);
      expect(battle.status).toBe('victory');
      casts += battle.skillCasts;
      hp = battle.hp;
    }
    expect(hp).toBeGreaterThanOrEqual(8);
    expect(casts).toBeGreaterThanOrEqual(2);
  });

  it('B1: the 3-draw opening line clears wave 1 with at most 2 core damage', () => {
    const battle = new Battle({
      wave: 1,
      units: [
        lineUnit('firewall', 1, { pos: { x: 0.52, y: 0.68 } }),
        lineUnit('coder', 1, { pos: { x: 0.47, y: 0.76 } }),
        lineUnit('regex', 1, { pos: { x: 0.7, y: 0.62 } }),
      ],
      mods: emptyMods(),
      boss: null,
      groups: waveGroups(1),
      rng: mulberry32(601),
      hp: 10,
    });
    simulate(battle, 60);
    expect(battle.status).toBe('victory');
    expect(battle.coreDamage).toBeLessThanOrEqual(2);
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
