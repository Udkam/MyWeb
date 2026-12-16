import { memo } from 'react';
import { TileFace } from './TileFace';
import type { GameMode } from '../game/core';

const ink = '#192335';
const keys = {
  lemon: ['#ffdb6a', '#e99a39'],
  coral: ['#ff8278', '#d44a59'],
  jade: ['#76e3bf', '#36aa92'],
  iris: ['#c7a5ff', '#9165dc'],
  sky: ['#87ceff', '#4687de'],
  foam: ['#fff8de', '#dfccad'],
} as const;

type Hue = keyof typeof keys;

function Key({ x, y, hue }: { x: number; y: number; hue: Hue }) {
  const [lit, shade] = keys[hue];
  return (
    <g transform={`translate(${x} ${y})`} stroke={ink} strokeWidth="3.25">
      <rect width="46" height="46" rx="4" fill={lit} />
      <path d="M3 43H43V3L38 8V38H8Z" fill={shade} stroke="none" />
      <path d="M3 43V3H43L38 8H8V38Z" fill="white" opacity=".46" stroke="none" />
      <path d="M8 8H38L8 38Z" fill="white" opacity=".12" stroke="none" />
    </g>
  );
}

function Spark({ x, y, r = 1 }: { x: number; y: number; r?: number }) {
  return <path d="M0-16Q2-2 14 0Q2 2 0 16Q-2 2-14 0Q-2-2 0-16Z"
    transform={`translate(${x} ${y}) scale(${r})`} fill="#fffcdf" stroke={ink} strokeWidth="2.5" />;
}

function Classic() {
  return (
    <>
      <g className="mode-art__subject" transform="rotate(-13 120 96)">
        <path d="M51 42V21m11 18V9m125 51v22" fill="none" stroke={ink} strokeWidth="3.8" />
        <g transform="translate(49 44)">
          <Key x={47} y={47} hue="lemon" />
          <Key x={0} y={0} hue="lemon" /><Key x={47} y={0} hue="lemon" /><Key x={94} y={0} hue="lemon" />
        </g>
      </g>
      <g transform="translate(16 159) rotate(7 110 36)">
        <Key x={0} y={48} hue="coral" /><Key x={47} y={48} hue="coral" />
        <Key x={94} y={48} hue="sky" /><Key x={141} y={48} hue="sky" /><Key x={188} y={48} hue="sky" />
        <Key x={47} y={0} hue="coral" /><Key x={141} y={0} hue="sky" /><Key x={188} y={0} hue="sky" />
        <Key x={188} y={-47} hue="sky" />
      </g>
      <Spark x={42} y={127} r={.86} /><Spark x={208} y={88} r={.63} />
      <circle cx="169" cy="116" r="3.2" fill={ink} />
    </>
  );
}

function Rock({ x, y, tilt }: { x: number; y: number; tilt: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt} 35 34)`}>
      <TileFace size={68} item={tilt > 0 ? 0 : 1} />
    </g>
  );
}

function Survival() {
  return (
    <>
      <path d="M64 7v48m17-48v23m114 5v60m-14-72v38M67 91v28"
        fill="none" stroke={ink} strokeWidth="3.8" />
      <g className="mode-art__subject">
        <Rock x={94} y={15} tilt={14} /><Rock x={93} y={92} tilt={-10} />
      </g>
      <path d="m75 180-41-12 12-4-18-26 44 18-8-23 31 42m66-5 19-42 3 22 50-32-26 40 24-3-51 31"
        fill="#fff1aa" stroke={ink} strokeWidth="3.35" />
      <path d="m0 221 35-42 67 7 17-10 58 5 42-12 46 4v70H0Z" fill="#475777" stroke={ink} strokeWidth="4" />
      <path d="m12 209 23-27 61 6-31 12-22-2-23 16Zm102-14 13-8 55 6-28 10-32 1Zm82-6 31-9 28 4-41 16-30 4Z" fill="#a8b9c9" />
      <path d="m80 236 8-31 14-19m41 52-2-22 36-35m43 18 30-7" fill="none" stroke={ink} strokeWidth="4" />
      <path d="m26 100 8-12 11 7-3 15Zm164 7 15-11 6 12-16 11Z" fill="#6b7c99" stroke={ink} strokeWidth="3.4" />
    </>
  );
}

function Mutation() {
  return (
    <>
      <g transform="rotate(-26 121 110)">
        <ellipse cx="121" cy="110" rx="111" ry="40" fill="none" stroke={ink} strokeWidth="3" />
        <circle cx="211" cy="87" r="7" fill="#ffe892" stroke={ink} strokeWidth="3" />
      </g>
      <g className="mode-art__subject">
        <g transform="translate(51 46) rotate(12 67 67) scale(1.4)">
          <TileFace size={46} x={0} y={47} item="bomb" /><TileFace size={46} x={47} y={47} item="multiplier" />
          <TileFace size={46} x={0} y={0} item="freeze" /><TileFace size={46} x={47} y={0} item="collapse" />
        </g>
      </g>
      <path d="M19 155c13 38 151-29 193-82" fill="none" stroke={ink} strokeWidth="3.5" />
      <path d="M29 157c28 19 145-39 177-77" fill="none" stroke="#fffcdf" strokeWidth="3" />
      <Spark x={36} y={62} r={.91} /><Spark x={194} y={175} r={1.13} /><Spark x={157} y={24} r={.56} />
      <circle cx="106" cy="202" r="3.5" fill={ink} /><circle cx="33" cy="90" r="3" fill={ink} />
    </>
  );
}

function Endgame() {
  return (
    <>
      <path d="M49 138a8 8 0 0 1 8-8h41V97a8 8 0 0 1 8-8h66a8 8 0 0 1 8 8v14a8 8 0 0 1-8 8h-41v38a8 8 0 0 1-8 8H57a8 8 0 0 1-8-8Z"
        fill="white" fillOpacity=".17" stroke={ink} strokeWidth="3.25" strokeDasharray="5.5 7.5" />
      <g className="mode-art__subject" transform="translate(37 18) scale(.636) rotate(-9 54 63)">
        <Key x={12} y={52} hue="foam" /><Key x={59} y={52} hue="foam" />
        <Key x={59} y={5} hue="foam" /><Key x={106} y={5} hue="foam" />
      </g>
      <g transform="translate(-4 172)">
        <Key x={0} y={0} hue="iris" /><Key x={47} y={0} hue="iris" /><Key x={94} y={0} hue="jade" />
        <Key x={141} y={0} hue="jade" /><Key x={188} y={0} hue="coral" />
        <Key x={141} y={-47} hue="jade" /><Key x={188} y={-47} hue="coral" />
        <Key x={188} y={-94} hue="coral" /><Key x={0} y={-47} hue="iris" />
      </g>
      <path d="M202 78V19c-14-9-30 13-47 3v32c16 11 34-13 47-3" stroke={ink} strokeWidth="3.5" fill="#fff9df" />
      <path d="m168 38 6 5 13-14" fill="none" stroke={ink} strokeWidth="4.6" />
      <Spark x={26} y={40} r={.68} />
    </>
  );
}

const scenes = { marathon: Classic, race: Survival, sprint: Mutation, endgame: Endgame } as const;

export const ModeArt = memo(function ModeArt({ mode }: { mode: GameMode }) {
  const Scene = scenes[mode];
  return (
    <svg className="mode-art" data-scene={mode} viewBox="0 0 240 220" aria-hidden="true" focusable="false"
      strokeLinejoin="round" strokeLinecap="round">
      <Scene />
    </svg>
  );
});
