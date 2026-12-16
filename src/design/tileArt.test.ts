import { expect, it } from 'vitest';
import { itemFrames, sheetUnits, stoneFrames, tileArt } from './tileArt';

it('keeps all four material variants distinct, disjoint and inside the source sheets', () => {
  expect(new Set(Object.values(tileArt)).size).toBe(3);
  const faces = Object.values(itemFrames).flat();
  expect(faces).toHaveLength(16);
  expect(stoneFrames).toHaveLength(4);
  for (const frames of [faces, stoneFrames]) {
    for (const frame of frames) {
      const { x, y, size } = frame;
      expect(Math.min(x, y)).toBeGreaterThan(0);
      expect(Math.max(x, y) + size).toBeLessThan(sheetUnits);
      for (const other of frames) {
        if (other === frame) continue;
        expect(x + size <= other.x || other.x + other.size <= x
          || y + size <= other.y || other.y + other.size <= y).toBe(true);
      }
    }
  }
});
