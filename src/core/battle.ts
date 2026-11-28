import type { BossDef, MarkId, Modifiers, MobDef, MobId, PipeLink, Unit, UnitLineId } from './types';
import { UNIT_LINE_BY_ID } from '../data/units';
import { MOB_BY_ID, type WaveGroup } from '../data/bosses';
import type { Rng } from './rng';
import { clamp, pick } from './rng';
import {
  CALM_ATK_SPEED_MULT,
  CALM_DMG_REDUCTION,
  CALM_REGEN,
  HEAT_ATK_SPEED,
  HEAT_SKILL_DMG,
} from '../data/temperature';
import { sound } from '../audio/sound';

export type BattleStatus = 'fighting' | 'victory' | 'defeat';
export type EnemyVariant = 'normal' | 'elite' | 'mutated';
export type MutationId = 'twin' | 'hotfix' | 'mire' | 'audit' | 'billing';
export type EventKind = 'mode' | 'mutation' | 'chip' | 'boss' | 'tactic' | 'warn' | 'system';

export interface BattleEventLogEntry {
  time: number;
  tag: string;
  kind: EventKind;
  detail: string;
}

export interface MutationDef {
  id: MutationId;
  name: string;
  scope: string;
  detail: string;
  hint: string;
  color: string;
}

export const MUTATIONS: MutationDef[] = [
  {
    id: 'twin',
    name: '双线程紧急插单',
    scope: '持续 8 秒 · 出怪口突变',
    detail: '隧道门开启上下双并发通道，额外加塞 4 只高移速「60秒语音条」，期间出怪间隔缩短 35%。',
    hint: '建议切 1.8 超频或布置守卫前排清场',
    color: '#E04832',
  },
  {
    id: 'hotfix',
    name: '线上热修防弹壳',
    scope: '本波后续入场敌军',
    detail: '本波后续刷出的所有普通/精英阻塞体自带 30% 最大生命蓝白护盾。',
    hint: '检索位普攻或任意主动技能命中护盾可造成 250% 破盾伤害',
    color: '#2563EB',
  },
  {
    id: 'mire',
    name: '架构推翻泥潭',
    scope: '持续 9 秒 · 战场地形变更',
    detail: '战场中段 x:0.36..0.62 生成重构泥潭区：友军攻速 -25%，但后排远程子弹飞越泥潭命中 +30% 伤害。',
    hint: '后排流大优，近战建议切 0.1 严谨稳血',
    color: '#9333EA',
  },
  {
    id: 'audit',
    name: '突发审查 · Claude 封号风控扫描',
    scope: '预警 2.5 秒后冻结 4.5 秒',
    detail: '合规探针锁定当前累计伤害最高的 1 名友军；倒计时结束时若其不在守卫附近、未连管道且无住宅 IP 护身符，则冻结 3.5 秒。',
    hint: '把主力放在守卫 0.18 半径内、接入工作流管道或装备纯净住宅 IP 护身符即可免封',
    color: '#E04832',
  },
  {
    id: 'billing',
    name: '计费刺客 · Context 烧钱税',
    scope: '持续至刺客被击杀',
    detail: '立即刷出 2 只金色账单光环的精英「死锁齿轮」；存活期间 1.8 超频过热增速翻倍，每击杀 1 只当场爆出 +35 Token 补贴。',
    hint: '用主动技能集火秒杀回收补贴',
    color: '#C87A0A',
  },
];

export interface BattleAlly {
  id: number;
  unit: Unit | null;
  lineId: UnitLineId;
  quality: string;
  star: number;
  marks: MarkId[];
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  range: number;
  speed: number;
  interval: number;
  energy: number;
  maxEnergy: number;
  castT: number;
  beacon: boolean;
  beamCount: number;
  atkTimer: number;
  stunT: number;
  shield: number;
  hasteT: number;
  hasteMul: number;
  flash: number;
  dealt: number;
  kills: number;
  facing: 1 | -1;
  walkT: number;
  lifetime: number;
  temp: boolean;
  regen: number;
  hallu: boolean;
  distractT: number;
  distractCd: number;
  invulnT: number;
  lowHpTriggered: boolean;
  atkCount: number;
  iterT: number;
  chillT: number;
  bannedT: number;
}

export interface BattleEnemy {
  id: number;
  mobId: MobId;
  mob: MobDef;
  boss: BossDef | null;
  isBoss: boolean;
  fake: boolean;
  fakeRevealed: boolean;
  variant: EnemyVariant;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  range: number;
  speed: number;
  interval: number;
  atkTimer: number;
  stunT: number;
  slowT: number;
  flash: number;
  stealth: boolean;
  stealthT: number;
  stealthOn: boolean;
  auraT: number;
  abilityTimer: number;
  specialTimer: number;
  splitDone: number;
  scale: number;
  phase: number;
  coreTimer: number;
  atCore: boolean;
  breached: boolean;
  engageT: number;
  beam: { targetId: number; t: number; dur: number; x: number; y: number } | null;
  vulnT: number;
  commitT: number;
  dustT: number;
  scanT: number;
  shield: number;
  spawnT: number;
  billing?: boolean;
}

export interface BattleProjectile {
  id: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  txId: number;
  team: 'ally' | 'enemy';
  speed: number;
  dmg: number;
  sourceId: number;
  kind: 'arrow' | 'orb' | 'dark' | 'bolt';
  color: string;
  t: number;
  pierce: boolean;
  mire?: boolean;
}

export type EffectKind =
  | 'slash'
  | 'ring'
  | 'heal'
  | 'stun'
  | 'meteor'
  | 'beam'
  | 'shield'
  | 'dash'
  | 'explosion'
  | 'poison'
  | 'spawn'
  | 'reveal'
  | 'slam'
  | 'rainbow'
  | 'pipe';

export interface BattleEffect {
  kind: EffectKind;
  x: number;
  y: number;
  t: number;
  dur: number;
  r: number;
  color: string;
}

export interface BattleFloat {
  x: number;
  y: number;
  text: string;
  color: string;
  t: number;
  dur: number;
  big: boolean;
}

export interface BattleZone {
  x: number;
  y: number;
  r: number;
  armT: number;
  fireT: number;
  dmg: number;
  kind: 'meteor' | 'poison' | 'bsod';
  team: 'ally' | 'enemy';
  fired: boolean;
  color: string;
}

export interface BattleConfig {
  wave: number;
  units: Unit[];
  mods: Modifiers;
  boss: BossDef | null;
  groups: WaveGroup[];
  rng: Rng;
  hp: number;
  tempIndex?: 0 | 1 | 2;
  hallucinationOverload?: boolean;
  pipes?: PipeLink[];
  terminalUids?: number[];
  pipeline?: boolean;
  healNerf?: boolean;
  pressure?: boolean;
  bountyNote?: string;
  /** 热修破盾攻坚：本波前 4 名入场敌军自带 35% 生命护盾。 */
  breakerShields?: boolean;
}

let tempId = -1;

function dist(ax: number, ay: number, bx: number, by: number): number {
  const dx = (ax - bx) * 1.6;
  const dy = ay - by;
  return Math.hypot(dx, dy);
}

export class Battle {
  readonly wave: number;
  readonly mods: Modifiers;
  readonly boss: BossDef | null;
  readonly rng: Rng;
  total: number;
  tempIndex: 0 | 1 | 2;
  halluOverload: boolean;
  hp: number;
  readonly initialHp: number;
  coreDamage = 0;
  unitDeaths = 0;
  shieldsBroken = 0;
  skillCasts = 0;
  breachBites = 0;
  popupBites = 0;
  readonly initialUnits: number;
  kills = 0;
  status: BattleStatus = 'fighting';
  elapsed = 0;
  allies: BattleAlly[] = [];
  enemies: BattleEnemy[] = [];
  projectiles: BattleProjectile[] = [];
  effects: BattleEffect[] = [];
  floats: BattleFloat[] = [];
  zones: BattleZone[] = [];
  spawnQueue: { mobId: MobId; at: number; variant?: EnemyVariant }[] = [];
  spawned = 0;
  spawnPausedT = 0;
  rushT = 0;
  coreFlashT = 0;
  private breakerShieldsLeft = 0;
  private radarT = 0;
  readonly pipes: PipeLink[];
  readonly terminalUids: Set<number>;
  readonly pipeline: boolean;
  readonly healNerf: boolean;
  readonly enemySpeedMul: number;
  oracleUsed = false;
  auditShieldUsed = false;
  injectShieldUsed = false;
  rush429Triggered = false;
  rush429T = 0;

  // ── 需求变更 / 实时战报 ────────────────────────────────────
  lastSpawnAt = -9;
  lastSpawnKind: 'normal' | 'elite' | 'boss' = 'normal';
  mutations: { id: MutationId; at: number; warned: boolean; started: boolean }[] = [];
  mutationWarn: { id: MutationId; t: number; dur: number } | null = null;
  hotfixActive = false;
  mireT = 0;
  twinT = 0;
  audit: { allyId: number; t: number; dur: number; resolved: boolean; saved: boolean } | null = null;
  eventLog: BattleEventLogEntry[] = [];
  tokenDrops = 0;
  dmgTaken = 0;
  totalDealt = 0;
  dpsWindow: { t: number; dps: number; hot: boolean }[] = [];
  private lastDealtSnapshot = 0;
  private dealtAccum = 0;
  private dealtBank = 0;
  private lastAliveDealtSum = 0;
  private guardCharge = new Map<number, number>();
  private chainBuff = new Map<number, number>();
  private nextSplash = new Set<number>();
  private nextDpsAt = 1;
  private hotSeconds = new Set<number>();

  private spawnTimer = 0;
  private nextEnemyId = 1;
  private nextProjectileId = 1;

  constructor(cfg: BattleConfig) {
    this.wave = cfg.wave;
    this.mods = cfg.mods;
    this.boss = cfg.boss;
    this.rng = cfg.rng;
    this.hp = cfg.hp;
    this.initialHp = cfg.hp;
    this.tempIndex = cfg.tempIndex ?? 1;
    this.pipes = (cfg.pipes ?? []).map((p) => ({ ...p }));
    this.terminalUids = new Set(cfg.terminalUids ?? []);
    this.pipeline = cfg.pipeline ?? false;
    this.healNerf = cfg.healNerf ?? false;
    this.enemySpeedMul = cfg.pressure ? 1.15 : 1;
    this.halluOverload = (cfg.hallucinationOverload ?? false) && this.mods.maxwell <= 0;
    const allyCount = cfg.units.length;
    this.initialUnits = allyCount;
    for (const unit of cfg.units) {
      this.allies.push(this.spawnAlly(unit, allyCount));
    }
    this.breakerShieldsLeft = cfg.breakerShields ? 4 : 0;
    if (this.mods.tacticBeacon > 0 && this.allies.length > 0) {
      const byAtk = [...this.allies].sort((x, y) => y.atk - x.atk)[0];
      const byHp = [...this.allies].sort((x, y) => y.maxHp - x.maxHp).find((a) => a !== byAtk) ?? byAtk;
      for (const beacon of new Set([byAtk, byHp])) {
        beacon.beacon = true;
        beacon.interval /= 1.25;
        this.effect('ring', beacon.x, beacon.y, 0, 0.7, '#FBBF24');
      }
    }
    if (this.mods.vonNeumann > 0 && this.allies.length > 0) {
      this.spawnVonNeumannClone();
    }
    let t = 0.2;
    if (cfg.boss) {
      this.spawnBoss(cfg.boss);
    }
    for (let gi = 0; gi < cfg.groups.length; gi++) {
      const group = cfg.groups[gi];
      for (let i = 0; i < group.count; i++) {
        this.spawnQueue.push({ mobId: group.mob, at: t, variant: group.elite ? 'elite' : 'normal' });
        t += 0.32 + this.rng() * 0.34;
      }
      // 兵种编队之间留出小波推进节奏（第 1 波 6 语音 + 2 大饼 分两小波）
      if (gi < cfg.groups.length - 1) t += 0.85;
    }
    this.total = cfg.groups.reduce((s, g) => s + g.count, 0) + (cfg.boss ? 1 : 0);
    if (cfg.pressure) {
      this.spawnMob('legacy', 'elite');
      this.spawnMob('oom', 'elite');
      this.total += 2;
      this.logEvent('warn', '🧪 高压红蓝压测生效', '额外增派 2 只精英阻塞体 · 全体敌军移速 +15%');
    }
    this.scheduleMutations();
    const tempName = ['0.1 严谨', '0.7 标准', '1.8 超频'][this.tempIndex];
    this.logEvent(
      'mode',
      `▶ 第 ${cfg.wave} 波开战 · 运行模式 ${tempName}`,
      `${cfg.bountyNote ? `悬赏【${cfg.bountyNote}】生效 · ` : ''}敌军 ${this.total} 个单位正在涌入`,
    );
    if (cfg.boss) this.logEvent('boss', `☠ ${cfg.boss.name} 降临`, `${cfg.boss.epithet} · 基础生命 ${this.enemies.find((e) => e.isBoss)?.maxHp ?? cfg.boss.hp}`);
    this.applySupportPipes();
  }

  private scheduleMutations(): void {
    const order: MutationId[] = ['twin', 'hotfix', 'mire', 'audit', 'billing'];
    if (this.boss) {
      const picks: MutationId[] = this.wave >= 10 ? ['audit', 'billing'] : ['mire', 'audit'];
      this.mutations = picks.map((id, i) => ({ id, at: i === 0 ? 6 : 15, warned: false, started: false }));
    } else if (this.wave >= 3) {
      this.mutations = [{ id: order[(this.wave - 2) % order.length], at: 6, warned: false, started: false }];
    }
  }

  private logEvent(kind: EventKind, tag: string, detail: string): void {
    this.eventLog.push({ time: Math.max(0, this.elapsed), tag, kind, detail });
    if (this.eventLog.length > 80) this.eventLog.shift();
    this.hotSeconds.add(Math.floor(this.elapsed));
  }

