import type { BossId, MobId, SymbolId, UnitLineId } from '../core/types';
import {
  PIX_INK,
  Pix,
  bevel,
  dither,
  ellipse,
  fill,
  frameRect,
  line,
  orb,
  pixText,
  px,
  ramp,
  spark,
  type Ramp,
} from './pix';

export type ArtFn = (p: Pix, frame: number) => void;

const SKIN = ramp('#F6D9C2');
const WHITE = ramp('#F4F6FA');
const STEEL = ramp('#B9C4CE');
const DARK_METAL = ramp('#3B465C');
const NAVY = ramp('#2B3A68');
const GOLD = ramp('#FFC94D');
const PURPLE = ramp('#B07CFF');
const RED = ramp('#FF5C6C');

function eyeDot(p: Pix, x: number, y: number, open = true): void {
  if (!open) {
    fill(p, x - 1, y + 1, 3, 1, PIX_INK);
    return;
  }
  fill(p, x, y, 2, 2, PIX_INK);
  px(p, x, y, '#FFFFFF');
}

function blushPix(p: Pix, x: number, y: number): void {
  fill(p, x, y, 2, 1, '#FF9FB8');
  px(p, x + 1, y + 1, '#FF9FB8');
}

function feet(p: Pix, color: Ramp, y = 26): void {
  bevel(p, 9, y, 5, 5, color);
  bevel(p, 18, y, 5, 5, color);
  fill(p, 8, y + 4, 6, 2, color.deep);
  fill(p, 18, y + 4, 6, 2, color.deep);
}

function helperHands(p: Pix, color: Ramp, leftY = 17, rightY = 17): void {
  bevel(p, 5, leftY, 3, 7, color);
  bevel(p, 24, rightY, 3, 7, color);
  fill(p, 5, leftY + 6, 3, 2, SKIN.mid);
  fill(p, 24, rightY + 6, 3, 2, SKIN.mid);
}

// ════════════════════════════════════════════════════════════
// 八大 Subagent —— 32×32 原生像素网格 · 2 帧待机
// ════════════════════════════════════════════════════════════
export const HERO_DRAW: Record<UnitLineId, ArtFn> = {
  coder(p, f) {
    const bob = f === 1 ? 1 : 0;
    feet(p, ramp('#33456B'), 25 + bob);
    // 背后的 RGB 键盘
    bevel(p, 3, 18 + bob, 8, 4, DARK_METAL);
    const keys = ['#FF5C7A', '#FFC94D', '#7ED957', '#38D6C4'];
    for (let i = 0; i < 3; i++) px(p, 4 + i * 2, 19 + bob, keys[(i + f) % 4]);
    // 蓝色卫衣
    bevel(p, 8, 14 + bob, 16, 12, ramp('#4A7DFF'));
    fill(p, 10, 22 + bob, 12, 2, '#3D68DA');
    fill(p, 15, 17 + bob, 2, 6, '#DCE8FF');
    helperHands(p, ramp('#3D68DA'), 17 + bob, 17 + bob);
    // 头
    const hy = 8 + bob;
    orb(p, 16, hy, 6.5, 5.8, SKIN);
    // 蓝帽
    fill(p, 9, hy - 6, 14, 4, '#2F5BD6');
    fill(p, 9, hy - 5, 14, 1, '#6E9BFF');
    fill(p, 13, hy - 2, 11, 2, '#2347B8');
    fill(p, 22, hy - 1, 4, 1, '#1B3A9E');
    // 黑框眼镜
    frameRect(p, 10, hy - 1, 5, 4, PIX_INK);
    frameRect(p, 17, hy - 1, 5, 4, PIX_INK);
    px(p, 15, hy, PIX_INK);
    px(p, 11, hy, '#FFFFFF');
    px(p, 18, hy, '#FFFFFF');
    eyeDot(p, 12, hy + 1);
    eyeDot(p, 19, hy + 1);
    fill(p, 15, hy + 3, 3, 1, '#8A5C48');
    blushPix(p, 9, hy + 3);
    // 手持 RGB 键盘武器
    bevel(p, 22, 21 + bob, 9, 4, DARK_METAL);
    for (let i = 0; i < 4; i++) px(p, 23 + i * 2, 22 + bob, keys[(i + f + 1) % 4]);
    spark(p, 29, 18 + bob, f === 1 ? '#7ED957' : '#FFC94D', 2);
  },
  firewall(p, f) {
    const bob = f === 1 ? 1 : 0;
    feet(p, ramp('#2C3F66'), 25 + bob);
    helperHands(p, ramp('#C57A28'), 17 + bob, 17 + bob);
    // 橙金装甲
    bevel(p, 8, 14 + bob, 16, 12, ramp('#F5A94B'));
    bevel(p, 11, 17 + bob, 10, 7, ramp('#FFD08A'));
    fill(p, 12, 20 + bob, 8, 1, '#C57A28');
    fill(p, 15, 16 + bob, 2, 8, '#FFE3B0');
    // 肩甲
    orb(p, 7, 16 + bob, 3.4, 3.4, ramp('#3E6BD8'), { dither: false });
    orb(p, 25, 16 + bob, 3.4, 3.4, ramp('#3E6BD8'), { dither: false });
    // 头盔
    const hy = 9 + bob;
    orb(p, 16, hy, 6.4, 5.6, ramp('#5B7EDB'));
    fill(p, 10, hy - 1, 13, 4, '#2C3F66');
    fill(p, 11, hy, 11, 2, '#7DF3FF');
    fill(p, 12, hy, 4, 1, '#FFFFFF');
    fill(p, 15, hy + 3, 3, 1, '#2C3F66');
    fill(p, 14, hy - 6, 4, 3, '#F5A94B');
    px(p, 16, hy - 7, f === 1 ? '#FFFFFF' : '#7EF0B0');
    // 巨型防爆盾
    bevel(p, 1, 12 + bob, 9, 16, ramp('#58B7FF'));
    fill(p, 2, 13 + bob, 7, 1, '#BFF3FF');
    fill(p, 3, 16 + bob, 5, 8, '#2C3F66');
    fill(p, 5, 17 + bob, 1, 6, '#8FF3FF');
    fill(p, 4, 19 + bob, 3, 1, '#8FF3FF');
    if (f === 1) spark(p, 6, 14 + bob, '#FFFFFF', 2);
  },
  regex(p, f) {
    const bob = f === 1 ? 1 : 0;
    feet(p, ramp('#24565A'), 25 + bob);
    // 青色风衣
    bevel(p, 8, 14 + bob, 16, 13, ramp('#2FBDB4'));
    fill(p, 15, 16 + bob, 2, 10, '#BFF7EF');
    fill(p, 10, 24 + bob, 4, 3, '#25A39C');
    fill(p, 18, 24 + bob, 4, 3, '#25A39C');
    helperHands(p, ramp('#25A39C'), 17 + bob, 16 + bob);
    // 头
    const hy = 8 + bob;
    orb(p, 16, hy, 6, 5.5, SKIN);
    // 猎鹿帽
    fill(p, 9, hy - 5, 14, 3, '#8B6248');
    fill(p, 8, hy - 3, 5, 2, '#7A5239');
    fill(p, 20, hy - 3, 6, 2, '#7A5239');
    fill(p, 10, hy - 4, 5, 1, '#B98A68');
    // 狙击镜独眼
    orb(p, 21, hy, 3.4, 3.2, DARK_METAL, { dither: false });
    fill(p, 20, hy - 1, 4, 2, '#7DF3FF');
    px(p, 21, hy - 1, '#FFFFFF');
    eyeDot(p, 12, hy + 1);
    fill(p, 13, hy + 3, 3, 1, '#8A5C48');
    // 狙击枪
    line(p, 15, 22 + bob, 28, 12 + bob, '#39445C', 2);
    line(p, 16, 21 + bob, 23, 15 + bob, '#56637C', 1);
    fill(p, 26, 10 + bob, 4, 2, '#7DF3FF');
    if (f === 1) spark(p, 29, 9 + bob, '#8FF3FF', 3);
  },
  rag(p, f) {
    const bob = f === 1 ? 1 : 0;
    // 环绕书页
    bevel(p, 1, 18 + bob, 6, 8, WHITE);
    fill(p, 2, 20 + bob, 4, 1, '#B9A7D9');
    fill(p, 2, 23 + bob, 4, 1, '#B9A7D9');
    bevel(p, 25, 15 + bob, 6, 8, WHITE);
    fill(p, 26, 17 + bob, 4, 1, '#B9A7D9');
    fill(p, 26, 20 + bob, 4, 1, '#B9A7D9');
    // 学者袍
    fill(p, 10, 15 + bob, 12, 12, '#8F5BE8');
    fill(p, 9, 22 + bob, 14, 4, '#7A4BC9');
    fill(p, 8, 25 + bob, 16, 2, '#5E38A0');
    fill(p, 15, 16 + bob, 2, 9, '#E4CEFF');
    bevel(p, 12, 18 + bob, 8, 3, ramp('#A97AF0'));
    // 头
    const hy = 8 + bob;
    orb(p, 16, hy, 6.2, 5.6, ramp('#C9A6FF'));
    fill(p, 12, hy - 1, 3, 1, '#F4ECFF');
    eyeDot(p, 12, hy + 1);
    eyeDot(p, 19, hy + 1);
    fill(p, 15, hy + 3, 3, 1, '#6C4FA0');
    // 学位帽
    fill(p, 9, hy - 6, 14, 3, '#3E2B5C');
    fill(p, 16, hy - 9, 1, 4, '#3E2B5C');
    fill(p, 7, hy - 7, 18, 1, '#2B1D40');
    fill(p, 24, hy - 4, 1, 4, '#FFC94D');
    px(p, 25, hy, '#FFC94D');
    // 向量立方
    bevel(p, 20, 22 + bob, 5, 5, PURPLE);
    px(p, 21, 23 + bob, '#FFFFFF');
    spark(p, 4, 13 + bob, f === 1 ? '#FFC94D' : '#DDB6FF', 2);
  },
  crawler(p, f) {
    const bob = f === 1 ? 1 : 0;
    // 八爪蛛腿
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 4; i++) {
        const y0 = 20 + bob + i;
        line(p, 16 + side * 4, y0, 16 + side * (9 + i), 17 + bob + i * 2 + (f === 1 && i % 2 === 0 ? 1 : 0), '#56606F', 1);
        line(p, 16 + side * (9 + i), 17 + bob + i * 2, 16 + side * (11 + i), 27 + (i % 2), '#3E4856', 1);
      }
    }
    orb(p, 16, 22 + bob, 8, 4.6, ramp('#7ED957'));
    fill(p, 12, 20 + bob, 8, 2, '#3A6B36');
    for (let i = 0; i < 3; i++) px(p, 12 + i * 3, 23 + bob, '#1B3A1B');
    // 骑手
    bevel(p, 12, 12 + bob, 9, 8, ramp('#3D8A55'));
    fill(p, 11, 14 + bob, 2, 5, '#2F6E44');
    orb(p, 16, 7 + bob, 5.6, 5, SKIN);
    fill(p, 10, 3 + bob, 13, 3, '#2F6E44');
    fill(p, 11, 5 + bob, 11, 1, '#4CA86E');
    eyeDot(p, 13, 8 + bob);
    eyeDot(p, 19, 8 + bob, f === 0);
    fill(p, 15, 10 + bob, 3, 1, '#8A5C48');
    // 钩枪
    line(p, 21, 15 + bob, 28, 11 + bob, '#8A94A8', 2);
    line(p, 29, 10 + bob, 29, 8 + bob, '#8A94A8', 1);
    spark(p, 29, 7 + bob, f === 1 ? '#FFE066' : '#BFF7A8', 2);
  },
  daemon(p, f) {
    const bob = f === 1 ? 1 : 0;
    // 床单幽灵
    fill(p, 10, 12 + bob, 13, 13, WHITE.mid);
    fill(p, 9, 15 + bob, 15, 9, WHITE.mid);
    fill(p, 10, 11 + bob, 12, 2, WHITE.hi);
    fill(p, 20, 14 + bob, 4, 12, WHITE.lo);
    fill(p, 9, 23 + bob, 15, 3, WHITE.mid);
    // 波浪底边
    fill(p, 9, 25 + bob, 3, 3, WHITE.mid);
    fill(p, 14, 25 + bob, 3, 4, WHITE.lo);
    fill(p, 19, 25 + bob, 2, 3, WHITE.mid);
    fill(p, 23, 24 + bob, 1, 4, WHITE.lo);
    fill(p, 6, 26 + bob, 2, 2, WHITE.mid);
    fill(p, 12, 27 + bob, 2, 2, WHITE.lo);
    fill(p, 17, 27 + bob, 2, 2, WHITE.mid);
    fill(p, 22, 26 + bob, 2, 2, WHITE.lo);
    // 脸
    eyeDot(p, 12, 16 + bob, f === 0);
    eyeDot(p, 19, 16 + bob, f === 0);
    fill(p, 15, 19 + bob, 3, 1, '#7A8A9A');
    blushPix(p, 9, 18 + bob);
    blushPix(p, 21, 18 + bob);
    // 奶茶
    bevel(p, 24, 19 + bob, 6, 8, ramp('#F2C9A0'));
    fill(p, 25, 22 + bob, 4, 3, '#8B5E3C');
    for (let i = 0; i < 3; i++) px(p, 25 + i * 2, 24 + bob, '#3A2A26');
    line(p, 28, 18 + bob, 30, 14 + bob, '#FF8AD8', 1);
  },
  barista(p, f) {
    const bob = f === 1 ? 1 : 0;
    feet(p, ramp('#8A5A64'), 25 + bob);
    helperHands(p, ramp('#FFD3E0'), 17 + bob, 16 + bob);
    // 围裙
    bevel(p, 9, 14 + bob, 14, 12, ramp('#FFE3EC'));
    bevel(p, 12, 18 + bob, 9, 8, ramp('#FF9FB8'));
    fill(p, 12, 20 + bob, 9, 1, '#C96A86');
    // 绿色心形屏
    fill(p, 14, 18 + bob, 4, 2, '#7EF0B0');
    fill(p, 13, 20 + bob, 6, 2, '#7EF0B0');
    fill(p, 14, 22 + bob, 4, 1, '#7EF0B0');
    px(p, 14, 19 + bob, '#1B1926');
    px(p, 17, 19 + bob, '#1B1926');
    // 头
    const hy = 8 + bob;
    orb(p, 16, hy, 6.2, 5.6, ramp('#FFEFD8'));
    fill(p, 9, hy - 4, 3, 7, '#B57A52');
    fill(p, 21, hy - 4, 3, 7, '#B57A52');
    eyeDot(p, 13, hy + 1);
    eyeDot(p, 19, hy + 1);
    fill(p, 15, hy + 3, 3, 1, '#B57A52');
    blushPix(p, 10, hy + 3);
    blushPix(p, 21, hy + 3);
    // 咖啡壶帽
    bevel(p, 10, hy - 7, 12, 4, STEEL);
    bevel(p, 13, hy - 10, 6, 3, WHITE);
    fill(p, 22, hy - 6, 3, 1, '#8A94A8');
    fill(p, 8, hy - 6, 2, 1, '#8A94A8');
    px(p, 16, hy - 10, '#FFFFFF');
    // 托盘
    fill(p, 24, 19 + bob, 7, 1, '#B9C4CE');
    bevel(p, 25, 16 + bob, 4, 3, WHITE);
    fill(p, 26, 17 + bob, 2, 1, '#8B5E3C');
    if (f === 1) {
      px(p, 13, hy - 13, '#FFFFFF');
      px(p, 19, hy - 12, '#FFFFFF');
    } else {
      px(p, 19, hy - 14, '#E6EDF2');
    }
  },
  mcp(p, f) {
    const bob = f === 1 ? 1 : 0;
    feet(p, ramp('#2A3550'), 25 + bob);
    // 蜂巢背包
    bevel(p, 24, 13 + bob, 6, 12, DARK_METAL);
    for (let i = 0; i < 2; i++) {
      fill(p, 26, 15 + bob + i * 4, 2, 2, i === f ? '#FFC94D' : '#5B7EDB');
    }
    helperHands(p, ramp('#243158'), 17 + bob, 17 + bob);
    // 军装
    bevel(p, 8, 14 + bob, 16, 12, NAVY);
    fill(p, 15, 15 + bob, 2, 10, '#FFC94D');
    fill(p, 10, 17 + bob, 2, 2, '#FFC94D');
    fill(p, 20, 17 + bob, 2, 2, '#FFC94D');
    // 头
    const hy = 8 + bob;
    orb(p, 16, hy, 6.2, 5.6, SKIN);
    fill(p, 9, hy - 5, 14, 3, '#1E2947');
    fill(p, 10, hy - 4, 12, 1, '#2E4068');
    fill(p, 12, hy - 2, 9, 1, '#FFC94D');
    eyeDot(p, 13, hy + 1);
    eyeDot(p, 19, hy + 1);
    fill(p, 15, hy + 3, 3, 1, '#8A5C48');
    // 耳机
    orb(p, 9, hy, 2.4, 2.4, GOLD, { dither: false });
    fill(p, 9, hy - 4, 7, 1, '#FFC94D');
    // 浮游炮
    const dy = f === 1 ? 4 : 5;
    bevel(p, 23, dy, 7, 4, GOLD);
    fill(p, 26, dy + 1, 1, 1, '#2B3A68');
    fill(p, 22, dy + 2, 2, 1, '#8A94A8');
    fill(p, 30, dy + 2, 2, 1, '#8A94A8');
    fill(p, 25, dy + 4, 1, 1, '#8A94A8');
    if (f === 1) spark(p, 28, dy - 2, '#FFE9A8', 2);
  },
  rsi(p, f) {
    const bob = f === 1 ? 1 : 0;
    const cy = 22 + bob;
    ellipse(p, 20, 37, 11, 2, 'rgba(103,232,249,0.35)');
    // 虹彩几何神环（背层）
    line(p, 4, cy + 4, 36, cy + 8, '#67E8F9', 1);
    line(p, 7, cy - 6, 33, cy + 12, '#C4B5FD', 1);
    line(p, 12, cy - 10, 28, cy + 14, '#F0ABFC', 1);
    // 悬浮长袍
    fill(p, 14, 16 + bob, 12, 15, '#F4F2EC');
    fill(p, 15, 18 + bob, 10, 11, '#E2E8F0');
    fill(p, 18, 16 + bob, 4, 16, '#A5F3FC');
    fill(p, 15, 24 + bob, 3, 2, '#2563EB');
    fill(p, 22, 26 + bob, 3, 2, '#9333EA');
    fill(p, 16, 31 + bob, 8, 2, '#CBD5E1');
    // 能量尾迹
    px(p, 17, 33 + bob, '#67E8F9');
    px(p, 20, 34 + bob, '#C4B5FD');
    px(p, 23, 33 + bob, '#F0ABFC');
    // 头部
    orb(p, 20, 11 + bob, 5.2, 4.6, ramp('#E0F2FE'), { dither: false });
    fill(p, 16, 10 + bob, 9, 2, '#0E7490');
    px(p, 18, 10 + bob, '#FFFFFF');
    px(p, 22, 10 + bob, '#FFFFFF');
    fill(p, 19, 14 + bob, 3, 1, '#0E7490');
    // 头顶迭代光点
    spark(p, 20, 3 + bob, f === 1 ? '#FFFFFF' : '#67E8F9', 3);
    spark(p, 12, 5 + bob, '#C4B5FD', 2);
    spark(p, 28, 5 + bob, '#F0ABFC', 2);
    spark(p, 8, 20 + bob, '#8FD9F5', 2);
    spark(p, 32, cy, '#F0ABFC', 2);
  },
  pnp(p, f) {
    const bob = f === 1 ? 1 : 0;
    const cy = 22 + bob;
    ellipse(p, 20, 37, 11, 2, 'rgba(192,38,211,0.3)');
    // 莫比乌斯全知棱镜光环
    line(p, 3, cy + 2, 37, cy + 10, '#9333EA', 1);
    line(p, 8, cy + 10, 32, cy - 2, '#F0ABFC', 1);
    line(p, 10, cy - 6, 30, cy + 12, '#67E8F9', 1);
    // 棱彩晶体身躯
    fill(p, 15, 15 + bob, 10, 16, '#9333EA');
    fill(p, 17, 17 + bob, 6, 12, '#C084FC');
    fill(p, 20, 15 + bob, 2, 16, '#F5D0FE');
    fill(p, 13, 20 + bob, 3, 4, '#67E8F9');
    fill(p, 24, 18 + bob, 3, 4, '#E0F2FE');
    fill(p, 16, 30 + bob, 8, 2, '#7E22CE');
    px(p, 18, 33 + bob, '#F0ABFC');
    px(p, 21, 34 + bob, '#67E8F9');
    // 头部与全知之眼
    orb(p, 20, 10 + bob, 5.2, 4.8, ramp('#F3E8FF'), { dither: false });
    fill(p, 16, 8 + bob, 9, 2, '#6B21A8');
    orb(p, 20, 11 + bob, 2.2, 2.4, ramp('#EDE9FE'), { dither: false });
    px(p, 20, 10 + bob, '#6B21A8');
    px(p, 19, 12 + bob, '#6B21A8');
    fill(p, 18, 15 + bob, 5, 1, '#6B21A8');
    // 公式碎片
    fill(p, 6, 12 + bob, 5, 1, '#C084FC');
    fill(p, 8, 10 + bob, 1, 5, '#C084FC');
    fill(p, 30, 16 + bob, 4, 1, '#67E8F9');
    fill(p, 30, 20 + bob, 4, 1, '#67E8F9');
    spark(p, 20, 2 + bob, f === 1 ? '#FFFFFF' : '#F0ABFC', 3);
    spark(p, 29, 8 + bob, '#67E8F9', 2);
    spark(p, 10, 26 + bob, '#F0ABFC', 2);
  },

  docker(p, f) {
    HERO_DRAW.firewall(p, f);
  },
  git(p, f) {
    HERO_DRAW.rag(p, f);
  },
  sandbox(p, f) {
    HERO_DRAW.crawler(p, f);
  },
  balancer(p, f) {
    HERO_DRAW.barista(p, f);
  },
  cuda(p, f) {
    HERO_DRAW.mcp(p, f);
  },
  zeroday(p, f) {
    HERO_DRAW.daemon(p, f);
  },
  turing(p, f) {
    HERO_DRAW.rsi(p, f);
  },};

