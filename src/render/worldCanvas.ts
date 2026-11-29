import type { Run } from '../core/run';
import type { Battle, BattleAlly, BattleEnemy } from '../core/battle';
import { MUTATIONS } from '../core/battle';
import type { Quality, SceneTab, Unit } from '../core/types';
import { QUALITY_META } from '../data/units';
import {
  drawGroundShadow,
  drawPixelEllipse,
  drawRainbowArc,
  drawRoundText,
  drawSprite,
  drawStarPixel,
  measureRoundText,
  getBossSprite,
  getEnemySprite,
  getHeroSprite,
  getUiSprite,
  tintedSprite,
} from './pixel';
import { Pix, ellipse as pEllipse, fill as pFill, px as pDot } from './pix';
import { celCircle, rrPath, sparkle } from './ink';
import { mulberry32 } from '../core/rng';

export interface PipeUi {
  fromUid: number | null;
  hoverUid: number | null;
  hoverPipe: number;
  cursor: { x: number; y: number } | null;
}

export interface DragVisual {
  uid: number;
  x: number;
  y: number;
  targetUid: number | null;
  mode: 'move' | 'star' | 'devour' | null;
}

export interface HoverInfo {
  kind: 'unit' | 'enemy' | 'none';
  uid?: number;
}

interface FieldMetrics {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  w: number;
  h: number;
}

const CORE_POS = { x: 0.105, y: 0.68 };
const PORTAL_POS = { x: 0.88, y: 0.68 };
const WALL_W = 360;
const WALL_H = 202;
const ACT_NAMES = ['BLISS · 晴空', 'BLISS · 暖金黄昏', 'BLISS · 赛博暮夜'];

function getBeijingTimeHHMM(): string {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Shanghai',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const hh = parts.find((p) => p.type === 'hour')?.value ?? '00';
    const mm = parts.find((p) => p.type === 'minute')?.value ?? '00';
    return `${hh === '24' ? '00' : hh}:${mm}`;
  } catch {
    const bj = new Date(Date.now() + 8 * 3600_000);
    return `${String(bj.getUTCHours()).padStart(2, '0')}:${String(bj.getUTCMinutes()).padStart(2, '0')}`;
  }
}

function toScreen(m: FieldMetrics, x: number, y: number): { px: number; py: number } {
  return { px: m.x0 + x * (m.x1 - m.x0), py: m.y0 + y * (m.y1 - m.y0) };
}

