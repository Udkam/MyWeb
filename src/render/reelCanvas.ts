import type { Run } from '../core/run';
import type { Quality, SpinPlan, SpinWin, SymbolId } from '../core/types';
import { QUALITIES, QUALITY_META, SYMBOLS, SYMBOL_BY_ID } from '../data/units';
import { drawPixelEllipse, drawRoundText, drawSpriteC, drawStarPixel, getSymbolSprite } from './pixel';

export interface AnchorRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export type MachineHover =
  | { type: 'symbol'; sym: SymbolId; chance: number; row: number; col: number }
  | { type: 'lever'; free: boolean; cost: number; overdrive: number }
  | { type: 'pet'; clicks: number }
  | { type: 'batch'; value: 1 | 2 | 3 }
  | { type: 'nudge'; left: number }
  | { type: 'pool' }
  | { type: 'cabinet' }
  | null;

interface MachineCallbacks {
  onLever: () => void;
  onNudge: (col: number) => void;
  onNudgeSettled?: () => void;
  onPet: () => void;
  onBatch: () => void;
  onHover: (hover: MachineHover, anchor: AnchorRect | null) => void;
  onStop: (col: number) => void;
  onSettled: (plan: SpinPlan) => void;
  onBite: () => void;
  onPool: () => void;
  onTick?: () => void;
}

interface ColumnAnim {
  strip: SymbolId[];
  targetScroll: number;
  scroll: number;
  speed: number;
  delay: number;
  dur: number;
  settled: boolean;
  bounceT: number;
  suspense: boolean;
}

interface SpinAnim {
  plan: SpinPlan;
  cols: ColumnAnim[];
  t: number;
  settled: boolean;
}


const W = 364;

// 采样机内部横向布局尺寸恒定；纵向随机框高度自适应放大滚轮。
const CASE_MARGIN = 4;
const CELL_W = 84;
const GAP = 2;
const REEL_X = 26;
const REEL_W = CELL_W * 3 + GAP * 2;
const NUDGE_H = 26;
const REEL_TOP = 116;
const ROD_LEN = 148;
const BALL_R = 17;
const SHAFT_X = 332;
const LEVER_ZONE_X0 = 296;
const LEVER_ZONE_X1 = 362;
// [?] 概率池圆钮内收至爆率条右端安全区：与红色球杆握把（SHAFT_X = 332）保持 ≥ 20px 视觉净空
const POOL_BTN = { x: 272, y: 80, w: 22, h: 22 };
const BATCH_BTN = { x: 240, y: 30, w: 92, h: 34 };
const BILLING = { x: 78, y: 26, w: 154, h: 44 };
const PET_AREA = { x: 18, y: 24, w: 46, h: 46 };

const INK = '#1D222C';
const SHELL = '#EFEBE3';
const SHELL_EDGE = '#2C3340';
const BASE_DARK = '#C9C4B8';
const PAPER = '#FCFBF8';
const TRAY = '#E1DDD3';
const SUBTLE = '#C9C4B8';
const MUTED = '#7C8595';
const SECONDARY = '#4B5464';
const ORANGE = '#E04832';
const GREEN = '#149660';
const AMBER = '#C87A0A';

const QUALITY_DOT: Record<Quality, string> = {
  normal: QUALITY_META.normal.color,
  rare: QUALITY_META.rare.color,
  epic: QUALITY_META.epic.color,
  legendary: QUALITY_META.legendary.color,
  prismatic: QUALITY_META.prismatic.color,
};

function easeOutCubic(p: number): number {
  return 1 - Math.pow(1 - p, 3);
}

