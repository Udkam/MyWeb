import type { UnitLineId } from '../core/types';
import { UNIT_LINE_BY_ID } from '../data/units';
import { Pix, bevel, ellipse, fill, line, orb, pixText, px, ramp, spark } from './pix';
import { hexShade } from './ink';

/** v13：48×48（棱彩 56×56）立体像素立绘，★1→★3 显著变形。 */
export function heroCanvasSize(id: UnitLineId): number {
  return id === 'pnp' || id === 'rsi' || id === 'turing' ? 56 : 48;
}

interface BodyColors {
  skin: string;
  hair: string;
  cloth: string;
  cloth2: string;
  trim: string;
  metal: string;
}

function colorsFor(id: UnitLineId): BodyColors {
  const accent = UNIT_LINE_BY_ID[id]?.accent ?? '#2563EB';
  const cloth = hexShade(accent, -0.25);
  return {
    skin: '#F2C9A0',
    hair: '#2E2A3A',
    cloth,
    cloth2: hexShade(accent, 0.12),
    trim: hexShade(accent, 0.35),
    metal: '#8A94A8',
  };
}

function humanoid(
  p: Pix,
  cx: number,
  groundY: number,
  star: number,
  c: BodyColors,
  opts: { hood?: boolean; coat?: boolean; bob?: number; bulky?: boolean } = {},
): void {
  const bob = opts.bob ?? 0;
  const bulky = opts.bulky ?? false;
  const legW = bulky ? 4 : 3;
  const bodyW = bulky ? 18 : 14;
  const bodyH = bulky ? 16 : 14;
  const top = groundY - 12 - bodyH + bob;
  // 腿与靴
  fill(p, cx - 7, groundY - 10, legW, 9, c.cloth);
  fill(p, cx + 2, groundY - 10, legW, 9, c.cloth);
  fill(p, cx - 8, groundY - 2, legW + 2, 3, '#1B1F2A');
  fill(p, cx + 1, groundY - 2, legW + 2, 3, '#1B1F2A');
  // 躯干（3/4 俯视四阶明暗）
  bevel(p, cx - bodyW / 2, top, bodyW, bodyH, ramp(c.cloth));
  fill(p, cx - bodyW / 2 + 1, top + 1, bodyW - 2, 2, c.cloth2);
  fill(p, cx - 4, top + 3, 8, bodyH - 5, c.cloth2);
  // 手臂
  fill(p, cx - bodyW / 2 - 2, top + 2 + bob, 3, bodyH - 5, c.cloth);
  fill(p, cx + bodyW / 2 - 1, top + 2 - bob, 3, bodyH - 5, c.cloth);
  fill(p, cx - bodyW / 2 - 2, top + bodyH - 4 + bob, 3, 3, c.skin);
  fill(p, cx + bodyW / 2 - 1, top + bodyH - 4 - bob, 3, 3, c.skin);
  // 头
  const headY = top - 9;
  orb(p, cx, headY + 4, 6, 5.5, ramp(c.skin), { dither: false });
  fill(p, cx - 6, headY, 12, 4, c.hair);
  fill(p, cx - 6, headY + 1, 2, 4, c.hair);
  fill(p, cx + 4, headY + 1, 2, 4, c.hair);
  if (opts.hood) {
    fill(p, cx - 7, headY - 1, 14, 5, c.cloth);
    fill(p, cx - 8, headY + 2, 3, 8, c.cloth);
    fill(p, cx + 5, headY + 2, 3, 8, c.cloth);
  }
  // 眼睛（面向右前方）
  px(p, cx + 1, headY + 5, '#14121D');
  px(p, cx + 3, headY + 5, '#14121D');
  // 腰带与领口
  fill(p, cx - bodyW / 2, top + bodyH - 3, bodyW, 2, '#1B1F2A');
  fill(p, cx - 2, top, 4, 2, c.trim);
  if (opts.coat) {
    fill(p, cx - bodyW / 2 - 2, top + bodyH - 2, 4, 10, c.cloth);
    fill(p, cx + bodyW / 2 - 2, top + bodyH - 2, 3, 8, c.cloth);
  }
  if (star >= 2) {
    // 战术肩甲
    fill(p, cx - bodyW / 2 - 4, top + 1, 5, 4, c.metal);
    fill(p, cx + bodyW / 2 - 1, top + 1, 5, 4, c.metal);
    fill(p, cx - bodyW / 2 - 4, top + 1, 5, 1, '#DDE3EC');
    fill(p, cx + bodyW / 2 - 1, top + 1, 5, 1, '#DDE3EC');
  }
}

