import { hexShade } from './ink';

export const PIX_INK = '#14121D';

export interface Ramp {
  hi: string;
  mid: string;
  lo: string;
  deep: string;
}

export function ramp(base: string, hi = 0.3, lo = -0.3, deep = -0.52): Ramp {
  return {
    hi: hexShade(base, hi),
    mid: base,
    lo: hexShade(base, lo),
    deep: hexShade(base, deep),
  };
}

export class Pix {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;

  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = w;
    this.canvas.height = h;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('pixel canvas unavailable');
    ctx.imageSmoothingEnabled = false;
    this.ctx = ctx;
  }
}

export function px(p: Pix, x: number, y: number, color: string): void {
  if (x < 0 || y < 0 || x >= p.w || y >= p.h) return;
  p.ctx.fillStyle = color;
  p.ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

export function fill(p: Pix, x: number, y: number, w: number, h: number, color: string): void {
  p.ctx.fillStyle = color;
  p.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function hline(p: Pix, x: number, y: number, w: number, color: string): void {
  fill(p, x, y, w, 1, color);
}

export function vline(p: Pix, x: number, y: number, h: number, color: string): void {
  fill(p, x, y, 1, h, color);
}

export function frameRect(p: Pix, x: number, y: number, w: number, h: number, color: string): void {
  hline(p, x, y, w, color);
  hline(p, x, y + h - 1, w, color);
  vline(p, x, y, h, color);
  vline(p, x + w - 1, y, h, color);
}

export function bevel(
  p: Pix,
  x: number,
  y: number,
  w: number,
  h: number,
  r: Ramp,
  edge = 1,
): void {
  fill(p, x, y, w, h, r.mid);
  fill(p, x, y, w, edge, r.hi);
  fill(p, x, y, edge, h, r.hi);
  fill(p, x, y + h - edge, w, edge, r.lo);
  fill(p, x + w - edge, y, edge, h, r.lo);
  fill(p, x + w - edge, y + h - edge, edge, edge, r.deep);
}

export function rowsEllipse(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
): { y: number; x0: number; x1: number }[] {
  if (rx < 0.7 || ry < 0.7) return [];
  const rows: { y: number; x0: number; x1: number }[] = [];
  for (let dy = -Math.round(ry); dy <= Math.round(ry); dy++) {
    const t = 1 - (dy * dy) / (ry * ry + 0.001);
    if (t <= 0) continue;
    const span = Math.sqrt(t) * rx;
    rows.push({
      y: Math.round(cy + dy),
      x0: Math.round(cx - span),
      x1: Math.round(cx + span),
    });
  }
  return rows;
}

export function ellipse(p: Pix, cx: number, cy: number, rx: number, ry: number, color: string): void {
  for (const row of rowsEllipse(cx, cy, rx, ry)) {
    fill(p, row.x0, row.y, row.x1 - row.x0 + 1, 1, color);
  }
}

export function orb(
  p: Pix,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  r: Ramp,
  opts: { dither?: boolean; light?: boolean } = {},
): void {
  const rows = rowsEllipse(cx, cy, rx, ry);
  for (const row of rows) {
    fill(p, row.x0, row.y, row.x1 - row.x0 + 1, 1, r.mid);
  }
  for (const row of rows) {
    const dy = row.y - cy;
    if (dy > ry * 0.15) {
      fill(p, row.x1 - 1, row.y, 2, 1, r.lo);
      if (dy > ry * 0.62) fill(p, row.x1 - 2, row.y, 1, 1, r.deep);
    } else if (dy < -ry * 0.4 && opts.light !== false) {
      fill(p, row.x0, row.y, 1, 1, r.hi);
    }
  }
  if (opts.light !== false) {
    ellipse(p, cx - rx * 0.32, cy - ry * 0.4, Math.max(1, rx * 0.3), Math.max(1, ry * 0.22), r.hi);
  }
  if (opts.dither) {
    for (let y = Math.round(cy + ry * 0.35); y < cy + ry; y += 2) {
      px(p, Math.round(cx + rx * 0.45), y, r.deep);
    }
  }
}

export function line(
  p: Pix,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  thick = 1,
): void {
  let x = Math.round(x0);
  let y = Math.round(y0);
  const tx = Math.round(x1);
  const ty = Math.round(y1);
  const dx = Math.abs(tx - x);
  const dy = Math.abs(ty - y);
  const sx = x < tx ? 1 : -1;
  const sy = y < ty ? 1 : -1;
  let err = dx - dy;
  for (let guard = 0; guard < 400; guard++) {
    fill(p, x, y, thick, thick, color);
    if (x === tx && y === ty) break;
    const e2 = err * 2;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
  }
}

export function dither(
  p: Pix,
  x: number,
  y: number,
  w: number,
  h: number,
  colorA: string,
  colorB: string,
): void {
  for (let yy = 0; yy < h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      px(p, x + xx, y + yy, (xx + yy) % 2 === 0 ? colorA : colorB);
    }
  }
}

export function spark(p: Pix, x: number, y: number, color: string, size = 2): void {
  px(p, x, y, color);
  if (size >= 2) {
    px(p, x - 1, y, color);
    px(p, x + 1, y, color);
    px(p, x, y - 1, color);
    px(p, x, y + 1, color);
  }
  if (size >= 3) {
    px(p, x - 1, y - 1, color);
    px(p, x + 1, y + 1, color);
    px(p, x + 1, y - 1, color);
    px(p, x - 1, y + 1, color);
  }
}

/** 描一圈 1px 深墨色闭合外轮廓，仅在透明邻接处落笔。 */
export function outlineSprite(p: Pix, color = PIX_INK): void {
  const w = p.w;
  const h = p.h;
  const img = p.ctx.getImageData(0, 0, w, h);
  const data = img.data;
  const alphaAt = (x: number, y: number): number => {
    if (x < 0 || y < 0 || x >= w || y >= h) return 0;
    return data[(y * w + x) * 4 + 3];
  };
  const rgb = color.startsWith('#')
    ? [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)]
    : [20, 18, 29];
  const targets: number[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (alphaAt(x, y) > 10) continue;
      if (alphaAt(x - 1, y) > 10 || alphaAt(x + 1, y) > 10 || alphaAt(x, y - 1) > 10 || alphaAt(x, y + 1) > 10) {
        targets.push(y * w + x);
      }
    }
  }
  for (const idx of targets) {
    data[idx * 4] = rgb[0];
    data[idx * 4 + 1] = rgb[1];
    data[idx * 4 + 2] = rgb[2];
    data[idx * 4 + 3] = 255;
  }
  p.ctx.putImageData(img, 0, 0);
}

