import type { UnitLineId } from '../core/types';
import { UNIT_LINE_BY_ID } from '../data/units';
import { Pix, bevel, ellipse, fill, line, orb, pixText, px, ramp, rowsEllipse, spark, type Ramp } from './pix';
import { hexShade } from './ink';

/**
 * v16 像素角色管线：48×48（棱彩 56×56）2 头身饱满 Q 版 3/4 战斗姿态。
 * 每个角色均以「大头盔/发饰 + 2×3 高光眼 + 四阶明暗 + 30%+ 标志性武装」构成，
 * ★1 基础 → ★2 肩甲 + A/B 专精部件 → ★3 金冠 + 能量披风 + 浮游阵。
 */
export function heroCanvasSize(id: UnitLineId): number {
  return id === 'pnp' || id === 'rsi' || id === 'turing' ? 56 : 48;
}

const INK = '#14121D';
const WHITE = '#FFFFFF';
const GOLD = '#FBBF24';
const GOLD_DEEP = '#B45309';

interface Palette {
  skin: Ramp;
  hair: string;
  hairHi: string;
  cloth: Ramp;
  cloth2: string;
  trim: string;
  metal: Ramp;
  accent: string;
}

const SKIN = ramp('#F2C9A0', 0.35, -0.22, -0.42);
const METAL = ramp('#8A94A8', 0.35, -0.28, -0.5);

function paletteFor(id: UnitLineId): Palette {
  const accent = UNIT_LINE_BY_ID[id]?.accent ?? '#2563EB';
  const cloth = ramp(hexShade(accent, -0.28));
  return {
    skin: SKIN,
    hair: '#2E2A3A',
    hairHi: '#4B4560',
    cloth,
    cloth2: hexShade(accent, -0.02),
    trim: hexShade(accent, 0.34),
    metal: METAL,
    accent,
  };
}

// ── 通用 Q 版部件 ─────────────────────────────────────────────

/** 大圆头 + 肤色下巴阴影。 */
function chibiSkull(p: Pix, cx: number, cy: number, r: number, pal: Palette): void {
  orb(p, cx, cy, r, r - 0.6, pal.skin, { dither: true });
  fill(p, cx - r + 2, cy + r - 2, r * 2 - 4, 1, pal.skin.lo);
  px(p, cx + r - 3, cy + 1, hexShade(pal.skin.mid, 0.35));
  px(p, cx + r - 2, cy, hexShade(pal.skin.mid, 0.2));
}

function hairCap(p: Pix, cx: number, cy: number, r: number, pal: Palette, bangs = 2): void {
  for (const row of rowsEllipse(cx, cy - 1, r + 0.7, r + 0.2)) {
    if (row.y <= cy - 2) fill(p, row.x0, row.y, row.x1 - row.x0 + 1, 1, pal.hair);
  }
  fill(p, cx - r + 1, cy - 4, r * 2 - 2, 2, pal.hair);
  fill(p, cx - r + 2, cy - 5, r * 2 - 4, 1, pal.hairHi);
  for (let i = 0; i < bangs; i++) {
    fill(p, cx - r + 2 + i * 4, cy - 2, 3, 2 + (i % 2), pal.hair);
  }
  fill(p, cx + r - 2, cy - 1, 2, 5, pal.hair);
}

/** 2×3 像素眼 + 左上高光；ey 为眼睛顶行。 */
function qEyes(p: Pix, cx: number, ey: number, gap = 5, color = INK): void {
  fill(p, cx - gap, ey, 2, 3, color);
  px(p, cx - gap, ey, WHITE);
  fill(p, cx + 1, ey, 2, 3, color);
  px(p, cx, ey, WHITE);
}

function qMouth(p: Pix, cx: number, y: number, smile = true): void {
  px(p, cx - 1, y, '#8A4A38');
  if (smile) px(p, cx, y + 1, '#8A4A38');
}

/** 躯干：四阶明暗 + 高光胸口。 */
function torso(p: Pix, cx: number, top: number, w: number, h: number, pal: Palette, belt = '#1B1F2A'): void {
  bevel(p, cx - w / 2, top, w, h, pal.cloth);
  fill(p, cx - w / 2 + 1, top + 1, w - 2, 2, pal.cloth2);
  fill(p, cx - Math.floor(w / 4), top + 3, Math.max(3, Math.floor(w / 2)), h - 4, hexShade(pal.cloth.mid, 0.05));
  fill(p, cx - w / 2, top + h - 3, w, 2, belt);
  px(p, cx - w / 2 + 1, top + 1, hexShade(pal.cloth.mid, 0.5));
}

function legs(p: Pix, cx: number, gy: number, spread: number, legH: number, pal: Palette, boot = '#1B1F2A'): void {
  fill(p, cx - spread - 2, gy - legH, 4, legH, pal.cloth.lo);
  fill(p, cx + spread - 2, gy - legH, 4, legH, pal.cloth.lo);
  fill(p, cx - spread - 3, gy - 3, 6, 3, boot);
  fill(p, cx + spread - 3, gy - 3, 6, 3, boot);
  fill(p, cx - spread - 3, gy - 3, 5, 1, '#3A4252');
  fill(p, cx + spread - 3, gy - 3, 5, 1, '#3A4252');
}

/** ★3 金冠：宽 16，五齿。 */
function goldCrown(p: Pix, cx: number, y: number): void {
  fill(p, cx - 8, y, 16, 2, GOLD_DEEP);
  fill(p, cx - 8, y + 2, 16, 1, hexShade(GOLD_DEEP, -0.2));
  for (let i = -2; i <= 2; i++) {
    const h = i === 0 ? 6 : Math.abs(i) === 1 ? 4 : 3;
    fill(p, cx + i * 3 - 1, y - h + 1, 2, h, GOLD);
    px(p, cx + i * 3 - 1, y - h + 1, '#FDE68A');
  }
  fill(p, cx - 1, y - 6, 3, 2, '#F59E0B');
  px(p, cx, y - 6, '#FFFBEB');
  px(p, cx - 5, y + 1, '#E04832');
  px(p, cx + 4, y + 1, '#67E8F9');
}

/** ★3 能量披风：两翼流光 + 金边。 */
function energyCape(p: Pix, cx: number, topY: number, accent: string, frame: number): void {
  const w = frame === 1 ? 1 : 0;
  p.ctx.save();
  p.ctx.globalAlpha = 0.9;
  for (const side of [-1, 1] as const) {
    const x0 = cx + side * 8 - (side < 0 ? 4 : 0);
    fill(p, x0, topY + 2, 4, 18 + w, hexShade(accent, -0.15));
    fill(p, x0 + side * 4 - (side < 0 ? 0 : 0), topY + 6, 3, 15 + w, hexShade(accent, 0.18));
    fill(p, x0 + side * 7, topY + 11, 2, 9, '#FDE68A');
  }
  p.ctx.restore();
}

/** ★2 肩甲：左右各一块加重金属肩垫 + 专精灯（返回肩顶 y）。 */
function shoulderPads(p: Pix, cx: number, top: number, w: number, branch: string | undefined): void {
  for (const side of [-1, 1] as const) {
    const sx = side < 0 ? cx - Math.floor(w / 2) - 5 : cx + Math.ceil(w / 2) - 1;
    fill(p, sx, top - 2, 6, 5, '#8A94A8');
    fill(p, sx, top - 2, 6, 1, '#E2E8F0');
    fill(p, sx, top + 2, 6, 1, '#4B5464');
    fill(p, sx + (side < 0 ? 0 : 5), top - 1, 1, 3, '#C8CFD9');
    px(p, sx + 2, top, '#FBBF24');
    if (branch && ((side < 0 && branch === 'A') || (side > 0 && branch === 'B'))) {
      fill(p, sx + 2, top - 4, 2, 2, branch === 'A' ? '#38BDF8' : '#C084FC');
      px(p, sx + 2, top - 4, WHITE);
    }
  }
}

/** 2 帧呼吸：返回 0/1 位移。 */
function bobOf(frame: number): number {
  return frame === 1 ? 1 : 0;
}

