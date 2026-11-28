export type Quality = 'normal' | 'rare' | 'epic' | 'legendary' | 'prismatic';
export type UnitLineId =
  | 'coder'
  | 'firewall'
  | 'crawler'
  | 'barista'
  | 'regex'
  | 'daemon'
  | 'docker'
  | 'git'
  | 'rag'
  | 'sandbox'
  | 'balancer'
  | 'mcp'
  | 'cuda'
  | 'zeroday'
  | 'pnp'
  | 'rsi'
  | 'turing';
export type ApexLineId = 'rsi' | 'pnp' | 'turing';
export type SymbolId =
  | 'coder'
  | 'firewall'
  | 'crawler'
  | 'barista'
  | 'gold_bag'
  | 'regex'
  | 'daemon'
  | 'docker'
  | 'git'
  | 'gem_cluster'
  | 'rag'
  | 'sandbox'
  | 'balancer'
  | 'tome'
  | 'mcp'
  | 'cuda'
  | 'zeroday'
  | 'pnp'
  | 'rsi'
  | 'turing'
  | 'wild';
export type SymbolKind = 'unit' | 'gold' | 'gem' | 'tome' | 'joker';
export type MarkId =
  | 'cleave'
  | 'block'
  | 'haste'
  | 'focus'
  | 'crit'
  | 'regen'
  | 'swarm'
  | 'charge'
  | 'pierce'
  | 'frost'
  | 'meteor'
  | 'venom'
  | 'drone'
  | 'chain'
  | 'execute'
  | 'prism';
export type ItemCat = 'luck' | 'devour' | 'army' | 'skill' | 'tactic' | 'prism';
export type MobId =
  | 'voice'
  | 'pie'
  | 'null'
  | 'rainbow'
  | 'revision'
  | 'howler'
  | 'promiser'
  | 'legacy'
  | 'popup'
  | 'loop'
  | 'notfound'
  | 'oom'
  | 'cors'
  | 'mergeconflict'
  | 'fakebie'
  | 'tokenleech';
export type BossId =
  | 'call'
  | 'pieking'
  | 'nodemodules'
  | 'legacywall'
  | 'dualpms'
  | 'threeam'
  | 'bsod'
  | 'regexhydra'
  | 'droptable'
  | 'paperclip';
export type SceneTab = 'field' | 'shop' | 'bounty' | 'report' | 'stats';
export interface PipeLink {
  fromUid: number;
  toUid: number;
}
export type BountyId =
  | 'pipeline'
  | 'elite'
  | 'overclock'
  | 'sla'
  | 'multiclass'
  | 'devour2'
  | 'solo'
  | 'noNudge'
  | 'flash'
  | 'wild2'
  | 'breaker'
  | 'bossrush';

export interface UnitLineDef {
  id: UnitLineId;
  name: string;
  role: string;
  tier: Quality;
  roleTag: 'guard' | 'recon' | 'striker' | 'support';
  symbol: SymbolId;
  skillName: string;
  skillDesc: string;
  hp: number;
  atk: number;
  range: number;
  speed: number;
  interval: number;
  /** 满能量阈值（60~100），普攻与受击攒能，能量满自动施放主动技。 */
  maxEnergy: number;
  /** 开战初始能量（15~35）。 */
  startEnergy: number;
  weight: number;
  mark: MarkId;
  accent: string;
}

export interface SymbolDef {
  id: SymbolId;
  name: string;
  kind: SymbolKind;
  tier: Quality;
  weight: number;
  lineId?: UnitLineId;
  hint: string;
}