/** 3×5 迷你像素字体：用于壁纸任务栏时钟 / 商店招牌等。 */
const GLYPHS: Record<string, string[]> = {
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'],
  H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'],
  J: ['001', '001', '001', '101', '010'],
  K: ['101', '101', '110', '101', '101'],
  L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'],
  N: ['101', '111', '111', '111', '101'],
  O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'],
  Q: ['010', '101', '101', '111', '011'],
  R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '011'],
  V: ['101', '101', '101', '101', '010'],
  W: ['101', '101', '111', '111', '101'],
  X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'],
  Z: ['111', '001', '010', '100', '111'],
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['110', '001', '010', '100', '111'],
  '3': ['110', '001', '010', '001', '110'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '110', '001', '110'],
  '6': ['011', '100', '111', '101', '111'],
  '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '110'],
  ':': ['000', '010', '000', '010', '000'],
  '(': ['001', '010', '010', '010', '001'],
  ')': ['100', '010', '010', '010', '100'],
  '.': ['000', '000', '000', '000', '010'],
  '-': ['000', '000', '111', '000', '000'],
  '!': ['010', '010', '010', '000', '010'],
  '?': ['110', '001', '010', '000', '010'],
  '/': ['001', '001', '010', '100', '100'],
  ' ': ['000', '000', '000', '000', '000'],
};

export function pixText(
  p: Pix,
  text: string,
  x: number,
  y: number,
  color: string,
  scale = 1,
): number {
  let cx = Math.round(x);
  const cy = Math.round(y);
  for (const ch of text.toUpperCase()) {
    const glyph = GLYPHS[ch] ?? GLYPHS['?'];
    for (let gy = 0; gy < 5; gy++) {
      for (let gx = 0; gx < 3; gx++) {
        if (glyph[gy][gx] === '1') fill(p, cx + gx * scale, cy + gy * scale, scale, scale, color);
      }
    }
    cx += 4 * scale;
  }
  return cx;
}

export function pixTextWidth(text: string, scale = 1): number {
  return Math.max(0, text.length * 4 * scale - scale);
}