// ── 01 码农特工 coder ────────────────────────────────────────
function drawCoder(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const pal = paletteFor('coder');
  const bob = bobOf(frame);
  // 前弓步
  fill(p, cx - 10, gy - 12, 5, 11, '#1E3A8A');
  fill(p, cx - 11, gy - 3, 7, 3, '#141824');
  fill(p, cx + 2, gy - 11 + bob, 5, 10, '#1E3A8A');
  fill(p, cx + 1, gy - 3, 7, 3, '#141824');
  // 卫衣躯干
  torso(p, cx, gy - 27 + bob, 18, 16, pal);
  fill(p, cx - 2, gy - 25 + bob, 4, 8, '#E2E8F0');
  // 手臂横握
  fill(p, cx - 12, gy - 24 + bob, 4, 8, pal.cloth.mid);
  fill(p, cx + 8, gy - 24 + bob, 4, 8, pal.cloth.mid);
  // 头 + 反戴鸭舌帽
  const hy = gy - 36 + bob;
  chibiSkull(p, cx, hy, 7.5, pal);
  fill(p, cx - 8, hy - 7, 16, 4, '#DC2626');
  fill(p, cx - 9, hy - 4, 5, 2, '#B91C1C');
  fill(p, cx - 8, hy - 7, 16, 1, '#F87171');
  px(p, cx + 5, hy - 8, '#FCA5A5');
  hairCap(p, cx, hy - 6, 7, { ...pal, hair: '#5B21B6', hairHi: '#7C3AED' }, 1);
  // 发光黑框眼镜
  fill(p, cx - 7, hy - 1, 6, 4, '#111827');
  fill(p, cx + 1, hy - 1, 6, 4, '#111827');
  px(p, cx - 6, hy, '#67E8F9');
  px(p, cx + 1, hy, '#67E8F9');
  px(p, cx - 6, hy + 1, '#A5F3FC');
  qMouth(p, cx + 3, hy + 5, false);
  // RGB 机械键盘战刃（横贯 40px）
  const ky = gy - 22 + bob;
  bevel(p, cx - 20, ky, 40, 9, ramp('#374151', 0.35, -0.3, -0.55));
  const hues = ['#FF5C7A', '#FFC94D', '#7ED957', '#38D6C4', '#5B8CFF', '#B07CFF'];
  for (let i = 0; i < 10; i++) {
    fill(p, cx - 18 + i * 3.6, ky + 2, 2.6, 2, hues[i % hues.length]);
    fill(p, cx - 18 + i * 3.6, ky + 5, 2.6, 2, '#1F2937');
  }
  fill(p, cx - 20, ky + 8, 40, 1, '#0B1220');
  px(p, cx + 19, ky + 1, '#FCA5A5');
  // ★2：散热肩甲 + A/B 专精
  if (star >= 2) {
    shoulderPads(p, cx, gy - 27 + bob, 18, branch);
    fill(p, cx - 12, gy - 29 + bob, 3, 4, '#475569');
    fill(p, cx + 9, gy - 29 + bob, 3, 4, '#475569');
    if (branch === 'A') {
      // 双联全息绿刃
      line(p, cx - 21, ky - 6, cx - 21, ky + 2, '#34D399', 2);
      line(p, cx - 21, ky - 6, cx - 14, ky - 10, '#A7F3D0', 1);
      fill(p, cx - 23, ky - 8, 4, 2, '#38D6C4');
    } else if (branch === 'B') {
      for (let i = 0; i < 3; i++) {
        const tx = cx - 4 + i * 6;
        fill(p, tx, gy - 44 + bob - i, 5, 4, '#1E293B');
        fill(p, tx + 1, gy - 43 + bob - i, 3, 1, '#60A5FA');
      }
    } else {
      fill(p, cx - 13, ky - 4, 4, 3, '#1E293B');
    }
  }
  if (star >= 3) {
    energyCape(p, cx, gy - 38 + bob, '#2563EB', frame);
    goldCrown(p, cx, hy - 10);
    for (let i = 0; i < 4; i++) {
      const an = i * 1.6 + frame * 0.4;
      const ox = cx + Math.round(Math.cos(an) * 17);
      const oy = gy - 30 + Math.round(Math.sin(an) * 9);
      fill(p, ox - 2, oy - 2, 5, 4, '#1E293B');
      px(p, ox - 1, oy - 1, i % 2 ? '#FFC94D' : '#67E8F9');
    }
  }
}

// ── 02 防火墙重卫 firewall ───────────────────────────────────
function drawFirewall(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const bob = bobOf(frame);
  // 矮壮双腿
  fill(p, cx - 8, gy - 9, 6, 7, '#2D3442');
  fill(p, cx - 10, gy - 3, 9, 3, '#1B1F2A');
  fill(p, cx + 2, gy - 9, 6, 7, '#2D3442');
  fill(p, cx + 1, gy - 3, 9, 3, '#1B1F2A');
  // 重甲宽躯干
  bevel(p, cx - 11, gy - 24 + bob, 23, 16, ramp('#B4530A', 0.3, -0.3, -0.5));
  fill(p, cx - 9, gy - 22 + bob, 19, 3, '#F0A64B');
  fill(p, cx - 4, gy - 19 + bob, 8, 9, '#7C3A0A');
  fill(p, cx - 2, gy - 17 + bob, 4, 2, '#FBBF24');
  fill(p, cx - 9, gy - 12 + bob, 18, 2, '#1B1F2A');
  // 头部 T 字重盔
  chibiSkull(p, cx + 1, gy - 32 + bob, 7, paletteFor('firewall'));
  fill(p, cx - 6, gy - 39 + bob, 15, 4, '#3A4252');
  fill(p, cx - 6, gy - 39 + bob, 15, 1, '#C8CFD9');
  fill(p, cx - 5, gy - 36 + bob, 13, 4, '#8AD4FF');
  fill(p, cx - 1, gy - 36 + bob, 3, 4, '#3A4252');
  px(p, cx - 4, gy - 35 + bob, WHITE);
  fill(p, cx + 8, gy - 42 + bob, 2, 4, '#FBBF24');
  px(p, cx + 8, gy - 42 + bob, '#FDE68A');
  // 右手拦截电警棍
  line(p, cx + 12, gy - 22 + bob, cx + 19, gy - 30 + bob, '#8A94A8', 2);
  px(p, cx + 19, gy - 31 + bob, '#E04832');
  spark(p, cx + 20, gy - 32 + bob, '#67E8F9', 1);
  // 403 巨型防爆塔盾（占身高 80%）
  const sx = cx - 23;
  const sy = gy - 38 + bob;
  bevel(p, sx, sy, 16, 34, ramp('#1D4ED8', 0.3, -0.3, -0.5));
  fill(p, sx + 2, sy + 2, 12, 30, '#2563EB');
  fill(p, sx + 3, sy + 3, 10, 3, '#93C5FD');
  fill(p, sx + 2, sy + 8, 12, 1, '#60A5FA');
  fill(p, sx + 2, sy + 26, 12, 1, '#1E3A8A');
  pixText(p, '403', sx + 4, sy + 14, '#E0F2FE', 1);
  for (const [rx, ry] of [
    [sx + 2, sy + 2],
    [sx + 12, sy + 2],
    [sx + 2, sy + 30],
    [sx + 12, sy + 30],
  ] as const) {
    px(p, rx, ry, '#C8CFD9');
  }
  fill(p, sx + 7, sy + 21, 2, 2, '#1E3A8A');
  if (star >= 2) {
    shoulderPads(p, cx, gy - 24 + bob, 23, branch);
    if (branch === 'A') {
      // 赤红荆棘反伤刺盾
      fill(p, sx - 3, sy + 6, 3, 16, '#B91C1C');
      for (let i = 0; i < 3; i++) px(p, sx - 4, sy + 8 + i * 5, '#F87171');
      fill(p, sx + 17, sy + 5, 2, 12, '#F87171');
    } else if (branch === 'B') {
      // 圣洁天蓝零信任光翼
      fill(p, sx + 16, sy + 2, 4, 18, '#7DD3FC');
      fill(p, sx + 20, sy + 6, 3, 12, '#E0F2FE');
      fill(p, sx - 6, sy + 9, 3, 10, '#BAE6FD');
    } else {
      fill(p, sx - 3, sy + 8, 3, 12, '#38BDF8');
      fill(p, sx + 17, sy + 6, 3, 12, '#F59E0B');
    }
  }
  if (star >= 3) {
    energyCape(p, cx, gy - 34 + bob, '#C87A0A', frame);
    // 金色城墙力场
    for (let i = 0; i < 5; i++) {
      const ox = cx - 16 + i * 8;
      fill(p, ox, gy - 44 + bob, 5, 4, '#FDE68A');
      px(p, ox + 2, gy - 42 + bob, '#FFFBEB');
    }
    goldCrown(p, cx, gy - 47 + bob);
    for (let i = 0; i < 4; i++) {
      const an = i * 1.57 + frame * 0.3;
      const ox = cx + Math.round(Math.cos(an) * 19);
      const oy = gy - 28 + Math.round(Math.sin(an) * 10);
      fill(p, ox - 2, oy - 3, 5, 6, '#FDE68A');
      fill(p, ox - 1, oy - 2, 3, 4, '#C87A0A');
    }
  }
}