  private mutationDef(id: MutationId): MutationDef {
    return MUTATIONS.find((m) => m.id === id) ?? MUTATIONS[0];
  }

  private activateMutation(id: MutationId): void {
    const def = this.mutationDef(id);
    this.logEvent('mutation', `⚠️ 需求变更【${def.name}】`, def.detail);
    this.float(0.5, 0.36, `需求变更 · ${def.name}`, def.color, true);
    this.effect('ring', 0.5, 0.6, 0, 0.9, def.color);
    switch (id) {
      case 'twin': {
        this.twinT = 8;
        for (let i = 0; i < 4; i++) {
          this.spawnMob('voice', 'mutated', { speedMul: 1.5 });
        }
        this.total += 4;
        for (const q of this.spawnQueue) q.at = Math.max(this.elapsed + 0.05, q.at - 1.2);
        break;
      }
      case 'hotfix': {
        this.hotfixActive = true;
        break;
      }
      case 'mire': {
        this.mireT = 9;
        break;
      }
      case 'audit': {
        let best: BattleAlly | null = null;
        for (const a of this.allies) if (!a.temp && (!best || a.dealt > best.dealt)) best = a;
        if (best) {
          this.audit = { allyId: best.id, t: 0, dur: 2.5, resolved: false, saved: false };
          this.float(best.x, best.y - 0.09, '⚠ ACCOUNT AUDIT 2.5s', '#E04832', true);
        }
        break;
      }
      case 'billing': {
        for (let i = 0; i < 2; i++) {
          this.spawnMob('loop', 'mutated', { billing: true, speedMul: 1.1 });
        }
        this.total += 2;
        break;
      }
    }
  }

  private spawnVonNeumannClone(): void {
    let best = this.allies[0];
    for (const a of this.allies) if (a.atk > best.atk) best = a;
    const clone: BattleAlly = {
      ...best,
      id: tempId--,
      unit: null,
      temp: false,
      x: clamp(best.x - 0.05, 0.06, 0.94),
      y: clamp(best.y + 0.04, 0.44, 0.92),
      marks: best.marks.slice(),
      dealt: 0,
      kills: 0,
      lifetime: 999,
      invulnT: 0,
      lowHpTriggered: false,
      atkCount: 0,
      iterT: best.iterT,
      chillT: 0,
    };
    this.allies.push(clone);
    this.effect('spawn', clone.x, clone.y, 0.6, 0.15, '#C026D3');
    this.float(clone.x, clone.y - 0.06, '自复制探针', '#9333EA', true);
  }

  private spawnAlly(unit: Unit, allyCount: number): BattleAlly {
    const marks = unit.marks;
    const hasMark = (m: MarkId) => marks.includes(m);
    const atkMul =
      1 +
      this.mods.allAtk +
      this.mods.armyAtkPerUnit * Math.max(0, allyCount - 1) +
      (hasMark('swarm') ? 0.08 : 0) +
      (hasMark('venom') ? 0.06 : 0) +
      (hasMark('prism') ? 0.1 : 0);
    const speedMul = 1 + this.mods.allySpeed + (hasMark('charge') ? 0.12 : 0);
    const heatSpeed = this.tempIndex === 2 ? HEAT_ATK_SPEED : 1;
    const calmSpeed = this.tempIndex === 0 ? CALM_ATK_SPEED_MULT : 1;
    const regen =
      this.mods.allyRegen +
      (hasMark('regen') ? 1.5 : 0) +
      (this.tempIndex === 0 ? CALM_REGEN : 0) +
      (this.mods.maxwell > 0 ? unit.maxHp * 0.02 : 0);
    const maxHp = Math.round(unit.maxHp * (hasMark('prism') ? 1.1 : 1));
    return {
      id: unit.uid,
      unit,
      lineId: unit.lineId,
      quality: unit.quality,
      star: unit.star,
      marks: marks.slice(),
      x: unit.pos.x,
      y: unit.pos.y,
      hp: maxHp,
      maxHp,
      atk: unit.atk * atkMul,
      range: unit.range,
      speed: unit.speed * speedMul,
      interval: unit.interval / (hasMark('haste') ? 1.12 : 1) / (hasMark('drone') ? 1.08 : 1) / heatSpeed / calmSpeed,
      energy: clamp(unit.startEnergy + this.mods.startEnergyBonus, 0, unit.maxEnergy),
      maxEnergy: unit.maxEnergy,
      castT: 0,
      beacon: false,
      beamCount: 0,
      atkTimer: this.rng() * 0.4,
      stunT: 0,
      shield: 0,
      hasteT: 0,
      hasteMul: 0,
      flash: 0,
      dealt: 0,
      kills: 0,
      facing: 1,
      walkT: this.rng() * 6,
      lifetime: 999,
      temp: false,
      regen,
      hallu: unit.hallucinated,
      distractT: 0,
      distractCd: 4 + this.rng() * 4,
      invulnT: 0,
      lowHpTriggered: false,
      atkCount: 0,
      iterT: 3,
      chillT: 0,
      bannedT: 0,
    };
  }

  private spawnBoss(def: BossDef): void {
    // 中期 Boss 使用基础生命（1850~2100）；终局 Boss 在此之上 +2350（4200~4450）
    const hp = def.hp + (this.wave >= 10 ? 2350 : 0);
    this.enemies.push({
      id: this.nextEnemyId++,
      mobId: 'voice',
      mob: MOB_BY_ID.voice,
      boss: def,
      isBoss: true,
      fake: false,
      fakeRevealed: false,
      variant: 'normal',
      x: 0.9,
      y: 0.55,
      hp,
      maxHp: hp,
      atk: (this.wave >= 10 ? def.atk * 1.024 : def.atk) * 0.6,
      range: 0.16,
      speed: def.speed,
      interval: 2.4,
      atkTimer: 1.5,
      stunT: 0,
      slowT: 0,
      flash: 0,
      stealth: false,
      stealthT: 0,
      stealthOn: false,
      auraT: 0,
      abilityTimer: this.rng() * 2 + 2,
      specialTimer: 0,
      splitDone: 0,
      scale: 2.1,
      phase: 0,
      coreTimer: 0,
      atCore: false,
      breached: false,
      engageT: 0,
      beam: null,
      vulnT: 0,
      commitT: 0,
      dustT: 0,
      scanT: 0,
      shield: 0,
      spawnT: 0,
    });
    this.spawned += 1;
    this.lastSpawnAt = this.elapsed;
    this.lastSpawnKind = 'boss';
    this.effect('spawn', 0.9, 0.55, 0.8, 0.18, '#B388FF');
    sound.play('bossWarning');
  }

  setBattleTemp(index: 0 | 1 | 2): void {
    if (this.tempIndex === index) return;
    this.tempIndex = index;
    const names = ['0.1 严谨', '0.7 标准', '1.8 超频'];
    this.logEvent(
      'mode',
      index === 2 ? '🔥 切换至 1.8 超频' : index === 0 ? '🛡 切换至 0.1 严谨' : '▶ 切换至 0.7 标准',
      index === 2 ? '全队攻速与技伤 +35%（团队 DPS 跃升，注意过热）' : index === 0 ? '减伤 +15% / 每秒回复 0.5 / 攻速 -8%' : names[index],
    );
  }

  // ── 主循环 ──────────────────────────────────────────────────
  update(dt: number): void {
    if (this.status !== 'fighting') return;
    const step = clamp(dt, 0, 0.05);
    this.elapsed += step;
    this.spawnTimer += step;
    if (this.spawnPausedT > 0) {
      this.spawnPausedT = Math.max(0, this.spawnPausedT - step);
      for (const q of this.spawnQueue) q.at += step;
    }
    if (this.rushT > 0) this.rushT = Math.max(0, this.rushT - step);
    if (this.coreFlashT > 0) this.coreFlashT = Math.max(0, this.coreFlashT - step);
    while (this.spawnQueue.length > 0 && this.spawnQueue[0].at <= this.elapsed) {
      const next = this.spawnQueue.shift();
      if (!next) break;
      this.spawnMob(next.mobId, next.variant ?? 'normal');
    }
    this.updateMutations(step);
    if (!this.rush429Triggered && this.total >= 8 && this.wave >= 2 && this.kills >= Math.ceil(this.total * 0.5)) {
      this.trigger429();
    }
    if (this.rush429T > 0) this.rush429T = Math.max(0, this.rush429T - step);
    this.updateAllies(step);
    this.updateEnemies(step);
    this.updateProjectiles(step);
    this.updateZones(step);
    this.trackDps();
    for (const e of this.effects) e.t += step;
    this.effects = this.effects.filter((e) => e.t < e.dur);
    for (const f of this.floats) f.t += step;
    this.floats = this.floats.filter((f) => f.t < f.dur);
    if (this.hp <= 0) {
      this.hp = 0;
      this.status = 'defeat';
      return;
    }
    if (this.spawnQueue.length === 0 && this.enemies.length === 0) {
      // 核心耐久才是防线：清场时只要核心 > 0 即守线成功，即便友军已全灭
      this.status = this.kills >= this.total && this.hp > 0 ? 'victory' : 'defeat';
    }
  }

  private updateMutations(dt: number): void {
    for (const m of this.mutations) {
      if (!m.warned && this.elapsed >= m.at - 2) {
        m.warned = true;
        this.mutationWarn = { id: m.id, t: 0, dur: 2 };
        const def = this.mutationDef(m.id);
        this.logEvent('warn', `🕒 预警【${def.name}】`, `${def.scope} · ${def.hint}`);
      }
      if (!m.started && this.elapsed >= m.at) {
        m.started = true;
        this.activateMutation(m.id);
      }
    }
    if (this.mutationWarn) {
      this.mutationWarn.t += dt;
      if (this.mutationWarn.t >= this.mutationWarn.dur) this.mutationWarn = null;
    }
    if (this.twinT > 0) this.twinT = Math.max(0, this.twinT - dt);
    if (this.mireT > 0) this.mireT = Math.max(0, this.mireT - dt);
    if (this.audit) {
      const a = this.audit;
      if (!a.resolved) {
        a.t += dt;
        const ally = this.allies.find((x) => x.id === a.allyId);
        if (!ally || ally.hp <= 0) {
          a.resolved = true;
        } else if (a.t >= a.dur) {
          a.resolved = true;
          const guarded = this.allies.some(
            (m) => m !== ally && m.hp > 0 && this.roleOf(m) === 'guard' && dist(m.x, m.y, ally.x, ally.y) <= 0.18,
          );
          const piped = this.pipes.some((p) => p.fromUid === ally.id || p.toUid === ally.id);
          if (guarded || piped) {
            a.saved = true;
            ally.hasteT = 4;
            ally.hasteMul = 0.25;
            this.effect('shield', ally.x, ally.y, 0, 0.8, '#7EF0B0');
            this.float(ally.x, ally.y - 0.09, '代理掩护成功 · 攻速 +25%', '#149660', true);
            this.logEvent(
              'tactic',
              `🛡 掩护【${UNIT_LINE_BY_ID[ally.lineId].name}】规避风控`,
              guarded ? '守卫贴身掩护完成代理伪装，反获攻速 +25%（4s）' : '工作流管道掩护完成代理伪装，反获攻速 +25%（4s）',
            );
          } else if (this.mods.auditShield > 0 && !this.auditShieldUsed) {
            this.auditShieldUsed = true;
            a.saved = true;
            this.effect('shield', ally.x, ally.y, 0, 0.9, '#93C5FD');
            this.float(ally.x, ally.y - 0.09, '住宅 IP 护身符 · 免封', '#2563EB', true);
            this.logEvent('chip', '🧿 住宅 IP 护身符生效', '纯净住宅 IP 伪装代理，完全免疫本次风控封禁');
          } else {
            ally.bannedT = 3.5;
            this.effect('stun', ally.x, ally.y, 0, 0.6, '#E04832');
            this.float(ally.x, ally.y - 0.09, 'ACCOUNT BANNED · 冻结 3.5s', '#E04832', true);
            this.logEvent('warn', `🔒【${UNIT_LINE_BY_ID[ally.lineId].name}】被风控封禁`, '孤立无掩护 · 无法普攻与回能 3.5s');
          }
        }
      } else if (a.t > a.dur + 2.5) {
        this.audit = null;
      } else {
        a.t += dt;
      }
    }
  }

  billingHeat(): boolean {
    return this.tempIndex === 2 && this.enemies.some((e) => e.billing && e.hp > 0);
  }

  private trackDps(): void {
    const aliveSum = this.allies.reduce((s, a) => s + a.dealt, 0);
    // 阵亡单位从 allies 中移除后其累计伤害不能消失：用单调增量银行结算总伤害
    this.dealtBank += Math.max(0, aliveSum - this.lastAliveDealtSum);
    this.lastAliveDealtSum = aliveSum;
    this.totalDealt = this.dealtBank;
    this.dealtAccum += Math.max(0, this.totalDealt - this.lastDealtSnapshot);
    this.lastDealtSnapshot = this.totalDealt;
    if (this.elapsed >= this.nextDpsAt) {
      const dps = Math.round(this.dealtAccum);
      this.dpsWindow.push({ t: Math.floor(this.nextDpsAt) - 1, dps, hot: this.hotSeconds.has(Math.floor(this.nextDpsAt) - 1) });
      if (this.dpsWindow.length > 20) this.dpsWindow.shift();
      this.dealtAccum = 0;
      this.nextDpsAt += 1;
    }
  }