function easeInQuad(p: number): number {
  return p * p;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export class MachineRenderer {
  private ctx: CanvasRenderingContext2D;
  private callbacks: MachineCallbacks;
  private spin: SpinAnim | null = null;
  private displayGrid: SymbolId[][] | null = null;
  private nudgeAnim: { col: number; t: number; from: SymbolId[][]; grid: SymbolId[][] } | null = null;
  private leverMs = -1;
  private leverDragging = false;
  private leverDragStart = 0;
  private leverManual = 0;
  private biteFlash = 0;
  private petGlow = 0;
  private eggT = 0;
  private shakeT = 0;
  private petClicks = 0;
  private lastWins: SpinWin[] = [];
  private winsT = 0;
  private time = 0;
  private runRef: Run | null = null;
  private pendingNudgeWins: SpinWin[] = [];
  private tickAcc = 0;

  // 自适应布局（逻辑坐标）
  private H = 520;
  private scaleX = 1;
  private scaleY = 1;
  private reelY = REEL_TOP;
  private cellH = 108;
  private reelH = 324;
  private nudgeY = 450;
  private shaftY = 360;

  constructor(
    private canvas: HTMLCanvasElement,
    callbacks: MachineCallbacks,
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('machine canvas 2d unavailable');
    this.ctx = ctx;
    this.callbacks = callbacks;
    this.resize();
    canvas.addEventListener('pointermove', (e) => this.onMove(e));
    canvas.addEventListener('pointerleave', () => {
      this.leverDragging = false;
      this.leverManual = 0;
      this.callbacks.onHover(null, null);
    });
    canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    canvas.addEventListener('pointerup', () => {
      this.leverDragging = false;
      this.leverManual = 0;
    });
  }

  /** 根据 #machine-frame 的实际宽高自适应填充，外框与战场主框顶底 1px 对齐。 */
  resize(): void {
    const cw = Math.max(120, this.canvas.clientWidth || this.canvas.parentElement?.clientWidth || 364);
    const ch = Math.max(160, this.canvas.clientHeight || this.canvas.parentElement?.clientHeight || 520);
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    this.H = Math.max(520, Math.min(1060, Math.round((W * ch) / cw)));
    this.canvas.width = Math.round(cw * dpr);
    this.canvas.height = Math.round(ch * dpr);
    this.scaleX = (cw * dpr) / W;
    this.scaleY = (ch * dpr) / this.H;
    this.ctx.setTransform(this.scaleX, 0, 0, this.scaleY, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    // 锁定近正方形 3×3 紧凑滚轮：格子高 84~92，符号占 74%，绝不随窗口拉成细长烟囱
    this.cellH = Math.max(84, Math.min(92, Math.floor((this.H - 470) / 3)));
    this.reelY = 116;
    this.reelH = this.cellH * 3;
    this.nudgeY = this.reelY + this.reelH + 10;
    this.shaftY = Math.round(this.reelY + this.reelH * 0.52);
  }

  get spinning(): boolean {
    return !!(this.spin && !this.spin.settled);
  }

  get nudgeBusy(): boolean {
    return !!this.nudgeAnim;
  }

  get leverAnimating(): boolean {
    return this.leverMs >= 0;
  }

  private toLocal(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * this.H,
    };
  }

  private toScreenPoint(lx: number, ly: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return { x: rect.left + (lx / W) * rect.width, y: rect.top + (ly / this.H) * rect.height };
  }

  cellScreenPoint(col: number, row: number): { x: number; y: number } {
    return this.toScreenPoint(REEL_X + col * (CELL_W + GAP) + CELL_W / 2, this.reelY + row * this.cellH + this.cellH / 2);
  }

  leverScreen(): { x: number; y: number } {
    return this.toScreenPoint(SHAFT_X, this.shaftY - ROD_LEN * 0.5);
  }

  /** 静止态红色球杆握把圆心（用于 [?] 防撞几何断言）。 */
  leverBallScreen(): { x: number; y: number } {
    return this.toScreenPoint(SHAFT_X, this.shaftY - ROD_LEN);
  }

  /** 当前动画帧的球杆握把圆心（含拉杆/回弹全过程）。 */
  leverBallLive(): { x: number; y: number } {
    const manual = this.leverDragging ? this.leverManual * 0.55 : 0;
    const theta = Math.min(0.82 * Math.PI, this.leverAngle() + manual);
    return this.toScreenPoint(SHAFT_X + Math.sin(theta) * 6, this.shaftY - ROD_LEN * Math.cos(theta));
  }

  nudgeScreen(col: number): { x: number; y: number } {
    return this.toScreenPoint(REEL_X + col * (CELL_W + GAP) + CELL_W / 2, this.nudgeY + NUDGE_H / 2);
  }

  petScreen(): { x: number; y: number } {
    return this.toScreenPoint(40, 47);
  }

  poolScreen(): { x: number; y: number } {
    return this.toScreenPoint(POOL_BTN.x + POOL_BTN.w / 2, POOL_BTN.y + POOL_BTN.h / 2);
  }

  private leverZone(): { x0: number; y0: number; x1: number; y1: number } {
    return {
      x0: LEVER_ZONE_X0,
      y0: this.shaftY - 188,
      x1: LEVER_ZONE_X1,
      y1: this.shaftY + 72,
    };
  }

  private hitTest(x: number, y: number, run: Run | null): MachineHover {
    if (x >= REEL_X && x <= REEL_X + REEL_W && y >= this.reelY && y <= this.reelY + this.reelH) {
      const col = Math.floor((x - REEL_X) / (CELL_W + GAP));
      const row = Math.floor((y - this.reelY) / this.cellH);
      if (col >= 0 && col < 3 && row >= 0 && row < 3) {
        const grid = this.currentGrid();
        const sym = grid[row][col];
        return { type: 'symbol', sym, chance: run ? run.symbolChance(sym) : 0, row, col };
      }
    }
    if (x > POOL_BTN.x && x < POOL_BTN.x + POOL_BTN.w && y > POOL_BTN.y && y < POOL_BTN.y + POOL_BTN.h) {
      return { type: 'pool' };
    }
    const lz = this.leverZone();
    if (x >= lz.x0 && x <= lz.x1 && y >= lz.y0 && y <= lz.y1) {
      if (run) {
        const preview = run.spinCostPreview();
        return { type: 'lever', free: preview.free, cost: preview.cost, overdrive: run.overdriveSpins };
      }
      return { type: 'lever', free: true, cost: 0, overdrive: 0 };
    }
    if (y >= this.nudgeY && y <= this.nudgeY + NUDGE_H) {
      for (let c = 0; c < 3; c++) {
        const cx = REEL_X + c * (CELL_W + GAP) + CELL_W / 2;
        if (Math.abs(x - cx) < 40) return { type: 'nudge', left: run?.nudgesLeft ?? 0 };
      }
    }
    if (x > BATCH_BTN.x && x < BATCH_BTN.x + BATCH_BTN.w && y > BATCH_BTN.y && y < BATCH_BTN.y + BATCH_BTN.h) {
      return { type: 'batch', value: (run?.batch ?? 1) as 1 | 2 | 3 };
    }
    if (x > PET_AREA.x && x < PET_AREA.x + PET_AREA.w && y > PET_AREA.y && y < PET_AREA.y + PET_AREA.h) {
      return { type: 'pet', clicks: run?.petClicks ?? 0 };
    }
    return { type: 'cabinet' };
  }

  private hoverAnchor(hover: MachineHover, x: number, y: number): AnchorRect {
    const { left, top } = this.canvas.getBoundingClientRect();
    const sx = this.canvas.getBoundingClientRect().width / W;
    const sy = this.canvas.getBoundingClientRect().height / this.H;
    const box = (lx: number, ly: number, lw: number, lh: number): AnchorRect => ({
      left: left + lx * sx,
      top: top + ly * sy,
      right: left + (lx + lw) * sx,
      bottom: top + (ly + lh) * sy,
    });
    if (hover?.type === 'symbol') {
      return box(REEL_X + hover.col * (CELL_W + GAP), this.reelY + hover.row * this.cellH, CELL_W, this.cellH);
    }
    if (hover?.type === 'pool') return box(POOL_BTN.x, POOL_BTN.y, POOL_BTN.w, POOL_BTN.h);
    if (hover?.type === 'batch') return box(BATCH_BTN.x, BATCH_BTN.y, BATCH_BTN.w, BATCH_BTN.h);
    if (hover?.type === 'pet') return box(PET_AREA.x, PET_AREA.y, PET_AREA.w, PET_AREA.h);
    if (hover?.type === 'nudge') {
      const col = Math.max(0, Math.min(2, Math.floor((x - REEL_X) / (CELL_W + GAP))));
      return box(REEL_X + col * (CELL_W + GAP), this.nudgeY, CELL_W, NUDGE_H);
    }
    if (hover?.type === 'lever') return box(LEVER_ZONE_X0, this.shaftY - ROD_LEN, LEVER_ZONE_X1 - LEVER_ZONE_X0, ROD_LEN + 40);
    return { left: left + x * sx, top: top + y * sy, right: left + x * sx, bottom: top + y * sy };
  }

  private onMove(e: PointerEvent): void {
    const { x, y } = this.toLocal(e);
    if (this.leverDragging) {
      this.leverManual = clamp01((y - this.leverDragStart) / 120);
    }
    const hover = this.hitTest(x, y, this.runRef);
    const interactive = hover && hover.type !== 'cabinet' && hover.type !== 'symbol';
    this.canvas.style.cursor = interactive ? 'pointer' : hover?.type === 'symbol' ? 'help' : 'default';
    this.callbacks.onHover(hover, hover && hover.type !== 'cabinet' ? this.hoverAnchor(hover, x, y) : null);
  }

  private onDown(e: PointerEvent): void {
    const { x, y } = this.toLocal(e);
    const hover = this.hitTest(x, y, this.runRef);
    if (!hover) return;
    if (hover.type === 'lever') {
      this.leverDragging = true;
      this.leverDragStart = y;
      if (!this.runRef || this.runRef.phase !== 'prep' || this.spinning) {
        this.shake();
        return;
      }
      this.callbacks.onLever();
    } else if (hover.type === 'nudge') {
      if (this.runRef && this.runRef.phase === 'prep' && !this.spinning && !this.nudgeAnim && hover.left > 0) {
        const col = Math.floor((x - REEL_X) / (CELL_W + GAP));
        this.callbacks.onNudge(Math.max(0, Math.min(2, col)));
      } else {
        this.shake();
      }
    } else if (hover.type === 'pet') {
      this.petGlow = 1;
      this.petClicks += 1;
      this.callbacks.onPet();
    } else if (hover.type === 'batch') {
      this.callbacks.onBatch();
    } else if (hover.type === 'pool') {
      this.callbacks.onPool();
    }
  }

  setRun(run: Run): void {
    this.runRef = run;
  }

  private currentGrid(): SymbolId[][] {
    if (this.displayGrid) return this.displayGrid;
    return [
      ['regex', 'coder', 'rag'],
      ['crawler', 'firewall', 'barista'],
      ['gold_bag', 'gem_cluster', 'tome'],
    ];
  }

  playSpin(plan: SpinPlan, run: Run): void {
    const prevGrid = this.currentGrid();
    const available = SYMBOLS.filter((s) => !run.removedSymbols.has(s.id)).map((s) => s.id);
    const cols: ColumnAnim[] = [];
    const hasWin = plan.wins.length > 0 || plan.jokerEgg || plan.nineSame;
    for (let c = 0; c < 3; c++) {
      const strip: SymbolId[] = [prevGrid[0][c], prevGrid[1][c], prevGrid[2][c]];
      for (let i = 0; i < 24; i++) {
        strip.push(available[Math.floor(Math.random() * available.length)] ?? 'gold_bag');
      }
      strip.push(plan.grid[0][c], plan.grid[1][c], plan.grid[2][c]);
      const delay = c * 130;
      const dur = 680 + c * 210 + (c === 2 && hasWin ? 540 : 0);
      cols.push({
        strip,
        targetScroll: 27 * this.cellH,
        scroll: 0,
        speed: 0,
        delay,
        dur,
        settled: false,
        bounceT: 0,
        suspense: c === 2 && hasWin,
      });
    }
    // 拉杆 185ms 咬合后才点火滚轮：滚动时间轴从 -185ms 起算，并清空上一轮残余态
    this.nudgeAnim = null;
    this.spin = { plan, cols, t: -185, settled: false };
    this.displayGrid = prevGrid.map((r) => r.slice());
    this.lastWins = [];
    this.winsT = 0;
  }

  playNudge(col: number, newGrid: SymbolId[][], wins: SpinWin[]): void {
    const from = this.currentGrid().map((r) => r.slice()) as SymbolId[][];
    this.nudgeAnim = { col, t: 0, from, grid: newGrid };
    this.displayGrid = newGrid;
    this.lastWins = [];
    this.winsT = 0;
    this.pendingNudgeWins = wins;
  }

  syncGrid(grid: SymbolId[][] | null): void {
    this.spin = null;
    this.nudgeAnim = null;
    this.pendingNudgeWins = [];
    this.displayGrid = grid ? grid.map((r) => r.slice()) : null;
    this.lastWins = [];
    this.winsT = 0;
    this.leverMs = -1;
    this.leverDragging = false;
    this.leverManual = 0;
    this.biteFlash = 0;
  }

  cheer(): void {
    this.winsT = 0;
  }

  flashEgg(): void {
    this.eggT = 2.6;
    this.petGlow = 1;
  }

  reset(): void {
    this.spin = null;
    this.nudgeAnim = null;
    this.displayGrid = null;
    this.lastWins = [];
    this.winsT = 0;
    this.petClicks = 0;
    this.eggT = 0;
    this.leverMs = -1;
    this.leverDragging = false;
    this.leverManual = 0;
    this.biteFlash = 0;
  }

  shake(): void {
    this.shakeT = 0.3;
  }

  pullLever(): void {
    this.leverMs = 0;
    this.biteFlash = 0;
  }

  update(dtMs: number, run: Run): void {
    this.setRun(run);
    const dt = Math.min(80, dtMs);
    this.time += dt;
    const dts = dt / 1000;
    if (this.leverMs >= 0) {
      const prev = this.leverMs;
      this.leverMs += dt;
      if (prev < 185 && this.leverMs >= 185) {
        this.biteFlash = 0.3;
        this.callbacks.onBite();
      }
      if (this.leverMs > 480) this.leverMs = -1;
    }
    this.biteFlash = Math.max(0, this.biteFlash - dts);
    this.petGlow = Math.max(0, this.petGlow - dts * 0.7);
    this.eggT = Math.max(0, this.eggT - dts);
    this.shakeT = Math.max(0, this.shakeT - dts);
    if (this.nudgeAnim) {
      this.nudgeAnim.t += dt;
      if (this.nudgeAnim.t >= 180) {
        this.nudgeAnim = null;
        this.lastWins = this.pendingNudgeWins;
        this.pendingNudgeWins = [];
        this.winsT = 0;
        this.callbacks.onNudgeSettled?.();
      }
    }
    if (this.spin) {
      this.spin.t += dt;
      let allSettled = true;
      let allBounceDone = true;
      for (let i = 0; i < 3; i++) {
        const col = this.spin.cols[i];
        const local = this.spin.t - col.delay;
        if (local < 0) {
          col.speed = 0;
          allSettled = false;
          allBounceDone = false;
          continue;
        }
        const p = Math.min(1, local / col.dur);
        const prevScroll = col.scroll;
        if (p >= 1) {
          if (!col.settled) {
            col.settled = true;
            col.bounceT = 0.085;
            this.callbacks.onStop(i);
          }
          col.scroll = col.targetScroll;
          col.speed = 0;
        } else {
          const nextScroll = easeOutCubic(p) * col.targetScroll;
          col.speed = (nextScroll - prevScroll) / Math.max(0.001, dts);
          col.scroll = nextScroll;
          allSettled = false;
          allBounceDone = false;
        }
        if (col.bounceT > 0) {
          col.bounceT = Math.max(0, col.bounceT - dts);
          if (col.bounceT > 0) allBounceDone = false;
        }
      }
      if (allSettled && allBounceDone && this.leverMs < 0 && this.spin && !this.spin.settled) {
        this.spin.settled = true;
        this.displayGrid = this.spin.plan.grid.map((r) => r.slice());
        this.lastWins = this.spin.plan.wins;
        this.winsT = 0;
        this.callbacks.onSettled(this.spin.plan);
      }
    }
    if (this.spin && !this.spin.settled) {
      this.tickAcc += dt;
      if (this.tickAcc >= 62) {
        this.tickAcc = 0;
        this.callbacks.onTick?.();
      }
    }
    if (this.lastWins.length > 0) this.winsT += dts;
  }

  render(run: Run): void {
    const ctx = this.ctx;
    const overdrive = run.overdriveSpins > 0;
    const shake = this.shakeT > 0 ? Math.sin(this.time * 0.06) * 2.4 : 0;
    const biteDip = this.biteFlash > 0 && this.leverMs >= 185 && this.leverMs < 250 ? 2 : 0;
    ctx.clearRect(0, 0, W, this.H);
    ctx.save();
    ctx.translate(shake, biteDip);
    this.drawCase(ctx, overdrive);
    this.drawStatusBar(ctx, run);
    this.drawOdds(ctx, run);
    this.drawReels(ctx);
    if (run.armedWild && run.wildCards > 0) this.drawWildReticle(ctx);
    this.drawNudges(ctx, run);
    this.drawLever(ctx, run);
    if (overdrive) this.drawOverdriveGlow(ctx);
    ctx.restore();
  }

  // ── 机壳 ────────────────────────────────────────────────────
  private drawCase(ctx: CanvasRenderingContext2D, overdrive: boolean): void {
    const caseH = this.H - CASE_MARGIN * 2 - 4;
    // 机座厚度
    ctx.fillStyle = BASE_DARK;
    ctx.beginPath();
    ctx.roundRect(CASE_MARGIN + 2, CASE_MARGIN + 6, W - CASE_MARGIN * 2 - 18, caseH - 4, 12);
    ctx.fill();
    // 柔和米白机壳
    ctx.fillStyle = SHELL;
    ctx.beginPath();
    ctx.roundRect(CASE_MARGIN, CASE_MARGIN, W - CASE_MARGIN * 2 - 18, caseH - 6, 12);
    ctx.fill();
    // 顶部微亮边
    ctx.fillStyle = '#FCFBF7';
    ctx.fillRect(CASE_MARGIN + 10, CASE_MARGIN + 2, W - CASE_MARGIN * 2 - 38, 2);
    // 2px 深石板灰干净外轮廓
    ctx.strokeStyle = SHELL_EDGE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(CASE_MARGIN, CASE_MARGIN, W - CASE_MARGIN * 2 - 18, caseH - 6, 12);
    ctx.stroke();
    // 底部机座暗边
    ctx.fillStyle = BASE_DARK;
    ctx.fillRect(CASE_MARGIN + 12, CASE_MARGIN + caseH - 12, W - CASE_MARGIN * 2 - 42, 4);
    // 下部机舱：列底微调键正下方即为宽口金属出奖槽，不再用灰色说明贴纸填充高度
    const chuteW = 236;
    const chuteX = (W - 18 - chuteW) / 2;
    const chuteY = Math.min(this.H - 64, this.nudgeY + NUDGE_H + 20);
    const bayTop = chuteY + 42;
    const bayBottom = this.H - CASE_MARGIN - 16;
    if (bayBottom - bayTop > 26) {
      this.drawBaseBay(ctx, bayTop, bayBottom);
    }
    // 两侧黄黑警示斜纹托架
    for (const side of [-1, 1] as const) {
      const bx = side < 0 ? chuteX - 18 : chuteX + chuteW + 4;
      ctx.save();
      ctx.beginPath();
      ctx.rect(bx, chuteY + 2, 14, 28);
      ctx.clip();
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#C99A2E' : '#1E242E';
        ctx.beginPath();
        ctx.moveTo(bx - 8 + i * 8, chuteY + 2);
        ctx.lineTo(bx - 3 + i * 8, chuteY + 2);
        ctx.lineTo(bx - 9 + i * 8, chuteY + 30);
        ctx.lineTo(bx - 14 + i * 8, chuteY + 30);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.fillStyle = '#20262F';
    ctx.beginPath();
    ctx.roundRect(chuteX, chuteY, chuteW, 32, 7);
    ctx.fill();
    ctx.strokeStyle = SHELL_EDGE;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#080B11';
    ctx.beginPath();
    ctx.roundRect(chuteX + 7, chuteY + 5, chuteW - 14, 15, 5);
    ctx.fill();
    const litWin = this.lastWins.length > 0 && this.winsT <= 2.4;
    if (litWin) {
      const q = this.lastWins.find((w) => w.quality)?.quality;
      ctx.fillStyle = q ? QUALITY_DOT[q] : AMBER;
      ctx.globalAlpha = 0.28 + Math.sin(this.time * 0.02) * 0.16;
      ctx.fillRect(chuteX + 10, chuteY + 7, chuteW - 20, 11);
      ctx.globalAlpha = 1;
    }
    drawRoundText(ctx, 'REWARD OUT', W / 2 - 9, chuteY + 13, 8.5, litWin ? '#FFF3C4' : '#8A93A2', 'center', false, false);
    drawRoundText(ctx, 'SUBAGENT SAMPLER MK.V', W / 2 - 9, chuteY + 26, 6.5, '#6B7484', 'center', false, false);
    if (overdrive) {
      ctx.save();
      ctx.globalAlpha = 0.5 + Math.sin(this.time * 0.008) * 0.2;
      ctx.strokeStyle = '#9333EA';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(CASE_MARGIN + 3, CASE_MARGIN + 3, W - CASE_MARGIN * 2 - 24, caseH - 12, 10);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ── 状态栏：宠物 / 内凹琥珀数码计费屏 / 并发胶囊 ──────────
  private drawStatusBar(ctx: CanvasRenderingContext2D, run: Run): void {
    const overdrive = run.overdriveSpins > 0;
    this.drawPet(ctx, run);
    const preview = run.spinCostPreview();
    const label = preview.free ? `FREE ×${overdrive ? run.overdriveSpins : Math.max(1, run.freeSpins)}` : `${preview.cost}`;
    const color = preview.free ? (overdrive ? '#C084FC' : '#34D399') : run.gold >= preview.cost ? '#FBBF24' : '#FF6B57';
    // 深石板黑内凹 LED 计费屏
    ctx.fillStyle = '#141923';
    ctx.beginPath();
    ctx.roundRect(BILLING.x, BILLING.y, BILLING.w, BILLING.h, 6);
    ctx.fill();
    ctx.strokeStyle = '#2C3340';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(BILLING.x + 3, BILLING.y + 3, BILLING.w - 6, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(BILLING.x + 3, BILLING.y + BILLING.h - 4, BILLING.w - 6, 1);
    const priceSize = preview.free ? 15 : preview.cost >= 1000 ? 17 : 21;
    if (!preview.free) {
      drawSpriteC(ctx, getSymbolSprite('gold_bag'), BILLING.x + 16, BILLING.y + 16, 16);
    }
    drawRoundText(
      ctx,
      label,
      BILLING.x + (preview.free ? 30 : 34),
      BILLING.y + 17,
      priceSize,
      color,
      'left',
      false,
      false,
    );
    const stageRoman = ['I', 'II', 'III', 'IV', 'V', 'VI'][Math.min(5, run.stageIndex)] ?? 'I';
    const pairIn = (run.stageSpins % 2) + 1;
    drawRoundText(
      ctx,
      `STAGE ${stageRoman} · 抽次 ${pairIn}/2`,
      BILLING.x + 10,
      BILLING.y + 33,
      8.5,
      '#FBBF24',
      'left',
      false,
      false,
    );
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = pairIn > i ? '#FBBF24' : '#3A4354';
      ctx.fillRect(BILLING.x + BILLING.w - 24 + i * 10, BILLING.y + 29, 7, 5);
    }
    // 并发倍率拨片键：×1 单抽 / ×2 · 3费 / ×3 · 6费
    const active = run.batch > 1;
    const mode = run.concurrentMode();
    const modeLabel = run.batch === 1 ? '×1 单抽' : `×${run.batch} · ${mode.costMult}费`;
    ctx.fillStyle = active ? INK : TRAY;
    ctx.beginPath();
    ctx.roundRect(BATCH_BTN.x, BATCH_BTN.y, BATCH_BTN.w, BATCH_BTN.h, BATCH_BTN.h / 2);
    ctx.fill();
    ctx.strokeStyle = active ? INK : SUBTLE;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    drawRoundText(
      ctx,
      modeLabel,
      BATCH_BTN.x + BATCH_BTN.w / 2,
      BATCH_BTN.y + BATCH_BTN.h / 2,
      10.5,
      active ? '#FAF8F3' : INK,
      'center',
      false,
      false,
    );
    // 狂热 / 余额不足 / 停稳提示：一行细字，绝不与价格重叠
    let hint = '';
    if (overdrive) hint = 'FATE OVERDRIVE · 狂热免费';
    else if (preview.free) hint = '本波免费采样';
    else if (this.spinning) hint = '采样中 · 停稳统一结算';
    else if (run.gold < preview.cost) hint = 'TOKEN 不足 · 回收/结算后再拉杆';
    if (hint) {
      drawRoundText(
        ctx,
        hint,
        BILLING.x + BILLING.w / 2,
        BILLING.y + BILLING.h + 9,
        8.5,
        overdrive ? '#C084FC' : run.gold < preview.cost && !preview.free ? ORANGE : SECONDARY,
        'center',
        false,
        false,
      );
    }
  }

  private drawPet(ctx: CanvasRenderingContext2D, run: Run): void {
    const cx = 40;
    const cy = 47;
    const heat = run.isHeat;
    // 天线
    ctx.strokeStyle = '#8A93A2';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + 1, cy - 14);
    ctx.quadraticCurveTo(cx + 7, cy - 22, cx + 5, cy - 27);
    ctx.stroke();
    ctx.fillStyle = heat ? ORANGE : GREEN;
    ctx.beginPath();
    ctx.arc(cx + 5, cy - 28, 2.4, 0, Math.PI * 2);
    ctx.fill();
    // 机身
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(cx - 17, cy - 12, 34, 28, 7);
    ctx.fill();
    ctx.fillStyle = SHELL;
    ctx.beginPath();
    ctx.roundRect(cx - 15, cy - 10, 30, 24, 6);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(cx - 12, cy - 7, 24, 16, 4);
    ctx.fill();
    drawRoundText(ctx, this.petFace(run), cx, cy + 1, 8, heat ? '#FFB6A4' : '#7DE3BC', 'center', false, false);
    // 脚
    ctx.fillStyle = '#8A93A2';
    ctx.fillRect(cx - 10, cy + 16, 6, 3);
    ctx.fillRect(cx + 4, cy + 16, 6, 3);
    if (this.petGlow > 0.03 || heat) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.petGlow + (heat ? 0.3 : 0));
      ctx.fillStyle = heat ? ORANGE : AMBER;
      ctx.fillRect(cx + 20, cy - 16, 2, 2);
      ctx.fillRect(cx - 23, cy + 4, 2, 2);
      ctx.restore();
    }
  }

  private petFace(run: Run): string {
    if (this.eggT > 0.4) return '(> ▽ <)';
    if (run.isHeat) return '(@ _ @)';
    if (this.lastWins.length > 0 && this.winsT < 2.2) return '( ★ ω ★ )';
    const t = this.time % 4200;
    if (t > 3600) return '( - ω - )';
    return '( •̀ ω •́ )';
  }

  // ── 五阶爆率色点条 + 圆形 ? 按钮 ──────────────────────────
  private drawOdds(ctx: CanvasRenderingContext2D, run: Run): void {
    const rates = run.rates();
    const buffed = run.rateBuff.spins > 0;
    QUALITIES.forEach((q, i) => {
      const gx = 20 + i * 52;
      if (q === 'prismatic') {
        ctx.fillStyle = '#9333EA';
        drawStarPixel(ctx, gx, 88, 4.6, '#9333EA');
        drawStarPixel(ctx, gx, 88, 2.6, '#67E8F9');
      } else {
        ctx.fillStyle = QUALITY_DOT[q];
        ctx.beginPath();
        ctx.arc(gx, 88, 4.4, 0, Math.PI * 2);
        ctx.fill();
      }
      const pct = rates[q] * 100;
      const base = pct >= 20 && Math.abs(pct - Math.round(pct)) < 0.05 ? `${Math.round(pct)}%` : `${pct.toFixed(1)}%`;
      const highlighted = buffed && (q === 'legendary' || q === 'prismatic');
      const text = highlighted ? `▲${base}` : base;
      drawRoundText(ctx, text, gx + 8, 88, 13, highlighted ? GREEN : INK, 'left', false, false);
    });
    // 分段爆率条：宽度按真实概率分配（右端为 [?] 防撞钮预留净空）
    let barX = 22;
    const barW = 246;
    for (const q of QUALITIES) {
      const w = Math.max(2.5, rates[q] * barW);
      ctx.fillStyle = QUALITY_DOT[q];
      ctx.fillRect(barX, 99, Math.max(1.5, w - 1.5), 3);
      barX += w;
    }
    ctx.fillStyle = TRAY;
    ctx.beginPath();
    ctx.arc(POOL_BTN.x + POOL_BTN.w / 2, POOL_BTN.y + POOL_BTN.h / 2, POOL_BTN.w / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = SUBTLE;
    ctx.lineWidth = 1;
    ctx.stroke();
    drawRoundText(ctx, '?', POOL_BTN.x + POOL_BTN.w / 2, POOL_BTN.y + POOL_BTN.h / 2, 12, SECONDARY, 'center', false, false);
  }

  // ── 3×3 暖白滚筒视窗 ────────────────────────────────────────
  private drawReels(ctx: CanvasRenderingContext2D): void {
    const winX = REEL_X - 2;
    const winW = REEL_W + 4;
    // 视窗底纸
    ctx.fillStyle = PAPER;
    ctx.fillRect(winX, this.reelY, winW, this.reelH);
    // 列间玻璃筒分隔：暗-亮-暗渐变，取代硬直线
    for (let c = 1; c < 3; c++) {
      const gx = REEL_X + c * (CELL_W + GAP) - GAP;
      const grad = ctx.createLinearGradient(gx, 0, gx + GAP, 0);
      grad.addColorStop(0, 'rgba(44,51,64,0.10)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.55)');
      grad.addColorStop(1, 'rgba(44,51,64,0.10)');
      ctx.fillStyle = grad;
      ctx.fillRect(gx, this.reelY, GAP, this.reelH);
    }
    for (let col = 0; col < 3; col++) {
      const x = REEL_X + col * (CELL_W + GAP);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, this.reelY, CELL_W, this.reelH);
      ctx.clip();
      this.drawReelColumn(ctx, col, x);
      this.drawWinsOverlay(ctx, col);
      // 上下圆柱柔和弧面阴影
      const topGrad = ctx.createLinearGradient(0, this.reelY, 0, this.reelY + 20);
      topGrad.addColorStop(0, 'rgba(28,33,43,0.14)');
      topGrad.addColorStop(1, 'rgba(28,33,43,0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(x, this.reelY, CELL_W, 20);
      const botGrad = ctx.createLinearGradient(0, this.reelY + this.reelH - 20, 0, this.reelY + this.reelH);
      botGrad.addColorStop(0, 'rgba(28,33,43,0)');
      botGrad.addColorStop(1, 'rgba(28,33,43,0.14)');
      ctx.fillStyle = botGrad;
      ctx.fillRect(x, this.reelY + this.reelH - 20, CELL_W, 20);
      ctx.restore();
    }
    this.drawWinFrame(ctx);
    // 中线“赢线”：极淡红线提示结算行
    const midY = Math.round(this.reelY + this.reelH / 2) + 0.5;
    ctx.save();
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = '#E04832';
    ctx.fillRect(winX + 4, midY, winW - 8, 1);
    ctx.globalAlpha = 0.6;
    ctx.fillRect(winX, midY - 2, 3, 5);
    ctx.fillRect(winX + winW - 3, midY - 2, 3, 5);
    ctx.restore();
    // 视窗仅一道 2px 内凹边框
    ctx.strokeStyle = SHELL_EDGE;
    ctx.lineWidth = 2;
    ctx.strokeRect(winX + 1, this.reelY + 1, winW - 2, this.reelH - 2);
    // 中奖柔光
    if (this.lastWins.length > 0 && this.winsT <= 2.4) {
      ctx.save();
      ctx.globalAlpha = 0.55 + Math.sin(this.time * 0.02) * 0.25;
      ctx.strokeStyle = '#C87A0A';
      ctx.lineWidth = 2;
      ctx.strokeRect(winX - 2, this.reelY - 2, winW + 4, this.reelH + 4);
      ctx.restore();
    }
    this.drawRivets(ctx);
  }

  /** 8 枚中奖连线铆钉灯：左四（横线×3 + 副对角）· 右四（竖线×3 + 主对角）。 */
  private drawRivets(ctx: CanvasRenderingContext2D): void {
    const active = this.lastWins.length > 0 && this.winsT <= 2.4;
    const rows = new Set<number>();
    const cols = new Set<number>();
    let d1 = false;
    let d2 = false;
    if (active) {
      for (const w of this.lastWins) {
        const cells = w.cells;
        if (cells.every(([r]) => r === cells[0][0])) rows.add(cells[0][0]);
        if (cells.every(([, c]) => c === cells[0][1])) cols.add(cells[0][1]);
        if (cells.some(([r, c]) => r === 0 && c === 0) && cells.some(([r, c]) => r === 2 && c === 2)) d1 = true;
        if (cells.some(([r, c]) => r === 0 && c === 2) && cells.some(([r, c]) => r === 2 && c === 0)) d2 = true;
      }
    }
    const qualityWin = this.lastWins.find((w) => w.quality)?.quality;
    const lit = qualityWin ? QUALITY_META[qualityWin].color : active ? '#FCD34D' : '#6B7484';
    const leftX = REEL_X - 10;
    const rightX = REEL_X + REEL_W + 10;
    const bottomY = this.reelY + this.reelH + 12;
    const studs: { x: number; y: number; on: boolean }[] = [
      { x: leftX, y: this.reelY + this.cellH * 0.5, on: rows.has(0) },
      { x: leftX, y: this.reelY + this.cellH * 1.5, on: rows.has(1) },
      { x: leftX, y: this.reelY + this.cellH * 2.5, on: rows.has(2) },
      { x: leftX, y: bottomY, on: d2 },
      { x: rightX, y: this.reelY + this.cellH * 0.5, on: cols.has(0) },
      { x: rightX, y: this.reelY + this.cellH * 1.5, on: cols.has(1) },
      { x: rightX, y: this.reelY + this.cellH * 2.5, on: cols.has(2) },
      { x: rightX, y: bottomY, on: d1 },
    ];
    for (const stud of studs) {
      ctx.fillStyle = '#2C3340';
      ctx.beginPath();
      ctx.arc(stud.x, stud.y, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1A1F28';
      ctx.lineWidth = 1;
      ctx.stroke();
      if (stud.on) {
        ctx.save();
        ctx.globalAlpha = 0.75 + Math.sin(this.time * 0.03) * 0.25;
        ctx.fillStyle = lit;
        ctx.beginPath();
        ctx.arc(stud.x, stud.y, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.arc(stud.x, stud.y, 6.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = '#141923';
        ctx.beginPath();
        ctx.arc(stud.x, stud.y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  /** 装填万能牌后：中心格金色准星锁框。 */
  private drawWildReticle(ctx: CanvasRenderingContext2D): void {
    const x0 = REEL_X + CELL_W + GAP;
    const y0 = this.reelY + this.cellH;
    ctx.save();
    ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
    ctx.fillRect(x0 + 3, y0 + 3, CELL_W - 6, this.cellH - 6);
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(x0 + 5, y0 + 5, CELL_W - 10, this.cellH - 10);
    ctx.setLineDash([]);
    const corner = 10;
    for (const [cx, cy, sx, sy] of [
      [x0 + 3, y0 + 3, 1, 1],
      [x0 + CELL_W - 3, y0 + 3, -1, 1],
      [x0 + 3, y0 + this.cellH - 3, 1, -1],
      [x0 + CELL_W - 3, y0 + this.cellH - 3, -1, -1],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * corner);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * corner, cy);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(20, 25, 35, 0.82)';
    ctx.beginPath();
    ctx.roundRect(x0 + CELL_W / 2 - 34, y0 + 9, 68, 12, 6);
    ctx.fill();
    drawRoundText(ctx, '🃏 WILD 锁定', x0 + CELL_W / 2, y0 + 15, 7.5, '#FBBF24', 'center', false, false);
    ctx.restore();
  }

  private drawWinFrame(ctx: CanvasRenderingContext2D): void {
    if (this.lastWins.length === 0 || this.winsT > 2.4) return;
    const fade =
      this.winsT < 0.25
        ? this.winsT / 0.25
        : this.winsT > 1.8
          ? Math.max(0, 1 - (this.winsT - 1.8) / 0.6)
          : 1;
    const winning = new Set<string>();
    for (const win of this.lastWins) for (const [r, c] of win.cells) winning.add(`${r}:${c}`);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (winning.has(`${r}:${c}`)) continue;
        ctx.save();
        ctx.globalAlpha = 0.16 * fade;
        ctx.fillStyle = INK;
        ctx.fillRect(REEL_X + c * (CELL_W + GAP), this.reelY + r * this.cellH, CELL_W, this.cellH);
        ctx.restore();
      }
    }
    for (const win of this.lastWins) {
      const color = win.quality ? QUALITY_META[win.quality].color : AMBER;
      const pts = win.cells.map(([r, c]) => ({
        x: REEL_X + c * (CELL_W + GAP) + CELL_W / 2,
        y: this.reelY + r * this.cellH + this.cellH / 2,
      }));
      ctx.save();
      ctx.globalAlpha = 0.85 * fade;
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.quadraticCurveTo(pts[1].x, pts[1].y, pts[2].x, pts[2].y);
      ctx.stroke();
      for (const p of pts) {
        ctx.fillStyle = color;
        ctx.fillRect(p.x - 4, p.y - 4, 8, 8);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
      }
      for (const [r, c] of win.cells) {
        ctx.globalAlpha = 0.1 * fade;
        ctx.fillStyle = color;
        ctx.fillRect(REEL_X + c * (CELL_W + GAP) + 3, this.reelY + r * this.cellH + 3, CELL_W - 6, this.cellH - 6);
      }
      ctx.restore();
    }
  }

  private drawReelColumn(ctx: CanvasRenderingContext2D, col: number, x: number): void {
    const spin = this.spin;
    const nudge = this.nudgeAnim;
    const cx = Math.round(x + CELL_W / 2);
    const symSize = Math.max(46, Math.min(Math.round(CELL_W * 0.74), Math.round(this.cellH * 0.82)));
    const drawSym = (sym: SymbolId, sx: number, sy: number, alpha = 1, scale = 1): void => {
      drawSpriteC(ctx, getSymbolSprite(sym), Math.round(sx), Math.round(sy), symSize * scale, false, alpha);
      if (alpha < 0.5) return;
      // 内禀品阶识别角标：普通素雅 / 稀有湛蓝 / 史诗暗紫 / 传说流金 / 棱彩全息
      const tier = SYMBOL_BY_ID[sym]?.tier ?? 'normal';
      if (tier === 'normal') return;
      const h = (symSize * scale) / 2 - 2;
      const cxx = Math.round(sx);
      const cyy = Math.round(sy);
      const corners: [number, number, number, number][] = [
        [cxx - h, cyy - h, 1, 1],
        [cxx + h, cyy - h, -1, 1],
        [cxx - h, cyy + h, 1, -1],
        [cxx + h, cyy + h, -1, -1],
      ];
      if (tier === 'rare') {
        ctx.fillStyle = '#2563EB';
        for (const [bx, by, dx, dy] of corners) {
          ctx.fillRect(bx, by, dx * 7, dy * 2);
          ctx.fillRect(bx, by, dx * 2, dy * 7);
        }
      } else if (tier === 'epic') {
        ctx.save();
        ctx.globalAlpha = 0.32 + Math.sin(this.time * 0.004 + cxx) * 0.1;
        ctx.fillStyle = '#7C3AED';
        ctx.fillRect(cxx - h, cyy - h, h * 2, h * 2);
        ctx.restore();
        ctx.fillStyle = '#7C3AED';
        for (const [bx, by, dx, dy] of corners) {
          ctx.fillRect(bx, by, dx * 7, dy * 2);
          ctx.fillRect(bx, by, dx * 2, dy * 7);
        }
      } else if (tier === 'legendary') {
        ctx.save();
        ctx.strokeStyle = '#D97706';
        ctx.lineWidth = 2;
        ctx.strokeRect(cxx - h - 1, cyy - h - 1, (h + 1) * 2, (h + 1) * 2);
        ctx.globalAlpha = 0.7 + Math.sin(this.time * 0.006) * 0.2;
        drawStarPixel(ctx, cxx + h, cyy - h, 3, '#FCD34D');
        ctx.restore();
      } else {
        const hues = ['#FF5C7A', '#FFC94D', '#7ED957', '#38D6C4', '#5B8CFF', '#B07CFF'];
        hues.forEach((color, i) => {
          const [bx, by, dx, dy] = corners[i % 4];
          ctx.fillStyle = color;
          ctx.fillRect(bx, by, dx * 8, dy * 2);
          ctx.fillRect(bx, by, dx * 2, dy * 8);
        });
        ctx.save();
        ctx.globalAlpha = 0.25 + Math.sin(this.time * 0.008 + cxx) * 0.12;
        ctx.strokeStyle = '#C026D3';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cxx - h, cyy - h, h * 2, h * 2);
        ctx.restore();
      }
    };
    if (spin && !spin.settled) {
      const c = spin.cols[col];
      if (spin.t < c.delay) {
        const grid = this.currentGrid();
        for (let r = 0; r < 3; r++) {
          drawSym(grid[r][col], cx, this.reelY + r * this.cellH + this.cellH / 2);
        }
        return;
      }
      if (c.settled) {
        // 已停稳列：直接按最终网格整数坐标落位，附带 85ms 短促无拖影机械回弹，绝不绘制残影
        const bouncePx = c.bounceT > 0 ? Math.round(Math.sin((c.bounceT / 0.085) * Math.PI) * 4) : 0;
        for (let r = 0; r < 3; r++) {
          drawSym(spin.plan.grid[r][col], cx, this.reelY + r * this.cellH + this.cellH / 2 + bouncePx);
        }
        return;
      }
      const scroll = c.scroll;
      const base = Math.floor(scroll / this.cellH);
      const frac = scroll - base * this.cellH;
      const local = spin.t - c.delay;
      const preLift = local < 95 ? Math.sin((Math.max(0, local) / 95) * Math.PI) * 6 : 0;
      // 仅在高速飞旋阶段（> 950 px/s）按实时速度线性衰减动感微残影，减速靠近停点前已完全归零
      const ghostFactor = clamp01((c.speed - 950) / 2200);
      const ghostOffset = Math.round(16 * ghostFactor);
      for (let r = -1; r < 4; r++) {
        const idx = (((base + r) % c.strip.length) + c.strip.length) % c.strip.length;
        const sym = c.strip[idx];
        const cy = this.reelY + r * this.cellH + this.cellH / 2 - frac - preLift;
        if (ghostFactor > 0.04 && ghostOffset >= 2) {
          drawSym(sym, cx, cy - ghostOffset, 0.14 * ghostFactor);
          drawSym(sym, cx, cy + ghostOffset, 0.22 * ghostFactor);
        }
        drawSym(sym, cx, cy);
      }
      if (c.suspense && !c.settled) {
        for (let i = 0; i < 3; i++) {
          const sx = x + 14 + ((Math.sin(this.time * 0.017 + i * 2.1) + 1) / 2) * (CELL_W - 28);
          const sy = this.reelY + 20 + ((Math.cos(this.time * 0.02 + i * 1.3) + 1) / 2) * (this.reelH - 40);
          ctx.fillStyle = AMBER;
          ctx.fillRect(Math.round(sx), Math.round(sy), 3, 3);
        }
      }
      return;
    }
    if (nudge && nudge.col === col) {
      const p = Math.min(1, nudge.t / 180);
      const offset = easeOutCubic(p) * this.cellH;
      for (let r = -2; r < 5; r++) {
        const row = ((r % 3) + 3) % 3;
        drawSym(nudge.from[row][col], cx, this.reelY + r * this.cellH + this.cellH / 2 + offset);
      }
      return;
    }
    const grid = this.currentGrid();
    for (let r = 0; r < 3; r++) {
      drawSym(grid[r][col], cx, this.reelY + r * this.cellH + this.cellH / 2);
    }
  }

  private drawWinsOverlay(ctx: CanvasRenderingContext2D, col: number): void {
    if (this.lastWins.length === 0 || this.winsT > 2.4) return;
    const alpha = this.winsT < 0.3 ? this.winsT / 0.3 : Math.max(0, 1 - (this.winsT - 1.8) / 0.6);
    for (const win of this.lastWins) {
      if (!win.cells.some(([, c]) => c === col)) continue;
      const color = win.quality ? QUALITY_META[win.quality].color : AMBER;
      for (const [r, c] of win.cells) {
        if (c !== col) continue;
        ctx.save();
        ctx.globalAlpha = 0.12 * alpha;
        ctx.fillStyle = color;
        ctx.fillRect(REEL_X + c * (CELL_W + GAP) + 2, this.reelY + r * this.cellH + 2, CELL_W - 4, this.cellH - 4);
        ctx.restore();
      }
    }
  }

  // ── 列底微调键 ──────────────────────────────────────────────
  private drawNudges(ctx: CanvasRenderingContext2D, run: Run): void {
    const enabled = run.phase === 'prep' && !this.spinning && run.nudgesLeft > 0;
    for (let c = 0; c < 3; c++) {
      const x = REEL_X + c * (CELL_W + GAP) + 4;
      const w = CELL_W - 8;
      // 干净浅灰立体小按键
      ctx.fillStyle = BASE_DARK;
      ctx.beginPath();
      ctx.roundRect(x, this.nudgeY + 2, w, NUDGE_H, 6);
      ctx.fill();
      ctx.fillStyle = enabled ? '#E9E5DC' : '#DCD8CE';
      ctx.beginPath();
      ctx.roundRect(x, this.nudgeY, w, NUDGE_H - 1, 6);
      ctx.fill();
      ctx.fillStyle = enabled ? '#FAF8F3' : '#E5E1D7';
      ctx.fillRect(x + 8, this.nudgeY + 2, w - 16, 1);
      drawRoundText(
        ctx,
        '▼ 微调',
        x + w / 2,
        this.nudgeY + NUDGE_H / 2 - 1,
        9.5,
        enabled ? INK : MUTED,
        'center',
        false,
        false,
      );
    }
    // 可用微调徽章：紧贴第三个键帽右侧，省掉整行底部说明
    const badgeX = REEL_X + 2 * (CELL_W + GAP) + CELL_W + 6;
    ctx.fillStyle = enabled ? AMBER : SUBTLE;
    ctx.beginPath();
    ctx.roundRect(badgeX, this.nudgeY + 3, 46, NUDGE_H - 6, 8);
    ctx.fill();
    drawRoundText(
      ctx,
      `×${run.nudgesLeft}`,
      badgeX + 23,
      this.nudgeY + NUDGE_H / 2,
      11,
      enabled ? '#FFF8E7' : MUTED,
      'center',
      false,
      false,
    );
  }

  /** 出奖槽下方的机械底舱：压力表、散热百叶、筹码传送窗与黄铜铭牌。 */
  private drawBaseBay(ctx: CanvasRenderingContext2D, top: number, bottom: number): void {
    const x = 22;
    const w = W - 18 - 44;
    const h = bottom - top;
    const midX = x + w / 2;
    ctx.save();
    ctx.fillStyle = '#DAD5C9';
    ctx.beginPath();
    ctx.roundRect(x, top, w, h, 7);
    ctx.fill();
    ctx.strokeStyle = '#BDB7A9';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(x + 6, top + 3, w - 12, 1);
    // 顶排：左右压力表 + 中央散热百叶
    const gaugeR = h > 180 ? 15 : 11;
    const gaugeY = top + gaugeR + (h > 180 ? 12 : 8);
    for (const side of [-1, 1] as const) {
      const gx = side < 0 ? x + 30 + (gaugeR - 11) : x + w - 30 - (gaugeR - 11);
      ctx.fillStyle = '#2A2F38';
      ctx.beginPath();
      ctx.arc(gx, gaugeY, gaugeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F4EEDF';
      ctx.beginPath();
      ctx.arc(gx, gaugeY, gaugeR - 3, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i <= 6; i++) {
        const an = Math.PI * 0.76 + (i / 6) * Math.PI * 1.48;
        ctx.fillStyle = i >= 5 ? ORANGE : '#6B6559';
        ctx.fillRect(gx + Math.cos(an) * (gaugeR - 5) - 0.5, gaugeY + Math.sin(an) * (gaugeR - 5) - 0.5, 1.4, 1.4);
      }
      const swing = Math.sin(this.time * 0.002 + (side < 0 ? 0 : 1.4)) * 0.35;
      const needle = Math.PI * 0.76 + Math.PI * 0.74 * (0.62 + swing * 0.2);
      ctx.strokeStyle = ORANGE;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(gx, gaugeY);
      ctx.lineTo(gx + Math.cos(needle) * (gaugeR - 5), gaugeY + Math.sin(needle) * (gaugeR - 5));
      ctx.stroke();
      ctx.fillStyle = '#2A2F38';
      ctx.beginPath();
      ctx.arc(gx, gaugeY, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    const ventW = Math.min(140, w - 130);
    const ventH = Math.max(12, gaugeR * 1.1);
    const ventX = midX - ventW / 2;
    const ventY = gaugeY - ventH / 2;
    ctx.fillStyle = '#B9B3A5';
    ctx.beginPath();
    ctx.roundRect(ventX, ventY, ventW, ventH, 3);
    ctx.fill();
    ctx.fillStyle = '#8F897C';
    ctx.beginPath();
    ctx.roundRect(ventX + 2, ventY + 2, ventW - 4, ventH - 4, 2);
    ctx.fill();
    for (let i = 1; i < 4; i++) {
      ctx.fillStyle = '#6B6559';
      ctx.fillRect(ventX + 6, ventY + (ventH / 4) * i, ventW - 12, 1);
    }
    // 中央玻璃筹码传送窗：滚动皮带 + 移动金币
    const glassX = x + 14;
    const glassW = w - 28;
    const glassTop = gaugeY + gaugeR + 9;
    const glassH = Math.max(18, Math.min(h * 0.55, bottom - glassTop - 46));
    if (bottom - glassTop > glassH + 28) {
      ctx.fillStyle = '#8F897C';
      ctx.beginPath();
      ctx.roundRect(glassX, glassTop, glassW, glassH, 4);
      ctx.fill();
      ctx.fillStyle = '#10151D';
      ctx.beginPath();
      ctx.roundRect(glassX + 2, glassTop + 2, glassW - 4, glassH - 4, 3);
      ctx.fill();
      const beltY = glassTop + glassH - 9;
      ctx.fillStyle = '#232A35';
      ctx.fillRect(glassX + 4, beltY, glassW - 8, 5);
      for (let rx = glassX + 12; rx < glassX + glassW - 8; rx += 16) {
        ctx.fillStyle = Math.floor(this.time * 0.01 + rx) % 2 === 0 ? '#39424F' : '#2C3440';
        ctx.beginPath();
        ctx.arc(rx, beltY + 2.5, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      // 金币储币柱：像冷却塔里堆叠的奖池筹码
      const stackKinds = [4, 2, 5, 3, 5, 2, 4];
      for (let s = 0; s < stackKinds.length; s++) {
        const sx = glassX + 14 + s * ((glassW - 34) / (stackKinds.length - 1));
        for (let c = 0; c < stackKinds[s]; c++) {
          const cy = beltY - 3 - c * 3;
          ctx.fillStyle = '#6B4405';
          ctx.beginPath();
          ctx.ellipse(sx, cy + 1, 4.2, 2.1, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = c === stackKinds[s] - 1 ? '#FDE68A' : '#FBBF24';
          ctx.beginPath();
          ctx.ellipse(sx, cy, 4, 1.8, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      const travel = glassW - 36;
      for (let i = 0; i < 6; i++) {
        const cxp = glassX + 14 + ((this.time * 0.028 + i * (travel / 6)) % travel);
        const cyp = beltY - 8 - (i % 2) * 4;
        ctx.fillStyle = '#8A5307';
        ctx.beginPath();
        ctx.ellipse(cxp, cyp + 1.4, 4.6, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.ellipse(cxp, cyp, 4.2, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FDE68A';
        ctx.fillRect(cxp - 1, cyp - 1, 2, 1);
      }
      ctx.fillStyle = 'rgba(251,191,36,0.5)';
      ctx.font = '700 5.4px "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('TOKEN RESERVE · 8-LINE', glassX + 7, glassTop + 9);
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.beginPath();
      ctx.moveTo(glassX + 4, glassTop + 2);
      ctx.lineTo(glassX + glassW - 30, glassTop + 2);
      ctx.lineTo(glassX + glassW - 60, glassTop + glassH - 3);
      ctx.lineTo(glassX + 4, glassTop + glassH - 3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(103,232,249,0.25)';
      ctx.lineWidth = 1;
      ctx.strokeRect(glassX + 2.5, glassTop + 2.5, glassW - 5, glassH - 5);
    }
    // 黄铜制造商铭牌 + 序列号
    const plateW = Math.min(170, w - 80);
    const plateY = Math.min(bottom - 26, glassTop + glassH + 10);
    if (bottom - plateY > 12) {
      ctx.fillStyle = '#C9A227';
      ctx.beginPath();
      ctx.roundRect(midX - plateW / 2, plateY, plateW, 13, 3);
      ctx.fill();
      ctx.fillStyle = '#8A6914';
      ctx.beginPath();
      ctx.roundRect(midX - plateW / 2 + 1, plateY + 1, plateW - 2, 11, 2);
      ctx.fill();
      drawRoundText(ctx, 'PNEUMATIC REEL ASSEMBLY · MK.V', midX, plateY + 6.5, 6.2, '#FBE9A8', 'center', false, false);
      drawRoundText(
        ctx,
        `SERIAL 0x${(0x16a0 + (this.petClicks % 999)).toString(16).toUpperCase()} · 8-LINE PAYOUT BUS`,
        midX,
        plateY + 20,
        5.8,
        '#8F897C',
        'center',
        false,
        false,
      );
    }
    // 四角铆钉 + 角落警示贴
    for (const [bx, by] of [
      [x + 6, top + 6],
      [x + w - 6, top + 6],
      [x + 6, bottom - 6],
      [x + w - 6, bottom - 6],
    ] as const) {
      ctx.fillStyle = '#A9A396';
      ctx.beginPath();
      ctx.arc(bx, by, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#E8C74A';
    ctx.beginPath();
    ctx.moveTo(x + w - 24, bottom - 16);
    ctx.lineTo(x + w - 14, bottom - 16);
    ctx.lineTo(x + w - 19, bottom - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3A2F0E';
    ctx.font = '800 5px "Cascadia Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('!', x + w - 19, bottom - 11);
    ctx.restore();
  }

  // ── 外挂式 L 型金属拉杆 ─────────────────────────────────────
  private leverAngle(): number {
    if (this.leverMs < 0) return 0;
    const ms = this.leverMs;
    if (ms < 55) return (ms / 55) * 0.08 * Math.PI;
    if (ms < 195) {
      const p = (ms - 55) / 140;
      return (0.08 + 0.74 * easeInQuad(p)) * Math.PI;
    }
    const p = clamp01((ms - 195) / 285);
    return 0.82 * Math.PI * (1 - p) * (1 - p) * Math.cos(p * Math.PI * 3.2);
  }

  private drawLever(ctx: CanvasRenderingContext2D, run: Run): void {
    const enabled = run.phase === 'prep' && !this.spinning;
    const shaftY = this.shaftY;
    // 转轴底座
    ctx.fillStyle = '#C8CFD9';
    ctx.beginPath();
    ctx.roundRect(302, shaftY - 14, 12, 28, 4);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#7B8494';
    ctx.beginPath();
    ctx.arc(308, shaftY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F4F6F9';
    ctx.beginPath();
    ctx.arc(307, shaftY - 1, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // 水平短连轴
    ctx.strokeStyle = INK;
    ctx.lineWidth = 14;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(312, shaftY);
    ctx.lineTo(334, shaftY);
    ctx.stroke();
    ctx.strokeStyle = '#C8CFD9';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(312, shaftY);
    ctx.lineTo(334, shaftY);
    ctx.stroke();
    ctx.strokeStyle = '#F4F6F9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(312, shaftY - 3.5);
    ctx.lineTo(333, shaftY - 3.5);
    ctx.stroke();
    ctx.strokeStyle = '#7B8494';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(312, shaftY + 3.5);
    ctx.lineTo(333, shaftY + 3.5);
    ctx.stroke();
    // 关节
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(SHAFT_X, shaftY, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C8CFD9';
    ctx.beginPath();
    ctx.arc(SHAFT_X, shaftY, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F4F6F9';
    ctx.beginPath();
    ctx.arc(SHAFT_X - 1.5, shaftY - 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // 角度与球心（绕底轴透视缩短翻折）
    const manual = this.leverDragging ? this.leverManual * 0.55 : 0;
    const theta = Math.min(0.82 * Math.PI, this.leverAngle() + manual);
    const ballX = SHAFT_X + Math.sin(theta) * 6;
    const ballY = shaftY - ROD_LEN * Math.cos(theta);
    // 快速下压残影
    if (this.leverMs >= 90 && this.leverMs < 200) {
      for (let i = 1; i <= 2; i++) {
        const t2 = Math.max(0, this.leverMs - i * 30);
        const p = (Math.min(t2, 195) - 55) / 140;
        if (t2 < 55 || p < 0) continue;
        const ang = (0.08 + 0.74 * easeInQuad(clamp01(p))) * Math.PI;
        ctx.save();
        ctx.globalAlpha = 0.16 / i;
        ctx.fillStyle = '#E04832';
        ctx.beginPath();
        ctx.arc(SHAFT_X + Math.sin(ang) * 6, shaftY - ROD_LEN * Math.cos(ang), BALL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    // 金属长杆（深墨描边 + 左亮右暗）
    ctx.strokeStyle = INK;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(SHAFT_X, shaftY);
    ctx.lineTo(ballX, ballY);
    ctx.stroke();
    ctx.strokeStyle = '#C8CFD9';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(SHAFT_X, shaftY);
    ctx.lineTo(ballX, ballY);
    ctx.stroke();
    ctx.strokeStyle = '#F4F6F9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(SHAFT_X - 3, shaftY);
    ctx.lineTo(ballX - 3, ballY);
    ctx.stroke();
    ctx.strokeStyle = '#7B8494';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(SHAFT_X + 3, shaftY);
    ctx.lineTo(ballX + 3, ballY);
    ctx.stroke();
    // 街机大红球握把
    drawPixelEllipse(ctx, ballX, ballY, BALL_R + 2, BALL_R + 2, INK);
    drawPixelEllipse(ctx, ballX, ballY, BALL_R, BALL_R, enabled ? '#E04832' : '#B65448');
    drawPixelEllipse(ctx, ballX + 3, ballY + 5, BALL_R - 4, BALL_R - 3, enabled ? '#9E2518' : '#7A3A33');
    drawPixelEllipse(ctx, ballX - 4, ballY - 5, BALL_R - 5, BALL_R - 6, enabled ? '#FF9B8A' : '#D69488');
    drawPixelEllipse(ctx, ballX - 6, ballY - 8, 4, 2.6, '#FFE3DC');
    // 待命提示光
    if (enabled) {
      ctx.save();
      ctx.globalAlpha = 0.28 + Math.sin(this.time * 0.008) * 0.18;
      ctx.strokeStyle = '#E04832';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ballX, ballY, BALL_R + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    drawRoundText(ctx, 'PULL', 316, shaftY + 42, 7.5, MUTED, 'center', false, false);
  }

  private drawOverdriveGlow(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.globalAlpha = 0.5 + Math.sin(this.time * 0.006) * 0.25;
    ctx.strokeStyle = '#9333EA';
    ctx.lineWidth = 2;
    const winX = REEL_X - 2;
    const winW = REEL_W + 4;
    ctx.beginPath();
    ctx.roundRect(winX - 4, this.reelY - 4, winW + 8, this.reelH + 8, 4);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const sx = 40 + ((Math.sin(this.time * 0.002 + i * 1.7) + 1) / 2) * 240;
      const sy = this.reelY + ((Math.cos(this.time * 0.0016 + i * 2.3) + 1) / 2) * this.reelH;
      ctx.globalAlpha = 0.5 + Math.sin(this.time * 0.01 + i) * 0.3;
      ctx.fillStyle = i % 2 === 0 ? '#C87A0A' : '#C026D3';
      ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2);
    }
    ctx.restore();
  }

  static symbolName(sym: SymbolId): string {
    return SYMBOL_BY_ID[sym].name;
  }
}