// ── 03 爬虫骑手 crawler ─────────────────────────────────────
function drawCrawler(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const pal = paletteFor('crawler');
  const bob = bobOf(frame);
  // 四足 / ★2 八足机械蛛
  const legsN = star >= 2 ? 8 : 4;
  const legPairs = legsN / 2;
  for (let i = 0; i < legPairs; i++) {
    const off = 5 + i * 5;
    const lift = frame === 1 && i % 2 === 0 ? 1 : 0;
    line(p, cx - off + 4, gy - 14 + bob, cx - off - 3, gy - 4 - lift, '#3F6212', 2);
    line(p, cx - off - 3, gy - 4 - lift, cx - off - 5, gy, '#1B1F2A', 2);
    line(p, cx + off - 4, gy - 14 + bob, cx + off + 3, gy - 4 - lift, '#4D7C0F', 2);
    line(p, cx + off + 3, gy - 4 - lift, cx + off + 5, gy, '#1B1F2A', 2);
  }
  // 蛛腹 + 装甲分块
  ellipse(p, cx, gy - 14 + bob, 15, 9, '#6B9E1F');
  ellipse(p, cx + 2, gy - 16 + bob, 11, 6, '#86B334');
  fill(p, cx - 12, gy - 12 + bob, 8, 3, '#4D7C0F');
  fill(p, cx + 4, gy - 12 + bob, 9, 3, '#4D7C0F');
  ellipse(p, cx + 11, gy - 14 + bob, 3, 3, '#A3E635');
  // 骑手身体（前倾）
  torso(p, cx - 2, gy - 28 + bob, 11, 11, { ...pal, cloth: ramp('#3F6212') });
  fill(p, cx - 7, gy - 24 + bob, 3, 7, '#4D7C0F');
  fill(p, cx + 6, gy - 24 + bob, 3, 7, '#4D7C0F');
  // 头 + 护目镜
  chibiSkull(p, cx - 1, gy - 33 + bob, 6.5, pal);
  hairCap(p, cx - 1, gy - 35 + bob, 6, { ...pal, hair: '#365314', hairHi: '#4D7C0F' }, 2);
  fill(p, cx - 7, gy - 34 + bob, 13, 4, '#1F2937');
  fill(p, cx - 5, gy - 33 + bob, 4, 2, '#A3E635');
  fill(p, cx + 2, gy - 33 + bob, 4, 2, '#A3E635');
  px(p, cx - 4, gy - 33 + bob, WHITE);
  // 钩索抓钩枪
  fill(p, cx + 6, gy - 27 + bob, 8, 3, '#1F2937');
  fill(p, cx + 13, gy - 28 + bob, 5, 3, '#8A94A8');
  px(p, cx + 17, gy - 28 + bob, '#A3E635');
  line(p, cx + 17, gy - 27 + bob, cx + 21, gy - 34 + bob, '#A3E635', 1);
  px(p, cx + 21, gy - 35 + bob, '#D9F99D');
  // 鞍座
  fill(p, cx - 6, gy - 19 + bob, 13, 3, '#78350F');
  fill(p, cx - 5, gy - 18 + bob, 11, 1, '#B45309');
  if (star >= 2) {
    shoulderPads(p, cx - 2, gy - 28 + bob, 11, branch);
    // 重装八足：前肢合金锯刃
    line(p, cx + 15, gy - 10 + bob, cx + 20, gy - 16, '#C8CFD9', 2);
    for (let i = 0; i < 3; i++) px(p, cx + 18 + i, gy - 14 - i, '#F87171');
    if (branch === 'A') fill(p, cx + 8, gy - 30 + bob, 4, 2, '#A3E635');
    if (branch === 'B') fill(p, cx - 10, gy - 30 + bob, 4, 2, '#67E8F9');
  }
  if (star >= 3) {
    energyCape(p, cx - 2, gy - 34 + bob, '#4D7C0F', frame);
    goldCrown(p, cx - 1, gy - 42 + bob);
    // 翠绿激光网翼
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < 3; i++) {
        line(p, cx + side * 10, gy - 22 + bob, cx + side * (16 + i * 3), gy - 30 - i * 3 + bob, '#A3E635', 1);
      }
    }
    for (let i = 0; i < 3; i++) {
      fill(p, cx - 14 + i * 14, gy - 40 + bob, 4, 3, '#D9F99D');
      px(p, cx - 12 + i * 14, gy - 39 + bob, '#365314');
    }
  }
}

// ── 04 续命咖啡师 barista ───────────────────────────────────
function drawBarista(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const pal = paletteFor('barista');
  const bob = bobOf(frame);
  legs(p, cx, gy, 4, 8, { ...pal, cloth: ramp('#7F1D1D') });
  torso(p, cx, gy - 26 + bob, 16, 15, { ...pal, cloth: ramp('#9F1239') });
  // 围裙
  fill(p, cx - 6, gy - 20 + bob, 12, 12, '#FFF7ED');
  fill(p, cx - 5, gy - 18 + bob, 10, 8, '#FBCFE8');
  fill(p, cx - 1, gy - 11 + bob, 3, 3, '#9F1239');
  // 手臂端握喷枪
  fill(p, cx - 11, gy - 24 + bob, 3, 8, '#9F1239');
  fill(p, cx + 8, gy - 24 + bob, 3, 8, '#9F1239');
  // 头 + 高耸厨师帽
  const hy = gy - 34 + bob;
  chibiSkull(p, cx, hy, 7, pal);
  hairCap(p, cx, hy - 5, 6, { ...pal, hair: '#5B21B6', hairHi: '#7C3AED' }, 2);
  fill(p, cx - 6, hy - 8, 13, 4, '#FFFBEB');
  fill(p, cx - 5, hy - 14, 11, 7, '#FCFBF8');
  fill(p, cx - 3, hy - 16, 8, 3, '#F4F2EC');
  fill(p, cx - 5, hy - 8, 11, 1, '#E7E2D6');
  px(p, cx - 2, hy - 13, '#E7E2D6');
  qEyes(p, cx, hy, 5);
  qMouth(p, cx + 2, hy + 5);
  // 黄铜浓缩锅炉包（背后冒蒸汽）
  fill(p, cx - 14, gy - 29 + bob, 8, 13, '#C87A0A');
  fill(p, cx - 13, gy - 28 + bob, 6, 3, '#FDE68A');
  fill(p, cx - 11, gy - 23 + bob, 2, 5, '#8A5307');
  px(p, cx - 12, gy - 31 + bob, '#FFFFFF');
  px(p, cx - 10, gy - 33 + bob, frame === 1 ? '#FFFFFF' : '#E0F2FE');
  // 高压拉花喷枪 + 冰美式泡沫
  const gx = cx + 8;
  const gyy = gy - 22 + bob;
  bevel(p, gx, gyy, 9, 5, ramp('#C8CFD9'));
  fill(p, gx + 7, gyy - 1, 4, 2, '#8A94A8');
  fill(p, gx + 10, gyy - 5, 2, 5, '#F4EEE2');
  for (let i = 0; i < 5; i++) {
    px(p, gx + 9 + (i % 3), gyy - 7 - i * 2 + (frame === 1 ? 1 : 0), i % 2 ? '#FFF7ED' : '#E0F2FE');
  }
  fill(p, gx + 1, gyy + 1, 4, 2, '#8B5E3C');
  if (star >= 2) {
    shoulderPads(p, cx, gy - 26 + bob, 16, branch);
    // 双联黄铜蒸汽涡轮罐
    fill(p, cx - 15, gy - 34 + bob, 5, 16, '#B45309');
    fill(p, cx + 11, gy - 32 + bob, 5, 14, '#C87A0A');
    fill(p, cx - 14, gy - 33 + bob, 3, 2, '#FDE68A');
    fill(p, cx + 12, gy - 31 + bob, 3, 2, '#FDE68A');
    px(p, cx - 14, gy - 36 + bob, frame === 1 ? '#FFFFFF' : '#E0F2FE');
    px(p, cx + 13, gy - 35 + bob, frame === 1 ? '#FFFFFF' : '#E0F2FE');
    if (branch === 'A') fill(p, gx + 11, gyy - 3, 3, 3, '#38BDF8');
    if (branch === 'B') fill(p, gx + 11, gyy - 3, 3, 3, '#C084FC');
  }
  if (star >= 3) {
    energyCape(p, cx, gy - 34 + bob, '#BE185D', frame);
    goldCrown(p, cx, hy - 17);
    for (const side of [-1, 1] as const) {
      const cxp = cx + side * 18;
      fill(p, cxp - 3, gy - 34 + bob, 6, 2, '#FBBF24');
      fill(p, cxp - 2, gy - 38 + bob, 4, 6, '#FFF7ED');
      fill(p, cxp - 1, gy - 40 + bob, 2, 2, '#8B5E3C');
      px(p, cxp - 1, gy - 41 + bob, frame === 1 ? '#FFFFFF' : '#E0F2FE');
    }
  }
}

// ── 05 正则狙击手 regex ─────────────────────────────────────
function drawRegex(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const pal = paletteFor('regex');
  const bob = bobOf(frame);
  // 半蹲双腿 + 长下摆
  fill(p, cx - 7, gy - 10, 4, 8, '#134E4A');
  fill(p, cx + 3, gy - 12, 4, 10, '#134E4A');
  fill(p, cx - 9, gy - 3, 6, 3, '#0F172A');
  fill(p, cx + 2, gy - 3, 7, 3, '#0F172A');
  torso(p, cx + 1, gy - 26 + bob, 14, 16, { ...pal, cloth: ramp('#0F766E') });
  // 风衣长摆
  fill(p, cx - 8, gy - 12 + bob, 18, 8, '#115E59');
  fill(p, cx - 7, gy - 6 + bob, 3, 5, '#134E4A');
  fill(p, cx + 5, gy - 5 + bob, 3, 4, '#134E4A');
  fill(p, cx - 5, gy - 23 + bob, 11, 2, '#2DD4BF');
  // 头 + 战术目镜
  const hy = gy - 33 + bob;
  chibiSkull(p, cx + 1, hy, 7, pal);
  hairCap(p, cx + 1, hy - 1, 7, { ...pal, hair: '#1F2937', hairHi: '#374151' }, 2);
  fill(p, cx - 6, hy - 1, 13, 4, '#0F172A');
  fill(p, cx + 1, hy, 5, 3, '#0F172A');
  fill(p, cx + 2, hy, 3, 2, '#67E8F9');
  px(p, cx + 2, hy, WHITE);
  px(p, cx + 7, hy + 1, '#2DD4BF');
  qMouth(p, cx + 3, hy + 5, false);
  // 斜架超长导轨激光狙击枪（贯穿对角线）
  const g0x = cx - 20;
  const g0y = gy - 6 + bob;
  const g1x = cx + 21;
  const g1y = gy - 30 + bob;
  line(p, g0x, g0y, g1x, g1y, '#0B1220', 4);
  line(p, g0x, g0y, g1x, g1y, '#475569', 2);
  line(p, g0x + 5, g0y - 2, g1x - 2, g1y + 2, '#67E8F9', 1);
  fill(p, g0x - 2, g0y - 1, 7, 4, '#1F2937');
  fill(p, g1x - 3, g1y - 2, 6, 3, '#0D9488');
  px(p, g1x + 2, g1y - 1, '#99F6E4');
  px(p, g1x + 4, g1y - 2, '#67E8F9');
  line(p, cx + 8, gy - 14 + bob, cx + 11, gy - 2, '#1F2937', 1);
  // 高领
  fill(p, cx - 5, gy - 27 + bob, 12, 2, '#134E4A');
  if (star >= 2) {
    shoulderPads(p, cx + 1, gy - 26 + bob, 14, branch);
    // 合金单肩盾 + 红外指示器
    fill(p, cx - 12, gy - 27 + bob, 5, 5, '#94A3B8');
    fill(p, cx - 12, gy - 27 + bob, 5, 1, '#E2E8F0');
    px(p, cx + 8, g1y + 1, '#F87171');
    if (branch === 'A') {
      fill(p, g1x - 1, g1y - 4, 4, 4, '#F59E0B');
      fill(p, g1x + 2, g1y - 3, 3, 2, '#FDE68A');
    } else if (branch === 'B') {
      line(p, g1x, g1y - 3, g1x + 4, g1y - 7, '#F87171', 2);
      px(p, g1x + 4, g1y - 8, '#FCA5A5');
    } else {
      fill(p, cx - 13, gy - 22 + bob, 3, 9, '#F59E0B');
    }
  }
  if (star >= 3) {
    energyCape(p, cx + 1, gy - 34 + bob, '#0D9488', frame);
    goldCrown(p, cx + 1, hy - 9);
    // 3 枚菱形瞄准增幅棱镜
    for (let i = 0; i < 3; i++) {
      const ox = cx + 15 + i * 3;
      const oy = gy - 42 + i * 5 + bob + (frame === 1 ? 1 : 0);
      fill(p, ox, oy, 5, 2, '#99F6E4');
      fill(p, ox + 1, oy + 2, 3, 1, '#67E8F9');
      px(p, ox + 2, oy + 3, '#E0F2FE');
    }
  }
}