  /** 429 并发洪流：过半时从故障隧道门涌出盾卫+后排+突袭混编小队。 */
  private trigger429(): void {
    this.rush429Triggered = true;
    this.rush429T = 4;
    this.logEvent('warn', '🌊 429 并发洪流警报', '过半敌军已清 · 盾卫/后排/突袭混编小队从隧道门涌出');
    const squad: MobId[] = ['legacy', 'rainbow', 'null', 'voice'];
    for (let i = 0; i < squad.length; i++) {
      this.spawnQueue.push({ mobId: squad[i], at: this.elapsed + 0.1 + i * 0.22 });
    }
    this.total += squad.length;
    this.float(0.82, 0.32, '429 并发洪流警报！', '#E04832', true);
    this.effect('ring', 0.9, 0.6, 0, 0.8, '#E04832');
    this.rushT = Math.max(this.rushT, 2.5);
  }

  private stunAllEnemies(seconds: number): void {
    for (const e of this.enemies) {
      e.stunT = Math.max(e.stunT, seconds);
      this.effect('stun', e.x, e.y, 0, 0.5, '#67E8F9');
    }
  }

  private spawnMob(
    mobId: MobId,
    variant: EnemyVariant = 'normal',
    opts: { speedMul?: number; billing?: boolean; at?: { x: number; y: number } } = {},
  ): void {
    const mob = MOB_BY_ID[mobId];
    const hpScale = 1 + (this.wave - 1) * 0.32;
    const atkScale = 1 + (this.wave - 1) * 0.14;
    const elite = variant === 'elite';
    const hp = Math.round(mob.hp * hpScale * (elite ? 1.75 : 1));
    let shield = this.hotfixActive ? Math.round(hp * 0.3) : 0;
    if (this.breakerShieldsLeft > 0) {
      this.breakerShieldsLeft -= 1;
      shield = Math.max(shield, Math.round(hp * 0.35));
    }
    this.enemies.push({
      id: this.nextEnemyId++,
      mobId,
      mob,
      boss: null,
      isBoss: false,
      fake: false,
      fakeRevealed: false,
      variant,
      x: opts.at ? opts.at.x : 0.88 + this.rng() * 0.05,
      y: opts.at ? opts.at.y : 0.48 + this.rng() * 0.4,
      hp,
      maxHp: hp,
      atk: mob.atk * atkScale * (elite ? 1.3 : 1) * 0.82,
      range: mob.range,
      speed: mob.speed * (opts.speedMul ?? 1),
      interval: mob.interval,
      atkTimer: this.rng() * 0.8,
      stunT: 0,
      slowT: 0,
      flash: 0,
      stealth: false,
      stealthT: 0.8 + this.rng() * 1.6,
      stealthOn: mob.behavior === 'stealth',
      auraT: 0,
      abilityTimer: 2,
      specialTimer: 0,
      splitDone: 0,
      scale: mob.scale,
      phase: mobId === 'oom' || mobId === 'notfound' || mobId === 'mergeconflict' ? 0 : this.rng() * Math.PI * 2,
      coreTimer: 0,
      atCore: false,
      breached: false,
      engageT: 0,
      beam: null,
      vulnT: 0,
      commitT: 0,
      dustT: 0,
      scanT: 0,
      shield,
      spawnT: 0,
      billing: opts.billing,
    });
    this.spawned += 1;
    this.lastSpawnAt = this.elapsed;
    this.lastSpawnKind = elite ? 'elite' : 'normal';
    this.effect('spawn', 0.9, 0.6, 0.5, 0.12, '#B388FF');
  }

