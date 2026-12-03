import type { BossId, CodexData, MobId, UnitLineId } from './types';

const KEY = 'i-am-agentman.codex.v1';

export const ALL_ENDINGS: { id: string; name: string; desc: string; hint: string }[] = [
  {
    id: '上市敲钟',
    name: '上市敲钟',
    desc: '守住 10 波甲方攻势，成功把项目带上敲钟舞台。',
    hint: '打赢第 10 波终局死线决战。',
  },
  {
    id: '弹尽粮绝',
    name: '弹尽粮绝',
    desc: '核心生命归零，项目被无限期搁置。',
    hint: '让核心耐久归零（没有摸鱼免死金牌兜底时）。',
  },
  {
    id: '删库跑路',
    name: '删库跑路',
    desc: '在商店角落按下了那个不该按的红色按钮。',
    hint: '在插件铺连按两次「rm -rf」禁断按钮。',
  },
];

export interface EggDef {
  id: string;
  name: string;
  desc: string;
  hint: string;
  legacy?: string[];
}

export const ALL_EGGS: EggDef[] = [
  {
    id: 'pet_medal',
    name: '摸鱼免死金牌',
    desc: '连续戳 5 次采样机左上角的电子小电视宠物，它会吐出金牌：+3 算力晶石，并在核心崩盘时自动满血复活一次。',
    hint: '试着连续戳一戳采样机左上角的小电视宠物头…',
    legacy: ['pet'],
  },
  {
    id: 'prompt_rainbow',
    name: 'WILD 万能彩虹三连',
    desc: '三张 WILD 万能牌凑成一线，触发传说级彩虹召唤，直接空投一名传说/棱彩 Subagent。',
    hint: '通过悬赏令积累万能牌，让三张 WILD 排成任意中奖线。',
    legacy: ['joker'],
  },
  {
    id: 'fat_fish',
    name: '开源大肥鱼',
    desc: '在插件铺连续投喂柜台后的蓝色大肥鱼店长 2 碗白米饭，它开心地回赠 +2 算力晶石与 1 张万能牌，并永久点亮本图鉴彩蛋。',
    hint: '备战时去插件铺左侧柜台，连喂两碗白米饭（每碗 40 Token）。',
  },
  {
    id: 'rm_rf',
    name: '禁断删库按钮',
    desc: '插件铺左下角那个大肥鱼店长都不敢碰的红色按钮，按两次会触发 rm -rf /，直接删库跑路。',
    hint: '找到插件铺角落里最小的红色按钮，冷静地按两下。',
    legacy: ['rmrf'],
  },
];

export const CODEX_TOTALS = {
  units: 17,
  mobsBosses: 26,
  items: 57,
  endingsEggs: ALL_ENDINGS.length + ALL_EGGS.length,
};

const EMPTY: CodexData = { units: [], bosses: [], endings: [], items: [], eggs: [], mobs: [] };

function migrateEggs(list: string[]): string[] {
  const out = new Set<string>();
  for (const raw of list) {
    const direct = ALL_EGGS.find((e) => e.id === raw);
    if (direct) {
      out.add(direct.id);
      continue;
    }
    const legacy = ALL_EGGS.find((e) => e.legacy?.includes(raw));
    if (legacy) out.add(legacy.id);
  }
  return [...out];
}

export class Codex {
  data: CodexData;

  constructor() {
    this.data = Codex.load();
  }

  static load(): CodexData {
    try {
      if (typeof localStorage === 'undefined') return { ...EMPTY };
      const raw = localStorage.getItem(KEY);
      if (!raw) return { ...EMPTY };
      const parsed = JSON.parse(raw) as Partial<CodexData>;
      return {
        units: parsed.units ?? [],
        bosses: parsed.bosses ?? [],
        endings: parsed.endings ?? [],
        items: parsed.items ?? [],
        eggs: migrateEggs(parsed.eggs ?? []),
        mobs: parsed.mobs ?? [],
      };
    } catch {
      return { ...EMPTY };
    }
  }

  save(): void {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch {
      /* 私密模式下静默失败 */
    }
  }

  seeUnit(id: UnitLineId): void {
    if (!this.data.units.includes(id)) {
      this.data.units.push(id);
      this.save();
    }
  }

  seeBoss(id: BossId): void {
    if (!this.data.bosses.includes(id)) {
      this.data.bosses.push(id);
      this.save();
    }
  }

  seeMob(id: MobId): void {
    if (!this.data.mobs.includes(id)) {
      this.data.mobs.push(id);
      this.save();
    }
  }

  seeItem(id: string): void {
    if (!this.data.items.includes(id)) {
      this.data.items.push(id);
      this.save();
    }
  }

  unlockEnding(id: string): void {
    if (!this.data.endings.includes(id)) {
      this.data.endings.push(id);
      this.save();
    }
  }

  unlockEgg(id: string): void {
    const canonical = ALL_EGGS.find((e) => e.id === id)?.id ?? id;
    if (!this.data.eggs.includes(canonical)) {
      this.data.eggs.push(canonical);
      this.save();
    }
  }

  eggUnlocked(egg: EggDef): boolean {
    return this.data.eggs.includes(egg.id) || (egg.legacy ?? []).some((l) => this.data.eggs.includes(l));
  }
}
