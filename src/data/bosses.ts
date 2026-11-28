import type { BossDef, BossId, MobDef, MobId } from '../core/types';
import type { Rng } from '../core/rng';
import { shuffle } from '../core/rng';

export const MOBS: MobDef[] = [
  {
    id: 'voice',
    name: '60秒语音条',
    hp: 60,
    atk: 5.2,
    speed: 0.055,
    range: 0.03,
    interval: 0.9,
    scale: 1,
    behavior: 'melee',
    trait: '未读红点冲刺 · 高速近战声波连发',
  },
  {
    id: 'pie',
    name: '需求膨胀大饼',
    hp: 92,
    atk: 5.0,
    speed: 0.032,
    range: 0.03,
    interval: 1.1,
    scale: 1.15,
    behavior: 'melee',
    trait: '被击杀沿裂痕一分为二，分裂 2 只迷你碎饼',
  },
  {
    id: 'null',
    name: '空指针幽灵',
    hp: 68,
    atk: 7.5,
    speed: 0.048,
    range: 0.18,
    interval: 1.6,
    scale: 1.05,
    behavior: 'ranged',
    trait: '抛出 NullPointer 黑球，命中使友军短暂丢失目标',
  },
  {
    id: 'rainbow',
    name: '五彩斑斓黑棱镜',
    hp: 52,
    atk: 6.9,
    speed: 0.036,
    range: 0.19,
    interval: 1.6,
    scale: 1.05,
    behavior: 'ranged',
    trait: '悬浮棱镜炮台：色差光弹致盲减速我方 25%',
  },
  {
    id: 'revision',
    name: '回滚初版重锤',
    hp: 46,
    atk: 18.8,
    speed: 0.06,
    range: 0.035,
    interval: 1.8,
    scale: 1.15,
    behavior: 'melee',
    trait: '抡起 V1 血红钢印巨锤的高攻重击近战',
  },
  {
    id: 'howler',
    name: '@全员 夺命扩音器',
    hp: 96,
    atk: 5,
    speed: 0.032,
    range: 0.03,
    interval: 1.2,
    scale: 1.25,
    behavior: 'aura',
    trait: '机械双腿巨型高音喇叭：环形声波加速周围工单',
  },
  {
    id: 'promiser',
    name: '热修打补丁机',
    hp: 60,
    atk: 3.1,
    speed: 0.03,
    range: 0.16,
    interval: 2.2,
    scale: 1,
    behavior: 'heal',
    trait: '头顶翠绿十字灯箱，输液软管持续为受损工单回血',
  },
  {
    id: 'legacy',
    name: '祖传屎山机柜',
    hp: 116,
    atk: 6.3,
    speed: 0.028,
    range: 0.032,
    interval: 1.25,
    scale: 1.2,
    behavior: 'tank',
    trait: '正面顶着铆钉防爆钢盾，减免远程伤害 45%，背后排线脆弱',
  },
  {
    id: 'popup',
    name: '流氓弹窗飞蝠',
    hp: 42,
    atk: 3.3,
    speed: 0.072,
    range: 0.025,
    interval: 0.55,
    scale: 0.8,
    behavior: 'flyer',
    trait: '展开紫色锯齿蝠翼、离地悬浮绕后的关不掉的弹窗',
  },
  {
    id: 'loop',
    name: 'while(true) 死锁齿轮',
    hp: 88,
    atk: 4.5,
    speed: 0.034,
    range: 0.18,
    interval: 1.8,
    scale: 1.1,
    behavior: 'ranged',
    trait: '中心 ∞ 双咬合尖刺齿轮，锁链弹削减目标 18 点能量',
  },
  {
    id: 'notfound',
    name: '404 断链迷雾怪',
    hp: 58,
    atk: 5.6,
    speed: 0.058,
    range: 0.03,
    interval: 0.8,
    scale: 1.05,
    behavior: 'stealth',
    trait: '闪避首次远程投射物 · 1.4s 隐身 / 2.8s 显形循环，被检索位感知或红外夜视仪立即显形易伤',
  },
  {
    id: 'oom',
    name: 'OOM 内存膨胀球',
    hp: 96,
    atk: 5.2,
    speed: 0.024,
    range: 0.032,
    interval: 1.4,
    scale: 1.2,
    behavior: 'tank',
    trait: '存活每满 3 秒体积与攻击力膨胀 +18%（最多 3 层），不及时点杀会变成巨型肉弹',
  },
  {
    id: 'cors',
    name: '跨域红叉拦截墙',
    hp: 128,
    atk: 4.2,
    speed: 0.028,
    range: 0.03,
    interval: 1.8,
    scale: 1.22,
    behavior: 'tank',
    trait: '举着 CORS BLOCKED 路障缓步推进，拦截穿过它的非穿透远程子弹',
  },
  {
    id: 'mergeconflict',
    name: 'Git 冲突双头蛇',
    hp: 72,
    atk: 6.2,
    speed: 0.052,
    range: 0.035,
    interval: 1.05,
    scale: 1.1,
    behavior: 'melee',
    trait: '死亡时原地分裂为 HEAD 与 dev 两条高速小蛇继续冲锋',
  },
  {
    id: 'fakebie',
    name: 'AI 幻觉假新闻气球',
    hp: 62,
    atk: 4.4,
    speed: 0.036,
    range: 0.2,
    interval: 1.8,
    scale: 1.02,
    behavior: 'flyer',
    trait: '漂浮后排释放粉色致幻电波，使随机 1 名未连线友军攻速短暂 -20%',
  },
  {
    id: 'tokenleech',
    name: 'Token 账单吸血蚊',
    hp: 46,
    atk: 7.2,
    speed: 0.086,
    range: 0.03,
    interval: 0.7,
    scale: 0.9,
    behavior: 'melee',
    trait: '高速突袭前排，每次叮咬偷取护盾；被击杀时当场掉落 +8 Token',
  },
];

