import type { BountyId } from '../core/types';
import { Pix, ellipse, fill, line, orb, pixText, px, ramp } from './pix';
import { outlineSprite } from './pix';

/**
 * 悬赏讨伐徽章：68×68 复古蚀刻铜章，内嵌高辨识度像素主题插画。
 */
const cache = new Map<BountyId, HTMLCanvasElement>();

export function bountyBadgeCanvas(id: BountyId): HTMLCanvasElement {
  const hit = cache.get(id);
  if (hit) return hit;
  const p = new Pix(68, 68);
  // 外圈黄铜浮雕 + 暗色蚀刻内盘
  ellipse(p, 34, 34, 31, 31, '#5A4318');
  ellipse(p, 34, 34, 29.5, 29.5, '#C9A227');
  ellipse(p, 34, 34, 28, 28, '#8A6914');
  ellipse(p, 34, 34, 26.5, 26.5, '#2A2218');
  ellipse(p, 34, 34, 25, 25, '#141B22');
  for (let i = 0; i < 8; i++) {
    const an = (i / 8) * Math.PI * 2 + Math.PI / 8;
    px(p, 34 + Math.round(Math.cos(an) * 27), 34 + Math.round(Math.sin(an) * 27), '#F2D27A');
  }
  // 四角蚀刻纹
  for (let i = 0; i < 12; i++) {
    const an = (i / 12) * Math.PI * 2;
    px(p, 34 + Math.round(Math.cos(an) * 23), 34 + Math.round(Math.sin(an) * 23), i % 2 ? '#3E4A5E' : '#8A6914');
  }
  emblem(p, id);
  outlineSprite(p, '#240B12');
  cache.set(id, p.canvas);
  return p.canvas;
}

