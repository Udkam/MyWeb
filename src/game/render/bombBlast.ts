import { FillGradient, type Graphics } from 'pixi.js';
import type { MutationTimeline } from '../../animation/mutationTimeline';
import { MUTATION_VFX_TOKENS } from '../../design/mutationTokens';
import { VISIBLE_START_ROW, type Cell } from '../core';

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

/** Sorted board rows form separate bands. Never bridge a surviving row. */
export function drawBombBlast(
  g: Graphics, well: { x: number; y: number; cell: number; width: number },
  rows: readonly number[], cells: readonly Cell[], timeline: MutationTimeline,
): void {
  const u = well.cell;
  const warning = timeline.sample('warning');
  const pulse = timeline.sample('pulse');
  const impact = timeline.sample('impact');
  const tail = timeline.sample('shockwave');
  const winding = warning.active || pulse.active;
  const charge = warning.active ? warning.progress * .38 : .38 + .62 * pulse.progress;
  const t = impact.active ? impact.progress * .35 : .35 + tail.progress * .65;

  for (let i = 0; i < rows.length; i++) {
    const first = rows[i]!;
    while (rows[i + 1] === rows[i]! + 1) i++;
    const last = rows[i]!;
    const top = well.y + (first - VISIBLE_START_ROW) * u;
    const bottom = well.y + (last + 1 - VISIBLE_START_ROW) * u;
    const hits = cells.filter(c => c.y >= first && c.y <= last);
    const x = hits.length ? well.x + u * hits.reduce((sum, c) => sum + c.x + .5, 0) / hits.length
      : well.x + well.width / 2;
    const y = hits.length ? well.y + u * hits.reduce((sum, c) => sum + c.y - VISIBLE_START_ROW + .5, 0) / hits.length
      : (top + bottom) / 2;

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

    // A white-hot centre breaks into overlapping lobes. Two curved fronts
    // travel along the removed band while its chips continue on their own.
    const fade = 1 - t;
    const burst = 1 - fade ** 5;
    const heat = Math.max(0, 1 - t * 1.9);
    if (heat > 0) {
      light(g, x, y, u * (2.5 + burst), u * 2.5, heat);
      for (let n = 0; n < 7; n++) {
        const a = 2.4 * n, r = u * (.32 + (n * 17 % 5) * .18) * burst;
        const size = u * (.91 + .25 * Math.sin(n)) * heat;
        light(g, x + Math.cos(a) * r, y + Math.sin(a) * r - u * t, size, size * .92, heat);
      }
      const w = u * (1.7 + 4 * burst), h = .18 * u * heat ** 2;
      g.poly([x - w, y, x, y - h, x + w, y, x, y + h]).fill({ color: hot, alpha: heat ** 2 });
    }
    for (const direction of [-1, 1]) {
      const front = x + direction * u * (.28 + 11 * (1 - fade ** 2));
      if (front < well.x - u || front > well.x + well.width + u) continue;
      const depth = direction * u * (.16 + .84 * burst);
      light(g, front, y, u * 1.04, (bottom - top) * .72, .9 * fade);
      for (const s of [-1, 1]) {
        const offset = (s < 0 ? top - y : bottom - y) * .54;
        const start = front - depth * .29;
        g.poly([start, y + offset, start - direction * u * 1.6 * fade, y + offset * .87,
          start - direction * u * .23, y + offset * .88]).fill({ color: palette.glow, alpha: fade * .72 });
      }
      for (const edge of [top, bottom]) {
        let prevX = front, prevY = y;
        for (let j = 1; j <= 6; j++) {
          const f = j / 6;
          const px = front - depth * f * f;
          const py = y + (edge - y) * f;
          g.moveTo(prevX, prevY).lineTo(px, py)
            .stroke({ color: palette.primary, width: u * .17 * (1.1 - f), alpha: fade });
          g.moveTo(prevX, prevY).lineTo(px, py)
            .stroke({ color: hot, width: Math.max(1, u * .08 * (1.1 - f)), alpha: fade });
          prevX = px;
          prevY = py;
        }
      }
    }
    for (let n = 0; n < 15; n++) {
      const a = n * 2.4 + .36;
      const length = u * (.62 + (n * 7 % 13) * .22) * burst;
      const dx = Math.cos(a), dy = .84 * Math.sin(a);
      const toX = x + dx * length, toY = y + dy * length;
      const back = length * fade ** 3 * .85;
      const width = u * .054 * fade;
      g.poly([toX, toY, toX - dx * back + dy * width, toY - dy * back - dx * width,
        toX - dx * back - dy * width, toY - dy * back + dx * width])
        .fill({ color: n % 3 ? palette.glow : hot, alpha: fade * fade });
    }
  }
}
