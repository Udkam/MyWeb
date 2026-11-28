export type TempId = 'calm' | 'standard' | 'heat';

export interface TempPreset {
  id: TempId;
  value: number;
  label: string;
  name: string;
  color: string;
  glow: string;
  desc: string;
}

/**
 * v11 机制解耦：运行模式只影响场上 Subagent 的战斗行为，
 * 彻底不再篡改抽奖机的品质概率。
 */
export const TEMPS: TempPreset[] = [
  {
    id: 'calm',
    value: 0.1,
    label: '0.1',
    name: '严谨',
    color: '#2563EB',
    glow: '#93C5FD',
    desc: '减伤稳健 +15% · 每秒回复 0.5 生命 · 攻速 -8%',
  },
  {
    id: 'standard',
    value: 0.7,
    label: '0.7',
    name: '标准',
    color: '#149660',
    glow: '#6EE7B7',
    desc: '均衡推理 · 无过热副作用',
  },
  {
    id: 'heat',
    value: 1.8,
    label: '1.8',
    name: '超频',
    color: '#E04832',
    glow: '#FCA5A5',
    desc: '攻速与技能伤害 +35% · 持续累积过热走神',
  },
];

export const CALM_DMG_REDUCTION = 0.15;
export const CALM_REGEN = 0.5;
export const CALM_ATK_SPEED_MULT = 0.92;
export const HEAT_ATK_SPEED = 1.35;
export const HEAT_SKILL_DMG = 0.35;
export const HEAT_HALLU_GAIN = 12;
export const CALM_HALLU_REDUCE = 8;
export const HALLU_OVERLOAD = 80;
export const HALLU_UNIT_MULT = 1.8;
export const HALLU_UNIT_CHANCE = 0.3;

export const CLIENT_QUOTES: string[] = [
  '顺便把底层架构也免费重写了吧？',
  '别管报错日志，你先盲猜一版！',
  '老板就在我身后盯着屏幕呢！',
  '能不能做出五彩斑斓的极简白？',
  '这个需求很简单，今晚能上线吧？',
  '我朋友说用 AI 十分钟就做完了。',
  '在吗？在吗？在吗？看到了回我一下？',
  '先做个 100% 还原的初版，预算先不谈。',
  '客户明天要演示，你先随便糊一个。',
  '把字体放大一点，再缩小一点。',
  '蓝色不够大气，换成那种高级的黑。',
  '这个按钮能不能又低调又抢眼？',
  '我要的是一种感觉，你懂吧？',
  '预算砍一半，功能一个都不能少。',
  '先上线，Bug 后面再改，相信我。',
  '竞品昨天加了 AI，你也加一个。',
  '这不就是改个颜色吗，怎么要两天？',
  '文档先不用写了，代码写详细点就行。',
  '这个功能先做着，需求我还没想好。',
  '能不能做成那种……算了你看着办。',
];
