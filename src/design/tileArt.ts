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
  item, Array.from({ length: 4 }, (_, column) => ({
    x: 31 + column * 308, y: 31 + row * 308, size: 268,
  })),
])) as Record<MutationItem, FaceFrame[]>;

export const stoneFrames = Array.from({ length: 4 }, (_, index) => ({
  x: 58 + (index % 2) * 582, y: 62 + Math.floor(index / 2) * 576, size: 554,
}));