// ── 06 后台守护灵 daemon ───────────────────────────────────
function drawDaemon(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const bob = bobOf(frame);
  // 幽灵尾焰（无腿）
  for (let i = 0; i < 4; i++) {
    const wx = cx - 9 + i * 6;
    const wh = 5 + (i % 2) * 3 + (frame === 1 ? 1 : 0);
    fill(p, wx, gy - 2 - wh, 4, wh, i % 2 ? '#115E59' : '#134E4A');
    px(p, wx + 1, gy - 3 - wh, '#5EEAD4');
    px(p, wx + 2, gy - 1, '#2DD4BF');
  }
  // 飘逸斗篷主体
  bevel(p, cx - 11, gy - 26 + bob, 22, 20, ramp('#0F4F4A', 0.22, -0.3, -0.5));
  fill(p, cx - 9, gy - 24 + bob, 18, 4, '#115E59');
  fill(p, cx - 6, gy - 18 + bob, 12, 10, '#0B3B38');
  // 兜帽
  const hy = gy - 33 + bob;
  ellipse(p, cx, hy, 10, 9, '#134E4A');
  ellipse(p, cx, hy + 1, 7.5, 7, '#0B2E2B');
  fill(p, cx - 8, hy - 8, 16, 4, '#115E59');
  fill(p, cx - 9, hy - 4, 3, 9, '#115E59');
  fill(p, cx + 6, hy - 4, 3, 9, '#115E59');
  // 青白锐眼
  fill(p, cx - 6, hy - 1, 3, 2, '#5EEAD4');
  fill(p, cx + 2, hy - 1, 3, 2, '#5EEAD4');
  px(p, cx - 6, hy - 1, WHITE);
  px(p, cx + 2, hy - 1, WHITE);
  fill(p, cx - 8, hy + 5, 15, 2, '#0B3B38');
  // 反握双弯刃
  line(p, cx - 15, gy - 18 + bob, cx - 20, gy - 8, '#A7F3D0', 2);
  line(p, cx - 20, gy - 9, cx - 16, gy - 6, '#5EEAD4', 1);
  line(p, cx + 14, gy - 18 + bob, cx + 20, gy - 9, '#A7F3D0', 2);
  line(p, cx + 20, gy - 10, cx + 16, gy - 6, '#5EEAD4', 1);
  fill(p, cx - 16, gy - 19 + bob, 3, 3, '#0F172A');
  fill(p, cx + 13, gy - 19 + bob, 3, 3, '#0F172A');
  if (star >= 2) {
    // 毒火/暗影刃光 + 十字刺客飘带
    fill(p, cx - 20, gy - 20 + bob, 2, 6, branch === 'A' ? '#A3E635' : '#C084FC');
    fill(p, cx + 19, gy - 20 + bob, 2, 6, branch === 'A' ? '#A3E635' : '#C084FC');
    fill(p, cx - 10, gy - 27 + bob, 7, 2, '#0F766E');
    fill(p, cx + 3, gy - 27 + bob, 7, 2, '#0F766E');
    shoulderPads(p, cx, gy - 25 + bob, 22, branch);
  }
  if (star >= 3) {
    energyCape(p, cx, gy - 32 + bob, '#0F766E', frame);
    // 暗金死神圆环
    for (let i = 0; i < 10; i++) {
      const an = (i / 10) * Math.PI * 2 + frame * 0.35;
      px(p, cx + Math.round(Math.cos(an) * 16), gy - 30 + Math.round(Math.sin(an) * 13), i % 2 ? '#FDE68A' : '#C87A0A');
    }
    goldCrown(p, cx, hy - 12);
    for (let i = 0; i < 4; i++) {
      const an = i * 1.7 + frame * 0.5;
      const ox = cx + Math.round(Math.cos(an) * 18);
      const oy = gy - 24 + Math.round(Math.sin(an) * 10);
      fill(p, ox - 1, oy - 3, 2, 7, '#A7F3D0');
      px(p, ox, oy - 3, WHITE);
    }
  }
}

// ── 07 Docker 容器鲸 docker ─────────────────────────────────
function drawDocker(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const bob = bobOf(frame);
  const blue = ramp('#1D4ED8', 0.3, -0.28, -0.5);
  // 尾鳍
  fill(p, cx - 23, gy - 20 + bob, 7, 4, '#3B82F6');
  fill(p, cx - 26, gy - 26 + bob, 6, 6, '#2563EB');
  fill(p, cx - 24, gy - 24 + bob, 3, 3, '#93C5FD');
  fill(p, cx - 26, gy - 15 + bob, 5, 4, '#1E40AF');
  // 蓝鲸机体
  orb(p, cx, gy - 13 + bob, 20, 12, blue, { dither: true });
  fill(p, cx - 16, gy - 8 + bob, 30, 5, '#1E40AF');
  // 鲸首装甲 + 眼
  ellipse(p, cx + 13, gy - 18 + bob, 9, 7, '#3B82F6');
  fill(p, cx + 9, gy - 16 + bob, 10, 3, '#60A5FA');
  fill(p, cx + 16, gy - 19 + bob, 4, 4, '#FFFFFF');
  fill(p, cx + 17, gy - 18 + bob, 2, 3, '#0F172A');
  px(p, cx + 17, gy - 18 + bob, WHITE);
  fill(p, cx + 18, gy - 12 + bob, 6, 2, '#93C5FD');
  fill(p, cx + 20, gy - 10 + bob, 3, 2, '#1E3A8A');
  // 装甲铆钉
  for (let i = 0; i < 4; i++) px(p, cx - 12 + i * 7, gy - 18 + bob, '#93C5FD');
  // 腹部推进鳍/足
  fill(p, cx - 9, gy - 2, 6, 3, '#1E40AF');
  fill(p, cx + 5, gy - 2, 6, 3, '#1E40AF');
  // 集装箱（竖条纹）
  const cTop = star >= 2 ? gy - 38 + bob : gy - 34 + bob;
  const cH = star >= 2 ? 15 : 12;
  bevel(p, cx - 11, cTop, 22, cH, ramp('#1E3A8A', 0.3, -0.3, -0.5));
  fill(p, cx - 9, cTop + 2, 18, cH - 4, '#1D4ED8');
  for (let i = 0; i < 5; i++) fill(p, cx - 8 + i * 4, cTop + 3, 1, cH - 6, '#60A5FA');
  fill(p, cx - 9, cTop + 1, 18, 1, '#93C5FD');
  px(p, cx + 9, cTop + 2, '#FBBF24');
  if (star >= 2) {
    // 双层交错蓝金集装箱堡垒
    bevel(p, cx - 6, cTop - 10, 16, 9, ramp('#B45309', 0.3, -0.3, -0.5));
    fill(p, cx - 4, cTop - 8, 12, 5, '#C87A0A');
    for (let i = 0; i < 4; i++) fill(p, cx - 3 + i * 3, cTop - 7, 1, 4, '#FDE68A');
    // 鲸鳍推进喷口
    fill(p, cx - 22, gy - 12 + bob, 4, 6, '#C8CFD9');
    px(p, cx - 23, gy - 10 + bob, frame === 1 ? '#67E8F9' : '#93C5FD');
    fill(p, cx + 20, gy - 9 + bob, 4, 5, '#C8CFD9');
    px(p, cx + 21, gy - 7 + bob, frame === 1 ? '#67E8F9' : '#93C5FD');
    if (branch === 'A') fill(p, cx - 13, cTop + 3, 3, 4, '#F87171');
    if (branch === 'B') fill(p, cx + 12, cTop + 3, 3, 4, '#A3E635');
  }
  if (star >= 3) {
    energyCape(p, cx, cTop - 12, '#1D4ED8', frame);
    goldCrown(p, cx + 12, gy - 27 + bob);
    // 天蓝力场罩
    p.ctx.save();
    p.ctx.globalAlpha = 0.22;
    ellipse(p, cx - 1, gy - 22 + bob, 24, 20, '#7DD3FC');
    p.ctx.restore();
    for (let i = 0; i < 7; i++) {
      const an = i * 0.9 + frame * 0.4;
      px(p, cx + Math.round(Math.cos(an) * 22), gy - 22 + Math.round(Math.sin(an) * 16), i % 2 ? '#93C5FD' : '#BFDBFE');
    }
    for (let i = 0; i < 3; i++) fill(p, cx - 8 + i * 8, cTop - 14, 4, 3, '#BFDBFE');
  }
}

