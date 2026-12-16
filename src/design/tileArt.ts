import type { MutationItem } from '../game/core/types';
import mutation from '../assets/tiles/mutation.webp';
import slate from '../assets/tiles/slate.webp';
import shelf from '../assets/tiles/shelf.webp';

/** Original artwork. Use the same source coordinates in SVG previews and Pixi. */
export const tileArt = { mutation, slate, shelf };
export const sheetUnits = 1254;
export interface FaceFrame { x: number; y: number; size: number }

const row = (y: number) => [31, 339, 647, 955].map(x => ({ x, y, size: 268 }));
export const itemFrames: Record<MutationItem, FaceFrame[]> = {
  freeze: [{ x: 658, y: 31 }, { x: 966, y: 31 }, { x: 647, y: 344 }, { x: 955, y: 344 }]
    .map(cell => ({ ...cell, size: 268 })),
  collapse: [0, 1, 2, 3].map(i => ({
    x: 10 + (i % 2) * 313, y: 10 + Math.floor(i / 2) * 313, size: 294,
  })),
  bomb: row(647),
  multiplier: row(955),
};

export const stoneFrames = [0, 1, 2, 3].map(index => ({
  x: index % 2 ? 632 : 27, y: index > 1 ? 635 : 25, size: 591,
}));
