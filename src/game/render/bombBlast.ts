import { FillGradient, type Graphics } from 'pixi.js';
import type { MutationTimeline } from '../../animation/mutationTimeline';
import { MUTATION_VFX_TOKENS } from '../../design/mutationTokens';
import type { PieceMaterial } from './theme';
import { BOARD_HEIGHT, BOARD_WIDTH, VISIBLE_START_ROW, type Cell } from '../core';

const palette = MUTATION_VFX_TOKENS.bomb.palette;
const hot = 0xfff9dc;

// A single immutable warm falloff, sampled in local space at every board size.
let glow: FillGradient | undefined;
export function light(g: Graphics, x: number, y: number, rx: number, ry: number, alpha: number): void {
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

const { enterMs, pulseMs } = MUTATION_VFX_TOKENS.bomb.animation;
export const BOMB_IMPACT_MS = enterMs + pulseMs;

interface BlastBand {
  first: number;
  last: number;
  x: number;
  y: number;
}

/** Each contiguous band has its own ignition point in board coordinates. */
export function blastBands(blastRows: readonly number[], cells: readonly Cell[]): BlastBand[] {
  const rows = [...new Set(blastRows.filter(y => y >= VISIBLE_START_ROW && y < BOARD_HEIGHT))]
    .sort((a, b) => a - b);
  const bands: BlastBand[] = [];
  for (let i = 0; i < rows.length; i++) {
    const first = rows[i]!;
    while (rows[i + 1] === rows[i]! + 1) i++;
    const last = rows[i]!;
    const hits = cells.filter(c => c.y >= first && c.y <= last);
    const x = hits.length ? hits.reduce((sum, c) => sum + c.x, 0) / hits.length : (BOARD_WIDTH - 1) / 2;
    const y = hits.length ? hits.reduce((sum, c) => sum + c.y, 0) / hits.length : (first + last) / 2;
    bands.push({ first, last, x, y });
  }
  return bands;
}

/** One shared break time for the intact face, its split and the flying chip. */
export function blastSource(cell: Cell, band: BlastBand, material: PieceMaterial) {
  const dx = cell.x - band.x;
  const distance = Math.hypot(dx, cell.y + VISIBLE_START_ROW - band.y);
  const seed = (cell.x * 37 + cell.y * 23) % 17;
  const delay = Math.max(0, distance - .85) * (15 + seed * .16);
  return { cell, material, dx, delay, seed };
}

export function drawBombBlast(
  g: Graphics, well: { x: number; y: number; cell: number; width: number },
  bands: readonly BlastBand[], timeline: MutationTimeline,
): void {
  const u = well.cell;
  const warning = timeline.sample('warning');
  const pulse = timeline.sample('pulse');
  const winding = warning.active || pulse.active;
  const charge = warning.active ? warning.progress * .38 : .38 + .62 * pulse.progress;
  const age = timeline.elapsed - BOMB_IMPACT_MS;
  for (const band of bands) {
    const top = well.y + (band.first - VISIBLE_START_ROW) * u;
    const bottom = well.y + (band.last + 1 - VISIBLE_START_ROW) * u;
    const x = well.x + u * (band.x + .5);
    const y = well.y + u * (band.y - VISIBLE_START_ROW + .5);

    if (winding) {
      // Warm the two actual cut edges and draw the light back into the carrier.
      for (const edge of [top, bottom]) {
        const end = well.x + well.width;
        const w = u * (.024 + charge * .05);
        g.poly([well.x, edge, x, edge - w, end, edge, x, edge + w])
          .fill({ color: palette.glow, alpha: .25 + charge * .65 });
        for (const side of [well.x, end]) {
          const head = side + (x - side) * charge;
          const behind = side + (x - side) * Math.max(0, charge - .32);
          g.poly([head, edge - w, head, edge + w, behind, edge]).fill({ color: hot, alpha: charge });
        }
      }
      light(g, x, y, u * (2.4 - charge), u * (1.9 - charge), .3 + .7 * charge);
      const w = u * (1.15 + .9 * charge), h = u * .085 * charge;
      g.poly([x - w, y, x, y - h, x + w, y, x, y + h]).fill({ color: hot, alpha: charge });
      continue;
    }

    // One short, irregular flash. Only the material moves across the board.
    if (age >= 225) continue;
    const heat = (1 - age / 225) ** 1.65;
    const burst = 1 - (1 - age / 225) ** 4;
    light(g, x, y, u * (2.35 + burst), u * (2 + burst), heat);
    for (let n = 0; n < 17; n++) {
      const a = n * 2.4 + .17, dx = Math.cos(a), dy = Math.sin(a);
      const r = u * (.38 + (n * 7 % 13) * .23) * (.28 + .72 * burst);
      const w = u * (.04 + n % 4 * .033) * heat;
      const back = r * (1 - .93 * heat);
      const sx = x + dx * back, sy = y + dy * back;
      g.poly([x + dx * r, y + dy * r, sx + dy * w, sy - dx * w, sx - dy * w, sy + dx * w])
        .fill({ color: n % 3 ? palette.glow : hot, alpha: Math.min(1, heat * 1.8) });
    }
    const fire = Math.max(0, 1 - age / 142);
    if (fire > 0) {
      const radius = u * fire * (.64 + .9 * burst);
      light(g, x, y, radius * 2.7, radius * 2.45, fire);
      for (const layer of [1, .62]) {
        const flash: number[] = [];
        for (let n = 0; n < 18; n++) {
          const a = (n + layer) * Math.PI / 9;
          const r = radius * layer * (n % 2 ? .72 : 1.24 + .62 * Math.sin(n * 7 + layer));
          flash.push(x + Math.cos(a) * r, y + Math.sin(a) * r);
        }
        g.poly(flash).fill({ color: layer === 1 ? palette.glow : hot, alpha: Math.min(1, fire * 1.6) });
      }
      light(g, x, y, radius * 1.7, radius * 1.45, .46 * fire);
    }
  }
}

/** Split a tile around an off-centre fracture. Its three pieces spin independently. */
export function drawTileBreak(g: Graphics, well: { x: number; y: number; cell: number },
  tile: ReturnType<typeof blastSource>, age: number): void {
  const { cell, material, dx, seed } = tile;
  const u = well.cell;
  const t = age / 78;
  if (t < 0 || t >= 1) return;
  const fly = 1 - (1 - t) ** 2;
  const x = well.x + u * (cell.x + .5 + Math.tanh(dx) * .45 * fly);
  const y = well.y + u * (cell.y + .5);
  const hx = Math.sin(seed * 5) * .22, hy = Math.cos(seed * 3) * .21;
  const k = u * .49 * (1 - t) ** 1.24;
  // Three cuts to the corners. Group two neighbouring edges to
  // leave a larger piece with one of the original square corners intact.
  for (let n = 0; n < 3; n++) {
    const a = (seed + n) * Math.PI * .5;
    const spin = fly * Math.sin(seed * .8 + 2 * n) * 1.4;
    const c = Math.cos(a + spin) * k, s = Math.sin(a + spin) * k;
    const angle = n === 2 ? a + Math.PI * .25 : a;
    const cx = x + Math.cos(angle) * u * fly * (.28 + .16 * Math.cos(seed + n));
    const cy = y + Math.sin(angle) * u * fly * (.28 + .16 * Math.sin(seed + n));
    const tipX = cx + k * hx, tipY = cy + k * hy;
    const ax = cx + c + s, ay = cy + s - c;
    const bx = cx + c - s, by = cy + s + c;
    const polygon = [tipX, tipY, ax, ay, bx, by];
    if (n === 2) polygon.push(cx - c - s, cy - s + c);
    g.poly(polygon).fill({ color: n === 1 ? material.fillEnd : material.fillStart, alpha: 1 - t ** 2 });
    g.poly([tipX, tipY, ax, ay, ax + (bx - ax) * .32, ay + (by - ay) * .32])
      .fill({ color: hot, alpha: .88 * (1 - t) });
  }
  light(g, x + hx * k, y + hy * k, u * .94, u * .82, (1 - t) ** 1.7);
}
