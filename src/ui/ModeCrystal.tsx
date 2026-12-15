import { memo, useId } from 'react';
import type { GameMode } from '../game/core';

// Faces are drawn back to front. The first point is the top left of a front facet.
// The four modes keep their existing I / O / L / T silhouettes.
const crystals = {
  marathon: { hue: 170, projection: 'translate(218 57) scale(-1 1)', cells: [[0,0],[1,0],[2,0],[3,0]] },
  race: { hue: 211, projection: 'translate(63 43) scale(1.04)', cells: [[0,1],[1,1],[0,0],[1,0]] },
  sprint: { hue: 32, projection: 'translate(63 27) rotate(-9 60 78) scale(.91)', cells: [[0,2],[1,2],[0,1],[0,0]] },
  endgame: { hue: 269, projection: 'translate(202 45) scale(-1.07 1.07)', cells: [[1,1],[0,0],[1,0],[2,0]] },
} as const;

export const ModeCrystal = memo(function ModeCrystal({ mode }: { mode: GameMode }) {
  const id = useId();
  const { hue, projection, cells } = crystals[mode];
  const tint = (offset: number, light: number) => `hsl(${hue + offset} 95% ${light}%)`;
  const paint = (name: string) => `url(#${id}-${name})`;
  return (
    <svg aria-hidden="true" viewBox="0 0 240 200" focusable="false">
      <defs>
        <linearGradient id={`${id}-sky`} x2="0.75" y2="1">
          <stop stopColor={tint(-8, 67)} />
          <stop offset=".55" stopColor={tint(-12, 86)} />
          <stop offset="1" stopColor={tint(3, 62)} />
        </linearGradient>
        <linearGradient id={`${id}-side`} x1="0" x2=".8" y2="1">
          <stop stopColor={tint(2, 61)} />
          <stop offset=".52" stopColor={tint(12, 39)} />
          <stop offset="1" stopColor={tint(16, 23)} />
        </linearGradient>
        <linearGradient id={`${id}-front`} x1=".15" x2=".8" y2="1">
          <stop stopColor={tint(-4, 74)} />
          <stop offset=".48" stopColor={tint(0, 55)} />
          <stop offset=".95" stopColor={tint(10, 41)} />
          <stop offset="1" stopColor={tint(0, 58)} />
        </linearGradient>
        <radialGradient id={`${id}-pool`}>
          <stop stopColor={tint(0, 70)} stopOpacity=".58" />
          <stop offset="1" stopColor={tint(0, 60)} stopOpacity="0" />
        </radialGradient>
        <path id={`${id}-glint`} d="M0 -10Q.8 -.8 8 0Q.8 .8 0 10Q-.8 .8 -8 0Q-.8 -.8 0 -10" />
      </defs>
      <g stroke="none">
        <ellipse cx="120" cy="179" rx="84" ry="10" fill={paint('pool')} />
        <g fill={tint(0, 76)}>
          <path d="M49 178H140L189 180H98Z" opacity=".45" />
          <path d="M85 183H158L130 184Z" opacity=".6" />
          <circle cx="35" cy="90" r="1.4" /><circle cx="199" cy="122" r="2" />
          <circle cx="68" cy="151" r="1.6" /><circle cx="150" cy="20" r="1.5" />
          <use href={`#${id}-glint`} transform="translate(44 52) scale(.67)" />
          <use href={`#${id}-glint`} transform="translate(188 152) scale(.46)" />
        </g>
        <g className="crystal-float">
          <g transform={projection} strokeLinejoin="round" strokeWidth="1.2">
            {cells.map(([x,y], i) => (
              <g key={i} transform={`translate(${x*43} ${y*45 + x*13})`}>
                <path d="M1 1L24 -16L65 -3L41 14Z" fill={paint('sky')} stroke={tint(-10, 90)} />
                <path d="M41 14L65 -3V40L41 57Z" fill={paint('side')} stroke={tint(0, 62)} />
                <path d="M46 15L62 3V21L46 49Z" fill="white" opacity=".12" />
                <g transform="matrix(1 .31 0 1 0 0)">
                  <rect x="1" y="1" width="40" height="43" rx="3" style={{ fill: paint('front'), stroke: tint(0, 84) }} />
                  <path d="M4 4H37L26 10L4 31Z" fill="white" opacity=".19" />
                  <path d="M5 41L36 36L39 8V41Z" fill={tint(8, 25)} opacity=".25" />
                  <path d="M3 21V5Q3 3 5 3H33" fill="none" stroke="white" opacity=".7" />
                </g>
                {x === 0 && y === 0 && <use href={`#${id}-glint`} x="4" y="3" fill="white" />}
              </g>
            ))}
          </g>
        </g>
      </g>
    </svg>
  );
});