// ════════════════════════════════════════════════════════════
// 13 种滚轮符号 —— 24×24 原生像素网格
// ════════════════════════════════════════════════════════════
export const SYMBOL_DRAW: Record<SymbolId, ArtFn> = {
  coder(p, f) {
    bevel(p, 2, 7, 20, 11, ramp('#2C3242'));
    fill(p, 3, 8, 18, 1, '#4E566C');
    const keys = ['#FF5C7A', '#FFC94D', '#7ED957', '#38D6C4', '#5B8CFF', '#B07CFF'];
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 8; i++) {
        fill(p, 4 + i * 2, 10 + row * 3, 1, 1, keys[(i + row * 2 + f) % keys.length]);
        px(p, 4 + i * 2, 11 + row * 3, '#14121D');
      }
    }
    fill(p, 7, 16, 10, 1, '#1A1E2A');
    spark(p, 19, 4, f === 1 ? '#BFF3FF' : '#FF8AD8', 2);
  },
  firewall(p, f) {
    fill(p, 6, 4, 12, 5, '#58B7FF');
    fill(p, 5, 6, 14, 10, '#4AA6F0');
    fill(p, 7, 16, 10, 4, '#3B8FD8');
    fill(p, 9, 8, 6, 2, '#8FF3FF');
    // 锁体
    bevel(p, 7, 10, 10, 9, DARK_METAL);
    fill(p, 9, 11, 6, 1, '#56637C');
    fill(p, 11, 13, 2, 3, '#8FF3FF');
    px(p, 11, 15, '#FFFFFF');
    if (f === 1) spark(p, 18, 7, '#BFF3FF', 2);
  },
  regex(p, f) {
    bevel(p, 10, 18, 4, 4, DARK_METAL);
    fill(p, 3, 15, 4, 2, '#56637C');
    orb(p, 12, 11, 8, 8, DARK_METAL, { dither: false });
    orb(p, 12, 11, 6, 6, ramp('#0F2233'), { dither: false });
    fill(p, 8, 11, 9, 1, '#E8FFFF');
    fill(p, 12, 7, 1, 9, '#E8FFFF');
    fill(p, 11, 10, 3, 3, '#38D6C4');
    px(p, 12, 10, '#FFFFFF');
    fill(p, 18, 17, 3, 2, '#FFC94D');
    spark(p, 20, 6, f === 1 ? '#8FF3FF' : '#FFFFFF', 2);
  },
  rag(p, f) {
    bevel(p, 5, 12, 14, 10, ramp('#E0D5F7'));
    fill(p, 7, 14, 10, 1, '#A98AD9');
    fill(p, 7, 17, 8, 1, '#A98AD9');
    bevel(p, 7, 8, 12, 9, WHITE);
    fill(p, 9, 10, 8, 1, '#B9A7D9');
    fill(p, 9, 13, 6, 1, '#B9A7D9');
    bevel(p, 8, 2, 8, 7, PURPLE);
    px(p, 10, 4, '#FFFFFF');
    px(p, 13, 6, '#DDB6FF');
    fill(p, 1, 14, 5, 1, '#8FF3FF');
    fill(p, 18, 16, 5, 1, '#8FF3FF');
    spark(p, 21, 4, f === 1 ? '#DDB6FF' : '#8FF3FF', 2);
  },
  crawler(p, f) {
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 4; i++) {
        const y = 12 + i;
        const lift = f === 1 && i % 2 === 0 ? 1 : 0;
        line(p, 12 + side * 3, y, 12 + side * (7 + i), y - 2 - lift, '#4C8A57', 1);
        line(p, 12 + side * (7 + i), y - 2 - lift, 12 + side * (9 + i), y + 4, '#2F6E44', 1);
      }
    }
    orb(p, 12, 12, 7, 5.4, ramp('#7ED957'));
    fill(p, 8, 8, 8, 2, '#2F6E44');
    for (let i = 0; i < 3; i++) px(p, 8 + i * 3, 12, f === 1 && i === 1 ? '#3A6B36' : PIX_INK);
    bevel(p, 10, 3, 4, 4, GOLD);
    line(p, 12, 3, 12, 1, '#FFC94D', 1);
    spark(p, 12, 1, f === 1 ? '#FFE066' : '#FFFFFF', 2);
  },
  daemon(p, f) {
    bevel(p, 6, 5, 12, 16, ramp('#F2C9A0'));
    fill(p, 7, 6, 10, 2, '#FFF1DC');
    fill(p, 8, 13, 8, 4, '#8B5E3C');
    for (let i = 0; i < 4; i++) fill(p, 8 + (i % 2) * 3, 14 + Math.floor(i / 2) * 2, 2, 2, '#3A2A26');
    fill(p, 8, 8, 8, 1, '#D9A26D');
    line(p, 14, 5, 17, 1, '#FF5C7A', 1);
    fill(p, 6, 5, 12, 1, '#FFFFFF');
    spark(p, 19, 8, f === 1 ? '#FFB6D0' : '#FFFFFF', 2);
  },
  barista(p, f) {
    fill(p, 4, 19, 16, 2, STEEL.mid);
    fill(p, 6, 20, 12, 1, STEEL.lo);
    bevel(p, 5, 8, 13, 12, ramp('#F4EEE2'));
    fill(p, 7, 9, 9, 2, '#8B5E3C');
    fill(p, 7, 9, 9, 1, '#A8754F');
    fill(p, 6, 11, 11, 1, '#D9D3C6');
    fill(p, 18, 11, 3, 1, '#F4EEE2');
    fill(p, 20, 12, 1, 4, '#F4EEE2');
    fill(p, 18, 15, 3, 1, '#F4EEE2');
    if (f === 1) {
      px(p, 8, 5, '#FFFFFF');
      px(p, 10, 3, '#FFFFFF');
      px(p, 12, 5, '#D9E2EA');
    } else {
      px(p, 9, 4, '#FFFFFF');
      px(p, 11, 2, '#D9E2EA');
    }
    spark(p, 18, 7, '#FFC94D', 2);
  },
  mcp(p, f) {
    bevel(p, 8, 10, 8, 6, GOLD);
    fill(p, 10, 12, 4, 2, '#2B3A68');
    px(p, 11, 12, '#8FF3FF');
    const spread = f === 1 ? 8 : 7;
    line(p, 8, 11, 8 - spread + 4, 5, '#56637C', 1);
    line(p, 16, 11, 16 + spread - 4, 5, '#56637C', 1);
    fill(p, 2, 4, 5, 2, '#8A94A8');
    fill(p, 17, 4, 5, 2, '#8A94A8');
    fill(p, 12, 6, 1, 4, '#56637C');
    fill(p, 10, 9, 2, 1, '#56606F');
    spark(p, 12, 2, f === 1 ? '#FFE066' : '#8FF3FF', 2);
  },
  gold_bag(p, f) {
    orb(p, 12, 13, 9, 9, GOLD, { dither: false });
    ellipse(p, 12, 13, 6, 6, '#FFE08A');
    fill(p, 9, 9, 7, 2, '#B07E1F');
    fill(p, 9, 13, 7, 2, '#B07E1F');
    fill(p, 11, 8, 2, 10, '#B07E1F');
    fill(p, 8, 8, 2, 1, '#FFF3C4');
    spark(p, 18, 7, f === 1 ? '#FFFFFF' : '#FFF3C4', 2);
  },
  gem_cluster(p, f) {
    fill(p, 3, 11, 6, 9, '#8F5BE8');
    fill(p, 4, 12, 2, 6, '#C9A6FF');
    fill(p, 15, 10, 6, 10, '#B07CFF');
    fill(p, 17, 11, 2, 6, '#DDB6FF');
    fill(p, 8, 6, 8, 14, '#C9A6FF');
    fill(p, 10, 7, 2, 8, '#F4ECFF');
    fill(p, 8, 19, 8, 1, '#7A4BC9');
    spark(p, 12, 3, f === 1 ? '#FFFFFF' : '#FFC94D', 3);
  },
  tome(p, f) {
    bevel(p, 2, 6, 9, 13, WHITE);
    bevel(p, 13, 6, 9, 13, ramp('#E9E2F5'));
    fill(p, 4, 8, 5, 1, '#B9A7D9');
    fill(p, 4, 11, 5, 1, '#B9A7D9');
    fill(p, 15, 8, 5, 1, '#B9A7D9');
    fill(p, 15, 11, 5, 1, '#B9A7D9');
    fill(p, 11, 6, 2, 13, '#8F5BE8');
    fill(p, 15, 3, 3, 4, '#FFC94D');
    fill(p, 16, 3, 1, 3, '#B07E1F');
    spark(p, 6, 3, f === 1 ? '#FFE08A' : '#DDB6FF', 2);
  },
  wild(p, f) {
    bevel(p, 5, 4, 14, 17, PURPLE);
    bevel(p, 7, 6, 10, 13, ramp('#F4ECFF'));
    spark(p, 12, 12, '#FFC94D', f === 1 ? 3 : 2);
    fill(p, 10, 9, 4, 1, '#FFC94D');
    fill(p, 10, 15, 4, 1, '#FFC94D');
    spark(p, 3, 3, '#FF8AD8', 2);
    spark(p, 21, 20, f === 1 ? '#8FF3FF' : '#B07CFF', 2);
  },


  docker(p, f) {
    bevel(p, 3, 8, 18, 12, ramp('#1D4ED8'));
    fill(p, 5, 10, 14, 1, '#60A5FA');
    for (let i = 0; i < 4; i++) fill(p, 5 + i * 4, 12, 3, 3, i % 2 ? '#93C5FD' : '#E0F2FE');
    fill(p, 15, 16, 3, 2, '#3B82F6');
    fill(p, 3, 5, 5, 3, '#93C5FD');
    fill(p, 1, 6, 3, 2, '#60A5FA');
    spark(p, 20, 5, f === 1 ? '#BFF3FF' : '#FFFFFF', 2);
  },
  git(p, f) {
    line(p, 7, 4, 7, 20, '#F59E0B', 2);
    line(p, 17, 7, 17, 20, '#7ED957', 2);
    line(p, 7, 11, 17, 7, '#E2E8F0', 1);
    ellipse(p, 7, 4, 3, 3, '#FDE68A');
    ellipse(p, 17, 7, 3, 3, '#BBF7D0');
    ellipse(p, 7, 20, 3, 3, '#FDE68A');
    ellipse(p, 17, 20, 3, 3, '#BBF7D0');
    px(p, 7, 4, '#14121D'); px(p, 17, 7, '#14121D'); px(p, 7, 20, '#14121D'); px(p, 17, 20, '#14121D');
    spark(p, 12, 3, f === 1 ? '#8FF3FF' : '#FFC94D', 2);
  },
  sandbox(p, f) {
    fill(p, 9, 3, 6, 3, '#94A3B8');
    line(p, 10, 6, 6, 17, '#CBD5E1', 2);
    line(p, 14, 6, 18, 17, '#CBD5E1', 2);
    fill(p, 5, 15, 14, 5, '#D9F99D');
    fill(p, 5, 18, 14, 3, '#65A30D');
    fill(p, 7, 13, 10, 3, '#A3E635');
    px(p, 9, 9, '#ECFCCB'); px(p, 13, 11, '#ECFCCB');
    if (f === 1) px(p, 15, 8, '#BEF264');
    spark(p, 19, 5, '#A3E635', 2);
  },
  balancer(p, f) {
    line(p, 12, 3, 12, 18, '#38BDF8', 2);
    fill(p, 5, 5, 14, 2, '#E0F2FE');
    line(p, 6, 7, 4, 12, '#94A3B8', 1);
    line(p, 18, 7, 20, 12, '#94A3B8', 1);
    fill(p, 2, 12, 5, 2, '#7DD3FC');
    fill(p, 17, 12, 5, 2, '#FDE68A');
    fill(p, 8, 18, 8, 3, '#0EA5E9');
    fill(p, 10, 20, 4, 1, '#0369A1');
    spark(p, 12, 1, f === 1 ? '#FFFFFF' : '#8FF3FF', 2);
  },
  cuda(p, f) {
    bevel(p, 5, 6, 14, 12, ramp('#15803D'));
    fill(p, 7, 8, 10, 8, '#12261C');
    fill(p, 9, 10, 6, 4, '#4ADE80');
    fill(p, 10, 11, 4, 1, '#DCFCE7');
    for (let i = 0; i < 4; i++) { px(p, 6 + i * 3, 4, '#A7F3D0'); px(p, 6 + i * 3, 19, '#A7F3D0'); }
    spark(p, 20, 4, f === 1 ? '#BBF7D0' : '#FDE68A', 2);
  },
  zeroday(p, f) {
    orb(p, 12, 12, 9, 9, ramp('#9F1239'), { dither: false });
    orb(p, 12, 12, 6, 6, ramp('#1C212B'), { dither: false });
    fill(p, 12, 4, 1, 5, '#FFE4E6');
    fill(p, 12, 15, 1, 5, '#FFE4E6');
    fill(p, 4, 12, 5, 1, '#FFE4E6');
    fill(p, 15, 12, 5, 1, '#FFE4E6');
    fill(p, 11, 11, 3, 3, '#FF5C7A');
    px(p, 12, 12, '#FFFFFF');
    spark(p, 19, 5, f === 1 ? '#FF8A8A' : '#FDE68A', 2);
  },
  pnp(p, f) {
    fill(p, 8, 3, 8, 2, '#67E8F9');
    fill(p, 5, 5, 14, 2, '#2563EB');
    fill(p, 4, 7, 16, 10, '#9333EA');
    fill(p, 6, 17, 12, 3, '#C026D3');
    fill(p, 9, 9, 6, 6, '#F5D0FE');
    fill(p, 11, 9, 2, 6, '#FFFFFF');
    fill(p, 9, 11, 6, 2, '#FFFFFF');
    spark(p, 20, 5, '#F0ABFC', 2); spark(p, 3, 15, '#67E8F9', 2);
    if (f === 1) spark(p, 18, 19, '#FDE68A', 2);
  },
  rsi(p, f) {
    const r = f === 1 ? 9 : 8;
    orb(p, 12, 12, r, r, ramp('#0891B2'), { dither: false });
    orb(p, 12, 12, 5, 5, ramp('#F0FDFA'), { dither: false });
    fill(p, 11, 11, 3, 3, '#22D3EE');
    for (let i = 0; i < 4; i++) {
      const a = i * 1.6 + (f === 1 ? 0.4 : 0);
      px(p, 12 + Math.round(Math.cos(a) * 10), 12 + Math.round(Math.sin(a) * 10), '#67E8F9');
    }
    spark(p, 12, 1, '#FFFFFF', 3);
  },
  turing(p, f) {
    bevel(p, 5, 5, 14, 14, ramp('#6D28D9'));
    fill(p, 7, 7, 10, 10, '#1E1B4B');
    fill(p, 9, 9, 2, 2, '#67E8F9');
    fill(p, 14, 9, 2, 2, '#67E8F9');
    fill(p, 9, 14, 7, 1, '#A78BFA');
    for (let i = 0; i < 3; i++) fill(p, 6 + i * 5, 3, 2, 2, '#C4B5FD');
    fill(p, 10, 2, 4, 2, '#FDE68A');
    spark(p, 20, 6, f === 1 ? '#FFFFFF' : '#C4B5FD', 2);
  },
};

