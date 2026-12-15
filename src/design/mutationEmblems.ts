import type { MutationItem } from '../game/core';

/** Closed silhouettes in a 24×24 box, shared by the Pixi pieces and interface. */
function snowflake(detailed: boolean): readonly number[] {
  const arm: [number, number][] = detailed
    ? [[-1.2, 2.2], [-1.2, 4], [-4.1, 6.9], [-2.6, 8.4], [-1.2, 7],
      [-1.2, 11.4], [1.2, 11.4], [1.2, 7], [2.6, 8.4], [4.1, 6.9], [1.2, 4], [1.2, 2.2]]
    : [[-1.5, 2.8], [-1.5, 10.8], [1.5, 10.8], [1.5, 2.8]];
  const points: number[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    for (const [x, y] of arm) {
      points.push(12 + x * cos + y * sin, 12 + x * sin - y * cos);
    }
  }
  return points;
}

const largeIce = snowflake(true);
const smallIce = snowflake(false);

const marks: Record<MutationItem, readonly (readonly number[])[]> = {
  freeze: [largeIce],
  collapse: [
    [3, 2, 12, 7, 21, 2, 21, 8, 12, 13, 3, 8],
    [3, 11, 12, 16, 21, 11, 21, 17, 12, 22, 3, 17],
  ],
  bomb: [[12, 0, 15, 7, 22, 3, 18, 11, 24, 14, 17, 16,
    19, 23, 12, 19, 5, 23, 7, 16, 0, 14, 6, 11, 2, 3, 9, 7]],
  multiplier: [[2, 6, 6, 2, 12, 8, 18, 2, 22, 6, 16, 12, 22, 18, 18, 22, 12, 16, 6, 22, 2, 18, 8, 12]],
};

export function mutationEmblem(item: MutationItem, compact: boolean): readonly (readonly number[])[] {
  return item === 'freeze' && compact ? [smallIce] : marks[item];
}