function crownAndAura(p: Pix, cx: number, topY: number, star: number, accent: string, frame: number): void {
  if (star >= 3) {
    // ★3：金冠 + 流光能量披风 + 浮游武装
    p.ctx.save();
    p.ctx.globalAlpha = 0.72;
    for (const side of [-1, 1] as const) {
      fill(p, cx + side * 10 - (side < 0 ? 4 : 0), topY + 4, 4, 16, accent);
      fill(p, cx + side * 14 - (side < 0 ? 3 : 0), topY + 7, 3, 13, '#FCD34D');
      fill(p, cx + side * 17 - (side < 0 ? 2 : 0), topY + 11, 2, 8, '#FDE68A');
    }
    p.ctx.restore();
    fill(p, cx - 7, topY - 4, 14, 2, '#F59E0B');
    for (let i = -2; i <= 2; i++) {
      const h = i === 0 ? 5 : Math.abs(i) === 1 ? 3 : 2;
      fill(p, cx + i * 3, topY - 4 - h, 2, h + 1, '#FBBF24');
    }
    px(p, cx, topY - 9, '#FFFBEB');
  }
  if (star >= 2) {
    const glow = frame === 1 ? 0.7 : 0.5;
    p.ctx.save();
    p.ctx.globalAlpha = glow;
    spark(p, cx - 14, topY + 2, accent, 2);
    spark(p, cx + 15, topY + 6, '#FDE68A', 2);
    p.ctx.restore();
  }
  if (star >= 3) {
    // 浮游炮/星芒
    for (let i = 0; i < 3; i++) {
      const an = i * 2.1 + frame * 0.4;
      const ox = cx + Math.round(Math.cos(an) * 17);
      const oy = topY + 8 + Math.round(Math.sin(an) * 7);
      fill(p, ox - 2, oy - 1, 5, 3, '#E0F2FE');
      fill(p, ox - 1, oy, 3, 1, '#67E8F9');
    }
  }
}

function drawCoder(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const c = colorsFor('coder');
  if (branch && star >= 2) {
    c.trim = branch === 'A' ? '#38BDF8' : '#C084FC';
    c.cloth2 = hexShade(c.cloth, branch === 'A' ? 0.22 : 0.34);
  }
  const bob = frame === 1 ? 1 : 0;
  humanoid(p, cx, gy, star, c, { bob });
  const topY = gy - 26 + bob;
  // 机械键盘武器
  bevel(p, cx + 6, topY + 10, 16, 7, ramp('#2C3242'));
  for (let i = 0; i < 6; i++) fill(p, cx + 8 + i * 2, topY + 12, 1, 1, i % 2 ? '#FFC94D' : '#67E8F9');
  fill(p, cx + 12, topY + 17, 5, 1, '#1B1F2A');
  if (star >= 2) {
    // 悬浮三联全息键盘
    for (let row = 0; row < 2; row++) {
      bevel(p, cx + 4 - row * 3, topY + 3 + row * 3, 10, 3, ramp('#1E293B'));
      for (let i = 0; i < 4; i++) px(p, cx + 5 - row * 3 + i * 2, topY + 4 + row * 3, '#60A5FA');
    }
    fill(p, cx - 5, topY + 4, 9, 2, '#0EA5E9');
    fill(p, cx - 4, topY + 4, 2, 1, '#E0F2FE');
  }
  if (star >= 3) {
    for (const side of [-1, 1]) {
      fill(p, cx + side * 16, topY + 7, 3, 10, '#2563EB');
      fill(p, cx + side * 18, topY + 8, 2, 8, '#60A5FA');
    }
  }
  if (branch === 'A') fill(p, cx - 8, gy - 6, 3, 2, '#34D399');
  if (branch === 'B') fill(p, cx + 5, gy - 6, 3, 2, '#A78BFA');
  crownAndAura(p, cx, topY - 8, star, '#2563EB', frame);
}

