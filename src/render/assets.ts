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
export const MOB_DRAW: Record<MobId, ArtFn> = {
  voice(p, f) {
    // 60秒语音条：向前倾斜的绿色长条语音气泡 + 锯齿声波口 + 未读红点
    const bob = f === 1 ? 1 : 0;
    feet(p, ramp('#1F8F55'), 26 + bob);
    bevel(p, 3, 7 + bob, 26, 16, ramp('#2FD37E'), 1);
    fill(p, 5, 9 + bob, 22, 2, '#8FF3C4');
    fill(p, 5, 20 + bob, 20, 2, '#1F9E5E');
    // 前端锯齿声波口（右侧，翻转后朝左冲锋）
    fill(p, 26, 10 + bob, 3, 10, '#1B7A4B');
    for (let i = 0; i < 4; i++) {
      fill(p, 27, 10 + bob + i * 2, 3, 1, '#C7FFDF');
      fill(p, 29, 11 + bob + i * 2, 2, 1, '#1B7A4B');
    }
    // 气泡尾巴
    fill(p, 4, 22 + bob, 4, 2, '#27B56B');
    fill(p, 3, 24 + bob, 2, 2, '#1F9E5E');
    // 波形文字条
    fill(p, 8, 12 + bob, 2, 5, '#C7FFDF');
    fill(p, 11, 10 + bob, 2, 8, '#C7FFDF');
    fill(p, 14, 13 + bob, 2, 3, '#C7FFDF');
    eyeDot(p, 19, 12 + bob);
    eyeDot(p, 23, 12 + bob);
    fill(p, 20, 16 + bob, 3, 1, '#1B1926');
    // 未读红点 ●
    orb(p, 25, 6 + bob, 3.4, 3.4, RED, { dither: false });
    fill(p, 24, 4 + bob, 2, 1, '#FFD3D8');
    if (f === 1) px(p, 16, 18 + bob, '#C7FFDF');
  },
  pie(p, f) {
    // 需求膨胀大饼：双层焦黄画饼怪，中间一道贯穿裂痕，边缘掉渣
    const wob = f === 1 ? 1 : 0;
    ellipse(p, 16, 24, 12, 4, '#B06B1F');
    ellipse(p, 16, 20, 12, 5, '#E8A93A');
    ellipse(p, 16, 14 + wob, 11, 5, '#FFC94D');
    ellipse(p, 16, 9 + wob, 9, 4, '#FFDB7A');
    // 焦边
    fill(p, 6, 18, 20, 1, '#C9761F');
    fill(p, 7, 12 + wob, 18, 1, '#C9761F');
    // 贯穿裂痕
    fill(p, 15, 4 + wob, 2, 20, '#5E3A16');
    px(p, 14, 8 + wob, '#8A4A16');
    px(p, 17, 12 + wob, '#8A4A16');
    px(p, 14, 17, '#8A4A16');
    px(p, 17, 21, '#8A4A16');
    // 糖霜裂纹高光
    px(p, 14, 6 + wob, '#FFF3C4');
    px(p, 18, 16, '#FFF3C4');
    eyeDot(p, 11, 10 + wob);
    eyeDot(p, 21, 10 + wob);
    fill(p, 14, 14 + wob, 2, 1, '#8A4A16');
    fill(p, 14, 15 + wob, 2, 1, '#8A4A16');
    // 掉渣
    fill(p, 5, 25, 2, 2, '#FFDB7A');
    fill(p, 25, 24, 2, 2, '#E8A93A');
    if (f === 1) px(p, 8, 6, '#FFF3C4');
  },
  oom(p, f) {
    // TODO 定时炸弹：捆着红白引线的黄色便利贴炸药包 + 倒计时屏幕
    const blink = f === 1;
    bevel(p, 6, 10, 18, 16, ramp('#F2CF4A'), 1);
    fill(p, 8, 12, 14, 1, '#FFF3C4');
    fill(p, 6, 22, 18, 2, '#B98C1F');
    // 折角
    fill(p, 22, 10, 3, 3, '#D9B02E');
    px(p, 23, 11, '#FFF3C4');
    // 黑色捆扎带
    fill(p, 6, 17, 18, 2, '#2A2233');
    fill(p, 12, 10, 2, 16, '#3A2F45');
    // 倒计时屏幕
    bevel(p, 9, 7, 12, 6, ramp('#1B2230'));
    pixText(p, '00:01', 10, 8, blink ? '#FF5C6A' : '#FFC94D', 1);
    // 红白引线（右侧，翻转后朝前）
    line(p, 24, 13, 29, 9, '#FF5C6A', 1);
    line(p, 24, 14, 30, 13, '#F4F6FA', 1);
    spark(p, 30, 8, blink ? '#FFE9A8' : '#FF5C6A', 2);
    if (blink) frameRect(p, 5, 9, 20, 18, 'rgba(255,92,106,0.9)');
    // 眼睛贴在炸药包上
    eyeDot(p, 12, 19);
    eyeDot(p, 18, 19, f === 0);
    fill(p, 14, 21, 3, 1, '#8A4A16');
  },
  notfound(p, f) {
    // 404 幽灵句柄：破碎浏览器标题栏斗篷 + 半透明青白幽灵
    const flick = f === 1 ? 1 : 0;
    // 幽灵身体
    fill(p, 8, 13, 16, 12, '#EAF6FF');
    fill(p, 7, 16, 18, 8, '#D5ECFA');
    fill(p, 9, 25, 3, 3, '#C6E4F6');
    fill(p, 14, 26, 3, 2, '#EAF6FF');
    fill(p, 20, 25, 3, 3, '#C6E4F6');
    fill(p, 24, 26, 2, 2, '#D5ECFA');
    dither(p, 8, 22, 16, 3, '#EAF6FF', '#BFE2F5');
    // 破碎标题栏斗篷
    fill(p, 6, 6, 20, 6, '#8FD9F5');
    fill(p, 7, 7, 18, 4, '#62B7DC');
    fill(p, 8, 8, 3, 1, '#EAF6FF');
    fill(p, 12, 8, 8, 1, '#EAF6FF');
    // 破碎缺口
    fill(p, 17, 7, 2, 2, '#05070C');
    fill(p, 22, 10, 3, 2, '#05070C');
    // 虚线残影轮廓
    for (let i = 0; i < 10; i += 2) px(p, 6 + i, 28, '#8FD9F5');
    for (let i = 0; i < 8; i += 2) px(p, 26, 12 + i, '#8FD9F5');
    // 空洞眼
    fill(p, 11, 15, 3, 3, '#123047');
    fill(p, 19, 15, 3, 3, '#123047');
    px(p, 12, 16, '#8FD9F5');
    px(p, 20, 16, '#8FD9F5');
    fill(p, 15, 20, 3, 1, '#123047');
    spark(p, 26, 20, flick ? '#FFFFFF' : '#8FD9F5', 2);
  },
  rainbow(p, f) {
    // 五彩斑斓黑棱镜：悬浮旋转的暗黑三棱镜炮台
    const float = f === 1 ? 1 : 0;
    const colors = ['#FF5C7A', '#FFC94D', '#7ED957', '#38D6C4', '#5B8CFF', '#B07CFF'];
    // 底座反重力环
    ellipse(p, 16, 28, 8, 2, 'rgba(176,124,255,0.25)');
    // 三棱镜主体
    fill(p, 16, 6 + float, 2, 2, '#2A2233');
    fill(p, 13, 9 + float, 8, 2, '#332A40');
    fill(p, 11, 11 + float, 12, 4, '#2A2233');
    fill(p, 9, 15 + float, 16, 5, '#241C2E');
    fill(p, 7, 20 + float, 20, 4, '#1B1524');
    // 棱镜彩虹色差边缘
    for (let i = 0; i < 6; i++) {
      fill(p, 8 + i * 2, 19 + float, 2, 1, colors[(i + f) % 6]);
      if (i < 3) fill(p, 11 + i * 3, 10 + float + i, 1, 1, colors[(i + f + 2) % 6]);
    }
    fill(p, 8, 23 + float, 16, 1, '#0F0A16');
    // 内核之眼
    orb(p, 16, 16 + float, 4, 3.4, ramp('#3A2F45'), { dither: false });
    eyeDot(p, 14, 16 + float);
    eyeDot(p, 19, 16 + float);
    // 前端色差光弹（右侧）
    fill(p, 27, 14 + float, 2, 2, colors[f % 6]);
    fill(p, 29, 13 + float, 1, 1, colors[(f + 3) % 6]);
    spark(p, 5, 12 + float, colors[(f + 4) % 6], 2);
  },
  revision(p, f) {
    // 回滚初版重锤：抡 V1 巨锤的前倾重装改稿怪
    const bob = f === 1 ? 1 : 0;
    feet(p, ramp('#5E1620'), 26 + bob);
    // 拱起的暗红躯干
    bevel(p, 7, 13 + bob, 15, 13, ramp('#B33644'), 1);
    fill(p, 9, 15 + bob, 11, 2, '#FF8A8A');
    fill(p, 9, 22 + bob, 11, 1, '#7A1620');
    // 破旧护目头盔
    orb(p, 13, 9 + bob, 5.4, 5, ramp('#6B4A52'));
    fill(p, 8, 8 + bob, 11, 3, '#3A242C');
    fill(p, 10, 9 + bob, 7, 2, '#FFC94D');
    px(p, 11, 9 + bob, '#FFE9A8');
    // 重锤（右侧大剪影）
    line(p, 20, 20 + bob, 28, 8 + bob, '#8A6248', 2);
    fill(p, 24, 4 + bob, 8, 7, '#7C8798');
    fill(p, 25, 5 + bob, 6, 2, '#B9C4CE');
    fill(p, 25, 9 + bob, 6, 1, '#3B465C');
    fill(p, 25, 6 + bob, 6, 3, '#B33644');
    pixText(p, 'V1', 26, 6 + bob, '#FFF3C4', 1);
    // 冲击旧痕
    line(p, 22, 3 + bob, 20, 1 + bob, '#FFC94D', 1);
    spark(p, 21, 2 + bob, f === 1 ? '#FF8A4D' : '#FFE9A8', 2);
    eyeDot(p, 12, 11 + bob);
    fill(p, 10, 13 + bob, 3, 1, '#5E1620');
  },
  howler(p, f) {
    // @全员 夺命扩音器：红黄高音喇叭 + 机械双腿 + 环形加速声波
    // 机械腿
    fill(p, 8, 24, 4, 4, '#3A2A36');
    fill(p, 6, 27, 6, 2, '#241C2E');
    fill(p, 14, 24, 4, 3, '#3A2A36');
    fill(p, 13, 26, 5, 2, '#241C2E');
    // 喇叭机身（右侧开口，翻转后朝左）
    bevel(p, 5, 14, 12, 11, ramp('#E04832'), 1);
    fill(p, 7, 16, 8, 2, '#FFB6A4');
    fill(p, 7, 22, 8, 1, '#9E2518');
    // 扩音喇叭口
    fill(p, 16, 11, 4, 16, '#FFC94D');
    fill(p, 20, 8, 7, 22, '#FFDB7A');
    fill(p, 27, 9, 2, 20, '#C88A1F');
    fill(p, 21, 11, 5, 2, '#FFF3C4');
    // 喇叭内黑喉
    fill(p, 20, 17, 4, 4, '#2A1E28');
    // 眼睛与嘴
    eyeDot(p, 9, 16, f === 0);
    eyeDot(p, 14, 16, f === 0);
    fill(p, 9, 20, 6, 2, '#5E1A20');
    fill(p, 10, 20, 4, 1, '#FFB6A4');
    // 环形声波
    if (f === 1) {
      line(p, 28, 5, 31, 2, '#FFE08A', 1);
      line(p, 28, 31, 31, 33, '#FFE08A', 1);
    }
    spark(p, 29, 15, f === 1 ? '#FFF3C4' : '#FFDB7A', 2);
  },
  promiser(p, f) {
    // 热修打补丁机：翠绿十字灯箱 + 输液软管 + 医疗工单机器人
    const bob = f === 1 ? 1 : 0;
    // 输液架（右侧）
    fill(p, 27, 8 + bob, 2, 20, '#B9C4CE');
    fill(p, 25, 7 + bob, 6, 2, '#8A94A8');
    fill(p, 26, 10 + bob, 3, 4, '#7EF0B0');
    fill(p, 27, 11 + bob, 1, 2, '#149660');
    // 软管
    line(p, 26, 14 + bob, 21, 18 + bob, '#149660', 1);
    line(p, 21, 18 + bob, 21, 22 + bob, '#7EF0B0', 1);
    // 机器人躯干
    bevel(p, 7, 14 + bob, 14, 12, ramp('#DDE6F5'), 1);
    fill(p, 9, 16 + bob, 10, 6, '#B9C4CE');
    fill(p, 10, 17 + bob, 8, 4, '#F4F6FA');
    // 翠绿十字
    fill(p, 13, 17 + bob, 2, 4, '#149660');
    fill(p, 12, 18 + bob, 4, 2, '#149660');
    // 头部灯箱
    bevel(p, 9, 6 + bob, 10, 7, ramp('#2C3340'), 1);
    fill(p, 10, 7 + bob, 8, 5, '#F4F6FA');
    fill(p, 13, 7 + bob, 2, 5, '#149660');
    fill(p, 12, 9 + bob, 4, 2, '#149660');
    px(p, 16, 8 + bob, '#7EF0B0');
    // 机械腿
    fill(p, 9, 25 + bob, 4, 3, '#8A94A8');
    fill(p, 16, 25 + bob, 4, 3, '#8A94A8');
    // 治疗火花
    spark(p, 4, 12 + bob, '#7EF0B0', 2);
    if (f === 1) spark(p, 22, 8, '#FFE9A8', 1);
  },
  legacy(p, f) {
    // 祖传屎山机柜：正面铆钉防爆巨盾，背后露出脆弱排线
    const bob = f === 1 ? 1 : 0;
    // 背后排线（左侧，翻转后朝后）
    line(p, 8, 18, 2, 22 + bob, '#7EF0B0', 1);
    line(p, 8, 20, 3, 25 + bob, '#FFC94D', 1);
    line(p, 8, 22, 4, 28 + bob, '#E04832', 1);
    // 机柜主体
    bevel(p, 7, 8 + bob, 15, 19, ramp('#7C8798'), 1);
    fill(p, 9, 10 + bob, 11, 15, '#3B465C');
    for (let r = 0; r < 3; r++) {
      fill(p, 10, 12 + bob + r * 4, 9, 2, '#1B1926');
      px(p, 11, 13 + bob + r * 4, (r + f) % 2 === 0 ? '#7EF0B0' : '#FFC94D');
      px(p, 15, 13 + bob + r * 4, (r + f) % 2 === 0 ? '#FFC94D' : '#7EF0B0');
    }
    // 顶部散热风扇
    fill(p, 10, 6 + bob, 9, 3, '#56606F');
    px(p, 12, 7 + bob, f === 1 ? '#FF5C7A' : '#7EF0B0');
    // 正面巨型防爆盾（右侧）
    bevel(p, 17, 9 + bob, 11, 19, ramp('#9AA4B4'), 1);
    fill(p, 19, 11 + bob, 7, 15, '#6B7789');
    fill(p, 20, 12 + bob, 5, 13, '#B9C4CE');
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 2; c++) px(p, 20 + c * 4, 13 + bob + r * 5, '#56606F');
    }
    // 黄黑警示斜纹
    for (let i = 0; i < 4; i++) fill(p, 18 + i * 2, 25 + bob, 2, 2, i % 2 ? '#FFC94D' : '#2A2233');
    fill(p, 18, 27 + bob, 9, 2, '#56606F');
    spark(p, 29, 6, '#8FD9F5', 2);
  },
  popup(p, f) {
    // 流氓弹窗飞蝠：紫色锯齿蝠翼 + 悬浮广告窗口
    const wing = f === 1 ? 2 : 0;
    // 蝠翼
    fill(p, 3, 9 - wing, 9, 4, '#8F5BE8');
    fill(p, 1, 13 - wing, 7, 4, '#7A4BC9');
    fill(p, 3, 17 - wing, 4, 3, '#5E38A0');
    fill(p, 20, 9 - wing, 9, 4, '#8F5BE8');
    fill(p, 24, 13 - wing, 7, 4, '#7A4BC9');
    fill(p, 25, 17 - wing, 4, 3, '#5E38A0');
    fill(p, 4, 10 - wing, 3, 1, '#C9A6FF');
    fill(p, 25, 10 - wing, 3, 1, '#C9A6FF');
    // 弹窗主体
    bevel(p, 8, 7, 16, 15, ramp('#F2F7FF'), 1);
    fill(p, 8, 7, 16, 4, '#FF5C7A');
    fill(p, 10, 8, 2, 1, '#FFFFFF');
    fill(p, 20, 8, 3, 1, '#FFD3D8');
    // 关闭 X
    line(p, 22, 8, 25, 11, '#FFFFFF', 1);
    line(p, 25, 8, 22, 11, '#FFFFFF', 1);
    // 眼与獠牙
    eyeDot(p, 12, 15);
    eyeDot(p, 19, 15);
    fill(p, 13, 19, 2, 2, '#FFFFFF');
    fill(p, 18, 19, 2, 2, '#FFFFFF');
    fill(p, 14, 21, 5, 1, '#FF5C7A');
    fill(p, 9, 23, 12, 1, '#B9C4CE');
    spark(p, 27, 6, '#FF8AD8', 2);
  },
  cors(p, f) {
    // Prompt 越狱尖刺：黑客终端黑匣 + 猩红尖括号电弧
    const bob = f === 1 ? 1 : 0;
    // 终端黑匣
    bevel(p, 6, 8 + bob, 19, 17, ramp('#1B2230'), 1);
    fill(p, 8, 10 + bob, 15, 12, '#0F172A');
    // 猩红尖括号 < >
    fill(p, 10, 12 + bob, 2, 1, '#E04832');
    fill(p, 9, 13 + bob, 1, 2, '#E04832');
    fill(p, 10, 15 + bob, 2, 1, '#E04832');
    fill(p, 21, 12 + bob, 2, 1, '#E04832');
    fill(p, 23, 13 + bob, 1, 2, '#E04832');
    fill(p, 21, 15 + bob, 2, 1, '#E04832');
    // script 代码线
    fill(p, 13, 13 + bob, 6, 1, '#67E8F9');
    fill(p, 13, 15 + bob, 4, 1, '#F0ABFC');
    fill(p, 13, 17 + bob, 7, 1, '#FF8A8A');
    // 黑色墨镜眼
    fill(p, 10, 19 + bob, 5, 2, '#05070C');
    fill(p, 17, 19 + bob, 5, 2, '#05070C');
    px(p, 11, 19 + bob, '#67E8F9');
    px(p, 18, 19 + bob, '#FF8A8A');
    // 四周猩红尖刺
    line(p, 25, 10 + bob, 29, 7 + bob, '#E04832', 1);
    line(p, 25, 14 + bob, 30, 13 + bob, '#FF8A8A', 1);
    line(p, 25, 18 + bob, 29, 21 + bob, '#E04832', 1);
    line(p, 5, 12 + bob, 1, 10 + bob, '#E04832', 1);
    spark(p, 29, 8 + bob, f === 1 ? '#FFFFFF' : '#E04832', 2);
  },
  loop(p, f) {
    // while(true) 死锁齿轮：∞ 双咬合尖刺大齿轮 + 锁链
    const spin = f === 1 ? 1 : 0;
    // 外圈尖刺
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + spin * 0.3;
      const gx = 15 + Math.round(Math.cos(a) * 11);
      const gy = 15 + Math.round(Math.sin(a) * 11);
      fill(p, gx - 1, gy - 2, 3, 4, '#8A1F2B');
      fill(p, gx - 1, gy - 2, 3, 1, '#FF6B57');
    }
    // 齿轮盘
    orb(p, 15, 15, 10, 10, ramp('#C2362A'), { dither: false });
    orb(p, 15, 15, 7, 7, ramp('#7A1620'), { dither: false });
    // ∞ 无限符号
    fill(p, 11, 13, 3, 1, '#FFD3D8');
    fill(p, 10, 14, 1, 2, '#FFD3D8');
    fill(p, 11, 16, 3, 1, '#FFD3D8');
    fill(p, 16, 13, 3, 1, '#FFD3D8');
    fill(p, 19, 14, 1, 2, '#FFD3D8');
    fill(p, 16, 16, 3, 1, '#FFD3D8');
    fill(p, 14, 14, 1, 2, '#FFD3D8');
    fill(p, 15, 13, 1, 1, '#FFD3D8');
    fill(p, 15, 16, 1, 1, '#FFD3D8');
    px(p, 15, 15, '#FFD3D8');
    // 锁链（右侧）
    fill(p, 26, 18, 3, 2, '#8A94A8');
    fill(p, 29, 20, 2, 3, '#B9C4CE');
    fill(p, 27, 23, 3, 2, '#8A94A8');
    spark(p, 27, 4, f === 1 ? '#FFD166' : '#FF6B57', 2);
  },
  null(p, f) {
    const bob = f === 1 ? 1 : 0;
    fill(p, 9, 8 + bob, 14, 18, '#1E1B2E');
    fill(p, 7, 14 + bob, 18, 10, '#312E4A');
    fill(p, 11, 11 + bob, 10, 8, '#0B0A14');
    fill(p, 12, 13 + bob, 3, 3, '#F87171');
    fill(p, 18, 13 + bob, 3, 3, '#F87171');
    fill(p, 14, 19 + bob, 6, 2, '#7C3AED');
    fill(p, 5, 24 + bob, 4, 4, '#1E1B2E');
    fill(p, 23, 24 + bob, 4, 4, '#1E1B2E');
    px(p, 8, 22 + bob, '#8B5CF6');
    px(p, 24, 10 + bob, '#8B5CF6');
    if (f === 1) px(p, 16, 6 + bob, '#F87171');
    spark(p, 26, 6, '#C4B5FD', 2);
  },
  mergeconflict(p, f) {
    const bob = f === 1 ? 1 : 0;
    fill(p, 8, 14 + bob, 16, 12, '#1F2937');
    fill(p, 10, 16 + bob, 12, 8, '#374151');
    // 两个蛇首
    line(p, 12, 16 + bob, 6, 6 + bob, '#10B981', 3);
    line(p, 20, 16 + bob, 26, 6 + bob, '#F59E0B', 3);
    fill(p, 4, 4 + bob, 7, 6, '#34D399');
    fill(p, 24, 4 + bob, 7, 6, '#FBBF24');
    px(p, 6, 6 + bob, '#052E16'); px(p, 28, 6 + bob, '#451A03');
    fill(p, 12, 22 + bob, 3, 6, '#6B7280');
    fill(p, 19, 22 + bob, 3, 6, '#6B7280');
    fill(p, 7, 9 + bob, 6, 1, '#F87171');
    fill(p, 22, 9 + bob, 6, 1, '#F87171');
    if (f === 1) px(p, 16, 2, '#F87171');
    spark(p, 16, 27, '#F87171', 2);
  },
  fakebie(p, f) {
    const bob = f === 1 ? 2 : 0;
    fill(p, 11, 4 + bob, 10, 3, '#F9A8D4');
    ellipse(p, 16, 14 + bob, 10, 9, '#F472B6');
    ellipse(p, 16, 14 + bob, 7, 6, '#FBCFE8');
    fill(p, 13, 13 + bob, 2, 2, '#831843');
    fill(p, 18, 13 + bob, 2, 2, '#831843');
    fill(p, 14, 17 + bob, 5, 1, '#831843');
    line(p, 16, 23 + bob, 15, 28, '#9D174D', 1);
    fill(p, 12, 28 + bob, 7, 3, '#F9A8D4');
    if (f === 1) {
      px(p, 5, 8 + bob, '#F0ABFC');
      px(p, 26, 16 + bob, '#F0ABFC');
    }
    spark(p, 25, 5, '#FBCFE8', 2);
  },
  tokenleech(p, f) {
    const flap = f === 1 ? 1 : 0;
    fill(p, 12, 12, 8, 6, '#B45309');
    fill(p, 10, 13, 12, 4, '#D97706');
    fill(p, 13, 9, 6, 4, '#F59E0B');
    px(p, 14, 10, '#FFE08A');
    px(p, 18, 14, '#7C2D12');
    line(p, 8, 14 - flap, 2, 8 - flap, '#E2E8F0', 1);
    line(p, 24, 14 - flap, 30, 8 - flap, '#E2E8F0', 1);
    line(p, 10, 8, 14, 4, '#FBBF24', 1);
    // 长喙与账单
    fill(p, 22, 16, 7, 2, '#EF4444');
    fill(p, 4, 22, 8, 5, '#FDE68A');
    fill(p, 5, 23, 6, 1, '#B45309');
    fill(p, 12, 24, 3, 6, '#1F2937');
    if (f === 1) px(p, 29, 18, '#FFE08A');
    spark(p, 26, 24, '#FBBF24', 2);
  },

};