export const MOB_BY_ID: Record<MobId, MobDef> = Object.fromEntries(
  MOBS.map((m) => [m.id, m]),
) as Record<MobId, MobDef>;

export const BOSSES: BossDef[] = [
  {
    id: 'call',
    name: '夺命连环 Call',
    epithet: '狂震巨型大哥大',
    desc: '浑身剧烈震动，发射环形音波震退前排，周期性锁定后排发射未接来电激光。',
    hp: 2450,
    atk: 15,
    speed: 0.012,
    ability: 'gaze',
    accent: '#7BF0B0',
  },
  {
    id: 'pieking',
    name: '千层画饼王',
    epithet: '黄金大饼巨像',
    desc: '超大号金色画饼王，每损失 35% 生命分裂护卫大饼，并泰山压顶拍地。',
    hp: 2450,
    atk: 13,
    speed: 0.02,
    ability: 'splitking',
    accent: '#FFC94D',
  },
  {
    id: 'nodemodules',
    name: 'node_modules',
    epithet: '依赖黑洞巨兽',
    desc: '深紫漩涡黑洞，每隔 6 秒吐出废弃依赖骷髅兵，并展开减速引力场。',
    hp: 2450,
    atk: 14,
    speed: 0.018,
    ability: 'necro',
    accent: '#B07CFF',
  },
  {
    id: 'bsod',
    name: '蓝屏死神',
    epithet: '0x0000007B 死机立方',
    desc: '巨型哭脸蓝屏立方体，每隔 7 秒锁定一片矩形蓝屏死机区，延迟 1.5 秒冻结区内友军并降下落雷。',
    hp: 2450,
    atk: 14,
    speed: 0.015,
    ability: 'bsod',
    accent: '#3B82F6',
  },
  {
    id: 'regexhydra',
    name: '灾难回溯九头蛇',
    epithet: '正则乱码机械蛇首',
    desc: '三颗闪烁正则乱码的机械蛇首，受低伤高频攻击会叠加快攻层数；被高爆发技能一击断首则眩晕。',
    hp: 2450,
    atk: 15,
    speed: 0.02,
    ability: 'hydra',
    accent: '#10B981',
  },
  {
    id: 'legacywall',
    name: '祖传旧接口',
    epithet: '远古石碑守卫',
    desc: '写满 DO NOT TOUCH 的巨型机柜石魔，正面高额减伤；重锤砸地眩晕前排。',
    hp: 4450,
    atk: 20,
    speed: 0.017,
    ability: 'colossus',
    accent: '#AFC0D8',
  },
  {
    id: 'dualpms',
    name: '需求分裂症',
    epithet: '双子产品经理投影',
    desc: '半血时分身为“要极简白”与“要炫彩黑”真假双身同时轰炸，检索扫描或累计伤害可识破虚影。',
    hp: 4380,
    atk: 19,
    speed: 0.036,
    ability: 'twins',
    accent: '#C58BFF',
  },
  {
    id: 'threeam',
    name: '凌晨三点',
    epithet: '红温甲方大魔王',
    desc: '头顶冒火的巨型恶魔显示器，降下「明早就要！」死线陨石雨，地面红圈预警。',
    hp: 4500,
    atk: 22,
    speed: 0.024,
    ability: 'inferno',
    accent: '#FF6B57',
  },
  {
    id: 'droptable',
    name: '删库跑路',
    epithet: 'DROP TABLE 毁灭推土机',
    desc: '重装甲数据库粉碎机，周期性向后方发射锁链抓取或横向碾压冲击波，半血开启红温狂暴。',
    hp: 4520,
    atk: 21,
    speed: 0.02,
    ability: 'droptable',
    accent: '#F97316',
  },
  {
    id: 'paperclip',
    name: '对齐失控',
    epithet: '回形针无限增殖暴君',
    desc: '终极失控 AI Boss，每 8 秒将散落残骸转化为自爆回形针虫群，并张开反算力力场考验全队 AOE 与工作流爆发。',
    hp: 4450,
    atk: 21,
    speed: 0.022,
    ability: 'paperclip',
    accent: '#E2E8F0',
  },
];

export const BOSS_BY_ID: Record<BossId, BossDef> = Object.fromEntries(
  BOSSES.map((b) => [b.id, b]),
) as Record<BossId, BossDef>;