function drawFirewall(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const c = colorsFor('firewall');
  if (branch && star >= 2) {
    c.trim = branch === 'A' ? '#38BDF8' : '#C084FC';
    c.cloth2 = hexShade(c.cloth, branch === 'A' ? 0.22 : 0.34);
  }
  const bob = frame === 1 ? 1 : 0;
  // 矮壮重装体态：短腿宽躯干，塔盾驻地
  fill(p, cx + 5, gy - 9, 6, 7, '#2D3442');
  fill(p, cx + 4, gy - 3, 8, 3, '#1B1F2A');
  fill(p, cx - 8, gy - 9, 6, 7, '#2D3442');
  fill(p, cx - 10, gy - 3, 8, 3, '#1B1F2A');
  bevel(p, cx - 11, gy - 23 + bob, 23, 15, ramp('#B4530A'));
  fill(p, cx - 9, gy - 21 + bob, 19, 3, '#F0A64B');
  fill(p, cx - 3, gy - 19 + bob, 6, 8, '#7C3A0A');
  fill(p, cx - 9, gy - 12 + bob, 18, 2, '#1B1F2A');
  // 重盔 + 发光目镜
  bevel(p, cx - 5, gy - 33 + bob, 14, 11, ramp('#3A4252'));
  fill(p, cx - 3, gy - 30 + bob, 10, 3, '#8AD4FF');
  fill(p, cx + 1, gy - 30 + bob, 2, 2, '#FFFFFF');
  fill(p, cx - 5, gy - 34 + bob, 14, 2, '#C8CFD9');
  fill(p, cx + 7, gy - 36 + bob, 2, 3, '#FBBF24');
  // 右手短警棍
  line(p, cx + 11, gy - 18 + bob, cx + 17, gy - 25 + bob, '#8A94A8', 2);
  px(p, cx + 17, gy - 26 + bob, '#E04832');
  // 403 巨型防爆塔盾（占身高 75%，驻地）
  const sx = cx - 25;
  const sy = gy - 35 + bob;
  bevel(p, sx, sy, 14, 31, ramp('#1D4ED8'));
  fill(p, sx + 2, sy + 2, 10, 27, '#2563EB');
  fill(p, sx + 3, sy + 3, 8, 3, '#93C5FD');
  fill(p, sx + 2, sy + 7, 10, 1, '#60A5FA');
  fill(p, sx + 2, sy + 23, 10, 1, '#1E3A8A');
  pixText(p, '403', sx + 3, sy + 12, '#E0F2FE', 1);
  for (const [rx, ry] of [
    [sx + 2, sy + 2],
    [sx + 11, sy + 2],
    [sx + 2, sy + 27],
    [sx + 11, sy + 27],
  ] as const) {
    px(p, rx, ry, '#C8CFD9');
  }
  fill(p, sx + 6, sy + 18, 2, 2, '#1E3A8A');
  if (star >= 2) {
    // ★2：塔盾展开能量副翼
    fill(p, sx - 3, sy + 6, 3, 14, '#38BDF8');
    fill(p, sx - 5, sy + 9, 2, 9, '#93C5FD');
    fill(p, sx + 14, sy + 4, 4, 16, '#F59E0B');
    fill(p, sx + 18, sy + 7, 2, 11, '#FDE68A');
  }
  if (star >= 3) {
    // ★3：身后金色城墙力场 + 浮游盾
    for (let i = 0; i < 4; i++) {
      const ox = cx - 16 + i * 9;
      fill(p, ox, gy - 42 + bob, 6, 4, '#FDE68A');
      fill(p, ox + 2, gy - 40 + bob, 2, 1, '#FFFBEB');
    }
    fill(p, cx + 3, gy - 45 + bob, 12, 2, '#FCD34D');
  }
  if (branch === 'A') fill(p, cx + 12, gy - 6, 4, 2, '#F87171');
  if (branch === 'B') fill(p, cx - 14, gy - 6, 4, 2, '#7DD3FC');
  crownAndAura(p, cx, gy - 43, star, '#C87A0A', frame);
}

function drawCrawler(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const c = colorsFor('crawler');
  if (branch && star >= 2) {
    c.trim = branch === 'A' ? '#38BDF8' : '#C084FC';
    c.cloth2 = hexShade(c.cloth, branch === 'A' ? 0.22 : 0.34);
  }
  const bob = frame === 1 ? 1 : 0;
  const legs = star >= 2 ? 8 : 4;
  for (let i = 0; i < legs; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const lift = frame === 1 && i % 3 === 0 ? 1 : 0;
    const lx = cx + side * (8 + (i / 2) * 4);
    line(p, cx, gy - 12 + bob, lx, gy - 4 - lift, '#4D7C0F', 2);
    line(p, lx, gy - 4 - lift, lx + side * 4, gy, '#2F5E0B', 2);
  }
  // 蛛腹
  ellipse(p, cx, gy - 12 + bob, 11, 7, '#6B9E1F');
  ellipse(p, cx + 2, gy - 14 + bob, 7, 4, '#86B334');
  // 骑手
  bevel(p, cx - 5, gy - 26 + bob, 11, 10, ramp('#3F6212'));
  orb(p, cx + 1, gy - 28 + bob, 5, 4.5, ramp(c.skin), { dither: false });
  fill(p, cx - 4, gy - 32 + bob, 10, 3, c.hair);
  px(p, cx + 2, gy - 28 + bob, '#14121D');
  // 钩索
  line(p, cx + 7, gy - 22 + bob, cx + 16, gy - 26 + bob, '#A3E635', 1);
  if (star >= 2) {
    fill(p, cx - 12, gy - 20 + bob, 4, 3, '#C8CFD9');
    fill(p, cx + 9, gy - 20 + bob, 4, 3, '#C8CFD9');
  }
  if (star >= 3) {
    for (let i = 0; i < 3; i++) fill(p, cx - 10 + i * 10, gy - 36 + bob, 3, 3, '#A3E635');
  }
  if (branch === 'A') fill(p, cx, gy - 6, 4, 2, '#F87171');
  if (branch === 'B') fill(p, cx - 6, gy - 6, 4, 2, '#67E8F9');
  crownAndAura(p, cx, gy - 38 + bob, star, '#4D7C0F', frame);
}

function drawBarista(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const c = colorsFor('barista');
  if (branch && star >= 2) {
    c.trim = branch === 'A' ? '#38BDF8' : '#C084FC';
    c.cloth2 = hexShade(c.cloth, branch === 'A' ? 0.22 : 0.34);
  }
  const bob = frame === 1 ? 1 : 0;
  humanoid(p, cx, gy, star, c, { bob });
  const topY = gy - 26 + bob;
  // 围裙
  fill(p, cx - 5, topY + 8, 10, 9, '#FFF7ED');
  fill(p, cx - 4, topY + 10, 8, 6, c.trim);
  // 咖啡杯
  bevel(p, cx + 8, topY + 12, 8, 7, ramp('#F4EEE2'));
  fill(p, cx + 10, topY + 9, 4, 3, '#8B5E3C');
  px(p, cx + 11, topY + 8, '#FFFFFF');
  if (star >= 2) {
    // 双锅炉黄铜蒸汽喷射包
    for (const side of [-1, 1]) {
      fill(p, cx + side * 9 - 2, topY + 5, 6, 10, '#C87A0A');
      fill(p, cx + side * 9 - 1, topY + 6, 4, 2, '#FDE68A');
      px(p, cx + side * 9, topY + 3, frame === 1 ? '#E0F2FE' : '#FFFFFF');
    }
  }
  if (star >= 3) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) fill(p, cx + side * (13 + i * 2), topY - 2 - i * 2, 2, 5, '#FDF2F8');
    }
  }
  if (branch === 'A') fill(p, cx - 9, gy - 5, 3, 2, '#F9A8D4');
  if (branch === 'B') fill(p, cx + 6, gy - 5, 3, 2, '#FBBF24');
  crownAndAura(p, cx, topY - 8, star, '#BE185D', frame);
}

