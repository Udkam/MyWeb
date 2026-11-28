import type { Quality } from '../core/types';
import { QUALITY_META } from '../data/units';
import { drawPixelEllipse, drawRoundText, drawStarPixel, measureRoundText } from './pixel';

interface Orb {
  x: number;
  y: number;
  fx: number;
  fy: number;
  tx: number;
  ty: number;
  t: number;
  dur: number;
  color: string;
  arc: number;
  done: boolean;
  onLand: () => void;
  trail: { x: number; y: number; t: number }[];
}

interface Pillar {
  x: number;
  y: number;
  t: number;
  dur: number;
  color: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  life: number;
  t: number;
  size: number;
  color: string;
  star: boolean;
}

interface Ring {
  x: number;
  y: number;
  t: number;
  dur: number;
  color: string;
  size: number;
}

interface FxBanner {
  text: string;
  sub: string;
  color: string;
  t: number;
  dur: number;
  big: boolean;
}

export class FxLayer {
  private ctx: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private orbs: Orb[] = [];
  private particles: Particle[] = [];
  private rings: Ring[] = [];
  private pillars: Pillar[] = [];
  private banners: FxBanner[] = [];
  private overdriveT = 0;
  private rainbowT = 0;
  private flashT = 0;
  private flashColor = '#FFFFFF';
  private rmrfTimer = -1;
  private rmrfCallback: (() => void) | null = null;
  private time = 0;

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('fx canvas 2d unavailable');
    this.ctx = ctx;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize(): void {
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  flyOrb(
    from: { x: number; y: number },
    to: { x: number; y: number },
    quality: Quality,
    onLand: () => void,
  ): void {
    const q = QUALITY_META[quality];
    this.orbs.push({
      x: from.x,
      y: from.y,
      fx: from.x,
      fy: from.y,
      tx: to.x,
      ty: to.y,
      t: 0,
      dur: 0.56,
      color: q.color,
      arc: 110 + Math.random() * 40,
      done: false,
      onLand,
      trail: [],
    });
    // 落点预瞄法阵：光球起飞的同时立即提示终点站位
    this.rings.push({ x: to.x, y: to.y, t: -0.05, dur: 0.9, color: q.color, size: 30 });
  }

  summonPillar(x: number, y: number, color: string): void {
    this.pillars.push({ x, y, t: 0, dur: 0.35, color });
  }

  burst(x: number, y: number, color: string, count = 10, star = true): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 110;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 40,
        g: 230,
        life: 0.6 + Math.random() * 0.6,
        t: 0,
        size: Math.random() < 0.3 ? 3 : 2,
        color: Math.random() < 0.3 ? '#FFE9A8' : color,
        star,
      });
    }
    this.rings.push({ x, y, t: 0, dur: 0.5, color, size: 20 });
  }

  coinRain(x: number, y: number, count = 18): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 120,
        y: y - Math.random() * 60,
        vx: (Math.random() - 0.5) * 30,
        vy: 30 + Math.random() * 80,
        g: 260,
        life: 0.9 + Math.random() * 0.8,
        t: 0,
        size: 3,
        color: Math.random() < 0.7 ? '#F7CF6E' : '#FFE9A8',
        star: false,
      });
    }
  }

  banner(text: string, color: string, sub = '', dur = 2.6): void {
    this.banners = [];
    this.banners.push({ text, sub, color, t: 0, dur, big: true });
  }

  overdrive(): void {
    this.overdriveT = 4.2;
    this.banner('FATE OVERDRIVE', '#FF8AD8', '3 FREE SPINS · 5 算力晶石', 3.2);
    for (let i = 0; i < 40; i++) {
      this.particles.push({
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        vx: (Math.random() - 0.5) * 60,
        vy: (Math.random() - 0.5) * 60,
        g: 0,
        life: 1 + Math.random() * 1.4,
        t: 0,
        size: Math.random() < 0.4 ? 3 : 2,
        color: Math.random() < 0.5 ? '#C9A2FF' : '#FF8AD8',
        star: true,
      });
    }
  }

  joker(): void {
    this.rainbowT = 2.8;
    this.banner('PROMPT RAINBOW!', '#FFE9A8', '传说级召唤 · 万能 Prompt', 3);
    for (let i = 0; i < 46; i++) {
      const hues = ['#FF6B57', '#FFD166', '#8FE071', '#74D7F2', '#C9A2FF', '#FF8AD8'];
      this.particles.push({
        x: Math.random() * this.w,
        y: -20 - Math.random() * 120,
        vx: (Math.random() - 0.5) * 50,
        vy: 80 + Math.random() * 120,
        g: 60,
        life: 1.6 + Math.random(),
        t: 0,
        size: 2 + Math.floor(Math.random() * 3),
        color: hues[Math.floor(Math.random() * hues.length)],
        star: true,
      });
    }
  }

  jackpot(): void {
    this.banner('JACKPOT!', '#FFC94D', '保底史诗以上', 2.8);
    this.coinRain(this.w * 0.5, this.h * 0.5, 30);
  }

  levelUp(x: number, y: number, star: number): void {
    this.burst(x, y, '#FFD166', 22, true);
    this.rings.push({ x, y, t: 0, dur: 0.7, color: '#FFD166', size: 40 });
    this.banner(`STAR ${Math.min(3, star)}`, '#FFC94D', '', 1.4);
  }

  devour(x: number, y: number): void {
    this.burst(x, y, '#C77DFF', 26, true);
    this.rings.push({ x, y, t: 0, dur: 0.6, color: '#C77DFF', size: 34 });
  }

  rmrf(onDone: () => void): void {
    this.rmrfTimer = 1.6;
    this.rmrfCallback = onDone;
    this.flashT = 0.7;
    this.flashColor = '#FF4444';
    this.banner('RM -RF /', '#FF5555', 'OUCH...', 2.2);
    const cx = this.w / 2;
    const cy = this.h / 2;
    for (let i = 0; i < 150; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 80 + Math.random() * 380;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        g: 90,
        life: 1.2 + Math.random() * 1.4,
        t: 0,
        size: 3 + Math.floor(Math.random() * 5),
        color: ['#FF5555', '#FFD166', '#FF8A4D', '#FFFFFF'][Math.floor(Math.random() * 4)],
        star: Math.random() < 0.4,
      });
    }
    for (let r = 0; r < 4; r++) {
      this.rings.push({ x: cx, y: cy, t: -r * 0.12, dur: 0.9 + r * 0.2, color: ['#FF5555', '#FFD166', '#FF8A4D', '#FFFFFF'][r], size: 90 + r * 40 });
    }
  }

  clear(): void {
    this.orbs = [];
    this.particles = [];
    this.rings = [];
    this.pillars = [];
    this.banners = [];
    this.overdriveT = 0;
    this.rainbowT = 0;
    this.flashT = 0;
    this.rmrfTimer = -1;
    this.rmrfCallback = null;
  }

  update(dt: number): void {
    this.time += dt;
    if (this.rmrfTimer > 0) {
      this.rmrfTimer -= dt;
      if (this.rmrfTimer <= 0 && this.rmrfCallback) {
        this.rmrfCallback();
        this.rmrfCallback = null;
      }
    }
    this.overdriveT = Math.max(0, this.overdriveT - dt);
    this.rainbowT = Math.max(0, this.rainbowT - dt);
    this.flashT = Math.max(0, this.flashT - dt);
    for (const o of this.orbs) {
      if (o.done) continue;
      o.t += dt;
      const p = Math.min(1, o.t / o.dur);
      // 二阶贝塞尔：起点 → 抬高控制点 → 精确终点 (tx, ty)
      const cx = (o.fx + o.tx) / 2;
      const cy = Math.min(o.fy, o.ty) - o.arc;
      const inv = 1 - p;
      o.x = inv * inv * o.fx + 2 * inv * p * cx + p * p * o.tx;
      o.y = inv * inv * o.fy + 2 * inv * p * cy + p * p * o.ty;
      o.trail.push({ x: o.x, y: o.y, t: 0 });
      if (o.trail.length > 10) o.trail.shift();
      if (p >= 1) {
        o.done = true;
        o.x = o.tx;
        o.y = o.ty;
        this.summonPillar(o.tx, o.ty, o.color);
        this.rings.push({ x: o.tx, y: o.ty, t: 0, dur: 0.5, color: o.color, size: 46 });
        this.burst(o.tx, o.ty, o.color, 16, true);
        o.onLand();
      }
    }
    for (const tr of this.orbs) for (const t of tr.trail) t.t += dt;
    this.orbs = this.orbs.filter((o) => !o.done);
    for (const p of this.particles) {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.g * dt;
    }
    this.particles = this.particles.filter((p) => p.t < p.life);
    for (const r of this.rings) r.t += dt;
    this.rings = this.rings.filter((r) => r.t < r.dur);
    for (const pl of this.pillars) pl.t += dt;
    this.pillars = this.pillars.filter((pl) => pl.t < pl.dur);
    for (const b of this.banners) b.t += dt;
    this.banners = this.banners.filter((b) => b.t < b.dur);
  }

  render(): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    if (this.overdriveT > 0) {
      // 狂热只保留顶部轻量暖光，避免全屏紫色滤镜污染浅色工作站
      const a = Math.min(1, this.overdriveT / 0.6) * Math.min(1, (4.2 - this.overdriveT) / 0.4);
      ctx.save();
      const glow = ctx.createLinearGradient(0, 0, 0, 90);
      glow.addColorStop(0, `rgba(200,122,10,${0.1 * a})`);
      glow.addColorStop(1, 'rgba(200,122,10,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, this.w, 90);
      ctx.restore();
    }
    if (this.rainbowT > 0) {
      const a = Math.min(1, (2.8 - this.rainbowT) / 0.4) * 0.16;
      const hues = ['#FF6B57', '#FFD166', '#8FE071', '#74D7F2', '#C9A2FF', '#FF8AD8'];
      ctx.save();
      hues.forEach((c, i) => {
        ctx.globalAlpha = a;
        ctx.fillStyle = c;
        ctx.fillRect(0, (this.h / hues.length) * i, this.w, this.h / hues.length);
      });
      ctx.restore();
    }
    // 落点预瞄法阵（旋转收缩 + 刻度）
    for (const tr of this.orbs) {
      const p = Math.min(1, tr.t / tr.dur);
      const squeeze = 1 - p * 0.45;
      ctx.save();
      ctx.globalAlpha = 0.5 + Math.sin(this.time * 8) * 0.2;
      ctx.strokeStyle = tr.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(tr.tx, tr.ty, 30 * squeeze, 11 * squeeze, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.ellipse(tr.tx, tr.ty, 22 * squeeze, 8 * squeeze, 0, 0, Math.PI * 2);
      ctx.stroke();
      const spin = this.time * 2.6;
      for (let i = 0; i < 6; i++) {
        const a = spin + (i / 6) * Math.PI * 2;
        ctx.globalAlpha = 0.7;
        ctx.fillStyle = i % 2 ? tr.color : '#FFFFFF';
        ctx.fillRect(Math.round(tr.tx + Math.cos(a) * 30 * squeeze) - 1, Math.round(tr.ty + Math.sin(a) * 11 * squeeze) - 1, 3, 3);
      }
      ctx.restore();
    }
    // 召唤光柱
    for (const pl of this.pillars) {
      const p = Math.min(1, pl.t / pl.dur);
      const fade = 1 - p;
      const top = pl.y - 150 - p * 90;
      ctx.save();
      ctx.globalAlpha = fade * 0.8;
      const grad = ctx.createLinearGradient(0, top, 0, pl.y);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.35, pl.color);
      grad.addColorStop(1, '#FFFFFF');
      ctx.fillStyle = grad;
      const half = 12 * (1 - p * 0.4);
      ctx.fillRect(pl.x - half, top, half * 2, pl.y - top);
      ctx.globalAlpha = fade;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(pl.x - 3, top + 24, 6, pl.y - top - 24);
      ctx.globalAlpha = fade * 0.7;
      ctx.strokeStyle = pl.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(pl.x, pl.y, 34 * (0.4 + p * 0.8), 12 * (0.4 + p * 0.8), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const tr of this.orbs) {
      tr.trail.forEach((t, i) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 0.6 - i * 0.06);
        drawPixelEllipse(ctx, t.x, t.y, 3 + i * 0.3, 3 + i * 0.3, tr.color);
        ctx.restore();
      });
      if (!tr.done) {
        drawPixelEllipse(ctx, tr.x, tr.y, 9, 9, '#1B1521');
        drawPixelEllipse(ctx, tr.x, tr.y, 7, 7, tr.color);
        drawPixelEllipse(ctx, tr.x, tr.y, 3, 3, '#FFFFFF');
        drawStarPixel(ctx, tr.x, tr.y, 2, '#FFFFFF');
      }
    }
    for (const r of this.rings) {
      const p = r.t / r.dur;
      if (p < 0) continue;
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.9;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3;
      const rx = r.size * (0.3 + p);
      const ry = rx * 0.62;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const p of this.particles) {
      const a = p.t < 0.1 ? 1 : Math.max(0, 1 - (p.t - 0.1) / (p.life - 0.1));
      ctx.save();
      ctx.globalAlpha = a;
      if (p.star) {
        drawStarPixel(ctx, p.x, p.y, p.size > 2 ? 2 : 1, p.color);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    for (const b of this.banners) {
      const a = b.t < 0.2 ? b.t / 0.2 : b.t > b.dur - 0.5 ? Math.max(0, (b.dur - b.t) / 0.5) : 1;
      const size = b.big ? 34 : 22;
      const y = this.h * 0.24;
      const tw = measureRoundText(ctx, b.text, size);
      const subW = b.sub ? measureRoundText(ctx, b.sub, 13) : 0;
      const boxW = Math.max(tw, subW) + 64;
      const boxH = size + 28 + (b.sub ? 24 : 0);
      ctx.save();
      ctx.globalAlpha = a * 0.94;
      ctx.fillStyle = '#F4F2EC';
      ctx.beginPath();
      ctx.roundRect(this.w / 2 - boxW / 2, y - size / 2 - 12, boxW, boxH, 8);
      ctx.fill();
      ctx.strokeStyle = '#1C212B';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = a;
      ctx.fillStyle = b.color;
      ctx.fillRect(this.w / 2 - boxW / 2 + 10, y - size / 2 - 8, boxW - 20, 3);
      // 浅底上使用深炭墨主字，避免亮黄/霓虹字配白底不可读
      const raw = b.color.replace('#', '');
      const num = parseInt(raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw, 16);
      const lum = ((num >> 16) & 255) * 0.299 + ((num >> 8) & 255) * 0.587 + (num & 255) * 0.114;
      const textColor = lum > 165 ? '#1C212B' : b.color;
      drawRoundText(ctx, b.text, this.w / 2, y, size, textColor, 'center', false, false);
      if (b.sub) drawRoundText(ctx, b.sub, this.w / 2, y + size * 0.72 + 10, 13, '#5C6675', 'center', false, false);
      ctx.restore();
    }
    if (this.rmrfTimer > 0) {
      const p = Math.min(1, (1.6 - this.rmrfTimer) / 0.7);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 0.9 * (1 - p));
      drawPixelEllipse(ctx, this.w / 2, this.h / 2, 30 + p * 150, 24 + p * 110, '#FFF3C4');
      drawPixelEllipse(ctx, this.w / 2, this.h / 2, 18 + p * 90, 14 + p * 70, '#FFD166');
      drawPixelEllipse(ctx, this.w / 2, this.h / 2, 6 + p * 34, 6 + p * 30, '#FFFFFF');
      ctx.fillStyle = '#FF6B57';
      const rr = 60 + p * 260;
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        ctx.fillRect(Math.round(this.w / 2 + Math.cos(a) * rr), Math.round(this.h / 2 + Math.sin(a) * rr * 0.6), 4, 4);
      }
      ctx.restore();
    }
    if (this.flashT > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.45, this.flashT);
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, this.w, this.h);
      ctx.restore();
    }
  }

  timeNow(): number {
    return this.time;
  }
}
