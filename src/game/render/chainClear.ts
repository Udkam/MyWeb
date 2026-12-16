import { FillGradient, type Graphics, type Matrix } from 'pixi.js';
import { BOARD_WIDTH, VISIBLE_START_ROW, type BoardMaterial, type Cell, type GameState, type MutationItem } from '../core';
import type { MutationChainPresentationPlan } from '../../animation/mutationChainTimeline';
import { MUTATION_VFX_TOKENS } from '../../design/mutationTokens';
import { itemMatrices } from './tileTextures';
import type { PieceMaterial } from './theme';

interface Group {
  type: BoardMaterial;
  cells: Cell[];
  item?: MutationItem;
  faces?: Map<Cell, Matrix>;
}

type Well = { x: number; y: number; cell: number };
const palette = MUTATION_VFX_TOKENS.bomb.palette;

/** Snapshot both layers before the live board releases the carriers and their rotated UVs. */
export function captureChainSurface(
  board: GameState['board'],
  carriers: GameState['mutationCarriers'],
  orders: ReadonlyMap<number, readonly Matrix[]>,
  origin: readonly Cell[],
  triggerRows: readonly number[],
) {
  const ordinary = new Map<BoardMaterial, Group>();
  const items: Group[] = [];
  const occupied = new Set<number>();
  // A tall carrier can cross separate clear rows. Averaging their heights
  // would ignite the unfilled row between them.
  const originRow = origin.find(c => c.y >= VISIBLE_START_ROW && triggerRows.includes(c.y))?.y;
  const source = originRow === undefined ? origin : origin.filter(c => c.y === originRow);
  const originX = source.length ? source.reduce((sum, c) => sum + c.x + .5, 0) / source.length : BOARD_WIDTH / 2;
  for (const { id, item, cells } of carriers) {
    const order = orders.get(id);
    const faces = new Map<Cell, Matrix>();
    for (const [i, { x, y }] of cells.entries()) {
      if (y < VISIBLE_START_ROW || !board[y]?.[x]) continue;
      occupied.add(y * BOARD_WIDTH + x);
      faces.set({ x, y: y - VISIBLE_START_ROW }, order?.[i] ?? itemMatrices[item][i]!);
    }
    if (faces.size) {
      const visible = [...faces.keys()];
      const first = visible[0]!;
      items.push({ type: board[first.y + VISIBLE_START_ROW]![first.x]!, item, cells: visible, faces });
    }
  }
  for (let y = VISIBLE_START_ROW; y < board.length; y++) {
    for (let x = 0; x < BOARD_WIDTH; x++) {
      const type = board[y]?.[x];
      if (!type || occupied.has(y * BOARD_WIDTH + x)) continue;
      const group = ordinary.get(type) ?? { type, cells: [] };
      group.cells.push({ x, y: y - VISIBLE_START_ROW });
      ordinary.set(type, group);
    }
  }
  return { groups: [...ordinary.values(), ...items], originX, originRow };
}

// A single immutable warm falloff, sampled in local space at every board size.
let glow: FillGradient | undefined;
function light(g: Graphics, x: number, y: number, rx: number, ry: number, alpha: number): void {
  glow ??= new FillGradient({
    type: 'radial', textureSpace: 'local', center: { x: .5, y: .5 }, outerRadius: .5,
    colorStops: [
      { offset: 0, color: '#fffbd9ff' }, { offset: .14, color: '#ffca69ed' },
      { offset: .35, color: '#ff732c92' }, { offset: .68, color: '#ff381f30' },
      { offset: 1, color: '#ff341900' },
    ],
  });
  g.rect(x - rx, y - ry, rx * 2, ry * 2).fill({ fill: glow, alpha });
}

/** A front reaches the sides within a beat. Adjacent faces share the same endpoint. */
function lag(x: number, originX: number): number {
  const distance = Math.max(0, Math.abs(x - originX) - .5);
  return .89 * (1 - Math.exp(-.13 * distance * distance));
}