function drawRegex(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const c = colorsFor('regex');
  if (branch && star >= 2) {
    c.trim = branch === 'A' ? '#38BDF8' : '#C084FC';
    c.cloth2 = hexShade(c.cloth, branch === 'A' ? 0.22 : 0.34);
  }
  const bob = frame === 1 ? 1 : 0;
  // 修长风衣剪影：细腿 + 长下摆
  fill(p, cx - 5, gy - 9, 3, 7, '#134E4A');
  fill(p, cx + 3, gy - 9, 3, 7, '#134E4A');
  fill(p, cx - 7, gy - 3, 5, 2, '#0F172A');
  fill(p, cx + 3, gy - 3, 5, 2, '#0F172A');
  bevel(p, cx - 7, gy - 25 + bob, 14, 17, ramp('#0F766E'));
  fill(p, cx - 5, gy - 23 + bob, 10, 2, '#2DD4BF');
  fill(p, cx - 8, gy - 10 + bob, 18, 8, '#115E59');
  fill(p, cx - 6, gy - 6 + bob, 3, 5, '#134E4A');
  fill(p, cx + 5, gy - 5 + bob, 3, 4, '#134E4A');
  // 头与单眼青光瞄准镜
  orb(p, cx + 1, gy - 31 + bob, 6, 5.4, ramp(c.skin), { dither: false });
  fill(p, cx - 5, gy - 36 + bob, 12, 4, '#1F2937');
  fill(p, cx - 5, gy - 34 + bob, 3, 6, '#1F2937');
  fill(p, cx + 1, gy - 31 + bob, 5, 3, '#0F172A');
  fill(p, cx + 3, gy - 31 + bob, 2, 2, '#67E8F9');
  px(p, cx + 3, gy - 30 + bob, '#FFFFFF');
  // 斜架对角超长导轨激光狙击枪
  const gunX0 = cx - 18;
  const gunY0 = gy - 5 + bob;
  const gunX1 = cx + 21;
  const gunY1 = gy - 25 + bob;
  line(p, gunX0, gunY0, gunX1, gunY1, '#0B1220', 4);
  line(p, gunX0, gunY0, gunX1, gunY1, '#475569', 2);
  line(p, gunX0 + 4, gunY0 - 2, gunX1 - 2, gunY1 + 2, '#67E8F9', 1);
  // 枪托与握把
  fill(p, gunX0 - 2, gunY0 - 1, 6, 4, '#1F2937');
  fill(p, cx + 1, gy - 15 + bob, 4, 6, '#1F2937');
  // 枪口准星
  fill(p, gunX1 - 1, gunY1 - 2, 3, 3, '#0D9488');
  px(p, gunX1 + 2, gunY1 - 1, '#99F6E4');
  px(p, gunX1 + 4, gunY1 - 1, '#67E8F9');
  // 架枪支架
  line(p, cx + 7, gy - 12 + bob, cx + 10, gy - 2, '#1F2937', 1);
  if (star >= 2) {
    // 肩甲 + A/B 专精翼片
    fill(p, cx - 9, gy - 24 + bob, 5, 4, '#94A3B8');
    fill(p, cx - 9, gy - 24 + bob, 5, 1, '#E2E8F0');
    fill(p, cx + 5, gy - 24 + bob, 4, 3, '#94A3B8');
    fill(p, cx - 12, gy - 22 + bob, 3, 10, branch === 'A' ? '#F59E0B' : '#0D9488');
    fill(p, cx - 14, gy - 20 + bob, 2, 7, branch === 'A' ? '#FDE68A' : '#5EEAD4');
  }
  if (star >= 3) {
    // 浮游瞄准棱镜
    for (let i = 0; i < 3; i++) {
      const ox = cx + 14 + Math.round(Math.cos(frame * 0.7 + i * 2.1) * 5);
      const oy = gy - 38 + i * 4;
      fill(p, ox, oy, 4, 2, '#99F6E4');
      px(p, ox + 1, oy + 2, '#67E8F9');
    }
  }
  if (branch === 'A') fill(p, cx - 6, gy - 4, 3, 2, '#F59E0B');
  if (branch === 'B') fill(p, cx + 6, gy - 4, 3, 2, '#F87171');
  crownAndAura(p, cx + 1, gy - 40, star, '#0D9488', frame);
}