  // ── 我方 ────────────────────────────────────────────────────
  private nearestEnemy(
    x: number,
    y: number,
    filter?: (e: BattleEnemy) => boolean,
    preferThreats = false,
  ): BattleEnemy | null {
    const candidates = filter ? this.enemies.filter(filter) : this.enemies;
    // 远程点杀优先级：突破防线/绕后飞向核心的工单先于正面洪流处理
    const threats = preferThreats
      ? candidates.filter((e) => e.breached || e.atCore || e.mobId === 'popup')
      : [];
    const pool = threats.length > 0 ? threats : candidates;
    let best: BattleEnemy | null = null;
    let bestD = Infinity;
    const hasRealTwin = this.enemies.some((e) => e.fake && !e.fakeRevealed && this.enemies.some((o) => o.isBoss && !o.fake));
    for (const e of pool) {
      let d = dist(x, y, e.x, e.y);
      // 需求分裂症：虚影未识破时自动优先索敌真身
      if (hasRealTwin && e.fake) d += 1;
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  private densestCluster(radius = 0.12): { x: number; y: number } {
    let best = { x: 0.75, y: 0.6 };
    let bestCount = -1;
    for (const e of this.enemies) {
      let count = 0;
      for (const o of this.enemies) {
        if (dist(e.x, e.y, o.x, o.y) < radius) count += 1;
      }
      if (count > bestCount) {
        bestCount = count;
        best = { x: e.x, y: e.y };
      }
    }
    return best;
  }

  private roleOf(a: BattleAlly): 'guard' | 'recon' | 'striker' | 'support' {
    return UNIT_LINE_BY_ID[a.lineId].roleTag;
  }

  private pipeDown(uid: number): BattleAlly | null {
    const link = this.pipes.find((p) => p.fromUid === uid);
    if (!link) return null;
    return this.allies.find((a) => a.id === link.toUid) ?? null;
  }

  private applySupportPipes(): void {
    for (const link of this.pipes) {
      const src = this.allies.find((a) => a.id === link.fromUid);
      const dst = this.allies.find((a) => a.id === link.toUid);
      if (!src || !dst) continue;
      if (this.roleOf(src) !== 'support') continue;
      dst.interval /= 1.2;
      dst.regen += dst.maxHp * 0.015;
      this.effect('ring', dst.x, dst.y, 0, 0.6, '#38BDF8');
    }
  }

  /** 🛡 守卫管道：累计承伤达 35% 或释放护盾技时，向下游泵送应急算力包。 */
  private guardPump(uid: number): void {
    const src = this.allies.find((a) => a.id === uid);
    if (!src) return;
    const dst = this.pipeDown(uid);
    if (!dst) return;
    this.gainEnergy(dst, 22);
    dst.shield = Math.max(dst.shield, dst.maxHp * 0.18);
    this.effect('shield', dst.x, dst.y, 0, 0.7, '#7DD3FC');
    this.effect('pipe', dst.x, dst.y, 0, 0.6, '#38BDF8');
    this.float(dst.x, dst.y - 0.08, '异常拦截泵 +22 能量', '#38BDF8', false);
  }

  /** 能量获取：受回能效率与缓存命中印记加成；施法锁定期不叠新能量。 */
  private gainEnergy(a: BattleAlly, amount: number): void {
    if (a.hp <= 0 || a.castT > 0) return;
    const mul = 1 + this.mods.energyGainBonus + (a.marks.includes('focus') ? 0.18 : 0);
    const before = a.energy;
    a.energy = Math.min(a.maxEnergy, a.energy + amount * mul);
    if (before < a.maxEnergy - 0.001 && a.energy >= a.maxEnergy - 0.001) {
      this.effect('ring', a.x, a.y, 0, 0.4, '#FCD34D');
      sound.energyFull();
    }
  }

  /** 🔍 检索管道：暴击或释放技能时锁定目标，并唤醒下游执行位追加协同追击。 */
  private reconStrike(srcId: number, target: BattleEnemy): void {
    const src = this.allies.find((a) => a.id === srcId);
    if (!src || this.roleOf(src) !== 'recon') return;
    const dst = this.pipeDown(srcId);
    if (!dst || this.roleOf(dst) !== 'striker') return;
    target.vulnT = Math.max(target.vulnT, 3);
    this.hitEnemy(target, dst.atk * 0.7, dst, true, { ignoreArmor: true });
    this.effect('beam', target.x, target.y, 0, 0.3, '#67E8F9');
    this.effect('pipe', target.x, target.y, 0, 0.4, '#38BDF8');
    this.float(target.x, target.y - 0.07, 'Context 精准制导', '#67E8F9', false);
  }

  /** ☕ 运维管道：大招时下游同步复刻 50% 效能能量波。 */
  private supportPulse(srcId: number): void {
    const src = this.allies.find((a) => a.id === srcId);
    if (!src || this.roleOf(src) !== 'support') return;
    const dst = this.pipeDown(srcId);
    if (!dst) return;
    for (const e of this.enemies) {
      if (dist(e.x, e.y, dst.x, dst.y) < 0.13) {
        this.hitEnemy(e, src.atk * 0.8, dst, true, { ignoreArmor: true });
      }
    }
    dst.shield = Math.max(dst.shield, dst.maxHp * 0.1);
    this.effect('ring', dst.x, dst.y, 0, 0.7, '#7EF0B0');
    this.effect('pipe', dst.x, dst.y, 0, 0.5, '#7EF0B0');
    this.float(dst.x, dst.y - 0.08, '常驻算力超频 · 复刻波', '#7EF0B0', false);
  }

  /** ⚡ 执行接力：上游击杀后向下游注入暴击伤害与溅射。 */
  private strikerRelay(srcId: number): void {
    const src = this.allies.find((a) => a.id === srcId);
    if (!src || this.roleOf(src) !== 'striker') return;
    const dst = this.pipeDown(srcId);
    if (!dst || this.roleOf(dst) !== 'striker') return;
    this.chainBuff.set(dst.id, this.elapsed + 4);
    this.nextSplash.add(dst.id);
    this.effect('pipe', dst.x, dst.y, 0, 0.6, '#FBBF24');
    this.float(dst.x, dst.y - 0.08, '思维链收割接力', '#FBBF24', false);
  }

  private separateAllies(): void {
    const units = this.allies.filter((a) => !a.temp);
    for (let i = 0; i < units.length; i++) {
      for (let j = i + 1; j < units.length; j++) {
        const a = units[i];
        const b = units[j];
        const dx = (b.x - a.x) * 1.6;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const minSep = 0.068;
        if (d >= minSep || d < 0.0001) continue;
        const push = (minSep - d) * 0.5;
        const ux = dx / d;
        const uy = dy / d;
        a.x = clamp(a.x - (ux * push) / 1.6, 0.05, 0.95);
        a.y = clamp(a.y - uy * push * 1.4, 0.44, 0.92);
        b.x = clamp(b.x + (ux * push) / 1.6, 0.05, 0.95);
        b.y = clamp(b.y + uy * push * 1.4, 0.44, 0.92);
      }
    }
  }

  private separateEnemies(): void {
    const units = this.enemies.filter((e) => !e.isBoss);
    for (let i = 0; i < units.length; i++) {
      for (let j = i + 1; j < units.length; j++) {
        const a = units[i];
        const b = units[j];
        const dx = (b.x - a.x) * 1.6;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const minSep = 0.056;
        if (d >= minSep || d < 0.0001) continue;
        const push = (minSep - d) * 0.5;
        const ux = dx / d;
        const uy = dy / d;
        a.x = clamp(a.x - (ux * push) / 1.6, 0.03, 0.95);
        a.y = clamp(a.y - uy * push * 1.4, 0.4, 0.92);
        b.x = clamp(b.x + (ux * push) / 1.6, 0.03, 0.95);
        b.y = clamp(b.y + uy * push * 1.4, 0.4, 0.92);
      }
    }
  }

  private updateAllies(dt: number): void {
    for (const a of this.allies) {
      if (a.temp) {
        a.lifetime -= dt;
        if (a.lifetime <= 0) a.hp = 0;
      }
      if (a.hp <= 0) continue;
      a.flash = Math.max(0, a.flash - dt);
      if (a.bannedT > 0) {
        a.bannedT = Math.max(0, a.bannedT - dt);
        continue;
      }
      a.stunT = Math.max(0, a.stunT - dt);
      a.hasteT = Math.max(0, a.hasteT - dt);
      a.chillT = Math.max(0, a.chillT - dt);
      a.invulnT = Math.max(0, a.invulnT - dt);
      a.walkT += dt;
      if (a.regen > 0) a.hp = Math.min(a.maxHp, a.hp + a.regen * dt);
      if (a.lineId === 'rsi') {
        a.iterT -= dt;
        if (a.iterT <= 0) {
          a.iterT = 3.5;
          a.atk *= 1.14;
          a.interval /= 1.14;
          a.shield += a.maxHp * 0.1;
          this.effect('ring', a.x, a.y, 0, 0.55, '#67E8F9');
          this.effect('rainbow', a.x, a.y, 0, 0.8, '#9333EA');
          this.float(a.x, a.y - 0.08, 'SELF-REWRITE ×1.18', '#0891B2', true);
        }
      }
      if (a.hallu && this.halluOverload) {
        if (a.distractT > 0) {
          a.distractT = Math.max(0, a.distractT - dt);
          continue;
        }
        a.distractCd -= dt;
        if (a.distractCd <= 0) {
          if (this.rng() < 0.55) {
            a.distractT = 1.5;
            a.distractCd = 5 + this.rng() * 4;
            this.effect('rainbow', a.x, a.y, 0, 1.5, '#B07CFF');
            this.float(a.x, a.y - 0.08, '?', '#DDB6FF', true);
            continue;
          }
          a.distractCd = 2 + this.rng() * 2;
        }
      }
      if (a.stunT > 0) continue;
      a.castT = Math.max(0, a.castT - dt);
      const target = this.nearestEnemy(a.x, a.y, a.range <= 0.1 ? (e) => e.mobId !== 'popup' : undefined, a.range > 0.1);
      if (a.castT <= 0 && a.energy >= a.maxEnergy - 0.001 && target) {
        a.energy = 0;
        a.castT = 0.35;
        this.castSkill(a);
      }
      const chill = a.chillT > 0 ? -0.25 : 0;
      const inMire = this.mireT > 0 && a.x >= 0.36 && a.x <= 0.62;
      const backResonance = this.mods.frontRearResonance > 0 && a.x < 0.42 ? 0.22 : 0;
      const jelly =
        this.mods.jellyHaste > 0 &&
        this.allies.some((o) => o !== a && o.hp > 0 && dist(o.x, o.y, a.x, a.y) < 0.14)
          ? 0.12
          : 0;
      const atkSpeedBoost =
        (a.hasteT > 0 ? a.hasteMul : 0) + chill + (inMire ? -0.25 : 0) + backResonance + jelly;
      a.atkTimer -= dt * (1 + atkSpeedBoost);
      if (!target) continue;
      const corridor = this.spawnQueue.length > 0 && a.range <= 0.1 ? 0.76 : 0.95;
      const targetX = Math.min(target.x, corridor);
      const d = dist(a.x, a.y, targetX, target.y);
      a.facing = targetX > a.x ? 1 : -1;
      const keepDistance = a.range > 0.1;
      if (keepDistance) {
        if (d < a.range * 0.55) {
          const nx = a.x + (a.x - targetX) * 0.35 * dt;
          a.x = clamp(nx, 0.06, 0.94);
        } else if (d > a.range) {
          this.moveToward(a, targetX, target.y, dt);
        }
      } else if (d > a.range * 0.9) {
        this.moveToward(a, targetX, target.y, dt);
      }
      if (d <= a.range * 1.05 && a.atkTimer <= 0) {
        this.allyAttack(a, target);
        a.atkTimer = a.interval / (1 + atkSpeedBoost);
      }
    }
    for (const a of this.allies) {
      if (a.hp <= 0 && a.unit && !a.temp) this.unitDeaths += 1;
    }
    this.allies = this.allies.filter((a) => a.hp > 0);
    this.separateAllies();
  }

  private moveToward(a: BattleAlly, tx: number, ty: number, dt: number): void {
    const d = dist(a.x, a.y, tx, ty);
    if (d < 0.001) return;
    const sp = a.speed * dt * 1.6;
    a.x = clamp(a.x + ((tx - a.x) / d) * sp, 0.05, 0.95);
    a.y = clamp(a.y + ((ty - a.y) / (d / 1.6)) * sp, 0.42, 0.92);
  }

  private allyAttack(a: BattleAlly, target: BattleEnemy): void {
    const line = UNIT_LINE_BY_ID[a.lineId];
    let atk = a.atk;
    if (
      a.lineId === 'mcp' &&
      a.unit?.branch === 'B' &&
      this.allies.some((t) => t.temp && t.lineId === 'mcp')
    ) {
      atk *= 1.15;
    }
    if (a.marks.includes('frost')) {
      target.slowT = Math.max(target.slowT, 0.9);
    }
    if (line.range > 0.1) {
      let kind: BattleProjectile['kind'] = 'arrow';
      if (a.lineId === 'rag' || a.lineId === 'barista') kind = 'orb';
      if (a.lineId === 'pnp') kind = 'bolt';
      let dmg = atk;
      if (this.pipeline && a.x < 0.34) dmg *= 1.2;
      this.projectiles.push({
        id: this.nextProjectileId++,
        x: a.x,
        y: a.y - 0.02,
        tx: target.x,
        ty: target.y,
        txId: target.id,
        team: 'ally',
        speed: a.lineId === 'pnp' ? 0.72 : 0.5,
        dmg,
        sourceId: a.id,
        kind,
        color: a.lineId === 'rag' ? '#7C3AED' : a.lineId === 'pnp' ? '#9333EA' : '#C87A0A',
        t: 0,
        pierce: a.lineId === 'regex' && a.unit?.branch === 'A',
      });
      this.effect('slash', a.x, a.y - 0.01, 0.18, 0.03, line.accent);
      if (this.mods.multiBeam > 0 && a.range > 0.1) {
        a.beamCount += 1;
        if (a.beamCount % 4 === 0) {
          this.projectiles.push({
            id: this.nextProjectileId++,
            x: a.x,
            y: a.y - 0.02,
            tx: target.x + 0.04,
            ty: target.y + 0.04,
            txId: target.id,
            team: 'ally',
            speed: 0.56,
            dmg: atk * 0.55,
            sourceId: a.id,
            kind: 'bolt',
            color: '#A78BFA',
            t: 0,
            pierce: false,
          });
          this.float(a.x, a.y - 0.08, '分光副弹', '#A78BFA', false);
        }
      }
    } else {
      this.hitEnemy(target, atk, a, false, { ignoreArmor: a.lineId === 'pnp', energy: true });
      sound.hit();
      this.effect('slash', target.x, target.y, 0.16, 0.035, line.accent);
      if (a.marks.includes('cleave')) {
        for (const e of this.enemies) {
          if (e.id !== target.id && dist(e.x, e.y, target.x, target.y) < 0.06) {
            this.hitEnemy(e, atk * 0.3, a, false);
          }
        }
      }
    }
    if (a.marks.includes('chain')) {
      a.atkCount += 1;
      if (a.atkCount % 4 === 0) {
        const nearby = this.enemies.filter((e) => e.id !== target.id && dist(a.x, a.y, e.x, e.y) < 0.3).slice(0, 2);
        for (const e of nearby) {
          this.hitEnemy(e, atk * 0.6, a, false, { ignoreArmor: true });
          this.effect('slash', e.x, e.y, 0.1, 0.08, '#4ADE80');
        }
      }
    }
    if (this.nextSplash.has(a.id)) {
      this.nextSplash.delete(a.id);
      for (const e of this.enemies) {
        if (e.id !== target.id && dist(e.x, e.y, target.x, target.y) < 0.08) {
          this.hitEnemy(e, a.atk * 0.4, a, false, { ignoreArmor: true });
        }
      }
      this.float(a.x, a.y - 0.07, '溅射收割', '#FBBF24', false);
    }
    if (this.mods.lifesteal > 0) a.hp = Math.min(a.maxHp, a.hp + a.atk * this.mods.lifesteal);
  }

  private castSkill(a: BattleAlly): void {
    sound.skill();
    this.skillCasts += 1;
    const target = this.densestCluster();
    this.effect('spawn', a.x, a.y, 0.5, 0.03, '#FFE08A');
    const branch = a.unit?.branch;
    if (a.star >= 2 && branch) {
      const line = UNIT_LINE_BY_ID[a.lineId];
      this.effect('ring', a.x, a.y, 0, 0.7, branch === 'A' ? '#2563EB' : '#7C3AED');
      this.float(a.x, a.y - 0.075, `${line.skillName} · ${branch === 'A' ? 'A' : 'B'}`, branch === 'A' ? '#2563EB' : '#7C3AED', false);
    }
    switch (a.lineId) {
      case 'rsi': {
        const victims = [...this.enemies]
          .sort((x, y) => dist(a.x, a.y, x.x, x.y) - dist(a.x, a.y, y.x, y.y))
          .slice(0, 5);
        for (const e of victims) {
          this.hitEnemy(e, a.atk * 2.5, a, true, { ignoreArmor: true });
          this.effect('beam', e.x, e.y, 0, 0.4, '#67E8F9');
        }
        this.effect('rainbow', a.x, a.y, 0, 0.9, '#9333EA');
        this.float(a.x, a.y - 0.09, '超限递归坍缩 · 全队 +20 能量', '#0891B2', true);
        for (const ally of this.allies) this.gainEnergy(ally, 20);
        break;
      }
      case 'pnp': {
        this.effect('ring', a.x, a.y, 0, 0.9, '#9333EA');
        this.effect('ring', target.x, target.y, 0, 0.7, '#C026D3');
        for (const e of this.enemies) {
          if (dist(a.x, a.y, e.x, e.y) > 0.62) continue;
          if (e.isBoss) {
            e.hp -= e.maxHp * 0.07;
            e.vulnT = 3;
            e.flash = 0.2;
            this.float(e.x, e.y - 0.05, `-${Math.round(e.maxHp * 0.08)} 归约`, '#9333EA', true);
          } else {
            const dmg = e.maxHp * 0.35;
            e.hp -= dmg;
            e.flash = 0.16;
            if (e.hp / e.maxHp < 0.2) e.hp = 0;
            this.float(e.x, e.y - 0.04, 'O(1)', '#C026D3', false);
          }
        }
        this.float(a.x, a.y - 0.09, 'NP 完全归约 · O(1) COLLAPSE', '#9333EA', true);
        break;
      }
      case 'coder': {
        const radius = branch === 'A' ? 0.14 : 0.1;
        this.effect('ring', a.x, a.y, 0, 0.65, branch === 'A' ? '#FCD34D' : '#FFE08A');
        let dealt = 0;
        for (const e of this.enemies) {
          if (dist(a.x, a.y, e.x, e.y) < radius) {
            const before = e.hp;
            this.hitEnemy(e, a.atk * 2.1, a, true);
            dealt += Math.max(0, before - e.hp);
          }
        }
        if (branch === 'A' && dealt > 0) {
          a.hp = Math.min(a.maxHp, a.hp + dealt * 0.35);
          this.effect('heal', a.x, a.y, 0, 0.5, '#149660');
        }
        if (branch === 'B') {
          for (let i = 0; i < 3; i++) {
            this.projectiles.push({
              id: this.nextProjectileId++,
              x: a.x + (i - 1) * 0.02,
              y: a.y - 0.02,
              tx: a.x + 0.4,
              ty: a.y + (i - 1) * 0.06,
              txId: -1,
              team: 'ally',
              speed: 0.62,
              dmg: a.atk * 1.1,
              sourceId: a.id,
              kind: 'bolt',
              color: '#2563EB',
              t: 0,
              pierce: true,
            });
          }
          a.atk *= 1.06;
          this.float(a.x, a.y - 0.07, '架构 +6%', '#2563EB', false);
        }
        break;
      }
      case 'firewall': {
        a.shield = a.maxHp * 0.28 * (this.healNerf ? 0.75 : 1);
        this.effect('shield', a.x, a.y, 0, 0.8, '#8AD4FF');
        sound.shieldUp();
        for (const e of this.enemies) {
          if (dist(a.x, a.y, e.x, e.y) < 0.09) {
            e.stunT = Math.max(e.stunT, 1.4);
            e.x = clamp(e.x + 0.035, 0.02, 0.96);
            this.effect('stun', e.x, e.y, 0, 0.5, '#FFE08A');
          }
        }
        if (branch === 'B') {
          const mates = [...this.allies]
            .filter((m) => m !== a)
            .sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)
            .slice(0, 2);
          for (const m of mates) {
            m.shield = Math.max(m.shield, m.maxHp * 0.3 * (this.healNerf && m.range <= 0.1 ? 0.75 : 1));
            this.effect('shield', m.x, m.y, 0, 0.7, '#93C5FD');
          }
        }
        break;
      }
      case 'regex': {
        const base = Math.atan2(target.y - a.y, (target.x - a.x) * 1.6);
        const count = branch === 'B' ? 5 : 1;
        for (let i = 0; i < count; i++) {
          const ang = count === 1 ? base : base + (i - 2) * 0.16;
          const tx = a.x + Math.cos(ang) * 0.3;
          const ty = a.y + Math.sin(ang) * 0.3;
          this.projectiles.push({
            id: this.nextProjectileId++,
            x: a.x,
            y: a.y - 0.02,
            tx,
            ty,
            txId: -1,
            team: 'ally',
            speed: branch === 'A' ? 0.5 : 0.62,
            dmg: a.atk * (branch === 'A' ? 3.2 : branch === 'B' ? 1.1 : 2.35),
            sourceId: a.id,
            kind: 'arrow',
            color: branch === 'A' ? '#0D9488' : '#8FD06A',
            t: 0,
            pierce: true,
          });
        }
        if (branch !== 'B') {
          const v = this.nearestEnemy(a.x, a.y);
          if (v) v.vulnT = Math.max(v.vulnT, 3);
        }
        if (branch === 'A') this.effect('beam', target.x, target.y, 0, 0.35, '#0D9488');
        break;
      }
      case 'rag': {
        const meteorCount = branch === 'A' ? 3 : 1;
        for (let i = 0; i < meteorCount; i++) {
          const mx = i === 0 ? target.x : clamp(target.x + (this.rng() - 0.5) * 0.18, 0.1, 0.9);
          const my = i === 0 ? target.y : clamp(target.y + (this.rng() - 0.5) * 0.12, 0.45, 0.9);
          this.zones.push({
            x: mx,
            y: my,
            r: 0.11,
            armT: 0.55 + i * 0.18,
            fireT: 0,
            dmg: a.atk * 3.1,
            kind: 'meteor',
            team: 'ally',
            fired: false,
            color: '#7C3AED',
          });
          this.effect('meteor', mx, my, 0, 0.7, '#7C3AED');
        }
        if (branch === 'B') {
          for (const ally of this.allies) this.gainEnergy(ally, 18);
          this.float(a.x, a.y - 0.07, '缓存圣歌 · 全队 +18 能量', '#7C3AED', false);
        }
        break;
      }
      case 'crawler': {
        let far: BattleEnemy | null = null;
        let farD = -1;
        for (const e of this.enemies) {
          const d = dist(a.x, a.y, e.x, e.y);
          if (d > farD) {
            farD = d;
            far = e;
          }
        }
        if (far) {
          this.effect('dash', a.x, a.y, 0, 0.3, '#FFD166');
          a.x = clamp(far.x + 0.035 * a.facing, 0.06, this.spawnQueue.length > 0 ? 0.76 : 0.94);
          a.y = far.y;
          const chargeDmg = branch === 'A' ? a.atk * 3.5 : a.atk * 2.4;
          for (const e of this.enemies) {
            if (Math.abs(e.y - far.y) < 0.1) {
              this.hitEnemy(e, chargeDmg, a, true);
              e.stunT = Math.max(e.stunT, 0.4);
            }
          }
          if (branch === 'B') {
            for (const ally of this.allies) {
              if (Math.abs(ally.y - far.y) < 0.14) {
                ally.hasteT = 1.5;
                ally.hasteMul = 0.35;
              }
            }
          }
        }
        break;
      }
      case 'daemon': {
        const ranged = this.enemies.filter((e) => e.range > 0.1);
        const victim = ranged.length > 0 ? pick(this.rng, ranged) : this.enemies[this.enemies.length - 1];
        if (victim) {
          this.effect('dash', a.x, a.y, 0, 0.3, '#66D6A8');
          a.x = clamp(victim.x + 0.035, 0.06, this.spawnQueue.length > 0 ? 0.76 : 0.94);
          a.y = victim.y;
          this.hitEnemy(victim, a.atk * (branch === 'A' ? 4.5 : 2.45), a, true);
          this.effect('slash', victim.x, victim.y, 0.2, 0.1, '#66D6A8');
          if (branch === 'B') {
            this.zones.push({
              x: victim.x,
              y: victim.y,
              r: 0.08,
              armT: 3,
              fireT: 0,
              dmg: a.atk * 0.35,
              kind: 'poison',
              team: 'ally',
              fired: false,
              color: '#149660',
            });
          }
        }
        break;
      }
      case 'barista': {
        const wounded = [...this.allies].sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp).slice(0, 2);
        const healRatio = branch === 'A' ? 0.33 : 0.22;
        for (const w of wounded) {
          const nerf = this.healNerf && w.range <= 0.1 ? 0.75 : 1;
          w.hp = Math.min(w.maxHp, w.hp + w.maxHp * healRatio * nerf);
          if (branch === 'A') w.shield = Math.max(w.shield, w.maxHp * 0.1 * nerf);
          w.hasteT = branch === 'B' ? 6 : 3;
          w.hasteMul = branch === 'B' ? 0.55 : 0.25;
          this.effect('heal', w.x, w.y, 0, 0.5, '#9BE88A');
        }
        this.effect('ring', a.x, a.y, 0, 0.65, '#9BE88A');
        break;
      }
      case 'mcp': {
        const count = 2 + Math.floor(this.mods.mechaBonus) + (branch === 'A' ? 2 : 0) + (branch === 'B' ? 1 : 0);
        for (let i = 0; i < count; i++) {
          const uid = tempId--;
          this.allies.push({
            id: uid,
            unit: null,
            lineId: 'mcp',
            quality: a.quality,
            star: 1,
            marks: [],
            x: clamp(a.x + (this.rng() - 0.5) * 0.16, 0.06, 0.94),
            y: clamp(a.y + (this.rng() - 0.5) * 0.14, 0.44, 0.92),
            hp: a.maxHp * 0.45,
            maxHp: a.maxHp * 0.45,
            atk: a.atk * (branch === 'B' ? 0.6 : 0.45),
            range: 0.12,
            speed: a.speed,
            interval: 0.8,
            energy: 0,
            maxEnergy: 999,
            castT: 0,
            beacon: false,
            beamCount: 0,
            atkTimer: 0.2,
            stunT: 0,
            shield: 0,
            hasteT: 0,
            hasteMul: 0,
            flash: 0,
            dealt: 0,
            kills: 0,
            facing: 1,
            walkT: 0,
            lifetime: branch === 'B' ? 16 : 12,
            temp: true,
            regen: 0,
            hallu: false,
            distractT: 0,
            distractCd: 99,
            invulnT: 0,
            lowHpTriggered: false,
            atkCount: 0,
            iterT: 3,
            chillT: 0,
            bannedT: 0,
          });
          this.effect('spawn', a.x, a.y, 0.4, 0.08, '#FFB35C');
        }
        break;
      }
      case 'docker': {
        const prey = [...this.enemies]
          .filter((e) => !e.isBoss)
          .sort((x, y) => dist(a.x, a.y, x.x, x.y) - dist(a.x, a.y, y.x, y.y))[0];
        a.shield = Math.max(a.shield, a.maxHp * 0.18);
        this.effect('shield', a.x, a.y, 0, 0.8, '#60A5FA');
        sound.shieldUp();
        if (prey) {
          prey.stunT = Math.max(prey.stunT, branch === 'A' ? 3.2 : 2.2);
          prey.vulnT = Math.max(prey.vulnT, branch === 'A' ? 3 : 0);
          this.effect('ring', prey.x, prey.y, 0, 0.7, '#3B82F6');
          this.float(prey.x, prey.y - 0.07, '镜像封装', '#60A5FA', true);
          if (branch === 'B') {
            for (const m of this.allies) m.shield = Math.max(m.shield, m.maxHp * 0.12);
          }
        }
        break;
      }
      case 'git': {
        // git blame：锁定离核心最近的敌军，并向其周边同伙扩散追责标记
        const sorted = [...this.enemies].sort((x, y) => x.x - y.x);
        const anchor = sorted.find((e) => !e.fake) ?? sorted[0];
        if (anchor) {
          const limit = branch === 'A' ? 4 : 3;
          const victims: BattleEnemy[] = [anchor];
          for (const e of sorted) {
            if (victims.length >= limit) break;
            if (e === anchor || victims.includes(e)) continue;
            if (dist(e.x, e.y, anchor.x, anchor.y) < 0.09) victims.push(e);
          }
          for (const e of victims) {
            const pull = e.isBoss ? 0.0175 : 0.035;
            e.x = clamp(e.x + pull, 0.02, 0.96);
            this.hitEnemy(e, a.atk * 1.65, a, true);
            e.commitT = Math.max(e.commitT, 3.5);
            if (branch === 'A') e.slowT = Math.max(e.slowT, 3.5);
            this.effect('ring', e.x, e.y, 0, 0.45, '#F59E0B');
            this.float(e.x, e.y - 0.075, 'Commit 追责 +18%', '#F59E0B', false);
          }
          this.effect('beam', anchor.x, anchor.y, 0, 0.4, '#F59E0B');
          this.float(a.x, a.y - 0.09, 'git blame 差异追责', '#B45309', true);
        }
        if (branch === 'B') {
          const mate = [...this.allies]
            .filter((m) => m !== a && m.hp > 0)
            .sort((x, y) => dist(x.x, x.y, a.x, a.y) - dist(y.x, y.y, a.x, a.y))[0];
          if (mate) {
            mate.shield = Math.max(mate.shield, a.atk * 1.8);
            this.effect('shield', mate.x, mate.y, 0, 0.8, '#FCD34D');
            this.float(mate.x, mate.y - 0.08, 'git stash 缓冲护盾', '#F59E0B', false);
          }
        }
        break;
      }
      case 'sandbox': {
        const c = this.densestCluster(branch === 'A' ? 0.15 : 0.11);
        this.zones.push({
          x: c.x,
          y: c.y,
          r: branch === 'A' ? 0.15 : 0.11,
          armT: 4,
          fireT: 0,
          dmg: a.atk * (branch === 'A' ? 0.9 : 0.65),
          kind: 'poison',
          team: 'ally',
          fired: false,
          color: '#65A30D',
        });
        this.effect('poison', c.x, c.y, 0, 4, '#84CC16');
        this.float(c.x, c.y - 0.07, '虚拟环境溶解池', '#84CC16', true);
        for (const e of this.enemies) if (dist(e.x, e.y, c.x, c.y) < 0.15) e.slowT = Math.max(e.slowT, 2);
        break;
      }
      case 'balancer': {
        const team = this.allies.filter((m) => !m.temp);
        if (team.length > 0) {
          const avg = team.reduce((s, m) => s + m.hp / m.maxHp, 0) / team.length;
          for (const m of team) {
            m.hp = Math.max(1, Math.round(avg * m.maxHp));
            m.hasteT = 4;
            m.hasteMul = branch === 'A' ? 0.35 : 0.2;
            m.shield = Math.max(m.shield, m.maxHp * (branch === 'B' ? 0.15 : 0.1));
            this.effect('heal', m.x, m.y, 0, 0.5, '#38BDF8');
          }
        }
        this.effect('ring', a.x, a.y, 0, 0.8, '#38BDF8');
        this.float(a.x, a.y - 0.09, 'Nginx 反向代理 · 均血折射', '#0891B2', true);
        break;
      }
      case 'cuda': {
        const victims = [...this.enemies]
          .sort((x, y) => x.hp - y.hp)
          .slice(0, branch === 'A' ? 8 : 6);
        for (const e of victims) {
          this.projectiles.push({
            id: this.nextProjectileId++,
            x: a.x,
            y: a.y - 0.02,
            tx: e.x,
            ty: e.y,
            txId: e.id,
            team: 'ally',
            speed: 0.7,
            dmg: a.atk * (branch === 'A' ? 2.3 : 1.95),
            sourceId: a.id,
            kind: 'arrow',
            color: '#4ADE80',
            t: 0,
            pierce: false,
          });
          this.effect('beam', e.x, e.y, 0, 0.25, '#4ADE80');
        }
        if (branch === 'B') {
          for (const m of this.allies) {
            m.hasteT = 4;
            m.hasteMul = 0.2;
          }
        }
        this.float(a.x, a.y - 0.09, '张量并行齐射', '#22C55E', true);
        break;
      }
      case 'zeroday': {
        const prey = [...this.enemies].sort((x, y) => y.hp - x.hp)[0];
        if (prey) {
          prey.shield = 0;
          this.effect('dash', a.x, a.y, 0, 0.3, '#F43F5E');
          a.x = clamp(prey.x + 0.035, 0.06, 0.94);
          a.y = prey.y;
          const before = prey.hp;
          this.hitEnemy(prey, a.atk * (branch === 'A' ? 4.8 : 3.8), a, true, { ignoreArmor: true });
          this.effect('slash', prey.x, prey.y, 0.24, 0.12, '#F43F5E');
          if (prey.hp <= 0) {
            this.tokenDrops += branch === 'A' ? 50 : 25;
            this.float(prey.x, prey.y - 0.08, `+${branch === 'A' ? 50 : 25} Token`, '#FFC94D', true);
          } else if (branch === 'B') {
            a.energy = Math.min(a.maxEnergy, a.energy + a.maxEnergy * 0.4);
            prey.vulnT = 3;
            void before;
          }
        }
        break;
      }
      case 'turing': {
        const best = [...this.allies].filter((m) => !m.temp).sort((x, y) => y.atk - x.atk)[0];
        if (best) {
          this.allies.push({
            id: tempId--,
            unit: null,
            lineId: best.lineId,
            quality: 'prismatic',
            star: best.star,
            marks: best.marks.slice(),
            x: clamp(best.x - 0.05, 0.06, 0.94),
            y: clamp(best.y + 0.05, 0.44, 0.92),
            hp: best.maxHp,
            maxHp: best.maxHp,
            atk: best.atk,
            range: best.range,
            speed: best.speed,
            interval: best.interval,
            energy: 0,
            maxEnergy: 999,
            castT: 0,
            beacon: false,
            beamCount: 0,
            atkTimer: 0.1,
            stunT: 0,
            shield: 0,
            hasteT: 0,
            hasteMul: 0,
            flash: 0,
            dealt: 0,
            kills: 0,
            facing: 1,
            walkT: 0,
            lifetime: 10,
            temp: true,
            regen: 0,
            hallu: false,
            distractT: 0,
            distractCd: 99,
            invulnT: 0,
            lowHpTriggered: false,
            atkCount: 0,
            iterT: 3,
            chillT: 0,
            bannedT: 0,
          });
          this.effect('rainbow', best.x, best.y, 0, 0.9, '#FCD34D');
          this.float(best.x, best.y - 0.09, '停机神谕 · 黄金镜像', '#FBBF24', true);
        }
        for (const m of this.allies) m.shield = Math.max(m.shield, m.maxHp * 0.25);
        this.effect('ring', a.x, a.y, 0, 1, '#FCD34D');
        sound.shieldUp();
        break;
      }
    }
    const role = this.roleOf(a);
    if (role === 'guard') this.guardPump(a.id);
    if (role === 'recon') {
      const t = this.nearestEnemy(a.x, a.y);
      if (t) this.reconStrike(a.id, t);
    }
    if (role === 'support') this.supportPulse(a.id);
  }

