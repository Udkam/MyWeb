import type { BossId, MobId, SymbolId, UnitLineId } from '../core/types';
import {
  BOSS_DRAW,
  ITEM_ICON_DRAW,
  MOB_DRAW,
  SYMBOL_DRAW,
  UI_ICON_DRAW,
  bossCanvasSize,
  enemyCanvasSize,
  type ArtFn,
} from './assets';
import { INK } from './ink';
import { Pix, outlineSprite, rowsEllipse } from './pix';
import { drawHero, heroCanvasSize } from './heroes';

export interface Sprite {
  canvas: HTMLCanvasElement;
  key: string;
}

const cache = new Map<string, Sprite>();

/** v16：我方深墨蓝 / 敌方深暗红黑 / Boss 深黑紫红的 1px 闭合外描边。 */
const OUTLINE_HERO = '#141824';
const OUTLINE_ENEMY = '#240B12';
const OUTLINE_BOSS = '#1A0B12';

/**
 * 精灵以原生像素网格烘焙（符号 24、角色 48/56、工单 44/48、Boss 72/80），
 * 渲染端关闭平滑按最近邻放大，保证 1px 轮廓与四阶明暗不糊。
 */
function bake(key: string, w: number, h: number, draw: ArtFn, outline: string, frame = 0): Sprite {
  let sprite = cache.get(key);
  if (sprite) return sprite;
  const pix = new Pix(w, h);
  draw(pix, frame);
  outlineSprite(pix, outline);
  sprite = { canvas: pix.canvas, key };
  cache.set(key, sprite);
  return sprite;
}

export function getSymbolSprite(id: SymbolId): Sprite {
  return bake(`sym:${id}`, 24, 24, SYMBOL_DRAW[id], '#14121D');
}

export function getHeroSprite(id: UnitLineId, star = 1, branch?: 'A' | 'B', frame = 0): Sprite {
  const f = frame % 2;
  const size = heroCanvasSize(id);
  const st = Math.max(1, Math.min(3, star));
  return bake(`hero:${id}:${st}:${branch ?? '-'}:${f}`, size, size, (p, fr) => drawHero(p, id, st, branch, fr), OUTLINE_HERO, f);
}

export function getEnemySprite(id: MobId, frame = 0): Sprite {
  const f = frame % 2;
  const size = enemyCanvasSize(id);
  return bake(`enemy:${id}:${f}`, size, size, MOB_DRAW[id], OUTLINE_ENEMY, f);
}

export function getBossSprite(id: BossId, frame = 0): Sprite {
  const f = frame % 2;
  const size = bossCanvasSize(id);
  return bake(`boss:${id}:${f}`, size, size, BOSS_DRAW[id], OUTLINE_BOSS, f);
}

export function getItemSprite(icon: string): Sprite {
  return bake(`item:${icon}`, 24, 24, ITEM_ICON_DRAW[icon] ?? ITEM_ICON_DRAW.coin, '#14121D');
}

export function getUiSprite(name: string): Sprite {
  return bake(`ui:${name}`, 24, 24, UI_ICON_DRAW[name] ?? UI_ICON_DRAW.token, '#14121D');
}

export function drawSprite(
  ctx: CanvasRenderingContext2D,
  sprite: Sprite,
  x: number,
  y: number,
  w: number,
  h = w,
  flip = false,
  alpha = 1,
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (alpha < 1) ctx.globalAlpha = alpha;
  if (flip) {
    ctx.translate(x + w, y);
    ctx.scale(-1, 1);
    ctx.drawImage(sprite.canvas, 0, 0, w, h);
  } else {
    ctx.drawImage(sprite.canvas, x, y, w, h);
  }
  ctx.restore();
}