// ── 08 Git 时光仲裁者 git ───────────────────────────────────
function drawGit(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const pal = paletteFor('git');
  const bob = bobOf(frame);
  legs(p, cx, gy, 4, 9, { ...pal, cloth: ramp('#78350F') });
  // 长摆时计风衣
  torso(p, cx, gy - 27 + bob, 16, 16, { ...pal, cloth: ramp('#92400E') });
  fill(p, cx - 9, gy - 12 + bob, 19, 9, '#78350F');
  fill(p, cx - 8, gy - 11 + bob, 3, 7, '#92400E');
  fill(p, cx + 6, gy - 10 + bob, 3, 6, '#92400E');
  fill(p, cx - 5, gy - 24 + bob, 11, 2, '#F59E0B');
  // 头
  const hy = gy - 33 + bob;
  chibiSkull(p, cx, hy, 7, pal);
  hairCap(p, cx, hy - 1, 6.5, { ...pal, hair: '#451A03', hairHi: '#78350F' }, 2);
  qEyes(p, cx, hy, 5);
  qMouth(p, cx + 2, hy + 5);
  // 复古齿轮礼帽
  fill(p, cx - 9, hy - 8, 18, 3, '#451A03');
  fill(p, cx - 6, hy - 13, 12, 6, '#292524');
  fill(p, cx - 5, hy - 13, 10, 1, '#57534E');
  for (let i = 0; i < 6; i++) {
    const an = (i / 6) * Math.PI * 2 + frame * 0.3;
    px(p, cx + Math.round(Math.cos(an) * 7), hy - 10 + Math.round(Math.sin(an) * 4), '#A8A29E');
  }
  fill(p, cx - 2, hy - 11, 4, 4, GOLD);
  px(p, cx - 1, hy - 10, '#FFFBEB');
  // 左手黄金分支罗盘
  ellipse(p, cx - 13, gy - 18 + bob, 5, 5, '#B45309');
  ellipse(p, cx - 13, gy - 18 + bob, 4, 4, '#FDE68A');
  px(p, cx - 13, gy - 21 + bob, '#92400E');
  line(p, cx - 13, gy - 18 + bob, cx - 11, gy - 16 + bob, '#92400E', 1);
  // 双分叉时间指针权杖
  const st0x = cx + 14;
  const st0y = gy - 8 + bob;
  const st1x = cx + 17;
  const st1y = gy - 34 + bob;
  line(p, st0x, st0y, st1x, st1y, '#B45309', 2);
  line(p, st1x, st1y, st1x - 5, st1y - 5, '#F59E0B', 2);
  line(p, st1x, st1y, st1x + 4, st1y - 6, '#34D399', 2);
  px(p, st1x - 5, st1y - 5, '#BBF7D0');
  px(p, st1x + 4, st1y - 6, '#86EFAC');
  fill(p, st1x - 1, st1y - 2, 4, 3, '#FDE68A');
  if (star >= 2) {
    shoulderPads(p, cx, gy - 27 + bob, 16, branch);
    // 绿金 Git 分支树全息线图
    const bx = cx - 2;
    const by = gy - 42 + bob;
    line(p, bx, by + 6, bx, by - 2, '#34D399', 1);
    px(p, bx, by + 6, '#FDE68A');
    line(p, bx, by + 2, bx - 9, by - 2, branch === 'A' ? '#7DD3FC' : '#34D399', 1);
    line(p, bx, by + 2, bx + 8, by - 4, branch === 'A' ? '#7DD3FC' : '#34D399', 1);
    px(p, bx - 9, by - 2, '#FDE68A');
    px(p, bx + 8, by - 4, '#FDE68A');
  }
  if (star >= 3) {
    energyCape(p, cx, gy - 34 + bob, '#F59E0B', frame);
    goldCrown(p, cx, hy - 14);
    // 罗马刻度金色时钟轮盘
    for (let i = 0; i < 12; i++) {
      const an = (i / 12) * Math.PI * 2 + frame * 0.15;
      px(p, cx + Math.round(Math.cos(an) * 19), gy - 28 + Math.round(Math.sin(an) * 17), i % 3 === 0 ? '#FDE68A' : '#C87A0A');
    }
    fill(p, cx - 1, gy - 29 + bob, 2, 6, '#FDE68A');
    fill(p, cx - 1, gy - 29 + bob, 5, 2, '#FDE68A');
  }
}

// ── 09 RAG 向量学者 rag ─────────────────────────────────────
function drawRag(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const pal = paletteFor('rag');
  const bob = bobOf(frame);
  const fy = frame === 1 ? -2 : 0;
  // 悬浮长袍（不落地）
  bevel(p, cx - 9, gy - 26 + bob + fy, 18, 18, ramp('#4C1D95', 0.28, -0.3, -0.5));
  fill(p, cx - 7, gy - 24 + bob + fy, 14, 3, '#7C3AED');
  fill(p, cx - 6, gy - 16 + bob + fy, 12, 5, '#3B0764');
  for (let i = 0; i < 3; i++) fill(p, cx - 7 + i * 5, gy - 11 + bob + fy, 4, 3, '#4C1D95');
  px(p, cx - 6, gy - 9, '#C4B5FD');
  px(p, cx + 2, gy - 9, '#C4B5FD');
  // 金之星象镶边
  for (let i = 0; i < 4; i++) px(p, cx - 6 + i * 4, gy - 20 + bob + fy, '#FDE68A');
  // 头 + 宽檐博士帽
  const hy = gy - 34 + bob + fy;
  chibiSkull(p, cx, hy, 7, pal);
  hairCap(p, cx, hy - 2, 6.5, { ...pal, hair: '#3B0764', hairHi: '#4C1D95' }, 2);
  fill(p, cx - 11, hy - 6, 22, 3, '#2E1065');
  fill(p, cx - 8, hy - 11, 16, 6, '#3B0764');
  fill(p, cx - 7, hy - 11, 14, 1, '#7C3AED');
  fill(p, cx - 2, hy - 12, 5, 2, '#7C3AED');
  fill(p, cx - 2, hy - 10, 4, 1, '#FDE68A');
  qEyes(p, cx, hy, 5, '#14121D');
  qMouth(p, cx + 2, hy + 5);
  // 多面体向量水晶
  const vx = cx + 15;
  const vy = gy - 20 + bob + fy;
  fill(p, vx, vy - 5, 6, 8, '#A78BFA');
  fill(p, vx + 1, vy - 4, 4, 6, '#C4B5FD');
  fill(p, vx + 2, vy - 3, 2, 4, '#F5F3FF');
  px(p, vx + 1, vy - 6, '#E9D5FF');
  line(p, vx + 3, vy - 5, vx + 3, vy + 2, '#7C3AED', 1);
  // 伴飞古籍
  const bx = cx - 19;
  const by = gy - 26 + bob + (frame === 1 ? -1 : 0);
  bevel(p, bx, by, 12, 9, ramp('#FFF7ED'));
  fill(p, bx + 6, by, 1, 9, '#7C3AED');
  fill(p, bx + 2, by + 2, 3, 1, '#A78BFA');
  fill(p, bx + 8, by + 2, 3, 1, '#A78BFA');
  fill(p, bx + 2, by + 5, 3, 1, '#C4B5FD');
  if (star >= 2) {
    shoulderPads(p, cx, gy - 26 + bob + fy, 18, branch);
    // 环绕书页增至 3 册
    for (let i = 0; i < 3; i++) {
      const ox = cx - 18 + (i % 2) * 26;
      const oy = gy - 36 + i * 6 + bob + (frame === 1 ? 1 : 0);
      fill(p, ox, oy, 5, 4, i % 2 ? '#E9D5FF' : '#F5F3FF');
      fill(p, ox + 2, oy, 1, 4, '#7C3AED');
    }
    if (branch === 'A') fill(p, cx + 11, gy - 28 + bob, 3, 3, '#FBBF24');
    if (branch === 'B') fill(p, cx - 12, gy - 28 + bob, 3, 3, '#67E8F9');
  }
  if (star >= 3) {
    energyCape(p, cx, gy - 34 + bob + fy, '#7C3AED', frame);
    goldCrown(p, cx, hy - 13);
    // 紫色星云 + 三颗陨星核
    p.ctx.save();
    p.ctx.globalAlpha = 0.2;
    ellipse(p, cx, gy - 26 + bob, 21, 16, '#A78BFA');
    p.ctx.restore();
    for (let i = 0; i < 3; i++) {
      const an = i * 2.1 + frame * 0.4;
      const ox = cx + Math.round(Math.cos(an) * 17);
      const oy = gy - 30 + Math.round(Math.sin(an) * 11);
      fill(p, ox - 2, oy - 2, 5, 5, '#C084FC');
      px(p, ox, oy, '#F5F3FF');
    }
  }
}