// ════════════════════════════════════════════════════════════
// 12 种异常工单 —— 32×32 原生像素网格 · 2 帧 · 四阶明暗
// ════════════════════════════════════════════════════════════
export function enemyCanvasSize(id: MobId): number {
  return id === 'legacy' || id === 'howler' || id === 'oom' || id === 'cors' ? 48 : 44;
}

export function bossCanvasSize(id: BossId): number {
  return id === 'legacywall' || id === 'dualpms' || id === 'threeam' || id === 'droptable' || id === 'paperclip'
    ? 80
    : 72;
}

function mobEye(p: Pix, x: number, y: number, color = '#14121D', open = true): void {
  if (!open) {
    fill(p, x - 1, y + 1, 4, 1, color);
    return;
  }
  fill(p, x, y, 2, 3, color);
  px(p, x, y, '#FFFFFF');
}

function hazardStrip(p: Pix, x: number, y: number, w: number, h: number): void {
  for (let i = 0; i < w; i += 6) {
    fill(p, x + i, y, 3, h, '#F2C94C');
    fill(p, x + i + 3, y, 3, h, '#1B1F2A');
  }
}

function poly(p: Pix, pts: [number, number][], color: string): void {
  p.ctx.save();
  p.ctx.fillStyle = color;
  p.ctx.beginPath();
  p.ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) p.ctx.lineTo(pts[i][0], pts[i][1]);
  p.ctx.closePath();
  p.ctx.fill();
  p.ctx.restore();
}

function bolt(p: Pix, x0: number, y0: number, x1: number, y1: number, color: string, frame = 0): void {
  const seg = 4;
  const n = seg * 2;
  let px0 = x0;
  let py0 = y0;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const nx = Math.round(x0 + (x1 - x0) * t + (i % 2 === 0 ? -2 : 2) * (i < n ? 1 : 0) + frame);
    const ny = Math.round(y0 + (y1 - y0) * t);
    line(p, px0, py0, nx, ny, color, 1);
    px0 = nx;
    py0 = ny;
  }
}

function flameTuft(p: Pix, x: number, y: number, h: number, frame: number, hot = '#FFE9A8'): void {
  const sway = frame === 1 ? 1 : 0;
  fill(p, x, y - h, 3, h, '#FF6B57');
  fill(p, x + 1, y - h + 1, 2, h - 2, '#FFC94D');
  px(p, x + 1 + sway, y - h - 1, hot);
  px(p, x + 2, y - h + 2, hot);
}

