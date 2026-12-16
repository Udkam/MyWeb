import { Matrix, Texture } from 'pixi.js';
import { itemFrames, lens, sheetUnits, stoneFrames, tileArt, type FaceFrame } from '../../design/tileArt';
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

/** One piece-space field. Only the crop changes from cell to cell. Rotate the
 * light with the body and keep all four transforms even during partial spawn. */
export function pieceMatrices(item: MutationItem, type: PieceType, rotation: Rotation): readonly Matrix[] {
  const shape = PIECE_SHAPES[type][rotation];
  let saved = rotations.get(shape);
  if (!saved) {
    saved = {};
    rotations.set(shape, saved);
  }
  const existing = saved[item];
  if (existing) return existing;
  const order = faceOrder(type, rotation);
  saved[item] = order.map(index => {
    if (item !== 'collapse' || type === 'O') return itemMatrices[item][index]!;
    const cell = PIECE_SHAPES[type][0][index]!;
    // Centre the aperture within the long arm, or between the two middle
    // cells of a staggered pair. The I needs a slightly wider field of view.
    const side = type === 'I' ? lens.barUnit : lens.unit;
    const cx = type === 'I' ? 2 : 1.5;
    const cy = type === 'S' || type === 'Z' ? 1 : 1.5;
    return matrix({ x: lens.x + (cell.x - cx) * side, y: lens.y + (cell.y - cy) * side, size: side })
      .translate(-.5, -.5).rotate(rotation * Math.PI / 2).translate(.5, .5);
  });
  return saved[item];
}

const apertureCrops = new WeakMap<Matrix, { x: number; y: number; crop: Matrix }>();

/** Project the optical centre onto a cell, in units of one cell. The final
 * circular crop covers the junction of the seams, not the outer bevel. */
function aperture(frame: Matrix) {
  let result = apertureCrops.get(frame);
  if (!result) {
    const { x, y } = frame.apply({ x: lens.x / sheetUnits, y: lens.y / sheetUnits });
    result = { x, y, crop: frame.clone().translate(.5 - x, .5 - y) };
    apertureCrops.set(frame, result);
  }
  return result;
}

export function sharedLens(cells: readonly Cell[], faces: ReadonlyMap<Cell, Matrix>) {
  // Independently falling columns can separate. Never span a gap or paint
  // over a neighbouring piece during a clear or a partially visible spawn.
  if (cells.length !== 4) return null;
  const first = cells[0]!;
  const { x, y, crop } = aperture(faces.get(first)!);
  const cx = first.x + x, cy = first.y + y;
  for (const cell of cells) {
    const offset = aperture(faces.get(cell)!);
    if (Math.abs(cell.x + offset.x - cx) > .001 || Math.abs(cell.y + offset.y - cy) > .001) return null;
  }
  return { cx, cy, crop };
}
