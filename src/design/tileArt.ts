import type { MutationItem } from '../game/core/types';
import mutation from '../assets/tiles/mutation.webp';
import slate from '../assets/tiles/slate.webp';
import shelf from '../assets/tiles/shelf.webp';

/** Original artwork. Use the same source coordinates in SVG previews and Pixi. */
export const tileArt = { mutation, slate, shelf };
export const sheetUnits = 1254;
const materials = ['freeze', 'collapse', 'bomb', 'multiplier'] as const;
export interface FaceFrame { x: number; y: number; size: number }

// Sample inside the bright outer trim. The board supplies its own bevel and seams.
export const itemFrames = Object.fromEntries(materials.map((item, row) => [
  item, Array.from({ length: 4 }, (_, column) => {
    // The gravity row has fine seams, with most of the refraction near the foot.
    const inset = item === 'collapse' ? 8 : 20;
    return {
      x: 11 + inset + column * 308, y: 11 + inset + row * 308, size: 308 - 2 * inset,
    };
  }),
])) as Record<MutationItem, FaceFrame[]>;

export const stoneFrames = Array.from({ length: 4 }, (_, index) => ({
  x: 16 + (index % 2) * 627, y: 16 + Math.floor(index / 2) * 627, size: 595,
}));