export class WorldRenderer {
  private ctx: CanvasRenderingContext2D;
  private w = 10;
  private h = 10;
  private dpr = 1;
  private sceneKey = '';
  private sceneCache: HTMLCanvasElement | null = null;
  private lastTaskbarTime = '';
  private lastRestartState = 0;
  private shopCache: HTMLCanvasElement | null = null;
  private lastPositions = new Map<number, { x: number; y: number; moving: number }>();
  private popT = new Map<number, number>();
  private clock = 0;
  private rightInset = 0;
  private blissImg: HTMLImageElement | null = null;
  private blissLoading = false;
  private whaleImgs = new Map<string, HTMLImageElement>();
  private shopFace: string | null = null;
  private shopFaceUntil = 0;
  private shopHoverTier: Quality | null = null;

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('world canvas 2d unavailable');
    this.ctx = ctx;
    this.resize();
    this.loadBliss();
    this.loadWhales();
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.w = Math.max(320, Math.round(rect.width));
    this.h = Math.max(240, Math.round(rect.height));
    this.dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.sceneCache = null;
    this.sceneKey = '';
    this.shopCache = null;
  }

  private loadBliss(): void {
    if (this.blissImg || this.blissLoading) return;
    this.blissLoading = true;
    const img = new Image();
    img.onload = () => {
      this.blissImg = img;
      this.sceneCache = null;
      this.sceneKey = '';
      this.blissLoading = false;
    };
    img.onerror = () => {
      this.blissLoading = false;
    };
    img.src = '/assets/backgrounds/xp-bliss-pixel-480x270.png';
  }

  private loadWhales(): void {
    const states = ['idle', 'greet', 'wink', 'celebrate', 'heart', 'broke', 'smug', 'eat-rice', 'eat-snack', 'coffee', 'teasing', 'peek', 'work-boss', 'work-idea'];
    for (const state of states) {
      const img = new Image();
      img.src = `/assets/dafeiyu/pixel/dafeiyu-${state}-pixel.png`;
      this.whaleImgs.set(state, img);
    }
  }

  enterShop(): void {
    this.shopFace = 'greet';
    this.shopFaceUntil = performance.now() + 1800;
  }

  showShopFace(face: string, ms = 1600): void {
    this.shopFace = face;
    this.shopFaceUntil = performance.now() + ms;
  }

  setShopHoverTier(tier: Quality | null): void {
    this.shopHoverTier = tier;
  }

  private whaleState(now: number): string {
    if (this.shopFace && now < this.shopFaceUntil) return this.shopFace;
    if (this.shopHoverTier === 'prismatic') return 'teasing';
    if (this.shopHoverTier === 'epic' || this.shopHoverTier === 'legendary') return 'wink';
    // 每 11 秒触发一次 2.4 秒闲置小动作：端咖啡 / 偷吃零食 / 灵光一现 / 探头偷瞄
    const cycle = (now / 1000) % 11;
    if (cycle > 8.4) {
      const acts = ['coffee', 'eat-snack', 'work-idea', 'peek'];
      return acts[Math.floor(now / 11000) % acts.length];
    }
    return 'idle';
  }

  setRightInset(px: number): void {
    this.rightInset = Math.max(0, Math.min(this.w * 0.6, px));
  }

  metrics(): FieldMetrics {
    // Bliss 地平线下移后，战场站位整体下压，单位 100% 踩在草坡实地上
    return { x0: this.w * 0.05, x1: this.w * 0.95, y0: this.h * 0.48, y1: this.h * 0.92, w: this.w, h: this.h };
  }

  toField(clientX: number, clientY: number): { x: number; y: number } | null {
    const rect = this.canvas.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * this.w;
    const py = ((clientY - rect.top) / rect.height) * this.h;
    const m = this.metrics();
    const x = (px - m.x0) / (m.x1 - m.x0);
    const y = (py - m.y0) / (m.y1 - m.y0);
    if (x < 0.01 || x > 0.99 || y < -0.02 || y > 1.05) return null;
    return { x: Math.max(0.06, Math.min(0.94, x)), y: Math.max(0.42, Math.min(0.94, y)) };
  }

  toScreenPosition(x: number, y: number): { x: number; y: number } {
    const m = this.metrics();
    const p = toScreen(m, x, y);
    const rect = this.canvas.getBoundingClientRect();
    return { x: rect.left + (p.px / this.w) * rect.width, y: rect.top + (p.py / this.h) * rect.height };
  }

  unitAnchorScreen(x: number, y: number): { x: number; y: number } {
    const p = this.toScreenPosition(x, y);
    return { x: p.x, y: p.y - 18 };
  }

  getPortalGateScreen(): { x: number; y: number } {
    return this.toScreenPosition(PORTAL_POS.x, PORTAL_POS.y - 0.02);
  }

  getPortalScreenAnchor(): { x: number; y: number } {
    // 兼容旧验证脚本：裂隙门坡道下方的开战交互锚点
    return this.toScreenPosition(PORTAL_POS.x, PORTAL_POS.y + 0.26);
  }

  /** 工业龙门顶冠上方净空锚点：开战横匾专用。 */
  getPortalCrownScreen(): { x: number; y: number } {
    const m = this.metrics();
    const p = toScreen(m, PORTAL_POS.x, PORTAL_POS.y);
    const scale = Math.min(1.15, Math.max(0.9, m.w / 1180));
    const topLocal = p.py + 40 - 146 * scale - 16;
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: rect.left + (p.px / this.w) * rect.width,
      y: rect.top + (topLocal / this.h) * rect.height,
    };
  }

  portalHit(clientX: number, clientY: number): boolean {
    const c = this.toScreenPosition(PORTAL_POS.x, PORTAL_POS.y);
    const dx = Math.abs(clientX - c.x);
    const dy = clientY - (c.y - 34);
    return dx < 72 && dy > -92 && dy < 54;
  }

  private barH(): number {
    return Math.round(Math.max(34, Math.min(38, this.h * 0.042)));
  }

  private getRestartLocalRect(): { x: number; y: number; w: number; h: number } {
    const bh = this.barH();
    return { x: 12, y: this.h - bh + 5, w: 152, h: bh - 10 };
  }

  restartHit(clientX: number, clientY: number): boolean {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    const r = this.getRestartLocalRect();
    return lx >= r.x && lx <= r.x + r.w && ly >= r.y && ly <= r.y + r.h;
  }

  getRestartScreenCenter(): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const r = this.getRestartLocalRect();
    return {
      x: rect.left + r.x + r.w / 2,
      y: rect.top + r.y + r.h / 2,
    };
  }

  getRestartButtonScreenRect(): { left: number; top: number; right: number; bottom: number } {
    const rect = this.canvas.getBoundingClientRect();
    const r = this.getRestartLocalRect();
    return {
      left: rect.left + r.x,
      top: rect.top + r.y,
      right: rect.left + r.x + r.w,
      bottom: rect.top + r.y + r.h,
    };
  }

  private overcapShakeT = 0;

  /** 开战被超编拦截时，温和抖动超编单位。 */
  shakeOvercap(): void {
    this.overcapShakeT = 0.55;
  }

  private portalHover = false;

  setPortalHover(on: boolean): void {
    this.portalHover = on;
  }

  popIn(uid: number): void {
    this.popT.set(uid, this.clock);
  }

  pickUnit(run: Run, clientX: number, clientY: number): Unit | null {
    const rect = this.canvas.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * this.w;
    const py = ((clientY - rect.top) / rect.height) * this.h;
    const m = this.metrics();
    let best: Unit | null = null;
    let bestD = 40;
    for (const u of run.fieldUnits()) {
      const { px: ux, py: uy } = toScreen(m, u.pos.x, u.pos.y);
      const d = Math.hypot(px - ux, py - (uy - 28));
      if (d < bestD) {
        bestD = d;
        best = u;
      }
    }
    return best;
  }

  pickEnemy(battle: Battle, clientX: number, clientY: number): BattleEnemy | null {
    const rect = this.canvas.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * this.w;
    const py = ((clientY - rect.top) / rect.height) * this.h;
    const m = this.metrics();
    let best: BattleEnemy | null = null;
    let bestD = 56;
    for (const e of battle.enemies) {
      const { px: ex, py: ey } = toScreen(m, e.x, e.y);
      const d = Math.hypot(px - ex, py - (ey - 28));
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  render(
    run: Run,
    battle: Battle | null,
    tab: SceneTab,
    time: number,
    drag: DragVisual | null,
    _mouse: { x: number; y: number; inside: boolean },
    hidden?: ReadonlySet<number>,
    restartUi?: { can: boolean; hover: boolean },
    pipeUi?: PipeUi,
  ): void {
    this.clock = time;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    if (tab === 'shop') {
      this.drawShop(time, run);
      return;
    }
    this.drawField(run, battle, time, drag, hidden, restartUi, pipeUi);
    if (tab === 'stats') {
      ctx.fillStyle = 'rgba(16,20,32,0.55)';
      ctx.fillRect(0, 0, this.w, this.h);
    }
  }

  // ── 像素壁纸烘焙 ────────────────────────────────────────────
  private ensureScene(act: number, timeStr: string, restartState: number): HTMLCanvasElement {
    const key = `${act}:${timeStr}:${restartState}:${this.blissImg ? 'bliss' : 'fallback'}`;
    if (this.sceneCache && this.sceneKey === key) return this.sceneCache;
    const pix = new Pix(WALL_W, WALL_H);
    this.bakeXpDesktop(pix, act);
    this.sceneCache = pix.canvas;
    this.sceneKey = key;
    return pix.canvas;
  }

  debugTaskbar(): { timeStr: string; restartState: number } {
    return { timeStr: this.lastTaskbarTime, restartState: this.lastRestartState };
  }

  private verticalGradient(pix: Pix, y0: number, y1: number, stops: [number, string][]): void {
    const parse = (hex: string): [number, number, number] => {
      const raw = hex.replace('#', '');
      return [parseInt(raw.slice(0, 2), 16), parseInt(raw.slice(2, 4), 16), parseInt(raw.slice(4, 6), 16)];
    };
    for (let y = y0; y < y1; y++) {
      let a = stops[0];
      let b = stops[stops.length - 1];
      for (let i = 0; i < stops.length - 1; i++) {
        if (y >= stops[i][0] && y <= stops[i + 1][0]) {
          a = stops[i];
          b = stops[i + 1];
          break;
        }
      }
      const t = (y - a[0]) / Math.max(1, b[0] - a[0]);
      const ca = parse(a[1]);
      const cb = parse(b[1]);
      const r = Math.round(ca[0] + (cb[0] - ca[0]) * t);
      const g = Math.round(ca[1] + (cb[1] - ca[1]) * t);
      const bl = Math.round(ca[2] + (cb[2] - ca[2]) * t);
      pFill(pix, 0, y, WALL_W, 1, `rgb(${r},${g},${bl})`);
    }
  }

  private bakeXpDesktop(pix: Pix, act: number): void {
    const taskY = WALL_H - 14;
    if (this.blissImg) {
      pix.ctx.save();
      pix.ctx.imageSmoothingEnabled = false;
      pix.ctx.drawImage(this.blissImg, 0, 0, WALL_W, WALL_H - 1);
      pix.ctx.restore();
    } else {
      // 素材尚未加载时的纯净 Bliss 色彩兜底
      this.verticalGradient(pix, 0, 128, [
        [0, '#1A54C6'],
        [30, '#498CED'],
        [70, '#9CC6F7'],
        [128, '#CFE4FB'],
      ]);
      pEllipse(pix, 58, 26, 30, 8, '#EAF4FC');
      pEllipse(pix, 288, 38, 40, 10, '#DCEBF8');
      for (let x = 0; x < WALL_W; x++) {
        const ridge = Math.round(98 + ((x - 90) * 28) / 270 > 0 ? 98 + ((x - 90) * 28) / 270 : 108 - (90 - x) * 0.1);
        pFill(pix, x, ridge, 1, 160 - ridge, '#76C734');
        pFill(pix, x, ridge + 30, 1, 160 - ridge - 30, '#51A024');
        pFill(pix, x, 160, 1, taskY - 160, '#38741A');
      }
    }
    if (act === 2) {
      pix.ctx.save();
      pix.ctx.fillStyle = 'rgba(255,150,70,0.22)';
      pix.ctx.fillRect(0, 0, WALL_W, taskY);
      pix.ctx.restore();
    } else if (act === 3) {
      pix.ctx.save();
      pix.ctx.fillStyle = 'rgba(12,18,48,0.55)';
      pix.ctx.fillRect(0, 0, WALL_W, taskY);
      pix.ctx.restore();
    }
  }

  // ── 战场 ────────────────────────────────────────────────────
  private drawField(
    run: Run,
    battle: Battle | null,
    time: number,
    drag: DragVisual | null,
    hidden?: ReadonlySet<number>,
    restartUi?: { can: boolean; hover: boolean },
    pipeUi?: PipeUi,
  ): void {
    const ctx = this.ctx;
    const act = run.act();
    const timeStr = getBeijingTimeHHMM();
    const restartState = !restartUi?.can ? 0 : restartUi.hover ? 2 : 1;
    this.lastTaskbarTime = timeStr;
    this.lastRestartState = restartState;
    const scene = this.ensureScene(act, timeStr, restartState);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(scene, 0, 0, this.w, this.h);
    ctx.restore();
    this.drawAmbient(act, time, run);
    const m = this.metrics();
    this.drawPrepZones(run, battle, time, m, drag);
    this.drawCore(run, battle, time, m);
    this.drawPortal(run, battle, time, m);
    if (battle) this.drawMireZone(battle, time, m);
    if (battle) this.drawPipeline(battle, time, m);
    this.drawPipeLinks(run, battle, time, m, pipeUi);
    if (drag && drag.mode === 'move') {
      const { px, py } = toScreen(m, drag.x, drag.y);
      ctx.save();
      ctx.globalAlpha = 0.5;
      drawPixelEllipse(ctx, px, py + 2, 26, 8, '#38D6C4');
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#38D6C4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px, py + 2, 26, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const allies: { u: Unit; bp?: BattleAlly }[] = [];
    if (battle) {
      for (const a of battle.allies) {
        if (a.unit) allies.push({ u: a.unit, bp: a });
        else allies.push({ u: this.tempUnit(a), bp: a });
      }
    } else {
      for (const u of run.fieldUnits()) allies.push({ u });
    }
    interface EntityDraw {
      y: number;
      draw: () => void;
    }
    const draws: EntityDraw[] = [];
    if (battle) {
      for (const e of battle.enemies) {
        draws.push({ y: e.y, draw: () => this.drawEnemy(e, time, m, battle) });
      }
    }
    for (const item of allies) {
      if (hidden?.has(item.u.uid)) continue;
      const x = item.bp ? item.bp.x : item.u.pos.x;
      const y = item.bp ? item.bp.y : item.u.pos.y;
      draws.push({
        y: y,
        draw: () => {
          const isDrag = drag && drag.uid === item.u.uid;
          this.drawAllyUnit(item.u, item.bp ?? null, x, y, time, m, isDrag ? 0.35 : 1);
        },
      });
    }
    draws.sort((a, b) => a.y - b.y);
    for (const d of draws) d.draw();
    this.drawPipeOverlay(run, battle, m, pipeUi);
    if (!battle && run.phase === 'prep') {
      this.overcapShakeT = Math.max(0, this.overcapShakeT - 0.016);
      const over = run.fieldUnits().slice(run.popCap);
      const shakeX = this.overcapShakeT > 0 ? Math.sin(time * 46) * 4 : 0;
      for (const u of over) {
        const { px, py } = toScreen(m, u.pos.x, u.pos.y);
        ctx.save();
        ctx.translate(shakeX, 0);
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = '#F97316';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.ellipse(px, py + 2, 30, 11, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        drawRoundText(ctx, '超编', px, py - this.allySize(u) - 24, 11, '#FF9E4D', 'center', true, false);
        ctx.restore();
      }
    }
    if (battle) {
      for (const e of battle.enemies) {
        if (e.isBoss || e.hp <= 0) continue;
        const { px, py } = toScreen(m, e.x, e.y);
        const size = this.enemySize(e);
        const w = e.variant === 'elite' ? 48 : 36;
        const h = e.variant === 'elite' ? 8 : 6;
        const trail = this.trailFor(e.id, Math.max(0, e.hp / e.maxHp));
        this.drawUnitBar(px - w / 2, py - size - (e.variant === 'elite' ? 14 : 10), w, h, Math.max(0, e.hp / e.maxHp), trail, Math.max(0, e.shield / e.maxHp), '#EF4444');
      }
      for (const a2 of battle.allies) {
        if (a2.hp <= 0) continue;
        const { px, py } = toScreen(m, a2.x, a2.y);
        const size = this.allySize(a2.unit);
        const w = a2.temp ? 32 : 44;
        const h = a2.temp ? 5 : 7;
        const ratio = Math.max(0, a2.hp / a2.maxHp);
        const trail = this.trailFor(a2.id, ratio);
        this.drawUnitBar(px - w / 2, py - size - 6, w, h, ratio, trail, Math.max(0, a2.shield / a2.maxHp), '#22C55E', Math.max(0, Math.min(1, a2.energy / Math.max(1, a2.maxEnergy))));
      }
    }
    if (drag) {
      const target = drag.targetUid ? run.units.find((u) => u.uid === drag.targetUid) : null;
      if (target) {
        const { px, py } = toScreen(m, target.pos.x, target.pos.y);
        const colors = { star: '#FFC94D', devour: '#B07CFF', move: '#38D6C4' } as const;
        const c = colors[drag.mode ?? 'move'];
        ctx.save();
        ctx.globalAlpha = 0.9;
        for (let i = 0; i < 2; i++) {
          ctx.strokeStyle = c;
          ctx.lineWidth = 2.6 - i;
          const rx = 26 + i * 6 + Math.sin(time * 6) * 2;
          ctx.beginPath();
          ctx.ellipse(px, py, rx, rx * 0.36, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
        sparkle(ctx, px, py - 52, 4, c);
      }
      const ghost = run.units.find((u) => u.uid === drag.uid);
      if (ghost) {
        this.drawAllyUnit(ghost, null, drag.x, drag.y, time, m, 0.9, true);
      }
    }
    if (battle) {
      this.drawProjectiles(battle, m);
      this.drawZones(battle, time, m);
      this.drawEffects(battle, time, m);
      this.drawFloats(battle, m);
      if (battle.boss && battle.elapsed < 0.8) {
        // Boss 登场：屏幕边缘暗角压迫 0.8s
        const p = 1 - battle.elapsed / 0.8;
        ctx.save();
        const grad = ctx.createRadialGradient(this.w * 0.45, this.h * 0.5, this.w * 0.24, this.w * 0.45, this.h * 0.5, this.w * 0.78);
        grad.addColorStop(0, 'rgba(20,24,34,0)');
        grad.addColorStop(1, `rgba(20,24,34,${0.42 * p})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, this.w, this.h);
        ctx.restore();
      }
      this.drawBossBar(battle, time);
      this.drawAuditMarker(battle, time, m);
      this.drawMutationBanner(battle);
      if (battle.elapsed < 2.8) this.drawWaveBanner(battle, time, run);
    }
    this.drawTacticalBar(run, battle, time, restartUi);
  }

  /** 备战期草坡战术分区：后排远程安全区 / 前排阻挡交火线。 */
  private drawPrepZones(
    run: Run,
    battle: Battle | null,
    time: number,
    m: FieldMetrics,
    drag: DragVisual | null,
  ): void {
    if (battle || run.phase !== 'prep') return;
    const ctx = this.ctx;
    const emphasis = drag && drag.mode === 'move' ? 0.44 : 0.28;
    const top = m.y0 + m.h * 0.03;
    const bot = m.y1 + 10;
    const backX = toScreen(m, 0.28, 0).px;
    const frontX = toScreen(m, 0.42, 0).px;
    ctx.save();
    // 柔和草色分区带
    ctx.globalAlpha = emphasis * 0.32;
    ctx.fillStyle = '#BCE8A0';
    ctx.fillRect(m.x0, top, backX - m.x0, bot - top);
    ctx.globalAlpha = emphasis * 0.26;
    ctx.fillStyle = '#F5C96A';
    ctx.fillRect(frontX, top, m.x1 - frontX, bot - top);
    // 像素虚线
    const dashLine = (x: number, color: string) => {
      for (let y = top; y < bot; y += 11) {
        ctx.globalAlpha = emphasis;
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(x), Math.round(y + Math.sin(time * 1.4 + y * 0.05) * 1.2), 2, 5);
      }
    };
    dashLine(backX, '#EAF7E2');
    dashLine(frontX, '#FFE9C4');
    // 两端小箭头
    ctx.globalAlpha = emphasis + 0.18;
    ctx.fillStyle = '#EAF7E2';
    ctx.beginPath();
    ctx.moveTo(backX - 4, top + 3);
    ctx.lineTo(backX + 6, top + 8);
    ctx.lineTo(backX - 4, top + 13);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFE9C4';
    ctx.beginPath();
    ctx.moveTo(frontX + 6, top + 3);
    ctx.lineTo(frontX - 4, top + 8);
    ctx.lineTo(frontX + 6, top + 13);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // 顶部战术标签胶囊
    const tag = (label: string, cx: number, tone: string) => {
      const tw = measureRoundText(ctx, label, 11.5) + 20;
      ctx.save();
      ctx.fillStyle = 'rgba(18,26,20,0.55)';
      ctx.beginPath();
      ctx.roundRect(cx - tw / 2, top + 3, tw, 19, 9);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();
      drawRoundText(ctx, label, cx, top + 12.5, 11.5, tone, 'center', false, false);
      ctx.restore();
    };
    tag('⛺ 后排区 · 远程安全', (m.x0 + backX) / 2, '#DFF5D8');
    tag('⚔ 前排交火线', frontX + 68, '#FFE9C4');
  }

  /** 工作站深石板战术底条：重置按钮 / 实时播报槽 / 战术计时。 */
  private drawTacticalBar(
    run: Run,
    battle: Battle | null,
    time: number,
    restartUi?: { can: boolean; hover: boolean },
  ): void {
    const ctx = this.ctx;
    const bh = this.barH();
    const y = this.h - bh;
    ctx.save();
    const grad = ctx.createLinearGradient(0, y, 0, this.h);
    grad.addColorStop(0, '#2B3444');
    grad.addColorStop(0.35, '#232B39');
    grad.addColorStop(1, '#161C26');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, this.w, bh);
    ctx.fillStyle = '#55647C';
    ctx.fillRect(0, y, this.w, 1);
    ctx.fillStyle = '#0A0E15';
    ctx.fillRect(0, y + 1, this.w, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(0, this.h - 1, this.w, 1);
    for (const sx of [6, this.w - 6]) {
      ctx.fillStyle = '#56606F';
      ctx.beginPath();
      ctx.arc(sx, y + bh / 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // 左端立体重置按钮
    const r = this.getRestartLocalRect();
    const can = !!restartUi?.can;
    const hover = !!restartUi?.hover;
    ctx.fillStyle = '#0B0F15';
    ctx.beginPath();
    ctx.roundRect(r.x, r.y + 2, r.w, r.h, 6);
    ctx.fill();
    const base = can ? (hover ? '#2FB463' : '#1E8A4C') : '#2A303C';
    const base2 = can ? (hover ? '#39C873' : '#27A45B') : '#343B48';
    const bgrad = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    bgrad.addColorStop(0, base2);
    bgrad.addColorStop(1, base);
    ctx.fillStyle = bgrad;
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 6);
    ctx.fill();
    ctx.strokeStyle = can ? '#0C4F2C' : '#1A1F28';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = can ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.12)';
    ctx.fillRect(r.x + 3, r.y + 2, r.w - 6, 1);
    drawRoundText(ctx, '↺', r.x + 17, r.y + r.h / 2, 15, can ? '#EAFBF4' : '#6B7484', 'center', false, false);
    drawRoundText(ctx, '重置备战 · RESTART', r.x + 30, r.y + r.h / 2, 12.5, can ? '#F4FFFA' : '#7C8595', 'left', false, false);
    // 中段实时播报槽
    const slotX = r.x + r.w + 12;
    const timerW = 126;
    const slotW = this.w - timerW - 24 - slotX;
    if (slotW > 140) {
      ctx.fillStyle = '#10151E';
      ctx.beginPath();
      ctx.roundRect(slotX, r.y, slotW, r.h, 5);
      ctx.fill();
      ctx.strokeStyle = '#0A0E15';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = 'rgba(103,232,249,0.10)';
      ctx.fillRect(slotX + 2, r.y + 2, slotW - 4, 1);
      ctx.save();
      ctx.beginPath();
      ctx.rect(slotX + 4, r.y, slotW - 8, r.h);
      ctx.clip();
      let status: string;
      let tone = '#BFE8D8';
      if (battle) {
        const warn = battle.mutationWarn;
        const def = warn ? MUTATIONS.find((x) => x.id === warn.id) : null;
        if (def) {
          status = `⚠ 需求变更【${def.name}】· ${battle.enemies.length} 份工单在途`;
          tone = '#FFC9A3';
        } else {
          status = `● 交战中 · WAVE ${battle.wave} · 场上工单剩余 ${battle.enemies.length}`;
          tone = '#FFB4B4';
        }
      } else if (run.phase === 'prep') {
        status = `● 备战中：拉杆召唤或拖拽合成 · 编队 ${run.fieldCount()}/${run.popCap} · 核心耐久 ${Math.max(0, run.hp)}/${run.maxHp}`;
      } else {
        status = '战报整理中 · 可打开右上遥测复盘本波';
      }
      drawRoundText(ctx, status, slotX + 10, r.y + r.h / 2, 12, tone, 'left', false, false);
      ctx.restore();
    }
    // 右端战术计时
    let timer: string;
    let timerTone = '#9FB4D8';
    if (battle) {
      const total = Math.max(0, Math.floor(battle.elapsed));
      timer = `⏱ ${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
      timerTone = battle.boss ? '#FFB4B4' : '#FFD166';
    } else if (run.phase === 'prep') {
      timer = '⏱ STANDBY';
    } else {
      timer = '⏱ READY';
    }
    drawRoundText(ctx, timer, this.w - 14, r.y + r.h / 2, 13, timerTone, 'right', true, false);
    ctx.restore();
    void time;
  }

  // ── 需求变更可视化 ──────────────────────────────────────────
  private drawMireZone(battle: Battle, time: number, m: FieldMetrics): void {
    if (battle.mireT <= 0) return;
    const ctx = this.ctx;
    const x0 = toScreen(m, 0.36, 0).px;
    const x1 = toScreen(m, 0.62, 0).px;
    const top = m.y0 + m.h * 0.06;
    const bot = m.y1;
    const fade = Math.min(1, battle.mireT / 1.2);
    ctx.save();
    ctx.globalAlpha = 0.34 * fade;
    const grad = ctx.createLinearGradient(x0, top, x1, bot);
    grad.addColorStop(0, '#7E22CE');
    grad.addColorStop(0.5, '#BE185D');
    grad.addColorStop(1, '#581C87');
    ctx.fillStyle = grad;
    ctx.fillRect(x0, top, x1 - x0, bot - top);
    ctx.globalAlpha = 0.62 * fade;
    ctx.strokeStyle = '#F0ABFC';
    ctx.lineWidth = 1;
    for (let gx = x0; gx <= x1; gx += 22) {
      ctx.beginPath();
      ctx.moveTo(gx, top);
      ctx.lineTo(gx, bot);
      ctx.stroke();
    }
    for (let gy = top; gy <= bot; gy += 22) {
      ctx.beginPath();
      ctx.moveTo(x0, gy);
      ctx.lineTo(x1, gy);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.9 * fade;
    ctx.strokeStyle = '#F5D0FE';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(x0, top, x1 - x0, bot - top);
    ctx.setLineDash([]);
    for (let i = 0; i < 6; i++) {
      const sx = x0 + ((Math.sin(time * 2.6 + i * 1.7) + 1) / 2) * (x1 - x0);
      const sy = bot - ((time * 22 + i * 31) % (bot - top));
      ctx.fillStyle = i % 2 ? '#E9D5FF' : '#C084FC';
      ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2);
    }
    drawRoundText(ctx, '重构泥潭区 · 攻速 -25% / 远程越区 +30%', (x0 + x1) / 2, top - 10, 10, '#FDF4FF', 'center', false, false);
    ctx.restore();
  }

  private drawWrapped(
    ctx: CanvasRenderingContext2D,
    text: string,
    cx: number,
    y: number,
    maxW: number,
    size: number,
    color: string,
    lineH = 12,
    maxLines = 3,
  ): number {
    const chars = [...text];
    const lines: string[] = [];
    let cur = '';
    for (const ch of chars) {
      const next = cur + ch;
      if (measureRoundText(ctx, next, size) > maxW && cur.length > 0) {
        lines.push(cur);
        cur = ch;
        if (lines.length >= maxLines) break;
      } else {
        cur = next;
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    lines.forEach((line, i) => drawRoundText(ctx, line, cx, y + i * lineH, size, color, 'center', false, false));
    return lines.length;
  }

  private drawMutationBanner(battle: Battle): void {
    const warn = battle.mutationWarn;
    if (!warn) return;
    const def = MUTATIONS.find((x) => x.id === warn.id);
    if (!def) return;
    const ctx = this.ctx;
    const availW = Math.max(300, this.w - this.rightInset);
    const w = Math.min(620, availW * 0.82);
    const x = (availW - w) / 2;
    const y = this.h * 0.19;
    const left = Math.max(0, Math.ceil(warn.dur - warn.t));
    const alpha = Math.min(1, (warn.dur - warn.t) / 0.25);
    ctx.save();
    ctx.globalAlpha = alpha;
    // 先量行数，再绘制紧凑面板
    const meas = ctx;
    let detailLines = 1;
    let hintLines = 1;
    let titleLines = 1;
    if (meas) {
      const count = (text: string, size: number, maxLines: number): number => {
        const chars = [...text];
        let lines = 1;
        let cur = '';
        for (const ch of chars) {
          if (measureRoundText(meas, cur + ch, size) > w - 24 && cur.length > 0) {
            lines += 1;
            cur = ch;
            if (lines >= maxLines) break;
          } else cur += ch;
        }
        return Math.min(maxLines, lines);
      };
      titleLines = count(`【需求变更 · ${def.name}】`, 12, 2);
      detailLines = count(def.detail, 9.8, 3);
      hintLines = count(`应对提示：${def.hint}`, 9.8, 2);
    }
    const panelH = 16 + titleLines * 15 + 14 + detailLines * 12 + 3 + hintLines * 12 + 8;
    ctx.fillStyle = 'rgba(250,249,245,0.97)';
    rrPath(ctx, x, y, w, panelH, 8);
    ctx.fill();
    ctx.strokeStyle = '#2C3340';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = def.color;
    ctx.fillRect(x + 10, y + 5, w - 20, 3);
    let cursorY = y + 18;
    const titleLinesN = this.drawWrapped(ctx, `【需求变更 · ${def.name}】`, x + w / 2, cursorY, w - 24, 12, def.color, 15, 2);
    cursorY += titleLinesN * 15 + 1;
    this.drawWrapped(ctx, `${def.scope} · ${left}s 后生效`, x + w / 2, cursorY, w - 24, 9.5, '#5C6675', 12, 2);
    cursorY += 14;
    const dN = this.drawWrapped(ctx, def.detail, x + w / 2, cursorY, w - 24, 9.8, '#2C3340', 12, 3);
    cursorY += dN * 12 + 3;
    this.drawWrapped(ctx, `应对提示：${def.hint}`, x + w / 2, cursorY, w - 24, 9.8, '#0F6B46', 12, 2);
    ctx.restore();
  }

  private drawAuditMarker(battle: Battle, time: number, m: FieldMetrics): void {
    const audit = battle.audit;
    if (!audit || audit.resolved) return;
    const ally = battle.allies.find((a) => a.id === audit.allyId);
    if (!ally) return;
    const { px, py } = toScreen(m, ally.x, ally.y);
    const size = this.allySize(ally.unit);
    const remain = Math.max(0, audit.dur - audit.t);
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = 0.75 + Math.sin(time * 10) * 0.25;
    ctx.strokeStyle = '#E04832';
    ctx.lineWidth = 2.6;
    const half = size * 0.4;
    const topY = py - size * 0.95;
    const botY = py + 4;
    for (const [bx, by, dx, dy] of [
      [px - half, topY, 1, 1],
      [px + half, topY, -1, 1],
      [px - half, botY, 1, -1],
      [px + half, botY, -1, -1],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(bx + dx * 10, by);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx, by + dy * 10);
      ctx.stroke();
    }
    drawRoundText(ctx, `⚠ ACCOUNT AUDIT ${remain.toFixed(1)}s`, px, topY - 14, 10, '#FF6B57', 'center', false, false);
    ctx.restore();
  }

  // ── 左侧本地主控工作站塔（放大版） ───────────────────────────
  private drawCore(run: Run, battle: Battle | null, time: number, m: FieldMetrics): void {
    const ctx = this.ctx;
    const { px, py } = toScreen(m, CORE_POS.x, CORE_POS.y);
    const hp = battle ? battle.hp : run.hp;
    const maxHp = run.maxHp;
    const ratio = Math.max(0, hp / maxHp);
    const s = Math.min(1.35, Math.max(0.85, m.w / 1160));
    const towerW = Math.round(112 * s);
    const towerH = Math.round(120 * s);
    // 草丛中的投影
    drawPixelEllipse(ctx, px, py + 5, towerW * 0.72, 12, 'rgba(14,18,28,0.42)');
    // 深灰混凝土六角地基垫
    ctx.save();
    ctx.translate(px, py + 5);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const an = Math.PI / 6 + (i / 6) * Math.PI * 2;
      const hx = Math.cos(an) * towerW * 0.66;
      const hy = Math.sin(an) * 13;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fillStyle = '#3A3F48';
    ctx.fill();
    ctx.strokeStyle = '#141820';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#4A505B';
    ctx.beginPath();
    ctx.moveTo(-towerW * 0.5, -2);
    ctx.lineTo(towerW * 0.5, -2);
    ctx.lineTo(towerW * 0.44, 2);
    ctx.lineTo(-towerW * 0.44, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // 黄黑防撞边条
    for (const side of [-1, 1] as const) {
      const bx = px + side * towerW * 0.55;
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#C99A2E' : '#1E242E';
        ctx.fillRect(Math.round(bx - 7 + (side < 0 ? i * 3 : -i * 3)), py + 2 + i, 7, 3);
      }
    }
    // 接地电缆管：从机柜右侧垂到草坡
    ctx.strokeStyle = '#1B2029';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(px + towerW * 0.5, py - 2);
    ctx.quadraticCurveTo(px + towerW * 0.78, py + 6, px + towerW * 0.9, py + 16);
    ctx.stroke();
    ctx.strokeStyle = '#37404F';
    ctx.lineWidth = 2;
    ctx.stroke();
    const pulse = 0.5 + Math.sin(time * 3) * 0.35;
    ctx.fillStyle = `rgba(74,222,128,${pulse})`;
    ctx.fillRect(px + towerW * 0.88, py + 13, 3, 3);
    // 双联机柜底座
    ctx.fillStyle = '#1B2334';
    ctx.fillRect(px - towerW / 2, py - towerH * 0.42, towerW, towerH * 0.46);
    ctx.fillStyle = '#2A3446';
    ctx.fillRect(px - towerW / 2 + 3, py - towerH * 0.42 + 3, towerW - 6, towerH * 0.4);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.strokeRect(px - towerW / 2, py - towerH * 0.42, towerW, towerH * 0.46);
    // 机柜格与散热灯
    for (let side = -1; side <= 1; side += 2) {
      const bx = px + side * towerW * 0.29;
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = '#161E2E';
        ctx.fillRect(bx - towerW * 0.12, py - towerH * 0.38 + i * towerH * 0.12, towerW * 0.24, towerH * 0.09);
        for (let k = 0; k < 3; k++) {
          const on = Math.sin(time * 2.4 + i * 1.7 + k + side) > -0.1;
          ctx.fillStyle = on ? (k === 1 ? '#8FF3FF' : '#4ADE80') : '#233042';
          ctx.fillRect(bx - towerW * 0.09 + k * towerW * 0.06, py - towerH * 0.35 + i * towerH * 0.12, 3, 2);
        }
      }
    }
    // 中央 CRT 主脑塔
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(px - towerW * 0.28, py - towerH * 0.92, towerW * 0.56, towerH * 0.56);
    ctx.fillStyle = '#2E3A50';
    ctx.fillRect(px - towerW * 0.26, py - towerH * 0.9, towerW * 0.52, towerH * 0.52);
    ctx.fillStyle = '#0B1220';
    ctx.fillRect(px - towerW * 0.22, py - towerH * 0.85, towerW * 0.44, towerH * 0.3);
    // 屏幕颜文字与扫描线
    const face = ratio > 0.5 ? 'O w O' : ratio > 0.25 ? 'o _ o' : 'x _ x';
    drawRoundText(ctx, face, px, py - towerH * 0.7, Math.max(8, 10 * s), ratio > 0.25 ? '#7DE3BC' : '#FF8A8A', 'center', false, false);
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#0B1220';
    for (let y = py - towerH * 0.84; y < py - towerH * 0.56; y += 3) ctx.fillRect(px - towerW * 0.2, y, towerW * 0.4, 1);
    ctx.restore();
    // 键盘层与散热格
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(px - towerW * 0.24, py - towerH * 0.52, towerW * 0.48, towerH * 0.05);
    for (let i = 0; i < 6; i++) ctx.fillRect(px - towerW * 0.2 + i * towerW * 0.066, py - towerH * 0.5, towerW * 0.04, 2);
    // 悬浮青蓝算力水晶柱
    const cy = py - towerH * 1.02 + Math.sin(time * 2.1) * 2;
    drawPixelEllipse(ctx, px, cy + 10, 10 * s, 4 * s, 'rgba(56,214,196,0.22)');
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(px, cy - 22 * s);
    ctx.lineTo(px + 9 * s, cy - 4 * s);
    ctx.lineTo(px + 5 * s, cy + 12 * s);
    ctx.lineTo(px - 5 * s, cy + 12 * s);
    ctx.lineTo(px - 9 * s, cy - 4 * s);
    ctx.closePath();
    ctx.fill();
    const crystal = ctx.createLinearGradient(px - 8, cy - 18, px + 8, cy + 10);
    crystal.addColorStop(0, '#E0FDFF');
    crystal.addColorStop(0.5, '#38D6C4');
    crystal.addColorStop(1, '#0891B2');
    ctx.fillStyle = crystal;
    ctx.beginPath();
    ctx.moveTo(px, cy - 19 * s);
    ctx.lineTo(px + 7 * s, cy - 3 * s);
    ctx.lineTo(px + 4 * s, cy + 10 * s);
    ctx.lineTo(px - 4 * s, cy + 10 * s);
    ctx.lineTo(px - 7 * s, cy - 3 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(px - 1, cy - 12 * s, 2, 12 * s);
    // 草丛包裹底座
    const rnd = mulberry32(4242);
    for (let i = 0; i < 26; i++) {
      const gx = px - towerW * 0.6 + rnd() * towerW * 1.2;
      const gy = py + 2 + rnd() * 7;
      ctx.fillStyle = i % 3 === 0 ? '#2A5A12' : i % 3 === 1 ? '#438B1D' : '#5FA827';
      ctx.fillRect(Math.round(gx), Math.round(gy), 2, rnd() > 0.6 ? 3 : 2);
    }
    // 10 格独立分段式装甲血条
    const barW = Math.round(104 * s);
    const barH = Math.round(11 * s);
    const barY = py - towerH * 1.2;
    drawRoundText(ctx, 'LOCALHOST CORE', px, barY - 13, 9.5, '#DFFDFF', 'center', true, false);
    ctx.fillStyle = '#0B0F16';
    ctx.fillRect(px - barW / 2 - 3, barY - 3, barW + 6, barH + 6);
    ctx.fillStyle = '#242C3A';
    ctx.fillRect(px - barW / 2, barY, barW, barH);
    const segGap = Math.max(1, Math.round(1.5 * s));
    const segW = (barW - segGap * 9) / 10;
    const filled = Math.round(ratio * 10);
    for (let i = 0; i < 10; i++) {
      const sx = px - barW / 2 + i * (segW + segGap);
      ctx.fillStyle = i < filled ? (ratio > 0.6 ? '#2FBF71' : ratio > 0.3 ? '#F2B53A' : '#E04832') : '#161C26';
      ctx.fillRect(Math.round(sx), barY + 2, Math.ceil(segW), barH - 4);
      if (i < filled) {
        ctx.fillStyle = 'rgba(255,255,255,0.34)';
        ctx.fillRect(Math.round(sx), barY + 2, Math.ceil(segW), 1);
      }
    }
    ctx.strokeStyle = ratio > 0.3 ? '#5B6472' : '#7A1620';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px - barW / 2 - 1, barY - 1, barW + 2, barH + 2);
    drawRoundText(ctx, `${Math.max(0, hp)}/${maxHp}`, px + barW / 2 + 12, barY + barH / 2, 9.5, '#E6F0FF', 'left', true, false);
    // 健康三段反馈：低血量裂缝火花 / 危急黑烟红警
    if (ratio <= 0.6) {
      ctx.save();
      ctx.globalAlpha = 0.55 + Math.sin(time * 8) * 0.3;
      ctx.fillStyle = '#FFD166';
      ctx.fillRect(px - towerW * 0.18, py - towerH * 0.46, 2, towerH * 0.28);
      ctx.fillRect(px - towerW * 0.12, py - towerH * 0.3, 2, 5);
      ctx.restore();
    }
    if (ratio <= 0.3) {
      ctx.save();
      ctx.globalAlpha = 0.5 + Math.sin(time * 4) * 0.2;
      ctx.strokeStyle = '#FF5C6A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px, py - towerH * 0.35, towerW * 0.62, towerH * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#2A2E36';
      ctx.beginPath();
      ctx.ellipse(px - towerW * 0.2, py - towerH * 1.12 - (time * 12 % 20), 7, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(px - towerW * 0.05, py - towerH * 1.22 - (time * 9 % 24), 5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // 被咬火花
    if (battle && battle.coreFlashT > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, battle.coreFlashT * 2.4);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + time * 9;
        const d = 24 + Math.abs(Math.sin(time * 14 + i)) * 22;
        sparkle(ctx, px + Math.cos(a) * d, py - 40 + Math.sin(a) * d * 0.6, 2.6, i % 2 ? '#FF6B57' : '#FFD166');
      }
      ctx.restore();
    }
  }

  // ── 右侧一体式「维度撕裂 · 异常工单裂隙门」 ──────────────────
  private drawPortal(run: Run, battle: Battle | null, time: number, m: FieldMetrics): void {
    const ctx = this.ctx;
    const { px, py } = toScreen(m, PORTAL_POS.x, PORTAL_POS.y);
    const bossWave = run.wave === 5 || run.wave === 10;
    const hover = this.portalHover && run.phase === 'prep' && !battle;
    const scale = Math.min(1.15, Math.max(0.9, m.w / 1180));
    const gw = Math.round((bossWave ? 124 : 116) * scale);
    const gh = Math.round((bossWave ? 146 : 136) * scale);
    const bottom = py + 40;
    const left = px - gw / 2 + (hover ? Math.sin(time * 44) * 1.6 : 0);
    const top = bottom - gh;
    const cx = left + gw / 2;
    const pulseT = battle ? battle.elapsed - battle.lastSpawnAt : 9;
    const pulse = pulseT >= 0 && pulseT < 0.26 ? 1 - pulseT / 0.26 : 0;
    const pulseColor = battle?.lastSpawnKind === 'boss' ? '#FFD166' : '#FF6B57';
    // 接地暗影
    drawPixelEllipse(ctx, cx - 14, bottom + 12, gw * 0.9, 12, 'rgba(16,20,30,0.32)');
    // 液压底座（黄黑警示）
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(left - 26, bottom - 8);
    ctx.lineTo(left + gw + 20, bottom - 8);
    ctx.lineTo(left + gw + 12, bottom + 10);
    ctx.lineTo(left - 18, bottom + 10);
    ctx.closePath();
    ctx.fillStyle = '#37404F';
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 15; i++) {
      const sx = left - 30 + i * 12;
      ctx.fillStyle = i % 2 === 0 ? '#C99A2E' : '#1E242E';
      ctx.beginPath();
      ctx.moveTo(sx, bottom - 8);
      ctx.lineTo(sx + 7, bottom - 8);
      ctx.lineTo(sx + 3, bottom + 10);
      ctx.lineTo(sx - 4, bottom + 10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
    // 两侧液压活塞与蓝屏乱码块
    for (const side of [-1, 1] as const) {
      const bx = side < 0 ? left - 8 : left + gw - 6;
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(bx, top + 26, 14, gh - 36);
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, top + 26, 14, gh - 36);
      ctx.fillStyle = '#AFC0D8';
      ctx.fillRect(bx + 4, top + 34, 6, 4);
      ctx.fillStyle = side < 0 ? '#67E8F9' : '#F87171';
      const on = Math.sin(time * 6 + side) > 0;
      ctx.fillRect(bx + 4, top + gh - 26, 6, 3);
      if (on) {
        ctx.save();
        ctx.globalAlpha = 0.4;
        drawPixelEllipse(ctx, bx + 7, top + gh - 24, 9, 5, side < 0 ? '#67E8F9' : '#F87171');
        ctx.restore();
      }
      // 故障乱码蓝块
      for (let i = 0; i < 3; i++) {
        const gy = top + 20 + i * 17 + Math.sin(time * 5 + i + side) * 2;
        ctx.fillStyle = i % 2 ? '#2563EB' : '#0EA5E9';
        ctx.fillRect(bx - (side < 0 ? 5 : -10) + Math.round(Math.sin(time * 7 + i) * 3), gy, 4, 3);
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(bx - (side < 0 ? 3 : -8), gy + 1, 2, 1);
      }
    }
    // 拱形钢门框
    ctx.save();
    ctx.fillStyle = '#233043';
    ctx.beginPath();
    ctx.roundRect(left, top, gw, gh - 8, 7);
    ctx.fill();
    ctx.strokeStyle = '#0B1220';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#3B4E68';
    ctx.fillRect(left + 3, top + 4, 3, gh - 18);
    // 顶部故障屏
    const screenW = gw - 26;
    ctx.fillStyle = '#05070C';
    ctx.roundRect(left + 13, top + 7, screenW, 17, 3);
    ctx.fill();
    ctx.strokeStyle = pulse > 0 ? pulseColor : hover ? '#F59E0B' : '#7A1620';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const bx2 = left + 17 + i * (screenW / 8);
      ctx.fillStyle = i % 3 === 0 ? '#2563EB' : i % 3 === 1 ? '#0EA5E9' : '#E04832';
      const bh = 2 + Math.floor((Math.sin(time * 9 + i) + 1) * 2);
      ctx.fillRect(Math.round(bx2), top + 9, 3, bh);
    }
    drawRoundText(
      ctx,
      battle ? '⚠ 阻塞流量涌入中' : bossWave ? '死线裂隙 · BOSS 封条' : 'INGRESS · 异常裂隙',
      left + 13 + screenW / 2,
      top + 16,
      8,
      battle ? '#FF6B6B' : '#FFD7A8',
      'center',
      false,
      false,
    );
    // 裂隙本体（锯齿多边形）
    const riftX = left + 20;
    const riftW = gw - 40;
    const riftTop = top + 30;
    const riftBot = bottom - 34;
    const jag = (y: number, side: -1 | 1, seed: number): number => {
      const base = side < 0 ? riftX + Math.sin((y - riftTop) * 0.16 + seed) * 6 : riftX + riftW + Math.sin((y - riftTop) * 0.14 + seed + 2) * 6;
      return base + (Math.sin(y * 0.9 + seed + time * 3) > 0.5 ? side * 2 : 0);
    };
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(riftX, riftTop);
    for (let y = riftTop; y <= riftBot; y += 9) ctx.lineTo(jag(y, -1, 1.2), y);
    ctx.lineTo(riftX + riftW, riftBot);
    for (let y = riftBot; y >= riftTop; y -= 9) ctx.lineTo(jag(y, 1, 4.6), y);
    ctx.lineTo(riftX + riftW, riftTop);
    ctx.closePath();
    const riftGrad = ctx.createLinearGradient(0, riftTop, 0, riftBot);
    riftGrad.addColorStop(0, '#120A1E');
    riftGrad.addColorStop(0.45, '#3B0764');
    riftGrad.addColorStop(1, '#05070C');
    ctx.fillStyle = riftGrad;
    ctx.fill();
    ctx.strokeStyle = hover ? '#FBBF24' : '#7C3AED';
    ctx.lineWidth = 2;
    ctx.stroke();
    // 幽紫旋涡
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 4; i++) {
      const a = time * 1.6 + i * 1.4;
      const rx = riftW * (0.22 + i * 0.07);
      const ry = (riftBot - riftTop) * (0.16 + i * 0.05);
      ctx.strokeStyle = i % 2 ? 'rgba(192,132,252,0.4)' : 'rgba(88,28,135,0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, riftBot - (riftBot - riftTop) * 0.42, rx, ry, Math.sin(a) * 0.4, 0, Math.PI * 2);
      ctx.stroke();
    }
    // 窥视红眼
    const eyeY = riftTop + (riftBot - riftTop) * 0.4;
    for (const side of [-1, 1] as const) {
      const ex = cx + side * riftW * 0.17;
      const glow = 0.6 + Math.sin(time * 3 + side) * 0.25;
      ctx.save();
      ctx.globalAlpha = glow;
      drawPixelEllipse(ctx, ex, eyeY, 7, 4, '#7F1D1D');
      ctx.fillStyle = '#FF3B3B';
      ctx.fillRect(Math.round(ex) - 3, Math.round(eyeY) - 1, 6, 3);
      ctx.fillStyle = '#FFE4E6';
      ctx.fillRect(Math.round(ex), Math.round(eyeY) - 1, 1, 1);
      ctx.restore();
    }
    ctx.restore();
    // 猩红电弧
    for (let i = 0; i < 2; i++) {
      const ax = cx + Math.sin(time * 5 + i * 2.4) * riftW * 0.28;
      const ay = riftTop + (riftBot - riftTop) * (0.2 + i * 0.35);
      ctx.strokeStyle = i === 0 ? 'rgba(255,90,90,0.75)' : 'rgba(255,196,120,0.6)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + 8, ay + 6);
      ctx.lineTo(ax - 5, ay + 12);
      ctx.lineTo(ax + 4, ay + 18);
      ctx.stroke();
    }
    ctx.restore();
    // 顶部工业龙门横梁 + 双旋转警示灯（开战横匾锚定其上）
    const crownY = top - 18;
    ctx.fillStyle = '#2A3342';
    ctx.fillRect(left - 16, crownY, gw + 32, 15);
    ctx.strokeStyle = '#0B1220';
    ctx.lineWidth = 2;
    ctx.strokeRect(left - 16, crownY, gw + 32, 15);
    ctx.fillStyle = '#3E4A5E';
    ctx.fillRect(left - 13, crownY + 2, gw + 26, 2);
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#C99A2E' : '#1E242E';
      ctx.fillRect(left - 12 + i * ((gw + 24) / 9), crownY + 12, (gw + 24) / 18, 3);
    }
    drawRoundText(ctx, 'INGRESS · 工业龙门', cx, crownY + 7, 8, '#C9D6E8', 'center', false, false);
    for (const side of [-1, 1] as const) {
      const lx = side < 0 ? left - 11 : left + gw + 11;
      const ly = crownY + 6;
      ctx.fillStyle = '#141820';
      ctx.beginPath();
      ctx.arc(lx, ly, 5.5, 0, Math.PI * 2);
      ctx.fill();
      const on = Math.sin(time * 5 + side * 1.4) > 0;
      ctx.fillStyle = on ? (side < 0 ? '#FBBF24' : '#F87171') : '#4B5464';
      ctx.beginPath();
      ctx.arc(lx, ly, 3.4, 0, Math.PI * 2);
      ctx.fill();
      if (on) {
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = side < 0 ? '#FDE68A' : '#FCA5A5';
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + side * 16, ly - 8);
        ctx.lineTo(lx + side * 16, ly + 8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    // 液压立柱连接冠梁
    ctx.strokeStyle = '#3E4A5E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(left - 2, crownY + 14);
    ctx.lineTo(left - 2, top + 30);
    ctx.moveTo(left + gw + 2, crownY + 14);
    ctx.lineTo(left + gw + 2, top + 30);
    ctx.stroke();
    // 底部像素机械铭牌：开战交互
    const plaqueW = Math.min(gw + 26, 150);
    const plaqueY = bottom - 25;
    ctx.save();
    ctx.fillStyle = battle ? 'rgba(40,10,14,0.94)' : hover ? '#FDE68A' : '#141B26';
    ctx.beginPath();
    ctx.roundRect(cx - plaqueW / 2, plaqueY, plaqueW, 20, 4);
    ctx.fill();
    ctx.strokeStyle = battle ? '#FF6B57' : hover ? '#B45309' : '#3B4E68';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    const label = battle
      ? '⚠ INGRESS · 阻塞涌入'
      : run.phase === 'prep'
        ? bossWave
          ? '☠ INGRESS · BOSS 封条'
          : 'INGRESS GATE · 待拉闸'
        : 'STANDBY';
    drawRoundText(ctx, label, cx, plaqueY + 10, 9.5, battle ? '#FFB4B4' : hover ? '#451A03' : '#E6EDF7', 'center', false, false);
    ctx.restore();
    // 刷怪脉冲
    if (pulse > 0) {
      ctx.save();
      ctx.globalAlpha = pulse * 0.9;
      for (let k = 0; k < 2; k++) {
        const rr = (1 - pulse) * (riftW * (0.32 + k * 0.18)) + 6;
        ctx.strokeStyle = k === 0 ? '#FF6B57' : '#67E8F9';
        ctx.lineWidth = 2.4 - k;
        ctx.beginPath();
        ctx.ellipse(cx, riftBot - 20, rr, rr * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (battle && battle.rush429T > 0) {
      ctx.save();
      ctx.globalAlpha = 0.7 + Math.sin(time * 12) * 0.3;
      drawRoundText(ctx, '⚠ 429 并发洪流警报', cx, top - 12, 11, '#E04832', 'center', false, false);
      ctx.restore();
    }
  }

  // ── MCP 工作流管道：贴地光纤 + 流动数据包 ─────────────────
  private pipePositions(run: Run, battle: Battle | null): Map<number, { x: number; y: number }> {
    const map = new Map<number, { x: number; y: number }>();
    if (battle) {
      for (const a of battle.allies) map.set(a.id, { x: a.x, y: a.y });
    } else {
      for (const u of run.units) map.set(u.uid, { x: u.pos.x, y: u.pos.y });
    }
    return map;
  }

  private pipeCurve(a: { px: number; py: number }, b: { px: number; py: number }): { cx: number; cy: number } {
    return { cx: (a.px + b.px) / 2, cy: Math.min(a.py, b.py) - 26 };
  }

  private drawPipeLinks(
    run: Run,
    battle: Battle | null,
    time: number,
    m: FieldMetrics,
    pipeUi?: PipeUi,
  ): void {
    const links = battle ? battle.pipes : run.phase === 'prep' ? run.pipes : [];
    if (links.length === 0 && !pipeUi?.fromUid) return;
    const ctx = this.ctx;
    const pos = this.pipePositions(run, battle);
    links.forEach((link, i) => {
      const from = pos.get(link.fromUid);
      const to = pos.get(link.toUid);
      if (!from || !to) return;
      const a = toScreen(m, from.x, from.y);
      const b = toScreen(m, to.x, to.y);
      const { cx, cy } = this.pipeCurve(a, b);
      const hovered = pipeUi?.hoverPipe === i;
      ctx.save();
      // 贴地暗色管槽
      ctx.strokeStyle = 'rgba(15,23,42,0.5)';
      ctx.lineWidth = hovered ? 9 : 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.px, a.py + 2);
      ctx.quadraticCurveTo(cx, cy + 2, b.px, b.py + 2);
      ctx.stroke();
      // 蓝青光纤主体
      const grad = ctx.createLinearGradient(a.px, a.py, b.px, b.py);
      grad.addColorStop(0, hovered ? '#FDBA74' : '#38BDF8');
      grad.addColorStop(1, hovered ? '#F97316' : '#2563EB');
      ctx.strokeStyle = grad;
      ctx.lineWidth = hovered ? 4 : 3;
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.quadraticCurveTo(cx, cy, b.px, b.py);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(224,242,254,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(a.px, a.py - 1);
      ctx.quadraticCurveTo(cx, cy - 1, b.px, b.py - 1);
      ctx.stroke();
      // 流动 Token 数据包（上游 → 下游）
      const q = (t: number): { x: number; y: number } => {
        const inv = 1 - t;
        return {
          x: inv * inv * a.px + 2 * inv * t * cx + t * t * b.px,
          y: inv * inv * a.py + 2 * inv * t * cy + t * t * b.py,
        };
      };
      const pulse = (time * 0.42 + i * 0.37) % 1;
      const p = q(pulse);
      ctx.fillStyle = '#0EA5E9';
      ctx.fillRect(Math.round(p.x) - 3, Math.round(p.y) - 2, 6, 4);
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 2, 2);
      // 方向箭头
      const tip = q(0.86);
      const prev = q(0.8);
      const ang = Math.atan2(tip.y - prev.y, tip.x - prev.x);
      ctx.fillStyle = hovered ? '#F97316' : '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.lineTo(tip.x - Math.cos(ang - 0.5) * 7, tip.y - Math.sin(ang - 0.5) * 7);
      ctx.lineTo(tip.x - Math.cos(ang + 0.5) * 7, tip.y - Math.sin(ang + 0.5) * 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
    // 连线预览：从上游手柄到光标
    if (pipeUi?.fromUid) {
      const from = pos.get(pipeUi.fromUid);
      if (from) {
        const a = toScreen(m, from.x, from.y);
        const cursor = pipeUi.cursor;
        ctx.save();
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        if (cursor) ctx.lineTo(cursor.x, cursor.y);
        ctx.stroke();
        ctx.setLineDash([]);
        drawPixelEllipse(ctx, a.px, a.py, 12, 5, '#38BDF8');
        ctx.restore();
      }
    }
  }

  /** 管道手柄与三级终端徽记：绘制在角色之上，确保清晰可见。 */
  private drawPipeOverlay(run: Run, battle: Battle | null, m: FieldMetrics, pipeUi?: PipeUi): void {
    const ctx = this.ctx;
    const pos = this.pipePositions(run, battle);
    if (!battle && run.phase === 'prep') {
      const handleFor = (uid: number, color: string): void => {
        const p = pos.get(uid);
        if (!p) return;
        const s = toScreen(m, p.x, p.y);
        drawPixelEllipse(ctx, s.px + 22, s.py - 16, 10, 10, '#0F172A');
        drawPixelEllipse(ctx, s.px + 22, s.py - 16, 8, 8, color);
        drawRoundText(ctx, '◈', s.px + 22, s.py - 16, 10, '#F0F9FF', 'center', false, false);
      };
      if (pipeUi?.hoverUid) handleFor(pipeUi.hoverUid, '#38BDF8');
      if (pipeUi?.fromUid) handleFor(pipeUi.fromUid, '#F59E0B');
    }
    const terminalUids = battle
      ? battle.terminalUids
      : new Set(run.units.filter((u) => run.pipeTerminal(u.uid)).map((u) => u.uid));
    for (const uid of terminalUids) {
      const p = pos.get(uid);
      if (!p) continue;
      const s = toScreen(m, p.x, p.y);
      const unit = run.units.find((u) => u.uid === uid) ?? null;
      const y = s.py - this.allySize(unit) - 40;
      ctx.save();
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.roundRect(s.px - 24, y - 7, 48, 15, 7);
      ctx.fill();
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 1;
      ctx.stroke();
      drawRoundText(ctx, '终端 +25%', s.px, y, 9, '#451A03', 'center', false, false);
      ctx.restore();
    }
  }

  /** 命中检测：备战期右键点击管道即可无损断开。 */
  pickPipe(run: Run, clientX: number, clientY: number): number {
    if (run.pipes.length === 0) return -1;
    const rect = this.canvas.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * this.w;
    const py = ((clientY - rect.top) / rect.height) * this.h;
    const m = this.metrics();
    const pos = this.pipePositions(run, null);
    let best = -1;
    let bestD = 14;
    run.pipes.forEach((link, i) => {
      const from = pos.get(link.fromUid);
      const to = pos.get(link.toUid);
      if (!from || !to) return;
      const a = toScreen(m, from.x, from.y);
      const b = toScreen(m, to.x, to.y);
      const { cx, cy } = this.pipeCurve(a, b);
      for (let s = 0; s <= 12; s++) {
        const t = s / 12;
        const inv = 1 - t;
        const x = inv * inv * a.px + 2 * inv * t * cx + t * t * b.px;
        const y = inv * inv * a.py + 2 * inv * t * cy + t * t * b.py;
        const d = Math.hypot(px - x, py - y);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
    });
    return best;
  }

  /** 前后端流水线：后排与前排之间的蓝色数据流连线。 */
  private drawPipeline(battle: Battle, time: number, m: FieldMetrics): void {    if (!battle.pipeline) return;
    const ctx = this.ctx;
    const back = battle.allies.filter((a) => !a.temp && a.range > 0.1);
    const front = battle.allies.filter((a) => !a.temp && a.range <= 0.1);
    if (back.length === 0 || front.length === 0) return;
    ctx.save();
    for (const b of back) {
      let target = front[0];
      let best = Infinity;
      for (const f of front) {
        const d = Math.hypot(f.x - b.x, f.y - b.y);
        if (d < best) {
          best = d;
          target = f;
        }
      }
      const a = toScreen(m, b.x, b.y - 0.04);
      const c = toScreen(m, target.x, target.y - 0.04);
      ctx.strokeStyle = 'rgba(37,99,235,0.75)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 5]);
      ctx.lineDashOffset = -time * 26;
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(c.px, c.py);
      ctx.stroke();
      ctx.setLineDash([]);
      const p = (time * 0.45 + b.id * 0.13) % 1;
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(a.px + (c.px - a.px) * p - 2, a.py + (c.py - a.py) * p - 2, 4, 4);
    }
    ctx.restore();
  }

  private drawAmbient(act: number, time: number, run: Run): void {
    const ctx = this.ctx;
    ctx.save();
    if (act === 1) {
      for (let i = 0; i < 5; i++) {
        const x = (time * 9 + i * 173) % (this.w + 80) - 40;
        const y = this.h * (0.08 + (i % 3) * 0.04);
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(Math.round(x), Math.round(y), 18, 3);
      }
    } else if (act === 2) {
      // 暖金黄昏：像素流萤缓缓上升
      for (let i = 0; i < 16; i++) {
        const x = (Math.sin(i * 3.7 + time * 0.35) * 0.5 + 0.5) * this.w;
        const y = this.h * 0.86 - ((time * (9 + (i % 5) * 4) + i * 53) % (this.h * 0.6));
        ctx.globalAlpha = 0.35 + Math.sin(time * 3 + i) * 0.25;
        sparkle(ctx, x, y, 2, i % 2 === 0 ? '#FFD166' : '#FF8A4D');
      }
    } else {
      // 赛博暮夜：闪烁像素星辰 + 偶发霓虹划痕
      for (let i = 0; i < 36; i++) {
        const x = (Math.sin(i * 4.1) * 0.5 + 0.5) * this.w;
        const y = this.h * (0.05 + ((i * 31) % 40) / 100);
        const tw = Math.sin(time * 2.2 + i * 1.7);
        if (tw < -0.5) continue;
        ctx.globalAlpha = 0.45 + tw * 0.35;
        ctx.fillStyle = i % 3 === 0 ? '#8FF3FF' : i % 3 === 1 ? '#F0ABFC' : '#FFFFFF';
        const sz = tw > 0.75 ? 3 : 1;
        ctx.fillRect(Math.round(x), Math.round(y), sz, sz);
      }
      for (let i = 0; i < 3; i++) {
        const streak = (time * 60 + i * 900) % 2600;
        if (streak > 380) continue;
        const x = this.w * (0.15 + i * 0.3) + streak * 0.6;
        const y = this.h * (0.12 + i * 0.06);
        ctx.globalAlpha = 0.28 * (1 - streak / 380);
        ctx.fillStyle = i % 2 ? '#67E8F9' : '#F472B6';
        ctx.fillRect(Math.round(x), Math.round(y), 26, 1);
      }
    }
    if (run.isHeat) {
      for (let i = 0; i < 6; i++) {
        const x = (Math.sin(i * 7.3 + time * 0.8) * 0.5 + 0.5) * this.w;
        const y = (Math.cos(i * 3.1 + time * 0.5) * 0.5 + 0.5) * this.h * 0.9;
        ctx.globalAlpha = 0.28 + Math.sin(time * 4 + i) * 0.18;
        sparkle(ctx, x, y, 2, i % 2 === 0 ? '#FF6BD6' : '#B07CFF');
      }
    }
    ctx.restore();
  }

  private tempUnit(a: BattleAlly): Unit {
    return {
      uid: a.id,
      lineId: a.lineId,
      quality: (a.quality as Unit['quality']) ?? 'normal',
      star: 1,
      maxHp: a.maxHp,
      atk: a.atk,
      range: a.range,
      speed: a.speed,
      interval: a.interval,
      maxEnergy: a.maxEnergy,
      startEnergy: a.energy,
      marks: a.marks,
      pos: { x: a.x, y: a.y },
      damage: 0,
      kills: 0,
      absorbHp: 0,
      absorbAtk: 0,
      devourCount: 0,
      hallucinated: a.hallu,
    };
  }

  private devourTier(u: Unit | null): 0 | 1 | 2 {
    if (!u) return 0;
    if (u.absorbHp >= 90) return 2;
    if (u.marks.length >= 1 || u.absorbHp > 0 || u.absorbAtk > 0) return 1;
    return 0;
  }

  private allySize(u: Unit | null): number {
    const star = u?.star ?? 1;
    const apex = u && (u.lineId === 'rsi' || u.lineId === 'pnp' || u.lineId === 'turing');
    const base = apex ? 122 : star >= 3 ? 112 : star === 2 ? 98 : 84;
    const tier = this.devourTier(u);
    return tier === 2 ? base + 8 : tier === 1 ? base + 3 : base;
  }

  private enemySize(e: BattleEnemy): number {
    if (e.isBoss) return e.maxHp > 3000 ? 252 : 224;
    return 72 + e.scale * 24 + (e.variant === 'elite' ? 14 : 0) + (e.variant === 'mutated' ? 4 : 0);
  }

  private drawAllyUnit(
    u: Unit,
    bp: BattleAlly | null,
    x: number,
    y: number,
    time: number,
    m: FieldMetrics,
    alpha: number,
    ghost = false,
  ): void {
    const ctx = this.ctx;
    const { px, py } = toScreen(m, x, y);
    const prev = this.lastPositions.get(u.uid);
    const moving = bp ? (prev ? Math.hypot(prev.x - x, prev.y - y) > 0.0008 : false) : false;
    const walkT = bp ? bp.walkT : time * 2;
    const bob = Math.sin(walkT * (moving ? 10 : 3) + u.uid) * (moving ? 3.2 : 1.6);
    const size = this.allySize(u);
    const quality = QUALITY_META[u.quality] ?? QUALITY_META.normal;
    // 两层像素接地暗影
    ctx.save();
    ctx.globalAlpha = alpha;
    drawGroundShadow(ctx, px, py + 2, size * 0.36, 0.42);
    ctx.restore();
    // 品质底座光环
    if (u.quality !== 'normal' && !ghost) {
      ctx.save();
      ctx.globalAlpha = 0.28 + Math.sin(time * 3 + u.uid) * 0.08;
      drawPixelEllipse(ctx, px, py + 3, size * 0.4 + (u.star - 1) * 4, size * 0.12, quality.color);
      ctx.globalAlpha = 0.14;
      drawPixelEllipse(ctx, px, py + 3, size * 0.52 + (u.star - 1) * 4, size * 0.16, quality.color);
      ctx.restore();
    }
    const tier = this.devourTier(u);
    const apexUnit = u.lineId === 'rsi' || u.lineId === 'pnp';
    if (!ghost && u.star >= 3) {
      // ★3 流光能量披风（绘制在角色身后）
      ctx.save();
      ctx.globalAlpha = 0.42 + Math.sin(time * 3 + u.uid) * 0.08;
      const cloak = ctx.createLinearGradient(px, py - size * 0.8, px, py + 2);
      cloak.addColorStop(0, '#FDE68A');
      cloak.addColorStop(1, 'rgba(200,122,10,0.05)');
      ctx.fillStyle = cloak;
      ctx.beginPath();
      ctx.moveTo(px - size * 0.2, py - size * 0.62);
      ctx.lineTo(px - size * 0.5, py + 2);
      ctx.lineTo(px - size * 0.24, py + 2);
      ctx.lineTo(px - size * 0.1, py - size * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px + size * 0.2, py - size * 0.62);
      ctx.lineTo(px + size * 0.5, py + 2);
      ctx.lineTo(px + size * 0.24, py + 2);
      ctx.lineTo(px + size * 0.1, py - size * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    if (!ghost && tier > 0) {
      // 吞噬 1 阶：脚底翠绿/琥珀能量边
      ctx.save();
      ctx.globalAlpha = 0.34 + Math.sin(time * 3.4 + u.uid) * 0.06;
      drawPixelEllipse(ctx, px, py + 3, size * 0.4, size * 0.1, tier === 2 ? '#B45309' : '#149660');
      ctx.globalAlpha = 0.25;
      drawPixelEllipse(ctx, px, py + 3, size * 0.5, size * 0.13, tier === 2 ? '#FBBF24' : '#34D399');
      ctx.restore();
    }
    if (u.hallucinated && !ghost) {
      ctx.save();
      ctx.globalAlpha = 0.28 + Math.sin(time * 4 + u.uid) * 0.1;
      ctx.strokeStyle = '#B07CFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px, py - size * 0.5, size * 0.46, size * 0.6, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = time * 2 + (i / 4) * Math.PI * 2 + u.uid;
        sparkle(ctx, px + Math.cos(a) * size * 0.5, py - size * 0.5 + Math.sin(a) * size * 0.3, 2, '#DDB6FF');
      }
      ctx.restore();
    }
    let sx = 1;
    let sy = 1;
    if (moving) {
      const kick = Math.sin(walkT * 12 + u.uid);
      sx = 1 + kick * 0.05;
      sy = 1 - kick * 0.05;
    } else {
      sy = 1 + Math.sin(time * 2.6 + u.uid) * 0.02;
      sx = 1 - Math.sin(time * 2.6 + u.uid) * 0.012;
    }
    if (bp && bp.stunT > 0) {
      sx = 1.08;
      sy = 0.92;
    }
    if (bp && bp.distractT > 0) {
      sx = 1 + Math.sin(time * 10) * 0.08;
      sy = 1 - Math.sin(time * 10) * 0.06;
    }
    // Q 弹登场动画
    const popStart = this.popT.get(u.uid);
    if (popStart !== undefined) {
      const age = this.clock - popStart;
      if (age >= 0 && age < 0.28) {
        const p = age / 0.28;
        sy = p < 0.35 ? 1.35 - (p / 0.35) * 0.47 : 0.88 + ((p - 0.35) / 0.65) * 0.12;
        sx = 1 / sy;
      } else if (age >= 0.28) {
        this.popT.delete(u.uid);
      }
    }
    const frame = moving ? Math.floor(walkT * 6) % 2 : Math.floor(time * 2.2 + u.uid) % 2;
    const sprite = getHeroSprite(u.lineId, u.star, u.branch, frame);
    const flip = bp ? bp.facing < 0 : false;
    ctx.save();
    ctx.translate(px, py + bob);
    ctx.scale(sx, sy);
    ctx.imageSmoothingEnabled = false;
    drawSprite(ctx, sprite, -size / 2, -size * 0.94, size, size, flip, alpha);
    if (bp && bp.flash > 0) {
      const tint = tintedSprite(sprite, '#FFFFFF');
      drawSprite(ctx, tint, -size / 2, -size * 0.94, size, size, flip, 0.7 * alpha);
    }
    ctx.restore();
    if (!ghost && u.star >= 2 && u.branch && !apexUnit) {
      const col = u.branch === 'A' ? '#2563EB' : '#7C3AED';
      ctx.save();
      // 双环分支底座
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px, py + 2, size * 0.34, size * 0.1, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.ellipse(px, py + 2, size * 0.45, size * 0.135, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.9;
      if (u.branch === 'A') {
        // A 分支：钴蓝双联算力浮游翼片
        for (const side of [-1, 1] as const) {
          const flap = Math.sin(time * 5 + u.uid + side) * 3;
          ctx.fillStyle = '#1D4ED8';
          ctx.beginPath();
          ctx.moveTo(px + side * size * 0.24, py - size * 0.66);
          ctx.lineTo(px + side * (size * 0.52), py - size * 0.6 - flap);
          ctx.lineTo(px + side * (size * 0.56), py - size * 0.46 - flap);
          ctx.lineTo(px + side * size * 0.26, py - size * 0.48);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#60A5FA';
          ctx.fillRect(px + side * size * 0.36, py - size * 0.58 - flap, size * 0.12, 2);
        }
      } else {
        // B 分支：晶紫悬浮矩阵光球
        for (let i = 0; i < 3; i++) {
          const a = time * 2.2 + (i / 3) * Math.PI * 2 + u.uid;
          const ox = px + Math.cos(a) * size * 0.38;
          const oy = py - size * 0.55 + Math.sin(a) * size * 0.12;
          ctx.fillStyle = '#7C3AED';
          ctx.beginPath();
          ctx.arc(ox, oy, Math.max(2.5, size * 0.045), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#C4B5FD';
          ctx.fillRect(ox - 1, oy - 1, 2, 2);
        }
      }
      ctx.restore();
    }
    if (!ghost && tier > 0) {
      // 吞并遗产：像素小挂件环绕肩背
      const box = (x: number, y: number, w: number, h: number, color: string): void => {
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(x), Math.round(y), w, h);
      };
      const box1 = (x: number, y: number, color: string): void => {
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      };
      const gadgets: Record<string, (ox: number, oy: number) => void> = {
        cleave: (ox, oy) => { box(ox - 3, oy, 7, 2, '#F59E0B'); box(ox - 1, oy - 2, 2, 2, '#FDE68A'); },
        block: (ox, oy) => { box(ox - 2, oy - 3, 5, 4, '#60A5FA'); box(ox - 1, oy + 1, 3, 2, '#93C5FD'); },
        haste: (ox, oy) => { box(ox, oy - 3, 2, 4, '#FDE68A'); box(ox - 2, oy, 4, 2, '#F59E0B'); },
        focus: (ox, oy) => { box(ox - 2, oy - 2, 5, 5, '#7C3AED'); box1(ox, oy, '#F5D0FE'); },
        crit: (ox, oy) => { box(ox, oy - 3, 2, 6, '#F87171'); box(ox - 3, oy, 6, 2, '#F87171'); },
        regen: (ox, oy) => { box(ox - 1, oy - 3, 2, 6, '#4ADE80'); box(ox - 3, oy - 1, 6, 2, '#4ADE80'); },
        swarm: (ox, oy) => { box(ox - 3, oy - 1, 3, 3, '#FBBF24'); box(ox + 1, oy - 2, 3, 3, '#FBBF24'); },
        charge: (ox, oy) => { box(ox - 3, oy + 1, 6, 2, '#22D3EE'); box(ox, oy - 2, 3, 3, '#67E8F9'); },
        pierce: (ox, oy) => { box(ox - 4, oy, 8, 1, '#2DD4BF'); box(ox + 3, oy - 2, 2, 2, '#2DD4BF'); },
        frost: (ox, oy) => { box(ox, oy - 3, 1, 6, '#93C5FD'); box(ox - 3, oy, 6, 1, '#93C5FD'); },
        meteor: (ox, oy) => { box(ox - 3, oy - 2, 6, 4, '#C4B5FD'); box(ox - 2, oy - 1, 4, 1, '#F5F3FF'); },
        venom: (ox, oy) => { box(ox - 2, oy - 3, 4, 3, '#65A30D'); box(ox - 1, oy, 2, 2, '#BEF264'); },
        drone: (ox, oy) => { box(ox - 3, oy - 1, 7, 1, '#B45309'); box1(ox, oy + 1, '#67E8F9'); },
        chain: (ox, oy) => { box(ox - 3, oy - 2, 3, 1, '#4ADE80'); box(ox, oy, 3, 1, '#4ADE80'); },
        execute: (ox, oy) => { box(ox - 2, oy - 2, 5, 4, '#FDE68A'); box1(ox, oy, '#7F1D1D'); },
        prism: (ox, oy) => { box(ox - 1, oy - 3, 2, 6, '#F0ABFC'); box(ox - 3, oy - 1, 6, 2, '#67E8F9'); },
      };
      const marks = u.marks.length > 0 ? u.marks : [];
      ctx.save();
      marks.forEach((mk, i) => {
        const ang = time * 1.6 + (i / Math.max(1, marks.length)) * Math.PI * 2 + u.uid;
        const ox = px + Math.cos(ang) * size * 0.46;
        const oy = py - size * 0.52 + Math.sin(ang) * size * 0.2;
        gadgets[mk]?.(Math.round(ox), Math.round(oy));
      });
      if (tier === 2) {
        for (const side of [-1, 1] as const) {
          ctx.globalAlpha = 0.9;
          ctx.fillStyle = '#7C3AED';
          ctx.beginPath();
          ctx.moveTo(px + side * size * 0.26, py - size * 0.62);
          ctx.lineTo(px + side * size * 0.46, py - size * 0.86);
          ctx.lineTo(px + side * size * 0.4, py - size * 0.56);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#FBBF24';
          ctx.fillRect(px + side * size * 0.34, py - size * 0.72, 3, 3);
        }
      }
      ctx.restore();
    }
    if (!ghost) {
      const topY = py - size * 0.94;
      const headY = topY + size * 0.22;
      if (u.star >= 3) {
        // ★3 金色王冠光冕 + 三芒星脉冲法阵
        ctx.save();
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = '#F59E0B';
        for (let i = -2; i <= 2; i++) {
          const cx2 = px + i * size * 0.09;
          const tip = i === 0 ? size * 0.16 : Math.abs(i) === 1 ? size * 0.12 : size * 0.08;
          ctx.beginPath();
          ctx.moveTo(cx2, topY - tip);
          ctx.lineTo(cx2 - size * 0.045, topY - size * 0.01);
          ctx.lineTo(cx2 + size * 0.045, topY - size * 0.01);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#FCD34D';
        ctx.fillRect(px - size * 0.2, topY - size * 0.02, size * 0.4, size * 0.04);
        ctx.globalAlpha = 0.5 + Math.sin(time * 4 + u.uid) * 0.2;
        ctx.strokeStyle = '#FCD34D';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 3; i++) {
          const a = time * 1.4 + (i / 3) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(px + Math.cos(a) * 5, py + 3, size * 0.34, size * 0.1, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
      // 品阶外观蜕变：稀有护目镜 → 史诗能量披风 → 传说金冕 → 棱彩虹环
      if (u.quality === 'rare') {
        ctx.save();
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(px - size * 0.18, headY, size * 0.36, size * 0.07);
        ctx.fillStyle = '#67E8F9';
        ctx.fillRect(px - size * 0.14, headY + 1, size * 0.1, size * 0.035);
        ctx.fillRect(px + size * 0.04, headY + 1, size * 0.1, size * 0.035);
        ctx.restore();
      } else if (u.quality === 'epic') {
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = '#7C3AED';
        ctx.beginPath();
        ctx.moveTo(px - size * 0.3, topY + size * 0.28);
        ctx.lineTo(px - size * 0.46, py + 2);
        ctx.lineTo(px - size * 0.18, py);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(px + size * 0.3, topY + size * 0.28);
        ctx.lineTo(px + size * 0.46, py + 2);
        ctx.lineTo(px + size * 0.18, py);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (u.quality === 'legendary') {
        ctx.save();
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = '#C87A0A';
        for (let i = -1; i <= 1; i++) {
          const cx = px + i * size * 0.13;
          ctx.beginPath();
          ctx.moveTo(cx, topY - size * 0.1);
          ctx.lineTo(cx - size * 0.06, topY - size * 0.01);
          ctx.lineTo(cx + size * 0.06, topY - size * 0.01);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#FCD34D';
        ctx.fillRect(px - size * 0.16, topY - size * 0.02, size * 0.32, size * 0.035);
        ctx.restore();
      } else if (u.quality === 'prismatic') {
        ctx.save();
        ctx.globalAlpha = 0.5 + Math.sin(time * 3 + u.uid) * 0.15;
        drawRainbowArc(ctx, px, headY, size * 0.3, 0.85, 0.85);
        sparkle(ctx, px - size * 0.34, headY - size * 0.2, 2.4, '#67E8F9');
        sparkle(ctx, px + size * 0.36, headY - size * 0.12, 2.2, '#F0ABFC');
        ctx.restore();
      }
      for (let i = 0; i < u.star - 1; i++) {
        drawStarPixel(ctx, px - 6 + i * 7, py - size - 10, 3, '#FFC94D');
      }
      if (u.quality !== 'normal') {
        drawStarPixel(ctx, px, py - size - 20, 4, quality.color);
      }
    }
    if (bp && bp.bannedT > 0) {
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = '#E04832';
      ctx.lineWidth = 2;
      ctx.strokeRect(px - size * 0.42, py - size * 0.95, size * 0.84, size * 0.98);
      ctx.fillStyle = 'rgba(224,72,50,0.16)';
      ctx.fillRect(px - size * 0.42, py - size * 0.95, size * 0.84, size * 0.98);
      drawRoundText(ctx, `🔒 BANNED ${bp.bannedT.toFixed(1)}s`, px, py - size * 1.02, 9.5, '#FFB6BC', 'center', false, false);
      ctx.restore();
    }
    if (bp && bp.shield > 0) {
      ctx.save();
      ctx.globalAlpha = 0.55 + Math.sin(time * 5) * 0.15;
      ctx.strokeStyle = '#8FF3FF';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(px, py - size * 0.5, size * 0.46, size * 0.58, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.1;
      drawPixelEllipse(ctx, px, py - size * 0.5, size * 0.44, size * 0.56, '#8FF3FF');
      ctx.restore();
    }
    if (bp && bp.distractT > 0) {
      drawRainbowArc(ctx, px, py - size * 0.5, size * 0.4, 1 - bp.distractT / 1.5, 0.8);
      drawRoundText(ctx, '?', px, py - size - 6, 20, '#DDB6FF', 'center');
    }
    if (prev || bp) {
      this.lastPositions.set(u.uid, { x, y, moving: moving ? 1 : 0 });
    }
    if (moving) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = '#D9E9F2';
      const dir = bp && bp.facing < 0 ? 1 : -1;
      ctx.beginPath();
      ctx.ellipse(px + dir * (size * 0.35), py - 4, 10, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawEnemy(e: BattleEnemy, time: number, m: FieldMetrics, battle: Battle): void {
    const ctx = this.ctx;
    const spawnP = Math.min(1, Math.max(0, e.spawnT) / 0.26);
    const appear = e.isBoss ? 1 : 0.68 + 0.32 * spawnP;
    const spawnOff = e.isBoss ? 0 : (1 - spawnP) * 0.032;
    const { px, py } = toScreen(m, e.x + spawnOff, e.y);
    const size = this.enemySize(e) * appear;
    const frame = Math.floor(time * 3 + e.id) % 2;
    const sprite = e.isBoss && e.boss ? getBossSprite(e.boss.id, frame) : getEnemySprite(e.mobId, frame);
    const bob = e.isBoss ? Math.sin(time * 1.8) * 3.4 : Math.sin(time * 4.4 + e.id) * 2;
    const jitter = e.flash > 0 ? Math.sin(time * 90 + e.id) * 1.8 : 0;
    let alpha = 1;
    if (e.stealth) alpha = 0.24;
    if (e.fake && e.fakeRevealed) alpha = 0.62;
    ctx.save();
    ctx.globalAlpha = alpha;
    drawGroundShadow(ctx, px, py + 2, size * 0.34, 0.42);
    ctx.restore();
    if (e.isBoss && e.boss) {
      ctx.save();
      ctx.globalAlpha = 0.25 + Math.sin(time * 2) * 0.08;
      drawPixelEllipse(ctx, px, py + 2, size * 0.5, size * 0.16, e.boss.accent);
      ctx.restore();
    }
    if (!e.isBoss && e.variant !== 'normal') {
      // 精英 / 突变体：脚下赤红锯齿警戒圈 + 暗红黑曜尖角冠
      ctx.save();
      ctx.globalAlpha = 0.32 + Math.sin(time * 5 + e.id) * 0.08;
      ctx.strokeStyle = e.variant === 'elite' ? '#B91C1C' : '#FF6B57';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.ellipse(px, py + 2, size * 0.42, size * 0.14, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = -1; i <= 1; i++) {
        ctx.fillStyle = i === 0 ? '#E04832' : '#7A1620';
        ctx.beginPath();
        ctx.moveTo(px + i * size * 0.14, py - size * 0.9 - (i === 0 ? size * 0.16 : size * 0.1));
        ctx.lineTo(px + i * size * 0.14 - size * 0.055, py - size * 0.84);
        ctx.lineTo(px + i * size * 0.14 + size * 0.055, py - size * 0.84);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    if (e.billing) {
      // 计费刺客：金色账单光环
      ctx.save();
      ctx.globalAlpha = 0.34 + Math.sin(time * 6 + e.id) * 0.06;
      ctx.strokeStyle = '#FFC94D';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px, py + 2, size * 0.5, size * 0.17, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const a = time * 2.4 + i * 2.1;
        sparkle(ctx, px + Math.cos(a) * size * 0.46, py - size * 0.3 + Math.sin(a) * size * 0.2, 2.2, '#FFE9A8');
      }
      ctx.restore();
    }
    let sx = 1;
    let sy = 1;
    if (e.isBoss) {
      sy = 1 + Math.sin(time * 1.6) * 0.02;
    } else if (e.mob.behavior === 'flyer') {
      const flutter = Math.sin(time * 12 + e.id);
      sx = 1 + flutter * 0.05;
      sy = 1 - flutter * 0.05;
    } else {
      const kick = Math.sin(time * 3.4 + e.id);
      sx = 1 + kick * 0.03;
      sy = 1 - kick * 0.03;
      if (e.mob.behavior === 'explode') {
        sx = 1 + Math.sin(time * 20) * 0.08;
        sy = 1 - Math.sin(time * 20) * 0.08;
      }
    }
    ctx.save();
    ctx.translate(px + jitter, py + bob);
    ctx.scale(sx, sy);
    ctx.imageSmoothingEnabled = false;
    drawSprite(ctx, sprite, -size / 2, -size * 0.96, size, size, true, alpha);
    if (e.spawnT < 0.08) {
      const tint = tintedSprite(sprite, '#FFFFFF');
      drawSprite(ctx, tint, -size / 2, -size * 0.96, size, size, true, 0.32 * alpha);
    }
    if (e.flash > 0) {
      const tint = tintedSprite(sprite, '#FFFFFF');
      drawSprite(ctx, tint, -size / 2, -size * 0.96, size, size, true, 0.32 * alpha);
      ctx.save();
      ctx.globalAlpha = 0.32 * alpha;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, -size * 0.48, size * 0.42, size * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (e.shield > 0) {
      // 热修蓝白六边形像素护盾壳
      ctx.save();
      ctx.globalAlpha = 0.55 + Math.sin(time * 6 + e.id) * 0.15;
      ctx.strokeStyle = '#7DD3FC';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const r = size * 0.52;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        const hx = Math.cos(a) * r;
        const hy = -size * 0.5 + Math.sin(a) * r * 0.9;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = '#7DD3FC';
      ctx.fill();
      ctx.globalAlpha = 0.8;
      for (let i = 0; i < 3; i++) {
        const a = time * 1.6 + i * 2.1;
        sparkle(ctx, Math.cos(a) * r * 0.8, -size * 0.5 + Math.sin(a) * r * 0.6, 2, '#E0F2FE');
      }
      ctx.restore();
    }
    ctx.restore();
    if (e.stealth) {
      ctx.save();
      ctx.globalAlpha = 0.5 + Math.sin(time * 6 + e.id) * 0.2;
      sparkle(ctx, px, py - size - 6, 3, '#8FF3FF');
      ctx.restore();
    }
    if (e.fake && e.fakeRevealed) {
      sparkle(ctx, px, py - size - 14, 4, '#FF8AD8');
      drawRoundText(ctx, '假的!', px, py - size - 30, 12, '#FF8AD8', 'center');
    }
    if (e.isBoss && e.boss) {
      ctx.save();
      ctx.globalAlpha = 0.6 + Math.sin(time * 3) * 0.2;
      drawStarPixel(ctx, px, py - size - 4, 5, e.boss.accent);
      ctx.restore();
      if (e.beam) {
        const target = battle.allies.find((a) => a.id === e.beam?.targetId);
        if (target) {
          const tp = toScreen(m, e.beam.x, e.beam.y);
          const p = Math.min(1, e.beam.t / e.beam.dur);
          ctx.save();
          ctx.globalAlpha = 0.35 + p * 0.5;
          const grad = ctx.createLinearGradient(px, py - size * 0.55, tp.px, tp.py);
          grad.addColorStop(0, '#FF8A8A');
          grad.addColorStop(1, '#FF5C6C');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 4 + p * 3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(px, py - size * 0.55);
          ctx.lineTo(tp.px, tp.py);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
          sparkle(ctx, tp.px, tp.py - 24, 4, '#FF5C6C');
        }
      }
    }
  }

  private barState = new Map<number, { ratio: number; trail: number; until: number }>();

  private trailFor(id: number, ratio: number): number {
    const st = this.barState.get(id);
    if (!st) {
      this.barState.set(id, { ratio, trail: ratio, until: 0 });
      return ratio;
    }
    if (ratio < st.ratio - 0.0005) {
      st.trail = Math.max(st.trail, st.ratio);
      st.until = this.clock + 0.35;
    }
    if (this.clock > st.until) st.trail = ratio;
    st.ratio = ratio;
    return Math.max(ratio, st.trail);
  }

  private drawUnitBar(
    x: number,
    y: number,
    w: number,
    h: number,
    ratio: number,
    trail: number,
    shieldRatio: number,
    color: string,
    energyRatio?: number,
  ): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = '#14121D';
    ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, Math.round(w) + 4, Math.round(h) + 4);
    ctx.fillStyle = '#1E2430';
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.max(2, Math.round(w * ratio)), Math.round(h));
    ctx.fillStyle = 'rgba(255,255,255,0.32)';
    ctx.fillRect(Math.round(x), Math.round(y), Math.max(2, Math.round(w * ratio)), 1);
    if (trail > ratio + 0.001) {
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fillRect(Math.round(x + w * ratio), Math.round(y), Math.max(1, Math.round(w * (trail - ratio))), Math.round(h));
    }
    if (shieldRatio > 0.001) {
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(Math.round(x), Math.round(y) + Math.round(h) - 1, Math.max(1, Math.round(w * Math.min(1, shieldRatio))), 1);
    }
    if (energyRatio !== undefined) {
      const sy = Math.round(y + h + 2);
      const full = energyRatio >= 0.999;
      const glowing = energyRatio >= 0.85;
      ctx.fillStyle = '#14121D';
      ctx.fillRect(Math.round(x) - 2, sy - 1, Math.round(w) + 4, 6);
      ctx.fillStyle = '#1E2430';
      ctx.fillRect(Math.round(x), sy, Math.round(w), 4);
      ctx.fillStyle = full ? '#FFF3C4' : glowing ? '#FCD34D' : '#FBBF24';
      ctx.fillRect(Math.round(x), sy, Math.max(0, Math.round(w * energyRatio)), 4);
      if (glowing && !full) {
        ctx.fillStyle = 'rgba(255,231,150,0.35)';
        ctx.fillRect(Math.round(x), sy, Math.round(w), 1);
      }
      if (full) {
        ctx.strokeStyle = '#FFF7D6';
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(x) - 1.5, sy - 1.5, Math.round(w) + 3, 7);
      }
    }
    ctx.restore();
  }

  private drawProjectiles(battle: Battle, m: FieldMetrics): void {
    const ctx = this.ctx;
    for (const p of battle.projectiles) {
      const { px, py } = toScreen(m, p.x, p.y);
      if (p.kind === 'arrow') {
        const dx = p.tx - p.x;
        const dy = p.ty - p.y;
        const len = Math.hypot(dx, dy) || 1;
        ctx.save();
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = 0.75;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - (dx / len) * 14, py - (dy / len) * 14);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(Math.round(px) - 2, Math.round(py) - 2, 4, 4);
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = 0.35;
        drawPixelEllipse(ctx, px, py, 8, 8, p.color);
        ctx.globalAlpha = 1;
        drawPixelEllipse(ctx, px, py, 5, 5, p.color);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(Math.round(px) - 1, Math.round(py) - 1, 2, 2);
        ctx.restore();
      }
    }
  }

  private drawZones(battle: Battle, time: number, m: FieldMetrics): void {
    for (const z of battle.zones) {
      const { px, py } = toScreen(m, z.x, z.y);
      const rx = (z.r / 0.98) * (m.x1 - m.x0);
      const ry = (z.r / 0.52) * (m.y1 - m.y0);
      if (z.kind === 'meteor' || z.kind === 'bsod') {
        const warning = z.team === 'enemy';
        ctxSave(this.ctx, () => {
          this.ctx.globalAlpha = !z.fired ? 0.45 + Math.sin(time * 10) * 0.2 : 0.25;
          this.ctx.strokeStyle = z.kind === 'bsod' ? '#3B82F6' : warning ? '#FF5C6C' : '#B07CFF';
          this.ctx.lineWidth = 3;
          this.ctx.setLineDash([8, 6]);
          this.ctx.beginPath();
          this.ctx.ellipse(px, py, rx, ry * 0.5, 0, 0, Math.PI * 2);
          this.ctx.stroke();
          this.ctx.setLineDash([]);
          if (!z.fired) drawStarPixel(this.ctx, px, py - ry * 0.6, 3.4, z.kind === 'bsod' ? '#60A5FA' : warning ? '#FF5C6C' : '#B07CFF');
        });
      } else {
        ctxSave(this.ctx, () => {
          this.ctx.globalAlpha = 0.2 + Math.sin(time * 5) * 0.06;
          drawPixelEllipse(this.ctx, px, py, rx, ry * 0.5, '#8F5BE8');
          this.ctx.globalAlpha = 0.5;
          for (let i = 0; i < 5; i++) {
            const bx = px + Math.sin(time * 2 + i * 2) * rx * 0.5;
            const by = py - ((time * 14 + i * 17) % (ry * 0.9));
            this.ctx.fillStyle = '#DDB6FF';
            this.ctx.fillRect(Math.round(bx), Math.round(by), 2, 2);
          }
        });
      }
    }
  }

  private drawEffects(battle: Battle, time: number, m: FieldMetrics): void {
    const ctx = this.ctx;
    for (const eff of battle.effects) {
      const { px, py } = toScreen(m, eff.x, eff.y);
      const p = Math.min(1, eff.t / eff.dur);
      ctx.save();
      switch (eff.kind) {
        case 'slash': {
          ctx.globalAlpha = 1 - p;
          ctx.strokeStyle = '#FFF7DD';
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(px, py - 18, 16 + p * 14, -1.3, 0.6);
          ctx.stroke();
          ctx.strokeStyle = eff.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, py - 18, 12 + p * 12, -1.1, 0.45);
          ctx.stroke();
          break;
        }
        case 'ring':
        case 'slam': {
          const maxR = eff.kind === 'slam' ? 74 : 52;
          for (let k = 0; k < 3; k++) {
            const rp = Math.max(0, p - k * 0.15);
            ctx.globalAlpha = (1 - p) * 0.85;
            ctx.strokeStyle = eff.color;
            ctx.lineWidth = 3.4 - k;
            ctx.beginPath();
            ctx.ellipse(px, py - 10, 8 + rp * maxR, (8 + rp * maxR) * 0.4, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          for (let i = 0; i < 6; i++) {
            const ang = time * 4 + i * 1.1;
            sparkle(ctx, px + Math.cos(ang) * (18 + p * 30), py - 24 + Math.sin(ang) * 10, 2.4, eff.color);
          }
          break;
        }
        case 'heal': {
          ctx.globalAlpha = 1 - p;
          const yy = py - 30 - p * 36;
          ctx.strokeStyle = eff.color;
          ctx.lineWidth = 5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(px - 9, yy);
          ctx.lineTo(px + 9, yy);
          ctx.moveTo(px, yy - 9);
          ctx.lineTo(px, yy + 9);
          ctx.stroke();
          sparkle(ctx, px - 18, yy - 2, 2.6, '#FFFFFF');
          sparkle(ctx, px + 18, yy + 4, 2.4, '#FFE9A8');
          break;
        }
        case 'stun': {
          ctx.globalAlpha = 1 - p;
          for (let i = 0; i < 4; i++) {
            const a = time * 6 + (i / 4) * Math.PI * 2;
            sparkle(ctx, px + Math.cos(a) * 18, py - 54 + Math.sin(a) * 7, 3, '#FFE9A8');
          }
          break;
        }
        case 'shield': {
          ctx.globalAlpha = (1 - p) * 0.9;
          ctx.strokeStyle = '#8FF3FF';
          ctx.lineWidth = 3.4;
          ctx.beginPath();
          ctx.ellipse(px, py - 32, 28 + p * 8, 32 + p * 8, 0, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        case 'explosion': {
          ctx.globalAlpha = 1 - p;
          drawPixelEllipse(ctx, px, py - 16, 8 + p * 16, 8 + p * 16, '#FFF7DD');
          drawPixelEllipse(ctx, px, py - 16, 16 + p * 28, 12 + p * 18, eff.color);
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2 + p * 2;
            const d = 10 + p * 48;
            sparkle(ctx, px + Math.cos(a) * d, py - 16 + Math.sin(a) * d * 0.6, 2.6, i % 2 === 0 ? eff.color : '#FFC94D');
          }
          break;
        }
        case 'meteor': {
          if (p < 0.85) {
            const prog = p / 0.85;
            const my = py - 230 * (1 - prog);
            ctx.globalAlpha = 0.9;
            celCircle(ctx, px, my, 9, eff.color, 2.2);
            ctx.globalAlpha = 0.35;
            for (let i = 0; i < 5; i++) {
              sparkle(ctx, px + Math.sin(time * 10 + i) * 8, my - i * 10, 3, '#FFE9A8');
            }
            ctx.globalAlpha = 0.2;
            drawPixelEllipse(ctx, px, py, 30, 10, eff.color);
          }
          break;
        }
        case 'beam': {
          ctx.globalAlpha = (1 - p) * 0.9;
          const grad = ctx.createLinearGradient(px, 0, px, this.h * 0.62);
          grad.addColorStop(0, 'rgba(255,92,108,0)');
          grad.addColorStop(0.5, eff.color);
          grad.addColorStop(1, 'rgba(255,255,255,0.9)');
          ctx.fillStyle = grad;
          ctx.fillRect(px - 6, 0, 12, this.h * 0.62);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(px - 2, 0, 4, this.h * 0.62);
          break;
        }
        case 'dash': {
          ctx.globalAlpha = 1 - p;
          ctx.strokeStyle = eff.color;
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(px - 34, py - 8 + i * 6);
            ctx.lineTo(px - 12 + i * 8, py - 8 + i * 6);
            ctx.stroke();
          }
          sparkle(ctx, px, py - 24, 3.4, '#FFFFFF');
          break;
        }
        case 'poison': {
          ctx.globalAlpha = 0.25 * (1 - p);
          drawPixelEllipse(ctx, px, py, 34, 12, '#8F5BE8');
          ctx.globalAlpha = 0.6;
          for (let i = 0; i < 5; i++) {
            const bx = px + Math.sin(time * 2 + i * 1.6) * 24;
            const by = py - ((time * 16 + i * 13) % 40);
            sparkle(ctx, bx, by, 2, '#DDB6FF');
          }
          break;
        }
        case 'spawn': {
          ctx.globalAlpha = 1 - p;
          ctx.strokeStyle = eff.color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(px, py - 12, 6 + p * 26, 4 + p * 12, 0, 0, Math.PI * 2);
          ctx.stroke();
          sparkle(ctx, px, py - 26, 3, eff.color);
          for (let i = 0; i < 3; i++) sparkle(ctx, px - 14 + i * 14, py - 10 - i * 4, 2, i % 2 ? '#FFE9A8' : eff.color);
          break;
        }
        case 'reveal': {
          ctx.globalAlpha = 1 - p;
          sparkle(ctx, px, py - 30, 5, eff.color);
          ctx.strokeStyle = eff.color;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(px, py - 20, 10 + p * 20, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        case 'rainbow': {
          drawRainbowArc(ctx, px, py - 20, 16 + p * 16, p, 1 - p);
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * Math.PI * 2 + p * 3;
            const d = 16 + p * 44;
            const colors = ['#FF5C7A', '#FFC94D', '#7ED957', '#38D6C4', '#5B8CFF', '#B07CFF', '#FF8AD8'];
            ctx.globalAlpha = (1 - p) * 0.9;
            ctx.fillStyle = colors[i];
            ctx.fillRect(Math.round(px + Math.cos(a) * d), Math.round(py - 20 + Math.sin(a) * d * 0.6), 3, 3);
          }
          break;
        }
      }
      ctx.restore();
    }
  }

  private drawFloats(battle: Battle, m: FieldMetrics): void {
    for (const f of battle.floats) {
      const { px, py } = toScreen(m, f.x, f.y);
      const alpha = f.t < 0.15 ? f.t / 0.15 : Math.max(0, 1 - (f.t - 0.15) / (f.dur - 0.15));
      const pop = Math.min(1, f.t * 12);
      this.ctx.save();
      this.ctx.globalAlpha = alpha;
      drawRoundText(this.ctx, f.text, px, py - f.t * 30, (f.big ? 20 : 15) * (0.7 + pop * 0.3), f.color, 'center', true);
      this.ctx.restore();
    }
  }

  private drawBossBar(battle: Battle, time: number): void {
    const boss = battle.enemies.find((e) => e.isBoss);
    if (!boss) return;
    const ctx = this.ctx;
    const availW = Math.max(320, this.w - this.rightInset);
    const w = Math.min(400, availW * 0.5);
    const x = (availW - w) / 2;
    const y = 90;
    ctx.save();
    ctx.fillStyle = 'rgba(250,249,245,0.94)';
    rrPath(ctx, x - 10, y - 5, w + 56, 26, 13);
    ctx.fill();
    ctx.strokeStyle = 'rgba(28,33,43,0.18)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#DAD6CB';
    rrPath(ctx, x, y, w, 16, 8);
    ctx.fill();
    const ratio = Math.max(0, boss.hp / boss.maxHp);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#E04832');
    grad.addColorStop(1, '#C87A0A');
    ctx.fillStyle = grad;
    rrPath(ctx, x + 2, y + 2, Math.max(3, (w - 4) * ratio), 12, 6);
    ctx.fill();
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#FFFFFF';
    rrPath(ctx, x + 2, y + 2, Math.max(3, (w - 4) * ratio), 4, 2);
    ctx.fill();
    ctx.restore();
    const skull = getUiSprite('skull');
    drawSprite(ctx, skull, x - 36, y - 4, 22, 22);
    drawRoundText(ctx, 'BOSS', x + w + 14, y + 8, 13, '#9E2518', 'left', false);
    sparkle(ctx, x + w / 2, y - 9, 2.6 + Math.sin(time * 4) * 1, '#FFC94D');
    ctx.restore();
  }

  private drawWaveBanner(battle: Battle, time: number, run: Run): void {
    const t = battle.elapsed;
    const alpha = t < 0.25 ? t / 0.25 : t > 2.2 ? Math.max(0, (2.8 - t) / 0.6) : 1;
    const act = run.act();
    const label = battle.boss ? `WAVE ${battle.wave} · BOSS 登场` : `WAVE ${battle.wave} · ${ACT_NAMES[act - 1]}`;
    const y = this.h * 0.18;
    const ctx = this.ctx;
    const availW = Math.max(320, this.w - this.rightInset);
    const textW = measureRoundText(ctx, label, 20);
    const w = Math.min(availW - 40, textW + 74);
    const h = 46;
    const x = (availW - w) / 2;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(14,18,28,0.72)';
    rrPath(ctx, x, y - h / 2, w, h, 23);
    ctx.fill();
    ctx.strokeStyle = battle.boss ? '#E04832' : '#C9A227';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    rrPath(ctx, x + 3, y - h / 2 + 3, w - 6, h - 6, 20);
    ctx.stroke();
    // 两端铆钉灯
    for (const sx of [x + 16, x + w - 16]) {
      ctx.fillStyle = Math.sin(time * 6 + sx) > 0 ? '#FFD166' : '#8A5307';
      ctx.beginPath();
      ctx.arc(sx, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    drawRoundText(ctx, label, availW / 2, y, 20, battle.boss ? '#FFD7A8' : '#FFF3C4', 'center', true, false);
    ctx.restore();
  }

  // ── MCP 插件铺：左侧叙事舞台 + 右侧纯墙陈列区 ─────────────
  private drawShop(time: number, run: Run): void {
    if (!this.shopCache) {
      const pix = new Pix(WALL_W, WALL_H);
      this.bakeShop(pix);
      this.shopCache = pix.canvas;
    }
    const ctx = this.ctx;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.shopCache, 0, 0, this.w, this.h);
    ctx.restore();
    // 蓝色大肥鱼店长立在橡木柜台后
    const state = this.whaleState(performance.now());
    const img = this.whaleImgs.get(state) ?? this.whaleImgs.get('idle');
    const breathing = state === 'idle' ? Math.sin(time * 1.8) * 2 : 0;
    if (img && img.complete && img.naturalWidth > 0) {
      const hh = this.h * 0.51;
      const ww = hh * (img.naturalWidth / Math.max(1, img.naturalHeight));
      const wx = this.w * 0.205 - ww / 2;
      const wy = this.h * 0.735 - hh + breathing;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 0.25;
      drawPixelEllipse(ctx, this.w * 0.205, this.h * 0.74, ww * 0.32, 8, '#5C6675');
      ctx.restore();
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      // 水平镜像：让大肥鱼面向右侧货架与商品区迎客
      ctx.translate(Math.round(wx) + Math.round(ww), Math.round(wy));
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0, Math.round(ww), Math.round(hh));
      ctx.restore();
      if (run.fishFed > 0 && !run.catQuestClaimed) {
        for (let i = 0; i < 3; i++) {
          const ag = time * 2 + i * 2.1;
          sparkle(ctx, this.w * 0.205 + Math.cos(ag) * ww * 0.34, wy + hh * 0.22 + Math.sin(ag) * 16, 2, i % 2 ? '#FFE9A8' : '#93C5FD');
        }
      }
    } else {
      ctx.save();
      ctx.fillStyle = '#1D4ED8';
      ctx.beginPath();
      ctx.ellipse(this.w * 0.205, this.h * 0.55, this.w * 0.055, this.h * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // 连贯浅橡木收银台
    this.drawShopCounter(ctx);
    // 收银台上的小终端与青花蓝鲸大白碗
    const sx = this.w / 360;
    const sy = this.h / 202;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#1C212B';
    ctx.fillRect(96 * sx, 132 * sy, 22 * sx, 14 * sy);
    ctx.fillStyle = '#2E3A50';
    ctx.fillRect(98 * sx, 133 * sy, 18 * sx, 11 * sy);
    ctx.fillStyle = '#8FF3FF';
    ctx.fillRect(101 * sx, 136 * sy, 12 * sx, 4 * sy);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(99 * sx, 145 * sy, 16 * sx, 2 * sy);
    ctx.fillStyle = '#1E3A8A';
    ctx.beginPath();
    ctx.ellipse(40 * sx, 147 * sy, 15 * sx, 4 * sy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.ellipse(40 * sx, 144 * sy, 14 * sx, 5 * sy, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(26 * sx, 141 * sy, 28 * sx, 2 * sy);
    ctx.fillStyle = '#3B82F6';
    for (let i = 0; i < 3; i++) ctx.fillRect((32 + i * 6) * sx, 143 * sy, 3 * sx, 2 * sy);
    ctx.restore();
  }

  private drawShopCounter(ctx: CanvasRenderingContext2D): void {
    const sx = this.w / 360;
    const sy = this.h / 202;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#B89B78';
    ctx.fillRect(6 * sx, 142 * sy, 142 * sx, 5 * sy);
    ctx.fillStyle = '#DCC6A6';
    ctx.fillRect(6 * sx, 142 * sy, 142 * sx, 2 * sy);
    ctx.fillStyle = '#8A6F4E';
    ctx.fillRect(6 * sx, 147 * sy, 142 * sx, 2 * sy);
    ctx.fillStyle = '#A98B67';
    ctx.fillRect(8 * sx, 149 * sy, 138 * sx, 53 * sy);
    ctx.fillStyle = '#C2A981';
    ctx.fillRect(8 * sx, 149 * sy, 138 * sx, 3 * sy);
    for (let y = 158; y < 198; y += 12) {
      ctx.fillStyle = 'rgba(90,68,42,0.35)';
      ctx.fillRect(10 * sx, y * sy, 134 * sx, 1 * sy);
    }
    for (let x = 40; x < 146; x += 34) {
      ctx.fillStyle = 'rgba(90,68,42,0.28)';
      ctx.fillRect(x * sx, 151 * sy, 1, 49 * sy);
    }
    ctx.fillStyle = '#7C6143';
    ctx.fillRect(8 * sx, 196 * sy, 138 * sx, 6 * sy);
    ctx.fillStyle = '#E0C9A8';
    ctx.fillRect(8 * sx, 196 * sy, 138 * sx, 1 * sy);
    ctx.restore();
  }

  private bakeShop(pix: Pix): void {
    const rnd = mulberry32(3117);
    // 暖米色墙纸 + 细腻竖向纹理
    pFill(pix, 0, 0, WALL_W, WALL_H, '#F2E7D3');
    for (let x = 0; x < WALL_W; x += 16) {
      pFill(pix, x, 0, 1, WALL_H, '#EEE0C7');
      pDot(pix, x + 8, 14, '#E7D6B8');
      pDot(pix, x + 8, 52, '#E7D6B8');
    }
    pFill(pix, 0, 0, WALL_W, 4, '#DFCFB2');
    pFill(pix, 0, 4, WALL_W, 1, '#C9B694');
    // 胡桃木护墙板（下半墙）
    pFill(pix, 0, 96, WALL_W, 64, '#7A4A2A');
    pFill(pix, 0, 95, WALL_W, 2, '#9A6A3E');
    pFill(pix, 0, 97, WALL_W, 1, '#5E361C');
    for (let x = 0; x < WALL_W; x += 24) {
      pFill(pix, x, 100, 1, 56, '#6B3F23');
      pFill(pix, x + 1, 100, 1, 2, '#8A5A34');
    }
    pFill(pix, 0, 154, WALL_W, 3, '#4E2C16');
    // 暖黄吊灯 + 柔光锥
    pFill(pix, 104, 0, 2, 10, '#6B5B45');
    pFill(pix, 94, 9, 22, 2, '#8A6914');
    pFill(pix, 96, 11, 18, 4, '#C9A227');
    pFill(pix, 99, 15, 12, 2, '#FFE9A8');
    pix.ctx.save();
    pix.ctx.globalAlpha = 0.16;
    pix.ctx.fillStyle = '#FFE9B8';
    pix.ctx.beginPath();
    pix.ctx.moveTo(97, 17);
    pix.ctx.lineTo(58, 108);
    pix.ctx.lineTo(148, 108);
    pix.ctx.lineTo(112, 17);
    pix.ctx.closePath();
    pix.ctx.fill();
    pix.ctx.restore();
    // 洞洞板工具墙（右上，露出在店长头顶上方）
    pFill(pix, 112, 20, 62, 30, '#D9B98C');
    pFill(pix, 112, 20, 62, 2, '#EACFA8');
    pFill(pix, 112, 20, 2, 30, '#C29A6C');
    pFill(pix, 172, 20, 2, 30, '#B08A5E');
    for (let gy = 26; gy < 48; gy += 5) {
      for (let gx = 117; gx < 170; gx += 5) pDot(pix, gx, gy, '#B08A5E');
    }
    // 挂着的显卡
    pFill(pix, 117, 27, 22, 10, '#2E3A50');
    pFill(pix, 119, 29, 18, 5, '#3E5070');
    pFill(pix, 121, 30, 4, 3, '#8FF3FF');
    pFill(pix, 128, 30, 4, 3, '#67E8F9');
    pFill(pix, 135, 30, 2, 3, '#FBBF24');
    for (let i = 0; i < 7; i++) pFill(pix, 118 + i * 3, 36, 2, 1, '#FBBF24');
    // 内存条
    pFill(pix, 144, 25, 6, 16, '#15803D');
    pFill(pix, 145, 26, 4, 2, '#FDE68A');
    pFill(pix, 145, 30, 4, 2, '#4ADE80');
    for (let i = 0; i < 4; i++) pDot(pix, 145 + i, 39, '#FBBF24');
    // 扳手
    for (let i = 0; i < 5; i++) pFill(pix, 158 + i, 38 - i, 2, 2, '#C8CFD9');
    pFill(pix, 163, 27, 4, 4, '#B9C4CE');
    pFill(pix, 164, 28, 2, 2, '#5B6472');
    // 招财猫挂画
    pFill(pix, 117, 40, 13, 8, '#FBF3E2');
    pFill(pix, 118, 41, 11, 6, '#FFF8EA');
    pFill(pix, 120, 42, 7, 4, '#F4D9B0');
    pDot(pix, 122, 43, '#7A4A2A');
    pDot(pix, 125, 43, '#7A4A2A');
    pFill(pix, 121, 46, 5, 1, '#E04832');
    pDot(pix, 128, 41, '#FBBF24');
    // 左侧木质置物架
    for (const shelfY of [34, 58]) {
      pFill(pix, 2, shelfY, 30, 3, '#8A5A34');
      pFill(pix, 2, shelfY, 30, 1, '#B98A5E');
      const goods = ['#3E5070', '#C87A0A', '#6B7789', '#B45309'];
      for (let i = 0; i < 3; i++) {
        const bw = 6 + Math.floor(rnd() * 4);
        const bh = 7 + Math.floor(rnd() * 5);
        const bx = 5 + i * 9;
        pFill(pix, bx, shelfY - bh, bw, bh, goods[(i + (shelfY > 40 ? 2 : 0)) % 4]);
        pFill(pix, bx, shelfY - bh, bw, 1, 'rgba(255,255,255,0.28)');
        pFill(pix, bx + 1, shelfY - bh + 2, bw - 2, 2, 'rgba(255,255,255,0.12)');
      }
    }
    // 多叶龟背竹盆栽（右侧）
    pFill(pix, 132, 66, 12, 14, '#B45309');
    pFill(pix, 133, 64, 10, 3, '#C87A0A');
    pFill(pix, 134, 78, 8, 2, '#7A4A2A');
    const leaf = (lx: number, ly: number, dir: number) => {
      pEllipse(pix, lx, ly, 5, 4, '#3F7A2E');
      pEllipse(pix, lx - 1, ly - 1, 3, 2, '#5FA840');
      pFill(pix, lx + dir * 2, ly - 1, 3, 1, '#82C45C');
      pDot(pix, lx + dir * 3, ly, '#2E5E22');
    };
    leaf(130, 52, -1);
    leaf(138, 48, 1);
    leaf(126, 60, -1);
    leaf(142, 58, 1);
    leaf(134, 44, 1);
    pFill(pix, 134, 74, 1, 8, '#2E5E22');
    // 收银台后方的木框画与价签
    pFill(pix, 60, 22, 34, 3, '#5E3A20');
    pFill(pix, 60, 22, 1, 30, '#5E3A20');
    pFill(pix, 93, 22, 1, 30, '#5E3A20');
    pFill(pix, 60, 49, 34, 3, '#5E3A20');
    pFill(pix, 62, 25, 30, 22, '#EFE1C6');
    drawRoundText(pix.ctx, 'MCP', 77, 36, 9, '#7A4A2A', 'center', false, false);
    pFill(pix, 66, 41, 22, 1, '#C9A27A');
    pFill(pix, 70, 44, 14, 1, '#C9A27A');
    // 墙面价签小贴
    pFill(pix, 10, 66, 16, 9, '#FFF3C4');
    pFill(pix, 11, 67, 14, 7, '#FDE68A');
    pFill(pix, 12, 68, 12, 1, '#8A5307');
    pFill(pix, 12, 71, 8, 1, '#B45309');
    pDot(pix, 24, 67, '#E04832');
    // 地板阴影与收银台座（动态柜台会覆盖）
    pFill(pix, 0, 160, WALL_W, 42, '#D8C7AA');
    pFill(pix, 0, 160, WALL_W, 2, '#B99E77');
    for (let x = 0; x < WALL_W; x += 28) pFill(pix, x, 162, 1, 40, '#C9B694');
  }
}

function ctxSave(ctx: CanvasRenderingContext2D, fn: () => void): void {
  ctx.save();
  fn();
  ctx.restore();
}