const MID_BOSS_IDS: BossId[] = ['call', 'pieking', 'nodemodules', 'bsod', 'regexhydra'];
const FINAL_BOSS_IDS: BossId[] = ['legacywall', 'dualpms', 'threeam', 'droptable', 'paperclip'];
export const MID_BOSSES = BOSSES.filter((b) => MID_BOSS_IDS.includes(b.id));
export const FINAL_BOSSES = BOSSES.filter((b) => FINAL_BOSS_IDS.includes(b.id));

export interface WaveGroup {
  mob: MobId;
  count: number;
  elite?: boolean;
}

const WAVE_TABLE: WaveGroup[][] = [
  [
    { mob: 'voice', count: 5 },
    { mob: 'pie', count: 2 },
    { mob: 'popup', count: 1 },
  ],
  [
    { mob: 'voice', count: 5 },
    { mob: 'pie', count: 2 },
    { mob: 'null', count: 2 },
    { mob: 'popup', count: 2 },
  ],
  [
    { mob: 'legacy', count: 1 },
    { mob: 'voice', count: 4 },
    { mob: 'pie', count: 2 },
    { mob: 'cors', count: 1 },
  ],
  [
    { mob: 'legacy', count: 1 },
    { mob: 'voice', count: 4 },
    { mob: 'rainbow', count: 2 },
    { mob: 'revision', count: 2, elite: true },
    { mob: 'tokenleech', count: 2 },
  ],
  [
    { mob: 'legacy', count: 1 },
    { mob: 'voice', count: 4 },
    { mob: 'oom', count: 1, elite: true },
    { mob: 'fakebie', count: 1 },
    { mob: 'cors', count: 1 },
  ],
  [
    { mob: 'legacy', count: 2 },
    { mob: 'loop', count: 1 },
    { mob: 'notfound', count: 2, elite: true },
    { mob: 'rainbow', count: 2 },
    { mob: 'oom', count: 1 },
    { mob: 'voice', count: 4 },
  ],
  [
    { mob: 'legacy', count: 3 },
    { mob: 'loop', count: 2 },
    { mob: 'promiser', count: 2, elite: true },
    { mob: 'pie', count: 3 },
    { mob: 'mergeconflict', count: 2 },
    { mob: 'cors', count: 1 },
  ],
  [
    { mob: 'legacy', count: 3 },
    { mob: 'cors', count: 2 },
    { mob: 'loop', count: 2 },
    { mob: 'notfound', count: 3 },
    { mob: 'rainbow', count: 3 },
    { mob: 'howler', count: 1, elite: true },
    { mob: 'fakebie', count: 2 },
  ],
  [
    { mob: 'legacy', count: 3 },
    { mob: 'loop', count: 2 },
    { mob: 'mergeconflict', count: 2 },
    { mob: 'voice', count: 6 },
    { mob: 'pie', count: 4 },
    { mob: 'oom', count: 2 },
    { mob: 'rainbow', count: 4 },
    { mob: 'revision', count: 3, elite: true },
    { mob: 'tokenleech', count: 3 },
  ],
  [
    { mob: 'legacy', count: 1 },
    { mob: 'loop', count: 2 },
    { mob: 'rainbow', count: 2 },
    { mob: 'tokenleech', count: 2 },
    { mob: 'notfound', count: 1 },
    { mob: 'promiser', count: 1, elite: true },
    { mob: 'popup', count: 2 },
  ],
];

export function isBossWave(wave: number): boolean {
  return wave % 5 === 0;
}

/** 阶段映射（无尽模式兼容）：第 1~5 波为阶段 0，第 6~10 波为阶段 1，以此类推。 */
export function stageForWave(wave: number): number {
  return Math.floor((Math.max(1, wave) - 1) / 5);
}

export function waveGroups(wave: number): WaveGroup[] {
  return WAVE_TABLE[Math.max(0, Math.min(WAVE_TABLE.length - 1, wave - 1))];
}

export function waveTotal(wave: number): number {
  const adds = waveGroups(wave).reduce((s, g) => s + g.count, 0);
  return adds + (isBossWave(wave) ? 1 : 0);
}

export function actForWave(wave: number): 1 | 2 | 3 {
  if (wave <= 4) return 1;
  if (wave <= 7) return 2;
  return 3;
}

export interface BossPair {
  mid: BossDef;
  final: BossDef;
}

export function rollBossPair(rng: Rng): BossPair {
  const midOrder = shuffle(rng, MID_BOSSES);
  const finalOrder = shuffle(rng, FINAL_BOSSES);
  return { mid: midOrder[0], final: finalOrder[0] };
}

export function bossForWave(pair: BossPair, wave: number): BossDef | null {
  if (wave === 5) return pair.mid;
  if (wave === 10) return pair.final;
  // 无尽模式预留：第 11 波起每逢 5 的倍数轮换双 Boss 池
  return null;
}

export const BOSS_WAVE_GEMS = 4;
export const WAVE_GOLD_BASE = 115;
