import type { MutationItem } from '../game/core';
import { itemFrames, lensIcon, sheetUnits, stoneFrames, tileArt } from '../design/tileArt';
import { MUTATION_MATERIALS } from '../game/render/theme';

export function cssHex(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}

/** The small HUD shows the whole lens rather than a single quadrant. */
export function TileFace({ item, size = 32, x = 0, y = 0 }: {
  item: MutationItem | 0 | 1;
  size?: number;
  x?: number;
  y?: number;
}) {
  const stone = typeof item === 'number';
  const frame = stone ? stoneFrames[item]! : item === 'collapse' ? lensIcon : itemFrames[item][0]!;
  const material = stone ? null : MUTATION_MATERIALS[item];
  const edge = material ? cssHex(material.ink) : '#192335';
  const light = material ? cssHex(material.innerEdge) : '#bac8dc';
  const base = material ? cssHex(material.fillStart) : '#78849b';
  return (
    <svg className="item-key" data-item={stone ? 'stone' : item} x={x} y={y}
      viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" focusable="false">
      <rect width="40" height="40" rx="3" fill={edge} />
      <rect x="2" y="2" width="36" height="36" fill={base} />
      <svg x="2" y="2" width="36" height="36" overflow="hidden"
        viewBox={`${frame.x} ${frame.y} ${frame.size} ${frame.size}`}>
        <image href={stone ? tileArt.slate : tileArt.mutation} width={sheetUnits} height={sheetUnits}
          opacity={stone || item === 'collapse' ? 1 : .84} />
      </svg>
      <path d="M2 38V2H38L35 5H5V35Z" fill={light} opacity=".65" />
      <path d="M2 38H38V2L35 5V35H5Z" fill={edge} opacity=".37" />
    </svg>
  );
}