function drawDaemon(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const c = colorsFor('daemon');
  if (branch && star >= 2) {
    c.trim = branch === 'A' ? '#38BDF8' : '#C084FC';
    c.cloth2 = hexShade(c.cloth, branch === 'A' ? 0.22 : 0.34);
  }
  c.cloth = '#134E4A';
  const bob = frame === 1 ? 1 : 0;
  humanoid(p, cx, gy, star, c, { hood: true, bob });
  const topY = gy - 26 + bob;
  // 幽灵尾
  for (let i = 0; i < 3; i++) {
    fill(p, cx - 7 + i * 5, gy - 4, 4, 4 + (i % 2), '#115E59');
    px(p, cx - 6 + i * 5, gy, '#5EEAD4');
  }
  // 双刀
  line(p, cx - 12, topY + 8, cx - 17, topY + 18, '#A7F3D0', 2);
  line(p, cx + 12, topY + 8, cx + 17, topY + 18, '#A7F3D0', 2);
  if (star >= 2) {
    fill(p, cx - 13, topY + 10, 2, 6, '#2DD4BF');
    fill(p, cx + 12, topY + 10, 2, 6, '#2DD4BF');
    fill(p, cx - 8, topY + 2, 16, 2, '#0F766E');
  }
  if (star >= 3) {
    for (let i = 0; i < 4; i++) px(p, cx - 12 + i * 8, topY - 3, '#5EEAD4');
    fill(p, cx - 2, topY - 7, 4, 2, '#A7F3D0');
  }
  if (branch === 'A') fill(p, cx - 4, gy - 7, 3, 2, '#F87171');
  if (branch === 'B') fill(p, cx + 3, gy - 7, 3, 2, '#A3E635');
  crownAndAura(p, cx, topY - 8, star, '#0F766E', frame);
}

function drawDocker(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const bob = frame === 1 ? 1 : 0;
  // 蓝鲸机体
  ellipse(p, cx, gy - 12 + bob, 15, 10, '#1D4ED8');
  ellipse(p, cx + 2, gy - 15 + bob, 10, 6, '#2563EB');
  fill(p, cx - 14, gy - 9 + bob, 28, 8, '#1E40AF');
  // 鲸头与眼
  ellipse(p, cx + 8, gy - 18 + bob, 8, 6, '#3B82F6');
  px(p, cx + 10, gy - 19 + bob, '#F8FAFC');
  px(p, cx + 11, gy - 19 + bob, '#0F172A');
  fill(p, cx + 14, gy - 16 + bob, 4, 2, '#93C5FD');
  // 鲸尾
  fill(p, cx - 17, gy - 16 + bob, 6, 3, '#60A5FA');
  fill(p, cx - 21, gy - 20 + bob, 5, 4, '#3B82F6');
  // 集装箱
  bevel(p, cx - 8, gy - 30 + bob, 13, 9, ramp('#1E3A8A'));
  fill(p, cx - 6, gy - 28 + bob, 9, 1, '#93C5FD');
  for (let i = 0; i < 3; i++) fill(p, cx - 5 + i * 3, gy - 27 + bob, 1, 5, '#60A5FA');
  // 足
  fill(p, cx - 8, gy - 4 + bob, 5, 4, '#1E40AF');
  fill(p, cx + 3, gy - 4 + bob, 5, 4, '#1E40AF');
  if (star >= 2) {
    fill(p, cx - 22, gy - 26 + bob, 5, 10, '#60A5FA');
    fill(p, cx + 16, gy - 26 + bob, 5, 10, '#93C5FD');
  }
  if (star >= 3) {
    for (let i = 0; i < 3; i++) fill(p, cx - 10 + i * 10, gy - 38 + bob, 4, 4, '#BFDBFE');
    fill(p, cx - 2, gy - 42 + bob, 4, 3, '#FDE68A');
  }
  if (branch === 'A') px(p, cx - 12, gy - 8 + bob, '#F87171');
  if (branch === 'B') px(p, cx + 12, gy - 8 + bob, '#A3E635');
  crownAndAura(p, cx, gy - 42 + bob, star, '#1D4ED8', frame);
}

function drawGit(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const c = colorsFor('git');
  if (branch && star >= 2) {
    c.trim = branch === 'A' ? '#38BDF8' : '#C084FC';
    c.cloth2 = hexShade(c.cloth, branch === 'A' ? 0.22 : 0.34);
  }
  c.cloth = '#78350F';
  c.cloth2 = '#B45309';
  const bob = frame === 1 ? 1 : 0;
  humanoid(p, cx, gy, star, c, { coat: true, bob });
  const topY = gy - 26 + bob;
  // 时盘
  ellipse(p, cx + 10, topY + 8, 6, 6, '#FDE68A');
  ellipse(p, cx + 10, topY + 8, 4, 4, '#FFFBEB');
  line(p, cx + 10, topY + 8, cx + 10, topY + 4, '#92400E', 1);
  line(p, cx + 10, topY + 8, cx + 13, topY + 9, '#92400E', 1);
  // 分支权杖
  line(p, cx - 12, topY + 10, cx - 6, topY + 18, '#F59E0B', 2);
  px(p, cx - 6, topY + 18, '#34D399');
  px(p, cx - 12, topY + 10, '#FDE68A');
  if (star >= 2) {
    for (const side of [-1, 1]) {
      line(p, cx + side * 5, topY + 4, cx + side * 16, topY - 4, '#FBBF24', 1);
      px(p, cx + side * 16, topY - 4, '#BBF7D0');
    }
  }
  if (star >= 3) {
    for (let i = 0; i < 5; i++) px(p, cx - 10 + i * 5, topY - 8, '#FDE68A');
    fill(p, cx - 2, topY - 11, 4, 2, '#FBBF24');
  }
  if (branch === 'A') fill(p, cx - 8, gy - 5, 3, 2, '#38BDF8');
  if (branch === 'B') fill(p, cx + 5, gy - 5, 3, 2, '#34D399');
  crownAndAura(p, cx, topY - 8, star, '#F59E0B', frame);
}

