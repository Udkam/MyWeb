export type Ctx = CanvasRenderingContext2D;

export const INK = '#1B1926';

export function hexShade(hex: string, amt: number): string {
  const raw = hex.replace('#', '');
  const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
  const num = parseInt(full, 16);
  const r = Math.max(0, Math.min(255, Math.round(((num >> 16) & 255) * (1 + amt))));
  const g = Math.max(0, Math.min(255, Math.round(((num >> 8) & 255) * (1 + amt))));
  const b = Math.max(0, Math.min(255, Math.round((num & 255) * (1 + amt))));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

export function rrPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * 填充 + 裁剪明暗 + 描边。注意：save/restore 不保存路径，
 * 描边前必须重新 beginPath + build，否则会描出残留的高光椭圆黑圈。
 */
export function cel(
  ctx: Ctx,
  build: () => void,
  base: string,
  lw = 2.7,
  bbox?: [number, number, number, number],
): void {
  ctx.save();
  ctx.beginPath();
  build();
  ctx.fillStyle = base;
  ctx.fill();
  ctx.save();
  ctx.clip();
  const bx = bbox?.[0] ?? 0;
  const by = bbox?.[1] ?? 0;
  const bw = bbox?.[2] ?? ctx.canvas.width;
  const bh = bbox?.[3] ?? ctx.canvas.height;
  // 顶部受光带
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = hexShade(base, 0.42);
  ctx.fillRect(bx, by, bw, Math.max(2, bh * 0.16));
  ctx.globalAlpha = 0.22;
  ctx.fillRect(bx, by + bh * 0.16, bw, Math.max(1, bh * 0.1));
  // 底部背光带
  ctx.globalAlpha = 0.42;
  ctx.fillStyle = hexShade(base, -0.34);
  ctx.fillRect(bx, by + bh * 0.78, bw, Math.max(2, bh * 0.22));
  ctx.globalAlpha = 0.24;
  ctx.fillRect(bx, by + bh * 0.62, bw * 0.55, Math.max(1, bh * 0.16));
  ctx.restore();
  // 关键修复：restore 后路径仍在，但可能被高光椭圆污染，必须重建
  ctx.beginPath();
  build();
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

export function celRR(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  base: string,
  lw = 2.7,
): void {
  cel(ctx, () => rrPath(ctx, x, y, w, h, r), base, lw, [x, y, w, h]);
}

export function celCircle(ctx: Ctx, cx: number, cy: number, r: number, base: string, lw = 2.7): void {
  cel(ctx, () => {
    ctx.moveTo(cx + r, cy);
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
  }, base, lw, [cx - r, cy - r, r * 2, r * 2]);
}

export function celEllipse(
  ctx: Ctx,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  base: string,
  lw = 2.7,
): void {
  cel(ctx, () => {
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  }, base, lw, [cx - rx, cy - ry, rx * 2, ry * 2]);
}

export function inkLine(
  ctx: Ctx,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  w: number,
  color: string,
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = w + 2.4;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.stroke();
  ctx.restore();
}

export function inkCurve(
  ctx: Ctx,
  pts: [number, number][],
  w: number,
  color: string,
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pass of [
    { color: INK, width: w + 2.4 },
    { color, width: w },
  ]) {
    ctx.strokeStyle = pass.color;
    ctx.lineWidth = pass.width;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      if (i === pts.length - 1) ctx.quadraticCurveTo(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
      else ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export function dotEye(ctx: Ctx, x: number, y: number, r = 2.2, lookX = 0.4): void {
  ctx.save();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 1.15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x + r * lookX, y - r * 0.45, r * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function arcEye(ctx: Ctx, x: number, y: number, w = 4, up = false): void {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y + (up ? 2 : -2), w, up ? Math.PI * 0.15 : Math.PI * 1.15, up ? Math.PI * 0.85 : Math.PI * 1.85);
  ctx.stroke();
  ctx.restore();
}

export function blush(ctx: Ctx, x: number, y: number, rx = 3.4): void {
  ctx.save();
  ctx.fillStyle = 'rgba(255,120,160,0.45)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, rx * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function sparkle(ctx: Ctx, x: number, y: number, r: number, color: string): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
  ctx.restore();
}

export function celStar(
  ctx: Ctx,
  cx: number,
  cy: number,
  outer: number,
  inner: number,
  points: number,
  base: string,
  lw = 2,
): void {
  cel(ctx, () => {
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = -Math.PI / 2 + (i * Math.PI) / points;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }, base, lw, [cx - outer, cy - outer, outer * 2, outer * 2]);
}