  // ── 敌方 ────────────────────────────────────────────────────
  private nearestAlly(x: number, y: number): BattleAlly | null {
    let best: BattleAlly | null = null;
    let bestD = Infinity;
    for (const a of this.allies) {
      const d = dist(x, y, a.x, a.y);
      if (d < bestD) {
        bestD = d;
        best = a;
      }
    }
    return best;
  }

  private updateEnemies(dt: number): void {
    const dead: BattleEnemy[] = [];
    this.radarT += dt;
    if (this.mods.radar > 0 && this.radarT >= 4) {
      this.radarT = 0;
      this.effect('ring', 0.5, 0.62, 0, 0.8, '#67E8F9');
      this.logEvent('tactic', '📡 全域探照雷达扫描', '破除全场隐身与虚影 · 敌军减速 35% 且受伤害 +15%（2.5s）');
      for (const e of this.enemies) {
        e.scanT = Math.max(e.scanT, 2.5);
        e.slowT = Math.max(e.slowT, 2.5);
        if (e.mob.behavior === 'stealth') {
          e.stealthOn = false;
          e.stealthT = 2.8;
        }
        if (e.fake) e.fakeRevealed = true;
      }
    }
    const blockCap = new Map<number, number>();
    const blockUsed = new Map<number, number>();
    for (const a of this.allies) {
      blockCap.set(a.id, a.range > 0.1 ? 0 : this.roleOf(a) === 'guard' ? 3 : 2);
    }
    const reconSensors = this.allies.filter((a) => this.roleOf(a) === 'recon' && a.hp > 0);
    for (const e of this.enemies) {
      if (e.hp <= 0) {
        dead.push(e);
        continue;
      }
      e.flash = Math.max(0, e.flash - dt);
      e.spawnT += dt;
      e.stunT = Math.max(0, e.stunT - dt);
      e.slowT = Math.max(0, e.slowT - dt);
      e.vulnT = Math.max(0, e.vulnT - dt);
      e.commitT = Math.max(0, e.commitT - dt);
      e.dustT = Math.max(0, e.dustT - dt);
      e.scanT = Math.max(0, e.scanT - dt);
      e.engageT = Math.max(0, e.engageT - dt);
      e.auraT = Math.max(0, e.auraT - dt);
      if (e.mobId === 'oom' && e.phase < 3) {
        e.abilityTimer -= dt;
        if (e.abilityTimer <= 0) {
          e.abilityTimer = 3;
          e.phase += 1;
          e.atk *= 1.18;
          e.scale *= 1.18;
          this.effect('ring', e.x, e.y, 0, 0.5, '#F97316');
          this.float(e.x, e.y - 0.07, 'OOM 膨胀 +18%', '#F97316', false);
        }
      }
      if (e.isBoss && e.boss) this.updateBoss(e, dt);
      const nearRecon = reconSensors.some((a) => dist(a.x, a.y, e.x, e.y) < 0.38);
      if (e.mob.behavior === 'stealth') {
        if (nearRecon && e.stealthOn) {
          e.stealthOn = false;
          e.stealthT = 2.8;
          e.vulnT = Math.max(e.vulnT, 2.5);
          this.effect('reveal', e.x, e.y, 0, 0.5, '#67E8F9');
          this.float(e.x, e.y - 0.06, '检索感知 · 破隐易伤', '#67E8F9', false);
        }
        e.stealthT -= dt;
        if (e.stealthT <= 0) {
          e.stealthOn = !e.stealthOn;
          e.stealthT = e.stealthOn ? 1.4 : 2.8;
        }
        e.stealth = e.stealthOn && !nearRecon && this.mods.ghostReveal <= 0;
      }
      if (e.stunT > 0) continue;
      const slowMul = e.scanT > 0 ? 0.65 : e.slowT > 0 ? 0.5 : 1;
      const rushMul = this.rushT > 0 ? 1.4 : 1;
      const auraMul = e.auraT > 0 ? 1.25 : 1;
      // 绕后渗透：流氓弹窗飞蝠无视地面阻挡直扑核心，仅能被远程射程拦截
      if (e.mobId === 'popup') {
        if (e.x > 0.1) {
          e.phase += dt * 5;
          const sp = e.speed * slowMul * this.enemySpeedMul * dt * 1.4;
          e.x = Math.max(0.04, e.x - sp);
          e.y = clamp(e.y + (0.56 - e.y) * Math.min(1, sp * 1.6) + Math.sin(e.phase) * 0.002, 0.34, 0.9);
        } else {
          const bite = e.variant === 'elite' ? 2 : 1;
          this.popupBites += bite;
          this.coreBite(bite, e.x, e.y);
          this.effect('explosion', 0.06, 0.66, 0, 0.45, '#B388FF');
          e.hp = 0;
          this.killEnemy(e);
        }
        continue;
      }
      let target = this.nearestAlly(e.x, e.y);
      if (!target) {
        this.enemyMarchCore(e, dt, slowMul * auraMul * rushMul);
        continue;
      }
      const meleeRush = e.range <= 0.1;
      if (meleeRush && e.engageT > 0) {
        // 被回防火力命中后被迫转身应战，暂停对核心的啃咬
        e.breached = false;
      } else if (meleeRush && !e.breached) {
        // 近战工单优先冲向还有阻挡容量的前排，容量占满者才突破防线
        let blocker: BattleAlly | null = null;
        let bestD = Infinity;
        for (const b of this.allies) {
          if (b.hp <= 0 || b.range > 0.1) continue;
          const cap = blockCap.get(b.id) ?? 0;
          const used = blockUsed.get(b.id) ?? 0;
          if (used >= cap) continue;
          const bd = dist(e.x, e.y, b.x, b.y);
          if (bd < bestD) {
            bestD = bd;
            blocker = b;
          }
        }
        if (blocker) {
          blockUsed.set(blocker.id, (blockUsed.get(blocker.id) ?? 0) + 1);
          target = blocker;
        } else {
          e.breached = true;
          this.float(e.x, e.y - 0.075, '突破防线!', '#E04832', false);
          this.effect('ring', e.x, e.y, 0, 0.35, '#E04832');
        }
      }
      if (e.breached && e.engageT <= 0) {
        this.enemyMarchCore(e, dt, slowMul * auraMul * rushMul);
        continue;
      }
      const d = dist(e.x, e.y, target.x, target.y);
      const wantRange = e.range;
      if (wantRange > 0.1) {
        if (d > wantRange) {
          this.moveEnemy(e, target.x, target.y, dt, slowMul * auraMul * rushMul);
        }
      } else if (d > wantRange * 0.85) {
        this.moveEnemy(e, target.x, target.y, dt, slowMul * auraMul * rushMul);
      }
      e.atkTimer -= dt * (e.auraT > 0 ? 1.25 : 1);
      if (e.mob.behavior === 'explode' && d < 0.06) {
        this.explodeEnemy(e);
        continue;
      }
      if (e.specialTimer > 0) {
        e.specialTimer = Math.max(0, e.specialTimer - dt);
        if (e.mob.behavior === 'heal' && e.specialTimer === 0) {
          const wounded = this.enemies.filter((o) => o.hp < o.maxHp).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
          if (wounded) {
            wounded.hp = Math.min(wounded.maxHp, wounded.hp + wounded.maxHp * 0.09);
            this.effect('heal', wounded.x, wounded.y, 0, 0.4, '#FF9E6D');
          }
          e.specialTimer = 2.4;
        }
      } else if (e.mob.behavior === 'heal') {
        e.specialTimer = 1.5;
      }
      if (e.mob.behavior === 'aura') {
        for (const o of this.enemies) {
          if (o !== e && dist(e.x, e.y, o.x, o.y) < 0.15) o.auraT = 0.4;
        }
      }
      if (d <= wantRange * 1.08 && e.atkTimer <= 0 && e.mob.behavior !== 'explode') {
        e.atkTimer = e.interval / (e.auraT > 0 ? 1.25 : 1);
        if (e.range > 0.1) {
          this.projectiles.push({
            id: this.nextProjectileId++,
            x: e.x,
            y: e.y - 0.02,
            tx: target.x,
            ty: target.y,
            txId: target.id,
            team: 'enemy',
            speed: 0.34,
            dmg: e.atk,
            sourceId: e.id,
            kind: 'dark',
            color: '#C77DFF',
            t: 0,
            pierce: false,
          });
        } else {
          if (e.mobId === 'tokenleech' && target.shield > 0) {
            const steal = Math.min(target.shield, 8);
            target.shield -= steal;
            e.shield += steal;
            this.float(e.x, e.y - 0.06, `偷取 ${Math.round(steal)} 护盾`, '#FBBF24', false);
          }
          this.hitAlly(target, e.atk * (e.auraT > 0 ? 1.15 : 1));
          this.effect('slash', target.x, target.y, 0.15, 0.03, '#FF6B57');
        }
      }
    }
    for (const e of dead) this.killEnemy(e);
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    this.separateEnemies();
  }

