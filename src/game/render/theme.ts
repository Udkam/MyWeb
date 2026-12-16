import type { MutationItem, PieceType } from '../core';
import { COLOR_NUMBERS } from '../../design/tokens/colors';

export interface PieceMaterial {
  fillStart: number;
  fillEnd: number;
  edge: number;
  innerEdge: number;
}

export interface MutationMaterial extends PieceMaterial {
  ink: number;
  glow: number;
}

export type MutationMaterialRole = 'active' | 'next' | 'ghost' | 'settled' | 'clear';

export interface MutationMaterialStrength {
  underprint: number;
  motif: number;
}

export const CELL_STYLE = {
  gapFloor: 0.7,
  gapMin: 1.25,
  gapRatio: 0.055,
  radiusMin: 1.25,
  radiusMax: 1.75,
  radiusRatio: 0.065,
  edgeWidthMin: 1,
  edgeWidthMax: 1.6,
  edgeWidthRatio: 0.045,
  reliefSignalAlpha: 0.38,
  reliefDarkAlpha: 0.92,
  faceInsetMin: 0.55,
  faceInsetMax: 1.15,
  faceInsetRatio: 0.035,
  faceBevelWidthMin: 0.65,
  faceBevelWidthMax: 1.6,
  faceBevelWidthRatio: 0.052,
  faceSignalAlpha: 0.24,
  faceDarkAlpha: 0.46,
  facetLightAlpha: 0.09,
  facetDarkAlpha: 0.07,
  seamGrooveWidthMin: 0.6,
  seamGrooveWidthMax: 1.2,
  seamGrooveWidthRatio: 0.038,
  seamGrooveAlpha: 0.72,
  seamLipWidthMin: 0.45,
  seamLipWidthMax: 0.8,
  seamLipWidthRatio: 0.025,
  seamLipAlpha: 0.3,
  seamLipOffsetRatio: 0.55,
  ghostInsetMin: 0.75,
  ghostInsetRatio: 0.045,
  ghostStrokeWidth: 1,
  ghostStrokeAlpha: 0.45,
  ghostSeamWidth: 0.75,
  ghostSeamAlpha: 0.28,
  landingImprintFillAlpha: 0.12,
  landingImprintDurationMs: 100,
} as const;

export const COLORS = {
  page: COLOR_NUMBERS.background,
  surface: COLOR_NUMBERS.surface,
  raised: COLOR_NUMBERS.surfaceSecondary,
  selected: COLOR_NUMBERS.surfaceSelected,
  well: COLOR_NUMBERS.board,
  text: COLOR_NUMBERS.textPrimary,
  muted: COLOR_NUMBERS.textSecondary,
  line: COLOR_NUMBERS.border,
  edge: COLOR_NUMBERS.borderStrong,
  classic: COLOR_NUMBERS.classic,
  race: COLOR_NUMBERS.survival,
  endgame: COLOR_NUMBERS.endgame,
  selection: COLOR_NUMBERS.selection,
  target: COLOR_NUMBERS.target,
  action: COLOR_NUMBERS.action,
  hover: COLOR_NUMBERS.actionHover,
  focus: COLOR_NUMBERS.focus,
  actionInk: COLOR_NUMBERS.actionInk,
  success: COLOR_NUMBERS.success,
  danger: COLOR_NUMBERS.danger,
  scrim: COLOR_NUMBERS.board,
} as const;

export const PIECE_MATERIALS: Record<PieceType, PieceMaterial> = {
  I: { fillStart: 0xe46f89, fillEnd: 0xc75871, edge: 0x773143, innerEdge: 0xffb0c0 },
  O: { fillStart: 0x5bcfc5, fillEnd: 0x3ca59d, edge: 0x1f5c58, innerEdge: 0xb0eee8 },
  T: { fillStart: 0xe0a458, fillEnd: 0xc07f3f, edge: 0x6f4522, innerEdge: 0xffd29a },
  S: { fillStart: 0x7f99e0, fillEnd: 0x5f78c3, edge: 0x334875, innerEdge: 0xc7d2ff },
  Z: { fillStart: 0xa1ca69, fillEnd: 0x7ea64f, edge: 0x435d29, innerEdge: 0xd8efad },
  J: { fillStart: 0xbb7fd0, fillEnd: 0x945fac, edge: 0x5b3569, innerEdge: 0xe5b6f2 },
  L: { fillStart: 0x65b3d1, fillEnd: 0x458da9, edge: 0x29576a, innerEdge: 0xb8e5f4 },
};

/** Complete tetromino materials. No ordinary seven-bag body is rendered underneath. */
export const MUTATION_MATERIALS: Record<MutationItem, MutationMaterial> = {
  freeze: {
    fillStart: 0x76edff, fillEnd: 0x32c3eb, edge: 0x187197, innerEdge: 0xdfffff,
    ink: 0x053857, glow: 0xc3faff,
  },
  collapse: {
    fillStart: 0xd1b1ff, fillEnd: 0x9d7afa, edge: 0x653bba, innerEdge: 0xf3e5ff,
    ink: 0x2b105e, glow: 0xe1c4ff,
  },
  bomb: {
    fillStart: 0xff9976, fillEnd: 0xff6b59, edge: 0xb1353a, innerEdge: 0xffdcc4,
    ink: 0x62152a, glow: 0xffe797,
  },
  multiplier: {
    fillStart: 0xffe489, fillEnd: 0xffbc3a, edge: 0xb36a1d, innerEdge: 0xfff7d8,
    ink: 0x623214, glow: 0xffecad,
  },
};

export const MUTATION_MATERIAL_STRENGTH: Record<MutationMaterialRole, MutationMaterialStrength> = {
  active: { underprint: .85, motif: 1 },
  next: { underprint: .78, motif: 1 },
  ghost: { underprint: 0, motif: .52 },
  settled: { underprint: .5, motif: .87 },
  clear: { underprint: .67, motif: .94 },
};

export const BEDROCK_MATERIAL: PieceMaterial = {
  // Compacted basalt shelf: a cool, heavy mass with restrained mineral lift.
  fillStart: 0x78868b,
  fillEnd: 0x566a73,
  edge: 0x18272e,
  innerEdge: 0xb8c2c4,
};

/** Fresh, clearable falling rock from the same basalt family as bedrock. */
export const SURVIVAL_STONE_MATERIAL: PieceMaterial = {
  fillStart: 0x9babb4,
  fillEnd: 0x708692,
  edge: 0x263943,
  innerEdge: 0xd7e1e5,
};

/** Endgame-only immutable cells use a pale mineral core rather than a playable hue. */
export const ANCHOR_MATERIAL: PieceMaterial = {
  fillStart: 0xb7aa92,
  fillEnd: 0x8f826b,
  edge: 0x514735,
  innerEdge: 0xe0d4bc,
};