// ── 10 沙盒炼金师 sandbox ───────────────────────────────────
function drawSandbox(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const pal = paletteFor('sandbox');
  const bob = bobOf(frame);
  legs(p, cx, gy, 4, 8, { ...pal, cloth: ramp('#365314') });
  torso(p, cx, gy - 26 + bob, 16, 15, { ...pal, cloth: ramp('#4D7C0F') });
  // 橡胶重围裙
  fill(p, cx - 6, gy - 20 + bob, 12, 12, '#1F2937');
  fill(p, cx - 5, gy - 18 + bob, 10, 3, '#374151');
  fill(p, cx - 1, gy - 12 + bob, 3, 3, '#84CC16');
  // 手臂托举烧瓶
  fill(p, cx - 11, gy - 24 + bob, 3, 9, '#4D7C0F');
  fill(p, cx + 8, gy - 24 + bob, 3, 9, '#4D7C0F');
  // 头 + 防化护目镜 + 荧光绿防毒面罩
  const hy = gy - 34 + bob;
  chibiSkull(p, cx, hy, 7, pal);
  hairCap(p, cx, hy - 2, 6.5, { ...pal, hair: '#1A2E05', hairHi: '#365314' }, 2);
  fill(p, cx - 8, hy - 2, 16, 5, '#1F2937');
  fill(p, cx - 6, hy - 1, 5, 3, '#84CC16');
  fill(p, cx + 1, hy - 1, 5, 3, '#84CC16');
  px(p, cx - 6, hy - 1, WHITE);
  px(p, cx + 1, hy - 1, WHITE);
  // 呼吸面罩
  fill(p, cx - 4, hy + 4, 9, 4, '#374151');
  fill(p, cx - 3, hy + 5, 7, 2, '#84CC16');
  fill(p, cx - 6, hy + 5, 2, 3, '#6B7280');
  fill(p, cx + 6, hy + 5, 2, 3, '#6B7280');
  // 巨型玻璃烧瓶
  const fx = cx + 8;
  const fy = gy - 18 + bob;
  fill(p, fx + 1, fy - 2, 2, 4, '#D9F99D');
  fill(p, fx - 2, fy + 2, 8, 8, '#ECFCCB');
  fill(p, fx - 1, fy + 4, 6, 5, '#84CC16');
  fill(p, fx, fy + 5, 4, 3, '#4D7C0F');
  fill(p, fx - 1, fy + 8, 6, 1, '#BEF264');
  px(p, fx + 3, fy + 3, WHITE);
  // 气泡
  for (let i = 0; i < 3; i++) {
    px(p, fx - 1 + (i % 2) * 3, fy - 3 - i * 2 - (frame === 1 ? 1 : 0), i % 2 ? '#BEF264' : '#ECFCCB');
  }
  if (star >= 2) {
    shoulderPads(p, cx, gy - 26 + bob, 16, branch);
    // 背部双联反应蒸馏管
    fill(p, cx - 15, gy - 32 + bob, 4, 15, '#A3E635');
    fill(p, cx + 11, gy - 30 + bob, 4, 13, '#84CC16');
    fill(p, cx - 14, gy - 30 + bob, 2, 4, '#ECFCCB');
    fill(p, cx + 12, gy - 28 + bob, 2, 4, '#ECFCCB');
    px(p, cx - 14, gy - 34 + bob, frame === 1 ? '#D9F99D' : '#ECFCCB');
    // 三口瓶
    fill(p, fx - 3, fy + 1, 3, 2, '#D9F99D');
    fill(p, fx + 4, fy + 1, 3, 2, '#D9F99D');
    if (branch === 'A') fill(p, fx + 2, fy - 4, 3, 2, '#F97316');
    if (branch === 'B') fill(p, fx + 2, fy - 4, 3, 2, '#38BDF8');
  }
  if (star >= 3) {
    energyCape(p, cx, gy - 34 + bob, '#65A30D', frame);
    goldCrown(p, cx, hy - 9);
    for (let i = 0; i < 3; i++) {
      const an = i * 2.1 + frame * 0.5;
      const ox = cx + Math.round(Math.cos(an) * 17);
      const oy = gy - 26 + Math.round(Math.sin(an) * 10);
      fill(p, ox - 2, oy - 3, 5, 6, '#BEF264');
      fill(p, ox - 1, oy - 1, 3, 3, '#4D7C0F');
    }
    for (let i = 0; i < 5; i++) px(p, cx - 12 + i * 6, gy - 3, '#84CC16');
  }
}

// ── 11 负载均衡舞者 balancer ────────────────────────────────
function drawBalancer(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const pal = paletteFor('balancer');
  const bob = bobOf(frame);
  const fy = frame === 1 ? -1 : 0;
  // 单足轻点 + 羽衣
  fill(p, cx - 2, gy - 8, 3, 6, '#0E7490');
  fill(p, cx - 5, gy - 3, 9, 3, '#155E75');
  bevel(p, cx - 9, gy - 26 + bob + fy, 18, 15, ramp('#0E7490', 0.3, -0.3, -0.5));
  fill(p, cx - 7, gy - 24 + bob + fy, 14, 3, '#22D3EE');
  // 羽衣层叠
  for (let i = 0; i < 3; i++) {
    fill(p, cx - 9 - i, gy - 14 + i * 3 + bob + fy, 18 + i * 2, 3, i % 2 ? '#67E8F9' : '#A5F3FC');
  }
  // 头
  const hy = gy - 33 + bob + fy;
  chibiSkull(p, cx, hy, 7, pal);
  hairCap(p, cx, hy - 1, 6.5, { ...pal, hair: '#083344', hairHi: '#155E75' }, 2);
  fill(p, cx - 7, hy - 6, 5, 3, '#67E8F9');
  fill(p, cx + 4, hy - 6, 4, 3, '#A5F3FC');
  qEyes(p, cx, hy, 5);
  qMouth(p, cx + 2, hy + 5);
  // Nginx 对称天平横梁
  const beamY = hy - 5;
  fill(p, cx - 17, beamY, 34, 2, '#FDE68A');
  fill(p, cx - 17, beamY, 34, 1, '#FFFBEB');
  fill(p, cx - 1, beamY + 2, 2, 6, '#E0F2FE');
  line(p, cx - 15, beamY + 2, cx - 17, beamY + 9, '#94A3B8', 1);
  line(p, cx + 13, beamY + 2, cx + 15, beamY + 9, '#94A3B8', 1);
  fill(p, cx - 20, beamY + 9, 7, 2, '#FBBF24');
  fill(p, cx + 12, beamY + 9, 7, 2, '#38BDF8');
  px(p, cx - 19, beamY + 9, '#FFFBEB');
  px(p, cx + 13, beamY + 9, '#E0F2FE');
  if (star >= 2) {
    shoulderPads(p, cx, gy - 26 + bob + fy, 18, branch);
    // 青金双向数据流圆环
    for (let i = 0; i < 10; i++) {
      const an = (i / 10) * Math.PI * 2 + frame * 0.35;
      px(p, cx + Math.round(Math.cos(an) * 15), gy - 20 + Math.round(Math.sin(an) * 9), i % 2 ? '#FDE68A' : '#67E8F9');
    }
    if (branch === 'A') fill(p, cx - 20, beamY + 6, 3, 3, '#7DD3FC');
    if (branch === 'B') fill(p, cx + 17, beamY + 6, 3, 3, '#F472B6');
  }
  if (star >= 3) {
    energyCape(p, cx, gy - 34 + bob + fy, '#0891B2', frame);
    goldCrown(p, cx, hy - 10);
    // 六枚均衡棱镜扇形翼阵
    for (let i = 0; i < 6; i++) {
      const an = Math.PI + (i / 5) * Math.PI;
      const ox = cx + Math.round(Math.cos(an) * 19);
      const oy = gy - 30 + Math.round(Math.sin(an) * 12);
      fill(p, ox - 1, oy - 3, 3, 6, i % 2 ? '#A5F3FC' : '#FDE68A');
      px(p, ox, oy - 3, WHITE);
    }
  }
}