  /** 突破/无防守敌军：无视友军直扑 LOCALHOST CORE 并持续啃咬。 */
  private enemyMarchCore(e: BattleEnemy, dt: number, mul: number): void {
    if (!e.atCore) {
      const sp = e.speed * mul * this.enemySpeedMul * dt * 2;
      e.x = Math.max(0.05, e.x - sp);
      e.y = clamp(e.y + (0.66 - e.y) * Math.min(1, sp * 2.6), 0.36, 0.92);
      if (e.x <= 0.1) e.atCore = true;
    } else {
      e.coreTimer += dt;
      if (e.coreTimer >= 1.1) {
        e.coreTimer = 0;
        this.breachBites += e.isBoss ? 3 : 1;
        this.coreBite(e.isBoss ? 3 : 1, e.x, e.y);
      }
    }
  }

  private coreBite(bite: number, x: number, y: number): void {
    if (this.mods.oracle > 0 && !this.oracleUsed && this.hp - bite <= 0) {
      this.oracleUsed = true;
      this.stunAllEnemies(2.5);
      this.effect('rainbow', 0.07, 0.67, 0, 1.2, '#67E8F9');
      this.float(0.12, 0.6, '停机神谕 · 核心免疫', '#0891B2', true);
      return;
    }
    this.hp -= bite;
    this.coreDamage += bite;
    this.dmgTaken += bite;
    this.coreFlashT = 0.5;
    this.effect('explosion', x, y, 0, 0.4, '#FF6B57');
    sound.coreHit();
    this.float(x, y - 0.07, `-${bite}`, '#FF6B57', true);
  }

  private moveEnemy(e: BattleEnemy, tx: number, ty: number, dt: number, mul: number): void {
    const d = dist(e.x, e.y, tx, ty);
    if (d < 0.001) return;
    let wobbleX = 0;
    let wobbleY = 0;
    if (e.mob.behavior === 'flyer') {
      e.phase += dt * 6;
      wobbleY = Math.sin(e.phase) * 0.03;
      wobbleX = Math.cos(e.phase * 0.7) * 0.012;
    }
    const sp = e.speed * mul * this.enemySpeedMul * dt * 1.8;
    e.x = clamp(e.x + ((tx - e.x) / d) * sp + wobbleX * dt * 4, 0.02, 0.96);
    e.y = clamp(e.y + ((ty - e.y) / (d / 1.6)) * sp + wobbleY * dt * 4, 0.4, 0.92);
  }

  private explodeEnemy(e: BattleEnemy): void {
    this.effect('explosion', e.x, e.y, 0, 0.5, '#FF9E6D');
    for (const a of this.allies) {
      if (dist(e.x, e.y, a.x, a.y) < 0.1) this.hitAlly(a, e.atk * 2);
    }
    e.hp = 0;
  }

  private killEnemy(e: BattleEnemy): void {
    if (e.hp > 0) return;
    this.kills += 1;
    if (e.billing) {
      this.tokenDrops += 35;
      this.float(e.x, e.y - 0.08, '+35 Token 补贴', '#C87A0A', true);
      this.effect('ring', e.x, e.y, 0, 0.6, '#FFC94D');
      this.logEvent('mutation', '💰 击杀计费刺客', 'Context 烧钱税补贴 +35 Token 到账');
    }
    this.effect('explosion', e.x, e.y, 0, 0.45, e.isBoss ? '#FFD166' : '#B388FF');
    sound.explosion();
    this.float(e.x, e.y - 0.04, e.isBoss ? 'BOSS DOWN!' : '+1', e.isBoss ? '#D97706' : '#C7F4FF', e.isBoss);
    if (e.mobId === 'mergeconflict' && e.splitDone < 1) {
      e.splitDone += 1;
      for (let i = 0; i < 2; i++) {
        this.spawnMob('voice', 'mutated', { speedMul: 1.55, at: { x: clamp(e.x + (i === 0 ? -0.03 : 0.03), 0.03, 0.95), y: e.y } });
      }
      this.float(e.x, e.y - 0.06, 'HEAD / dev 双蛇分裂', '#F87171', true);
    }
    if (e.mobId === 'tokenleech') {
      this.tokenDrops += 8;
      this.float(e.x, e.y - 0.06, '+8 Token', '#FFC94D', true);
    }
    // 前期（1~3 波）工单尚未分裂，避免新阻挡溢流机制下早期瞬间超载
    if (this.wave >= 4 && e.mob.behavior === 'melee' && e.mob.trait?.includes('分裂') && e.splitDone < 1) {
      e.splitDone += 1;
      for (let i = 0; i < 2; i++) {
        const mob = MOB_BY_ID.pie;
        const hp = Math.max(6, Math.round(e.maxHp * 0.25));
        this.enemies.push({
          id: this.nextEnemyId++,
          mobId: 'pie',
          mob,
          boss: null,
          isBoss: false,
          fake: false,
          fakeRevealed: false,
          variant: e.variant,
          x: clamp(e.x + (i === 0 ? -0.03 : 0.03), 0.03, 0.95),
          y: clamp(e.y + (this.rng() - 0.5) * 0.06, 0.42, 0.92),
          hp,
          maxHp: hp,
          atk: e.atk * 0.6,
          range: mob.range,
          speed: mob.speed,
          interval: mob.interval,
          atkTimer: 0.6,
          stunT: 0,
          slowT: 0,
          flash: 0,
          stealth: false,
          stealthT: 0,
          stealthOn: false,
          auraT: 0,
          abilityTimer: 2,
          specialTimer: 0,
          splitDone: 1,
          scale: 0.7,
          phase: 0,
          coreTimer: 0,
          atCore: false,
          breached: false,
          engageT: 0,
          beam: null,
          vulnT: 0,
          commitT: 0,
          dustT: 0,
          scanT: 0,
          shield: 0,
          spawnT: 0,
        });
        this.spawned += 1;
      }
    }
    if (e.isBoss && e.boss) {
      this.effect('ring', e.x, e.y, 0, 0.8, '#FFD166');
      this.float(0.5, 0.5, 'WAVE CLEAR', '#FFD166', true);
      this.logEvent('boss', `💀 Boss【${e.boss.name}】被击破`, '阶段结算：下一阶段采样底价 +50，本阶段抽数重置');
    }
  }