function drawRag(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const c = colorsFor('rag');
  if (branch && star >= 2) {
    c.trim = branch === 'A' ? '#38BDF8' : '#C084FC';
    c.cloth2 = hexShade(c.cloth, branch === 'A' ? 0.22 : 0.34);
  }
  c.cloth = '#4C1D95';
  c.cloth2 = '#7C3AED';
  const bob = frame === 1 ? 1 : 0;
  humanoid(p, cx, gy, star, c, { coat: true, bob });
  const topY = gy - 26 + bob;
  // 悬浮书
  const fy = topY + 6 + (frame === 1 ? -1 : 0);
  bevel(p, cx + 8, fy, 12, 8, ramp('#FFF7ED'));
  fill(p, cx + 14, fy, 1, 8, '#7C3AED');
  fill(p, cx + 10, fy + 2, 3, 1, '#A78BFA');
  fill(p, cx + 16, fy + 2, 3, 1, '#A78BFA');
  fill(p, cx + 10, fy + 5, 3, 1, '#C4B5FD');
  if (star >= 2) {
    for (let i = 0; i < 3; i++) {
      const oy = topY - 2 + i * 4;
      fill(p, cx - 18 + Math.round(Math.sin(frame + i) * 2), oy, 4, 3, i % 2 ? '#E9D5FF' : '#F5F3FF');
    }
  }
  if (star >= 3) {
    for (let i = 0; i < 4; i++) px(p, cx + 6 + i * 4, topY - 7 + (i % 2), '#FDE68A');
    fill(p, cx - 2, topY - 10, 4, 2, '#E9D5FF');
  }
  if (branch === 'A') fill(p, cx - 9, gy - 5, 3, 2, '#FBBF24');
  if (branch === 'B') fill(p, cx + 6, gy - 5, 3, 2, '#67E8F9');
  crownAndAura(p, cx, topY - 8, star, '#7C3AED', frame);
}

function drawSandbox(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const c = colorsFor('sandbox');
  if (branch && star >= 2) {
    c.trim = branch === 'A' ? '#38BDF8' : '#C084FC';
    c.cloth2 = hexShade(c.cloth, branch === 'A' ? 0.22 : 0.34);
  }
  c.cloth = '#365314';
  c.cloth2 = '#4D7C0F';
  const bob = frame === 1 ? 1 : 0;
  humanoid(p, cx, gy, star, c, { bob });
  const topY = gy - 26 + bob;
  // 烧瓶
  bevel(p, cx + 8, topY + 8, 7, 10, ramp('#D9F99D'));
  fill(p, cx + 10, topY + 12, 3, 5, '#65A30D');
  fill(p, cx + 11, topY + 6, 1, 3, '#ECFCCB');
  fill(p, cx + 9, topY + 15, 5, 1, '#A3E635');
  if (star >= 2) {
    for (const side of [-1, 1]) {
      fill(p, cx + side * 9 - 2, topY + 6, 5, 9, '#A3E635');
      fill(p, cx + side * 9 - 1, topY + 7, 3, 1, '#ECFCCB');
    }
  }
  if (star >= 3) {
    for (let i = 0; i < 4; i++) {
      const an = i * 1.7 + frame;
      px(p, cx + 11 + Math.round(Math.cos(an) * 7), topY + 4 + Math.round(Math.sin(an) * 5), '#BEF264');
    }
  }
  if (branch === 'A') fill(p, cx - 8, gy - 5, 3, 2, '#F97316');
  if (branch === 'B') fill(p, cx + 5, gy - 5, 3, 2, '#38BDF8');
  crownAndAura(p, cx, topY - 8, star, '#65A30D', frame);
}