function emblem(p: Pix, id: BountyId): void {
  switch (id) {
    case 'sla': {
      // 金盾核心 + 对勾
      p.ctx.save();
      p.ctx.beginPath();
      p.ctx.moveTo(34, 12);
      p.ctx.lineTo(50, 18);
      p.ctx.lineTo(48, 38);
      p.ctx.lineTo(34, 56);
      p.ctx.lineTo(20, 38);
      p.ctx.lineTo(18, 18);
      p.ctx.closePath();
      p.ctx.fillStyle = '#1D4ED8';
      p.ctx.fill();
      p.ctx.strokeStyle = '#93C5FD';
      p.ctx.lineWidth = 2;
      p.ctx.stroke();
      p.ctx.restore();
      fill(p, 24, 18, 20, 3, '#60A5FA');
      line(p, 25, 34, 32, 42, '#FDE68A', 4);
      line(p, 32, 42, 45, 26, '#FDE68A', 4);
      px(p, 32, 42, '#FFFFFF');
      break;
    }
    case 'elite': {
      // 双精英恶魔角 + 骷髅
      orb(p, 34, 35, 13, 13, ramp('#E8E2D6'), { dither: false });
      fill(p, 23, 26, 7, 6, '#7A1620');
      fill(p, 38, 26, 7, 6, '#7A1620');
      fill(p, 25, 23, 4, 5, '#B91C1C');
      fill(p, 39, 23, 4, 5, '#B91C1C');
      fill(p, 27, 33, 5, 6, '#14121D');
      fill(p, 36, 33, 5, 6, '#14121D');
      px(p, 28, 33, '#F87171');
      px(p, 37, 33, '#F87171');
      fill(p, 30, 43, 8, 3, '#14121D');
      fill(p, 16, 30, 6, 3, '#B91C1C');
      fill(p, 46, 30, 6, 3, '#B91C1C');
      break;
    }
    case 'multiclass': {
      // 三枚小队头盔
      const helmet = (cx: number, cy: number, color: string) => {
        fill(p, cx - 7, cy - 4, 14, 6, color);
        fill(p, cx - 8, cy + 2, 16, 5, color);
        fill(p, cx - 5, cy + 1, 10, 3, '#0F172A');
        px(p, cx - 4, cy + 2, '#E0F2FE');
        px(p, cx + 3, cy + 2, '#E0F2FE');
      };
      helmet(24, 30, '#2563EB');
      helmet(44, 30, '#0D9488');
      helmet(34, 46, '#C87A0A');
      line(p, 24, 36, 34, 42, '#8A94A8', 1);
      line(p, 44, 36, 34, 42, '#8A94A8', 1);
      break;
    }
    case 'overclock': {
      // 超频火焰速度表
      p.ctx.save();
      p.ctx.strokeStyle = '#C9A227';
      p.ctx.lineWidth = 3;
      p.ctx.beginPath();
      p.ctx.arc(34, 38, 17, Math.PI * 0.85, Math.PI * 2.15);
      p.ctx.stroke();
      p.ctx.strokeStyle = '#FF5C6A';
      p.ctx.lineWidth = 3;
      p.ctx.beginPath();
      p.ctx.arc(34, 38, 17, Math.PI * 1.55, Math.PI * 2.15);
      p.ctx.stroke();
      p.ctx.restore();
      for (let i = 0; i < 7; i++) {
        const an = Math.PI * 0.85 + (i / 6) * Math.PI * 1.3;
        line(p, 34 + Math.cos(an) * 13, 38 + Math.sin(an) * 13, 34 + Math.cos(an) * 16, 38 + Math.sin(an) * 16, '#FDE68A', 1);
      }
      line(p, 34, 38, 45, 27, '#FF6B57', 2);
      fill(p, 32, 37, 4, 3, '#F4F6FA');
      fill(p, 26, 22, 3, 6, '#FF6B57');
      fill(p, 29, 18, 3, 8, '#FFC94D');
      fill(p, 32, 20, 3, 6, '#FFE9A8');
      break;
    }
    case 'pipeline': {
      // 光纤三联结
      const node = (x: number, y: number, c: string) => {
        fill(p, x - 5, y - 5, 10, 10, '#0F172A');
        fill(p, x - 4, y - 4, 8, 8, c);
        px(p, x - 3, y - 3, '#FFFFFF');
      };
      line(p, 22, 46, 34, 26, '#38D6C4', 2);
      line(p, 34, 26, 46, 46, '#38D6C4', 2);
      line(p, 22, 46, 46, 46, '#38D6C4', 2);
      node(22, 46, '#5B8CFF');
      node(34, 26, '#38D6C4');
      node(46, 46, '#7ED957');
      px(p, 28, 36, '#FDE68A');
      px(p, 40, 36, '#FDE68A');
      px(p, 34, 46, '#FDE68A');
      break;
    }
    case 'devour2': {
      // 吞噬双螺旋
      p.ctx.save();
      p.ctx.strokeStyle = '#C084FC';
      p.ctx.lineWidth = 4;
      p.ctx.beginPath();
      p.ctx.arc(34, 34, 13, Math.PI * 0.2, Math.PI * 1.5);
      p.ctx.stroke();
      p.ctx.strokeStyle = '#FBBF24';
      p.ctx.beginPath();
      p.ctx.arc(34, 34, 7, Math.PI * 1.2, Math.PI * 2.5);
      p.ctx.stroke();
      p.ctx.restore();
      orb(p, 34, 34, 4, 4, ramp('#F5D0FE'), { dither: false });
      fill(p, 22, 22, 4, 4, '#C084FC');
      fill(p, 43, 44, 4, 4, '#FBBF24');
      px(p, 46, 22, '#FDE68A');
      px(p, 20, 44, '#E9D5FF');
      break;
    }
    case 'solo': {
      // 独苗守卫零阵亡
      p.ctx.save();
      p.ctx.beginPath();
      p.ctx.moveTo(34, 12);
      p.ctx.lineTo(50, 19);
      p.ctx.lineTo(47, 40);
      p.ctx.lineTo(34, 56);
      p.ctx.lineTo(21, 40);
      p.ctx.lineTo(18, 19);
      p.ctx.closePath();
      p.ctx.fillStyle = '#149660';
      p.ctx.fill();
      p.ctx.strokeStyle = '#7DE3BC';
      p.ctx.lineWidth = 2;
      p.ctx.stroke();
      p.ctx.restore();
      pixText(p, '0', 29, 24, '#EAFBF4', 2);
      fill(p, 26, 42, 16, 2, '#A7F3D0');
      for (let i = 0; i < 3; i++) px(p, 22 + i * 3, 16, '#BBF7D0');
      break;
    }
    case 'noNudge': {
      // 盲盒骰子 + 红色禁改封条
      fill(p, 20, 20, 28, 28, '#14121D');
      fill(p, 22, 22, 24, 24, '#F4F6FA');
      for (const [dx, dy] of [
        [26, 26], [37, 26], [31, 31], [26, 37], [37, 37],
      ] as const) {
        fill(p, dx, dy, 5, 5, '#1B1F2A');
      }
      fill(p, 18, 32, 32, 6, '#B91C1C');
      fill(p, 18, 33, 32, 1, '#F87171');
      px(p, 22, 34, '#FDE68A');
      px(p, 45, 34, '#FDE68A');
      break;
    }
    case 'flash': {
      // 闪电秒表
      orb(p, 34, 37, 16, 16, ramp('#D9DEE8'), { dither: false });
      orb(p, 34, 37, 13, 13, ramp('#F8FAFC'), { dither: false });
      fill(p, 30, 14, 8, 4, '#8A94A8');
      fill(p, 32, 10, 4, 5, '#B9C4CE');
      line(p, 34, 37, 34, 27, '#334155', 2);
      line(p, 34, 37, 41, 40, '#334155', 2);
      fill(p, 33, 22, 4, 4, '#E04832');
      p.ctx.save();
      p.ctx.fillStyle = '#FBBF24';
      p.ctx.beginPath();
      p.ctx.moveTo(46, 20);
      p.ctx.lineTo(38, 32);
      p.ctx.lineTo(44, 32);
      p.ctx.lineTo(40, 44);
      p.ctx.lineTo(50, 30);
      p.ctx.lineTo(44, 30);
      p.ctx.closePath();
      p.ctx.fill();
      p.ctx.restore();
      px(p, 45, 19, '#FFF3C4');
      break;
    }
    case 'wild2': {
      // 双管道串联 + 星标万能牌
      line(p, 18, 24, 50, 24, '#38D6C4', 3);
      line(p, 50, 24, 50, 44, '#38D6C4', 3);
      line(p, 50, 44, 18, 44, '#38D6C4', 3);
      fill(p, 14, 20, 8, 8, '#0F172A');
      fill(p, 15, 21, 6, 6, '#5B8CFF');
      fill(p, 46, 40, 8, 8, '#0F172A');
      fill(p, 47, 41, 6, 6, '#7ED957');
      fill(p, 44, 20, 8, 8, '#0F172A');
      fill(p, 45, 21, 6, 6, '#38D6C4');
      orb(p, 34, 34, 7, 7, ramp('#B07CFF'), { dither: false });
      px(p, 34, 29, '#FDE68A');
      px(p, 28, 34, '#FDE68A');
      px(p, 40, 34, '#FDE68A');
      px(p, 34, 39, '#FDE68A');
      px(p, 34, 33, '#FFFFFF');
      break;
    }
    case 'breaker': {
      // 碎裂护盾 + 破盾重锤
      p.ctx.save();
      p.ctx.beginPath();
      p.ctx.moveTo(28, 14);
      p.ctx.lineTo(44, 18);
      p.ctx.lineTo(42, 40);
      p.ctx.lineTo(28, 52);
      p.ctx.lineTo(14, 40);
      p.ctx.lineTo(12, 18);
      p.ctx.closePath();
      p.ctx.fillStyle = '#B91C1C';
      p.ctx.fill();
      p.ctx.strokeStyle = '#FCA5A5';
      p.ctx.lineWidth = 2;
      p.ctx.stroke();
      p.ctx.restore();
      line(p, 27, 18, 22, 30, '#14121D', 2);
      line(p, 22, 30, 28, 36, '#14121D', 2);
      line(p, 28, 36, 24, 46, '#14121D', 2);
      line(p, 40, 22, 52, 47, '#8A6914', 4);
      fill(p, 46, 44, 14, 10, '#C9A227');
      fill(p, 48, 46, 10, 2, '#FDE68A');
      break;
    }
    case 'bossrush': {
      // Boss 王冠 + 交叉剑
      line(p, 18, 50, 48, 22, '#B9C4CE', 3);
      line(p, 48, 50, 18, 22, '#8A94A8', 3);
      fill(p, 16, 50, 6, 3, '#5B6472');
      fill(p, 46, 50, 6, 3, '#5B6472');
      fill(p, 18, 14, 32, 8, '#C9A227');
      fill(p, 18, 20, 32, 4, '#8A6914');
      for (let i = -2; i <= 2; i++) {
        const hh = i === 0 ? 10 : Math.abs(i) === 1 ? 7 : 4;
        fill(p, 34 + i * 6 - 2, 14 - hh + 2, 4, hh, '#FBBF24');
        px(p, 34 + i * 6 - 1, 14 - hh + 2, '#FFF3C4');
      }
      fill(p, 31, 22, 6, 4, '#E04832');
      break;
    }
  }
}