// ── 12 MCP 母舰架构师 mcp ───────────────────────────────────
function drawMcp(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const pal = paletteFor('mcp');
  const bob = bobOf(frame);
  legs(p, cx, gy, 5, 9, { ...pal, cloth: ramp('#78350F') });
  torso(p, cx, gy - 27 + bob, 19, 16, { ...pal, cloth: ramp('#92400E') });
  // 厚重外骨骼胸甲
  bevel(p, cx - 8, gy - 24 + bob, 16, 11, ramp('#57534E', 0.3, -0.3, -0.5));
  fill(p, cx - 6, gy - 22 + bob, 12, 2, '#A8A29E');
  fill(p, cx - 1, gy - 20 + bob, 3, 5, '#FBBF24');
  // 肩部重甲
  fill(p, cx - 15, gy - 28 + bob, 6, 6, '#78716C');
  fill(p, cx + 9, gy - 28 + bob, 6, 6, '#78716C');
  fill(p, cx - 15, gy - 28 + bob, 6, 1, '#D6D3D1');
  fill(p, cx + 9, gy - 28 + bob, 6, 1, '#D6D3D1');
  // 头 + 指挥盔
  const hy = gy - 34 + bob;
  chibiSkull(p, cx, hy, 7, pal);
  fill(p, cx - 7, hy - 7, 15, 5, '#44403C');
  fill(p, cx - 7, hy - 7, 15, 1, '#A8A29E');
  fill(p, cx - 5, hy - 3, 12, 2, '#FBBF24');
  fill(p, cx - 3, hy - 2, 4, 2, '#1C1917');
  qMouth(p, cx + 2, hy + 5, false);
  // 背部双联无人机母舰发射甲板
  const deckY = gy - 41 + bob;
  bevel(p, cx - 17, deckY, 34, 6, ramp('#78716C', 0.3, -0.3, -0.5));
  fill(p, cx - 15, deckY + 2, 30, 1, '#FBBF24');
  for (let i = 0; i < 5; i++) px(p, cx - 12 + i * 6, deckY + 4, '#67E8F9');
  // 全息信标
  line(p, cx + 15, deckY + 6, cx + 15, deckY + 13, '#A8A29E', 1);
  fill(p, cx + 13, deckY + 13, 5, 4, '#67E8F9');
  px(p, cx + 14, deckY + 14, WHITE);
  p.ctx.save();
  p.ctx.globalAlpha = 0.3;
  fill(p, cx + 12, deckY + 11, 7, 2, '#67E8F9');
  p.ctx.restore();
  if (star >= 2) {
    // 三联金色机库 + 肩头自律小机甲
    bevel(p, cx - 12, deckY - 9, 13, 8, ramp('#B45309', 0.3, -0.3, -0.5));
    fill(p, cx - 10, deckY - 7, 9, 2, '#FDE68A');
    fill(p, cx - 10, deckY - 4, 3, 2, '#1C1917');
    fill(p, cx - 5, deckY - 4, 3, 2, '#1C1917');
    px(p, cx - 9, deckY - 8, frame === 1 ? '#67E8F9' : '#FBBF24');
    fill(p, cx + 12, gy - 34 + bob, 5, 5, '#C8CFD9');
    px(p, cx + 13, gy - 33 + bob, '#F87171');
    if (branch === 'A') px(p, cx + 15, deckY + 2, '#F97316');
    if (branch === 'B') px(p, cx + 15, deckY + 2, '#FBBF24');
  }
  if (star >= 3) {
    energyCape(p, cx, gy - 40 + bob, '#B45309', frame);
    goldCrown(p, cx, hy - 10);
    // 橙金指挥官光翼 + 4 架激光浮游炮
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < 3; i++) {
        line(p, cx + side * 10, gy - 26 + bob, cx + side * (16 + i * 3), gy - 34 - i * 3 + bob, '#FDE68A', 1);
      }
    }
    for (let i = 0; i < 4; i++) {
      const an = i * 1.57 + frame * 0.4;
      const ox = cx + Math.round(Math.cos(an) * 20);
      const oy = gy - 26 + Math.round(Math.sin(an) * 11);
      fill(p, ox - 2, oy - 2, 5, 4, '#FDE68A');
      px(p, ox, oy + 2, '#F97316');
    }
  }
}

// ── 13 CUDA 矩阵魔导 cuda ───────────────────────────────────
function drawCuda(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const pal = paletteFor('cuda');
  const bob = bobOf(frame);
  const fy = frame === 1 ? -1 : 0;
  // 魔导长袍（悬浮）
  bevel(p, cx - 10, gy - 27 + bob + fy, 20, 20, ramp('#14532D', 0.28, -0.3, -0.5));
  fill(p, cx - 8, gy - 25 + bob + fy, 16, 3, '#15803D');
  fill(p, cx - 6, gy - 18 + bob + fy, 12, 9, '#052E16');
  for (let i = 0; i < 6; i++) px(p, cx - 6 + (i % 3) * 5, gy - 16 + Math.floor(i / 3) * 4 + bob, '#4ADE80');
  fill(p, cx - 7, gy - 9 + bob + fy, 4, 4, '#166534');
  fill(p, cx + 3, gy - 9 + bob + fy, 4, 4, '#166534');
  // 头
  const hy = gy - 34 + bob + fy;
  chibiSkull(p, cx, hy, 7, pal);
  hairCap(p, cx, hy - 1, 6.5, { ...pal, hair: '#052E16', hairHi: '#14532D' }, 2);
  fill(p, cx - 7, hy - 6, 15, 2, '#FBBF24');
  fill(p, cx - 2, hy - 8, 4, 3, '#22C55E');
  qEyes(p, cx, hy, 5, '#052E16');
  qMouth(p, cx + 2, hy + 5);
  // 结印双手（胸前绿光）
  fill(p, cx - 4, gy - 19 + bob, 8, 3, pal.skin.mid);
  fill(p, cx - 1, gy - 21 + bob, 3, 3, pal.skin.hi);
  px(p, cx, gy - 19 + bob, '#4ADE80');
  p.ctx.save();
  p.ctx.globalAlpha = 0.3;
  ellipse(p, cx, gy - 18 + bob, 7, 5, '#4ADE80');
  p.ctx.restore();
  // 身后扇形显卡浮游炮（★2 六块）
  const cards = star >= 2 ? 6 : 4;
  for (let i = 0; i < cards; i++) {
    const an = Math.PI * 0.15 + (i / (cards - 1)) * Math.PI * 0.7;
    const r = 20;
    const ox = cx + Math.round(Math.cos(an) * r * 1.15) - (i >= cards / 2 ? 0 : 4);
    const oy = gy - 24 + Math.round(Math.sin(an) * 4) - 8;
    fill(p, ox - 3, oy - 6, 7, 12, '#14532D');
    fill(p, ox - 2, oy - 5, 5, 10, '#22C55E');
    fill(p, ox - 1, oy - 3, 3, 3, '#A7F3D0');
    px(p, ox, oy - 1, '#052E16');
    px(p, ox - 2, oy + 4, frame === 1 ? '#FDE68A' : '#C9A227');
  }
  if (star >= 2) {
    shoulderPads(p, cx, gy - 27 + bob, 20, branch);
    // 胸前张量核心绿光
    p.ctx.save();
    p.ctx.globalAlpha = 0.65;
    fill(p, cx - 2, gy - 24 + bob, 5, 4, '#4ADE80');
    p.ctx.restore();
    if (branch === 'A') fill(p, cx + 12, gy - 20 + bob, 3, 3, '#FDE68A');
    if (branch === 'B') fill(p, cx - 15, gy - 20 + bob, 3, 3, '#34D399');
  }
  if (star >= 3) {
    energyCape(p, cx, gy - 35 + bob + fy, '#15803D', frame);
    goldCrown(p, cx, hy - 10);
    // 3×3 矩阵激光光轮
    for (let i = 0; i < 9; i++) {
      const gx = cx - 8 + (i % 3) * 8;
      const gyy = gy - 1 - Math.floor(i / 3) * 3;
      px(p, gx, gyy, '#A7F3D0');
    }
    for (let i = 0; i < 8; i++) {
      const an = (i / 8) * Math.PI * 2 + frame * 0.3;
      px(p, cx + Math.round(Math.cos(an) * 20), gy - 26 + Math.round(Math.sin(an) * 15), '#4ADE80');
    }
  }
}

// ── 14 零日赏金猎人 zeroday ────────────────────────────────
function drawZeroday(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const pal = paletteFor('zeroday');
  const bob = bobOf(frame);
  // 长靴 + 风衣下摆
  fill(p, cx - 7, gy - 10, 4, 9, '#1E1B2E');
  fill(p, cx + 3, gy - 10, 4, 9, '#1E1B2E');
  fill(p, cx - 9, gy - 3, 7, 3, '#0F0D17');
  fill(p, cx + 2, gy - 3, 7, 3, '#0F0D17');
  torso(p, cx, gy - 27 + bob, 16, 16, { ...pal, cloth: ramp('#7F1D1D') });
  // 暗红长风衣摆
  fill(p, cx - 10, gy - 12 + bob, 21, 10, '#4C0519');
  fill(p, cx - 9, gy - 10 + bob, 3, 8, '#7F1D1D');
  fill(p, cx + 7, gy - 9 + bob, 3, 7, '#7F1D1D');
  fill(p, cx - 2, gy - 25 + bob, 4, 11, '#450A0A');
  // 头（帽檐阴影半脸 + 猩红机械眼）
  const hy = gy - 33 + bob;
  chibiSkull(p, cx, hy, 7, pal);
  hairCap(p, cx, hy - 1, 6.5, { ...pal, hair: '#1E1B2E', hairHi: '#3B3650' }, 2);
  fill(p, cx - 10, hy - 7, 20, 3, '#7F1D1D');
  fill(p, cx - 7, hy - 12, 14, 6, '#450A0A');
  fill(p, cx - 6, hy - 12, 12, 1, '#B91C1C');
  fill(p, cx - 1, hy - 10, 4, 3, '#EF4444');
  // 帽檐压住上半脸
  fill(p, cx - 9, hy - 4, 18, 2, '#450A0A');
  fill(p, cx - 4, hy, 3, 3, '#EF4444');
  px(p, cx - 4, hy, '#FCA5A5');
  fill(p, cx + 3, hy, 2, 2, '#450A0A');
  qMouth(p, cx + 2, hy + 5, false);
  // 超长赤红破甲太刀（扛肩）
  const k0x = cx - 16;
  const k0y = gy - 6 + bob;
  const k1x = cx + 22;
  const k1y = gy - 34 + bob;
  line(p, k0x, k0y, k1x, k1y, '#0B0A10', 3);
  line(p, k0x, k0y, k1x, k1y, '#B91C1C', 1);
  line(p, k0x + 5, k0y - 3, k1x - 3, k1y + 1, '#F87171', 1);
  fill(p, k0x - 2, k0y - 1, 6, 3, '#450A0A');
  px(p, k1x + 1, k1y - 1, '#FCA5A5');
  if (star >= 2) {
    shoulderPads(p, cx, gy - 27 + bob, 16, branch);
    // 黑红雷霆电弧 + 骷髅赏金肩铠
    for (let i = 0; i < 4; i++) {
      const t = i / 4;
      px(p, cx + 22 - t * 14, gy - 34 + t * 18 + bob, i % 2 ? '#F87171' : '#0B0A10');
    }
    fill(p, cx + 9, gy - 31 + bob, 5, 5, '#C8CFD9');
    px(p, cx + 10, gy - 30 + bob, '#7F1D1D');
    px(p, cx + 12, gy - 30 + bob, '#7F1D1D');
    if (branch === 'A') fill(p, cx - 13, gy - 18 + bob, 3, 3, '#FDE68A');
    if (branch === 'B') fill(p, cx + 12, gy - 18 + bob, 3, 3, '#67E8F9');
  }
  if (star >= 3) {
    energyCape(p, cx, gy - 33 + bob, '#9F1239', frame);
    goldCrown(p, cx, hy - 13);
    // 血色残月剑气 + 悬赏金币光雨
    for (let i = 0; i < 8; i++) {
      const an = Math.PI * 0.15 + (i / 8) * Math.PI * 0.7;
      px(p, cx + Math.round(Math.cos(an) * 20), gy - 24 + Math.round(Math.sin(an) * 16), '#F87171');
    }
    for (let i = 0; i < 4; i++) {
      px(p, cx - 14 + i * 9, gy - 40 + ((i * 5 + frame * 2) % 10), '#FDE68A');
    }
  }
}