export function chainDelay(column: number, originX: number): number {
  return Math.min(lag(column, originX), lag(column + 1, originX));
}

export interface ChainCut {
  cell: Cell;
  material: PieceMaterial;
  elapsed: number;
}

/** The trigger band splits once at its outer edges. Disjoint triggers propagate independently. */
export function drawChainCuts(
  g: Graphics, well: Well, plan: MutationChainPresentationPlan, originX: number, cuts: readonly ChainCut[],
): void {
  const u = well.cell;
  const seams: { x1: number; y1: number; x2: number; y2: number; mid: number; tip: number }[] = [];
  for (const { cell, material, elapsed } of cuts) {
    const t = elapsed / plan.beatMs;
    if (t >= 2) continue;
    const start = t - lag(cell.x, originX);
    const finish = t - lag(cell.x + 1, originX);
    const left = Math.max(0, Math.min(1, start));
    const right = Math.max(0, Math.min(1, finish));
    if (left === 1 && right === 1) continue;
    const x = well.x + cell.x * u, y = well.y + cell.y * u;
    // Clip both ends of the hot edge, so crossing a row boundary never doubles it.
    const delta = finish - start;
    const x1 = delta ? x + (left - start) / delta * u : x;
    const x2 = delta ? x + (right - start) / delta * u : x + u;
    const distance = plan.rowBeats[cell.y]!.distance;
    const meeting = distance > 0 && plan.rowBeats[cell.y - 1]?.distance === distance - 1
      && plan.rowBeats[cell.y + 1]?.distance === distance - 1;
    const seed = (cell.x * 37 + cell.y * 23) % 17;
    for (const side of [-1, 1]) {
      if (distance && plan.rowBeats[cell.y - side]?.distance !== distance - 1) continue;
      if (!distance && plan.rowBeats[cell.y + side]?.distance === 0) continue;
      const end = meeting ? y + u * .5 : side > 0 ? y + u : y;
      const reach = distance && !meeting ? u : .5 * u;
      const a = end - side * (1 - left) * reach;
      const b = end - side * (1 - right) * reach;
      const mid = x1 + (x2 - x1) * (.36 + seed * .017);
      const tip = (a + b) * .5 + (seed - 8) * .012 * reach * Math.sin((left + right) * Math.PI * .5);
      g.poly([x, end, x, a, x1, a, mid, tip, x2, b, x + u, b, x + u, end])
        .fill({ color: material.fillEnd, alpha: .95 });
      g.poly([x, a, x1, a, mid, tip, x2, end, x, end]).fill({ color: material.innerEdge, alpha: .32 });
      if (x2 > x1) seams.push({ x1, y1: a, x2, y2: b, mid, tip });
    }
  }

  // Draw all the surfaces first so a neighbouring cell can't cut a hole in the glow.
  for (const { x1, y1, x2, y2 } of seams) {
    light(g, (x1 + x2) / 2, (y1 + y2) / 2, u * 1.08, u * .82, .69 * (x2 - x1) / u);
  }
  for (const { x1, y1, x2, y2, mid, tip } of seams) {
    g.moveTo(x1, y1).lineTo(mid, tip).lineTo(x2, y2)
      .stroke({ color: palette.glow, width: u * .15, alpha: .84 });
    g.moveTo(x1, y1).lineTo(mid, tip).lineTo(x2, y2)
      .stroke({ color: 0xfffce4, width: Math.max(1, u * .063), alpha: 1 });
  }
  for (const { cell, material, elapsed } of cuts) {
    const delay = plan.beatMs * chainDelay(cell.x, originX);
    const t = (elapsed - delay) / (plan.fadeMs - delay);
    const seed = (cell.y * 87 + cell.x * 59 + cell.y * cell.x * 101) % 151;
    const normal = (cell.x + .5 - originX) / BOARD_WIDTH;
    const above = plan.rowBeats[cell.y - 1]?.distance ?? Infinity;
    const below = plan.rowBeats[cell.y + 1]?.distance ?? Infinity;
    const direction = above === below ? (seed % 2 ? 1 : -1) : below < above ? -1 : 1;
    for (let i = 0; i < 3; i++) {
      const r = (seed * (i + 3) + 53 * i) % 97 / 97;
      const p = (t - .06 * i) / (.62 + .26 * r);
      if (p <= 0 || p >= 1) continue;
      const fade = 1 - p;
      const travel = 1 - fade * fade;
      const dx = normal * 1.1 + (r - .5) * 1.45;
      const dy = (.32 + r * .85) * -direction;
      const px = well.x + (cell.x + .5 + (i - 1) * .25 + dx * travel) * u;
      const py = well.y + (cell.y + .5 + dy * travel + p * p * .62) * u;
      if (i === 1) {
        const tail = u * .52 * fade;
        g.moveTo(px, py).lineTo(px - dx * tail, py - dy * tail)
          .stroke({ color: palette.highlight, width: Math.max(1, u * .05 * fade), alpha: fade });
      } else {
        const size = u * (.11 + .27 * r) * fade;
        const angle = seed + i * 2.1 + (r - .5) * 6 * p;
        const a = Math.cos(angle) * size, b = Math.sin(angle) * size;
        g.poly([px - a, py - b, px + b * .64, py - a * .64, px + a, py + b, px - b * .27, py + a * .27])
          .fill({ color: i ? material.fillStart : palette.primary, alpha: fade });
        g.moveTo(px - a, py - b).lineTo(px + b * .64, py - a * .64)
          .stroke({ color: i ? material.innerEdge : palette.highlight, width: Math.max(1, .04 * u), alpha: fade });
      }
    }
  }
}