// ════════════════════════════════════════════════════════════
// 六大随机 Boss —— 48×48 原生像素网格 · 2 帧威压
// ════════════════════════════════════════════════════════════
export const BOSS_DRAW: Record<BossId, ArtFn> = {
  call(p, f) {
    const jig = f === 1 ? 1 : 0;
    // 音波
    for (let i = 0; i < 3; i++) {
      const r = 22 + i * 4;
      fill(p, 4 - jig, 20 - i, 2, 2, `rgba(123,240,176,${0.5 - i * 0.12})`);
      fill(p, 42 + jig, 20 - i, 2, 2, `rgba(123,240,176,${0.5 - i * 0.12})`);
      if (f === 1) px(p, 2, 30 + i * 6, '#7EF0B0');
      void r;
    }
    bevel(p, 10, 4, 28, 40, ramp('#2A3A44'));
    fill(p, 12, 6, 24, 2, '#465C68');
    bevel(p, 13, 9 + jig, 22, 22, ramp('#7EF0B0'));
    fill(p, 15, 11 + jig, 18, 18, '#174A36');
    eyeDot(p, 20, 16 + jig, f === 0);
    eyeDot(p, 28, 16 + jig, f === 0);
    fill(p, 22, 22 + jig, 5, 2, '#7EF0B0');
    // 键盘
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        fill(p, 17 + c * 5, 33 + r * 3, 4, 2, r === 0 && c === 1 ? '#FFC94D' : '#8A94A8');
      }
    }
    line(p, 34, 8, 38, 2, '#B9C4CE', 2);
    spark(p, 39, 1, f === 1 ? '#B6FFD9' : '#7EF0B0', 2);
    orb(p, 39, 10, 4, 4, RED, { dither: false });
    fill(p, 38, 6, 2, 4, '#FFFFFF');
    px(p, 38, 11, '#FFFFFF');
    fill(p, 8, 40, 8, 3, '#1C2A32');
    fill(p, 32, 40, 8, 3, '#1C2A32');
  },
  pieking(p, f) {
    const wob = f === 1 ? 1 : 0;
    orb(p, 24, 38, 20, 6, ramp('#E8A93A'));
    orb(p, 24, 32 + wob, 18, 6, ramp('#F5B53F'));
    orb(p, 24, 25 + wob, 15, 5, ramp('#FFDB7A'));
    fill(p, 4, 38, 40, 1, '#B06B1F');
    fill(p, 9, 30 + wob, 30, 1, '#C9761F');
    fill(p, 12, 23 + wob, 24, 1, '#E8A93A');
    // 糖浆
    fill(p, 10, 20 + wob, 28, 3, '#C9761F');
    fill(p, 12, 21 + wob, 6, 2, '#8A4A16');
    fill(p, 30, 21 + wob, 5, 2, '#8A4A16');
    eyeDot(p, 18, 22 + wob);
    eyeDot(p, 30, 22 + wob);
    fill(p, 21, 26 + wob, 6, 2, '#8A4A16');
    // 皇冠
    fill(p, 11, 10 + wob, 26, 7, '#FFC94D');
    fill(p, 11, 10 + wob, 4, 3, '#FFE08A');
    fill(p, 19, 6 + wob, 4, 11, '#FFC94D');
    fill(p, 30, 6 + wob, 4, 11, '#FFC94D');
    fill(p, 14, 12 + wob, 3, 3, '#FF5C7A');
    fill(p, 23, 9 + wob, 2, 2, '#FFFFFF');
    fill(p, 33, 12 + wob, 3, 3, '#FF5C7A');
    line(p, 6, 31, 1, 23, '#F5B53F', 3);
    line(p, 42, 31, 47, 23, '#F5B53F', 3);
    spark(p, 42, 14, '#FFE9A8', 3);
    spark(p, 7, 17, f === 1 ? '#FFD166' : '#FFF3C4', 2);
  },
  nodemodules(p, f) {
    // 漩涡
    for (let i = 6; i >= 0; i--) {
      const col = i % 2 === 0 ? '#6C3BC0' : '#B07CFF';
      const off = (i + f) % 4;
      fill(p, 4 + off, 12 + i * 2, 40 - off * 2, 1, col);
      fill(p, 4 + off, 34 - i * 2, 40 - off * 2, 1, col);
    }
    orb(p, 24, 24, 12, 12, ramp('#231436'), { dither: false });
    ellipse(p, 24, 24, 8, 5, '#F4ECFF');
    fill(p, 20, 23, 7, 2, '#8FF3FF');
    fill(p, 23, 23, 2, 2, PIX_INK);
    px(p, 23, 23, '#FFFFFF');
    const cubes: [number, number, number, string][] = [
      [5, 8, 4, '#B07CFF'],
      [39, 6, 3, '#8F5BE8'],
      [40, 36, 4, '#C9A6FF'],
      [6, 38, 3, '#7A4BC9'],
    ];
    for (const [x, y, s, c] of cubes) {
      bevel(p, x, y + (f === 1 ? 1 : 0), s, s, ramp(c));
    }
    spark(p, 38, 18, f === 1 ? '#DDB6FF' : '#8FF3FF', 2);
  },
  legacywall(p, f) {
    const shake = f === 1 ? 1 : 0;
    fill(p, 7, 4 + shake, 34, 40, '#7C8798');
    fill(p, 9, 6 + shake, 30, 2, '#9AA4B4');
    fill(p, 38, 8 + shake, 3, 34, '#56606F');
    bevel(p, 12, 12 + shake, 24, 24, ramp('#2B3444'));
    for (let r = 0; r < 3; r++) {
      fill(p, 14, 14 + r * 6 + shake, 20, 4, '#1B1926');
      fill(p, 15, 15 + r * 6 + shake, 2, 2, (r + f) % 2 ? '#7EF0B0' : '#FFC94D');
      fill(p, 25, 15 + r * 6 + shake, 2, 2, (r + f) % 2 ? '#FFC94D' : '#7EF0B0');
    }
    eyeDot(p, 19, 19 + shake);
    eyeDot(p, 29, 19 + shake);
    fill(p, 12, 32 + shake, 24, 4, '#FFC94D');
    fill(p, 14, 33 + shake, 4, 2, '#1B1926');
    fill(p, 23, 33 + shake, 4, 2, '#1B1926');
    fill(p, 32, 33 + shake, 2, 2, '#1B1926');
    line(p, 7, 16, 1, 32, '#8A94A8', 4);
    line(p, 41, 16, 47, 32, '#8A94A8', 4);
    bevel(p, 0, 32, 7, 8, ramp('#56606F'));
    bevel(p, 41, 32, 7, 8, ramp('#56606F'));
    fill(p, 15, 0 + shake, 18, 4, '#9AA4B4');
    spark(p, 24, 0, '#FFC94D', 2);
  },
  dualpms(p, f) {
    // 左白右黑双子
    const drawPm = (dx: number, suit: string, skin: string, flip: number, suitRamp: Ramp) => {
      fill(p, dx + 2, 12, 15, 28, suit);
      fill(p, dx + 4 * flip + (flip < 0 ? 8 : 4), 13, 3, 24, suitRamp.lo);
      fill(p, dx + (flip > 0 ? 10 : 3), 30, 5, 5, suitRamp.hi);
      orb(p, dx + 9, 9, 6, 6, ramp(skin));
      if (flip > 0) {
        fill(p, dx + 3, 5, 12, 4, suit);
        fill(p, dx + 3, 5, 12, 1, suitRamp.hi);
        eyeDot(p, dx + 12, 10, f === 0);
      } else {
        fill(p, dx + 3, 5, 12, 4, suit);
        fill(p, dx + 3, 5, 12, 1, suitRamp.hi);
        eyeDot(p, dx + 6, 10, f === 1);
      }
      fill(p, dx + 9, 17, 1, 4, flip > 0 ? '#8FD9F5' : '#B07CFF');
    };
    drawPm(4, '#F2F7FF', '#F6D9C2', 1, ramp('#C9D6E8'));
    drawPm(25, '#2A2233', '#C9A6FF', -1, ramp('#4A3A5E'));
    // 闪电分割
    for (let i = 0; i < 8; i++) {
      fill(p, 23 + (i % 2) - (f === 1 ? 1 : 0), 6 + i * 5, 2, 4, '#FFC94D');
    }
    fill(p, 2, 42, 44, 2, '#3B465C');
    fill(p, 8, 44, 32, 2, '#232A3A');
    spark(p, 3, 20, '#8FF3FF', 2);
    spark(p, 44, 20, '#B07CFF', 2);
  },
  threeam(p, f) {
    const flameShift = f === 1 ? 1 : 0;
    // 火焰冠
    const flames = ['#FF6B57', '#FFC94D', '#FF6B57', '#FFC94D', '#FF6B57'];
    for (let i = 0; i < 5; i++) {
      const x = 4 + i * 8;
      fill(p, x, 3 + (i % 2) * 3 + flameShift, 5, 6 - (i % 2) * 2, flames[i]);
      fill(p, x + 1, 1 + (i % 2) * 2 + flameShift, 3, 4, '#FFE9A8');
    }
    // CRT
    bevel(p, 4, 12, 40, 28, ramp('#3A2A36'));
    bevel(p, 7, 15, 34, 21, ramp('#1B1926'));
    fill(p, 10, 20, 10, 3, '#FF5C7A');
    fill(p, 28, 20, 10, 3, '#FF5C7A');
    fill(p, 12, 20, 6, 2, '#1B1926');
    fill(p, 30, 20, 6, 2, '#1B1926');
    fill(p, 15, 28, 18, 2, '#FF5C7A');
    fill(p, 18, 30, 3, 2, '#FF5C7A');
    fill(p, 27, 30, 3, 2, '#FF5C7A');
    // 裂纹
    line(p, 10, 16, 13, 24, 'rgba(255,255,255,0.55)', 1);
    fill(p, 16, 38, 16, 3, '#56606F');
    line(p, 4, 20, 0, 30, '#F05A5E', 3);
    line(p, 44, 20, 47, 30, '#F05A5E', 3);
    fill(p, 0, 30, 3, 2, '#FF8A4D');
    fill(p, 45, 30, 3, 2, '#FF8A4D');
    spark(p, 2, 9, f === 1 ? '#FFC94D' : '#FF6B57', 3);
    spark(p, 45, 7, '#FF6B57', 2);
  },
  bsod(p, f) {
    const bob = f === 1 ? 1 : 0;
    fill(p, 7, 7 + bob, 34, 34, '#0B1220');
    fill(p, 9, 9 + bob, 30, 30, '#005AA8');
    fill(p, 9, 9 + bob, 30, 3, '#3B82F6');
    fill(p, 14, 16 + bob, 20, 2, '#BFDBFE');
    fill(p, 14, 21 + bob, 14, 2, '#93C5FD');
    fill(p, 14, 36 + bob, 20, 1, '#93C5FD');
    fill(p, 18, 26 + bob, 3, 6, '#E0F2FE');
    fill(p, 27, 26 + bob, 3, 6, '#E0F2FE');
    fill(p, 18, 35 + bob, 12, 2, '#E0F2FE');
    for (let i = 0; i < 4; i++) fill(p, 12 + i * 7, 12 + bob, 3, 2, '#60A5FA');
    spark(p, 40, 6, '#67E8F9', 2);
    if (f === 1) spark(p, 4, 30, '#FF6B57', 2);
  },
  regexhydra(p, f) {
    const bob = f === 1 ? 1 : 0;
    fill(p, 12, 30 + bob, 24, 14, '#064E3B');
    fill(p, 16, 33 + bob, 16, 8, '#065F46');
    for (const [hx, hy] of [[10, 16], [24, 9], [36, 17]] as const) {
      line(p, hx, 32 + bob, hx, hy + 8, hx === 24 ? '#F59E0B' : '#10B981', 3);
      fill(p, hx - 5, hy + bob, 10, 9, hx === 24 ? '#FBBF24' : '#34D399');
      fill(p, hx - 5, hy + bob, 10, 2, hx === 24 ? '#FDE68A' : '#A7F3D0');
      fill(p, hx - 2, hy + 4 + bob, 2, 2, '#052E16');
      fill(p, hx + 2, hy + 4 + bob, 2, 2, '#052E16');
      fill(p, hx - 2, hy + 8 + bob, 4, 1, '#052E16');
    }
    spark(p, 24, 3, '#FDE68A', 3);
    if (f === 1) spark(p, 6, 8, '#34D399', 2);
  },
  droptable(p, f) {
    const bob = f === 1 ? 1 : 0;
    fill(p, 6, 24 + bob, 28, 14, '#7C2D12');
    fill(p, 8, 26 + bob, 24, 9, '#B45309');
    for (let i = 0; i < 4; i++) fill(p, 10 + i * 6, 34 + bob, 4, 3, '#1C1917');
    fill(p, 34, 20 + bob, 12, 10, '#9A3412');
    fill(p, 37, 22 + bob, 6, 3, '#FDBA74');
    // 推铲
    fill(p, 4, 18 + bob, 7, 12, '#0F172A');
    fill(p, 5, 19 + bob, 5, 9, '#94A3B8');
    // 数据库圆柱
    ellipse(p, 22, 14 + bob, 10, 4, '#FDE68A');
    fill(p, 12, 14 + bob, 20, 9, '#F59E0B');
    ellipse(p, 22, 23 + bob, 10, 4, '#B45309');
    fill(p, 14, 17 + bob, 16, 1, '#B45309');
    fill(p, 14, 20 + bob, 16, 1, '#B45309');
    spark(p, 40, 8, '#FF6B57', 3);
    if (f === 1) spark(p, 8, 26, '#FBBF24', 2);
  },
  paperclip(p, f) {
    const rot = f === 1 ? 1 : 0;
    line(p, 24, 4 + rot, 24, 30, '#E2E8F0', 4);
    line(p, 18, 10 + rot, 30, 10 + rot, '#CBD5E1', 3);
    line(p, 18, 10 + rot, 18, 24 + rot, '#F8FAFC', 2);
    line(p, 30, 10 + rot, 30, 24 + rot, '#94A3B8', 2);
    line(p, 18, 24 + rot, 24, 24 + rot, '#F8FAFC', 2);
    line(p, 30, 24 + rot, 24, 24 + rot, '#CBD5E1', 2);
    for (let i = 0; i < 5; i++) {
      const ax = 8 + i * 7;
      const ay = 34 + (i % 2) * 4 + rot;
      line(p, ax, ay, ax + 3, ay - 6, '#CBD5E1', 1);
      line(p, ax + 3, ay - 6, ax + 6, ay - 2, '#94A3B8', 1);
    }
    fill(p, 20, 32 + rot, 8, 3, '#F87171');
    spark(p, 24, 2, '#F0ABFC', 3);
    if (f === 1) spark(p, 8, 10, '#67E8F9', 2);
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