// ── 15~17 棱彩神明机核（56×56） ─────────────────────────────
function drawPrismCore(p: Pix, id: UnitLineId, cx: number, gy: number, _star: number, frame: number): void {
  const bob = frame === 1 ? -1 : 0;
  // 悬浮符文基座
  ellipse(p, cx, gy - 4, 18, 5, 'rgba(103,232,249,0.28)');
  ellipse(p, cx, gy - 4, 12, 3, 'rgba(240,171,252,0.35)');
  for (let i = 0; i < 10; i++) {
    const an = (i / 10) * Math.PI * 2 + frame * 0.2;
    px(p, cx + Math.round(Math.cos(an) * 16), gy - 4 + Math.round(Math.sin(an) * 3), i % 2 ? '#67E8F9' : '#F0ABFC');
  }
  if (id === 'pnp') {
    // 神圣几何多面体神明机核
    const cy = gy - 28 + bob;
    for (let i = 0; i < 3; i++) {
      p.ctx.save();
      p.ctx.globalAlpha = 0.75 - i * 0.15;
      p.ctx.strokeStyle = i === 1 ? '#FBBF24' : '#C084FC';
      p.ctx.lineWidth = 2;
      p.ctx.beginPath();
      p.ctx.ellipse(cx, cy, 20 - i * 3, 12 - i * 2, frame * 0.2 + i * 0.5, 0, Math.PI * 2);
      p.ctx.stroke();
      p.ctx.restore();
    }
    fill(p, cx - 9, cy - 11, 18, 4, '#9333EA');
    fill(p, cx - 12, cy - 7, 24, 5, '#7C3AED');
    fill(p, cx - 10, cy - 2, 20, 9, '#6D28D9');
    fill(p, cx - 7, cy + 7, 14, 3, '#A855F7');
    // 纯白十字奇点之眼
    fill(p, cx - 5, cy - 1, 10, 3, '#F5D0FE');
    fill(p, cx - 2, cy - 4, 3, 9, '#F5D0FE');
    fill(p, cx - 1, cy - 2, 2, 5, WHITE);
    fill(p, cx - 5, cy, 10, 2, WHITE);
    px(p, cx, cy, '#C026D3');
    // 符文翅膀
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < 3; i++) {
        line(p, cx + side * 11, cy + i * 4, cx + side * (19 - i * 2), cy - 8 + i * 5, '#FDE68A', 1);
      }
    }
    goldCrown(p, cx, cy - 15);
    for (let i = 0; i < 8; i++) {
      const an = (i / 8) * Math.PI * 2 + frame * 0.8;
      const colors = ['#FF5C7A', '#FFC94D', '#7ED957', '#38D6C4', '#5B8CFF', '#B07CFF', '#FF8AD8', WHITE];
      px(p, cx + Math.round(Math.cos(an) * 23), cy + Math.round(Math.sin(an) * 16), colors[i]);
    }
  } else if (id === 'rsi') {
    // 无限莫比乌斯青金螺旋球体
    const cy = gy - 27 + bob;
    for (let i = 0; i < 3; i++) {
      p.ctx.save();
      p.ctx.globalAlpha = 0.85 - i * 0.2;
      p.ctx.strokeStyle = i === 1 ? '#FBBF24' : i === 0 ? '#67E8F9' : '#60A5FA';
      p.ctx.lineWidth = 2.4;
      p.ctx.beginPath();
      p.ctx.ellipse(cx, cy, 19 - i * 2, 13 - i * 2, (i % 2 === 0 ? 1 : -1) * (0.5 + frame * 0.2), 0, Math.PI * 2);
      p.ctx.stroke();
      p.ctx.restore();
    }
    orb(p, cx, cy, 9, 9, ramp('#0891B2', 0.4, -0.2, -0.4));
    fill(p, cx - 4, cy - 4, 8, 8, '#F0FDFA');
    fill(p, cx - 3, cy - 3, 6, 6, '#22D3EE');
    fill(p, cx - 1, cy - 1, 3, 3, WHITE);
    for (let i = 0; i < 5; i++) {
      px(p, cx - 8 + i * 4, cy - 13 - ((i * 3 + frame * 2) % 8), i % 2 ? '#A5F3FC' : '#FDE68A');
    }
    // 双螺旋星冕
    for (let i = 0; i < 12; i++) {
      const an = (i / 12) * Math.PI * 2 + frame * 0.4;
      px(p, cx + Math.round(Math.cos(an) * 22), cy + Math.round(Math.sin(an) * 15), i % 3 === 0 ? '#FDE68A' : '#67E8F9');
    }
    goldCrown(p, cx, cy - 14);
  } else {
    // 图灵完备造物主：黄金神殿机脑 + 无限纸带
    const cy = gy - 28 + bob;
    // 金色图灵纸带（左右垂下）
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < 12; i++) {
        const tx = cx + side * (13 + i * 1.6);
        const ty = cy - 4 + i * 3;
        fill(p, tx - 1, ty, 3, 2, '#FBBF24');
        if (i % 3 === 0) px(p, tx, ty, '#78350F');
      }
    }
    bevel(p, cx - 11, cy - 12, 22, 21, ramp('#6D28D9', 0.3, -0.3, -0.5));
    fill(p, cx - 8, cy - 8, 16, 13, '#1E1B4B');
    fill(p, cx - 5, cy - 5, 4, 4, '#67E8F9');
    fill(p, cx + 2, cy - 5, 4, 4, '#67E8F9');
    px(p, cx - 5, cy - 5, WHITE);
    px(p, cx + 2, cy - 5, WHITE);
    fill(p, cx - 4, cy + 3, 9, 1, '#A78BFA');
    fill(p, cx - 7, cy - 14, 14, 2, GOLD);
    for (let i = 0; i < 5; i++) fill(p, cx - 8 + i * 4, cy - 18, 2, 4, GOLD);
    px(p, cx, cy - 18, WHITE);
    for (let i = 0; i < 4; i++) px(p, cx - 6 + i * 4, cy - 11, '#FDE68A');
    // 双翼圣环
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < 4; i++) {
        line(p, cx + side * 11, cy - 2 + i * 3, cx + side * (18 + i * 2), cy - 12 + i * 4, '#FDE68A', 1);
      }
    }
  }
  // 棱彩虹环
  for (let i = 0; i < 10; i++) {
    const an = (i / 10) * Math.PI * 2 + frame * 0.5;
    const colors = ['#FF5C7A', '#FFC94D', '#7ED957', '#38D6C4', '#5B8CFF', '#B07CFF', '#FF8AD8', WHITE];
    px(p, cx + Math.round(Math.cos(an) * 20), gy - 18 + Math.round(Math.sin(an) * 12), colors[i % colors.length]);
  }
}

export function drawHero(p: Pix, id: UnitLineId, star: number, branch: 'A' | 'B' | undefined, frame: number): void {
  const cx = Math.round(p.w / 2);
  const gy = p.h - 4;
  const st = Math.max(1, Math.min(3, star));
  switch (id) {
    case 'coder':
      drawCoder(p, cx, gy, st, branch, frame);
      break;
    case 'firewall':
      drawFirewall(p, cx, gy, st, branch, frame);
      break;
    case 'crawler':
      drawCrawler(p, cx, gy, st, branch, frame);
      break;
    case 'barista':
      drawBarista(p, cx, gy, st, branch, frame);
      break;
    case 'regex':
      drawRegex(p, cx, gy, st, branch, frame);
      break;
    case 'daemon':
      drawDaemon(p, cx, gy, st, branch, frame);
      break;
    case 'docker':
      drawDocker(p, cx, gy, st, branch, frame);
      break;
    case 'git':
      drawGit(p, cx, gy, st, branch, frame);
      break;
    case 'rag':
      drawRag(p, cx, gy, st, branch, frame);
      break;
    case 'sandbox':
      drawSandbox(p, cx, gy, st, branch, frame);
      break;
    case 'balancer':
      drawBalancer(p, cx, gy, st, branch, frame);
      break;
    case 'mcp':
      drawMcp(p, cx, gy, st, branch, frame);
      break;
    case 'cuda':
      drawCuda(p, cx, gy, st, branch, frame);
      break;
    case 'zeroday':
      drawZeroday(p, cx, gy, st, branch, frame);
      break;
    case 'pnp':
    case 'rsi':
    case 'turing':
      drawPrismCore(p, id, cx, gy, st, frame);
      break;
  }
}