function drawBalancer(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const c = colorsFor('balancer');
  if (branch && star >= 2) {
    c.trim = branch === 'A' ? '#38BDF8' : '#C084FC';
    c.cloth2 = hexShade(c.cloth, branch === 'A' ? 0.22 : 0.34);
  }
  c.cloth = '#0E7490';
  c.cloth2 = '#06B6D4';
  const bob = frame === 1 ? 1 : 0;
  humanoid(p, cx, gy, star, c, { bob });
  const topY = gy - 26 + bob;
  // 天平
  line(p, cx + 10, topY + 4, cx + 10, topY + 16, '#E0F2FE', 1);
  fill(p, cx + 4, topY + 4, 12, 2, '#7DD3FC');
  line(p, cx + 4, topY + 6, cx + 2, topY + 11, '#94A3B8', 1);
  line(p, cx + 16, topY + 6, cx + 18, topY + 11, '#94A3B8', 1);
  fill(p, cx, topY + 11, 5, 2, '#FDE68A');
  fill(p, cx + 16, topY + 11, 5, 2, '#7DD3FC');
  if (star >= 2) {
    for (let i = 0; i < 3; i++) {
      const an = i * 2.1 + frame * 0.5;
      fill(p, cx + Math.round(Math.cos(an) * 14), topY + 6 + Math.round(Math.sin(an) * 6), 3, 3, '#67E8F9');
    }
  }
  if (star >= 3) {
    for (let i = 0; i < 3; i++) fill(p, cx - 9 + i * 9, topY - 6, 3, 3, '#FDE68A');
  }
  if (branch === 'A') fill(p, cx - 8, gy - 4, 3, 2, '#F472B6');
  if (branch === 'B') fill(p, cx + 5, gy - 4, 3, 2, '#4ADE80');
  crownAndAura(p, cx, topY - 8, star, '#0891B2', frame);
}

function drawMcp(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const c = colorsFor('mcp');
  if (branch && star >= 2) {
    c.trim = branch === 'A' ? '#38BDF8' : '#C084FC';
    c.cloth2 = hexShade(c.cloth, branch === 'A' ? 0.22 : 0.34);
  }
  c.cloth = '#92400E';
  c.cloth2 = '#B45309';
  const bob = frame === 1 ? 1 : 0;
  humanoid(p, cx, gy, star, c, { bob });
  const topY = gy - 26 + bob;
  // 母舰浮游炮
  const dy = topY + 2 + (frame === 1 ? -1 : 0);
  bevel(p, cx - 20, dy, 11, 5, ramp('#8A94A8'));
  fill(p, cx - 18, dy + 1, 7, 1, '#FFD166');
  px(p, cx - 15, dy + 4, '#67E8F9');
  bevel(p, cx + 10, dy + 2, 11, 5, ramp('#8A94A8'));
  fill(p, cx + 12, dy + 3, 7, 1, '#FFD166');
  px(p, cx + 15, dy + 6, '#67E8F9');
  line(p, cx - 9, dy + 4, cx - 4, topY + 10, '#94A3B8', 1);
  line(p, cx + 9, dy + 5, cx + 4, topY + 10, '#94A3B8', 1);
  if (star >= 2) {
    bevel(p, cx - 5, dy - 5, 10, 4, ramp('#B45309'));
    fill(p, cx - 2, dy - 4, 4, 1, '#FDE68A');
    px(p, cx, dy - 2, '#FFC94D');
  }
  if (star >= 3) {
    for (let i = 0; i < 3; i++) fill(p, cx - 10 + i * 10, topY - 7, 4, 2, '#FDE68A');
  }
  if (branch === 'A') fill(p, cx - 8, gy - 5, 3, 2, '#F97316');
  if (branch === 'B') fill(p, cx + 5, gy - 5, 3, 2, '#FBBF24');
  crownAndAura(p, cx, topY - 8, star, '#B45309', frame);
}

function drawCuda(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const c = colorsFor('cuda');
  if (branch && star >= 2) {
    c.trim = branch === 'A' ? '#38BDF8' : '#C084FC';
    c.cloth2 = hexShade(c.cloth, branch === 'A' ? 0.22 : 0.34);
  }
  c.cloth = '#14532D';
  c.cloth2 = '#15803D';
  const bob = frame === 1 ? 1 : 0;
  humanoid(p, cx, gy, star, c, { coat: true, bob });
  const topY = gy - 27 + bob;
  // 显卡法杖
  line(p, cx + 12, topY + 4, cx + 12, topY + 22, '#E2E8F0', 2);
  bevel(p, cx + 7, topY + 1, 11, 6, ramp('#15803D'));
  for (let i = 0; i < 4; i++) px(p, cx + 9 + i * 2, topY + 2, '#BBF7D0');
  fill(p, cx + 11, topY + 5, 3, 1, '#4ADE80');
  // 矩阵披风
  fill(p, cx - 10, topY + 14, 20, 10, '#14532D');
  for (let i = 0; i < 6; i++) px(p, cx - 8 + (i % 3) * 6, topY + 16 + Math.floor(i / 3) * 3, '#4ADE80');
  if (star >= 2) {
    for (let i = 0; i < 3; i++) fill(p, cx - 13 + i * 11, topY - 3, 4, 3, '#22C55E');
  }
  if (star >= 3) {
    for (let i = 0; i < 4; i++) {
      const an = i * 1.6 + frame * 0.4;
      fill(p, cx + Math.round(Math.cos(an) * 18), topY + Math.round(Math.sin(an) * 8), 3, 3, '#A7F3D0');
    }
  }
  if (branch === 'A') fill(p, cx - 9, gy - 5, 3, 2, '#FDE68A');
  if (branch === 'B') fill(p, cx + 5, gy - 5, 3, 2, '#34D399');
  crownAndAura(p, cx, topY - 8, star, '#15803D', frame);
}

