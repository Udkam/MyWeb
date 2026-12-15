import type { MutationItem, PieceType } from '../core';
import { COLOR_NUMBERS } from '../../design/tokens/colors';

export interface PieceMaterial {
  fillStart: number;
  fillEnd: number;
  edge: number;
  innerEdge: number;
}

export interface MutationMaterial extends PieceMaterial {
  facet: number;
  glow: number;
}

export type MutationMaterialRole = 'active' | 'next' | 'ghost' | 'settled' | 'clear';

export interface MutationMaterialStrength {
  facet: number;
  motif: number;
  rim: number;
}

export const CELL_STYLE = {
  gapFloor: 0.52,
  gapMax: 1.3,
  gapRatio: 0.029,
  radiusMax: 7,
  radiusRatio: 0.175,
  depth: 0.108,
  activeDepth: 0.14,
  lipMax: 1.9,
  lipRatio: 0.054,
  ghostInset: 0.85,
  ghostStrokeWidth: 1.35,
  ghostStrokeAlpha: 0.72,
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
    fillStart: 0xaccfd8,
    fillEnd: 0x629aaa,
    edge: 0x206d8a,
    innerEdge: 0xe2fbff,
    facet: 0x70d4e8,
    glow: 0xbaf2ff,
  },
  collapse: {
    fillStart: 0x9c83be,
    fillEnd: 0x69517f,
    edge: 0x321354,
    innerEdge: 0xe2c6ff,
    facet: 0x8659d4,
    glow: 0xc396ff,
  },
  bomb: {
    fillStart: 0xa77762,
    fillEnd: 0x60463f,
    edge: 0x251116,
    innerEdge: 0xffa24c,
    facet: 0xd85b2d,
    glow: 0xffb347,
  },
  multiplier: {
    fillStart: 0xe4c686,
    fillEnd: 0xb09152,
    edge: 0x76500f,
    innerEdge: 0xfff3bd,
    facet: 0xdfb24e,
    glow: 0xffe29a,
  },
};

/** State-aware signal strength; all roles reuse the same body and motif grammar. */
export const MUTATION_MATERIAL_STRENGTH: Record<MutationMaterialRole, MutationMaterialStrength> = {
  active: { facet: 0.34, motif: 0.94, rim: 0.46 },
  next: { facet: 0.3, motif: 0.86, rim: 0.4 },
  ghost: { facet: 0, motif: 0.22, rim: 0.34 },
  settled: { facet: 0.2, motif: 0.62, rim: 0.28 },
  clear: { facet: 0.26, motif: 0.74, rim: 0.46 },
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