export interface Modifiers {
  rareBonus: number;
  epicBonus: number;
  legendBonus: number;
  prismBonus: number;
  nudgeBonus: number;
  coinPerTriple: number;
  tomeMult: number;
  spinDiscount: number;
  rerollDiscount: number;
  devourRatio: number;
  gemPerDevour: number;
  devourGrowth: number;
  devourHeal: number;
  goldPerDevour: number;
  markCapBonus: number;
  popBonus: number;
  benchBonus: number;
  armyAtkPerUnit: number;
  allySpeed: number;
  allAtk: number;
  allyRegen: number;
  mechaBonus: number;
  energyGainBonus: number;
  startEnergyBonus: number;
  skillCrit: number;
  lifesteal: number;
  critChance: number;
  critDmg: number;
  skillDmg: number;
  dmgReduction: number;
  tacticBeacon: number;
  frontRearResonance: number;
  shieldBreak: number;
  jellyHaste: number;
  multiBeam: number;
  vulnDust: number;
  radar: number;
  ghostReveal: number;
  waveGold: number;
  revive: number;
  maxHpBonus: number;
  oracle: number;
  maxwell: number;
  godel: number;
  vonNeumann: number;
  auditShield: number;
}

export interface ItemDef {
  id: string;
  name: string;
  cat: ItemCat;
  quality: Quality;
  price: { kind: 'gem' | 'gold'; amount: number };
  desc: string;
  icon: string;
  mods: Partial<Modifiers>;
}

export interface ShopItem {
  itemId: string;
  price: { kind: 'gem' | 'gold'; amount: number };
  sold: boolean;
}

export interface MarkDef {
  id: MarkId;
  name: string;
  desc: string;
}

export interface Unit {
  uid: number;
  lineId: UnitLineId;
  quality: Quality;
  star: number;
  maxHp: number;
  atk: number;
  range: number;
  speed: number;
  interval: number;
  maxEnergy: number;
  startEnergy: number;
  marks: MarkId[];
  pos: { x: number; y: number };
  damage: number;
  kills: number;
  absorbHp: number;
  absorbAtk: number;
  devourCount: number;
  hallucinated: boolean;
  branch?: 'A' | 'B';
}

export interface BagEntry {
  itemId: string;
  level: number;
}

export interface MobDef {
  id: MobId;
  name: string;
  hp: number;
  atk: number;
  speed: number;
  range: number;
  interval: number;
  scale: number;
  behavior: 'melee' | 'ranged' | 'stealth' | 'explode' | 'aura' | 'heal' | 'tank' | 'flyer';
  trait?: string;
}

export interface BossDef {
  id: BossId;
  name: string;
  epithet: string;
  desc: string;
  hp: number;
  atk: number;
  speed: number;
  ability: 'gaze' | 'splitking' | 'necro' | 'colossus' | 'twins' | 'inferno' | 'bsod' | 'hydra' | 'droptable' | 'paperclip';
  accent: string;
}

export interface CodexData {
  units: UnitLineId[];
  bosses: BossId[];
  endings: string[];
  items: string[];
  eggs: string[];
  mobs: MobId[];
}

export interface BountyDef {
  id: BountyId;
  name: string;
  costDesc: string;
  desc: string;
  reward: string;
}

export interface RateBuff {
  spins: number;
  legendary?: number;
  prismatic?: number;
  minRare?: boolean;
}

export interface SpinWin {
  line: number;
  cells: [number, number][];
  symbol: SymbolId;
  kind: SymbolKind;
  quality?: Quality;
  lineId?: UnitLineId;
}

export interface SpinPlan {
  grid: SymbolId[][];
  wins: SpinWin[];
  jackpot: boolean;
  jokerEgg: boolean;
  nineSame: boolean;
  apex: ApexLineId | null;
}

export interface SpinReward {
  gold: number;
  gems: number;
  tome: number;
  summons: { lineId: UnitLineId; quality: Quality; hallucinated: boolean }[];
  overdrive: boolean;
  jackpot: boolean;
  jokerEgg: boolean;
  goldenEgg: boolean;
}

export interface SpinOutcome {
  free: boolean;
  cost: number;
  plan: SpinPlan;
  reward: SpinReward;
  overdriveSpin: boolean;
}

export interface SummonSpot {
  lineId: UnitLineId;
  quality: Quality;
  cell: [number, number];
  target: { x: number; y: number };
  unit: Unit | null;
}