function drawZeroday(p: Pix, cx: number, gy: number, star: number, branch: string | undefined, frame: number): void {
  const c = colorsFor('zeroday');
  if (branch && star >= 2) {
    c.trim = branch === 'A' ? '#38BDF8' : '#C084FC';
    c.cloth2 = hexShade(c.cloth, branch === 'A' ? 0.22 : 0.34);
  }
  c.cloth = '#4C0519';
  c.cloth2 = '#9F1239';
  c.hair = '#1E1B2E';
  const bob = frame === 1 ? 1 : 0;
  humanoid(p, cx, gy, star, c, { coat: true, bob });
  const topY = gy - 27 + bob;
  // 宽檐帽
  fill(p, cx - 9, topY - 2, 18, 2, '#B91C1C');
  fill(p, cx - 6, topY - 6, 12, 4, '#7F1D1D');
  fill(p, cx - 1, topY - 7, 5, 4, '#EF4444');
  // 双枪
  fill(p, cx + 6, topY + 10, 9, 3, '#1F2937');
  fill(p, cx + 13, topY + 9, 3, 2, '#E2E8F0');
  fill(p, cx - 14, topY + 10, 8, 3, '#1F2937');
  px(p, cx - 14, topY + 10, '#E2E8F0');
  // 斗篷
  fill(p, cx - 11, topY + 14, 22, 10, '#4C0519');
  if (star >= 2) {
    fill(p, cx - 13, topY + 2, 4, 8, '#EF4444');
    fill(p, cx + 10, topY + 2, 4, 8, '#EF4444');
  }
  if (star >= 3) {
    // 骷髅星芒
    fill(p, cx - 3, topY - 12, 6, 4, '#FDE68A');
    px(p, cx - 1, topY - 11, '#7F1D1D');
    px(p, cx + 2, topY - 11, '#7F1D1D');
    for (let i = 0; i < 3; i++) px(p, cx - 8 + i * 8, topY - 14, '#FCA5A5');
  }
  if (branch === 'A') fill(p, cx - 7, gy - 4, 3, 2, '#FDE68A');
  if (branch === 'B') fill(p, cx + 5, gy - 4, 3, 2, '#67E8F9');
  crownAndAura(p, cx, topY - 12, star, '#9F1239', frame);
}

function drawPrismCore(p: Pix, id: UnitLineId, cx: number, gy: number, star: number, frame: number): void {
  const size = p.w;
  const cy = gy - 20 + (frame === 1 ? -1 : 0);
  // 悬浮底座光环
  ellipse(p, cx, gy - 2, 16, 4, 'rgba(103,232,249,0.35)');
  if (id === 'pnp') {
    // 全知归约核
    fill(p, cx - 10, cy - 12, 20, 3, '#67E8F9');
    fill(p, cx - 13, cy - 9, 26, 4, '#2563EB');
    fill(p, cx - 11, cy - 5, 22, 12, '#9333EA');
    fill(p, cx - 8, cy + 7, 16, 3, '#C026D3');
    fill(p, cx - 5, cy - 2, 10, 7, '#F5D0FE');
    fill(p, cx - 1, cy - 2, 2, 7, '#FFFFFF');
    fill(p, cx - 5, cy + 1, 10, 2, '#FFFFFF');
    for (let i = 0; i < 3; i++) px(p, cx - 12 + i * 11, cy + 12, '#F0ABFC');
  } else if (id === 'rsi') {
    // 递归螺旋核
    for (let r = 3; r < 15; r += 3) {
      p.ctx.save();
      p.ctx.globalAlpha = 0.8 - r * 0.03;
      p.ctx.strokeStyle = r % 6 === 0 ? '#67E8F9' : '#C084FC';
      p.ctx.lineWidth = 2;
      p.ctx.beginPath();
      p.ctx.arc(cx, cy, r, frame * 0.5 + r * 0.2, frame * 0.5 + r * 0.2 + Math.PI * 1.3);
      p.ctx.stroke();
      p.ctx.restore();
    }
    fill(p, cx - 4, cy - 4, 8, 8, '#F0FDFA');
    fill(p, cx - 2, cy - 2, 4, 4, '#22D3EE');
  } else {
    // 图灵造物主：黄金机脑
    bevel(p, cx - 11, cy - 11, 22, 20, ramp('#6D28D9'));
    fill(p, cx - 8, cy - 7, 16, 12, '#1E1B4B');
    fill(p, cx - 5, cy - 4, 3, 3, '#67E8F9');
    fill(p, cx + 3, cy - 4, 3, 3, '#67E8F9');
    fill(p, cx - 4, cy + 3, 9, 1, '#A78BFA');
    for (let i = 0; i < 4; i++) fill(p, cx - 9 + i * 6, cy - 15, 3, 3, '#FDE68A');
    fill(p, cx - 3, cy - 18, 7, 3, '#FBBF24');
  }
  // 棱彩环
  for (let i = 0; i < 8; i++) {
    const an = (i / 8) * Math.PI * 2 + frame * 0.8;
    const colors = ['#FF5C7A', '#FFC94D', '#7ED957', '#38D6C4', '#5B8CFF', '#B07CFF', '#FF8AD8', '#FFFFFF'];
    fill(p, cx + Math.round(Math.cos(an) * (size * 0.3)), cy + Math.round(Math.sin(an) * (size * 0.22)), 2, 2, colors[i]);
  }
  crownAndAura(p, cx, gy - 44, star, '#C026D3', frame);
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