// ════════════════════════════════════════════════════════════
// 十六种异常工单 —— 44×44 / 48×48 原生像素网格 · 2 帧
// ════════════════════════════════════════════════════════════
export const MOB_DRAW: Record<MobId, ArtFn> = {
  voice(p, f) {
    const bob = f === 1 ? 1 : 0;
    // 双短腿
    fill(p, 13, 38, 5, 3, '#1B7A4B');
    fill(p, 26, 38, 5, 3, '#1B7A4B');
    fill(p, 11, 40, 8, 2, '#0F3D27');
    fill(p, 25, 40, 8, 2, '#0F3D27');
    // 亮绿长条语音气泡
    bevel(p, 5, 8 + bob, 32, 27, ramp('#2FD37E', 0.35, -0.28, -0.5));
    fill(p, 7, 10 + bob, 27, 3, '#8FF3C4');
    fill(p, 7, 15 + bob, 3, 15, '#4AE39B');
    fill(p, 7, 32 + bob, 27, 2, '#1F9E5E');
    // 尾巴
    fill(p, 6, 34 + bob, 6, 3, '#27B56B');
    fill(p, 4, 36 + bob, 4, 2, '#1F9E5E');
    // 波形音柱
    const bars = [5, 10, 7, 13, 4];
    for (let i = 0; i < bars.length; i++) {
      const hh = bars[i] + (f === 1 ? (i % 2) : 0);
      fill(p, 10 + i * 4, 22 + bob - Math.floor(hh / 2), 2, hh, '#C7FFDF');
    }
    // 眼睛与笑口
    mobEye(p, 15, 15 + bob);
    mobEye(p, 22, 15 + bob);
    fill(p, 16, 19 + bob, 8, 2, '#0F3D27');
    px(p, 18, 19 + bob, '#FFFFFF');
    // 前端锯齿声波大口（朝右）
    fill(p, 35, 12 + bob, 4, 18, '#1B7A4B');
    for (let i = 0; i < 6; i++) {
      fill(p, 36, 12 + bob + i * 3, 4, 2, i % 2 === 0 ? '#C7FFDF' : '#1B7A4B');
    }
    // 未读红球
    orb(p, 33, 7 + bob, 4.4, 4.4, RED, { dither: false });
    fill(p, 31, 4 + bob, 3, 2, '#FFD3D8');
    px(p, 33, 5 + bob, '#FFFFFF');
  },
  pie(p, f) {
    const wob = f === 1 ? 1 : 0;
    // 底层酥皮
    ellipse(p, 22, 38, 18, 4, '#B06B1F');
    ellipse(p, 22, 34, 17, 5, '#E8A93A');
    // 上层鼓胀饼身
    ellipse(p, 22, 26 + wob, 16, 8, '#FFC94D');
    ellipse(p, 22, 20 + wob, 13, 7, '#FFDB7A');
    fill(p, 7, 27 + wob, 30, 1, '#C9761F');
    fill(p, 9, 20 + wob, 26, 1, '#E8A93A');
    // 芝麻粒
    const seeds: [number, number][] = [
      [14, 18], [20, 16], [27, 19], [31, 24], [17, 23], [25, 25], [12, 27], [33, 21],
    ];
    for (const [sx, sy] of seeds) px(p, sx, sy + wob, '#FFF3C4');
    // 贯穿焦裂谷
    const crack = [23, 8, 21, 12, 24, 16, 22, 20, 25, 24, 23, 28, 26, 32];
    for (let i = 0; i < crack.length; i += 2) {
      fill(p, crack[i] + wob, crack[i + 1], 2, 4, '#5E3A16');
      px(p, crack[i] + 1, crack[i + 1] + 1, '#8A4A16');
    }
    // 眉眼
    mobEye(p, 15, 22 + wob);
    mobEye(p, 27, 21 + wob);
    fill(p, 14, 20 + wob, 5, 1, '#8A4A16');
    fill(p, 25, 19 + wob, 5, 1, '#8A4A16');
    fill(p, 18, 28 + wob, 8, 1, '#8A4A16');
    // 面团短手
    fill(p, 3, 28 + wob, 5, 7, '#FFDB7A');
    fill(p, 36, 25 + wob, 5, 7, '#FFDB7A');
    px(p, 4, 28 + wob, '#B06B1F');
    px(p, 39, 25 + wob, '#B06B1F');
    // 掉渣
    fill(p, 8, 41, 2, 2, '#FFDB7A');
    fill(p, 34, 41, 2, 2, '#E8A93A');
  },
  null(p, f) {
    const bob = f === 1 ? 1 : 0;
    // 破斗篷
    fill(p, 10, 8 + bob, 24, 28, '#1E1B2E');
    fill(p, 7, 18 + bob, 30, 14, '#312E4A');
    fill(p, 12, 30 + bob, 20, 8, '#1E1B2E');
    for (let i = 0; i < 4; i++) {
      fill(p, 10 + i * 6, 36 + bob, 4, 3, i % 2 ? '#312E4A' : '#1E1B2E');
      px(p, 11 + i * 6, 39 + bob, '#8B5CF6');
    }
    fill(p, 13, 10 + bob, 18, 2, '#4C3A7A');
    // 苍白骷髅脸
    ellipse(p, 22, 16 + bob, 10, 8, '#D9D6E6');
    fill(p, 14, 14 + bob, 16, 4, '#EFEAF7');
    fill(p, 16, 15 + bob, 4, 4, '#0B0A14');
    fill(p, 24, 15 + bob, 4, 4, '#0B0A14');
    px(p, 17, 16 + bob, '#F87171');
    px(p, 25, 16 + bob, '#F87171');
    fill(p, 19, 21 + bob, 7, 2, '#7C3AED');
    for (let i = 0; i < 4; i++) px(p, 19 + i * 2, 23 + bob, '#D9D6E6');
    // 胸口黑洞引力核
    orb(p, 22, 30 + bob, 7, 7, ramp('#05040A', 0.1, -0.02, -0.05), { dither: false });
    ellipse(p, 22, 30 + bob, 8.5, 8.5, 'rgba(139,92,246,0.0)');
    for (let i = 0; i < 8; i++) {
      const an = i * 0.8 + f * 0.4;
      px(p, 22 + Math.round(Math.cos(an) * 8), 30 + bob + Math.round(Math.sin(an) * 8), i % 2 ? '#8B5CF6' : '#C4B5FD');
    }
    // 投掷黑洞法球
    orb(p, 37, 26 + bob, 4, 4, ramp('#0B0A14', 0.05, 0, 0), { dither: false });
    for (let i = 0; i < 6; i++) {
      const an = i * 1.05 + f * 0.5;
      px(p, 37 + Math.round(Math.cos(an) * 5), 26 + bob + Math.round(Math.sin(an) * 5), '#C4B5FD');
    }
    fill(p, 32, 28 + bob, 5, 3, '#312E4A');
  },
  rainbow(p, f) {
    const float = f === 1 ? 2 : 0;
    const colors = ['#FF5C7A', '#FFC94D', '#7ED957', '#38D6C4', '#5B8CFF', '#B07CFF'];
    // 反重力底座
    ellipse(p, 22, 41, 11, 2, 'rgba(176,124,255,0.3)');
    // 曜石三棱镜（自下而上收窄）
    fill(p, 8, 32 + float, 28, 5, '#1B1524');
    fill(p, 11, 28 + float, 22, 5, '#241C2E');
    fill(p, 14, 23 + float, 16, 6, '#2A2233');
    fill(p, 17, 18 + float, 10, 6, '#332A40');
    fill(p, 19, 14 + float, 6, 5, '#2A2233');
    // 霓虹裂纹与色差
    const cracks: [number, number, number][] = [
      [12, 30, 0], [18, 26, 1], [26, 29, 2], [22, 21, 3], [30, 33, 4], [16, 34, 5],
    ];
    for (const [cx, cy, ci] of cracks) {
      fill(p, cx, cy + float, 3, 1, colors[(ci + f) % 6]);
      px(p, cx + 1, cy + 1 + float, colors[(ci + f + 2) % 6]);
    }
    fill(p, 9, 35 + float, 26, 1, '#0F0A16');
    // 机械独眼
    orb(p, 22, 25 + float, 5.5, 4.5, ramp('#3A2F45'), { dither: false });
    fill(p, 20, 23 + float, 5, 3, '#0F0A16');
    px(p, 23, 24 + float, '#F0ABFC');
    px(p, 21, 24 + float, '#67E8F9');
    // 前端色差光弹
    orb(p, 38, 27 + float, 3.6, 3.6, ramp('#38D6C4'), { dither: false });
    px(p, 37, 25 + float, colors[f % 6]);
    px(p, 40, 28 + float, colors[(f + 3) % 6]);
    spark(p, 6, 20 + float, colors[(f + 4) % 6], 2);
  },
  revision(p, f) {
    const bob = f === 1 ? 1 : 0;
    // 双腿
    fill(p, 12, 37, 6, 5, '#5E1620');
    fill(p, 10, 40, 9, 2, '#2A0A10');
    fill(p, 23, 37, 6, 5, '#5E1620');
    fill(p, 21, 40, 9, 2, '#2A0A10');
    // 肌肉虬结躯干
    bevel(p, 9, 18 + bob, 22, 19, ramp('#B33644', 0.3, -0.3, -0.5));
    fill(p, 11, 20 + bob, 18, 3, '#FF8A8A');
    fill(p, 11, 32 + bob, 18, 2, '#7A1620');
    fill(p, 18, 23 + bob, 4, 9, '#5E1620');
    // 黄色安全帽 + 恶鬼脸
    ellipse(p, 19, 13 + bob, 9, 7, '#E8B33A');
    fill(p, 10, 8 + bob, 19, 4, '#F2C94C');
    fill(p, 12, 7 + bob, 15, 1, '#FFE9A8');
    fill(p, 9, 11 + bob, 21, 2, '#C28A1A');
    fill(p, 13, 14 + bob, 4, 3, '#FFE9A8');
    fill(p, 22, 14 + bob, 4, 3, '#FFE9A8');
    px(p, 14, 14 + bob, '#2A0A10');
    px(p, 23, 14 + bob, '#2A0A10');
    fill(p, 14, 19 + bob, 10, 2, '#7A1620');
    for (let i = 0; i < 4; i++) px(p, 15 + i * 3, 19 + bob, '#FFFFFF');
    // 双臂高举
    fill(p, 6, 16 + bob, 4, 10, '#B33644');
    fill(p, 30, 16 + bob, 4, 10, '#B33644');
    // 巨型钢印锤
    const hx = 24;
    const hy = 2 + bob;
    line(p, 12, 30 + bob, 31, 13 + bob, '#5E3A2A', 3);
    bevel(p, hx, hy, 17, 13, ramp('#7C8798', 0.35, -0.3, -0.55));
    fill(p, hx + 2, hy + 2, 13, 3, '#B9C4CE');
    fill(p, hx + 2, hy + 8, 13, 1, '#3B465C');
    fill(p, hx + 2, hy + 3, 13, 4, '#B33644');
    pixText(p, 'V1', hx + 5, hy + 4, '#FFF3C4', 1);
    for (let i = 0; i < 3; i++) px(p, hx + 4 + i * 5, hy + 11, '#1B1F2A');
    // 火花
    spark(p, 42, 4 + bob, f === 1 ? '#FF8A4D' : '#FFE9A8', 2);
    px(p, 40, 8 + bob, '#FFC94D');
  },
  howler(p, f) {
    const bob = f === 1 ? 1 : 0;
    // 液压双足（48 画布）
    fill(p, 12, 38, 7, 7, '#3A2A36');
    fill(p, 9, 43, 12, 3, '#241C2E');
    fill(p, 28, 38, 7, 7, '#3A2A36');
    fill(p, 26, 43, 12, 3, '#241C2E');
    fill(p, 13, 40, 2, 5, '#8A94A8');
    fill(p, 29, 40, 2, 5, '#8A94A8');
    // 红黄机身
    bevel(p, 8, 18 + bob, 18, 20, ramp('#E04832', 0.3, -0.3, -0.5));
    fill(p, 10, 20 + bob, 14, 4, '#FFB6A4');
    fill(p, 10, 33 + bob, 14, 2, '#9E2518');
    fill(p, 13, 24 + bob, 8, 7, '#7A1A10');
    // 喇叭口（朝右）
    fill(p, 25, 13 + bob, 6, 30, '#FFC94D');
    fill(p, 31, 9 + bob, 10, 38, '#FFDB7A');
    fill(p, 41, 12 + bob, 3, 32, '#C88A1F');
    fill(p, 32, 13 + bob, 8, 4, '#FFF3C4');
    fill(p, 32, 37 + bob, 8, 2, '#C88A1F');
    // 黑喉 + 声带
    fill(p, 31, 23 + bob, 7, 9, '#2A1E28');
    fill(p, 33, 25 + bob, 4, 2, '#FF6B57');
    fill(p, 33, 29 + bob, 4, 1, '#FF6B57');
    // 眼与怒口
    mobEye(p, 13, 24 + bob, '#FFF3C4', f === 0);
    mobEye(p, 19, 24 + bob, '#FFF3C4', f === 0);
    fill(p, 12, 29 + bob, 9, 2, '#5E1A20');
    fill(p, 13, 29 + bob, 7, 1, '#FFB6A4');
    // 三圈金橙声波
    p.ctx.save();
    for (let i = 0; i < 3; i++) {
      p.ctx.globalAlpha = 0.55 - i * 0.13;
      p.ctx.strokeStyle = '#FFDB7A';
      p.ctx.lineWidth = 1.6;
      p.ctx.beginPath();
      p.ctx.arc(40, 24 + bob, 8 + i * 5 + (f === 1 ? 1 : 0), -0.6, 0.6);
      p.ctx.stroke();
      p.ctx.beginPath();
      p.ctx.arc(40, 24 + bob, 8 + i * 5 + (f === 1 ? 1 : 0), Math.PI - 0.6, Math.PI + 0.6);
      p.ctx.stroke();
    }
    p.ctx.restore();
  },
  promiser(p, f) {
    const bob = f === 1 ? 1 : 0;
    // 输液架 + 营养液罐
    fill(p, 36, 10 + bob, 2, 28, '#B9C4CE');
    fill(p, 33, 8 + bob, 8, 3, '#8A94A8');
    fill(p, 34, 12 + bob, 5, 8, '#7EF0B0');
    fill(p, 35, 13 + bob, 3, 5, '#149660');
    line(p, 34, 19 + bob, 30, 24 + bob, '#149660', 1);
    // 圆润躯体
    bevel(p, 9, 20 + bob, 23, 17, ramp('#E9F2FA', 0.3, -0.25, -0.45));
    fill(p, 11, 22 + bob, 19, 4, '#FFFFFF');
    fill(p, 12, 28 + bob, 17, 6, '#B9C4CE');
    fill(p, 19, 27 + bob, 3, 8, '#149660');
    fill(p, 16, 29 + bob, 9, 3, '#149660');
    // 机械臂 + 针管
    fill(p, 6, 22 + bob, 4, 8, '#B9C4CE');
    fill(p, 5, 29 + bob, 5, 3, '#8A94A8');
    line(p, 34, 28 + bob, 41, 24 + bob, '#E2E8F0', 2);
    fill(p, 39, 22 + bob, 4, 4, '#7EF0B0');
    px(p, 42, 23 + bob, '#FFFFFF');
    // 双腿
    fill(p, 12, 37 + bob, 5, 4, '#8A94A8');
    fill(p, 25, 37 + bob, 5, 4, '#8A94A8');
    fill(p, 10, 40 + bob, 8, 2, '#3B465C');
    fill(p, 24, 40 + bob, 8, 2, '#3B465C');
    // 头部灯箱 + 旋转十字警灯
    bevel(p, 12, 10 + bob, 16, 10, ramp('#2C3340'));
    fill(p, 13, 11 + bob, 14, 7, '#F4F6FA');
    fill(p, 19, 11 + bob, 3, 7, '#149660');
    fill(p, 16, 13 + bob, 9, 3, '#149660');
    px(p, 20, 12 + bob, '#7EF0B0');
    fill(p, 17, 6 + bob, 7, 3, '#149660');
    for (let i = 0; i < 4; i++) {
      const an = i * 1.57 + f * 0.8;
      px(p, 20 + Math.round(Math.cos(an) * 6), 7 + bob + Math.round(Math.sin(an) * 3), '#7EF0B0');
    }
    // 治疗火花
    spark(p, 6, 14 + bob, '#7EF0B0', 2);
    spark(p, 40, 34 + bob, f === 1 ? '#FFE9A8' : '#7EF0B0', 1);
  },
  legacy(p, f) {
    const bob = f === 1 ? 1 : 0;
    // 背后裸露排线（左侧，火花）
    bolt(p, 10, 24 + bob, 2, 34 + bob, '#7EF0B0', f);
    bolt(p, 10, 28 + bob, 3, 40 + bob, '#FFC94D', f);
    bolt(p, 10, 32 + bob, 5, 43 + bob, '#E04832', f);
    px(p, 3, 36 + bob, '#8FD9F5');
    // 生锈机柜
    bevel(p, 8, 10 + bob, 24, 32, ramp('#7C8798', 0.3, -0.3, -0.5));
    fill(p, 10, 12 + bob, 20, 3, '#A9A396');
    fill(p, 10, 16 + bob, 20, 19, '#3B465C');
    for (let r = 0; r < 3; r++) {
      fill(p, 12, 18 + bob + r * 5, 16, 3, '#1B1926');
      px(p, 13, 19 + bob + r * 5, (r + f) % 2 === 0 ? '#7EF0B0' : '#FFC94D');
      px(p, 25, 19 + bob + r * 5, (r + f) % 2 === 0 ? '#FFC94D' : '#7EF0B0');
    }
    // 锈斑
    px(p, 11, 15 + bob, '#B45309');
    px(p, 27, 30 + bob, '#B45309');
    px(p, 14, 34 + bob, '#8A5307');
    // 顶部散热风扇
    fill(p, 14, 6 + bob, 12, 4, '#56606F');
    fill(p, 17, 7 + bob, 6, 2, f === 1 ? '#FF5C7A' : '#7EF0B0');
    // 正前方铆钉防爆钢盾
    bevel(p, 30, 12 + bob, 16, 29, ramp('#9AA4B4', 0.3, -0.3, -0.5));
    fill(p, 32, 15 + bob, 12, 22, '#6B7789');
    fill(p, 33, 16 + bob, 10, 20, '#B9C4CE');
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 2; c++) px(p, 34 + c * 6, 18 + bob + r * 7, '#56606F');
    }
    hazardStrip(p, 32, 35 + bob, 12, 3);
    for (const [rx, ry] of [
      [32, 14],
      [43, 14],
      [32, 38],
      [43, 38],
    ] as const) {
      px(p, rx, ry + bob, '#E2E8F0');
    }
    spark(p, 44, 8 + bob, '#8FD9F5', 2);
    // 足
    fill(p, 10, 42 + bob, 8, 2, '#1B1926');
    fill(p, 30, 42 + bob, 8, 2, '#1B1926');
  },
  popup(p, f) {
    const wing = f === 1 ? 3 : 0;
    // 紫色恶魔锯齿蝠翼
    fill(p, 2, 10 - wing, 13, 5, '#8F5BE8');
    fill(p, 1, 15 - wing, 9, 6, '#7A4BC9');
    fill(p, 4, 21 - wing, 5, 4, '#5E38A0');
    px(p, 4, 10 - wing, '#C9A6FF');
    fill(p, 30, 10 - wing, 13, 5, '#8F5BE8');
    fill(p, 34, 15 - wing, 9, 6, '#7A4BC9');
    fill(p, 36, 21 - wing, 5, 4, '#5E38A0');
    px(p, 41, 10 - wing, '#C9A6FF');
    // 悬浮广告弹窗
    bevel(p, 10, 7, 25, 25, ramp('#F2F7FF', 0.3, -0.2, -0.4));
    fill(p, 12, 9, 21, 5, '#FF5C7A');
    fill(p, 13, 10, 3, 1, '#FFFFFF');
    // 假关闭 X
    line(p, 30, 10, 33, 13, '#FFFFFF', 1);
    line(p, 33, 10, 30, 13, '#FFFFFF', 1);
    // 坏笑獠牙脸
    fill(p, 15, 17, 5, 4, '#0F172A');
    fill(p, 26, 17, 5, 4, '#0F172A');
    px(p, 17, 17, '#F0ABFC');
    px(p, 28, 17, '#F0ABFC');
    fill(p, 16, 23, 14, 3, '#7A1A3A');
    for (let i = 0; i < 4; i++) {
      fill(p, 17 + i * 3, 23, 2, 2, '#FFFFFF');
      fill(p, 18 + i * 3, 25, 1, 1, '#FFFFFF');
    }
    fill(p, 12, 29, 21, 2, '#B9C4CE');
    px(p, 15, 30, '#FF5C7A');
    // 底部喷气
    if (f === 1) {
      px(p, 17, 34, '#C9A6FF');
      px(p, 27, 34, '#C9A6FF');
    }
    spark(p, 38, 18, '#FF8AD8', 2);
  },
  loop(p, f) {
    const spin = f === 1 ? 1 : 0;
    // 大齿圈（下左）
    for (let i = 0; i < 10; i++) {
      const an = (i / 10) * Math.PI * 2 + spin * 0.2;
      const gx = 17 + Math.round(Math.cos(an) * 13);
      const gy = 29 + Math.round(Math.sin(an) * 13);
      fill(p, gx - 2, gy - 2, 4, 4, '#8A1F2B');
      fill(p, gx - 2, gy - 2, 4, 1, '#FF6B57');
    }
    orb(p, 17, 29, 13, 13, ramp('#C2362A', 0.3, -0.3, -0.5), { dither: false });
    orb(p, 17, 29, 8, 8, ramp('#7A1620'), { dither: false });
    // 小齿圈（上右）
    for (let i = 0; i < 8; i++) {
      const an = (i / 8) * Math.PI * 2 - spin * 0.3;
      const gx = 32 + Math.round(Math.cos(an) * 9);
      const gy = 16 + Math.round(Math.sin(an) * 9);
      fill(p, gx - 2, gy - 2, 4, 4, '#8A1F2B');
      fill(p, gx - 2, gy - 2, 4, 1, '#FF6B57');
    }
    orb(p, 32, 16, 9, 9, ramp('#A82A22', 0.3, -0.3, -0.5), { dither: false });
    orb(p, 32, 16, 5, 5, ramp('#7A1620'), { dither: false });
    // 紫色 ∞ 死循环核
    orb(p, 23, 23, 7, 7, ramp('#4C1D95', 0.2, -0.2, -0.4), { dither: false });
    p.ctx.save();
    p.ctx.globalAlpha = 0.55;
    fill(p, 16, 22, 14, 2, '#C084FC');
    p.ctx.restore();
    fill(p, 18, 21, 3, 1, '#F5D0FE');
    fill(p, 19, 20, 1, 2, '#F5D0FE');
    fill(p, 19, 23, 1, 2, '#F5D0FE');
    fill(p, 20, 24, 3, 1, '#F5D0FE');
    fill(p, 24, 21, 3, 1, '#F5D0FE');
    fill(p, 26, 20, 1, 2, '#F5D0FE');
    fill(p, 26, 23, 1, 2, '#F5D0FE');
    fill(p, 24, 24, 3, 1, '#F5D0FE');
    // 抽能锁链
    for (let i = 0; i < 4; i++) {
      fill(p, 38 + (i % 2), 26 + i * 3, i % 2 ? 3 : 2, 3, i % 2 ? '#B9C4CE' : '#8A94A8');
    }
    spark(p, 37, 8, f === 1 ? '#FFD166' : '#FF6B57', 2);
  },
  notfound(p, f) {
    const flick = f === 1 ? 1 : 0;
    // 像素消散下半身
    fill(p, 10, 20, 24, 12, '#D5ECFA');
    fill(p, 9, 23, 26, 6, '#EAF6FF');
    dither(p, 10, 32, 24, 4, '#EAF6FF', '#BFE2F5');
    for (let i = 0; i < 7; i++) {
      px(p, 9 + i * 4, 38 + (i % 2) + flick, '#8FD9F5');
      if (i % 2 === 0) px(p, 11 + i * 3, 41, '#BFE2F5');
    }
    // 破碎浏览器窗口面具
    fill(p, 5, 5, 34, 15, '#8FD9F5');
    fill(p, 7, 7, 30, 11, '#3A6E8C');
    fill(p, 7, 7, 30, 3, '#62B7DC');
    for (let i = 0; i < 4; i++) px(p, 9 + i * 5, 8, '#EAF6FF');
    fill(p, 31, 8, 3, 2, '#EAF6FF');
    // 破碎缺口
    fill(p, 20, 10, 3, 3, '#05070C');
    fill(p, 28, 14, 4, 2, '#05070C');
    fill(p, 33, 6, 3, 3, '#05070C');
    // 空洞眼 + 幽蓝点
    fill(p, 12, 15, 5, 5, '#0B2436');
    fill(p, 25, 15, 5, 5, '#0B2436');
    px(p, 14, 16, '#8FD9F5');
    px(p, 27, 16, '#8FD9F5');
    fill(p, 19, 22, 4, 2, '#0B2436');
    // 断裂锁链匕首
    line(p, 34, 26, 41, 21, '#B9C4CE', 2);
    fill(p, 38, 24, 4, 2, '#8A94A8');
    line(p, 34, 28, 37, 32, '#6B7789', 1);
    px(p, 33, 29, '#8FD9F5');
    px(p, 37, 33, '#8FD9F5');
    spark(p, 38, 12, flick ? '#FFFFFF' : '#8FD9F5', 2);
  },
  oom(p, f) {
    const puff = f === 1 ? 1 : 0;
    // 高压膨胀肉球（48 画布）
    orb(p, 24, 27, 17 + puff, 16 + puff, ramp('#F26430', 0.3, -0.28, -0.5), { dither: true });
    ellipse(p, 21, 22, 8, 6, '#FF9B6A');
    // 黑铁拘束带
    fill(p, 7, 22, 34, 4, '#2A2233');
    fill(p, 7, 33, 34, 4, '#2A2233');
    fill(p, 23, 12, 4, 32, '#3A2F45');
    for (let i = 0; i < 4; i++) px(p, 9 + i * 8, 23, '#6B6275');
    for (let i = 0; i < 4; i++) px(p, 9 + i * 8, 34, '#6B6275');
    // 压力表盘
    orb(p, 31, 28, 7, 7, ramp('#D9DEE8', 0.3, -0.2, -0.4), { dither: false });
    for (let i = 0; i <= 6; i++) {
      const an = Math.PI * 0.75 + (i / 6) * Math.PI * 1.5;
      px(p, 31 + Math.round(Math.cos(an) * 5), 28 + Math.round(Math.sin(an) * 5), i >= 5 ? '#E04832' : '#3B465C');
    }
    line(p, 31, 28, 33, 25, '#E04832', 1);
    px(p, 31, 28, '#1B1F2A');
    fill(p, 36, 18, 2, 2, Math.floor(f) % 2 === 0 ? '#FF5C6A' : '#7A1620');
    // 头顶过载内存条
    bevel(p, 15, 4, 18, 7, ramp('#2E7D4F', 0.3, -0.3, -0.5));
    for (let i = 0; i < 5; i++) fill(p, 16 + i * 3, 5, 2, 2, '#FFE08A');
    for (let i = 0; i < 4; i++) fill(p, 16 + i * 4, 11, 2, 2, '#FFC94D');
    spark(p, 34, 4, f === 1 ? '#FFE9A8' : '#FF8A4D', 2);
    bolt(p, 33, 6, 38, 1, '#8FD9F5', f);
    // 小短腿
    fill(p, 15, 43, 6, 2, '#2A2233');
    fill(p, 28, 43, 6, 2, '#2A2233');
    // 眼睛
    mobEye(p, 16, 17, '#1B1F2A');
    mobEye(p, 27, 17, '#1B1F2A');
  },
  cors(p, f) {
    const bob = f === 1 ? 1 : 0;
    // 双足重装路障机兵
    fill(p, 12, 36, 7, 8, '#3A424F');
    fill(p, 9, 43, 12, 3, '#1B1F2A');
    fill(p, 29, 36, 7, 8, '#3A424F');
    fill(p, 27, 43, 12, 3, '#1B1F2A');
    bevel(p, 10, 22 + bob, 26, 16, ramp('#4A5364', 0.3, -0.3, -0.5));
    fill(p, 12, 24 + bob, 22, 3, '#8A94A8');
    fill(p, 15, 28 + bob, 16, 7, '#2A2F38');
    fill(p, 20, 30 + bob, 6, 3, '#E04832');
    // 机械臂推护栏
    fill(p, 34, 24 + bob, 8, 4, '#8A94A8');
    fill(p, 39, 20 + bob, 4, 12, '#B9C4CE');
    // 红白斜纹防撞护栏（大）
    const bx = 28;
    const by = 8 + bob;
    bevel(p, bx, by, 17, 32, ramp('#E8E2D6', 0.3, -0.2, -0.4));
    for (let i = 0; i < 6; i++) {
      fill(p, bx + 1, by + 2 + i * 5, 15, 3, i % 2 === 0 ? '#E04832' : '#F4EEE2');
    }
    // 巨型鲜红 ✕ 浮雕
    line(p, bx + 4, by + 10, bx + 13, by + 22, '#B91C1C', 3);
    line(p, bx + 13, by + 10, bx + 4, by + 22, '#B91C1C', 3);
    line(p, bx + 4, by + 9, bx + 13, by + 21, '#FF6B57', 1);
    line(p, bx + 13, by + 9, bx + 4, by + 21, '#FF6B57', 1);
    // 头盔与目镜
    bevel(p, 13, 12 + bob, 16, 12, ramp('#3A424F'));
    fill(p, 15, 15 + bob, 12, 4, '#67E8F9');
    px(p, 17, 15 + bob, '#FFFFFF');
    fill(p, 13, 10 + bob, 16, 2, '#8A94A8');
    px(p, 20, 9 + bob, '#E04832');
    // 警示灯
    px(p, 30, 6 + bob, f === 1 ? '#FF5C6A' : '#7A1620');
    spark(p, 8, 14 + bob, f === 1 ? '#FFE9A8' : '#E04832', 1);
  },
  mergeconflict(p, f) {
    const bob = f === 1 ? 1 : 0;
    // 麻花状双螺旋躯干
    for (let i = 0; i < 4; i++) {
      ellipse(p, 22 - i, 34 - i * 4 + bob, 12 - i, 5, i % 2 ? '#10B981' : '#F59E0B');
      px(p, 14 + i * 2, 35 - i * 4 + bob, '#0B3D2C');
      px(p, 29 - i * 2, 35 - i * 4 + bob, '#5A3704');
    }
    // 分节机械颈
    const neck = (pts: [number, number][], color: string) => {
      for (const [nx, ny] of pts) {
        fill(p, nx - 3, ny - 2 + bob, 7, 5, color);
        fill(p, nx - 3, ny - 2 + bob, 7, 1, '#E2E8F0');
        px(p, nx, ny + bob, '#1B1F2A');
      }
    };
    neck([[14, 22], [12, 18], [11, 14], [10, 10]], '#0E9F6E');
    neck([[30, 22], [32, 18], [33, 14], [34, 10]], '#D97706');
    // 青蛇头（左）吐青电
    fill(p, 5, 5 + bob, 12, 8, '#34D399');
    fill(p, 7, 3 + bob, 8, 4, '#6EE7B7');
    fill(p, 9, 6 + bob, 3, 3, '#052E16');
    px(p, 9, 6 + bob, '#A7F3D0');
    fill(p, 6, 10 + bob, 10, 2, '#0B3D2C');
    bolt(p, 2, 8 + bob, 0, 2 + bob, '#67E8F9', f);
    // 橙蛇头（右）喷橙火
    fill(p, 28, 5 + bob, 12, 8, '#FBBF24');
    fill(p, 30, 3 + bob, 8, 4, '#FDE68A');
    fill(p, 34, 6 + bob, 3, 3, '#451A03');
    px(p, 34, 6 + bob, '#FFE9A8');
    fill(p, 29, 10 + bob, 10, 2, '#7A3D04');
    flameTuft(p, 40, 9 + bob, 6, f, '#FFF3C4');
    // 颈部红色冲突闪电
    bolt(p, 19, 20 + bob, 26, 12 + bob, '#F87171', f);
    px(p, 22, 16 + bob, '#FFFFFF');
    // 眼镜蛇颈伞
    fill(p, 8, 8 + bob, 2, 8, '#10B981');
    fill(p, 34, 8 + bob, 2, 8, '#F59E0B');
    spark(p, 20, 3 + bob, '#F87171', 2);
  },
  fakebie(p, f) {
    const bob = f === 1 ? 2 : 0;
    // 热气球式波点水母
    fill(p, 22, 3 + bob, 2, 5, '#9D174D');
    ellipse(p, 22, 18 + bob, 15, 12, '#F472B6');
    ellipse(p, 22, 16 + bob, 12, 9, '#FBCFE8');
    fill(p, 10, 14 + bob, 10, 4, '#F9A8D4');
    // 波点
    for (const [dx, dy] of [
      [12, 12], [20, 9], [28, 13], [15, 20], [24, 19], [30, 21], [9, 19],
    ] as const) {
      px(p, dx, dy + bob, '#BE185D');
    }
    // 催眠螺旋眼
    for (const ex of [16, 27] as const) {
      fill(p, ex - 2, 14 + bob, 5, 5, '#831843');
      px(p, ex - 1, 15 + bob, '#F0ABFC');
      px(p, ex + 1, 16 + bob, '#FBCFE8');
      px(p, ex, 17 + bob, '#F0ABFC');
    }
    fill(p, 19, 22 + bob, 7, 1, '#831843');
    fill(p, 21, 23 + bob, 3, 1, '#F9A8D4');
    // 天线触须
    for (const [tx, dir] of [
      [14, -1], [22, 1], [30, -1],
    ] as const) {
      line(p, tx, 29 + bob, tx + dir * 3, 38 + bob, '#9D174D', 1);
      px(p, tx + dir * 3, 39 + bob, f === 1 ? '#F0ABFC' : '#FBCFE8');
    }
    // 致幻电波
    if (f === 1) {
      px(p, 6, 22, '#F0ABFC');
      px(p, 4, 26, '#F0ABFC');
      px(p, 39, 20, '#F0ABFC');
      px(p, 42, 24, '#F0ABFC');
    }
    spark(p, 36, 8 + bob, '#FBCFE8', 2);
  },
  tokenleech(p, f) {
    const flap = f === 1 ? 2 : 0;
    // 高频双翅
    p.ctx.save();
    p.ctx.globalAlpha = 0.7;
    fill(p, 8, 10 - flap, 12, 7, '#E2E8F0');
    fill(p, 9, 11 - flap, 9, 4, '#94A3B8');
    fill(p, 25, 10 - flap, 12, 7, '#E2E8F0');
    fill(p, 26, 11 - flap, 9, 4, '#94A3B8');
    p.ctx.restore();
    // 暗金机械头胸
    bevel(p, 16, 16, 14, 12, ramp('#B45309', 0.3, -0.3, -0.5));
    fill(p, 18, 18, 10, 4, '#F59E0B');
    fill(p, 20, 15, 6, 3, '#FBBF24');
    px(p, 21, 15, '#FFE9A8');
    // 复眼与长吸管刺针
    fill(p, 26, 18, 4, 4, '#7C2D12');
    px(p, 27, 18, '#FFE08A');
    px(p, 29, 19, '#FFE08A');
    fill(p, 30, 24, 8, 2, '#8A94A8');
    fill(p, 37, 23, 5, 1, '#E2E8F0');
    px(p, 42, 23, '#FFE08A');
    // 透明鼓腹装满金币
    p.ctx.save();
    p.ctx.globalAlpha = 0.85;
    orb(p, 18, 33, 10, 8, ramp('#FDE68A', 0.2, -0.1, -0.2), { dither: false });
    p.ctx.restore();
    for (let i = 0; i < 5; i++) {
      const cx = 12 + (i % 3) * 5;
      const cy = 30 + Math.floor(i / 3) * 4;
      px(p, cx, cy, '#B45309');
      fill(p, cx, cy + 1, 3, 2, '#FBBF24');
      px(p, cx + 1, cy + 1, '#FFE9A8');
    }
    fill(p, 10, 38, 6, 2, '#8A94A8');
    fill(p, 21, 39, 5, 2, '#8A94A8');
    // 细腿
    line(p, 14, 38, 11, 42, '#3B2A16', 1);
    line(p, 22, 39, 25, 42, '#3B2A16', 1);
    spark(p, 36, 10, f === 1 ? '#FFE9A8' : '#FBBF24', 1);
  },
};