  // ── Boss 机制 ───────────────────────────────────────────────
  private updateBoss(e: BattleEnemy, dt: number): void {
    const boss = e.boss;
    if (!boss) return;
    e.abilityTimer -= dt;
    e.specialTimer -= dt;
    if (boss.ability === 'gaze') {
      if (e.beam) {
        const target = this.allies.find((a) => a.id === e.beam?.targetId);
        if (target) {
          e.beam.x = target.x;
          e.beam.y = target.y;
        }
        e.beam.t += dt;
        if (e.beam.t >= e.beam.dur) {
          if (target) {
            this.hitAlly(target, e.atk * 2.2);
            this.float(target.x, target.y - 0.05, 'GAZE', '#FF6B57', true);
          }
          this.effect('beam', e.x, e.y, 0, 0.35, '#FF6B57');
          e.beam = null;
          e.abilityTimer = 4.6;
        }
      } else if (e.abilityTimer <= 0) {
        let best: BattleAlly | null = null;
        for (const a of this.allies) if (!best || a.dealt > best.dealt) best = a;
        if (best) {
          e.beam = { targetId: best.id, t: 0, dur: 0.9, x: best.x, y: best.y };
        } else {
          e.abilityTimer = 1;
        }
      }
    } else if (boss.ability === 'splitking') {
      const ratio = e.hp / e.maxHp;
      if ((ratio < 0.68 && e.splitDone < 1) || (ratio < 0.34 && e.splitDone < 2)) {
        e.splitDone += 1;
        for (let i = 0; i < 2; i++) {
          const hp = Math.round(e.maxHp * 0.12);
          this.enemies.push({
            id: this.nextEnemyId++,
            mobId: 'pie',
            mob: MOB_BY_ID.pie,
            boss: null,
            isBoss: false,
            fake: false,
            fakeRevealed: false,
            variant: 'mutated',
            x: clamp(e.x + (i === 0 ? -0.06 : 0.06), 0.03, 0.95),
            y: clamp(e.y + 0.04, 0.42, 0.92),
            hp,
            maxHp: hp,
            atk: e.atk * 0.4,
            range: 0.03,
            speed: 0.05,
            interval: 1,
            atkTimer: 0.5,
            stunT: 0,
            slowT: 0,
            flash: 0,
            stealth: false,
            stealthT: 0,
            stealthOn: false,
            auraT: 0,
            abilityTimer: 2,
            specialTimer: 0,
            splitDone: 1,
            scale: 0.85,
            phase: 0,
            coreTimer: 0,
            atCore: false,
            breached: false,
            engageT: 0,
            beam: null,
            vulnT: 0,
            commitT: 0,
            dustT: 0,
            scanT: 0,
            shield: 0,
            spawnT: 0,
          });
          this.spawned += 1;
        }
        this.effect('ring', e.x, e.y, 0, 0.5, '#FFD166');
      }
      if (e.specialTimer <= 0) {
        e.specialTimer = 6;
        this.effect('slam', e.x, e.y, 0, 0.6, '#FFD166');
        for (const a of this.allies) {
          if (dist(e.x, e.y, a.x, a.y) < 0.14) {
            this.hitAlly(a, e.atk * 0.8);
            a.stunT = Math.max(a.stunT, 0.8);
            a.x = clamp(a.x - 0.05, 0.05, 0.94);
          }
        }
      }
    } else if (boss.ability === 'necro') {
      if (e.specialTimer <= 0) {
        e.specialTimer = 6;
        for (let i = 0; i < 3; i++) {
          this.spawnQueue.push({ mobId: 'voice', at: this.elapsed + 0.1 + i * 0.2 });
        }
      }
      if (e.abilityTimer <= 0) {
        e.abilityTimer = 9;
        const p = this.densestAllies();
        this.zones.push({
          x: p.x,
          y: p.y,
          r: 0.09,
          armT: 0,
          fireT: 0,
          dmg: e.atk * 0.5,
          kind: 'poison',
          team: 'enemy',
          fired: false,
          color: '#B388FF',
        });
        this.effect('poison', p.x, p.y, 0, 5, '#B388FF');
      }
    } else if (boss.ability === 'colossus') {
      if (e.specialTimer <= 0) {
        e.specialTimer = 5;
        this.effect('slam', e.x, e.y, 0, 0.55, '#D9A066');
        for (const a of this.allies) {
          if (dist(e.x, e.y, a.x, a.y) < 0.15) {
            a.stunT = Math.max(a.stunT, 1.6);
            this.hitAlly(a, e.atk * 0.7);
            a.x = clamp(a.x - 0.04, 0.05, 0.94);
            this.effect('stun', a.x, a.y, 0, 0.5, '#FFE08A');
          }
        }
      }
    } else if (boss.ability === 'twins') {
      if (e.phase === 0 && e.hp < e.maxHp * 0.5) {
        e.phase = 1;
        const fake = this.rng() < 0.5;
        this.enemies.push({
          ...e,
          id: this.nextEnemyId++,
          fake,
          hp: Math.round(e.maxHp * 0.45),
          maxHp: Math.round(e.maxHp * 0.45),
          x: clamp(e.x + 0.06, 0.03, 0.95),
          y: clamp(e.y + 0.08, 0.42, 0.92),
          abilityTimer: 3,
          specialTimer: 0,
          beam: null,
        });
        this.spawned += 1;
        this.effect('ring', e.x, e.y, 0, 0.6, '#B388FF');
      }
      if (e.fake && (this.mods.ghostReveal > 0 || e.maxHp - e.hp >= e.maxHp * 0.06)) {
        e.fakeRevealed = true;
      }
    } else if (boss.ability === 'inferno') {
      if (e.specialTimer <= 0) {
        e.specialTimer = 5.5;
        for (let i = 0; i < 4; i++) {
          const t = this.allies.length > 0 ? pick(this.rng, this.allies) : null;
          const x = clamp((t?.x ?? 0.5) + (this.rng() - 0.5) * 0.16, 0.08, 0.92);
          const y = clamp((t?.y ?? 0.65) + (this.rng() - 0.5) * 0.14, 0.44, 0.92);
          this.zones.push({
            x,
            y,
            r: 0.07,
            armT: 1.2,
            fireT: 0,
            dmg: e.atk * 1.4,
            kind: 'meteor',
            team: 'enemy',
            fired: false,
            color: '#FF6B57',
          });
        }
      }
    } else if (boss.ability === 'bsod') {
      if (e.specialTimer <= 0) {
        e.specialTimer = 7;
        const target = this.densestAllies();
        this.zones.push({
          x: target.x,
          y: target.y,
          r: 0.12,
          armT: 1.5,
          fireT: 0,
          dmg: e.atk * 1.6,
          kind: 'bsod',
          team: 'enemy',
          fired: false,
          color: '#3B82F6',
        });
        this.effect('ring', target.x, target.y, 0, 1.1, '#3B82F6');
        this.logEvent('boss', '💾 蓝屏死机区锁定', '1.5 秒后冻结区域内友军并降下落雷');
      }
    } else if (boss.ability === 'hydra') {
      if (e.specialTimer <= 0) {
        e.specialTimer = 5.5;
        const heads = 1 + Math.min(2, Math.floor(e.phase));
        for (let i = 0; i < heads + 1; i++) {
          const t = this.allies.length > 0 ? pick(this.rng, this.allies) : null;
          if (!t) break;
          this.projectiles.push({
            id: this.nextProjectileId++,
            x: e.x,
            y: e.y - 0.02,
            tx: t.x,
            ty: t.y,
            txId: t.id,
            team: 'enemy',
            speed: 0.4,
            dmg: e.atk * 0.9,
            sourceId: e.id,
            kind: 'bolt',
            color: '#34D399',
            t: 0,
            pierce: false,
          });
        }
      }
    } else if (boss.ability === 'droptable') {
      if (e.phase === 0 && e.hp < e.maxHp * 0.5) {
        e.phase = 1;
        e.speed *= 1.3;
        e.atk *= 1.2;
        this.effect('ring', e.x, e.y, 0, 0.9, '#F97316');
        this.float(e.x, e.y - 0.1, '红温狂暴', '#F97316', true);
      }
      if (e.specialTimer <= 0) {
        e.specialTimer = 6;
        const back = [...this.allies].sort((x, y) => y.x - x.x)[0];
        if (back) {
          this.hitAlly(back, e.atk * 1.2);
          back.x = clamp(back.x - 0.12, 0.05, 0.94);
          this.effect('beam', back.x, back.y, 0, 0.4, '#F97316');
          this.float(back.x, back.y - 0.08, 'DROP TABLE 拖拽', '#F97316', true);
        }
        for (const a of this.allies) {
          if (Math.abs(a.y - e.y) < 0.12) this.hitAlly(a, e.atk * 0.5);
        }
      }
    } else if (boss.ability === 'paperclip') {
      if (e.specialTimer <= 0) {
        e.specialTimer = 8;
        for (let i = 0; i < 3; i++) this.spawnQueue.push({ mobId: 'popup', at: this.elapsed + 0.2 + i * 0.2, variant: 'mutated' });
        this.total += 3;
        this.logEvent('boss', '📎 回形针虫群增殖', '3 只自爆回形针从残骸中涌出');
      }
      if (e.abilityTimer <= 0) {
        e.abilityTimer = 9;
        for (const a of this.allies) a.energy = Math.max(0, a.energy - 20);
        this.effect('ring', e.x, e.y, 0, 1.1, '#E2E8F0');
        this.float(0.5, 0.4, '反算力力场 · 全队能量 -20', '#E2E8F0', true);
      }
    }
  }

  private densestAllies(): { x: number; y: number } {
    let best = { x: 0.65, y: 0.65 };
    let bestCount = -1;
    for (const a of this.allies) {
      let count = 0;
      for (const o of this.allies) if (dist(a.x, a.y, o.x, o.y) < 0.12) count += 1;
      if (count > bestCount) {
        bestCount = count;
        best = { x: a.x, y: a.y };
      }
    }
    return best;
  }

  // ── 伤害与治疗 ──────────────────────────────────────────────
  private hitEnemy(
    target: BattleEnemy,
    raw: number,
    source: BattleAlly,
    skill: boolean,
    opts: { ignoreArmor?: boolean; ranged?: boolean; energy?: boolean } = {},
  ): void {
    if (target.hp <= 0) return;
    let dmg = raw;
    const role = this.roleOf(source);
    const critChance =
      this.mods.critChance +
      (source.marks.includes('crit') ? 0.15 : 0) +
      (source.marks.includes('pierce') ? 0.08 : 0) +
      (this.mods.maxwell > 0 ? 0.25 : 0);
    const crit = this.rng() < critChance;
    if (crit) dmg *= 1.6 + this.mods.critDmg + ((this.chainBuff.get(source.id) ?? 0) > this.elapsed ? 0.25 : 0);
    if (skill) dmg *= 1 + this.mods.skillDmg + (source.marks.includes('meteor') ? 0.15 : 0) + (this.tempIndex === 2 ? HEAT_SKILL_DMG : 0);
    if (skill && this.mods.skillCrit > 0 && this.rng() < this.mods.skillCrit) dmg *= 1.8;
    if (skill && this.terminalUids.has(source.id)) dmg *= 1.25;
    if (source.marks.includes('execute') && target.hp < target.maxHp * 0.35) dmg *= 1.25;
    if (this.mods.frontRearResonance > 0 && source.x >= 0.42) dmg *= 1.22;
    if (target.commitT > 0 && (role === 'recon' || role === 'striker')) dmg *= 1.18;
    if (target.dustT > 0) dmg *= 1.12;
    if (target.scanT > 0) dmg *= 1.15;
    if (this.mods.ghostReveal > 0 && !target.isBoss && (target.mob.behavior === 'flyer' || target.range > 0.1)) {
      dmg *= 1.18;
    }
    if (target.isBoss && target.boss?.ability === 'hydra') {
      if (dmg > target.maxHp * 0.12) {
        target.stunT = Math.max(target.stunT, 2);
        target.phase = Math.max(0, target.phase - 1);
        this.float(target.x, target.y - 0.09, '一发断首 · 眩晕 2s', '#FDE68A', true);
      } else if (dmg < target.maxHp * 0.03) {
        target.phase = Math.min(3, target.phase + 0.02);
      }
    }
    if (source.lineId === 'regex' && source.unit?.branch === 'B' && target.hp < target.maxHp * 0.35) {
      dmg *= 2;
    }
    if (!opts.ignoreArmor) {
      if (target.mob.behavior === 'tank') dmg *= 0.75;
      if (target.mobId === 'legacy' && opts.ranged) dmg *= 0.55;
      if (target.isBoss && target.boss?.id === 'legacywall') {
        // 祖传旧接口：仅正面减伤 40%，侧后方攻击或主动技能触发接口绕过 ×1.25
        const flank = source.x >= target.x - 0.04;
        if (skill || flank) dmg *= 1.25;
        else dmg *= 0.6;
      }
      if (target.isBoss && target.boss?.ability === 'colossus') dmg *= 0.9;
    }
    if (target.stealth) dmg *= 0.5;
    if (target.fakeRevealed) dmg *= 1.3;
    if (target.vulnT > 0) dmg *= 1.25;
    let shieldBrokenNow = false;
    if (target.shield > 0) {
      let shieldMult = 1;
      if (skill || role === 'recon') shieldMult *= 2.5;
      if (this.mods.shieldBreak > 0) shieldMult *= 2.2;
      const absorbed = Math.min(target.shield, dmg * shieldMult);
      target.shield -= absorbed;
      dmg = Math.max(0, dmg - absorbed / shieldMult);
      if (target.shield <= 0) shieldBrokenNow = true;
    }
    if (target.mobId === 'notfound' && role === 'recon' && target.stealth) {
      target.stealth = false;
      target.stealthOn = false;
      target.stealthT = 2.8;
      target.vulnT = Math.max(target.vulnT, 2.5);
      this.effect('reveal', target.x, target.y, 0, 0.5, '#67E8F9');
      this.float(target.x, target.y - 0.06, '检索命中 · 破隐', '#67E8F9', false);
    }
    if (target.fake && !target.fakeRevealed) {
      const cumulative = target.maxHp - target.hp >= target.maxHp * 0.06;
      if (role === 'recon' || this.mods.ghostReveal > 0 || cumulative) {
        target.fakeRevealed = true;
        this.effect('reveal', target.x, target.y, 0, 0.6, '#C58BFF');
        this.float(target.x, target.y - 0.08, '假的!', '#C58BFF', true);
      }
    }
    if (target.breached) target.engageT = Math.max(target.engageT, 2.5);
    target.hp -= dmg;
    target.flash = 0.12;
    source.dealt += dmg;
    if (shieldBrokenNow) {
      this.shieldsBroken += 1;
      target.vulnT = Math.max(target.vulnT, 2.5);
      this.effect('ring', target.x, target.y, 0, 0.5, '#67E8F9');
      this.float(target.x, target.y - 0.07, '破盾 · 破绽 +25%', '#0891B2', false);
      this.logEvent('tactic', `🛡 击破【${target.boss?.name ?? target.mob.name}】护盾`, '检索普攻/主动技能造成 250% 破盾伤害，触发 +25% 破绽易伤');
      if (this.mods.shieldBreak > 0) {
        this.effect('ring', target.x, target.y, 0, 0.6, '#C4B5FD');
        this.float(target.x, target.y - 0.1, '棱镜破盾脉冲', '#A78BFA', false);
        for (const e of this.enemies) {
          if (e !== target && e.hp > 0 && dist(e.x, e.y, target.x, target.y) < 0.1) {
            this.hitEnemy(e, source.atk * 0.8, source, true, { ignoreArmor: true });
          }
        }
      }
    }
    if (opts.energy) {
      const base = source.range <= 0.1 ? 14 : 12;
      this.gainEnergy(source, base + (crit ? 4 : 0) + (source.beacon ? 3 : 0));
    }
    if (crit && target.commitT > 0 && source.lineId === 'git' && source.unit?.branch === 'A') {
      this.effect('beam', target.x, target.y, 0, 0.3, '#F59E0B');
      this.float(target.x, target.y - 0.09, 'bisect 电弧', '#F59E0B', false);
      for (const e of this.enemies) {
        if (e !== target && e.hp > 0 && dist(e.x, e.y, target.x, target.y) < 0.1) {
          this.hitEnemy(e, source.atk * 0.9, source, true, { ignoreArmor: true });
        }
      }
    }
    if (crit) this.reconStrike(source.id, target);
    if (target.hp <= 0) {
      source.kills += 1;
      this.strikerRelay(source.id);
      if (source.lineId === 'regex' && source.unit?.branch === 'B') {
        source.energy = Math.min(source.maxEnergy, source.energy + source.maxEnergy * 0.5);
      }
    }
    this.float(target.x, target.y - 0.04, `${Math.round(dmg)}`, crit ? '#D97706' : '#FFFFFF', crit);
  }

