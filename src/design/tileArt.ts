import type { MutationItem } from '../game/core/types';
import mutation from '../assets/tiles/mutation.webp';
import slate from '../assets/tiles/slate.webp';
import shelf from '../assets/tiles/shelf.webp';

/** Original artwork. Use the same source coordinates in SVG previews and Pixi. */
export const tileArt = { mutation, slate, shelf };
export const sheetUnits = 1254;
export interface FaceFrame { x: number; y: number; size: number }

// One uninterrupted field occupies the top left quadrant. The lens centre in
// the artwork is slightly off the geometric centre. Keep it on the piece axis.
export const lens = { x: 310, y: 311, unit: 178, barUnit: 150 };
export const lensIcon = { x: 170, y: 171, size: 280 };

const row = (y: number) => [31, 339, 647, 955].map(x => ({ x, y, size: 268 }));
export const itemFrames: Record<MutationItem, FaceFrame[]> = {
  freeze: [{ x: 658, y: 31 }, { x: 966, y: 31 }, { x: 647, y: 344 }, { x: 955, y: 344 }]
    .map(cell => ({ ...cell, size: 268 })),
  // The square piece samples four touching quadrants of the field.
  collapse: [0, 1, 2, 3].map(i => ({
    x: lens.x - (1 - i % 2) * lens.unit,
    y: lens.y - (1 - Math.floor(i / 2)) * lens.unit, size: lens.unit,
  })),
  bomb: row(647),
  multiplier: row(955),
};

export const stoneFrames = [0, 1, 2, 3].map(index => ({
  x: index % 2 ? 632 : 27, y: index > 1 ? 635 : 25, size: 591,
}));