/** One reflection at either wall follows each outward front, even through open space. */
export function drawChainLight(
  g: Graphics, well: Well, plan: MutationChainPresentationPlan, elapsed: number,
  originX: number, originRow: number | undefined,
): void {
  const u = well.cell;
  const time = elapsed - plan.revealMs;
  if (time < plan.beatMs) {
    const intensity = time < 0 ? (elapsed / plan.revealMs) ** 3 : 1 - time / plan.beatMs;
    if (originRow !== undefined && intensity > 0) {
      const x = well.x + originX * u;
      const y = well.y + u * (originRow - VISIBLE_START_ROW + .5);
      light(g, x, y, u * (1 + intensity * 1.5), u * 1.5, intensity);
      const w = u * 2.2 * intensity, h = u * .09 * intensity;
      g.poly([x - w, y + h, x, y - h, x + w, y - h, x, y + h])
        .fill({ color: 0xfff7cb, alpha: intensity });
    }
  }
  if (time <= 0) return;
  const rows = plan.rowBeats;
  for (const side of [-1, 1]) {
    const boundary = side === -1 ? rows[0]! : rows.at(-1)!;
    for (const wall of [0, BOARD_WIDTH]) {
      const x = well.x + (wall === 0 ? .045 : wall - .045) * u;
      const elapsedRows = time / plan.beatMs - lag(wall, originX);
      if (elapsedRows <= 0) continue;
      const pastEdge = Math.max(0, elapsedRows - boundary.distance - .5);
      const fade = Math.min(1, elapsedRows * 1.3) * Math.max(0, 1 - pastEdge / 2.5);
      if (fade <= 0) continue;
      const y = well.y + u * ((side < 0 ? .5 : rows.length - .5) + side * Math.min(.45, elapsedRows - boundary.distance));
      const tail = y - side * u * Math.min(3.6, elapsedRows) * (1 - pastEdge / 2.5);
      light(g, x, y, u * .53, u * 2.1, .66 * fade);
      g.poly([x, tail, x + u * .085, y, x, y + side * u * .2, x - u * .085, y])
        .fill({ color: palette.primary, alpha: .77 * fade });
      g.moveTo(x, y).lineTo(x, y * .58 + tail * .42)
        .stroke({ width: Math.max(1, u * .043), color: 0xffedba, alpha: fade });
    }
  }
}