// ════════════════════════════════════════════════════════════
// 十大死线 Boss —— 72×72 / 80×80 原生像素网格 · 2 帧威压
// ════════════════════════════════════════════════════════════
export const BOSS_DRAW: Record<BossId, ArtFn> = {
  call(p, f) {
    const jig = f === 1 ? 2 : 0;
    // 双层青绿音波圈
    p.ctx.save();
    for (let i = 0; i < 3; i++) {
      p.ctx.globalAlpha = 0.5 - i * 0.13;
      p.ctx.strokeStyle = i % 2 === 0 ? '#7EF0B0' : '#38D6C4';
      p.ctx.lineWidth = 3;
      p.ctx.beginPath();
      p.ctx.arc(36, 38, 26 + i * 7 + (f === 1 ? 2 : 0), 0, Math.PI * 2);
      p.ctx.stroke();
    }
    p.ctx.restore();
    // 倾斜狂震的砖头大哥大
    bevel(p, 16, 10 + jig, 42, 54, ramp('#2A3A44', 0.3, -0.3, -0.5));
    fill(p, 20, 12 + jig, 34, 3, '#465C68');
    fill(p, 20, 56 + jig, 34, 4, '#1C2A32');
    // 绿色荧光屏 + 暴怒鬼脸
    bevel(p, 20, 18 + jig, 34, 22, ramp('#174A36'));
    fill(p, 22, 20 + jig, 30, 18, '#7EF0B0');
    fill(p, 24, 22 + jig, 26, 2, '#B6FFD9');
    fill(p, 26, 27 + jig, 6, 1, '#0B3D2C');
    fill(p, 36, 27 + jig, 6, 1, '#0B3D2C');
    fill(p, 24, 29 + jig, 3, 4, '#0B3D2C');
    fill(p, 43, 29 + jig, 3, 4, '#0B3D2C');
    fill(p, 28, 33 + jig, 4, 2, '#0B3D2C');
    fill(p, 36, 33 + jig, 4, 2, '#0B3D2C');
    fill(p, 31, 36 + jig, 8, 3, '#0B3D2C');
    for (let i = 0; i < 5; i++) px(p, 27 + i * 4, 36 + jig, '#7EF0B0');
    // 数字键盘
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 5; c++) {
        fill(p, 22 + c * 6, 44 + jig + r * 6, 4, 4, r === 0 && c === 2 ? '#FFC94D' : '#8A94A8');
      }
    }
    // 天线 + 红电
    line(p, 52, 12 + jig, 58, 2 + jig, '#B9C4CE', 3);
    orb(p, 58, 3 + jig, 4, 4, ramp('#FF5C6A'), { dither: false });
    bolt(p, 60, 4, 66, 12, '#FF8A8A', f);
    // 两侧抓地机械巨爪
    fill(p, 8, 30 + jig, 7, 4, '#8A94A8');
    fill(p, 6, 34 + jig, 9, 3, '#B9C4CE');
    fill(p, 4, 38 + jig, 10, 2, '#8A94A8');
    fill(p, 8, 26 + jig, 4, 10, '#56606F');
    fill(p, 59, 30 + jig, 7, 4, '#8A94A8');
    fill(p, 59, 34 + jig, 9, 3, '#B9C4CE');
    fill(p, 60, 38 + jig, 10, 2, '#8A94A8');
    fill(p, 62, 26 + jig, 4, 10, '#56606F');
    spark(p, 8, 20, f === 1 ? '#B6FFD9' : '#7EF0B0', 2);
    spark(p, 65, 22, '#7EF0B0', 2);
  },
  pieking(p, f) {
    const wob = f === 1 ? 2 : 0;
    // 三层黄金饼身
    orb(p, 36, 62, 32, 8, ramp('#C9761F'));
    orb(p, 36, 55 + wob, 30, 8, ramp('#E8A93A'));
    orb(p, 36, 45 + wob, 27, 9, ramp('#F5B53F'));
    orb(p, 36, 36 + wob, 23, 8, ramp('#FFC94D'));
    orb(p, 36, 29 + wob, 18, 7, ramp('#FFDB7A'));
    fill(p, 5, 58, 62, 2, '#B06B1F');
    fill(p, 10, 49 + wob, 52, 2, '#C9761F');
    fill(p, 15, 40 + wob, 42, 2, '#E8A93A');
    // 焦糖熔岩滴落
    fill(p, 14, 33 + wob, 44, 3, '#8A4A16');
    for (let i = 0; i < 5; i++) {
      fill(p, 18 + i * 9, 36 + wob, 3, 6 + (i % 3) * 3, '#C9761F');
      px(p, 19 + i * 9, 42 + wob + (i % 3) * 3, '#FFDB7A');
    }
    // 眉眼与嘴
    mobEye(p, 26, 32 + wob);
    mobEye(p, 40, 31 + wob);
    fill(p, 24, 30 + wob, 6, 2, '#8A4A16');
    fill(p, 38, 29 + wob, 6, 2, '#8A4A16');
    fill(p, 31, 38 + wob, 9, 2, '#8A4A16');
    // 镶红宝石纯金皇冠
    bevel(p, 20, 15 + wob, 32, 9, ramp('#F2B53A', 0.35, -0.3, -0.5));
    for (let i = -2; i <= 2; i++) {
      const hh = i === 0 ? 9 : Math.abs(i) === 1 ? 6 : 4;
      fill(p, 36 + i * 6 - 2, 15 + wob - hh, 4, hh, '#FFC94D');
      px(p, 36 + i * 6 - 1, 15 + wob - hh, '#FFF3C4');
    }
    fill(p, 33, 17 + wob, 6, 4, '#FF5C7A');
    px(p, 35, 17 + wob, '#FFFFFF');
    fill(p, 25, 18 + wob, 2, 2, '#67E8F9');
    fill(p, 45, 18 + wob, 2, 2, '#67E8F9');
    // 黄金面团巨拳
    const punch = f === 1 ? 3 : 0;
    orb(p, 8 - punch, 52 + wob, 8, 7, ramp('#F5B53F'), { dither: false });
    orb(p, 64 + punch, 52 + wob, 8, 7, ramp('#F5B53F'), { dither: false });
    fill(p, 3 - punch, 55 + wob, 4, 3, '#C9761F');
    fill(p, 65 + punch, 55 + wob, 4, 3, '#C9761F');
    // 碎饼卫星
    for (let i = 0; i < 4; i++) {
      const an = i * 1.57 + f * 0.3;
      fill(p, 36 + Math.round(Math.cos(an) * 30), 34 + Math.round(Math.sin(an) * 22), 5, 4, i % 2 ? '#FFDB7A' : '#E8A93A');
    }
    spark(p, 60, 12, '#FFE9A8', 3);
  },
  nodemodules(p, f) {
    // 深紫暗青螺旋坍缩涡流
    for (let i = 14; i >= 0; i--) {
      const col = i % 3 === 0 ? '#6C3BC0' : i % 3 === 1 ? '#B07CFF' : '#2E6B66';
      const off = (i + f) % 5;
      fill(p, 6 + off * 2, 36 - i * 2, 60 - off * 4, 2, col);
      fill(p, 6 + off * 2, 36 + i * 2, 60 - off * 4, 2, i % 2 === 0 ? '#231436' : '#3A2E66');
    }
    // 深渊巨眼
    orb(p, 36, 36, 20, 17, ramp('#1B1230', 0.2, -0.2, -0.4), { dither: false });
    ellipse(p, 36, 36, 16, 12, '#D9CFF2');
    fill(p, 22, 34, 28, 4, '#F4ECFF');
    // 血丝
    for (let i = 0; i < 6; i++) {
      px(p, 24 + i * 4, 32 + (i % 2), '#B4548A');
      px(p, 27 + i * 4, 41 - (i % 2), '#B4548A');
    }
    orb(p, 36, 36, 8, 8, ramp('#67E8F9', 0.3, -0.3, -0.5), { dither: false });
    fill(p, 33, 33, 6, 6, '#1B1230');
    fill(p, 35, 34, 2, 4, '#F0ABFC');
    px(p, 34, 34, '#FFFFFF');
    // 引力环裹挟破碎立方包裹与枯骨
    for (const [cx, cy, s, col] of [
      [12, 14, 7, '#B07CFF'], [58, 12, 6, '#8F5BE8'], [62, 52, 7, '#C9A6FF'],
      [10, 54, 6, '#7A4BC9'], [24, 8, 5, '#67E8F9'], [52, 60, 5, '#B07CFF'],
    ] as const) {
      bevel(p, cx, cy + (f === 1 ? 2 : 0), s, s, ramp(col));
      fill(p, cx + 2, cy + 2 + (f === 1 ? 2 : 0), 2, 2, '#1B1230');
    }
    // 枯骨残骸
    fill(p, 6, 32, 3, 2, '#E8E2D6');
    fill(p, 9, 33, 2, 1, '#E8E2D6');
    fill(p, 62, 30, 3, 2, '#E8E2D6');
    fill(p, 59, 31, 2, 1, '#E8E2D6');
    spark(p, 46, 12, f === 1 ? '#DDB6FF' : '#8FF3FF', 3);
    spark(p, 14, 46, '#8FF3FF', 2);
  },
  bsod(p, f) {
    const bob = f === 1 ? 1 : 0;
    // 破碎暗黑斗篷剪影
    poly(p, [[12, 16], [60, 16], [69, 62], [3, 62]], '#0B1220');
    poly(p, [[16, 20], [56, 20], [62, 58], [10, 58]], '#141C2E');
    // 左右雷电骨爪
    const claw = (x: number, dir: number) => {
      line(p, x, 20, x + dir * 5, 32, '#E8E2D6', 3);
      line(p, x + dir * 5, 32, x + dir * 9, 40, '#D9D6E6', 2);
      for (let i = 0; i < 3; i++) {
        line(p, x + dir * 5, 32, x + dir * (8 + i * 2), 26 + i * 5, '#E8E2D6', 2);
        px(p, x + dir * (8 + i * 2), 26 + i * 5, '#FFFFFF');
      }
      bolt(p, x + dir * 2, 24, x + dir * 8, 14, '#BFDBFE', f);
      bolt(p, x + dir * 4, 30, x + dir * 11, 36, '#93C5FD', f);
    };
    claw(9, 1);
    claw(63, -1);
    // 3/4 立体蓝屏死机魔方
    const fx = 18;
    const fy = 24 + bob;
    poly(p, [[fx, fy], [fx + 12, fy - 12], [fx + 48, fy - 12], [fx + 36, fy]], '#3B82F6');
    poly(p, [[fx, fy], [fx + 12, fy - 12], [fx + 30, fy - 12], [fx + 18, fy]], '#93C5FD');
    poly(p, [[fx + 36, fy], [fx + 48, fy - 12], [fx + 48, fy + 30], [fx + 36, fy + 42]], '#0B3E7A');
    for (let i = 0; i < 5; i++) fill(p, fx + 37, fy - 4 + i * 8, 9, 2, '#1E40AF');
    // 正面深蓝屏幕
    fill(p, fx, fy, 36, 42, '#06152B');
    fill(p, fx + 2, fy + 2, 32, 38, '#005AA8');
    fill(p, fx + 2, fy + 2, 32, 3, '#3B82F6');
    // 裂纹闪电
    bolt(p, fx + 8, fy + 4, fx + 22, fy + 18, '#E0F2FE', f);
    bolt(p, fx + 22, fy + 18, fx + 14, fy + 34, '#BFDBFE', f);
    bolt(p, fx + 28, fy + 6, fx + 24, fy + 20, '#E0F2FE', f);
    // 巨大像素哭脸 :( 与乱码条
    fill(p, fx + 10, fy + 11, 4, 9, '#E0F2FE');
    fill(p, fx + 11, fy + 20, 2, 2, '#E0F2FE');
    fill(p, fx + 24, fy + 11, 4, 9, '#E0F2FE');
    fill(p, fx + 25, fy + 20, 2, 2, '#E0F2FE');
    fill(p, fx + 15, fy + 27, 8, 2, '#E0F2FE');
    fill(p, fx + 13, fy + 29, 3, 2, '#E0F2FE');
    fill(p, fx + 22, fy + 29, 3, 2, '#E0F2FE');
    for (let i = 0; i < 5; i++) fill(p, fx + 3 + i * 6, fy + 35, 5, 2, i % 2 ? '#93C5FD' : '#60A5FA');
    // 缠绕锁链
    for (let i = 0; i < 8; i++) {
      fill(p, fx + 1 + i * 4, fy + 36 - Math.round(i * 2.6), 4, 3, i % 2 ? '#8A94A8' : '#3B465C');
      px(p, fx + 2 + i * 4, fy + 36 - Math.round(i * 2.6), '#B9C4CE');
    }
    fill(p, fx - 3, fy + 20, 3, 24, '#8A94A8');
    fill(p, fx + 36, fy + 20, 3, 24, '#56606F');
    spark(p, 66, 8, '#67E8F9', 2);
    if (f === 1) spark(p, 6, 50, '#FF6B57', 2);
  },
  regexhydra(p, f) {
    const bob = f === 1 ? 1 : 0;
    // 暗绿电路底座
    bevel(p, 8, 54, 56, 14, ramp('#064E3B', 0.25, -0.3, -0.5));
    for (let i = 0; i < 7; i++) {
      line(p, 12 + i * 7, 56, 12 + i * 7, 66, '#10B981', 1);
      px(p, 12 + i * 7, 58 + (i % 3), '#A7F3D0');
    }
    fill(p, 10, 66, 52, 2, '#022C22');
    // 三条分节装甲蛇颈（中央金首）
    const neck = (x0: number, x1: number, y1: number, color: string, hi: string) => {
      const steps = 6;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const nx = Math.round(x0 + (x1 - x0) * t);
        const ny = Math.round(54 + (y1 - 54) * t);
        fill(p, nx - 4, ny - 3, 9, 6, color);
        fill(p, nx - 4, ny - 3, 9, 1, hi);
        px(p, nx, ny + 1, '#022C22');
        if (i % 2 === 0) px(p, nx + 3, ny - 2, '#FDE68A');
      }
      // 蛇首
      fill(p, x1 - 6, y1 - 10, 15, 11, color);
      fill(p, x1 - 6, y1 - 10, 15, 2, hi);
      fill(p, x1 - 8, y1 - 7, 4, 6, color);
      fill(p, x1 + 1, y1 - 7, 5, 3, '#022C22');
      px(p, x1 + 2, y1 - 7, '#F87171');
      fill(p, x1 - 4, y1 - 2, 12, 2, '#022C22');
      for (let i = 0; i < 4; i++) px(p, x1 - 3 + i * 3, y1 - 2, '#FFFFFF');
      // 背脊散热棘刺
      for (let i = 0; i < 3; i++) px(p, x1 - 2 + i * 4, y1 - 12, '#FDE68A');
    };
    neck(20, 10, 22, '#10B981', '#6EE7B7');
    neck(36, 36, 12, '#F59E0B', '#FDE68A');
    neck(50, 62, 22, '#34D399', '#A7F3D0');
    // 绿色正则激光电弧
    bolt(p, 8, 20, 0, 8, '#A7F3D0', f);
    bolt(p, 64, 20, 71, 10, '#6EE7B7', f);
    bolt(p, 36, 10, 44, 2, '#FDE68A', f);
    spark(p, 36, 6 + bob, f === 1 ? '#FDE68A' : '#A7F3D0', 3);
  },
  legacywall(p, f) {
    const shake = f === 1 ? 1 : 0;
    // 顶天立地远古机柜石魔
    fill(p, 14, 6 + shake, 52, 68, '#7C8798');
    fill(p, 16, 8 + shake, 48, 4, '#A9A396');
    fill(p, 62, 12 + shake, 5, 58, '#56606F');
    // 锈蚀面板与机柜阵列
    bevel(p, 20, 16 + shake, 40, 44, ramp('#2B3444', 0.25, -0.3, -0.5));
    for (let r = 0; r < 4; r++) {
      fill(p, 23, 19 + r * 11 + shake, 34, 8, '#1B1926');
      fill(p, 24, 21 + r * 11 + shake, 3, 4, (r + f) % 2 ? '#7EF0B0' : '#FFC94D');
      fill(p, 55, 21 + r * 11 + shake, 2, 4, (r + f) % 2 ? '#FFC94D' : '#7EF0B0');
      for (let c = 0; c < 3; c++) fill(p, 30 + c * 8, 22 + r * 11 + shake, 5, 2, '#33415C');
    }
    // 锈斑
    for (const [rx, ry] of [[18, 30], [58, 44], [24, 58], [52, 20], [16, 62]] as const) {
      px(p, rx, ry + shake, '#B45309');
      px(p, rx + 1, ry + 1 + shake, '#8A5307');
    }
    // 胸口黄黑封条与警示锁链
    hazardStrip(p, 18, 34 + shake, 44, 4);
    for (let i = 0; i < 7; i++) {
      fill(p, 16 + i * 7, 40 + shake, 5, 4, i % 2 ? '#8A94A8' : '#56606F');
      fill(p, 17 + i * 7, 41 + shake, 3, 2, '#B9C4CE');
    }
    // 红眼
    fill(p, 26, 25 + shake, 6, 4, '#FF5C6A');
    fill(p, 52, 25 + shake, 6, 4, '#FF5C6A');
    px(p, 27, 25 + shake, '#FFFFFF');
    px(p, 53, 25 + shake, '#FFFFFF');
    // 双肩冒烟散热烟囱
    fill(p, 18, 2 + shake, 8, 12, '#56606F');
    fill(p, 18, 2 + shake, 8, 2, '#8A94A8');
    fill(p, 54, 2 + shake, 8, 12, '#56606F');
    fill(p, 54, 2 + shake, 8, 2, '#8A94A8');
    p.ctx.save();
    p.ctx.globalAlpha = 0.4;
    fill(p, 20, -2 + shake, 5, 4, '#9AA4B4');
    fill(p, 57, -4 + shake, 5, 5, '#9AA4B4');
    p.ctx.restore();
    // 左臂重型城门巨盾
    bevel(p, 0, 26 + shake, 16, 38, ramp('#8A94A8', 0.3, -0.3, -0.5));
    fill(p, 2, 28 + shake, 12, 34, '#6B7789');
    for (let r = 0; r < 3; r++) fill(p, 3, 32 + r * 10 + shake, 10, 2, '#3B465C');
    for (const [rx, ry] of [[3, 30], [12, 30], [3, 58], [12, 58]] as const) px(p, rx, ry + shake, '#E2E8F0');
    // 右臂服务器攻城重锤
    line(p, 64, 30 + shake, 74, 14 + shake, '#8A94A8', 4);
    bevel(p, 64, 6 + shake, 15, 12, ramp('#3B465C', 0.3, -0.3, -0.5));
    fill(p, 66, 8 + shake, 11, 2, '#7EF0B0');
    fill(p, 66, 11 + shake, 11, 2, '#FFC94D');
    fill(p, 66, 14 + shake, 11, 2, '#FF5C6A');
    // 铁链
    for (let i = 0; i < 4; i++) {
      px(p, 70, 20 + i * 4 + shake, '#B9C4CE');
      px(p, 71, 22 + i * 4 + shake, '#8A94A8');
    }
    spark(p, 76, 4, '#FFC94D', 2);
  },
  dualpms(p, f) {
    const flash = f === 1 ? 2 : 0;
    // 地面基座
    fill(p, 8, 72, 64, 6, '#3B465C');
    fill(p, 14, 76, 52, 2, '#232A3A');
    // 左：极简纯白天使西装 PM
    fill(p, 12, 26, 24, 44, '#F4F7FC');
    fill(p, 16, 28, 4, 40, '#C9D6E8');
    fill(p, 12, 26, 24, 2, '#FFFFFF');
    fill(p, 20, 30, 9, 3, '#E0E8F4');
    fill(p, 23, 36, 2, 24, '#8FD9F5');
    orb(p, 24, 20, 9, 9, ramp('#F6D9C2'), { dither: false });
    fill(p, 15, 12, 18, 6, '#F4F7FC');
    fill(p, 15, 12, 18, 1, '#FFFFFF');
    mobEye(p, 20, 19);
    mobEye(p, 28, 19);
    fill(p, 22, 25, 5, 1, '#8A5C48');
    // 极简几何光环
    p.ctx.save();
    p.ctx.strokeStyle = '#8FD9F5';
    p.ctx.lineWidth = 2;
    p.ctx.beginPath();
    p.ctx.ellipse(23, 8 + flash, 12, 4, 0, 0, Math.PI * 2);
    p.ctx.stroke();
    p.ctx.restore();
    px(p, 23, 3 + flash, '#FFFFFF');
    // 右：炫彩暗黑霓虹恶魔 PM
    fill(p, 44, 26, 24, 44, '#2A2233');
    fill(p, 60, 28, 5, 40, '#4A3A5E');
    fill(p, 48, 30, 9, 3, '#3A2F45');
    fill(p, 49, 36, 2, 24, '#B07CFF');
    orb(p, 56, 20, 9, 9, ramp('#C9A6FF'), { dither: false });
    fill(p, 47, 12, 18, 6, '#3A2F45');
    fill(p, 47, 12, 18, 1, '#5E38A0');
    mobEye(p, 51, 19, '#0F0A16');
    mobEye(p, 59, 19, '#0F0A16');
    px(p, 51, 19, '#FF5C7A');
    px(p, 59, 19, '#FF5C7A');
    // 恶魔角
    fill(p, 46, 6, 4, 8, '#8F5BE8');
    fill(p, 62, 6, 4, 8, '#8F5BE8');
    px(p, 47, 6, '#C9A6FF');
    px(p, 63, 6, '#C9A6FF');
    // 五彩斑斓黑魔焰
    for (let i = 0; i < 5; i++) {
      const cols = ['#FF5C7A', '#FFC94D', '#7ED957', '#38D6C4', '#B07CFF'];
      flameTuft(p, 45 + i * 5, 72, 8 + (i % 2) * 3, f, cols[i]);
    }
    // 金色锯齿闪电劈开又缝合
    bolt(p, 38, 6, 42, 76, '#FFC94D', f);
    fill(p, 38, 38, 4, 3, '#FFF3C4');
    fill(p, 38, 50, 4, 3, '#FFF3C4');
    spark(p, 34, 10, '#8FD9F5', 2);
    spark(p, 46, 14, '#B07CFF', 2);
    spark(p, 40, 66, '#FF6B57', 2);
  },
  threeam(p, f) {
    const flameShift = f === 1 ? 2 : 0;
    // 熔岩恶魔双角
    poly(p, [[14, 30], [10, 10], [20, 22]], '#7A1620');
    poly(p, [[58, 30], [62, 10], [52, 22]], '#7A1620');
    poly(p, [[15, 27], [12, 14], [19, 22]], '#B91C1C');
    poly(p, [[57, 27], [60, 14], [53, 22]], '#B91C1C');
    // 蝠翼（膜 + 骨刺）
    poly(p, [[18, 34], [0, 28], [4, 42], [2, 50], [14, 46]], '#5E1620');
    poly(p, [[18, 36], [4, 32], [8, 42], [14, 44]], '#7A1620');
    poly(p, [[54, 34], [72, 28], [68, 42], [70, 50], [58, 46]], '#5E1620');
    poly(p, [[54, 36], [68, 32], [64, 42], [58, 44]], '#7A1620');
    line(p, 18, 34, 2, 28, '#B91C1C', 1);
    line(p, 18, 35, 4, 44, '#B91C1C', 1);
    line(p, 54, 34, 70, 28, '#B91C1C', 1);
    line(p, 54, 35, 68, 44, '#B91C1C', 1);
    // 三层赤金地狱火冠
    for (let i = 0; i < 5; i++) {
      flameTuft(p, 17 + i * 9, 26 + flameShift, 15 + (i % 2) * 6, f, '#FFF3C4');
    }
    for (let i = 0; i < 4; i++) {
      flameTuft(p, 22 + i * 9, 17 + flameShift, 11, f, '#FFE9A8');
    }
    // 暴走 CRT 魔王机身
    bevel(p, 13, 26, 46, 44, ramp('#3A2A36', 0.3, -0.3, -0.5));
    fill(p, 15, 28, 42, 2, '#6B4A5A');
    bevel(p, 17, 30, 38, 34, ramp('#1B1926', 0.2, -0.2, -0.4));
    // 碎裂玻璃屏幕与滴血红眼
    fill(p, 20, 36, 13, 7, '#FF5C7A');
    fill(p, 43, 36, 13, 7, '#FF5C7A');
    fill(p, 22, 38, 9, 4, '#3A0A10');
    fill(p, 45, 38, 9, 4, '#3A0A10');
    px(p, 24, 39, '#FFFFFF');
    px(p, 47, 39, '#FFFFFF');
    fill(p, 21, 45, 3, 4, '#B91C1C');
    fill(p, 48, 47, 3, 4, '#B91C1C');
    fill(p, 29, 51, 16, 4, '#FF5C7A');
    for (let i = 0; i < 5; i++) px(p, 30 + i * 3, 53, '#3A0A10');
    // 裂纹
    bolt(p, 19, 32, 30, 45, 'rgba(255,255,255,0.6)', f);
    bolt(p, 53, 30, 44, 47, 'rgba(255,255,255,0.45)', f);
    // 底座的散热脚
    fill(p, 20, 70, 32, 5, '#56606F');
    fill(p, 16, 75, 40, 3, '#2A2233');
    // 双手高举死线陨石火球
    const orbY = 12 + flameShift;
    orb(p, 10, orbY, 8, 8, ramp('#F26430', 0.3, -0.3, -0.5), { dither: false });
    fill(p, 7, orbY - 2, 6, 2, '#FFE9A8');
    orb(p, 66, orbY, 8, 8, ramp('#F26430', 0.3, -0.3, -0.5), { dither: false });
    fill(p, 63, orbY - 2, 6, 2, '#FFE9A8');
    line(p, 16, 32, 12, 20, '#7A1620', 4);
    line(p, 60, 32, 64, 20, '#7A1620', 4);
    spark(p, 8, 4, f === 1 ? '#FFC94D' : '#FF6B57', 3);
    spark(p, 64, 2, '#FF6B57', 2);
  },
  droptable(p, f) {
    const bob = f === 1 ? 2 : 0;
    // 履带底盘
    bevel(p, 8, 58 + bob, 64, 16, ramp('#2A2233', 0.25, -0.3, -0.5));
    for (let i = 0; i < 6; i++) {
      fill(p, 12 + i * 9, 61 + bob, 6, 10, '#1B1926');
      fill(p, 13 + i * 9, 62 + bob, 4, 3, (i + f) % 2 ? '#56606F' : '#3B465C');
    }
    fill(p, 10, 68 + bob, 60, 2, '#0F0A16');
    // 重装甲车身
    bevel(p, 16, 42 + bob, 52, 18, ramp('#7C2D12', 0.3, -0.3, -0.5));
    fill(p, 18, 44 + bob, 48, 3, '#B45309');
    fill(p, 18, 56 + bob, 48, 2, '#4C1D0A');
    fill(p, 42, 46 + bob, 20, 10, '#9A3412');
    fill(p, 46, 48 + bob, 12, 3, '#FDBA74');
    for (let i = 0; i < 4; i++) px(p, 20 + i * 12, 52 + bob, '#F59E0B');
    // 前部血红锯齿碎石铲刀
    poly(p, [[2, 34 + bob], [20, 34 + bob], [20, 62 + bob], [2, 62 + bob]], '#334155');
    for (let i = 0; i < 7; i++) {
      const by = 35 + i * 4 + bob;
      poly(p, [[1, by], [7, by + 1], [7, by + 4], [0, by + 3]], '#B91C1C');
      px(p, 2, by + 1, '#F87171');
      fill(p, 7, by + 1, 2, 2, '#7A1620');
    }
    fill(p, 8, 36 + bob, 11, 3, '#E04832');
    fill(p, 8, 40 + bob, 3, 12, '#7A1620');
    // 三座起火黄金数据库罐
    for (let i = 0; i < 3; i++) {
      const cx = 28 + i * 15;
      const cy = 26 + bob;
      ellipse(p, cx, cy, 8, 3, '#FFDB7A');
      fill(p, cx - 8, cy, 16, 12, '#F59E0B');
      ellipse(p, cx, cy + 12, 8, 3, '#B45309');
      fill(p, cx - 7, cy + 4, 14, 1, '#B45309');
      fill(p, cx - 7, cy + 8, 14, 1, '#B45309');
      flameTuft(p, cx - 3, cy - 1, 7, f, '#FFF3C4');
      if (i === 1) flameTuft(p, cx + 2, cy - 2, 9, f, '#FFFFFF');
    }
    // 排气管黑烟
    fill(p, 62, 30 + bob, 6, 14, '#3B465C');
    p.ctx.save();
    p.ctx.globalAlpha = 0.45;
    fill(p, 58, 22 + bob, 9, 7, '#56606F');
    fill(p, 54, 14 + bob, 8, 6, '#6B7789');
    p.ctx.restore();
    spark(p, 60, 40 + bob, '#FF6B57', 2);
    spark(p, 16, 30 + bob, f === 1 ? '#FBBF24' : '#FF6B57', 2);
  },
  paperclip(p, f) {
    const rot = f === 1 ? 2 : 0;
    // 六翼炽天使：厚实银白刀翼（三层 × 双侧）
    for (const side of [-1, 1] as const) {
      for (let w = 0; w < 3; w++) {
        const rootX = 36 + side * (5 + w * 2);
        const rootY = 46 - w * 5 + rot;
        const tipX = 36 + side * (19 + w * 7);
        const tipY = 13 - w * 8 + rot;
        poly(p, [[rootX, rootY], [rootX + side * 5, rootY - 6], [tipX, tipY], [tipX - side * 4, tipY + 8]], '#94A3B8');
        poly(p, [[rootX, rootY - 2], [rootX + side * 4, rootY - 5], [tipX - side * 1, tipY + 2], [tipX - side * 3, tipY + 6]], '#E2E8F0');
        poly(p, [[rootX, rootY - 3], [rootX + side * 2, rootY - 4], [tipX - side * 2, tipY + 3], [tipX - side * 3, tipY + 4]], '#F8FAFC');
        // 翼尖回形针扣环
        fill(p, tipX - 3, tipY - 1, 6, 6, '#CBD5E1');
        fill(p, tipX - 2, tipY, 4, 4, '#5B6472');
        fill(p, tipX - 1, tipY + 1, 2, 2, '#0E1117');
        // 翼根铆钉
        fill(p, rootX - 2, rootY - 5, 4, 4, '#8A94A8');
        px(p, rootX - 1, rootY - 4, '#FFFFFF');
      }
    }
    // 银白曲别针拧结胸甲
    poly(p, [[36, 28], [50, 38], [36, 56], [22, 38]], '#94A3B8');
    poly(p, [[36, 31], [47, 38], [36, 53], [25, 38]], '#CBD5E1');
    for (let i = 0; i < 8; i++) {
      const an = (i / 8) * Math.PI * 2 + rot * 0.1;
      line(p, 36, 41, 36 + Math.round(Math.cos(an) * 13), 41 + Math.round(Math.sin(an) * 11), i % 2 ? '#B9C4CE' : '#F8FAFC', 2);
    }
    // 中央铬合金曲别针圣核
    line(p, 36, 25, 36, 55, '#E2E8F0', 5);
    line(p, 36, 25, 36, 55, '#F8FAFC', 2);
    line(p, 28, 32, 44, 32, '#CBD5E1', 4);
    line(p, 28, 33, 28, 48, '#F8FAFC', 4);
    line(p, 44, 33, 44, 48, '#94A3B8', 4);
    line(p, 28, 48, 36, 48, '#F8FAFC', 4);
    line(p, 44, 48, 36, 48, '#CBD5E1', 4);
    // 猩红独眼
    orb(p, 36, 40, 7, 7, ramp('#B91C1C', 0.35, -0.3, -0.5), { dither: false });
    fill(p, 33, 37, 7, 5, '#F87171');
    px(p, 35, 38, '#FFFFFF');
    px(p, 37, 39, '#FFD3D8');
    fill(p, 32, 43, 9, 1, '#7A1620');
    // 脚下微型自爆回形针虫群
    for (let i = 0; i < 9; i++) {
      const ax = 4 + i * 7;
      const ay = 64 + (i % 3) * 4 + rot;
      line(p, ax, ay, ax + 3, ay - 9, '#B9C4CE', 2);
      line(p, ax + 3, ay - 9, ax + 7, ay - 3, '#E2E8F0', 2);
      line(p, ax + 1, ay - 3, ax + 4, ay - 7, '#94A3B8', 2);
      px(p, ax + 3, ay - 5, '#F87171');
      px(p, ax + 5, ay - 4, '#FFE9A8');
    }
    // 金色圣环
    p.ctx.save();
    p.ctx.strokeStyle = '#FFC94D';
    p.ctx.globalAlpha = 0.8;
    p.ctx.lineWidth = 3;
    p.ctx.beginPath();
    p.ctx.ellipse(36, 11 + rot, 20, 5, 0, 0, Math.PI * 2);
    p.ctx.stroke();
    p.ctx.restore();
    spark(p, 36, 3 + rot, '#F0ABFC', 3);
    spark(p, 6, 18, '#67E8F9', 2);
    spark(p, 66, 14, '#FFE9A8', 2);
  },
};