export function drawSpriteC(
  ctx: CanvasRenderingContext2D,
  sprite: Sprite,
  cx: number,
  cy: number,
  width: number,
  flip = false,
  alpha = 1,
): void {
  const h = width * (sprite.canvas.height / sprite.canvas.width);
  drawSprite(ctx, sprite, cx - width / 2, cy - h / 2, width, h, flip, alpha);
}

export function tintedSprite(sprite: Sprite, color: string): Sprite {
  const key = `${sprite.key}:tint:${color}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = sprite.canvas.width;
  canvas.height = sprite.canvas.height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite.canvas, 0, 0);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  const out = { canvas, key };
  cache.set(key, out);
  return out;
}

export function silhouetteSprite(sprite: Sprite): Sprite {
  return tintedSprite(sprite, '#0B0D14');
}

export function spriteCanvas(sprite: Sprite, cssSize: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const px = Math.max(16, Math.round(cssSize * 2));
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    const ratio = sprite.canvas.height / sprite.canvas.width;
    const w = px;
    const h = Math.round(px * ratio);
    ctx.drawImage(sprite.canvas, 0, Math.round((px - h) / 2), w, h);
  }
  canvas.style.width = `${cssSize}px`;
  canvas.style.height = `${cssSize}px`;
  return canvas;
}

export function iconCanvas(icon: string, cssSize = 28): HTMLCanvasElement {
  return spriteCanvas(getItemSprite(icon), cssSize);
}

export function uiIconCanvas(name: string, cssSize = 28): HTMLCanvasElement {
  return spriteCanvas(getUiSprite(name), cssSize);
}

const FONT_STACK =
  '"Arial Rounded MT Bold", "Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Segoe UI", system-ui, sans-serif';

export function roundFont(size: number, weight = 900): string {
  return `${weight} ${size}px ${FONT_STACK}`;
}

export function measureRoundText(
  ctx: CanvasRenderingContext2D,
  text: string,
  size: number,
  weight = 900,
): number {
  ctx.save();
  ctx.font = roundFont(size, weight);
  const w = ctx.measureText(text).width;
  ctx.restore();
  return w;
}

export function drawRoundText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  align: CanvasTextAlign = 'left',
  shadow = true,
  outline = true,
): void {
  ctx.save();
  ctx.font = roundFont(size);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (shadow) {
    ctx.fillStyle = 'rgba(16,20,34,0.55)';
    ctx.fillText(text, x + Math.max(1, size * 0.06), y + Math.max(1, size * 0.1));
  }
  if (outline) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.2, size * 0.13);
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawStarPixel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  progress = 1,
): void {
  const r = Math.max(1.5, size * 0.75 * progress);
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

export function drawSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  alpha = 1,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  drawStarPixel(ctx, x, y, size, color);
  ctx.restore();
}

/** 像素阶梯椭圆：由整数行矩形构成，不产生平滑抗锯齿边缘。 */
export function drawPixelEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
): void {
  ctx.save();
  ctx.fillStyle = color;
  for (const row of rowsEllipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry))) {
    ctx.fillRect(row.x0, row.y, row.x1 - row.x0 + 1, 1);
  }
  ctx.restore();
}

/** 角色接地暗影：两层像素阶梯椭圆（rgba(14,18,28,0.42)）。 */
export function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  alpha = 0.42,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  drawPixelEllipse(ctx, x, y + 2, width, Math.max(3, width * 0.28), '#0E121C');
  ctx.globalAlpha = alpha * 0.8;
  drawPixelEllipse(ctx, x, y, width * 0.72, Math.max(2, width * 0.18), '#0E121C');
  ctx.restore();
}

export function drawRainbowArc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  progress: number,
  alpha: number,
): void {
  const colors = ['#FF5C7A', '#FFC94D', '#7ED957', '#38D6C4', '#5B8CFF', '#B07CFF'];
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  colors.forEach((color, i) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, radius + i * 4, Math.PI + 0.2, Math.PI + 0.2 + progress * Math.PI * 1.6);
    ctx.stroke();
  });
  ctx.restore();
}
