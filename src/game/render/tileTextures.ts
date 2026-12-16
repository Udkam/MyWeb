import { Matrix, Texture } from 'pixi.js';
import { itemFrames, sheetUnits, stoneFrames, tileArt, type FaceFrame } from '../../design/tileArt';
import { PIECE_SHAPES, type MutationItem, type Cell, type PieceType, type Rotation } from '../core';

export type TileTextures = Record<keyof typeof tileArt, Texture | null>;
let loaded: Promise<TileTextures> | undefined;

async function decode(name: keyof typeof tileArt): Promise<Texture | null> {
  const image = new Image();
  image.src = tileArt[name];
  try {
    await image.decode();
  } catch {
    // The material gradient remains available if a host cannot decode WebP.
    return null;
  }
  const texture = Texture.from(image, true);
  texture.source.autoGenerateMipmaps = true;
  texture.label = 'tetramorph-' + name;
  return texture;
}

/** Pixi can keep bind groups alive after the Graphics that used them is gone. */
export function loadTileTextures(): Promise<TileTextures> {
  return loaded ??= Promise.all([decode('mutation'), decode('slate'), decode('shelf')])
    .then(([mutation, slate, shelf]) => ({ mutation, slate, shelf }));
}

// Pixi inverts the local fill transform. A unit square must span just this frame.
function matrix({ x, y, size }: FaceFrame): Matrix {
  const scale = sheetUnits / size;
  return new Matrix(scale, 0, 0, scale, -x / size, -y / size);
}
export const itemMatrices = {
  freeze: itemFrames.freeze.map(matrix),
  collapse: itemFrames.collapse.map(matrix),
  bomb: itemFrames.bomb.map(matrix),
  multiplier: itemFrames.multiplier.map(matrix),
};
export const stoneMatrices = stoneFrames.map(matrix);

const orders = new WeakMap<readonly Cell[], readonly number[]>();
/** Core stores each rotation in row order. Keep each material face on its own mino. */
export function faceOrder(type: PieceType, rotation: Rotation): readonly number[] {
  const shape = PIECE_SHAPES[type][rotation];
  const cached = orders.get(shape);
  if (cached) return cached;
  const moved = PIECE_SHAPES[type][0].map(({ x, y }, face) => {
    if (type !== 'O') {
      for (let i = 0; i < rotation; i++) [x, y] = [-y, x];
    }
    return { x, y, face };
  });
  const result = moved.sort((a, b) => a.y - b.y || a.x - b.x).map(c => c.face);
  orders.set(shape, result);
  return result;
}

const rotations = new WeakMap<readonly Cell[], Partial<Record<MutationItem, readonly Matrix[]>>>();

/** The individual face follows its cell, but the light always comes from above. */
export function pieceMatrices(item: MutationItem, type: PieceType, rotation: Rotation): readonly Matrix[] {
  const shape = PIECE_SHAPES[type][rotation];
  let saved = rotations.get(shape);
  if (!saved) {
    saved = {};
    rotations.set(shape, saved);
  }
  return saved[item] ??= faceOrder(type, rotation).map(index => itemMatrices[item][index]!);
}