// ════════════════════════════════════════════════════════════
// 插件图标 —— 24×24 原生像素芯片卡
// ════════════════════════════════════════════════════════════
function chipPlate(p: Pix, accent: string): void {
  const r = ramp(accent, 0.28, -0.3);
  bevel(p, 2, 2, 20, 20, ramp('#232B3B'));
  bevel(p, 4, 4, 16, 16, ramp('#2E3A50'));
  // 芯片引脚
  for (let i = 0; i < 3; i++) {
    fill(p, 0, 6 + i * 4, 2, 2, accent);
    fill(p, 22, 6 + i * 4, 2, 2, accent);
  }
  fill(p, 5, 5, 14, 1, '#465870');
  fill(p, 6, 17, 12, 2, r.lo);
}

function glyphStar(p: Pix, cx: number, cy: number, r: number, color: string): void {
  fill(p, cx, cy - r, 1, 1 + r, color);
  fill(p, cx - r, cy, r * 2 + 1, 1, color);
  fill(p, cx - 1, cy - 1, 3, 3, color);
}

export const ITEM_ICON_DRAW: Record<string, ArtFn> = {
  clover(p) {
    chipPlate(p, '#7ED957');
    const c = ramp('#7ED957');
    orb(p, 12, 13, 6, 6, c);
    fill(p, 11, 7, 2, 12, c.hi);
    fill(p, 6, 12, 12, 2, c.hi);
    fill(p, 17, 14, 2, 2, c.lo);
    fill(p, 14, 17, 2, 2, c.lo);
    spark(p, 19, 5, '#FFFFFF', 2);
  },
  lens(p) {
    chipPlate(p, '#8FD9F5');
    orb(p, 11, 11, 6, 6, ramp('#8FD9F5'), { dither: false });
    orb(p, 11, 11, 3.5, 3.5, ramp('#FFFFFF'), { dither: false });
    line(p, 15, 16, 20, 21, '#B9C4CE', 2);
    spark(p, 7, 7, '#FFFFFF', 2);
  },
  coin(p) {
    chipPlate(p, '#FFC94D');
    orb(p, 12, 12, 7, 7, GOLD, { dither: false });
    fill(p, 9, 9, 6, 2, '#B07E1F');
    fill(p, 9, 13, 6, 2, '#B07E1F');
    fill(p, 11, 8, 2, 9, '#B07E1F');
    spark(p, 18, 6, '#FFF3C4', 2);
  },
  wrench(p) {
    chipPlate(p, '#B9C4CE');
    const r = ramp('#B9C4CE');
    line(p, 7, 19, 16, 8, r.mid, 3);
    orb(p, 17, 7, 4, 4, r, { dither: false });
    fill(p, 16, 4, 2, 6, '#3B465C');
    spark(p, 5, 6, '#FFFFFF', 2);
  },
  book(p) {
    chipPlate(p, '#C9A6FF');
    bevel(p, 5, 6, 14, 12, WHITE);
    fill(p, 5, 6, 3, 12, '#8F5BE8');
    fill(p, 9, 9, 8, 1, '#B9A7D9');
    fill(p, 9, 12, 8, 1, '#B9A7D9');
    fill(p, 9, 15, 5, 1, '#B9A7D9');
    spark(p, 19, 4, '#FFC94D', 2);
  },
  star(p) {
    chipPlate(p, '#FFC94D');
    glyphStar(p, 12, 12, 7, '#FFC94D');
    fill(p, 11, 8, 3, 8, '#FFE9A8');
    spark(p, 18, 5, '#FFFFFF', 2);
  },
  hoof(p) {
    chipPlate(p, '#FFC94D');
    fill(p, 7, 7, 10, 11, '#FFC94D');
    fill(p, 8, 5, 8, 3, '#FFDB7A');
    fill(p, 8, 17, 8, 2, '#B07E1F');
    fill(p, 9, 11, 2, 5, '#4C3A16');
    fill(p, 13, 9, 2, 7, '#4C3A16');
    fill(p, 16, 11, 1, 4, '#4C3A16');
  },
  chip(p) {
    chipPlate(p, '#38D6C4');
    bevel(p, 8, 8, 8, 8, ramp('#38D6C4'));
    fill(p, 11, 10, 2, 2, '#1F4C46');
    fill(p, 11, 10, 1, 1, '#8FF3FF');
    for (let i = 0; i < 2; i++) {
      fill(p, 6, 9 + i * 4, 2, 1, '#8FF3FF');
      fill(p, 16, 9 + i * 4, 2, 1, '#8FF3FF');
    }
    spark(p, 17, 6, '#FFFFFF', 2);
  },
  dice(p) {
    chipPlate(p, '#E9EDF5');
    bevel(p, 7, 7, 10, 10, WHITE);
    for (const [x, y] of [
      [9, 9],
      [13, 9],
      [11, 11],
      [9, 13],
      [13, 13],
    ])
      fill(p, x, y, 2, 2, PIX_INK);
  },
  lamp(p) {
    chipPlate(p, '#FFE08A');
    fill(p, 12, 8, 1, 9, '#B9C4CE');
    fill(p, 8, 4, 8, 4, '#FFE08A');
    fill(p, 7, 7, 10, 2, '#FFC94D');
    fill(p, 10, 12, 5, 2, '#FFE08A');
    fill(p, 9, 18, 7, 2, '#8A94A8');
    spark(p, 19, 6, '#FFFFFF', 2);
  },
  pot(p) {
    chipPlate(p, '#F08A4B');
    bevel(p, 6, 10, 12, 8, ramp('#F08A4B'));
    fill(p, 6, 9, 12, 2, '#FFC08A');
    fill(p, 4, 12, 2, 2, '#F08A4B');
    fill(p, 18, 12, 2, 2, '#F08A4B');
    fill(p, 8, 5, 2, 3, '#FFF3C4');
    fill(p, 14, 4, 2, 3, '#FFF3C4');
  },
  pact(p) {
    chipPlate(p, '#FF9FB8');
    bevel(p, 7, 7, 10, 11, WHITE);
    line(p, 9, 9, 14, 16, '#B33644', 2);
    line(p, 14, 9, 9, 16, '#B33644', 2);
    spark(p, 8, 17, '#FF5C7A', 2);
  },
  belt(p) {
    chipPlate(p, '#B07E1F');
    fill(p, 4, 10, 16, 5, '#B07E1F');
    fill(p, 4, 10, 16, 1, '#FFC94D');
    bevel(p, 9, 8, 6, 9, GOLD);
    fill(p, 11, 11, 2, 3, '#4C3A16');
  },
  skull(p) {
    chipPlate(p, '#E9EDF5');
    fill(p, 7, 6, 10, 8, '#EDF2FA');
    fill(p, 6, 9, 12, 5, '#EDF2FA');
    fill(p, 9, 1, 6, 1, '#D9E2EE');
    fill(p, 9, 14, 6, 4, '#EDF2FA');
    fill(p, 9, 8, 2, 2, PIX_INK);
    fill(p, 13, 8, 2, 2, PIX_INK);
    fill(p, 11, 11, 2, 2, PIX_INK);
    fill(p, 10, 16, 1, 2, PIX_INK);
    fill(p, 13, 16, 1, 2, PIX_INK);
  },
  horn(p) {
    chipPlate(p, '#FFC94D');
    fill(p, 6, 18, 4, 2, '#FFC94D');
    fill(p, 7, 15, 4, 3, '#FFDB7A');
    fill(p, 9, 11, 4, 4, '#FFC94D');
    fill(p, 11, 7, 4, 4, '#FFE08A');
    fill(p, 14, 4, 3, 3, '#FFF3C4');
    fill(p, 8, 16, 2, 1, '#B07E1F');
    fill(p, 12, 10, 1, 2, '#B07E1F');
    spark(p, 18, 6, '#FFFFFF', 2);
  },
  orb(p) {
    chipPlate(p, '#B07CFF');
    orb(p, 12, 12, 7, 7, PURPLE, { dither: false });
    fill(p, 9, 9, 3, 2, '#E0CCFF');
    spark(p, 17, 8, '#FFFFFF', 2);
    spark(p, 8, 16, '#8FF3FF', 2);
  },
  mask(p) {
    chipPlate(p, '#FF9FB8');
    fill(p, 6, 7, 12, 9, '#F4EEE2');
    fill(p, 7, 16, 10, 3, '#F4EEE2');
    eyeDot(p, 9, 10);
    eyeDot(p, 14, 10);
    fill(p, 10, 14, 4, 1, '#B33644');
    fill(p, 12, 7, 1, 4, '#B33644');
  },
  blueprint(p) {
    chipPlate(p, '#58B7FF');
    bevel(p, 5, 7, 14, 10, ramp('#2C5C9E'));
    fill(p, 7, 9, 10, 1, '#8FD9F5');
    fill(p, 7, 12, 10, 1, '#8FD9F5');
    frameRect(p, 8, 10, 5, 4, '#8FD9F5');
    fill(p, 15, 13, 3, 3, '#8FD9F5');
  },
  flag(p) {
    chipPlate(p, '#FF5C7A');
    fill(p, 7, 5, 1, 14, '#B9C4CE');
    fill(p, 8, 6, 9, 2, '#FF5C7A');
    fill(p, 8, 8, 9, 3, '#FF5C7A');
    fill(p, 8, 11, 6, 1, '#FF5C7A');
    spark(p, 14, 8, '#FFE08A', 2);
  },
  battery(p) {
    chipPlate(p, '#7ED957');
    bevel(p, 8, 7, 8, 12, ramp('#7ED957'));
    fill(p, 10, 4, 4, 3, '#B9C4CE');
    fill(p, 11, 10, 2, 4, '#1F4C2C');
    fill(p, 11, 13, 2, 2, '#1F4C2C');
    fill(p, 11, 16, 2, 1, '#1F4C2C');
    fill(p, 9, 8, 1, 10, '#BFF7A8');
  },
  key(p) {
    chipPlate(p, '#FFC94D');
    orb(p, 9, 10, 4, 4, GOLD, { dither: false });
    fill(p, 8, 9, 2, 2, '#4C3A16');
    line(p, 12, 13, 19, 20, '#FFC94D', 2);
    fill(p, 17, 18, 3, 1, '#FFC94D');
    fill(p, 16, 20, 2, 1, '#FFC94D');
    spark(p, 18, 7, '#FFF3C4', 2);
  },
  drum(p) {
    chipPlate(p, '#FF8A8A');
    orb(p, 12, 8, 8, 3, ramp('#FFD3D8'));
    fill(p, 4, 8, 16, 9, '#FF5C6C');
    fill(p, 4, 15, 16, 2, '#B33644');
    fill(p, 5, 9, 2, 6, '#FF8A8A');
    line(p, 6, 10, 10, 14, '#FFE08A', 1);
    line(p, 18, 10, 14, 14, '#FFE08A', 1);
  },
  kit(p) {
    chipPlate(p, '#FF9FB8');
    bevel(p, 5, 6, 14, 12, WHITE);
    fill(p, 8, 8, 2, 8, '#FF5C7A');
    fill(p, 14, 8, 2, 8, '#FF5C7A');
    fill(p, 10, 11, 4, 2, '#FF5C7A');
    fill(p, 5, 17, 14, 2, '#B9C4CE');
  },
  hourglass(p) {
    chipPlate(p, '#FFC94D');
    fill(p, 7, 5, 10, 2, '#B9C4CE');
    fill(p, 7, 17, 10, 2, '#B9C4CE');
    fill(p, 8, 8, 8, 3, '#FFE08A');
    fill(p, 10, 11, 4, 2, '#FFC94D');
    fill(p, 8, 14, 8, 3, '#FFE08A');
    fill(p, 11, 8, 2, 3, '#FFF3C4');
  },
  fang(p) {
    chipPlate(p, '#F4EEE2');
    fill(p, 8, 4, 7, 3, '#F4EEE2');
    fill(p, 9, 7, 5, 6, '#F4EEE2');
    fill(p, 10, 13, 3, 4, '#F4EEE2');
    fill(p, 11, 17, 1, 2, '#D9CFC0');
    fill(p, 13, 8, 1, 4, '#B33644');
    spark(p, 17, 5, '#FF8AD8', 2);
  },
  glove(p) {
    chipPlate(p, '#FF5C7A');
    fill(p, 7, 9, 10, 7, '#FF5C6C');
    fill(p, 8, 5, 2, 5, '#FF5C6C');
    fill(p, 11, 4, 2, 6, '#FF5C6C');
    fill(p, 14, 5, 2, 5, '#FF5C6C');
    fill(p, 6, 7, 2, 4, '#FF5C6C');
    fill(p, 8, 14, 8, 4, '#B33644');
    fill(p, 8, 12, 8, 1, '#FFD3D8');
  },
  rod(p) {
    chipPlate(p, '#B07CFF');
    line(p, 6, 19, 17, 7, '#8B6248', 2);
    glyphStar(p, 18, 5, 4, '#8FF3FF');
    spark(p, 12, 13, '#DDB6FF', 2);
  },
  blade(p) {
    chipPlate(p, '#E9EDF5');
    line(p, 8, 18, 17, 5, '#C9D6E8', 2);
    line(p, 9, 18, 18, 5, '#FFFFFF', 1);
    fill(p, 6, 17, 6, 2, '#FFC94D');
    fill(p, 5, 19, 4, 2, '#8B6248');
    spark(p, 19, 4, '#FFFFFF', 2);
  },
  shield(p) {
    chipPlate(p, '#58B7FF');
    fill(p, 7, 5, 10, 4, '#58B7FF');
    fill(p, 6, 8, 12, 6, '#58B7FF');
    fill(p, 8, 14, 8, 3, '#58B7FF');
    fill(p, 10, 17, 4, 2, '#3B8FD8');
    fill(p, 11, 8, 2, 8, '#FFFFFF');
    fill(p, 8, 11, 8, 2, '#FFFFFF');
    spark(p, 6, 6, '#BFF3FF', 2);
  },
  cup(p) {
    chipPlate(p, '#FFC94D');
    bevel(p, 7, 9, 10, 9, ramp('#FFE08A'));
    fill(p, 7, 9, 10, 2, '#FFF3C4');
    fill(p, 6, 18, 12, 2, '#B9C4CE');
    fill(p, 9, 5, 1, 3, '#FFFFFF');
    fill(p, 13, 4, 1, 4, '#FFFFFF');
  },
  duck(p) {
    chipPlate(p, '#FFE08A');
    orb(p, 11, 10, 5, 5, ramp('#FFE08A'), { dither: false });
    orb(p, 13, 15, 6, 4, ramp('#FFD166'), { dither: false });
    fill(p, 4, 10, 3, 2, '#F08A4B');
    eyeDot(p, 13, 8);
    fill(p, 8, 16, 7, 1, '#E8A93A');
  },
  medal(p) {
    chipPlate(p, '#FFC94D');
    fill(p, 8, 3, 2, 6, '#FF5C7A');
    fill(p, 13, 3, 2, 6, '#FF5C7A');
    orb(p, 12, 14, 6, 6, GOLD, { dither: false });
    glyphStar(p, 12, 14, 4, '#FFF3C4');
  },
  radar(p) {
    chipPlate(p, '#38D6C4');
    orb(p, 12, 12, 7, 7, ramp('#1F4C46'), { dither: false });
    frameRect(p, 6, 6, 13, 13, '#38D6C4');
    fill(p, 12, 12, 5, 1, '#8FF3FF');
    fill(p, 12, 12, 1, 5, '#8FF3FF');
    fill(p, 15, 8, 2, 2, '#8FF3FF');
    fill(p, 12, 12, 1, 1, '#FFFFFF');
  },
  drone(p) {
    chipPlate(p, '#FFC94D');
    bevel(p, 8, 10, 8, 5, GOLD);
    fill(p, 11, 11, 2, 2, '#2B3A68');
    line(p, 8, 10, 4, 5, '#B9C4CE', 1);
    line(p, 16, 10, 20, 5, '#B9C4CE', 1);
    fill(p, 2, 4, 4, 2, '#8A94A8');
    fill(p, 18, 4, 4, 2, '#8A94A8');
    spark(p, 12, 7, '#FFE9A8', 2);
  },
  oracle(p) {
    chipPlate(p, '#67E8F9');
    fill(p, 5, 4, 14, 2, '#312E81');
    fill(p, 7, 6, 10, 6, '#A5F3FC');
    fill(p, 9, 7, 6, 4, '#F5D0FE');
    fill(p, 7, 12, 10, 6, '#67E8F9');
    fill(p, 9, 14, 6, 4, '#FDE68A');
    fill(p, 5, 18, 14, 2, '#312E81');
    line(p, 3, 11, 21, 11, '#F0ABFC', 1);
    spark(p, 12, 21, '#FFFFFF', 2);
  },
  demon(p) {
    chipPlate(p, '#9333EA');
    fill(p, 6, 6, 12, 12, '#C084FC');
    fill(p, 8, 8, 8, 8, '#1E1B4B');
    fill(p, 11, 4, 2, 16, '#67E8F9');
    fill(p, 4, 11, 16, 2, '#67E8F9');
    fill(p, 9, 9, 2, 2, '#F0ABFC');
    fill(p, 13, 13, 2, 2, '#F0ABFC');
    spark(p, 20, 5, '#FFFFFF', 2);
    spark(p, 4, 19, '#FDE68A', 2);
  },
  wedge(p) {
    chipPlate(p, '#C026D3');
    fill(p, 4, 18, 16, 2, '#312E81');
    fill(p, 7, 4, 4, 14, '#9333EA');
    fill(p, 11, 8, 4, 10, '#C084FC');
    fill(p, 15, 12, 3, 6, '#F0ABFC');
    fill(p, 8, 5, 2, 2, '#FFFFFF');
    line(p, 4, 20, 20, 20, '#E04832', 1);
    spark(p, 18, 4, '#67E8F9', 2);
  },
  probe(p) {
    chipPlate(p, '#2563EB');
    orb(p, 12, 11, 5, 5, ramp('#C084FC'), { dither: false });
    fill(p, 10, 9, 4, 2, '#F5F0FF');
    fill(p, 11, 11, 2, 2, '#312E81');
    orb(p, 5, 18, 2.6, 2.6, ramp('#67E8F9'), { dither: false });
    orb(p, 19, 18, 2.6, 2.6, ramp('#67E8F9'), { dither: false });
    fill(p, 2, 15, 6, 1, '#67E8F9');
    fill(p, 16, 15, 6, 1, '#67E8F9');
    line(p, 8, 14, 5, 17, '#A5F3FC', 1);
    line(p, 16, 14, 19, 17, '#A5F3FC', 1);
    spark(p, 21, 5, '#F0ABFC', 2);
  },
};