  private hitAlly(target: BattleAlly, raw: number): void {
    if (target.hp <= 0) return;
    if (target.invulnT > 0) {
      this.float(target.x, target.y - 0.05, '无敌', '#67E8F9', false);
      return;
    }
    let dmg = raw;
    const calmGuard = this.tempIndex === 0 ? CALM_DMG_REDUCTION : 0;
    const frontGuard = this.mods.frontRearResonance > 0 && target.x >= 0.42 ? 0.08 : 0;
    dmg *= 1 - clamp(this.mods.dmgReduction + calmGuard + frontGuard + (target.marks.includes('block') ? 0.12 : 0), 0, 0.6);
    const hitGain = Math.min(18, 6 + Math.round((raw / Math.max(1, target.maxHp)) * 45));
    this.gainEnergy(target, hitGain);
    if (this.mods.oracle > 0 && !this.oracleUsed && target.hp - dmg <= 0) {
      this.oracleUsed = true;
      this.stunAllEnemies(2.5);
      this.effect('rainbow', target.x, target.y, 0, 1.2, '#67E8F9');
      this.effect('ring', target.x, target.y, 0, 0.9, '#0891B2');
      this.float(target.x, target.y - 0.08, '停机神谕 · 伤害无效', '#0891B2', true);
      return;
    }
    if (target.shield > 0) {
      const absorbed = Math.min(target.shield, dmg);
      target.shield -= absorbed;
      dmg -= absorbed;
    }
    target.hp -= dmg;
    this.dmgTaken += Math.max(0, dmg);
    if (this.roleOf(target) === 'guard' && this.pipeDown(target.id)) {
      const acc = (this.guardCharge.get(target.id) ?? 0) + dmg;
      if (acc >= target.maxHp * 0.35) {
        this.guardCharge.set(target.id, 0);
        this.guardPump(target.id);
      } else {
        this.guardCharge.set(target.id, acc);
      }
    }
    target.flash = 0.12;
    if (target.lineId === 'firewall' && target.unit?.branch === 'A' && target.shield > 0) {
      for (const e of this.enemies) {
        if (dist(e.x, e.y, target.x, target.y) < 0.12) {
          e.hp -= raw * 0.8;
          e.flash = 0.12;
          this.float(e.x, e.y - 0.04, '反弹', '#C87A0A', false);
        }
      }
    }
    this.float(target.x, target.y - 0.04, `${Math.round(dmg)}`, '#E04832', false);
  }

  private updateProjectiles(dt: number): void {
    for (const p of this.projectiles) {
      p.t += dt;
      let tx = p.tx;
      let ty = p.ty;
      if (p.team === 'ally') {
        const target = this.enemies.find((e) => e.id === p.txId);
        if (target) {
          tx = target.x;
          ty = target.y;
        }
      } else {
        const target = this.allies.find((a) => a.id === p.txId);
        if (target) {
          tx = target.x;
          ty = target.y;
        }
      }
      if (p.team === 'ally' && !p.pierce) {
        const wall = this.enemies.find((e) => e.mobId === 'cors' && e.hp > 0 && Math.abs(e.x - p.x) < 0.045 && Math.abs(e.y - p.y) < 0.07);
        if (wall) {
          p.t = 99;
          this.effect('ring', p.x, p.y, 0, 0.35, '#EF4444');
          this.float(wall.x, wall.y - 0.05, 'CORS BLOCKED', '#F87171', false);
          continue;
        }
      }
      if (p.team === 'ally' && this.mireT > 0 && !p.mire && p.x >= 0.36 && p.x <= 0.62) {
        p.dmg *= 1.3;
        p.mire = true;
      }
      const dx = (tx - p.x) * 1.6;
      const dy = ty - p.y;
      const d = Math.hypot(dx, dy);
      if (d < p.speed * dt * 1.5 || p.t > 2.4) {
        if (p.team === 'ally') {
          const target = this.enemies.find((e) => e.id === p.txId);
          const source = this.allies.find((a) => a.id === p.sourceId);
          if (target && target.mobId === 'notfound' && target.phase < 1 && !p.pierce) {
            target.phase = 1;
            this.effect('reveal', target.x, target.y, 0, 0.5, '#67E8F9');
            this.float(target.x, target.y - 0.06, '404 · 闪避首弹', '#67E8F9', false);
            p.t = 99;
            continue;
          }
          if (target && source) {
            this.hitEnemy(target, p.dmg, source, false, {
              ignoreArmor: source.lineId === 'pnp',
              ranged: true,
              energy: true,
            });
          } else if (p.pierce) {
            for (const e of this.enemies) {
              if (dist(e.x, e.y, tx, ty) < 0.08) {
                this.hitEnemy(e, p.dmg, source ?? this.allies[0], false, {
                  ignoreArmor: (source?.lineId ?? 'coder') === 'pnp',
                  ranged: true,
                });
              }
            }
          }
        } else {
          const target = this.allies.find((a) => a.id === p.txId);
          const shooter = this.enemies.find((e) => e.id === p.sourceId);
          if (target) {
            this.hitAlly(target, p.dmg);
            if (target.hp > 0 && shooter) {
              if (shooter.mobId === 'loop') {
                target.energy = Math.max(0, target.energy - 18);
                this.float(target.x, target.y - 0.06, '死锁 · 能量 -18', '#E04832', false);
              }
              if (shooter.mobId === 'fakebie') {
                target.chillT = Math.max(target.chillT, 3);
                this.float(target.x, target.y - 0.06, '致幻电波 · 攻速 -25%', '#F472B6', false);
              }
              if (shooter.mobId === 'rainbow') {
                target.chillT = Math.max(target.chillT, 2);
                this.float(target.x, target.y - 0.06, '色差致盲', '#7C3AED', false);
              }
            }
          }
        }
        p.t = 99;
        continue;
      }
      p.x += ((tx - p.x) / d) * p.speed * dt;
      p.y += ((ty - p.y) / (d / 1.6)) * p.speed * dt;
    }
    this.projectiles = this.projectiles.filter((p) => p.t < 3);
  }

  private updateZones(dt: number): void {
    for (const z of this.zones) {
      if (z.kind === 'meteor' || z.kind === 'bsod') {
        if (!z.fired) {
          z.armT -= dt;
          if (z.armT <= 0) {
            z.fired = true;
            z.fireT = 0.4;
            this.effect('explosion', z.x, z.y, 0, 0.5, z.color);
            sound.explosion();
            if (z.team === 'ally') {
              for (const e of this.enemies) {
                if (dist(e.x, e.y, z.x, z.y) < z.r) {
                  e.hp -= z.dmg;
                  e.flash = 0.15;
                  e.slowT = Math.max(e.slowT, 3);
                  this.float(e.x, e.y - 0.04, `${Math.round(z.dmg)}`, '#C77DFF', true);
                }
              }
            } else {
              for (const a of this.allies) {
                if (dist(a.x, a.y, z.x, z.y) < z.r) {
                  this.hitAlly(a, z.dmg);
                  if (z.kind === 'bsod') a.stunT = Math.max(a.stunT, 1.5);
                  this.effect('stun', a.x, a.y, 0, 0.3, z.color);
                }
              }
            }
          }
        } else {
          z.fireT -= dt;
        }
      } else if (z.team === 'ally') {
        z.armT -= dt;
        z.fireT += dt;
        if (z.fireT > 0.5) {
          z.fireT = 0;
          for (const e of this.enemies) {
            if (dist(e.x, e.y, z.x, z.y) < z.r) {
              e.hp -= z.dmg;
              e.flash = 0.1;
              this.effect('poison', e.x, e.y, 0, 0.25, '#149660');
            }
          }
        }
      } else {
        z.armT += dt;
        z.fireT += dt;
        if (z.fireT > 0.5) {
          z.fireT = 0;
          for (const a of this.allies) {
            if (dist(a.x, a.y, z.x, z.y) < z.r) this.hitAlly(a, z.dmg);
          }
        }
      }
    }
    this.zones = this.zones.filter((z) => {
      if (z.kind === 'meteor' || z.kind === 'bsod') return !z.fired || z.fireT > 0;
      return z.team === 'ally' ? z.armT > 0 : z.armT < 5;
    });
  }

  private effect(kind: EffectKind, x: number, y: number, t: number, dur: number, color: string): void {
    this.effects.push({ kind, x, y, t, dur, r: 0, color });
  }

  private float(x: number, y: number, text: string, color: string, big: boolean): void {
    this.floats.push({ x, y, text, color, t: 0, dur: big ? 1.1 : 0.7, big });
  }

  // ── 战中怼甲方反馈 ──────────────────────────────────────────
  pauseSpawns(seconds: number): void {
    this.spawnPausedT = Math.max(this.spawnPausedT, seconds);
    this.float(0.2, 0.36, '对方正在输入...', '#8FF3C4', false);
  }

  confuseEnemies(seconds = 3.5): void {
    for (const e of this.enemies) {
      e.slowT = Math.max(e.slowT, seconds);
      this.effect('stun', e.x, e.y, 0, 0.5, '#8FF3C4');
    }
  }

  purgeNormals(ratio = 0.35): { killed: number; bossHit: boolean } {
    const normals = this.enemies.filter((e) => !e.isBoss && e.hp > 0);
    const count = Math.max(1, Math.ceil(normals.length * ratio));
    let killed = 0;
    for (let i = 0; i < count && normals.length > 0; i++) {
      const idx = Math.floor(this.rng() * normals.length);
      const target = normals.splice(idx, 1)[0];
      target.hp = 0;
      target.flash = 0.2;
      this.effect('explosion', target.x, target.y, 0, 0.55, '#FF8AD8');
      this.effect('ring', target.x, target.y, 0, 0.5, '#BFF3FF');
      killed += 1;
    }
    let bossHit = false;
    const boss = this.enemies.find((e) => e.isBoss && e.hp > 0);
    if (boss) {
      boss.hp = Math.max(1, boss.hp - boss.maxHp * 0.08);
      boss.flash = 0.2;
      this.effect('ring', boss.x, boss.y, 0, 0.6, '#FFD166');
      bossHit = true;
    }
    this.float(0.5, 0.34, '唬住了！', '#FF8AD8', true);
    return { killed, bossHit };
  }

  spawnExtra(count: number, mobId: MobId = 'voice', variant: EnemyVariant = 'mutated'): void {
    for (let i = 0; i < count; i++) {
      this.spawnQueue.push({ mobId, variant, at: this.elapsed + 0.3 + i * 0.24 });
    }
    this.total += count;
    this.logEvent('mutation', '📨 加塞追加需求', `额外增派 ${count} 只【${MOB_BY_ID[mobId].name}】`);
  }

  rushEnemies(seconds = 3): void {
    this.rushT = Math.max(this.rushT, seconds);
    for (const e of this.enemies) {
      e.auraT = Math.max(e.auraT, 0.4);
      this.effect('ring', e.x, e.y, 0, 0.4, '#FF6B57');
    }
    this.float(0.5, 0.34, '被拆穿了…', '#FF9E9E', true);
  }

  finalize(): void {
    for (const a of this.allies) {
      if (a.unit) {
        a.unit.damage += Math.round(a.dealt);
        a.unit.kills += a.kills;
      }
    }
  }

  debugActivateMutation(id: MutationId): void {
    if (this.status !== 'fighting') return;
    this.activateMutation(id);
  }

  debugEndVictory(): void {
    this.kills = this.total;
    this.enemies = [];
    this.spawnQueue = [];
    this.status = 'victory';
  }

  debugRush429(): void {
    if (this.status !== 'fighting') return;
    this.kills = Math.max(this.kills, Math.ceil(this.total * 0.5));
    this.trigger429();
  }
}