// ════════════════════════════════════════════════════════════
// UI 图标 —— 24×24
// ════════════════════════════════════════════════════════════
export const UI_ICON_DRAW: Record<string, ArtFn> = {
  scissors(p) {
    line(p, 7, 5, 16, 17, '#C8CFD9', 2);
    line(p, 17, 5, 8, 17, '#E2E8F0', 2);
    orb(p, 6, 19, 3.4, 3.4, ramp('#E04832'), { dither: false });
    orb(p, 18, 19, 3.4, 3.4, ramp('#E04832'), { dither: false });
    fill(p, 9, 19, 2, 2, '#8A94A8');
    fill(p, 14, 19, 2, 2, '#8A94A8');
    px(p, 12, 8, '#FFFFFF');
    spark(p, 19, 3, '#FFFFFF', 2);
  },
  rice(p) {
    // 青花瓷大白碗 + 冒热气米饭
    fill(p, 3, 13, 18, 3, '#2E5EAA');
    fill(p, 4, 16, 16, 3, '#3B82F6');
    fill(p, 6, 19, 12, 2, '#1E3A8A');
    fill(p, 5, 11, 14, 2, '#F4F6FA');
    fill(p, 7, 8, 10, 4, '#FFFBEB');
    px(p, 9, 8, '#FFFFFF');
    px(p, 14, 7, '#FFFFFF');
    for (let i = 0; i < 3; i++) px(p, 8 + i * 4, 4 - (i % 2), '#E0F2FE');
    px(p, 7, 13, '#8FD9F5');
    px(p, 15, 13, '#8FD9F5');
  },
  token(p) {
    ITEM_ICON_DRAW.coin(p, 0);
  },
  gold(p) {
    ITEM_ICON_DRAW.coin(p, 0);
  },
  gem(p) {
    fill(p, 6, 7, 12, 3, '#B07CFF');
    fill(p, 7, 10, 10, 6, '#C9A6FF');
    fill(p, 9, 16, 6, 3, '#8F5BE8');
    fill(p, 8, 7, 3, 2, '#E0CCFF');
    fill(p, 11, 9, 2, 8, '#F4ECFF');
    spark(p, 18, 5, '#FFFFFF', 2);
  },
  heart(p) {
    fill(p, 5, 6, 14, 5, '#FF5C7A');
    fill(p, 4, 9, 16, 5, '#FF5C7A');
    fill(p, 6, 14, 12, 4, '#FF5C7A');
    fill(p, 9, 18, 6, 3, '#FF5C7A');
    fill(p, 7, 6, 4, 2, '#FFD3D8');
    fill(p, 6, 20, 4, 1, '#C72A3A');
  },
  pop(p) {
    bevel(p, 4, 5, 16, 13, NAVY);
    fill(p, 6, 8, 12, 7, '#101A26');
    fill(p, 8, 10, 2, 2, '#7EF0B0');
    fill(p, 14, 10, 2, 2, '#7EF0B0');
    fill(p, 10, 13, 4, 1, '#7EF0B0');
    fill(p, 6, 18, 3, 3, DARK_METAL.mid);
    fill(p, 15, 18, 3, 3, DARK_METAL.mid);
    spark(p, 18, 4, '#FFC94D', 2);
  },
  skull(p) {
    ITEM_ICON_DRAW.skull(p, 0);
  },
  boss(p) {
    fill(p, 5, 3, 3, 4, '#FF5C6C');
    fill(p, 16, 3, 3, 4, '#FF5C6C');
    orb(p, 12, 12, 8, 8, ramp('#F05A5E'), { dither: false });
    fill(p, 8, 10, 3, 2, '#1B1926');
    fill(p, 14, 10, 3, 2, '#1B1926');
    fill(p, 8, 8, 4, 1, '#1B1926');
    fill(p, 14, 8, 4, 1, '#1B1926');
    fill(p, 10, 15, 5, 2, '#5E1A20');
    fill(p, 9, 14, 1, 2, '#FFFFFF');
    fill(p, 15, 14, 1, 2, '#FFFFFF');
    spark(p, 19, 4, '#FFC94D', 2);
  },
  sword(p) {
    line(p, 6, 19, 17, 5, '#C9D6E8', 2);
    line(p, 7, 19, 18, 5, '#FFFFFF', 1);
    fill(p, 4, 16, 6, 2, '#FFC94D');
    fill(p, 3, 18, 3, 3, '#8B6248');
    spark(p, 19, 4, '#FFFFFF', 2);
  },
  bag(p) {
    bevel(p, 4, 8, 16, 13, ramp('#8A6B4A'));
    fill(p, 4, 8, 16, 2, '#B08A5C');
    fill(p, 9, 4, 6, 1, '#C9A26D');
    fill(p, 9, 5, 1, 3, '#C9A26D');
    fill(p, 14, 5, 1, 3, '#C9A26D');
    orb(p, 12, 15, 3, 3, GOLD, { dither: false });
    fill(p, 11, 13, 2, 4, '#B07E1F');
  },
  chart(p) {
    bevel(p, 3, 3, 18, 18, ramp('#2B3550'));
    fill(p, 6, 13, 3, 5, '#8FF3FF');
    fill(p, 10, 9, 3, 9, '#7ED957');
    fill(p, 14, 5, 3, 13, '#FFC94D');
    fill(p, 18, 11, 2, 7, '#FF8AD8');
    fill(p, 5, 19, 14, 1, '#465870');
  },
  star(p) {
    glyphStar(p, 12, 12, 8, '#FFC94D');
    fill(p, 10, 8, 3, 8, '#FFE9A8');
    spark(p, 19, 4, '#FFFFFF', 2);
  },
  sound(p) {
    bevel(p, 3, 9, 5, 7, STEEL);
    fill(p, 8, 8, 3, 9, '#E9EDF5');
    fill(p, 11, 6, 3, 13, '#E9EDF5');
    fill(p, 16, 8, 1, 9, '#8FF3FF');
    fill(p, 18, 6, 1, 13, '#8FF3FF');
    fill(p, 20, 4, 1, 17, '#BFF3FF');
  },
  mute(p) {
    bevel(p, 3, 9, 5, 7, STEEL);
    fill(p, 8, 8, 3, 9, '#8A94A8');
    fill(p, 11, 6, 3, 13, '#8A94A8');
    line(p, 16, 8, 21, 17, '#FF5C7A', 2);
    line(p, 21, 8, 16, 17, '#FF5C7A', 2);
  },
  field(p) {
    bevel(p, 2, 4, 20, 14, DARK_METAL);
    fill(p, 4, 6, 16, 10, '#58B7FF');
    fill(p, 5, 7, 14, 2, '#9BD8FF');
    fill(p, 5, 10, 8, 1, '#BFF3FF');
    fill(p, 9, 18, 6, 3, '#8A94A8');
    fill(p, 6, 21, 12, 2, '#56606F');
  },
  shop(p) {
    fill(p, 3, 9, 18, 3, '#2FD37E');
    fill(p, 2, 5, 20, 4, '#27B56B');
    fill(p, 4, 5, 4, 4, '#8FF3C4');
    fill(p, 10, 5, 4, 4, '#8FF3C4');
    fill(p, 16, 5, 4, 4, '#8FF3C4');
    bevel(p, 4, 12, 16, 9, ramp('#F4EEE2'));
    fill(p, 7, 14, 10, 5, '#3B465C');
    fill(p, 8, 15, 3, 3, '#FFC94D');
    fill(p, 13, 15, 3, 3, '#7ED957');
  },
  portal(p) {
    orb(p, 12, 12, 9, 9, ramp('#7A4BC9'), { dither: false });
    orb(p, 12, 12, 5, 6, ramp('#231436'), { dither: false });
    fill(p, 11, 9, 2, 2, '#FF5C6C');
    fill(p, 10, 12, 4, 1, '#FF5C6C');
    spark(p, 18, 5, '#DDB6FF', 2);
  },
  codex(p) {
    bevel(p, 2, 6, 9, 13, WHITE);
    bevel(p, 13, 6, 9, 13, ramp('#E9E2F5'));
    fill(p, 11, 6, 2, 13, '#8F5BE8');
    fill(p, 4, 8, 5, 1, '#B9A7D9');
    fill(p, 4, 11, 5, 1, '#B9A7D9');
    fill(p, 15, 8, 5, 1, '#B9A7D9');
    fill(p, 15, 11, 5, 1, '#B9A7D9');
    fill(p, 15, 3, 3, 4, '#FFC94D');
  },
  gemmini(p) {
    UI_ICON_DRAW.gem(p, 0);
  },
};


