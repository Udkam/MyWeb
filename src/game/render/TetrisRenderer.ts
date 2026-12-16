import {
  Application,
  Container,
  DisplacementFilter,
  FillGradient,
  Graphics,
  Matrix,
  NoiseFilter,
  Rectangle,
  Sprite,
  Texture,
  type Ticker,
} from 'pixi.js';
import { mutationEmblem } from '../../design/mutationEmblems';
import { buildBedrockTexturePixels } from './basalt';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  ANCHOR_CELL,
  BEDROCK_CELL,
  SURVIVAL_STONE_CELL,
  PIECE_SHAPES,
  VISIBLE_HEIGHT,
  VISIBLE_START_ROW,
  activeUsesSupergravityLanding,
  cellsForPiece,
  nextMutationPreviewItem,
  type Cell,
  type GameEvent,
  type GameState,
  type MutationItem,
  type BoardMaterial,
  type PieceType,
} from '../core';
import {
  ANCHOR_MATERIAL,
  BEDROCK_MATERIAL,
  CELL_STYLE,
  COLORS,
  MUTATION_MATERIALS,
  MUTATION_MATERIAL_STRENGTH,
  PIECE_MATERIALS,
  SURVIVAL_STONE_MATERIAL,
  type MutationMaterial,
  type MutationMaterialRole,
  type PieceMaterial,
} from './theme';
import {
  MUTATION_PARTICLE_LIMIT,
  MUTATION_VFX_TOKENS,
} from '../../design/mutationTokens';
import {
  DEFAULT_VISUAL_THEME,
  canvasThemePalette,
  type VisualThemeId,
} from '../../design/visualThemes';
import {
  createMutationActivationTimeline,
  createMutationChainTimeline,
  mutationEase,
  type MutationTimeline,
  type TimelineSample,
} from '../../animation/mutationTimeline';
import {
  CLASSIC_LINE_CLEAR_SEQUENCE_MS,
  LINE_CLEAR_FIXED_STEP_MS,
  LINE_CLEAR_CORE_COMMIT_MS,
  lineClearReleaseSnapshot,
  lineClearVisualDurationMs,
  orderedLineClearRows,
} from '../../animation/lineClearTimeline';
import { mutationChainPresentationPlan } from '../../animation/mutationChainTimeline';
import {
  activeCellsInsideVisibleRows,
  activePresentationScaleFitsVisibleWell,
  approachPresentationPoint,
  boardShiftPresentationOffset,
  clampActivePresentationOffsetY,
  nextPreviewPieces,
  ORDINARY_LINE_CLEAR_TAIL_LIMIT,
  classicLineClearCellSample,
  ordinaryLineClearRewardTailSample,
  exposedCellEdges,
  internalCellSeams,
  orthogonalCellComponents,
  type CellEdge,
  projectedLandingCells,
  survivalDebrisCells,
  type ClassicLineClearCellSample,
  type BoardShiftDirection,
} from './presentation';

interface RenderOptions {
  reducedMotion: boolean;
  modeSwitch: boolean;
  visualTheme: VisualThemeId;
  /** Renderer-only staged reveal of the canonical three ready-state bedrock rows. */
  survivalEntryBedrockRows: number | null;
}

interface BoardLayout {
  x: number;
  y: number;
  width: number;
  height: number;
  cell: number;
  compact: boolean;
}

interface PiecePresentation {
  type: PieceType;
  x: number;
  y: number;
  settleMs: number;
}

interface ActiveSpawnEntry {
  generationKey: string;
  pending: boolean;
}

interface TrailState {
  cells: Cell[];
  distance: number;
  elapsed: number;
  duration: number;
  piece: PieceType;
}

interface LockPulse {
  cells: Cell[];
  elapsed: number;
  duration: number;
  piece: PieceType;
  /** A simultaneous clear owns the visual hierarchy, so its contact is quieter. */
  strength: number;
}

interface PreviewSlot {
  x: number;
  y: number;
  width: number;
  height: number;
  /** In-well human labels reserve a calm strip above their matching tetromino. */
  labelInset: number;
}

interface BoardShift {
  direction: BoardShiftDirection;
  elapsed: number;
  duration: number;
}

interface OrdinaryMultiLineClearCueCell {
  cell: Cell;
  material: BoardMaterial;
  rowOrder: number;
  mutationItem: MutationItem | null;
  endgameTarget: boolean;
}

interface OrdinaryMultiLineClearCue {
  count: 1 | 2 | 3 | 4;
  orderedRows: readonly number[];
  cells: readonly OrdinaryMultiLineClearCueCell[];
  elapsed: number;
  duration: number;
  reducedMotion: boolean;
  restrained: boolean;
  rewardSuppressed: boolean;
  committed: boolean;
  fresh: boolean;
}

interface SurvivalDebrisPresentation {
  x: number;
  y: number;
}

interface SurvivalStoneCue {
  kind: 'spawn' | 'land';
  cells: readonly Cell[];
  elapsed: number;
  duration: number;
}

interface SurvivalBedrockCue {
  direction: BoardShiftDirection;
  height: number;
  elapsed: number;
  duration: number;
}

interface SurvivalEntryBedrockRise {
  rows: number;
  elapsed: number;
  duration: number;
}

type ClassicFeedbackKind = 'combo' | 'speed-up' | 'top-out';

interface ClassicFeedbackCue {
  kind: ClassicFeedbackKind;
  elapsed: number;
  duration: number;
  cells: readonly Cell[];
  rows: readonly number[];
  combo: number;
  tier: number;
}

interface MutationFlash {
  item: MutationItem;
  elapsed: number;
  duration: number;
  timeline: MutationTimeline;
  /** Immutable Core geometry, before a line clear remaps the carrier. */
  triggerCells: readonly Cell[];
  /** The activation event is the source of truth for the 2× / 4× cue. */
  multiplierFactor: 2 | 4;
  /** Core-earned points are only displayed; the renderer never changes scoring. */
  score: number;
  /** Bomb fragments are armed at impact; every other family emits at activation. */
  particlesEmitted: boolean;
  /** Immutable board snapshot retained only until a deferred Bomb impact begins. */
  particlePreviousBoard: GameState['board'] | null;
  /** Stable board columns touched by the carrier that activated this item. */
  triggerColumns: readonly number[];
  bombOutcome: 'blast' | 'chain-clear' | null;
  blastRows: readonly number[];
  chainOriginCells: readonly Cell[];
  /** Exact pre-clear full rows; the carrier geometry is not a vertical origin. */
  chainTriggerRows: readonly number[];
}

/** Renderer-only request retained until every same-tick item receives its own burst. */
interface MutationFlashRequest {
  item: MutationItem;
  triggerCells: readonly Cell[];
  multiplierFactor: 2 | 4;
  score: number;
  previousBoard: GameState['board'] | null;
  bombOutcome: 'blast' | 'chain-clear' | null;
  blastRows: readonly number[];
  chainOriginCells: readonly Cell[];
  chainTriggerRows: readonly number[];
}

interface MutationArrival {
  carrierId: number;
  elapsed: number;
  duration: number;
}

type MutationFieldStage = 'enter' | 'active' | 'exit';
type TimedMutationItem = Extract<MutationItem, 'freeze' | 'collapse' | 'multiplier'>;

interface MutationField {
  item: TimedMutationItem;
  stage: MutationFieldStage;
  elapsed: number;
}

/** One renderer-owned slot in the fixed VFX pool; never a Pixi display object. */
interface MutationParticle {
  active: boolean;
  item: MutationItem;
  u: number;
  v: number;
  velocityU: number;
  velocityV: number;
  elapsed: number;
  lifeMs: number;
  size: number;
  color: number;
  rotation: number;
  rotationVelocity: number;
}

interface GroupDrawOptions {
  originX: number;
  originY: number;
  unit: number;
  offsetX?: number;
  offsetY?: number;
  scale?: number;
  active?: boolean;
  ghost?: boolean;
  material?: PieceMaterial;
}

export interface RendererSnapshot {
  canvas: { width: number; height: number; resolution: number };
  board: { x: number; y: number; width: number; height: number; cell: number };
  preview: { x: number; y: number; width: number; height: number } | null;
  previewLayerVisible: boolean;
  previewPiece: PieceType | null;
  previewPieces: PieceType[];
  previewMutationItem: MutationItem | null;
  previewClearBounds: { x: number; y: number; width: number; height: number } | null;
  previewClearPiece: PieceType | null;
  scrim: { x: number; y: number; width: number; height: number } | null;
  activeCells: Cell[];
  ghostCells: Cell[];
  activeSpawnEntry: {
    generationKey: string;
    pending: boolean;
    visibleCellCount: number;
    hiddenCellCount: number;
  } | null;
  visibleLockedCells: number;
  ordinaryLineClear: {
    readonly count: 1 | 2 | 3 | 4;
    readonly orderedRows: readonly number[];
    readonly releaseTicks: readonly number[];
    readonly releasedRows: readonly number[];
  } | null;
  ordinaryMultiLineClearCues: Array<{
    count: 1 | 2 | 3 | 4;
    orderedRows: number[];
    elapsedMs: number;
    durationMs: number;
    committed: boolean;
    restrained: boolean;
    rewardSuppressed: boolean;
    rewardTailActive: boolean;
    rewardTailProgress: number;
    rewardTailIntensity: number;
    rewardLayerCount: number;
    visibleCellCount: number;
  }>;
  presentation: { x: number; y: number; offsetX: number; offsetY: number } | null;
  boardShiftOffsetY: number;
  mutationFilters: { freeze: boolean; collapse: boolean; activeCount: number };
  /** Read-only DEV-QA observability for source-bound FIFO/VFX evidence. */
  mutationActivation: {
    item: MutationItem;
    elapsedMs: number;
    durationMs: number;
    phases: TimelineSample[];
    particlesEmitted: boolean;
    triggerColumns: number[];
  } | null;
  mutationActivationQueueItems: MutationItem[];
  mutationActiveParticleCount: number;
  mutationCollapseTrail: {
    columns: number[];
    maxDrop: number;
    elapsedMs: number;
    durationMs: number;
  } | null;
  survivalDebris: Array<{
    id: number;
    x: number;
    y: number;
    height: 1 | 2;
    presentationY: number;
    cells: Cell[];
  }>;
  survivalDebrisWarningColumns: number[];
  survivalDebrisWarningHeight: GameState['survivalDebrisWarningHeight'];
  survivalStoneCueCount: number;
  survivalBedrockCue: {
    direction: BoardShiftDirection;
    height: number;
    elapsedMs: number;
    durationMs: number;
  } | null;
  survivalEntryBedrockRows: number | null;
  survivalEntryBedrockRise: {
    rows: number;
    elapsedMs: number;
    durationMs: number;
    offsetY: number;
  } | null;
  classicFeedback: Array<{
    kind: ClassicFeedbackKind;
    elapsedMs: number;
    durationMs: number;
    cells: Cell[];
    rows: number[];
    combo: number;
    tier: number;
  }>;
}

export interface RendererBoardCapture {
  dataUrl: string;
  frame: { x: number; y: number; width: number; height: number };
  resolution: number;
  outputPixels: { width: number; height: number };
  pixelProbe: {
    samples: number;
    nonTransparentSamples: number;
    distinctBuckets: number;
  };
}

const easeOutCubic = (value: number): number => 1 - Math.pow(1 - value, 3);
const CLASSIC_FEEDBACK_LIMIT = 6;
const SURVIVAL_ENTRY_RISE_MS = 680;
const SURVIVAL_ENTRY_SETTLE_MS = 140;
const SURVIVAL_ENTRY_DURATION_MS = SURVIVAL_ENTRY_RISE_MS + SURVIVAL_ENTRY_SETTLE_MS;

function ordinaryLineClearCellSampleForState(
  state: GameState,
  column: number,
  row: number,
  restrainedGeometry: boolean,
  elapsedMs = state.phaseTicks * LINE_CLEAR_FIXED_STEP_MS,
): Readonly<ClassicLineClearCellSample> | null {
  if (state.phase !== 'line-clear') return null;
  const release = lineClearReleaseSnapshot(state.pendingClearRows, state.phaseTicks);
  if (!release) return null;
  const rowOrder = release.orderedRows.indexOf(row);
  if (rowOrder < 0) return null;
  return classicLineClearCellSample(
    elapsedMs,
    column,
    BOARD_WIDTH,
    rowOrder,
    release.count,
    restrainedGeometry,
  );
}

type ReliefPoint = readonly [x: number, y: number];

function halton(index: number, base: number): number {
  let result = 0;
  let fraction = 1 / base;
  let remaining = index;
  while (remaining > 0) {
    result += fraction * (remaining % base);
    remaining = Math.floor(remaining / base);
    fraction /= base;
  }
  return result;
}

function buildRockLip(
  left: number,
  top: number,
  width: number,
  size: number,
): readonly ReliefPoint[] {
  const segments = Math.max(8, Math.round(width / Math.max(1, size * 0.7)));
  const points: ReliefPoint[] = [[left, top], [left + width, top]];
  for (let segment = segments; segment >= 0; segment -= 1) {
    const ratio = segment / segments;
    const depth = size * (0.045 + halton(segment + 5, 3) * 0.065);
    points.push([left + width * ratio, top + depth]);
  }
  return points;
}

function cubicBezierCoordinate(value: number, first: number, second: number): number {
  const inverse = 1 - value;
  return 3 * inverse * inverse * value * first
    + 3 * inverse * value * value * second
    + value * value * value;
}

/** Fixed `cubic-bezier(.22,.72,.28,1)` without allocating an easing object per frame. */
function survivalEntryCurve(value: number): number {
  const target = Math.max(0, Math.min(1, value));
  let lower = 0;
  let upper = 1;
  for (let step = 0; step < 7; step += 1) {
    const sample = (lower + upper) / 2;
    const x = cubicBezierCoordinate(sample, 0.22, 0.28);
    if (x < target) lower = sample;
    else upper = sample;
  }
  return cubicBezierCoordinate((lower + upper) / 2, 0.72, 1);
}

function survivalEntryRiseProgress(elapsedMs: number): number {
  if (elapsedMs <= 0) return 0;
  if (elapsedMs < SURVIVAL_ENTRY_RISE_MS) {
    return survivalEntryCurve(elapsedMs / SURVIVAL_ENTRY_RISE_MS) * 0.94;
  }
  const settleProgress = Math.min(
    1,
    (elapsedMs - SURVIVAL_ENTRY_RISE_MS) / SURVIVAL_ENTRY_SETTLE_MS,
  );
  return 0.94 + easeOutCubic(settleProgress) * 0.06;
}

const SCORE_SEGMENT_COORDINATES = [
  [.12, 0, .88, 0],
  [.88, 0, .88, .5],
  [.88, .5, .88, 1],
  [.12, 1, .88, 1],
  [.12, .5, .12, 1],
  [.12, 0, .12, .5],
  [.12, .5, .88, .5],
] as const;

const SCORE_DIGIT_SEGMENTS: Readonly<Record<string, readonly number[]>> = {
  '0': [0, 1, 2, 3, 4, 5],
  '1': [1, 2],
  '2': [0, 1, 6, 4, 3],
  '3': [0, 1, 6, 2, 3],
  '4': [5, 6, 1, 2],
  '5': [0, 5, 6, 2, 3],
  '6': [0, 5, 6, 4, 2, 3],
  '7': [0, 1, 2],
  '8': [0, 1, 2, 3, 4, 5, 6],
  '9': [0, 1, 2, 3, 5, 6],
};

// Pixi's texture batches outlive individual Graphics contexts. Keep immutable
// artwork shared across games. Each Application still owns its GPU uploads.
const materialFills = new WeakMap<PieceMaterial, FillGradient>();
let frostFill: FillGradient | null = null;
let shelfTexture: Texture | null = null;
// Local texture coordinates use the inverse matrix. Sampling the first N/20
// of the sheet keeps the contact line fixed even while the board is moving.
const shelfTransforms = Array.from({ length: VISIBLE_HEIGHT }, (_, index) =>
  new Matrix().scale(1, VISIBLE_HEIGHT / (index + 1)));

export class TetrisRenderer {
  private app: Application | null = null;
  private host: HTMLElement | null = null;
  private readonly world = new Container();
  private readonly wellGraphics = new Graphics();
  private wellCache: (BoardLayout & { theme: VisualThemeId; mutation: boolean }) | null = null;
  private readonly boardGraphics = new Graphics();
  private readonly pieceGraphics = new Graphics();
  /** Board-mouth clip for spatial spawn entry; active rows above the well stay hidden. */
  private readonly pieceMaskGraphics = new Graphics();
  /** HUD preview plane stays outside the board-mouth mask and world-only Mutation filters. */
  private readonly previewGraphics = new Graphics();
  private readonly survivalEntryGraphics = new Graphics();
  private readonly survivalEntryMaskGraphics = new Graphics();
  private readonly effectGraphics = new Graphics();
  /** Second and final visual-only effect plane, reserved for Mutation VFX. */
  private readonly mutationGraphics = new Graphics();
  /** Board-local clip: transient Mutation fragments must never obscure the HUD rail. */
  private readonly mutationMaskGraphics = new Graphics();
  /** Two renderer-lifetime Pixi filters; they are disabled instead of reallocated. */
  private frostFilter: NoiseFilter | null = null;
  private collapseFilter: DisplacementFilter | null = null;
  private collapseDisplacementMap: Sprite | null = null;
  private readonly mutationFilterState = { freeze: false, collapse: false };
  private bedrockTextureUnavailable = false;

  private frameCallback: ((deltaMs: number) => void) | null = null;
  private presentation: PiecePresentation | null = null;
  private activeSpawnGenerationKey: string | null = null;
  private activeSpawnEntry: ActiveSpawnEntry | null = null;
  private trail: TrailState | null = null;
  private lockPulse: LockPulse | null = null;
  private impact = 0;
  private rotationPulse = 0;
  private boardShift: BoardShift | null = null;
  private readonly ordinaryMultiLineClearCues: OrdinaryMultiLineClearCue[] = [];
  private readonly classicFeedbackCues: ClassicFeedbackCue[] = [];
  private readonly survivalDebrisPresentation = new Map<number, SurvivalDebrisPresentation>();
  private readonly survivalStoneCues: SurvivalStoneCue[] = [];
  private survivalBedrockCue: SurvivalBedrockCue | null = null;
  private survivalEntryBedrockRise: SurvivalEntryBedrockRise | null = null;
  private mutationFlash: MutationFlash | null = null;
  private readonly mutationFlashQueue: MutationFlashRequest[] = [];
  private pendingBombClearOutcome: 'blast' | 'chain-clear' | null = null;
  private mutationArrival: MutationArrival | null = null;
  private activeMutationCarrierId: number | null = null;
  private readonly mutationFields = new Map<TimedMutationItem, MutationField>();
  private readonly mutationParticles: MutationParticle[] = Array.from(
    { length: MUTATION_PARTICLE_LIMIT },
    () => ({
      active: false,
      item: 'freeze',
      u: 0,
      v: 0,
      velocityU: 0,
      velocityV: 0,
      elapsed: 0,
      lifeMs: 1,
      size: 0,
      color: 0xffffff,
      rotation: 0,
      rotationVelocity: 0,
    }),
  );
  private particleCursor = 0;
  private particleSeed = 0x4d555441;
  private mutationClockMs = 0;
  private previousBoard: GameState['board'] | null = null;
  private options: RenderOptions = {
    reducedMotion: false,
    modeSwitch: false,
    visualTheme: DEFAULT_VISUAL_THEME,
    survivalEntryBedrockRows: null,
  };
  private previewBounds: RendererSnapshot['preview'] = null;
  private previewLayerVisible = false;
  private previewPiece: PieceType | null = null;
  private previewPieces: PieceType[] = [];
  private previewMutationItem: MutationItem | null = null;
  /** Avoid replaying the pure Core preview lookahead on every rendered frame. */
  private previewMutationQueueRef: GameState['queue'] | null = null;
  private previewMutationRandomizerRef: GameState['mutationRandomizer'] | null = null;
  private previewMutationPieceCount = -1;
  private previewMutationMode: GameState['mode'] | null = null;
  private previewMutationHasActive = false;
  private lastPreviewBounds: RendererSnapshot['preview'] = null;
  private lastPreviewPiece: PieceType | null = null;
  private previewClearBounds: RendererSnapshot['previewClearBounds'] = null;
  private previewClearPiece: PieceType | null = null;
  private scrimBounds: RendererSnapshot['scrim'] = null;
  private snapshot: Omit<
    RendererSnapshot,
    'classicFeedback'
    | 'mutationActivation'
    | 'mutationActivationQueueItems'
    | 'mutationActiveParticleCount'
    | 'mutationCollapseTrail'
  > = {
    canvas: { width: 0, height: 0, resolution: 1 },
    board: { x: 0, y: 0, width: 0, height: 0, cell: 0 },
    preview: null,
    previewLayerVisible: false,
    previewPiece: null,
    previewPieces: [],
    previewMutationItem: null,
    previewClearBounds: null,
    previewClearPiece: null,
    scrim: null,
    activeCells: [],
    ghostCells: [],
    activeSpawnEntry: null,
    visibleLockedCells: 0,
    ordinaryLineClear: null,
    ordinaryMultiLineClearCues: [],
    presentation: null,
    boardShiftOffsetY: 0,
    mutationFilters: { freeze: false, collapse: false, activeCount: 0 },
    survivalDebris: [],
    survivalDebrisWarningColumns: [],
    survivalDebrisWarningHeight: null,
    survivalStoneCueCount: 0,
    survivalBedrockCue: null,
    survivalEntryBedrockRows: null,
    survivalEntryBedrockRise: null,
  };

  async init(host: HTMLElement): Promise<void> {
    this.host = host;
    const app = new Application();
    await app.init({
      resizeTo: host,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      preference: 'webgl',
    });
    app.canvas.dataset.testid = 'game-canvas';
    app.canvas.setAttribute('aria-label', 'TetraMorph 10 × 20 游戏棋盘');
    app.canvas.setAttribute('role', 'img');
    app.canvas.tabIndex = 0;
    host.appendChild(app.canvas);
    this.pieceGraphics.mask = this.pieceMaskGraphics;
    this.mutationGraphics.mask = this.mutationMaskGraphics;
    this.survivalEntryGraphics.mask = this.survivalEntryMaskGraphics;
    this.world.addChild(
      this.wellGraphics,
      this.boardGraphics,
      this.pieceGraphics,
      this.survivalEntryGraphics,
      this.effectGraphics,
      this.mutationGraphics,
      this.mutationMaskGraphics,
      this.survivalEntryMaskGraphics,
      this.pieceMaskGraphics,
    );
    this.initializeMutationFilters();
    app.stage.addChild(this.world, this.previewGraphics);
    app.ticker.add(this.onTick);
    this.app = app;
  }

  setFrameCallback(callback: (deltaMs: number) => void): void {
    this.frameCallback = callback;
  }

  setOptions(options: Partial<RenderOptions>): void {
    const previousEntryRows = this.options.survivalEntryBedrockRows;
    const previousReducedMotion = this.options.reducedMotion;
    const previousModeSwitch = this.options.modeSwitch;
    const hasEntryRows = Object.prototype.hasOwnProperty.call(options, 'survivalEntryBedrockRows');
    const requestedEntryRows = hasEntryRows
      ? options.survivalEntryBedrockRows
      : previousEntryRows;
    const nextEntryRows = requestedEntryRows === null || requestedEntryRows === undefined
      ? null
      : Math.max(1, Math.min(3, Math.floor(requestedEntryRows)));
    this.options = {
      ...this.options,
      ...options,
      survivalEntryBedrockRows: nextEntryRows,
    };
    if (hasEntryRows && nextEntryRows !== previousEntryRows) {
      this.survivalEntryBedrockRise = nextEntryRows === null || this.options.reducedMotion
        ? null
        : {
            rows: nextEntryRows,
            elapsed: 0,
            duration: SURVIVAL_ENTRY_DURATION_MS,
          };
    }
    if (this.options.reducedMotion !== previousReducedMotion) {
      this.ordinaryMultiLineClearCues.length = 0;
      this.retimeActiveMutationChain(previousReducedMotion);
    }
    if (this.options.reducedMotion && !previousReducedMotion) {
      this.presentation = null;
      this.trail = null;
      this.lockPulse = null;
      this.impact = 0;
      this.rotationPulse = 0;
      this.boardShift = null;
      this.survivalEntryBedrockRise = null;
      this.mutationArrival = null;
      // Keep the authoritative Mutation FIFO, timed fields, Collapse endpoint,
      // previous board, and active carrier identity. A runtime preference switch
      // simplifies motion but must never discard an activation that Core emitted.
      this.clearMutationParticles();
      this.resetMutationFilters();
      this.setWorldOffset(0, 0);
    }
    if (this.options.modeSwitch && !previousModeSwitch) this.ordinaryMultiLineClearCues.length = 0;
  }

  private syncCanvasSize(app: Application): void {
    const host = this.host;
    if (!host) return;
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (width <= 0 || height <= 0) return;
    if (app.screen.width === width && app.screen.height === height) return;
    // Pixi's resize plugin queues window resizes for the next animation frame.
    // A responsive settings sheet can restore the gameplay layout and open a
    // successor dialog in that same frame, so synchronize here before reading
    // DOM-owned HUD geometry for the canvas preview.
    app.resize();
  }

  render(state: GameState, events: readonly GameEvent[], deltaMs: number): void {
    const app = this.app;
    if (!app) return;
    this.syncCanvasSize(app);
    this.consumeEvents(events, state, this.previousBoard);
    this.syncMutationFields(state);
    this.advanceEffects(deltaMs);
    this.advanceSurvivalDebrisPresentation(state, deltaMs);
    this.advancePresentation(state, deltaMs);
    const layout = this.calculateLayout(app.screen.width, app.screen.height, state.status === 'ready');
    this.syncMutationFilters(state, layout);
    this.applyMutationCameraShake(layout);
    this.drawBoard(state, layout);
    this.drawPieces(state, layout);
    this.drawEffects(state, layout);
    this.drawPreviews(state, layout);
    this.updateSnapshot(state, layout, app);
    this.previousBoard = state.board;
  }

  getSnapshot(): RendererSnapshot {
    let activeParticleCount = 0;
    for (const particle of this.mutationParticles) {
      if (particle.active) activeParticleCount += 1;
    }
    return structuredClone({
      ...this.snapshot,
      classicFeedback: this.classicFeedbackCues.map((cue) => ({
        kind: cue.kind,
        elapsedMs: cue.elapsed,
        durationMs: cue.duration,
        cells: cue.cells.map((cell) => ({ ...cell })),
        rows: [...cue.rows],
        combo: cue.combo,
        tier: cue.tier,
      })),
      mutationActivation: this.mutationFlash
        ? {
            item: this.mutationFlash.item,
            elapsedMs: this.mutationFlash.elapsed,
            durationMs: this.mutationFlash.duration,
            phases: this.mutationFlash.timeline.samples(),
            particlesEmitted: this.mutationFlash.particlesEmitted,
            triggerColumns: [...this.mutationFlash.triggerColumns],
          }
        : null,
      mutationActivationQueueItems: this.mutationFlashQueue.map((request) => request.item),
      mutationActiveParticleCount: activeParticleCount,
      mutationCollapseTrail: null,
    });
  }

  /**
   * DEV-QA evidence export. Pixi rerenders the current stage into an unmounted
   * Canvas because the presented WebGL back buffer is intentionally not retained.
   * No Core, ticker, timeline, display-tree, or DOM state is changed.
   */
  captureBoardPng(): RendererBoardCapture {
    const app = this.app;
    if (!app) throw new Error('Renderer board capture requires a mounted renderer.');
    const frame = this.snapshot.board;
    if (frame.width <= 0 || frame.height <= 0) {
      throw new Error('Renderer board capture requires non-empty board geometry.');
    }
    const extracted = app.renderer.extract.canvas({
      target: app.stage,
      frame: new Rectangle(frame.x, frame.y, frame.width, frame.height),
      resolution: app.renderer.resolution,
      clearColor: canvasThemePalette(this.options.visualTheme).well,
      antialias: true,
    });
    if (!('toDataURL' in extracted)) {
      throw new Error('Renderer board capture requires an HTML Canvas export.');
    }
    const canvas = extracted as HTMLCanvasElement;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('Renderer board capture cannot read extracted pixels.');
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const pixelCount = canvas.width * canvas.height;
    const stride = Math.max(1, Math.floor(pixelCount / 8192));
    const buckets = new Set<string>();
    let samples = 0;
    let nonTransparentSamples = 0;
    for (let pixel = 0; pixel < pixelCount; pixel += stride) {
      const offset = pixel * 4;
      const alpha = pixels[offset + 3] ?? 0;
      samples += 1;
      if (alpha > 0) nonTransparentSamples += 1;
      buckets.add(
        `${(pixels[offset] ?? 0) >> 4}:${(pixels[offset + 1] ?? 0) >> 4}:`
        + `${(pixels[offset + 2] ?? 0) >> 4}:${alpha >> 4}`,
      );
    }
    return {
      dataUrl: canvas.toDataURL('image/png'),
      frame: {
        x: frame.x,
        y: frame.y,
        width: frame.width,
        height: frame.height,
      },
      resolution: app.renderer.resolution,
      outputPixels: { width: canvas.width, height: canvas.height },
      pixelProbe: {
        samples,
        nonTransparentSamples,
        distinctBuckets: buckets.size,
      },
    };
  }

  benchmark(state: GameState, iterations = 120): { meanMs: number; p95Ms: number; maxMs: number } {
    const samples: number[] = [];
    const count = Math.max(1, Math.min(500, Math.floor(iterations)));
    for (let index = 0; index < count; index += 1) {
      const start = performance.now();
      this.render(state, [], 0);
      samples.push(performance.now() - start);
    }
    samples.sort((left, right) => left - right);
    const meanMs = samples.reduce((sum, value) => sum + value, 0) / samples.length;
    return {
      meanMs,
      p95Ms: samples[Math.min(samples.length - 1, Math.floor(samples.length * 0.95))] ?? 0,
      maxMs: samples.at(-1) ?? 0,
    };
  }

  destroy(): void {
    const app = this.app;
    if (app) app.ticker.remove(this.onTick);
    this.frameCallback = null;
    this.destroyMutationFilters();
    this.bedrockTextureUnavailable = false;
    app?.destroy({ removeView: true }, { children: true });
    this.app = null;
    this.host = null;
    this.presentation = null;
    this.activeSpawnGenerationKey = null;
    this.activeSpawnEntry = null;
    this.lockPulse = null;
    this.ordinaryMultiLineClearCues.length = 0;
    this.classicFeedbackCues.length = 0;
    this.mutationFlash = null;
    this.mutationArrival = null;
    this.activeMutationCarrierId = null;
    this.clearSurvivalVisualState();
    this.clearMutationVisualState();
    this.previousBoard = null;
  }

  private readonly onTick = (ticker: Ticker): void => {
    this.frameCallback?.(Math.min(ticker.deltaMS, 100));
  };

  private calculateLayout(width: number, height: number, ready: boolean): BoardLayout {
    const hostBounds = this.host?.getBoundingClientRect();
    const boardElement = document.querySelector<HTMLElement>('[data-testid="board-frame"]');
    const requestedBounds = boardElement?.getBoundingClientRect();
    if (hostBounds && requestedBounds && requestedBounds.width > 0 && requestedBounds.height > 0) {
      const boardWidth = requestedBounds.width;
      return {
        x: requestedBounds.left - hostBounds.left,
        y: requestedBounds.top - hostBounds.top,
        width: boardWidth,
        height: requestedBounds.height,
        cell: boardWidth / BOARD_WIDTH,
        compact: requestedBounds.width <= 260,
      };
    }
    const compact = width < 620 && height > width * 1.05;
    const topBand = compact && !ready ? Math.min(96, height * 0.19) : 0;
    const horizontalAllowance = compact ? 18 : Math.min(260, width * 0.34);
    const cell = Math.max(8, Math.min((height - topBand - 24) / VISIBLE_HEIGHT, (width - horizontalAllowance) / BOARD_WIDTH));
    const boardWidth = cell * BOARD_WIDTH;
    const boardHeight = cell * VISIBLE_HEIGHT;
    return {
      x: (width - boardWidth) / 2,
      y: compact ? topBand + (height - topBand - boardHeight) / 2 : (height - boardHeight) / 2,
      width: boardWidth,
      height: boardHeight,
      cell,
      compact,
    };
  }

  // The board never changes between ticks at a fixed size. Keep its paths out
  // of the per-frame scrim, preview and particle work.
  private drawWell(layout: BoardLayout, mutationWell: boolean, radius: number): void {
    const cache = this.wellCache;
    if (cache && cache.x === layout.x && cache.y === layout.y &&
      cache.width === layout.width && cache.height === layout.height && cache.cell === layout.cell &&
      cache.theme === this.options.visualTheme && cache.mutation === mutationWell) return;
    const graphics = this.wellGraphics;
    graphics.clear();
    const palette = canvasThemePalette(this.options.visualTheme);
    graphics
      .roundRect(layout.x, layout.y, layout.width, layout.height, radius)
      .fill({ color: palette.well, alpha: 1 })
      .stroke({
        color: mutationWell ? palette.mutationEdge : palette.edge,
        alpha: .9,
        width: Math.max(1, layout.cell * 0.035),
      });
    if (mutationWell) {
      const inset = Math.max(3, layout.cell * 0.18);
      graphics
        .roundRect(
          layout.x + inset,
          layout.y + inset,
          layout.width - inset * 2,
          layout.height - inset * 2,
          Math.max(5, layout.cell * 0.2),
        )
        .stroke({ color: palette.mutationEdge, alpha: 0.28, width: Math.max(1, layout.cell * 0.026) });
    }
    this.wellCache = { ...layout, theme: this.options.visualTheme, mutation: mutationWell };
  }

  private drawBoard(state: GameState, layout: BoardLayout): void {
    const graphics = this.boardGraphics;
    graphics.clear();
    const radius = Math.max(8, Math.min(12, layout.cell * 0.38));
    this.drawWell(layout, state.mode === 'sprint', radius);
    this.scrimBounds = null;
    if (state.status === 'paused' || state.status === 'game-over' || state.status === 'finished' || this.options.modeSwitch) {
      const alpha = state.status === 'paused' ? 0.22 : this.options.modeSwitch ? 0.38 : 0.16;
      graphics.roundRect(layout.x, layout.y, layout.width, layout.height, radius).fill({ color: COLORS.scrim, alpha });
      this.scrimBounds = { x: layout.x, y: layout.y, width: layout.width, height: layout.height };
    }
  }

  private ordinaryMultiLineClearCueForState(state: GameState): OrdinaryMultiLineClearCue | null {
    if (state.phase !== 'line-clear' || state.pendingClearRows.length < 1 || state.pendingClearRows.length > 4) {
      return null;
    }
    const orderedRows = orderedLineClearRows(state.pendingClearRows);
    for (let index = this.ordinaryMultiLineClearCues.length - 1; index >= 0; index -= 1) {
      const cue = this.ordinaryMultiLineClearCues[index]!;
      if (
        cue.count === orderedRows.length
        && cue.orderedRows.every((row, rowOrder) => row === orderedRows[rowOrder])
      ) return cue;
    }
    return null;
  }

  private ordinaryMultiLineClearSampleForState(
    state: GameState,
    column: number,
    row: number,
    restrainedGeometry: boolean,
  ): Readonly<ClassicLineClearCellSample> | null {
    if (this.pendingBombClearOutcome === 'chain-clear') return null;
    const cue = this.ordinaryMultiLineClearCueForState(state);
    return ordinaryLineClearCellSampleForState(
      state,
      column,
      row,
      cue?.restrained ?? restrainedGeometry,
      cue?.elapsed,
    );
  }

  private drawPieces(state: GameState, layout: BoardLayout): void {
    const graphics = this.pieceGraphics;
    graphics.clear();
    const entryGraphics = this.survivalEntryGraphics;
    entryGraphics.clear();
    const restrainedClearGeometry = this.options.reducedMotion || state.mode === 'endgame';
    this.survivalEntryMaskGraphics
      .clear()
      .rect(layout.x, layout.y, layout.width, layout.height)
      .fill({ color: 0xffffff, alpha: 1 });
    this.pieceMaskGraphics
      .clear()
      .rect(layout.x, layout.y, layout.width, layout.height)
      .fill({ color: 0xffffff, alpha: 1 });
    this.syncMutationArrival(state);
    this.syncActiveSpawnEntry(state);
    let visibleLockedCells = 0;
    const lockedByMaterial = new Map<BoardMaterial, Cell[]>();
    const mutationLockedCellKeys = state.mode === 'sprint'
      ? new Set(state.mutationCarriers.flatMap((carrier) => (
          carrier.cells.map((cell) => `${cell.x},${cell.y}`)
        )))
      : new Set<string>();
    const transitioningLockedCells: Array<{
      cell: Cell;
      material: BoardMaterial;
      alpha: number;
      scale: number;
    }> = [];
    const risingBedrockCells: Cell[] = [];
    const stagedBedrockRows = state.mode === 'race' && state.status === 'ready'
      ? this.options.survivalEntryBedrockRows
      : null;
    const firstVisibleBedrockY = stagedBedrockRows === null
      ? 0
      : VISIBLE_HEIGHT - stagedBedrockRows;
    const entryRiseActive = stagedBedrockRows !== null
      && !this.options.reducedMotion
      && this.survivalEntryBedrockRise?.rows === stagedBedrockRows;
    const entryRiseProgress = entryRiseActive
      ? survivalEntryRiseProgress(this.survivalEntryBedrockRise!.elapsed)
      : 1;
    const entryRiseOffsetY = entryRiseActive
      ? layout.cell * (1 - entryRiseProgress)
      : 0;
    const boardShiftOffsetY = this.boardShift && !this.options.reducedMotion
      ? boardShiftPresentationOffset(
          this.boardShift.direction,
          this.boardShift.elapsed,
          this.boardShift.duration,
          layout.cell,
        )
      : 0;

    this.drawCommittedOrdinaryMultiLineClearBodies(graphics, layout);

    state.board.forEach((row, boardY) => {
      if (boardY < VISIBLE_START_ROW) return;
      row.forEach((cell, x) => {
        if (!cell) return;
        const visibleY = boardY - VISIBLE_START_ROW;
        const clearSample = cell === ANCHOR_CELL || cell === BEDROCK_CELL
          ? null
          : this.ordinaryMultiLineClearSampleForState(
              state,
              x,
              boardY,
              restrainedClearGeometry,
            );
        if (clearSample?.complete) return;
        if (
          cell === BEDROCK_CELL
          && stagedBedrockRows !== null
          && visibleY < firstVisibleBedrockY
        ) return;
        visibleLockedCells += 1;
        // Mutation bodies are drawn once from their piece-level identity below. Keeping
        // them out of ordinary groups prevents seven-bag colour from leaking underneath.
        if (mutationLockedCellKeys.has(`${x},${boardY}`)) return;
        if (
          clearSample?.active
          && (clearSample.alpha < 0.999 || Math.abs(clearSample.scale - 1) > 0.001)
        ) {
          transitioningLockedCells.push({
            cell: { x, y: visibleY },
            material: cell,
            alpha: clearSample.alpha,
            scale: clearSample.scale,
          });
          return;
        }
        if (cell === BEDROCK_CELL && entryRiseActive) {
          risingBedrockCells.push({ x, y: visibleY });
          return;
        }
        const cells = lockedByMaterial.get(cell) ?? [];
        cells.push({ x, y: visibleY });
        lockedByMaterial.set(cell, cells);
      });
    });
    for (const [type, cells] of lockedByMaterial) {
      this.drawCellGroups(graphics, cells, type, 1, {
        originX: layout.x,
        originY: layout.y,
        unit: layout.cell,
        offsetY: boardShiftOffsetY,
      });
    }
    for (const transition of transitioningLockedCells) {
      this.drawCellGroups(graphics, [transition.cell], transition.material, transition.alpha, {
        originX: layout.x,
        originY: layout.y,
        unit: layout.cell,
        offsetY: boardShiftOffsetY,
        scale: transition.scale,
      });
    }
    if (risingBedrockCells.length > 0) {
      this.drawCellGroups(entryGraphics, risingBedrockCells, BEDROCK_CELL, 1, {
        originX: layout.x,
        originY: layout.y,
        unit: layout.cell,
        offsetY: entryRiseOffsetY,
      });
    }
    if (state.mode === 'race') {
      for (const pair of state.survivalDebris) {
        const presented = this.survivalDebrisPresentation.get(pair.id) ?? pair;
        const visiblePairCells = survivalDebrisCells(pair)
          .filter((cell) => (
            cell.y >= VISIBLE_START_ROW
            && cell.y < VISIBLE_START_ROW + VISIBLE_HEIGHT
          ))
          .map((cell) => ({ x: cell.x, y: cell.y - VISIBLE_START_ROW }));
        if (visiblePairCells.length === 0) continue;
        if (!this.options.reducedMotion) {
          // Draw in the clipped piece layer, behind the stones. Three short
          // tapered streaks follow the interpolated crown without painting a lane.
          const unit = layout.cell;
          const x = layout.x + (pair.x + .5) * unit;
          const topRow = Math.min(...visiblePairCells.map(cell => cell.y));
          const y = layout.y + (topRow + presented.y - pair.y) * unit + boardShiftOffsetY;
          for (const i of [-1, 0, 1]) {
            const left = x + i * .32 * unit;
            const length = (i === 0 ? .58 : i > 0 ? .89 : 1.23) * unit;
            graphics.poly([left, y - length, left + unit * .042, y, left - unit * .042, y])
              .fill({ color: i === 0 ? 0xffca84 : 0x94aacc, alpha: .59 });
          }
        }
        this.drawCellGroups(
          graphics,
          visiblePairCells,
          SURVIVAL_STONE_CELL,
          1,
          {
            originX: layout.x,
            originY: layout.y,
            unit: layout.cell,
            offsetY: boardShiftOffsetY + (presented.y - pair.y) * layout.cell,
          },
        );
      }
    }
    this.drawEndgameTargetMarkers(graphics, state, layout, boardShiftOffsetY);
    this.drawMutationCarrierMaterials(graphics, state, layout, boardShiftOffsetY);

    if (this.trail && !this.options.reducedMotion) {
      const progress = Math.min(1, this.trail.elapsed / this.trail.duration);
      this.drawHardDropTraces(graphics, this.trail, progress, layout, boardShiftOffsetY);
    }

    const drawableActive = state.status === 'ready' ? null : state.active;
    const activeCells = drawableActive ? cellsForPiece(drawableActive) : [];
    const ghostCells = drawableActive ? [...projectedLandingCells(state)] : [];

    const visibleGhostCells = ghostCells
      .filter((cell) => cell.y >= VISIBLE_START_ROW && cell.y < VISIBLE_START_ROW + VISIBLE_HEIGHT)
      .map((cell) => ({ x: cell.x, y: cell.y - VISIBLE_START_ROW }));
    const ghostOffsetX = this.presentation && drawableActive
      ? (this.presentation.x - drawableActive.x) * layout.cell
      : 0;
    const activeMutationItem = state.mode === 'sprint'
      ? state.mutationActiveCarrier?.item ?? null
      : null;
    const spawnEntryPending = this.activeSpawnEntry?.generationKey === this.activeSpawnGenerationKey
      && this.activeSpawnEntry.pending;
    const hasVisibleSpawnSlice = activeCells.some((cell) => (
      cell.y >= VISIBLE_START_ROW && cell.y < VISIBLE_START_ROW + VISIBLE_HEIGHT
    ));
    if (drawableActive && (!spawnEntryPending || hasVisibleSpawnSlice)) {
      const ghostOptions: GroupDrawOptions = {
        originX: layout.x,
        originY: layout.y,
        unit: layout.cell,
        offsetX: ghostOffsetX,
        ghost: true,
      };
      if (activeMutationItem) {
        this.drawMutationPieceMaterial(
          graphics,
          visibleGhostCells,
          drawableActive.type,
          activeMutationItem,
          0.82,
          'ghost',
          ghostOptions,
        );
      } else {
        this.drawCellGroups(graphics, visibleGhostCells, drawableActive.type, 0.82, ghostOptions);
      }
    }

    const offsetX = this.presentation && drawableActive && !this.options.reducedMotion
      ? (this.presentation.x - drawableActive.x) * layout.cell
      : 0;
    const rawOffsetY = this.presentation && drawableActive && !this.options.reducedMotion
      ? (this.presentation.y - drawableActive.y) * layout.cell
      : 0;
    const visibleActiveCells = activeCellsInsideVisibleRows(activeCells, VISIBLE_START_ROW, VISIBLE_HEIGHT)
      .map((cell) => ({ x: cell.x, y: cell.y - VISIBLE_START_ROW }));
    // While the higher spawn row is crossing the board mouth, preserve the Core-owned
    // vertical interpolation. The board-local mask clips the portion still above row 1.
    const offsetY = spawnEntryPending
      ? rawOffsetY
      : clampActivePresentationOffsetY(rawOffsetY, visibleActiveCells, layout.cell, VISIBLE_HEIGHT);
    const requestedRotationScale = this.options.reducedMotion ? 1 : 1 + this.rotationPulse * 0.035;
    const rotationScale = activePresentationScaleFitsVisibleWell(
      visibleActiveCells,
      offsetY,
      layout.cell,
      VISIBLE_HEIGHT,
      requestedRotationScale,
    )
      ? requestedRotationScale
      : 1;
    if (drawableActive) {
      if (
        !spawnEntryPending
        && activeUsesSupergravityLanding(state)
      ) {
        this.drawSupergravityPieceTrail(
          graphics,
          visibleActiveCells,
          layout,
          offsetX,
          offsetY,
        );
      }
      const activeOptions: GroupDrawOptions = {
        originX: layout.x,
        originY: layout.y,
        unit: layout.cell,
        offsetX,
        offsetY,
        active: true,
        scale: rotationScale,
      };
      if (activeMutationItem) {
        this.drawMutationPieceMaterial(
          graphics,
          visibleActiveCells,
          drawableActive.type,
          activeMutationItem,
          1,
          'active',
          activeOptions,
        );
      } else {
        this.drawCellGroups(graphics, visibleActiveCells, drawableActive.type, 1, activeOptions);
      }
      this.drawMutationMaterialArrivalPulse(
        graphics,
        visibleActiveCells,
        activeMutationItem,
        layout,
        offsetX,
        offsetY,
      );
    }

    this.snapshot.visibleLockedCells = visibleLockedCells;
    this.snapshot.boardShiftOffsetY = boardShiftOffsetY;
    this.snapshot.survivalEntryBedrockRows = stagedBedrockRows;
    this.snapshot.survivalEntryBedrockRise = entryRiseActive
      ? {
          rows: stagedBedrockRows!,
          elapsedMs: this.survivalEntryBedrockRise!.elapsed,
          durationMs: this.survivalEntryBedrockRise!.duration,
          offsetY: entryRiseOffsetY,
        }
      : null;
    this.pieceGraphics.alpha = this.options.modeSwitch ? 0.34 : 1;
    this.survivalEntryGraphics.alpha = this.options.modeSwitch ? 0.34 : 1;
    this.effectGraphics.alpha = this.options.modeSwitch ? 0.2 : 1;
    this.mutationGraphics.alpha = this.options.modeSwitch ? 0.2 : 1;
  }

  private drawEndgameTargetMarkers(
    graphics: Graphics,
    state: GameState,
    layout: BoardLayout,
    offsetY: number,
  ): void {
    if (state.mode !== 'endgame' || state.endgameTargetCells.length === 0) return;
    const inset = Math.max(2, layout.cell * 0.19);
    const bracket = Math.max(5, layout.cell * 0.36);
    const stroke = Math.max(1, layout.cell * 0.038);
    for (const cell of state.endgameTargetCells) {
      if (cell.y < VISIBLE_START_ROW || cell.y >= VISIBLE_START_ROW + VISIBLE_HEIGHT) continue;
      const clearSample = this.ordinaryMultiLineClearSampleForState(state, cell.x, cell.y, true);
      if (clearSample?.complete) continue;
      const material = state.board[cell.y]?.[cell.x];
      if (!material || material === ANCHOR_CELL || material === BEDROCK_CELL) continue;
      const x = layout.x + cell.x * layout.cell + inset;
      const y = layout.y + (cell.y - VISIBLE_START_ROW) * layout.cell + inset + offsetY;
      graphics.moveTo(x + bracket, y)
        .lineTo(x, y)
        .lineTo(x, y + bracket)
        .stroke({ color: COLORS.target, alpha: 0.76 * (clearSample?.alpha ?? 1), width: stroke });
    }
  }

  private mutationMaterial(item: MutationItem): MutationMaterial {
    return MUTATION_MATERIALS[item];
  }

  private syncMutationArrival(state: GameState): void {
    const carrierId = state.mode === 'sprint' && state.active && state.mutationActiveCarrier
      ? state.mutationActiveCarrier.id
      : null;
    if (carrierId === this.activeMutationCarrierId) return;
    this.activeMutationCarrierId = carrierId;
    this.mutationArrival = carrierId === null || this.options.reducedMotion
      ? null
      : { carrierId, elapsed: 0, duration: 150 };
  }

  private drawMutationCarrierMaterials(
    graphics: Graphics,
    state: GameState,
    layout: BoardLayout,
    offsetY: number,
  ): void {
    if (state.mode !== 'sprint') return;
    for (const carrier of state.mutationCarriers) {
      const stableByMaterial = new Map<BoardMaterial, Cell[]>();
      const transitioningCells: Array<{
        cell: Cell;
        material: BoardMaterial;
        alpha: number;
        scale: number;
      }> = [];
      for (const cell of carrier.cells) {
        if (cell.y < VISIBLE_START_ROW || cell.y >= VISIBLE_START_ROW + VISIBLE_HEIGHT) continue;
        const boardMaterial = state.board[cell.y]?.[cell.x];
        if (!boardMaterial) continue;
        const sample = this.ordinaryMultiLineClearSampleForState(
          state,
          cell.x,
          cell.y,
          this.options.reducedMotion,
        );
        if (sample?.complete) continue;
        const visibleCell = { x: cell.x, y: cell.y - VISIBLE_START_ROW };
        if (sample?.active) {
          transitioningCells.push({
            cell: visibleCell,
            material: boardMaterial,
            alpha: sample.alpha,
            scale: sample.scale,
          });
        } else {
          const stableCells = stableByMaterial.get(boardMaterial) ?? [];
          stableCells.push(visibleCell);
          stableByMaterial.set(boardMaterial, stableCells);
        }
      }
      for (const [material, stableCells] of stableByMaterial) {
        this.drawMutationPieceMaterial(
          graphics,
          stableCells,
          material,
          carrier.item,
          1,
          'settled',
          {
            originX: layout.x,
            originY: layout.y,
            unit: layout.cell,
            offsetY,
          },
        );
      }
      for (const transition of transitioningCells) {
        this.drawMutationPieceMaterial(
          graphics,
          [transition.cell],
          transition.material,
          carrier.item,
          transition.alpha,
          'clear',
          {
            originX: layout.x,
            originY: layout.y,
            unit: layout.cell,
            offsetY,
            scale: transition.scale,
          },
        );
      }
    }
  }

  /** Draws one complete item material; ordinary seven-bag colour is never underneath. */
  private drawMutationPieceMaterial(
    graphics: Graphics,
    cells: readonly Cell[],
    type: BoardMaterial,
    item: MutationItem,
    alpha: number,
    role: MutationMaterialRole,
    options: GroupDrawOptions,
  ): void {
    if (cells.length === 0 || alpha <= 0) return;
    const material = this.mutationMaterial(item);
    this.drawCellGroups(graphics, cells, type, alpha, { ...options, material });
    this.drawMutationMaterialDetails(graphics, cells, item, alpha, role, options);
  }

  /** Every surviving cell keeps its mark when a line splits the carrier. */
  private drawMutationMaterialDetails(
    graphics: Graphics,
    cells: readonly Cell[],
    item: MutationItem,
    alpha: number,
    role: MutationMaterialRole,
    options: GroupDrawOptions,
  ): void {
    if (cells.length === 0 || alpha <= 0) return;
    const material = this.mutationMaterial(item);
    const strength = MUTATION_MATERIAL_STRENGTH[role];
    const token = MUTATION_VFX_TOKENS[item];
    const pulse = role === 'active' && !this.options.reducedMotion
      ? .96 + Math.sin(this.mutationClockMs / token.animation.pulseMs * Math.PI * 2) * .04
      : 1;
    const scale = options.scale ?? 1;
    const offsetX = options.offsetX ?? 0;
    const offsetY = options.offsetY ?? 0;
    const size = options.unit * scale;
    if (size < 5) return;
    const ghost = role === 'ghost';
    const compact = size < 24 || ghost;
    const marks = mutationEmblem(item, compact);
    const unit = size * (ghost ? .56 : compact ? .72 : .69) / 24;
    for (const component of orthogonalCellComponents(cells)) {
      const minX = Math.min(...component.map((cell) => cell.x));
      const maxX = Math.max(...component.map((cell) => cell.x));
      const minY = Math.min(...component.map((cell) => cell.y));
      const maxY = Math.max(...component.map((cell) => cell.y));
      const componentCenterX = options.originX + ((minX + maxX + 1) * options.unit) / 2;
      const componentCenterY = options.originY + ((minY + maxY + 1) * options.unit) / 2;
      for (const cell of component) {
        const x = options.originX + (cell.x + .5) * options.unit;
        const y = options.originY + (cell.y + .5) * options.unit;
        const centerX = componentCenterX + (x - componentCenterX) * scale + offsetX;
        const centerY = componentCenterY + (y - componentCenterY) * scale + offsetY;
        const baseline = centerY - (ghost ? 0 : size * .044);
        const print = (dy: number, color: number, intensity: number) => {
          for (const mark of marks) {
            const points = mark.map((v, i) => (i % 2 ? baseline + dy : centerX) + (v - 12) * unit);
            graphics.poly(points);
          }
          graphics.fill({ color, alpha: intensity * alpha });
        };
        // Offset underprint reads as a shallow impression at board scale. At
        // small Next and ghost sizes a single ink silhouette stays legible.
        if (!compact) print(1.25, material.innerEdge, strength.underprint);
        print(0, ghost ? material.glow : material.ink, strength.motif * pulse);
        if (!ghost && item === 'bomb') {
          this.drawMutationStar(graphics, centerX, baseline, unit * 5.1, unit * 2.1, material.glow, alpha);
        }
      }
    }
  }

  private drawMutationDiamond(
    graphics: Graphics,
    centerX: number,
    centerY: number,
    radiusX: number,
    radiusY: number,
    color: number,
    alpha: number,
  ): void {
    graphics
      .moveTo(centerX, centerY - radiusY)
      .lineTo(centerX + radiusX, centerY)
      .lineTo(centerX, centerY + radiusY)
      .lineTo(centerX - radiusX, centerY)
      .lineTo(centerX, centerY - radiusY)
      .fill({ color, alpha });
  }

  private drawMutationStar(
    graphics: Graphics,
    centerX: number,
    centerY: number,
    outerRadius: number,
    innerRadius: number,
    color: number,
    alpha: number,
  ): void {
    const points = 8;
    for (let index = 0; index <= points; index += 1) {
      const angle = -Math.PI / 2 + index * Math.PI / 4;
      const radius = index % 2 === 0 ? outerRadius : innerRadius;
      const x = centerX + Math.cos(angle) * radius;
      const y = centerY + Math.sin(angle) * radius;
      if (index === 0) graphics.moveTo(x, y);
      else graphics.lineTo(x, y);
    }
    graphics.fill({ color, alpha });
  }

  private drawMutationMaterialRim(
    graphics: Graphics,
    cells: readonly Cell[],
    item: MutationItem,
    options: GroupDrawOptions,
    alpha = 1,
    width = Math.max(.8, options.unit * 0.032),
  ): void {
    if (cells.length === 0 || alpha <= 0) return;
    const inset = options.unit * .08;
    const size = options.unit - inset * 2;
    for (const cell of cells) {
      const x = options.originX + cell.x * options.unit + (options.offsetX ?? 0);
      const y = options.originY + cell.y * options.unit + (options.offsetY ?? 0);
      graphics.roundRect(x + inset, y + inset, size, size, size * CELL_STYLE.radiusRatio);
    }
    graphics.stroke({ color: this.mutationMaterial(item).glow, alpha, width });
  }

  private drawMutationMaterialArrivalPulse(
    graphics: Graphics,
    cells: readonly Cell[],
    item: MutationItem | null,
    layout: BoardLayout,
    offsetX: number,
    offsetY: number,
  ): void {
    if (!item || !this.mutationArrival || this.options.reducedMotion || cells.length === 0) return;
    const progress = Math.min(1, this.mutationArrival.elapsed / this.mutationArrival.duration);
    const alpha = 0.86 * (1 - easeOutCubic(progress));
    this.drawMutationMaterialRim(
      graphics,
      cells,
      item,
      {
        originX: layout.x,
        originY: layout.y,
        unit: layout.cell,
        offsetX,
        offsetY,
      },
      alpha,
      Math.max(1, layout.cell * 0.082),
    );
  }

  private drawCellGroups(
    graphics: Graphics,
    cells: readonly Cell[],
    type: BoardMaterial,
    alpha: number,
    options: GroupDrawOptions,
  ): void {
    for (const component of orthogonalCellComponents(cells)) {
      this.drawCellComponent(graphics, component, type, alpha, options);
    }
  }

  private materialFor(type: BoardMaterial) {
    if (type === ANCHOR_CELL) return ANCHOR_MATERIAL;
    if (type === BEDROCK_CELL) return BEDROCK_MATERIAL;
    if (type === SURVIVAL_STONE_CELL) return SURVIVAL_STONE_MATERIAL;
    return PIECE_MATERIALS[type];
  }

  private gradientFor(material: PieceMaterial): FillGradient {
    const existing = materialFills.get(material);
    if (existing) return existing;
    const gradient = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 1, y: 1 },
      textureSpace: 'local',
      colorStops: [
        { offset: 0, color: material.fillStart },
        { offset: 1, color: material.fillEnd },
      ],
    });
    materialFills.set(material, gradient);
    return gradient;
  }

  private drawCellComponent(
    graphics: Graphics,
    cells: readonly Cell[],
    type: BoardMaterial,
    alpha: number,
    options: GroupDrawOptions,
  ): void {
    if (!cells.length) return;
    const scale = options.scale ?? 1;
    const offsetX = options.offsetX ?? 0;
    const offsetY = options.offsetY ?? 0;
    const minX = Math.min(...cells.map((cell) => cell.x));
    const maxX = Math.max(...cells.map((cell) => cell.x));
    const minY = Math.min(...cells.map((cell) => cell.y));
    const maxY = Math.max(...cells.map((cell) => cell.y));
    const centerX = options.originX + ((minX + maxX + 1) * options.unit) / 2;
    const centerY = options.originY + ((minY + maxY + 1) * options.unit) / 2;
    const scaledUnit = options.unit * scale;
    const baseGap = Math.max(CELL_STYLE.gapFloor, Math.min(CELL_STYLE.gapMin, options.unit * CELL_STYLE.gapRatio));
    const ghostInset = options.ghost
      ? Math.max(CELL_STYLE.ghostInsetMin, options.unit * CELL_STYLE.ghostInsetRatio)
      : 0;
    // Falling stones own the complete logical cell footprint. This keeps one stone
    // the same size as one board cell and makes a vertical pair meet edge-to-edge.
    const gap = (type === SURVIVAL_STONE_CELL || type === BEDROCK_CELL) && !options.ghost
      ? 0
      : (baseGap + ghostInset) * scale;
    const size = scaledUnit - gap * 2;
    const material = options.material ?? this.materialFor(type);
    const radius = Math.max(CELL_STYLE.radiusMin, Math.min(CELL_STYLE.radiusMax, size * CELL_STYLE.radiusRatio));
    const borderWidth = Math.max(
      CELL_STYLE.edgeWidthMin,
      Math.min(CELL_STYLE.edgeWidthMax, size * CELL_STYLE.edgeWidthRatio),
    );
    const faceInset = Math.max(
      CELL_STYLE.faceInsetMin,
      Math.min(CELL_STYLE.faceInsetMax, size * CELL_STYLE.faceInsetRatio),
    );
    const faceBevelWidth = Math.max(
      CELL_STYLE.faceBevelWidthMin,
      Math.min(CELL_STYLE.faceBevelWidthMax, size * CELL_STYLE.faceBevelWidthRatio),
    );
    const seamGrooveWidth = Math.max(
      CELL_STYLE.seamGrooveWidthMin,
      Math.min(CELL_STYLE.seamGrooveWidthMax, size * CELL_STYLE.seamGrooveWidthRatio),
    );
    const seamLipWidth = Math.max(
      CELL_STYLE.seamLipWidthMin,
      Math.min(CELL_STYLE.seamLipWidthMax, size * CELL_STYLE.seamLipWidthRatio),
    );
    const geology = type === BEDROCK_CELL || type === SURVIVAL_STONE_CELL;
    const occupied = new Set(cells.map((cell) => `${cell.x},${cell.y}`));
    const geometry = exposedCellEdges(cells).map(({ cell, exposed }) => {
      const baseX = options.originX + cell.x * options.unit;
      const baseY = options.originY + cell.y * options.unit;
      return {
        cell,
        exposed,
        x: centerX + (baseX - centerX) * scale + offsetX + gap,
        y: centerY + (baseY - centerY) * scale + offsetY + gap,
      };
    });

    if (geology) {
      if (type === BEDROCK_CELL) {
        this.drawBedrockBody(graphics, geometry, size, material, alpha);
      } else {
        this.drawStoneBodies(graphics, geometry, size, material, alpha);
      }
      return;
    }

    if (!options.ghost) {
      for (const entry of geometry) {
        graphics.roundRect(entry.x, entry.y, size, size, radius);
      }
      for (const entry of geometry) {
        if (!entry.exposed.right) graphics.rect(entry.x + size, entry.y, gap * 2, size);
        if (!entry.exposed.bottom) graphics.rect(entry.x, entry.y + size, size, gap * 2);
        if (
          !entry.exposed.right
          && !entry.exposed.bottom
          && occupied.has(`${entry.cell.x + 1},${entry.cell.y + 1}`)
        ) {
          graphics.rect(entry.x + size, entry.y + size, gap * 2, gap * 2);
        }
      }
      graphics.fill({ fill: this.gradientFor(material), alpha });

      const faceSignalSegments: Array<[number, number, number, number]> = [];
      const faceDarkSegments: Array<[number, number, number, number]> = [];
      for (const entry of geometry) {
        const left = entry.x + faceInset;
        const top = entry.y + faceInset;
        const right = entry.x + size - faceInset;
        const bottom = entry.y + size - faceInset;
        faceSignalSegments.push([left, top, right, top], [left, bottom, left, top]);
        faceDarkSegments.push([right, top, right, bottom], [right, bottom, left, bottom]);
      }
      this.strokeSegments(
        graphics,
        faceSignalSegments,
        material.innerEdge,
        Math.min(CELL_STYLE.faceSignalAlpha, alpha),
        faceBevelWidth,
      );
      this.strokeSegments(
        graphics,
        faceDarkSegments,
        material.edge,
        Math.min(CELL_STYLE.faceDarkAlpha, alpha),
        faceBevelWidth,
      );
      for (const entry of options.material ? [] : geometry) {
        const inset = Math.max(1, size * .14);
        const left = entry.x + inset;
        const top = entry.y + inset;
        const right = entry.x + size - inset;
        const bottom = entry.y + size - inset;
        const nodeX = entry.x + size * .54;
        const nodeY = entry.y + size * .46;
        graphics
          .moveTo(left, top)
          .lineTo(right, top)
          .lineTo(nodeX, nodeY)
          .lineTo(left, top)
          .fill({ color: material.innerEdge, alpha: Math.min(CELL_STYLE.facetLightAlpha, alpha) })
          .moveTo(right, bottom)
          .lineTo(left, bottom)
          .lineTo(nodeX, nodeY)
          .lineTo(right, bottom)
          .fill({ color: material.edge, alpha: Math.min(CELL_STYLE.facetDarkAlpha, alpha) });
      }
    }

    const componentX = (x: number): number => (
      centerX + (options.originX + x * options.unit - centerX) * scale + offsetX
    );
    const componentY = (y: number): number => (
      centerY + (options.originY + y * options.unit - centerY) * scale + offsetY
    );
    const seamSegments = internalCellSeams(cells).map((seam) => {
      const startX = componentX(seam.start.x);
      const startY = componentY(seam.start.y);
      const endX = componentX(seam.end.x);
      const endY = componentY(seam.end.y);
      return seam.orientation === 'vertical'
        ? [startX, startY + gap, endX, endY - gap] as const
        : [startX + gap, startY, endX - gap, endY] as const;
    });
    const seamLipOffset = seamGrooveWidth * CELL_STYLE.seamLipOffsetRatio;

    const segments = new Map<CellEdge, Array<[number, number, number, number]>>([
      ['top', []], ['right', []], ['bottom', []], ['left', []],
    ]);
    for (const entry of geometry) {
      const left = entry.x;
      const top = entry.y;
      const right = entry.x + size;
      const bottom = entry.y + size;
      const corner = options.ghost ? 0 : radius * 0.55;
      if (entry.exposed.top) segments.get('top')!.push([
        left + (entry.exposed.left ? corner : -gap), top,
        right + (entry.exposed.right ? -corner : gap), top,
      ]);
      if (entry.exposed.right) segments.get('right')!.push([
        right, top + (entry.exposed.top ? corner : -gap),
        right, bottom + (entry.exposed.bottom ? -corner : gap),
      ]);
      if (entry.exposed.bottom) segments.get('bottom')!.push([
        right + (entry.exposed.right ? -corner : gap), bottom,
        left + (entry.exposed.left ? corner : -gap), bottom,
      ]);
      if (entry.exposed.left) segments.get('left')!.push([
        left, bottom + (entry.exposed.bottom ? -corner : gap),
        left, top + (entry.exposed.top ? corner : -gap),
      ]);
    }

    if (options.ghost) {
      this.strokeSegments(graphics, [...segments.values()].flat(), material.innerEdge,
        Math.min(CELL_STYLE.ghostStrokeAlpha, alpha), CELL_STYLE.ghostStrokeWidth);
      this.strokeSegments(
        graphics,
        seamSegments,
        material.innerEdge,
        Math.min(CELL_STYLE.ghostSeamAlpha, alpha),
        CELL_STYLE.ghostSeamWidth,
      );
    } else {
      this.strokeSegments(
        graphics,
        seamSegments,
        material.edge,
        Math.min(CELL_STYLE.seamGrooveAlpha, alpha),
        seamGrooveWidth,
      );
      this.strokeSegments(
        graphics,
        seamSegments.map(([startX, startY, endX, endY]) => (
          startX === endX
            ? [startX + seamLipOffset, startY, endX + seamLipOffset, endY] as const
            : [startX, startY + seamLipOffset, endX, endY + seamLipOffset] as const
        )),
        material.innerEdge,
        Math.min(CELL_STYLE.seamLipAlpha, alpha),
        seamLipWidth,
      );
      if (options.active) {
        this.strokeSegments(graphics, [...segments.values()].flat(), material.innerEdge, Math.min(1, alpha), borderWidth);
        return;
      }
      this.strokeSegments(graphics, [...segments.get('top')!, ...segments.get('left')!], material.innerEdge,
        Math.min(CELL_STYLE.reliefSignalAlpha, alpha), borderWidth);
      this.strokeSegments(graphics, [...segments.get('bottom')!, ...segments.get('right')!], material.edge,
        Math.min(CELL_STYLE.reliefDarkAlpha, alpha), borderWidth);
    }
  }

  private textureForBedrock(): Texture | null {
    if (shelfTexture && !shelfTexture.destroyed) return shelfTexture;
    if (this.bedrockTextureUnavailable || typeof document === 'undefined') return null;
    const resolution = 56;
    const canvas = document.createElement('canvas');
    canvas.width = resolution * BOARD_WIDTH;
    canvas.height = resolution * VISIBLE_HEIGHT;
    const context = canvas.getContext('2d');
    if (!context) {
      this.bedrockTextureUnavailable = true;
      return null;
    }
    const image = context.createImageData(canvas.width, canvas.height);
    image.data.set(buildBedrockTexturePixels(canvas.width, canvas.height));
    context.putImageData(image, 0, 0);
    shelfTexture = Texture.from(canvas, true);
    shelfTexture.label = 'basalt-shelf';
    return shelfTexture;
  }

  /** Draws one flat-contact cavern wall with a continuous procedural rock face. */
  private drawBedrockBody(
    graphics: Graphics,
    cells: readonly { cell: Cell; x: number; y: number }[],
    size: number,
    material: PieceMaterial,
    alpha: number,
  ): void {
    const ordered = [...cells].sort((first, second) => (
      first.cell.y - second.cell.y || first.cell.x - second.cell.x
    ));
    const first = ordered[0];
    if (!first) return;
    const minCellX = Math.min(...ordered.map(({ cell }) => cell.x));
    const maxCellX = Math.max(...ordered.map(({ cell }) => cell.x));
    const minCellY = Math.min(...ordered.map(({ cell }) => cell.y));
    const maxCellY = Math.max(...ordered.map(({ cell }) => cell.y));
    const rectangular = ordered.length === (maxCellX - minCellX + 1) * (maxCellY - minCellY + 1);
    if (!rectangular) {
      this.drawStoneBodies(graphics, ordered, size, material, alpha, true);
      return;
    }

    const left = Math.min(...ordered.map(({ x }) => x));
    const top = Math.min(...ordered.map(({ y }) => y));
    const right = Math.max(...ordered.map(({ x }) => x + size));
    const bottom = Math.max(...ordered.map(({ y }) => y + size));
    const width = right - left;
    const height = bottom - top;
    const bedrockTexture = this.textureForBedrock();
    const matrix = shelfTransforms[maxCellY - minCellY];
    graphics
      .rect(left, top, width, height)
      .fill(bedrockTexture
        ? { texture: bedrockTexture, textureSpace: 'local', matrix, alpha }
        : { fill: this.gradientFor(material), alpha });

    graphics
      .poly(buildRockLip(left, top, width, size).flatMap(([x, y]) => [x, y]))
      .fill({ color: material.innerEdge, alpha: Math.min(alpha, alpha * 0.28) });

    this.strokeSegments(
      graphics,
      [[left, top, right, top]],
      material.innerEdge,
      Math.min(0.38, alpha * 0.38),
      Math.max(1, size * 0.04),
    );
  }

  /** Draws each falling rock at full cell size; adjacent event cells meet without a gap. */
  private drawStoneBodies(
    graphics: Graphics,
    cells: readonly { cell: Cell; x: number; y: number }[],
    size: number,
    material: PieceMaterial,
    alpha: number,
    compacted = false,
  ): void {
    const ordered = [...cells].sort((first, second) => (
      first.cell.y - second.cell.y || first.cell.x - second.cell.x
    ));
    const bottom = ordered.at(-1)?.cell.y ?? 0;
    for (const entry of ordered) {
      const { x, y } = entry;
      // The lower stone enters first. Select the face relative to that stone,
      // never from the absolute board row, which changes on every descent.
      const upper = (bottom - entry.cell.y) % 2 === 1;
      const flip = (entry.cell.x + Number(upper)) % 2;
      const skew = (entry.cell.x % 3) * .057;
      const plane = (color: number, strength: number, ...points: number[]) => {
        for (let i = 0; i < points.length; i += 2) {
          points[i] = x + (flip ? 1 - points[i]! : points[i]!) * size;
          points[i + 1] = y + points[i + 1]! * size;
        }
        graphics.poly(points).fill({ color, alpha: alpha * strength });
      };
      // The profile touches all four walls without a square matte around the
      // chipped corners. Top and bottom share a contact span on a double fall.
      plane(0x1c263d, 1, 0, .21, .15, 0, .74, 0, 1, .16,
        1, .71, .81, 1, .23, 1, 0, .83);
      plane(material.fillEnd, 1, .025, .26, .16, .05, .72, .02, .96, .18, .98, .63,
        .8, .94, .27, .97, .04, .81);
      plane(0x405371, .95, .05, .66, .38, .76, .84, .58, .94, .21, 1, .63,
        .8, .94, .27, .97, .04, .81);
      plane(material.fillStart, 1, .02, .26, .18, .06, .72, .02, .86, .24,
        .72, .59, .29, .73, .13, .62);
      plane(material.innerEdge, .94, .02, .26, .18, .06, .72, .02, .83, .13,
        .33 + skew, .16, .16, .36, .13, .62);
      plane(0x607493, .86, .32, .61, .5, .42, .82, .28, .72, .59, .29, .73, .13, .62);
      if (upper) {
        plane(material.edge, .93, .82, .23, .63, .44, .41, .51,
          .34 - skew, .81, .35, .5, .62, .38);
        if (!compacted) {
          plane(0xf9a963, 1, .71, .33, .58, .43, .4, .5, .44, .45);
          plane(0xffdaa1, 1, .37, .54, .41, .51, .34, .67);
        }
      } else {
        plane(material.edge, .92, .38 + skew, .05, .48 + skew, .05,
          .34, .33, .41, .47, .12, .61, .32, .44, .26, .32);
        if (!compacted) {
          plane(0xe89f61, .96, .39 + skew, .11, .43 + skew, .1, .32, .29, .3, .31);
          plane(0xffdda0, 1, .55, .55, .64, .42, .77, .39, .68, .49);
        }
      }
    }
  }

  private strokeSegments(
    graphics: Graphics,
    segments: ReadonlyArray<readonly [number, number, number, number]>,
    color: number,
    alpha: number,
    width: number,
  ): void {
    if (!segments.length || alpha <= 0) return;
    for (const [startX, startY, endX, endY] of segments) {
      graphics.moveTo(startX, startY).lineTo(endX, endY);
    }
    graphics.stroke({ color, alpha, width });
  }

  private drawSurvivalPressureEffects(
    graphics: Graphics,
    state: GameState,
    layout: BoardLayout,
  ): void {
    if (state.mode !== 'race') return;

    const warningColor = 0xffbd72;
    const pulseWave = this.options.reducedMotion
      ? 1
      : 0.5 + 0.5 * Math.sin((this.mutationClockMs / 800) * Math.PI * 2);
    // The arrow itself is the complete warning. Compress its bright endpoint into a
    // short pulse without tinting the board, source column, pieces, Ghost, or wall.
    const warningFlash = this.options.reducedMotion ? 1 : pulseWave ** 4;
    for (const column of state.survivalDebrisWarningColumns) {
      const centerX = layout.x + (column + 0.5) * layout.cell;
      const top = layout.y + Math.max(2, layout.cell * 0.08);
      const markerWidth = layout.cell * 0.29;
      const markerBottom = top + layout.cell * 0.92;
      this.strokeSegments(graphics, [
        [centerX, top, centerX, markerBottom],
        [centerX - markerWidth, markerBottom - markerWidth, centerX, markerBottom],
        [centerX, markerBottom, centerX + markerWidth, markerBottom - markerWidth],
      ], warningColor, this.options.reducedMotion ? 0.98 : 0.61 + warningFlash * 0.39,
      Math.max(2, layout.cell * 0.10));
    }

    for (const cue of this.survivalStoneCues) {
      const progress = Math.min(1, cue.elapsed / cue.duration);
      const eased = easeOutCubic(progress);
      const alpha = this.options.reducedMotion ? Math.max(0, 0.5 * (1 - progress)) : Math.max(0, 1 - eased);
      if (cue.kind === 'spawn') {
        if (this.options.reducedMotion) continue;
        const columns = [...new Set(cue.cells.map((cell) => cell.x))];
        for (const column of columns) {
          const centerX = layout.x + (column + 0.5) * layout.cell;
          const tail = layout.cell * (0.24 + (1 - progress) * 0.25);
          this.strokeSegments(graphics, [
            [centerX - layout.cell * 0.19, layout.y + layout.cell * 0.04, centerX - layout.cell * 0.19, layout.y + tail],
            [centerX, layout.y + layout.cell * 0.02, centerX, layout.y + tail * 0.72],
            [centerX + layout.cell * 0.19, layout.y + layout.cell * 0.08, centerX + layout.cell * 0.19, layout.y + tail * 0.88],
          ], SURVIVAL_STONE_MATERIAL.innerEdge, alpha * 0.36, Math.max(0.9, layout.cell * 0.032));
        }
        continue;
      }

      const bottomCells = cue.cells.filter((cell) => (
        !cue.cells.some((candidate) => candidate.x === cell.x && candidate.y === cell.y + 1)
      ));
      for (const cell of bottomCells) {
        const visibleY = cell.y - VISIBLE_START_ROW;
        if (visibleY < 0 || visibleY >= VISIBLE_HEIGHT) continue;
        const centerX = layout.x + (cell.x + 0.5) * layout.cell;
        const contactY = Math.min(
          layout.y + layout.height - Math.max(1, layout.cell * 0.04),
          layout.y + (visibleY + 1) * layout.cell,
        );
        const spread = layout.cell * (this.options.reducedMotion ? 0.32 : 0.18 + eased * 0.29);
        this.strokeSegments(graphics, [
          [centerX - spread, contactY, centerX - layout.cell * 0.06, contactY],
          [centerX + layout.cell * 0.06, contactY, centerX + spread, contactY],
        ], SURVIVAL_STONE_MATERIAL.innerEdge, alpha * 0.74, Math.max(1.1, layout.cell * 0.055));
        if (!this.options.reducedMotion) {
          // Chips leave the outside corners, arc under gravity, and disappear
          // at contact. Skip any chip that would leave the playfield.
          for (const side of [-1, 1]) {
            // A short fork of amber light appears between the stone and the
            // first flying chips. It recedes into the contact edge by 150 ms.
            const flash = Math.max(0, 1 - progress / .44);
            const base = centerX + side * layout.cell * .24;
            const reachX = side * layout.cell * (.52 + .24 * eased);
            const reachY = layout.cell * flash * (side > 0 ? .76 : .62);
            const tip = base + reachX;
            if (flash > 0 && tip >= layout.x && tip <= layout.x + layout.width && contactY - reachY >= layout.y) {
              graphics.poly([
                base, contactY, base + reachX * .27, contactY - reachY,
                base + reachX * .47, contactY - reachY * .41, tip, contactY - reachY * .71,
                base + reachX * .73, contactY - reachY * .23,
                tip, contactY - reachY * .11, base + reachX * .64, contactY,
              ]).fill({ color: 0xffda8c, alpha: flash });
            }
            for (let i = 0; i < 4; i++) {
              const t = Math.min(1, progress * (1 + i * .13));
              const reach = .42 + (.52 + i * .22) * t;
              const lift = [.94, .53, .69, .26][i]! * 4 * t * (1 - t);
              const x = centerX + side * layout.cell * reach;
              const y = contactY - layout.cell * (.09 + lift);
              const r = layout.cell * (.135 - i * .016) * (1 - t * .66);
              if (x - r < layout.x || x + r > layout.x + layout.width || y - r < layout.y || t >= 1) continue;
              graphics.poly([x - r, y, x - r * .35, y - r, x + r, y - .3 * r, x + r * .52, y + r * .67])
                .fill({ color: i === 1 ? 0xffb966 : i % 2 === 0 ? 0xa2b7c8 : 0x6e7e99, alpha: 1 - t * t });
            }
            const x = centerX + side * (.28 + .58 * eased) * layout.cell;
            const r = (.08 + .23 * eased) * layout.cell;
            if (x - r >= layout.x && x + r <= layout.x + layout.width && contactY - 2 * r >= layout.y) {
              graphics.circle(x, contactY - r, r).fill({ color: 0xbac8d1, alpha: .31 * (1 - progress) });
            }
          }
        }
      }
    }

    if (this.survivalBedrockCue) {
      const cue = this.survivalBedrockCue;
      const progress = Math.min(1, cue.elapsed / cue.duration);
      const bedrockEased = easeOutCubic(progress);
      const alpha = this.options.reducedMotion ? Math.max(0, 0.46 * (1 - progress)) : Math.max(0, 1 - bedrockEased);
      const shift = this.options.reducedMotion ? 0
        : boardShiftPresentationOffset(cue.direction, cue.elapsed, cue.duration, layout.cell);
      const boundaryY = Math.max(
        layout.y + Math.max(1, layout.cell * 0.04),
        Math.min(
          layout.y + layout.height - Math.max(1, layout.cell * 0.04),
          layout.y + (VISIBLE_HEIGHT - cue.height) * layout.cell + shift,
        ),
      );
      const up = cue.direction === 'up';
      const tone = up ? 0xffbc6f : 0x86efd1;
      const inset = layout.cell * .08;
      this.strokeSegments(graphics, [[layout.x + inset, boundaryY, layout.x + layout.width - inset, boundaryY]],
        tone, alpha, Math.max(1.3, layout.cell * .08));
      if (!this.options.reducedMotion) {
        for (let i = 0; i < 7; i++) {
          const x = layout.x + (.11 + i * .13) * layout.width;
          const y = boundaryY + (up ? -1 : 1) * (.13 + bedrockEased * (.33 + i % 3 * .15)) * layout.cell;
          const r = layout.cell * (.09 - progress * .05);
          if (y - r < layout.y || y + r > layout.y + layout.height) continue;
          graphics.poly([x - r, y, x, y - r, x + r, y + .4 * r, x - r * .3, y + r])
            .fill({ color: tone, alpha: .8 * (1 - progress) });
        }
      }
    }
  }

  private drawEffects(state: GameState, layout: BoardLayout): void {
    const graphics = this.effectGraphics;
    const mutationGraphics = this.mutationGraphics;
    this.mutationMaskGraphics
      .clear()
      .rect(layout.x, layout.y, layout.width, layout.height)
      .fill({ color: 0xffffff, alpha: 1 });
    graphics.clear();
    mutationGraphics.clear();
    this.drawSurvivalPressureEffects(graphics, state, layout);
    this.drawActiveMutationAtmosphere(mutationGraphics, state, layout);
    // The value belongs above every sparkle, including the tail of a previous activation.
    const reward = this.mutationFlash?.item === 'multiplier';
    if (reward) this.drawMutationParticles(mutationGraphics, layout);
    if (this.mutationFlash) this.drawMutationActivationEffect(mutationGraphics, this.mutationFlash, layout);
    if (!reward) this.drawMutationParticles(mutationGraphics, layout);
    this.drawOrdinaryMultiLineClearCueFaces(graphics, layout);
    this.drawOrdinaryLineClearRewardTails(graphics, layout);
    this.drawClassicFeedbackCues(graphics, state, layout);

    if (this.lockPulse) {
      const progress = Math.min(1, this.lockPulse.elapsed / this.lockPulse.duration);
      this.drawLandingImprint(graphics, this.lockPulse, progress, layout);
    }
  }

  private drawPreviews(state: GameState, layout: BoardLayout): void {
    const graphics = this.previewGraphics;
    graphics.clear();
    this.previewBounds = null;
    this.previewLayerVisible = false;
    this.previewPiece = null;
    this.previewPieces = [];
    this.previewMutationItem = this.resolvePreviewMutationItem(state);
    const hostBounds = this.host?.getBoundingClientRect();
    const arena = this.host?.closest<HTMLElement>('[data-testid="game-cluster"]');
    const slotElement = arena?.querySelector<HTMLElement>('[data-testid="next-slot"]') ?? null;
    const slot = slotElement?.getBoundingClientRect();
    if (hostBounds && slot && slot.width > 0 && slot.height > 0) {
      const clippedLeft = Math.max(hostBounds.left, slot.left);
      const clippedTop = Math.max(hostBounds.top, slot.top);
      const clippedRight = Math.min(hostBounds.right, slot.right);
      const clippedBottom = Math.min(hostBounds.bottom, slot.bottom);
      if (clippedRight <= clippedLeft || clippedBottom <= clippedTop) {
        // During a route/layout transition React can keep the canonical Next slot
        // mounted while its measured rectangle misses the full-arena canvas for one
        // frame. Clearing and returning here used to freeze a blank Next instrument.
        // Repaint the current queue into the last verified rail rectangle; mode
        // switching and terminal states still clear intentionally below.
        if (this.drawPreviewsAtLastValidBounds(state)) return;
        this.drawPreviewsAtBoardFallback(state, layout);
        return;
      }
      const fallbackSlot: PreviewSlot = {
        x: clippedLeft - hostBounds.left,
        y: clippedTop - hostBounds.top,
        width: clippedRight - clippedLeft,
        height: clippedBottom - clippedTop,
        labelInset: 0,
      };
      const segmentSlots = slotElement
        ? [...slotElement.querySelectorAll<HTMLElement>('[data-preview-segment]')]
          .map((segment): PreviewSlot | null => {
            const bounds = segment.getBoundingClientRect();
            if (bounds.width <= 0 || bounds.height <= 0) return null;
            const left = Math.max(hostBounds.left, bounds.left);
            const top = Math.max(hostBounds.top, bounds.top);
            const right = Math.min(hostBounds.right, bounds.right);
            const bottom = Math.min(hostBounds.bottom, bounds.bottom);
            if (right <= left || bottom <= top) return null;
            return {
              x: left - hostBounds.left,
              y: top - hostBounds.top,
              width: right - left,
              height: bottom - top,
              labelInset: 0,
            };
          })
          .filter((segment): segment is PreviewSlot => segment !== null)
        : [];
      const previewSlots = segmentSlots.length ? segmentSlots : [fallbackSlot];
      // Endgame has one ordinary Next well, divided into two numbered rows. The DOM
      // establishes those row bounds and uses the loaded data-face numerals;
      // Pixi owns the shared well and pieces.
      const segmentedQueue = segmentSlots.length > 1;
      // A DOM-anchored gameplay preview is intentionally open space. The DOM owns
      // geometry and labels; Pixi owns only the tetromino. Fallback previews without
      // a DOM slot may still use the legacy well for isolated renderer harnesses.
      const frameless = slotElement !== null;
      const segmentInset = segmentedQueue ? 0 : 1;
      if (!frameless) {
        if (segmentedQueue) {
          this.drawPreviewBackdrop(
            fallbackSlot.x + 1,
            fallbackSlot.y + 1,
            Math.max(8, fallbackSlot.width - 2),
            Math.max(8, fallbackSlot.height - 2),
            segmentSlots.length,
          );
        } else {
          for (const previewSlot of previewSlots) {
            this.drawPreviewBackdrop(
              previewSlot.x + segmentInset,
              previewSlot.y + segmentInset,
              Math.max(8, previewSlot.width - segmentInset * 2),
              Math.max(8, previewSlot.height - segmentInset * 2),
              1,
              previewSlot.labelInset,
            );
          }
        }
      }
      if (state.status === 'ready' || state.status === 'finished' || state.status === 'game-over') {
        this.previewClearBounds = null;
        this.previewClearPiece = null;
        return;
      }
      if (this.options.modeSwitch) {
        // drawPieces clears its Graphics at the start of this same frame. Hiding the
        // preview and refusing fallback placement here prevents the old Pixi preview
        // from surviving after React removes the DOM slot for mode switching.
        this.previewClearBounds = this.lastPreviewBounds;
        this.previewClearPiece = this.lastPreviewPiece;
        return;
      }
      this.previewClearBounds = null;
      this.previewClearPiece = null;
      const previews = nextPreviewPieces(state);
      if (segmentSlots.length >= previews.length) {
        for (const [index, piece] of previews.entries()) {
          const previewSlot = segmentSlots[index];
          if (!previewSlot) continue;
          this.drawPreviewPieces(
            graphics,
            [piece],
            previewSlot.x + segmentInset,
            previewSlot.y + segmentInset,
            Math.max(8, previewSlot.width - segmentInset * 2),
            Math.max(8, previewSlot.height - segmentInset * 2),
            previewSlot.labelInset,
            index === 0 ? this.previewMutationItem : null,
          );
        }
      } else {
        this.drawPreviewPieces(
          graphics,
          previews,
          fallbackSlot.x,
          fallbackSlot.y,
          fallbackSlot.width,
          fallbackSlot.height,
          0,
          this.previewMutationItem,
        );
      }
      this.previewBounds = { x: fallbackSlot.x, y: fallbackSlot.y, width: fallbackSlot.width, height: fallbackSlot.height };
      this.previewLayerVisible = previews.length > 0;
      this.previewPieces = [...previews];
      this.previewPiece = previews[0] ?? null;
      this.lastPreviewBounds = this.previewBounds;
      this.lastPreviewPiece = this.previewPiece;
      return;
    }
    this.drawPreviewsAtBoardFallback(state, layout);
  }

  private drawPreviewsAtBoardFallback(state: GameState, layout: BoardLayout): void {
    const graphics = this.previewGraphics;
    if (state.status === 'ready' || state.status === 'finished' || state.status === 'game-over') {
      this.previewClearBounds = null;
      this.previewClearPiece = null;
      return;
    }
    if (this.options.modeSwitch) {
      // drawPieces clears its Graphics at the start of this same frame. Hiding the
      // preview and refusing fallback placement here prevents the old Pixi preview
      // from surviving after React removes the DOM slot for mode switching.
      this.previewClearBounds = this.lastPreviewBounds;
      this.previewClearPiece = this.lastPreviewPiece;
      return;
    }
    this.previewClearBounds = null;
    this.previewClearPiece = null;
    const width = this.app?.screen.width ?? 0;
    if (layout.compact) {
      const topY = Math.max(7, layout.y - Math.min(92, layout.cell * 4.7));
      this.previewBounds = { x: layout.x, y: topY, width: layout.cell * 5, height: Math.max(42, layout.cell * 4) };
      const previews = nextPreviewPieces(state);
      this.drawPreviewPieces(
        graphics,
        previews,
        this.previewBounds.x,
        this.previewBounds.y,
        this.previewBounds.width,
        this.previewBounds.height,
        0,
        this.previewMutationItem,
      );
      this.previewLayerVisible = previews.length > 0;
      this.previewPieces = [...previews];
      this.previewPiece = previews[0] ?? null;
      this.lastPreviewBounds = this.previewBounds;
      this.lastPreviewPiece = this.previewPiece;
    } else {
      const sideWidth = Math.max(92, (width - layout.width) / 2 - 22);
      const leftX = Math.max(12, layout.x - sideWidth - 14);
      const cardWidth = Math.max(78, sideWidth);
      this.previewBounds = { x: leftX, y: layout.y, width: cardWidth, height: Math.max(52, layout.cell * 4) };
      const previews = nextPreviewPieces(state);
      this.drawPreviewPieces(
        graphics,
        previews,
        this.previewBounds.x,
        this.previewBounds.y,
        this.previewBounds.width,
        this.previewBounds.height,
        0,
        this.previewMutationItem,
      );
      this.previewLayerVisible = previews.length > 0;
      this.previewPieces = [...previews];
      this.previewPiece = previews[0] ?? null;
      this.lastPreviewBounds = this.previewBounds;
      this.lastPreviewPiece = this.previewPiece;
    }
  }

  private drawPreviewsAtLastValidBounds(state: GameState): boolean {
    const bounds = this.lastPreviewBounds;
    if (
      !bounds
      || bounds.width <= 0
      || bounds.height <= 0
      || state.status === 'ready'
      || state.status === 'finished'
      || state.status === 'game-over'
      || this.options.modeSwitch
    ) return false;

    const previews = nextPreviewPieces(state);
    if (previews.length === 0) return false;
    this.previewClearBounds = null;
    this.previewClearPiece = null;
    this.drawPreviewPieces(
      this.previewGraphics,
      previews,
      bounds.x,
      bounds.y,
      bounds.width,
      bounds.height,
      0,
      this.previewMutationItem,
    );
    this.previewBounds = { ...bounds };
    this.previewLayerVisible = true;
    this.previewPieces = [...previews];
    this.previewPiece = previews[0] ?? null;
    this.lastPreviewPiece = this.previewPiece;
    return true;
  }

  private drawPreviewBackdrop(x: number, y: number, width: number, height: number, segments = 1, labelInset = 0): void {
    const palette = canvasThemePalette(this.options.visualTheme);
    const captionInset = Math.min(labelInset, Math.max(0, height - 8));
    const contentY = y + captionInset;
    const contentHeight = Math.max(8, height - captionInset);
    const radius = Math.max(6, Math.min(8, Math.min(width, contentHeight) * 0.075));
    this.boardGraphics
      .roundRect(x, contentY, width, contentHeight, radius)
      .fill({ color: palette.well, alpha: 1 })
      .stroke({ color: palette.edge, alpha: 0.86, width: 1 });

    if (segments < 2) return;
    const dividerInset = Math.max(8, Math.min(14, width * 0.08));
    for (let index = 1; index < segments; index += 1) {
      const dividerY = contentY + contentHeight * index / segments;
      this.boardGraphics
        .moveTo(x + dividerInset, dividerY)
        .lineTo(x + width - dividerInset, dividerY)
        .stroke({ color: palette.edge, alpha: 0.42, width: 1 });
    }
  }

  /**
   * A hard drop leaves at most one short trace per occupied column. This reads as
   * speed without replaying translucent copies of the complete tetromino.
   */
  private drawHardDropTraces(
    graphics: Graphics,
    trail: TrailState,
    progress: number,
    layout: BoardLayout,
    boardShiftOffsetY = 0,
  ): void {
    const material = PIECE_MATERIALS[trail.piece];
    const alpha = Math.max(0, 1 - easeOutCubic(progress));
    const topCellByColumn = new Map<number, Cell>();
    for (const cell of trail.cells) {
      const current = topCellByColumn.get(cell.x);
      if (!current || cell.y < current.y) topCellByColumn.set(cell.x, cell);
    }
    const columns = [...topCellByColumn.entries()]
      .sort(([left], [right]) => left - right)
      .slice(0, 4);
    const length = layout.cell * (0.48 + (1 - progress) * 0.16);
    const lowerGap = layout.cell * 0.12;

    for (const [column, cell] of columns) {
      const visibleY = cell.y - VISIBLE_START_ROW;
      if (visibleY < 0 || visibleY >= VISIBLE_HEIGHT) continue;
      const x = layout.x + (column + 0.5) * layout.cell;
      const bottom = layout.y + visibleY * layout.cell + boardShiftOffsetY - lowerGap;
      const top = Math.max(layout.y + layout.cell * 0.06, bottom - length);
      if (bottom <= top) continue;
      this.strokeSegments(
        graphics,
        [[x, top, x, bottom]],
        material.edge,
        alpha * 0.42,
        Math.max(1.1, layout.cell * 0.052),
      );
      this.strokeSegments(
        graphics,
        [[x, top + layout.cell * 0.08, x, bottom]],
        material.innerEdge,
        alpha * 0.62,
        Math.max(0.75, layout.cell * 0.026),
      );
    }
  }

  /** Carrier-only clear accents make the triggering cell readable before activation. */
  private drawMutationLineClearAccent(
    graphics: Graphics,
    item: 'freeze' | 'collapse',
    x: number,
    y: number,
    size: number,
    progress: number,
    cellSize: number,
    alphaScale = 1,
  ): void {
    const token = MUTATION_VFX_TOKENS[item];
    const pulse = Math.sin(Math.max(0, Math.min(1, progress)) * Math.PI);
    const alpha = Math.max(.22, pulse) * (this.options.reducedMotion ? .62 : 1) * alphaScale;
    const centerX = x + size * .5;
    const centerY = y + size * .5;
    const stroke = Math.max(1, cellSize * .045);
    if (item === 'freeze') {
      const inset = size * (.08 + progress * .22);
      graphics
        .roundRect(x + inset, y + inset, size - inset * 2, size - inset * 2, Math.max(1, cellSize * .045))
        .stroke({ color: token.palette.highlight, alpha: .86 * alpha, width: stroke });
      this.strokeSegments(graphics, [
        [x + size * .2, centerY, centerX, y + size * .2],
        [centerX, y + size * .2, x + size * .8, centerY],
      ], token.palette.primary, .64 * alpha, stroke * .72);
      return;
    }

    for (let index = 0; index < 3; index += 1) {
      const lineY = centerY - size * .22 + index * size * .22;
      const halfWidth = size * (.36 - index * .055) * (1 - progress * .24);
      this.strokeSegments(
        graphics,
        [[centerX - halfWidth, lineY, centerX + halfWidth, lineY]],
        index === 1 ? token.palette.highlight : token.palette.primary,
        (.78 - index * .12) * alpha,
        stroke,
      );
    }
  }

  /**
   * After Core collapses the board at 200 ms, unfinished captured cells continue
   * below the new board on the same 300 ms material track. No row is restarted.
   */
  private drawCommittedOrdinaryMultiLineClearBodies(
    graphics: Graphics,
    layout: BoardLayout,
  ): void {
    for (const cue of this.ordinaryMultiLineClearCues) {
      if (!cue.committed) continue;
      for (const { cell, material, rowOrder, mutationItem } of cue.cells) {
        if (cell.y < VISIBLE_START_ROW || cell.y >= VISIBLE_START_ROW + VISIBLE_HEIGHT) continue;
        const sample = classicLineClearCellSample(
          cue.elapsed,
          cell.x,
          BOARD_WIDTH,
          rowOrder,
          cue.count,
          cue.restrained,
        );
        if (sample.complete || sample.alpha <= 0.001) continue;
        const visibleCell = { x: cell.x, y: cell.y - VISIBLE_START_ROW };
        const drawOptions: GroupDrawOptions = {
          originX: layout.x,
          originY: layout.y,
          unit: layout.cell,
          scale: sample.scale,
        };
        if (mutationItem) {
          this.drawMutationPieceMaterial(
            graphics,
            [visibleCell],
            material,
            mutationItem,
            sample.alpha,
            'clear',
            drawOptions,
          );
        } else {
          this.drawCellGroups(graphics, [visibleCell], material, sample.alpha, drawOptions);
        }
      }
    }
  }

  /** A low, continuous highlight follows the same sample as each material body. */
  private drawOrdinaryMultiLineClearCueFaces(graphics: Graphics, layout: BoardLayout): void {
    for (const cue of this.ordinaryMultiLineClearCues) {
      for (const { cell, material, rowOrder, mutationItem, endgameTarget } of cue.cells) {
        if (cell.y < VISIBLE_START_ROW || cell.y >= VISIBLE_START_ROW + VISIBLE_HEIGHT) continue;
        const sample = classicLineClearCellSample(
          cue.elapsed,
          cell.x,
          BOARD_WIDTH,
          rowOrder,
          cue.count,
          cue.restrained,
        );
        if (sample.complete || !sample.active || sample.highlight <= 0.001) continue;
        const pieceMaterial = mutationItem
          ? this.mutationMaterial(mutationItem)
          : this.materialFor(material);
        const inset = layout.cell * 0.075;
        const baseSize = layout.cell - inset * 2;
        const size = baseSize * sample.scale;
        const x = layout.x + (cell.x + 0.5) * layout.cell - size / 2;
        const y = layout.y + (cell.y - VISIBLE_START_ROW + 0.5) * layout.cell - size / 2;
        const committedFade = cue.committed
          ? Math.max(0, Math.min(1, (cue.elapsed - LINE_CLEAR_CORE_COMMIT_MS) / 32))
          : 0;
        const committedAttenuation = 1 - easeOutCubic(committedFade) * 0.45;
        const alpha = Math.min(0.55, sample.highlight * 0.5) * committedAttenuation;
        graphics
          .roundRect(x, y, size, size, Math.max(1, layout.cell * 0.08))
          .fill({ color: COLORS.actionInk, alpha })
          .stroke({
            color: pieceMaterial.innerEdge,
            alpha: Math.min(0.62, alpha * 1.16),
            width: Math.max(1, layout.cell * 0.042),
          });

        if (!cue.restrained && sample.pairProgress > 0) {
          const bandProgress = Math.sin(Math.min(1, sample.pairProgress) * Math.PI);
          const bandWidth = size * (0.56 - Math.min(1, sample.pairProgress) * 0.22);
          const bandHeight = Math.max(1, layout.cell * (0.035 + bandProgress * 0.018));
          graphics
            .roundRect(
              x + (size - bandWidth) / 2,
              y + (size - bandHeight) / 2,
              bandWidth,
              bandHeight,
              bandHeight / 2,
            )
            .fill({ color: pieceMaterial.innerEdge, alpha: Math.min(0.5, alpha * 1.08) });
        }

        if (cue.committed && endgameTarget) {
          const markerInset = Math.max(2, layout.cell * 0.19);
          const markerSize = Math.max(5, layout.cell * 0.36);
          const markerX = layout.x + cell.x * layout.cell + markerInset;
          const markerY = layout.y + (cell.y - VISIBLE_START_ROW) * layout.cell + markerInset;
          graphics
            .moveTo(markerX + markerSize, markerY)
            .lineTo(markerX, markerY)
            .lineTo(markerX, markerY + markerSize)
            .stroke({
              color: COLORS.target,
              alpha: 0.76 * sample.alpha * committedAttenuation,
              width: Math.max(1, layout.cell * 0.038),
            });
        }

        if (mutationItem === 'freeze' || mutationItem === 'collapse') {
          this.drawMutationLineClearAccent(
            graphics,
            mutationItem,
            x,
            y,
            size,
            sample.pairProgress,
            layout.cell,
            sample.alpha * committedAttenuation,
          );
        }
      }
    }
  }

  /**
   * A non-blocking board-local afterimage begins only after the accepted erase. Its
   * lifetime, density and intensity are pure functions of the achieved line count.
   */
  private drawOrdinaryLineClearRewardTails(graphics: Graphics, layout: BoardLayout): void {
    // An active item owns the foreground. Same-batch activations additionally mark
    // their clear cue as suppressed so the generic reward cannot reappear later.
    if (this.mutationFlash) return;
    for (const cue of this.ordinaryMultiLineClearCues) {
      if (!cue.committed || cue.rewardSuppressed) continue;
      const sample = ordinaryLineClearRewardTailSample(
        cue.elapsed,
        cue.count,
        cue.reducedMotion,
        cue.restrained,
      );
      if (!sample.active || sample.alpha <= 0.001) continue;
      const visibleRows = cue.orderedRows.filter((row) => (
        row >= VISIBLE_START_ROW && row < VISIBLE_START_ROW + VISIBLE_HEIGHT
      ));
      const layerCount = sample.layerCount;
      for (let rowOrder = 0; rowOrder < visibleRows.length; rowOrder += 1) {
        const row = visibleRows[rowOrder]!;
        const rowCenterY = layout.y + (row - VISIBLE_START_ROW + 0.5) * layout.cell;
        for (let layer = 0; layer < layerCount; layer += 1) {
          const lateral = layerCount <= 1 ? 0 : layer / (layerCount - 1) - 0.5;
          const direction = (rowOrder + layer) % 2 === 0 ? 1 : -1;
          const fixedX = layout.x + layout.width * 0.5
            + lateral * layout.cell * (1.3 + cue.count * 0.18);
          const driftX = cue.restrained
            ? 0
            : direction * sample.travel * layout.cell * (0.035 + layer * 0.012);
          const liftY = sample.travel * layout.cell * (0.12 + layer * 0.025);
          const x = fixedX + driftX;
          const y = rowCenterY - liftY;
          const radius = layout.cell * (0.052 + cue.count * 0.007 + layer * 0.0025);
          const layerAlpha = sample.alpha * (0.58 + layer / Math.max(1, layerCount - 1) * 0.18);
          graphics.poly([
            x, y - radius,
            x + radius * 0.72, y,
            x, y + radius,
            x - radius * 0.72, y,
          ]).fill({ color: COLORS.action, alpha: Math.min(0.62, layerAlpha) });
          graphics
            .circle(x, y, radius * (1.75 + cue.count * 0.08))
            .stroke({
              color: COLORS.actionInk,
              alpha: Math.min(0.44, layerAlpha * 0.66),
              width: Math.max(0.8, layout.cell * 0.026),
            });
        }
      }
    }
  }

  private enqueueOrdinaryMultiLineClearCue(
    rows: readonly number[],
    state: GameState | undefined,
    rewardSuppressed: boolean,
  ): void {
    if (!state || !Array.isArray(state.board)) return;
    const orderedRows = orderedLineClearRows(rows);
    const count = orderedRows.length;
    if (count < 1 || count > 4) return;
    const typedCount = count as 1 | 2 | 3 | 4;
    const duplicate = this.ordinaryMultiLineClearCues.some((cue) => (
      !cue.committed
      && cue.count === typedCount
      && cue.orderedRows.every((row, rowOrder) => row === orderedRows[rowOrder])
    ));
    if (duplicate) return;

    const mutationItemByCell = new Map<string, MutationItem>();
    for (const carrier of state.mutationCarriers ?? []) {
      for (const cell of carrier.cells) {
        mutationItemByCell.set(`${cell.x},${cell.y}`, carrier.item);
      }
    }
    const endgameTargetCells = new Set(
      (state.endgameTargetCells ?? []).map((cell) => `${cell.x},${cell.y}`),
    );
    const cells: OrdinaryMultiLineClearCueCell[] = [];
    for (let rowOrder = 0; rowOrder < orderedRows.length; rowOrder += 1) {
      const row = orderedRows[rowOrder]!;
      for (let x = 0; x < BOARD_WIDTH; x += 1) {
        const material = state.board[row]?.[x];
        if (!material || material === ANCHOR_CELL || material === BEDROCK_CELL) continue;
        cells.push({
          cell: { x, y: row },
          material,
          rowOrder,
          mutationItem: mutationItemByCell.get(`${x},${row}`) ?? null,
          endgameTarget: endgameTargetCells.has(`${x},${row}`),
        });
      }
    }
    if (cells.length === 0) return;
    this.ordinaryMultiLineClearCues.push({
      count: typedCount,
      orderedRows,
      cells,
      elapsed: 0,
      duration: rewardSuppressed
        ? CLASSIC_LINE_CLEAR_SEQUENCE_MS
        : lineClearVisualDurationMs(typedCount, this.options.reducedMotion),
      reducedMotion: this.options.reducedMotion,
      restrained: this.options.reducedMotion || state.mode === 'endgame',
      rewardSuppressed,
      committed: false,
      fresh: true,
    });
    if (this.ordinaryMultiLineClearCues.length > ORDINARY_LINE_CLEAR_TAIL_LIMIT) {
      this.ordinaryMultiLineClearCues.splice(
        0,
        this.ordinaryMultiLineClearCues.length - ORDINARY_LINE_CLEAR_TAIL_LIMIT,
      );
    }
  }

  private commitOrdinaryMultiLineClearCue(
    rows: readonly number[],
    rewardSuppressed: boolean,
  ): void {
    const orderedRows = orderedLineClearRows(rows);
    for (let index = this.ordinaryMultiLineClearCues.length - 1; index >= 0; index -= 1) {
      const cue = this.ordinaryMultiLineClearCues[index]!;
      if (
        !cue.committed
        && cue.count === orderedRows.length
        && cue.orderedRows.every((row, rowOrder) => row === orderedRows[rowOrder])
      ) {
        cue.committed = true;
        if (rewardSuppressed) {
          cue.rewardSuppressed = true;
          cue.duration = CLASSIC_LINE_CLEAR_SEQUENCE_MS;
        }
        return;
      }
    }
  }

  /** A six-tick support imprint replaces the old broad landing bracket. */
  private drawLandingImprint(
    graphics: Graphics,
    imprint: LockPulse,
    progress: number,
    layout: BoardLayout,
  ): void {
    const material = PIECE_MATERIALS[imprint.piece];
    const eased = easeOutCubic(progress);
    const alpha = Math.max(0, 1 - progress) * imprint.strength;
    const halfSpan = layout.cell * (
      this.options.reducedMotion ? 0.24 : 0.16 + eased * 0.08
    );
    for (const cell of imprint.cells) {
      const visibleY = cell.y - VISIBLE_START_ROW;
      if (visibleY < 0 || visibleY >= VISIBLE_HEIGHT) continue;
      const centerX = layout.x + (cell.x + 0.5) * layout.cell;
      const y = Math.min(
        layout.y + layout.height - Math.max(1, layout.cell * 0.05),
        layout.y + (visibleY + 1) * layout.cell - layout.cell * 0.1,
      );
      graphics
        .roundRect(
          centerX - halfSpan,
          y - layout.cell * 0.045,
          halfSpan * 2,
          layout.cell * 0.09,
          Math.max(1, layout.cell * 0.035),
        )
        .fill({
          color: material.innerEdge,
          alpha: Math.min(CELL_STYLE.landingImprintFillAlpha, alpha * CELL_STYLE.landingImprintFillAlpha),
        });
      this.strokeSegments(
        graphics,
        [[centerX - halfSpan, y, centerX + halfSpan, y]],
        material.edge,
        alpha * 0.58,
        Math.max(1.15, layout.cell * 0.06),
      );
      this.strokeSegments(
        graphics,
        [[centerX - halfSpan * 0.72, y - layout.cell * 0.025, centerX + halfSpan * 0.72, y - layout.cell * 0.025]],
        material.innerEdge,
        alpha * 0.76,
        Math.max(0.75, layout.cell * 0.028),
      );
    }
  }

  private drawClassicFeedbackCues(
    graphics: Graphics,
    state: GameState,
    layout: BoardLayout,
  ): void {
    if (state.mode !== 'marathon' || this.classicFeedbackCues.length === 0) return;
    const stroke = Math.max(1.2, layout.cell * 0.055);

    for (const cue of this.classicFeedbackCues) {
      const progress = Math.min(1, Math.max(0, cue.elapsed / cue.duration));
      const eased = easeOutCubic(progress);
      const alpha = Math.max(0, 1 - eased);
      if (alpha <= 0) continue;

      if (cue.kind === 'combo') {
        const marks = Math.min(3, Math.max(1, cue.combo - 1));
        for (const row of cue.rows) {
          if (row < VISIBLE_START_ROW || row >= VISIBLE_START_ROW + VISIBLE_HEIGHT) continue;
          const centerY = layout.y + (row - VISIBLE_START_ROW + 0.5) * layout.cell;
          for (let mark = 0; mark < marks; mark += 1) {
            const inset = layout.cell * (
              0.24 + mark * 0.16 + (this.options.reducedMotion ? 0 : (1 - eased) * 0.16)
            );
            const arm = layout.cell * 0.16;
            const halfHeight = layout.cell * (0.17 + mark * 0.035);
            const leftX = layout.x + inset;
            const rightX = layout.x + layout.width - inset;
            this.strokeSegments(graphics, [
              [leftX + arm, centerY - halfHeight, leftX, centerY - halfHeight],
              [leftX, centerY - halfHeight, leftX, centerY + halfHeight],
              [leftX, centerY + halfHeight, leftX + arm, centerY + halfHeight],
              [rightX - arm, centerY - halfHeight, rightX, centerY - halfHeight],
              [rightX, centerY - halfHeight, rightX, centerY + halfHeight],
              [rightX, centerY + halfHeight, rightX - arm, centerY + halfHeight],
            ], COLORS.classic, alpha * (0.82 - mark * 0.14), Math.max(1, stroke * 0.82));
          }
        }
        continue;
      }

      if (cue.kind === 'speed-up') {
        const travel = this.options.reducedMotion ? 0 : eased * layout.cell * 2.8;
        const baseY = layout.y + layout.cell * 1.25 + travel;
        const leftX = layout.x + layout.cell * 0.42;
        const rightX = layout.x + layout.width - layout.cell * 0.42;
        const tickWidth = layout.cell * 0.16;
        const tickHeight = layout.cell * 0.22;
        const repetitions = this.options.reducedMotion ? 1 : 3;
        for (let tick = 0; tick < repetitions; tick += 1) {
          const y = Math.min(
            layout.y + layout.height - tickHeight - stroke,
            baseY + tick * layout.cell * 0.58,
          );
          this.strokeSegments(graphics, [
            [leftX - tickWidth, y - tickHeight, leftX, y],
            [leftX, y, leftX + tickWidth, y - tickHeight],
            [rightX - tickWidth, y - tickHeight, rightX, y],
            [rightX, y, rightX + tickWidth, y - tickHeight],
          ], COLORS.classic, alpha * (0.84 - tick * 0.14), stroke);
        }
        continue;
      }

      const travel = this.options.reducedMotion ? 0 : (1 - eased) * layout.cell * 0.5;
      const left = layout.x + layout.cell * 3 - travel;
      const right = layout.x + layout.cell * 7 + travel;
      const top = layout.y + layout.cell * 0.45;
      const bottom = layout.y + layout.cell * 3.15 + travel * 0.45;
      const arm = layout.cell * 0.46;
      this.strokeSegments(graphics, [
        [left, top + arm, left, top],
        [left, top, left + arm, top],
        [right - arm, top, right, top],
        [right, top, right, top + arm],
        [left, bottom - arm, left, bottom],
        [left, bottom, left + arm, bottom],
        [right - arm, bottom, right, bottom],
        [right, bottom, right, bottom - arm],
      ], COLORS.danger, alpha * 0.9, Math.max(1.4, stroke * 1.08));
    }
  }

  private resolvePreviewMutationItem(state: GameState): MutationItem | null {
    const hasActive = state.active !== null;
    const unchanged = this.previewMutationQueueRef === state.queue
      && this.previewMutationRandomizerRef === state.mutationRandomizer
      && this.previewMutationPieceCount === state.pieceCount
      && this.previewMutationMode === state.mode
      && this.previewMutationHasActive === hasActive;
    if (unchanged) return this.previewMutationItem;
    this.previewMutationQueueRef = state.queue;
    this.previewMutationRandomizerRef = state.mutationRandomizer;
    this.previewMutationPieceCount = state.pieceCount;
    this.previewMutationMode = state.mode;
    this.previewMutationHasActive = hasActive;
    return state.mode === 'sprint' ? nextMutationPreviewItem(state) : null;
  }

  /** Persistent, low-obstruction board treatment makes every ten-second state legible. */
  private drawActiveMutationAtmosphere(graphics: Graphics, state: GameState, layout: BoardLayout): void {
    if (state.mode !== 'sprint') return;
    const fallback: TimedMutationItem[] = [];
    if (state.mutationFreezeTicks > 0) fallback.push('freeze');
    if (state.mutationCollapsePiecesRemaining > 0 || state.mutationCollapseLandingLatched) fallback.push('collapse');
    if (state.mutationMultiplierTicks > 0) fallback.push('multiplier');

    const fields = this.mutationFields.size
      ? [...this.mutationFields.values()]
      : fallback.map((item) => ({ item, stage: 'active' as const, elapsed: 0 }));
    for (const field of fields) {
      const token = MUTATION_VFX_TOKENS[field.item];
      const alpha = this.mutationFieldOpacity(field);
      if (alpha <= 0) continue;
      const phaseDuration = field.item === 'collapse'
        ? 560
        : field.item === 'multiplier'
          ? 4_800
          : token.animation.pulseMs;
      const phase = this.options.reducedMotion ? 0 : (this.mutationClockMs % phaseDuration) / phaseDuration;
      if (field.item === 'freeze') this.drawFreezeAtmosphere(graphics, layout, phase, alpha);
      else if (field.item === 'collapse') continue;
      else this.drawMultiplierAtmosphere(
        graphics,
        layout,
        phase,
        alpha,
        state.mutationMultiplierFactor === 4 ? 4 : 2,
      );
    }
  }

  private mutationFieldOpacity(field: MutationField): number {
    const timing = MUTATION_VFX_TOKENS[field.item].animation;
    if (this.options.reducedMotion || field.stage === 'active') return 1;
    if (field.stage === 'enter') return mutationEase('cubicOut', field.elapsed / timing.enterMs);
    return 1 - mutationEase('cubicIn', field.elapsed / timing.exitMs);
  }

  private drawFreezeAtmosphere(graphics: Graphics, layout: BoardLayout, phase: number, opacity: number): void {
    const token = MUTATION_VFX_TOKENS.freeze;
    const inset = Math.max(1.5, layout.cell * 0.08);
    const pulse = this.options.reducedMotion ? 1 : 0.88 + Math.sin(phase * Math.PI * 2) * 0.1;
    const fieldDepth = Math.min(layout.height * 0.62, layout.cell * 12.4);
    // A single alpha gradient produces a continuous cold front. Discrete strips,
    // even when overlapped, quantise into scan lines after canvas scaling.
    graphics
      .rect(layout.x + inset, layout.y + inset, layout.width - inset * 2, fieldDepth)
      .fill({ fill: this.freezeAtmosphereFill(), alpha: pulse * opacity });
    const shardSize = Math.max(3, layout.cell * 0.17);
    for (const [xFactor, yFactor, scale] of [
      [.08, .08, .72], [.27, .14, .48], [.53, .1, .56], [.72, .2, .66], [.92, .12, .42], [.16, .35, .38], [.83, .44, .5],
    ] as const) {
      const drift = this.options.reducedMotion ? 0 : ((phase + xFactor) % 1) * layout.cell * .36;
      this.drawMutationDiamond(
        graphics,
        layout.x + layout.width * xFactor,
        layout.y + fieldDepth * yFactor + drift,
        shardSize * scale * .45,
        shardSize * scale,
        token.palette.highlight,
        0.54 * pulse * opacity,
      );
    }
  }

  private freezeAtmosphereFill(): FillGradient {
    if (frostFill) return frostFill;
    const token = MUTATION_VFX_TOKENS.freeze;
    const withAlpha = (color: number, alpha: number): string => {
      const rgb = color.toString(16).padStart(6, '0');
      const channel = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
        .toString(16)
        .padStart(2, '0');
      return `#${rgb}${channel}`;
    };
    frostFill = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
      textureSpace: 'local',
      colorStops: [
        { offset: 0, color: withAlpha(token.palette.highlight, token.shader.fieldAlpha * .86) },
        { offset: .22, color: withAlpha(token.palette.primary, token.shader.fieldAlpha * .68) },
        { offset: .58, color: withAlpha(token.palette.primary, token.shader.fieldAlpha * .22) },
        { offset: 1, color: withAlpha(token.palette.primary, 0) },
      ],
    });
    return frostFill;
  }

  /**
   * Supergravity keeps two quiet, cell-shaped afterimages behind the airborne piece.
   * The cue follows every moving cell, is clipped to the well, and disappears at lock;
   * reduced motion omits it entirely instead of leaving a static landing mark.
   */
  private drawSupergravityPieceTrail(
    graphics: Graphics,
    cells: readonly Cell[],
    layout: BoardLayout,
    offsetX = 0,
    offsetY = 0,
  ): void {
    if (cells.length === 0 || this.options.reducedMotion) return;
    const token = MUTATION_VFX_TOKENS.collapse;
    const wellLeft = layout.x;
    const wellTop = layout.y;
    const wellRight = layout.x + layout.width;
    const wellBottom = layout.y + layout.height;
    const inset = Math.max(1, layout.cell * .075);
    const phase = (this.mutationClockMs % 360) / 360;

    for (const cell of cells) {
      const baseX = layout.x + cell.x * layout.cell + offsetX + inset;
      const baseY = layout.y + cell.y * layout.cell + offsetY + inset;
      const width = layout.cell - inset * 2;
      const height = layout.cell - inset * 2;
      for (let layer = 0; layer < 2; layer += 1) {
        const distance = layout.cell * (.27 + layer * .36 + Math.sin(phase * Math.PI * 2) * .045);
        const rawTop = baseY - distance;
        const left = Math.max(wellLeft, baseX);
        const right = Math.min(wellRight, baseX + width);
        const top = Math.max(wellTop, rawTop);
        const bottom = Math.min(wellBottom, rawTop + height);
        if (right <= left || bottom <= top) continue;
        graphics
          .roundRect(left, top, right - left, bottom - top, Math.max(1, layout.cell * .08))
          .fill({
            color: layer === 0 ? token.palette.highlight : token.palette.primary,
            alpha: layer === 0 ? .24 : .13,
          });
      }
    }
  }

  private drawMultiplierAtmosphere(
    graphics: Graphics,
    layout: BoardLayout,
    phase: number,
    opacity: number,
    factor: 2 | 4,
  ): void {
    const token = MUTATION_VFX_TOKENS.multiplier;
    const glintCount = factor === 4 ? 10 : 7;
    const fieldDepth = Math.min(layout.height * .34, layout.cell * 6.8);
    // Independent double-layer glints keep Double readable without turning the
    // board into rain or hanging markers. Detached diamond dust has no circular
    // backing, stem, tail, or shared pulse. Super Double adds count and warmth,
    // while every individual mark keeps the same quiet gameplay-safe footprint.
    for (let index = 0; index < glintCount; index += 1) {
      const xFactor = (((index * 37 + 13) % 83) + 8) / 100;
      const offset = ((index * 29) % glintCount) / glintCount;
      const travel = this.options.reducedMotion ? .14 + offset * .64 : (phase + offset) % 1;
      const edgeFade = this.options.reducedMotion
        ? 1
        : Math.max(0, Math.min(1, travel / .14, (1 - travel) / .2));
      const sway = this.options.reducedMotion
        ? 0
        : Math.sin((phase + offset) * Math.PI * 2) * layout.cell * .08;
      const radius = layout.cell * (index % 4 === 0 ? .15 : .11);
      const x = layout.x + layout.width * xFactor + sway;
      const y = layout.y + layout.cell * .42 + fieldDepth * travel;
      const warmer = factor === 4 && index % 3 !== 1;
      const outerColor = warmer ? token.palette.highlight : token.palette.primary;
      const innerColor = factor === 4 && index % 2 === 0 ? token.palette.glow : token.palette.highlight;
      const alpha = (factor === 4 ? .68 : .6) * opacity * edgeFade;

      this.drawMutationStar(
        graphics,
        x,
        y,
        radius * 1.58,
        radius * .42,
        outerColor,
        alpha * .22,
      );
      this.drawMutationStar(
        graphics,
        x,
        y,
        radius,
        radius * .25,
        innerColor,
        alpha * .88,
      );
      const moteDirection = index % 2 === 0 ? -1 : 1;
      this.drawMutationDiamond(
        graphics,
        x + moteDirection * radius * 2.35,
        y - radius * 1.7,
        radius * .18,
        radius * .3,
        innerColor,
        alpha * .34,
      );
      this.drawMutationDiamond(
        graphics,
        x - moteDirection * radius * 1.55,
        y + radius * 1.32,
        radius * .12,
        radius * .2,
        outerColor,
        alpha * .22,
      );
    }
  }

  private drawPreviewPiece(
    graphics: Graphics,
    type: PieceType,
    centerX: number,
    centerY: number,
    unit: number,
    mutationItem: MutationItem | null,
  ): void {
    const shape = PIECE_SHAPES[type][0];
    const minX = Math.min(...shape.map((cell) => cell.x));
    const maxX = Math.max(...shape.map((cell) => cell.x));
    const minY = Math.min(...shape.map((cell) => cell.y));
    const maxY = Math.max(...shape.map((cell) => cell.y));
    const width = (maxX - minX + 1) * unit;
    const height = (maxY - minY + 1) * unit;
    const originX = centerX - width / 2 - minX * unit;
    const originY = centerY - height / 2 - minY * unit;
    const drawOptions: GroupDrawOptions = {
      originX,
      originY,
      unit,
    };
    if (mutationItem) {
      this.drawMutationPieceMaterial(
        graphics,
        shape,
        type,
        mutationItem,
        0.96,
        'next',
        drawOptions,
      );
    } else {
      this.drawCellGroups(graphics, shape, type, 0.96, drawOptions);
    }
  }

  private drawPreviewPieces(
    graphics: Graphics,
    pieces: readonly PieceType[],
    x: number,
    y: number,
    width: number,
    height: number,
    labelInset = 0,
    mutationItem: MutationItem | null = null,
  ): void {
    if (!pieces.length) return;
    const dualPreview = pieces.length > 1;
    const contentY = y + Math.min(labelInset, Math.max(0, height - 8));
    const contentHeight = Math.max(8, height - (contentY - y));
    const slotHeight = contentHeight / pieces.length;
    for (const [index, piece] of pieces.entries()) {
      const unit = this.previewUnitFor(piece, width, slotHeight, dualPreview);
      const centerY = contentY + slotHeight * (index + 0.5);
      this.drawPreviewPiece(graphics, piece, x + width / 2, centerY, unit, index === 0 ? mutationItem : null);
    }
  }

  /**
   * Fit an actual tetromino silhouette instead of capping every preview at a
   * tiny fixed cell size. The compact rail now uses most of the available slot
   * while retaining a calm margin around a long I or tall rotated footprint.
   */
  private previewUnitFor(type: PieceType, width: number, height: number, dualPreview: boolean): number {
    const shape = PIECE_SHAPES[type][0];
    const spanX = Math.max(...shape.map((cell) => cell.x)) - Math.min(...shape.map((cell) => cell.x)) + 1;
    const spanY = Math.max(...shape.map((cell) => cell.y)) - Math.min(...shape.map((cell) => cell.y)) + 1;
    const horizontalAllowance = Math.max(0, width) * (dualPreview ? 0.76 : 0.84);
    const verticalAllowance = Math.max(0, height) * (dualPreview ? 0.76 : 0.82);
    const cap = dualPreview ? 28 : 36;
    return Math.max(5, Math.min(cap, horizontalAllowance / spanX, verticalAllowance / spanY));
  }

  private drawReducedMutationEndpoint(
    graphics: Graphics,
    item: MutationItem,
    centerX: number,
    centerY: number,
    size: number,
    factor: 2 | 4,
  ): void {
    const token = MUTATION_VFX_TOKENS[item];
    const stroke = Math.max(1, size * .1);
    if (item === 'freeze') {
      this.drawMutationDiamond(graphics, centerX, centerY, size * .58, size, token.palette.highlight, .44);
      this.drawMutationDiamond(graphics, centerX, centerY, size * .28, size * .52, token.palette.primary, .88);
      this.strokeSegments(graphics, [
        [centerX - size * .9, centerY, centerX + size * .9, centerY],
        [centerX, centerY - size * .9, centerX, centerY + size * .9],
      ], token.palette.highlight, .82, stroke);
      return;
    }
    if (item === 'collapse') {
      for (let index = 0; index < 3; index += 1) {
        const y = centerY - size * .42 + index * size * .34;
        const halfWidth = size * (.72 - index * .14);
        this.strokeSegments(
          graphics,
          [[centerX - halfWidth, y, centerX + halfWidth, y]],
          index === 1 ? token.palette.highlight : token.palette.primary,
          .88 - index * .14,
          stroke,
        );
      }
      this.strokeSegments(graphics, [
        [centerX, centerY + size * .28, centerX, centerY + size * .94],
      ], token.palette.highlight, .74, stroke * .72);
      return;
    }
    if (item === 'bomb') {
      graphics
        .circle(centerX, centerY, size * .34)
        .fill({ color: token.palette.primary, alpha: .74 })
        .circle(centerX, centerY, size * .72)
        .stroke({ color: token.palette.highlight, alpha: .92, width: stroke * 1.22 })
        .circle(centerX, centerY, size)
        .stroke({ color: token.palette.primary, alpha: .56, width: stroke });
      this.strokeSegments(graphics, [
        [centerX - size * .94, centerY - size * .42, centerX - size * .58, centerY - size * .26],
        [centerX + size * .58, centerY + size * .28, centerX + size * .96, centerY + size * .48],
        [centerX + size * .18, centerY - size * .72, centerX + size * .42, centerY - size * 1.08],
      ], token.palette.highlight, .84, stroke);
      return;
    }
    graphics.circle(centerX, centerY, size * 1.08).fill({ color: token.palette.primary, alpha: factor === 4 ? .28 : .18 });
    this.drawMutationStar(
      graphics,
      centerX,
      centerY,
      size * (factor === 4 ? .92 : .76),
      size * .28,
      token.palette.highlight,
      .92,
    );
    this.drawMutationMultiplierValue(
      graphics,
      centerX,
      centerY + size * .82,
      size * .56,
      factor,
      token.palette.highlight,
      1,
    );
  }

  private drawMutationSnowflake(
    graphics: Graphics,
    centerX: number,
    centerY: number,
    radius: number,
    color: number,
    alpha: number,
    rotation = 0,
  ): void {
    const segments: Array<readonly [number, number, number, number]> = [];
    const branchRadius = radius * .26;
    for (let axis = 0; axis < 3; axis += 1) {
      const angle = rotation + axis * Math.PI / 3;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      segments.push([
        centerX - dx * radius,
        centerY - dy * radius,
        centerX + dx * radius,
        centerY + dy * radius,
      ]);
      for (const direction of [-1, 1] as const) {
        const branchX = centerX + dx * radius * .62 * direction;
        const branchY = centerY + dy * radius * .62 * direction;
        const branchAngle = angle + (direction < 0 ? Math.PI : 0);
        for (const branchTurn of [-.62, .62] as const) {
          segments.push([
            branchX,
            branchY,
            branchX + Math.cos(branchAngle + branchTurn) * branchRadius,
            branchY + Math.sin(branchAngle + branchTurn) * branchRadius,
          ]);
        }
      }
    }
    if (radius > 4) {
      this.strokeSegments(graphics, segments, 0x228aba, alpha * .63, Math.max(2.8, radius * .4));
    }
    this.strokeSegments(graphics, segments, color, alpha, Math.max(1.15, radius * .16));
  }

  private drawGravityFactorParticle(
    graphics: Graphics,
    centerX: number,
    centerY: number,
    radius: number,
    color: number,
    alpha: number,
    scale = 1,
  ): void {
    const r = radius * scale;
    const trail = r * 2.1;
    const x = centerX, y = centerY;
    // A tapered afterimage and a second edge keep the downward direction
    // legible even on a column full of ordinary pieces.
    graphics.poly([x - r * .8, y - trail, x + r * .8, y - trail,
      x + r, y, x, y + r * .65, x - r, y])
      .fill({ color: 0x9257f4, alpha: .48 * alpha });
    for (const offset of [-.76, 0]) {
      const top = y + r * offset;
      const lines = [
        [x - r, top, x, top + r * .62],
        [x, top + r * .62, x + r, top],
      ] as const;
      this.strokeSegments(graphics, lines, 0x49208b, alpha * .82, Math.max(2, r * .72));
      this.strokeSegments(graphics, lines, color, alpha, Math.max(1.2, r * .39));
    }
  }

  private drawMutationActivationEffect(
    graphics: Graphics,
    flash: MutationFlash,
    layout: BoardLayout,
  ): void {
    const token = MUTATION_VFX_TOKENS[flash.item];
    const cells = flash.triggerCells
      .filter((cell) => cell.y >= VISIBLE_START_ROW && cell.y < VISIBLE_START_ROW + VISIBLE_HEIGHT)
      .map((cell) => ({ x: cell.x, y: cell.y - VISIBLE_START_ROW }));
    const visibleBombBlastRows = flash.item === 'bomb' && flash.bombOutcome === 'blast'
      ? [...new Set(flash.blastRows
        .filter((row) => row >= VISIBLE_START_ROW && row < BOARD_HEIGHT))]
        .sort((left, right) => left - right)
      : [];
    if (flash.item === 'bomb' && flash.bombOutcome === 'blast' && visibleBombBlastRows.length === 0) {
      return;
    }
    const bombBlastFallbackRow = visibleBombBlastRows.length > 0
      ? visibleBombBlastRows.reduce((sum, row) => sum + row - VISIBLE_START_ROW, 0) / visibleBombBlastRows.length
      : VISIBLE_HEIGHT * 0.42;
    const minX = cells.length ? Math.min(...cells.map((cell) => cell.x)) : BOARD_WIDTH / 2 - 0.5;
    const maxX = cells.length ? Math.max(...cells.map((cell) => cell.x)) : BOARD_WIDTH / 2 - 0.5;
    const minY = cells.length ? Math.min(...cells.map((cell) => cell.y)) : bombBlastFallbackRow;
    const maxY = cells.length ? Math.max(...cells.map((cell) => cell.y)) : bombBlastFallbackRow;
    const anchorX = layout.x + (minX + maxX + 1) * layout.cell / 2;
    const anchorY = layout.y + (minY + maxY + 1) * layout.cell / 2;
    const strokeWidth = Math.max(1, layout.cell * 0.06);

    if (flash.item === 'bomb' && flash.bombOutcome === 'chain-clear') {
      this.drawMutationChainClear(graphics, flash, layout);
      return;
    }

    if (this.options.reducedMotion) {
      if (flash.item === 'freeze') {
        const sourceCells = [...cells]
          .sort((left, right) => left.y - right.y || left.x - right.x)
          .filter((cell, index, ordered) => index === 0 || cell.x !== ordered[index - 1]!.x || cell.y !== ordered[index - 1]!.y);
        if (sourceCells.length === 0) return;
        const offsets = [[-.21, -.15], [.21, -.13], [-.04, .21]] as const;
        for (let index = 0; index < 3; index += 1) {
          const cell = sourceCells[Math.floor(index * sourceCells.length / 3)]!;
          const [offsetX, offsetY] = offsets[index]!;
          this.drawMutationSnowflake(
            graphics,
            layout.x + (cell.x + .5 + offsetX) * layout.cell,
            layout.y + (cell.y + .5 + offsetY) * layout.cell,
            layout.cell * [.23, .19, .19][index]!,
            token.palette.highlight,
            .94,
            [-.2, .16, -.12][index]!,
          );
        }
        return;
      }
      if (flash.item === 'collapse') {
        const bottomByColumn = new Map<number, number>();
        for (const cell of cells) {
          if (!flash.triggerColumns.includes(cell.x)) continue;
          bottomByColumn.set(cell.x, Math.max(bottomByColumn.get(cell.x) ?? -Infinity, cell.y + 1));
        }
        const sources = [...bottomByColumn.entries()].sort(([left], [right]) => left - right);
        if (sources.length === 0) return;
        for (let index = 0; index < 3; index += 1) {
          const [column, bottom] = sources[Math.floor(index * sources.length / 3)]!;
          this.drawGravityFactorParticle(
            graphics,
            layout.x + (column + .5) * layout.cell,
            layout.y + Math.max(.34, bottom - .24 - index * .52) * layout.cell,
            layout.cell * .18,
            token.palette.highlight,
            .92,
          );
        }
        return;
      }
      this.drawReducedMutationEndpoint(
        graphics,
        flash.item,
        Math.max(layout.x + layout.cell, Math.min(layout.x + layout.width - layout.cell, anchorX)),
        Math.max(layout.y + layout.cell, Math.min(layout.y + layout.height - layout.cell * 1.32, anchorY)),
        Math.max(layout.cell * .72, layout.width * .042),
        flash.multiplierFactor,
      );
      return;
    }

    if (flash.item === 'freeze') {
      const bind = flash.timeline.sample('frost-bind');
      const release = flash.timeline.sample('shard-release');
      if (!bind.active && !release.active) return;
      const sourceCells = [...cells]
        .sort((left, right) => left.y - right.y || left.x - right.x)
        .filter((cell, index, ordered) => index === 0 || cell.x !== ordered[index - 1]!.x || cell.y !== ordered[index - 1]!.y);
      if (sourceCells.length === 0) return;
      const t = bind.progress;
      const spread = 1 - (1 - t) ** 3;
      const fade = 1 - release.progress ** 2;
      // Six crystal needles grow from each consumed square. The inner cut
      // catches the light, then draws back as the larger flakes rise.
      for (const cell of sourceCells) {
        const cx = layout.x + (cell.x + .5) * layout.cell;
        const cy = layout.y + (cell.y + .5) * layout.cell;
        for (let i = 0; i < 6; i++) {
          const angle = i * Math.PI / 3 - Math.PI / 2 + .17;
          const dx = Math.cos(angle) * layout.cell, dy = Math.sin(angle) * layout.cell;
          const length = (.82 + (i % 2) * .34) * spread;
          const half = .115 * Math.sin(t * Math.PI);
          const root = length * release.progress;
          const mid = root + (length - root) * .46;
          graphics.moveTo(cx + dx * root, cy + dy * root)
            .lineTo(cx + dx * mid - dy * half, cy + dy * mid + dx * half)
            .lineTo(cx + dx * length, cy + dy * length)
            .lineTo(cx + dx * mid + dy * half, cy + dy * mid - dx * half)
            .fill({ color: token.palette.primary, alpha: .78 * fade })
            .moveTo(cx + dx * root, cy + dy * root)
            .lineTo(cx + dx * length, cy + dy * length)
            .stroke({ color: token.palette.highlight, alpha: fade, width: Math.max(1, layout.cell * .043) });
        }
      }
      const paths = [[-1.14, -.56, .26], [-.42, -1.84, .39], [.6, -1.28, .32], [1.31, -.28, .22]] as const;
      for (const [i, [dx, dy, radius]] of paths.entries()) {
        const cell = sourceCells[Math.floor(i * sourceCells.length / paths.length)]!;
        const travel = easeOutCubic(Math.max(0, t - i * .035));
        const x = Math.max(.31, Math.min(BOARD_WIDTH - .31, cell.x + .5 + dx * travel));
        const y = cell.y + .5 + (cell.y < 2 ? -dy : dy) * travel;
        this.drawMutationSnowflake(graphics,
          layout.x + x * layout.cell, layout.y + y * layout.cell,
          layout.cell * radius * (.35 + .65 * travel),
          token.palette.highlight, fade, i * .34 + (i % 2 ? -1 : 1) * travel);
      }
      return;
    }

    if (flash.item === 'collapse') {
      const pressure = flash.timeline.sample('pressure-bind');
      const release = flash.timeline.sample('column-release');
      if (!pressure.active && !release.active) return;
      const bottomByColumn = new Map<number, number>();
      for (const cell of cells) {
        if (!flash.triggerColumns.includes(cell.x)) continue;
        bottomByColumn.set(cell.x, Math.max(bottomByColumn.get(cell.x) ?? -Infinity, cell.y + 1));
      }
      const sources = [...bottomByColumn.entries()].sort(([left], [right]) => left - right);
      if (sources.length === 0) return;
      const t = flash.elapsed / flash.duration;
      const fade = release.active ? 1 - release.progress ** 3 : 1;
      const unit = layout.cell;
      for (const [column, bottom] of sources) {
        const x = layout.x + (column + .5) * unit;
        const y = layout.y + (bottom - .1) * unit;
        const top = Math.max(layout.y, y - unit * 3.2 * (1 - t));
        for (const side of [-1, 1]) {
          const guide = x + side * unit * .39;
          const tip = Math.min(y, top + unit * (.94 + t));
          graphics.moveTo(guide, top).lineTo(guide + side * .049 * unit, tip)
            .lineTo(guide - side * .049 * unit, tip)
            .fill({ color: token.palette.glow, alpha: .71 * fade });
          if (release.active) {
            const reach = unit * (.23 + .4 * release.value);
            graphics.moveTo(x + side * reach, y - .15 * unit)
              .lineTo(x + side * .18 * unit, y)
              .stroke({ color: token.palette.highlight, alpha: fade, width: Math.max(1, unit * .055) });
          }
        }
      }
      for (let i = 0; i < 5; i++) {
        const [column, bottom] = sources[i % sources.length]!;
        const rank = Math.floor(i / sources.length);
        const travel = Math.max(0, Math.min(1, 1 - (t - rank * .042) * 1.27));
        const distance = (1.65 + rank * .27) * travel + rank * .55;
        const y = Math.max(.58, bottom - .3 - distance);
        this.drawGravityFactorParticle(graphics,
          layout.x + (column + .5) * unit, layout.y + y * unit,
          unit * (rank === 0 ? .28 : .19), token.palette.highlight,
          fade * (1 - rank * .11), .8 + t * .2);
      }
      return;
    }

    if (flash.item === 'bomb') {
      const warning = flash.timeline.sample('warning');
      const pulse = flash.timeline.sample('pulse');
      const impact = flash.timeline.sample('impact');
      const shockwave = flash.timeline.sample('shockwave');
      const rowRuns: Array<{ first: number; last: number }> = [];
      for (const row of visibleBombBlastRows) {
        const current = rowRuns.at(-1);
        if (current && row === current.last + 1) current.last = row;
        else rowRuns.push({ first: row, last: row });
      }
      const floorField = (run: { first: number; last: number }, alpha: number, lift: number, color: number): void => {
        const y = layout.y + (run.first - VISIBLE_START_ROW) * layout.cell;
        const fieldBottom = layout.y + (run.last - VISIBLE_START_ROW + 1) * layout.cell;
        // Telegraph the real affected span as two broken edges. At impact
        // the crests split away in opposite directions from the trigger.
        const unit = layout.cell;
        for (let column = 0; column < BOARD_WIDTH; column++) {
          const x = layout.x + (column + .5) * unit;
          const wave = Math.cos((x - anchorX) / unit * 1.33 + flash.elapsed * .021);
          const width = unit * (.71 + wave * .16);
          const offset = unit * (.078 + lift * (.63 + wave * .23));
          graphics.rect(x - width / 2, y + offset, width, Math.max(1, unit * (.08 + lift * .4)))
            .fill({ color, alpha });
          graphics.moveTo(x - width * .46, fieldBottom - offset)
            .lineTo(x, fieldBottom - offset - unit * .1)
            .lineTo(x + width * .46, fieldBottom - offset)
            .stroke({ color, alpha, width: Math.max(1, unit * .054) });
        }
      };
      if (warning.active) {
        const alpha = .55 + Math.sin(warning.progress * Math.PI * 3) * .28;
        for (const run of rowRuns) {
          const y = layout.y + (run.first - VISIBLE_START_ROW) * layout.cell;
          floorField(run, alpha, 0, token.palette.primary);
          for (const [xFactor, yFactor, scale] of [[.08, .6, .4], [.24, .3, .32], [.48, .52, .46], [.69, .18, .3], [.9, .42, .38]] as const) {
            this.drawMutationDiamond(
              graphics,
              layout.x + layout.width * xFactor,
              y + layout.cell * yFactor,
              layout.cell * scale * .18,
              layout.cell * scale * .46,
              token.palette.primary,
              .62 * alpha,
            );
          }
        }
      }
      if (pulse.active) {
        const alpha = Math.sin(pulse.progress * Math.PI);
        const radius = layout.cell * (1.26 - pulse.progress * .74);
        this.drawMutationStar(graphics, anchorX, anchorY, radius, radius * .31, token.palette.highlight, alpha);
        graphics
          .circle(anchorX, anchorY, radius)
          .fill({ color: token.palette.primary, alpha: .09 * alpha })
          .circle(anchorX, anchorY, radius * 1.35)
          .stroke({ color: token.palette.highlight, alpha: .55 * alpha, width: strokeWidth });
      }
      if (impact.active) {
        const alpha = 1 - impact.progress;
        for (const run of rowRuns) {
          floorField(run, .86 * alpha, .17, token.palette.primary);
          floorField(run, .59 * alpha, .38, token.palette.highlight);
        }
      }
      if (impact.active || shockwave.active) {
        const phase = impact.active ? .44 * impact.progress : .44 + shockwave.progress * .56;
        const spread = easeOutCubic(phase);
        const alpha = 1 - phase;
        // The same angular silhouette as the carrier, opened into rotating
        // two-tone rays. Keep the centre transparent as the wave expands.
        for (let i = 0; i < 12; i++) {
          const angle = Math.PI * i / 6 + .13 * spread;
          const dx = Math.cos(angle) * layout.cell, dy = Math.sin(angle) * layout.cell;
          const tip = .58 + (i % 2 ? 1.35 : 2.18) * spread;
          const base = tip * (.09 + .9 * phase);
          const half = (.15 + .08 * (i % 3)) * alpha;
          const x = anchorX + dx * base, y = anchorY + dy * base;
          graphics.moveTo(x - dy * half, y + dx * half)
            .lineTo(anchorX + dx * tip, anchorY + dy * tip)
            .lineTo(x + dy * half, y - dx * half)
            .fill({ color: i % 2 ? token.palette.primary : token.palette.highlight, alpha });
        }
        if (impact.active) {
          this.drawMutationStar(graphics, anchorX, anchorY, layout.cell * 1.02, layout.cell * .48,
            0xfff6dc, 1 - impact.progress);
        }
        const radius = layout.cell * (.35 + spread * 1.72);
        graphics
          .circle(anchorX, anchorY, radius)
          .stroke({ color: token.palette.highlight, alpha: .65 * alpha, width: Math.max(1, layout.cell * .04) })
          .circle(anchorX, anchorY, radius * .68)
          .stroke({ color: token.palette.primary, alpha: .5 * alpha, width: strokeWidth });
      }
      return;
    }

    const scorePop = flash.timeline.sample('score-pop');
    const sparkTail = flash.timeline.sample('spark-tail');
    if (!scorePop.active && !sparkTail.active) return;
    const alpha = 1 - sparkTail.progress ** 4;
    const unit = layout.cell;
    const scale = (flash.multiplierFactor === 4 ? .81 : .68) * (.66 + .34 * scorePop.value);
    const x = Math.max(layout.x + 1.5 * unit, Math.min(layout.x + layout.width - 1.5 * unit, anchorX));
    const y = Math.max(layout.y + unit * 1.76, anchorY - unit * (.6 + 1.04 * scorePop.value + .38 * sparkTail.progress));
    const step = scale * unit;
    for (const side of [-1, 1]) {
      this.drawMutationStar(graphics, x + side * 1.68 * step, y - side * step * .49,
        step * .35, step * .1, token.palette.highlight, .98 * alpha);
      this.drawMutationDiamond(graphics, x + side * 1.21 * step, y + side * step * 1.05,
        step * .09, step * .19, token.palette.primary, .93 * alpha);
    }
    this.drawMutationMultiplierValue(graphics, x, y, step, flash.multiplierFactor, token.palette.highlight, alpha);
    this.drawMutationScoreValue(graphics, x, y - 1.38 * step, step * .56, flash.score, token.palette.highlight, alpha);
  }

  /**
   * A small Pixi vector value instead of a DOM overlay: the immediate reward reads as
   * ×2 / ×4 beside the gold burst even when the Core event itself carries no direct score.
   */
  private drawMutationMultiplierValue(
    graphics: Graphics,
    centerX: number,
    centerY: number,
    unit: number,
    factor: 2 | 4,
    color: number,
    alpha: number,
  ): void {
    const w = unit * 2.92, h = unit * 1.72;
    const left = centerX - w * .5, top = centerY - h * .5;
    const palette = MUTATION_VFX_TOKENS.multiplier.palette;
    graphics.roundRect(left, top + unit * .14, w, h, unit * .43)
      .fill({ color: palette.deep, alpha })
      .roundRect(left, top, w, h, unit * .43)
      .fill({ color: palette.primary, alpha })
      .stroke({ color, width: Math.max(1, unit * .085), alpha });
    // Draw the numerals as continuous strokes to avoid gaps at 320 px widths.
    const draw = (points: number[]) => {
      for (let i = 0; i < points.length; i += 2) {
        const x = centerX + points[i]! * unit, y = centerY + points[i + 1]! * unit;
        if (i === 0) graphics.moveTo(x, y);
        else graphics.lineTo(x, y);
      }
      graphics.stroke({ color: 0x492319, alpha, width: unit * .225, cap: 'round', join: 'round' });
    };
    draw([-.98, -.27, -.44, .27]);
    draw([-.44, -.27, -.98, .27]);
    if (factor === 2) {
      draw([.12, -.32, .31, -.52, .75, -.52, .92, -.36, .92, -.12, .13, .49, .97, .49]);
    } else {
      draw([.73, .52, .73, -.52, .55, -.52, .04, .19, 1.01, .19]);
    }
  }

  /** Vector score numerals remain legible without introducing a DOM overlay. */
  private drawMutationScoreValue(
    graphics: Graphics,
    centerX: number,
    centerY: number,
    unit: number,
    score: number,
    color: number,
    alpha: number,
  ): void {
    const value = Math.max(0, Math.round(score));
    if (value === 0 || alpha <= 0) return;
    const glyphs = `+${value}`;
    const glyphWidth = unit * .72;
    const gap = unit * .22;
    const totalWidth = glyphs.length * glyphWidth + (glyphs.length - 1) * gap;
    const left = centerX - totalWidth / 2;
    const top = centerY - unit / 2;
    const stroke = Math.max(1, unit * .16);
    for (let glyphIndex = 0; glyphIndex < glyphs.length; glyphIndex += 1) {
      const glyph = glyphs[glyphIndex]!;
      const glyphLeft = left + glyphIndex * (glyphWidth + gap);
      if (glyph === '+') {
        this.strokeSegments(graphics, [
          [glyphLeft + glyphWidth * .16, centerY, glyphLeft + glyphWidth * .84, centerY],
          [glyphLeft + glyphWidth * .5, centerY - unit * .34, glyphLeft + glyphWidth * .5, centerY + unit * .34],
        ], color, alpha, stroke);
        continue;
      }
      const activeSegments = SCORE_DIGIT_SEGMENTS[glyph];
      if (!activeSegments) continue;
      for (const segmentIndex of activeSegments) {
        const segment = SCORE_SEGMENT_COORDINATES[segmentIndex]!;
        graphics
          .moveTo(glyphLeft + glyphWidth * segment[0], top + unit * segment[1])
          .lineTo(glyphLeft + glyphWidth * segment[2], top + unit * segment[3])
          .stroke({ color, alpha, width: stroke });
      }
    }
  }

  /** Sync renderer-only field transitions from Core's authoritative timers. */
  private syncMutationFields(state: GameState): void {
    const timed: Array<{ item: TimedMutationItem; active: boolean }> = [
      { item: 'freeze', active: state.mode === 'sprint' && state.mutationFreezeTicks > 0 },
      {
        item: 'collapse',
        active: state.mode === 'sprint'
          && (state.mutationCollapsePiecesRemaining > 0 || state.mutationCollapseLandingLatched),
      },
      { item: 'multiplier', active: state.mode === 'sprint' && state.mutationMultiplierTicks > 0 },
    ];
    for (const { item, active } of timed) {
      const field = this.mutationFields.get(item);
      if (active) {
        if (!field || field.stage === 'exit') this.mutationFields.set(item, { item, stage: 'enter', elapsed: 0 });
      } else if (field && field.stage !== 'exit') {
        field.stage = 'exit';
        field.elapsed = 0;
      }
    }
  }

  private advanceMutationFields(deltaMs: number): void {
    for (const [item, field] of this.mutationFields) {
      if (field.stage === 'active') continue;
      field.elapsed += Math.max(0, deltaMs);
      const timing = MUTATION_VFX_TOKENS[item].animation;
      if (field.stage === 'enter' && field.elapsed >= timing.enterMs) {
        field.stage = 'active';
        field.elapsed = 0;
      } else if (field.stage === 'exit' && field.elapsed >= timing.exitMs) {
        this.mutationFields.delete(item);
      }
    }
  }

  private clearMutationVisualState(): void {
    this.mutationFields.clear();
    this.mutationFlashQueue.length = 0;
    this.pendingBombClearOutcome = null;
    this.clearMutationParticles();
    this.resetMutationFilters();
    this.particleCursor = 0;
    this.particleSeed = 0x4d555441;
    this.mutationClockMs = 0;
    this.setWorldOffset(0, 0);
  }

  /** Foreground one new activation at a time; persistent timed fields still stack. */
  private clearMutationParticles(): void {
    for (const particle of this.mutationParticles) particle.active = false;
  }

  private enqueueMutationFlash(request: MutationFlashRequest): void {
    this.mutationFlashQueue.push(request);
    if (this.mutationFlash === null) this.startNextMutationFlash();
  }

  private mutationColumnsFor(cells: readonly Cell[]): readonly number[] {
    const seen = new Uint8Array(BOARD_WIDTH);
    const columns: number[] = [];
    for (const cell of cells) {
      if (cell.x < 0 || cell.x >= BOARD_WIDTH || seen[cell.x] !== 0) continue;
      seen[cell.x] = 1;
      columns.push(cell.x);
    }
    columns.sort((left, right) => left - right);
    return columns;
  }

  private startNextMutationFlash(): void {
    const request = this.mutationFlashQueue.shift();
    if (!request) {
      this.mutationFlash = null;
      return;
    }
    const chainPlan = request.bombOutcome === 'chain-clear'
      ? mutationChainPresentationPlan(request.chainTriggerRows, this.options.reducedMotion)
      : null;
    const timeline = chainPlan
      ? createMutationChainTimeline(chainPlan.durationMs, chainPlan.revealMs)
      : createMutationActivationTimeline(request.item);
    this.mutationFlash = {
      item: request.item,
      elapsed: 0,
      // The renderer owns this visual timeline only; Core retains item
      // duration, scoring, clears, and the instant Bomb removal rule.
      duration: timeline.duration,
      timeline,
      triggerCells: request.triggerCells,
      multiplierFactor: request.multiplierFactor,
      score: request.score,
      particlesEmitted: this.options.reducedMotion || request.item !== 'bomb',
      particlePreviousBoard: request.previousBoard,
      triggerColumns: this.mutationColumnsFor(request.triggerCells),
      bombOutcome: request.bombOutcome,
      blastRows: request.blastRows,
      chainOriginCells: request.chainOriginCells,
      chainTriggerRows: request.chainTriggerRows,
    };
    if (request.bombOutcome) this.pendingBombClearOutcome = null;
    // Bomb owns a warning and pulse before impact, so its fragments cannot exist
    // until the impact phase begins. Only the multiplier keeps a local sparkle
    // burst; Ice and Supergravity activation geometry remains carrier-bound.
    if (request.item === 'multiplier' && !this.options.reducedMotion) {
      this.emitMutationParticles(request.item, request.triggerCells, request.previousBoard);
    }
    this.impact = request.item === 'bomb' && !this.options.reducedMotion
      ? 0
      : request.bombOutcome === 'chain-clear'
        ? 0
        : this.options.reducedMotion ? 0.24 : 0.72;
  }

  private retimeActiveMutationChain(previousReducedMotion: boolean): void {
    const flash = this.mutationFlash;
    if (!flash || flash.bombOutcome !== 'chain-clear') return;
    const previousPlan = mutationChainPresentationPlan(flash.chainTriggerRows, previousReducedMotion);
    const nextPlan = mutationChainPresentationPlan(flash.chainTriggerRows, this.options.reducedMotion);
    const progress = previousPlan.durationMs <= 0 ? 1 : Math.min(1, flash.elapsed / previousPlan.durationMs);
    const timeline = createMutationChainTimeline(nextPlan.durationMs, nextPlan.revealMs);
    timeline.advance(progress * timeline.duration);
    flash.timeline = timeline;
    flash.elapsed = timeline.elapsed;
    flash.duration = timeline.duration;
  }

  private emitDeferredBombImpact(flash: MutationFlash): void {
    if (flash.item !== 'bomb' || flash.particlesEmitted) return;
    const impact = flash.timeline.sample('impact');
    if (!impact.active && !impact.complete) return;
    flash.particlesEmitted = true;
    if (this.options.reducedMotion) return;
    if (flash.bombOutcome !== 'chain-clear') {
      if (!flash.blastRows.some(row => row >= VISIBLE_START_ROW && row < BOARD_HEIGHT)) return;
      this.emitMutationParticles('bomb', flash.triggerCells, flash.particlePreviousBoard);
    }
    this.impact = Math.max(this.impact, 1.05);
  }

  /** Pixi nulls display-object points during unmount; cleanup must stay safe. */
  private setWorldOffset(x: number, y: number): void {
    const position = (this.world as unknown as { position?: { set: (nextX: number, nextY: number) => void } | null }).position;
    position?.set(x, y);
  }

  /**
   * The only two GPU field effects are renderer-lifetime objects. A generated
   * displacement texture keeps the implementation original and avoids a second
   * visible canvas or a downloaded asset.
   */
  private initializeMutationFilters(): void {
    const frost = new NoiseFilter({ noise: 0, seed: 0 });
    frost.enabled = false;
    const map = this.createCollapseDisplacementMap();
    const collapse = map
      ? new DisplacementFilter({ sprite: map, scale: { x: 0, y: 0 } })
      : null;
    if (collapse) {
      collapse.enabled = false;
      // The displacement map participates in world transforms but never paints
      // into the one visible gameplay canvas as a normal sprite.
      map!.renderable = false;
      this.world.addChild(map!);
    }
    this.frostFilter = frost;
    this.collapseFilter = collapse;
    this.collapseDisplacementMap = map;
    this.world.filters = collapse ? [frost, collapse] : [frost];
  }

  private createCollapseDisplacementMap(): Sprite | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    const size = 64;
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) return null;
    const pixels = context.createImageData(size, size);
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const index = (y * size + x) * 4;
        const diagonalWave = Math.sin((x * 0.43) + (y * 0.21));
        const verticalWave = Math.cos((y * 0.51) - (x * 0.13));
        pixels.data[index] = 128 + Math.round(diagonalWave * 62);
        pixels.data[index + 1] = 128 + Math.round(verticalWave * 54);
        pixels.data[index + 2] = 255;
        pixels.data[index + 3] = 255;
      }
    }
    context.putImageData(pixels, 0, 0);
    return new Sprite(Texture.from(canvas, true));
  }

  private destroyMutationFilters(): void {
    this.world.filters = undefined;
    this.frostFilter?.destroy();
    this.collapseFilter?.destroy();
    const map = this.collapseDisplacementMap;
    if (map) {
      if (map.parent === this.world) this.world.removeChild(map);
      map.destroy({ texture: true, textureSource: true });
    }
    this.frostFilter = null;
    this.collapseFilter = null;
    this.collapseDisplacementMap = null;
    this.resetMutationFilters();
  }

  private resetMutationFilters(): void {
    this.mutationFilterState.freeze = false;
    this.mutationFilterState.collapse = false;
    if (this.frostFilter) {
      this.frostFilter.enabled = false;
      this.frostFilter.noise = 0;
    }
    if (this.collapseFilter) {
      this.collapseFilter.enabled = false;
      this.collapseFilter.scale.x = 0;
      this.collapseFilter.scale.y = 0;
    }
  }

  private mutationFieldOpacityFor(item: TimedMutationItem): number {
    const field = this.mutationFields.get(item);
    return field ? this.mutationFieldOpacity(field) : 0;
  }

  /** Maps Core timers to a bounded board filter without affecting Core state. */
  private syncMutationFilters(state: GameState, _layout: BoardLayout): void {
    if (this.options.reducedMotion || state.mode !== 'sprint') {
      this.resetMutationFilters();
      return;
    }

    this.mutationFilterState.freeze = false;
    // Collapse is intentionally vector-local. A world-wide displacement field
    // implies unaffected columns are moving and violates the actual-column contract.
    this.mutationFilterState.collapse = false;

    if (this.frostFilter) {
      // Ice is expressed by the board-local upper gradient. Leaving the reusable
      // filter disabled prevents a full-world blue/grain wash over pieces and HUD.
      this.frostFilter.enabled = false;
      this.frostFilter.noise = 0;
    }

    if (this.collapseFilter) {
      this.collapseFilter.enabled = false;
      this.collapseFilter.scale.x = 0;
      this.collapseFilter.scale.y = 0;
    }
  }

  /** Fixed-seed visual random sequence: cosmetic particles never affect Core. */
  private nextMutationRandom(): number {
    this.particleSeed = (Math.imul(this.particleSeed, 1664525) + 1013904223) >>> 0;
    return this.particleSeed / 0x1_0000_0000;
  }

  private emitMutationParticles(
    item: MutationItem,
    triggerCells: readonly Cell[],
    previousBoard: GameState['board'] | null,
  ): void {
    if (this.options.reducedMotion) return;
    const token = MUTATION_VFX_TOKENS[item];
    const sources: Cell[] = [];
    if (item === 'bomb' && previousBoard) {
      const rows = this.mutationFlash?.bombOutcome === 'chain-clear'
        ? Array.from({ length: VISIBLE_HEIGHT }, (_, index) => VISIBLE_START_ROW + index)
        : this.mutationFlash?.blastRows ?? [];
      for (const y of rows) {
        if (y < VISIBLE_START_ROW || y >= BOARD_HEIGHT) continue;
        for (let x = 0; x < BOARD_WIDTH; x += 1) {
          if (previousBoard[y]?.[x]) sources.push({ x, y });
        }
      }
    }
    if (sources.length === 0) sources.push(...triggerCells);
    if (sources.length === 0) sources.push({ x: Math.floor(BOARD_WIDTH / 2), y: VISIBLE_START_ROW + Math.floor(VISIBLE_HEIGHT * .43) });
    const count = Math.min(MUTATION_PARTICLE_LIMIT, token.particles.burst);
    for (let index = 0; index < count; index += 1) {
      const source = sources[index % sources.length]!;
      const particle = this.mutationParticles[this.particleCursor % this.mutationParticles.length]!;
      this.particleCursor = (this.particleCursor + 1) % this.mutationParticles.length;
      const angle = this.nextMutationRandom() * Math.PI * 2;
      const variance = .58 + this.nextMutationRandom() * .72;
      const speed = token.particles.speed * .006 * variance;
      particle.active = true;
      particle.item = item;
      particle.u = (source.x + .5) / BOARD_WIDTH;
      particle.v = (source.y - VISIBLE_START_ROW + .5) / VISIBLE_HEIGHT;
      particle.velocityU = Math.cos(angle) * speed;
      particle.velocityV = Math.sin(angle) * speed;
      if (item === 'freeze') particle.velocityV = -Math.abs(particle.velocityV) * .72 - speed * .18;
      if (item === 'collapse') particle.velocityV = Math.abs(particle.velocityV) * 1.26 + speed * .18;
      if (item === 'multiplier') particle.velocityV -= speed * .36;
      particle.elapsed = 0;
      particle.lifeMs = token.particles.lifeMs * (.72 + this.nextMutationRandom() * .38);
      if (item === 'bomb') {
        // Set range per lifetime in board units. A long-lived chip should land
        // later, without crossing more rows just because it stays on screen.
        const range = token.particles.speed * variance / particle.lifeMs;
        particle.velocityU = Math.cos(angle) * range * 1.5;
        particle.velocityV = -(1 + Math.abs(Math.sin(angle)) * 1.53) * range;
      }
      particle.size = token.particles.size * (.72 + this.nextMutationRandom() * .62);
      particle.color = this.nextMutationRandom() > .43 ? token.palette.highlight : token.palette.primary;
      particle.rotation = this.nextMutationRandom() * Math.PI * 2;
      particle.rotationVelocity = (this.nextMutationRandom() - .5) * .009;
    }
  }

  private advanceMutationParticles(deltaMs: number): void {
    for (const particle of this.mutationParticles) {
      if (!particle.active) continue;
      particle.elapsed += Math.max(0, deltaMs);
      if (particle.elapsed >= particle.lifeMs) particle.active = false;
    }
  }

  private drawMutationParticles(graphics: Graphics, layout: BoardLayout): void {
    if (this.options.reducedMotion) return;
    for (const particle of this.mutationParticles) {
      if (!particle.active) continue;
      const progress = Math.min(1, particle.elapsed / particle.lifeMs);
      const alpha = Math.pow(1 - progress, particle.item === 'bomb' ? .58 : 1.16);
      if (alpha <= .01) continue;
      const x = layout.x + (particle.u + particle.velocityU * particle.elapsed) * layout.width;
      const gravity = particle.item === 'collapse' ? progress * progress * .13 : particle.item === 'bomb' ? progress * progress * .4 : 0;
      const y = layout.y + (particle.v + particle.velocityV * particle.elapsed + gravity) * layout.height;
      const size = Math.max(1.5, layout.cell * particle.size * (particle.item === 'bomb' ? 1 - progress * .32 : 1));
      if (particle.item === 'freeze') {
        this.drawMutationDiamond(graphics, x, y, size * .45, size, particle.color, .82 * alpha);
      } else if (particle.item === 'collapse') {
        graphics
          .roundRect(x - size * .72, y - size * .11, size * 1.44, size * .22, size * .1)
          .fill({ color: particle.color, alpha: .66 * alpha });
      } else if (particle.item === 'bomb') {
        this.drawMutationFragment(
          graphics,
          x,
          y,
          size * 1.44,
          size * .76,
          particle.rotation + particle.rotationVelocity * particle.elapsed,
          particle.color,
          .86 * alpha,
        );
      } else {
        const radius = size * (.68 + .32 * Math.sin(particle.rotation + progress * Math.PI * 3));
        this.drawMutationStar(graphics, x, y, radius, radius * .29, particle.color, .82 * alpha);
      }
    }
  }

  /** A rotating Bomb fragment, drawn without allocating a Pixi display object. */
  private drawMutationFragment(
    graphics: Graphics,
    centerX: number,
    centerY: number,
    width: number,
    height: number,
    rotation: number,
    color: number,
    alpha: number,
  ): void {
    const halfWidth = width / 2;
    const halfHeight = height / 2;
    const cosine = Math.cos(rotation);
    const sine = Math.sin(rotation);
    const leftTopX = centerX - halfWidth * cosine + halfHeight * sine;
    const leftTopY = centerY - halfWidth * sine - halfHeight * cosine;
    const rightTopX = centerX + halfWidth * cosine + halfHeight * sine;
    const rightTopY = centerY + halfWidth * sine - halfHeight * cosine;
    const rightBottomX = centerX + halfWidth * cosine - halfHeight * sine;
    const rightBottomY = centerY + halfWidth * sine + halfHeight * cosine;
    const leftBottomX = centerX - halfWidth * cosine - halfHeight * sine;
    const leftBottomY = centerY - halfWidth * sine + halfHeight * cosine;
    graphics
      .moveTo(leftTopX, leftTopY)
      .lineTo(rightTopX, rightTopY)
      .lineTo(rightBottomX - halfWidth * cosine * .6, rightBottomY - halfWidth * sine * .6)
      .lineTo(leftBottomX + halfWidth * cosine * .45, leftBottomY + halfWidth * sine * .45)
      .lineTo(leftTopX, leftTopY)
      .fill({ color, alpha });
  }

  private applyMutationCameraShake(layout: BoardLayout): void {
    const flash = this.mutationFlash;
    if (this.options.reducedMotion || !flash || flash.item !== 'bomb') {
      this.setWorldOffset(0, 0);
      return;
    }
    const pulse = flash.timeline.sample('pulse');
    const impact = flash.timeline.sample('impact');
    const shockwave = flash.timeline.sample('shockwave');
    const envelope = Math.max(
      pulse.active ? Math.sin(pulse.progress * Math.PI) * .48 : 0,
      impact.active ? 1 - impact.progress * .28 : 0,
      shockwave.active ? (1 - shockwave.progress) * .38 : 0,
    );
    if (envelope <= 0) {
      this.setWorldOffset(0, 0);
      return;
    }
    const amplitude = Math.min(3, Math.max(1, layout.cell * .07)) * envelope;
    const phase = this.mutationClockMs / 29;
    this.setWorldOffset(Math.sin(phase * 1.7) * amplitude, Math.cos(phase * 2.3) * amplitude * .55);
  }

  private enqueueClassicFeedback(
    kind: ClassicFeedbackKind,
    details: Partial<Pick<ClassicFeedbackCue, 'cells' | 'rows' | 'combo' | 'tier'>> = {},
  ): void {
    const fullDuration = kind === 'combo' ? 300 : kind === 'speed-up' ? 360 : 440;
    const reducedDuration = kind === 'combo' ? 150 : kind === 'speed-up' ? 170 : 200;
    this.classicFeedbackCues.push({
      kind,
      elapsed: 0,
      duration: this.options.reducedMotion ? reducedDuration : fullDuration,
      cells: (details.cells ?? []).map((cell) => ({ ...cell })),
      rows: [...(details.rows ?? [])],
      combo: details.combo ?? 0,
      tier: details.tier ?? 0,
    });
    if (this.classicFeedbackCues.length > CLASSIC_FEEDBACK_LIMIT) {
      this.classicFeedbackCues.splice(
        0,
        this.classicFeedbackCues.length - CLASSIC_FEEDBACK_LIMIT,
      );
    }
  }

  private landingSupportCells(
    cells: readonly Cell[],
    board: GameState['board'] | undefined,
  ): Cell[] {
    const pieceCells = new Set(cells.map((cell) => cell.y * BOARD_WIDTH + cell.x));
    return cells.filter((cell) => {
      const belowY = cell.y + 1;
      if (pieceCells.has(belowY * BOARD_WIDTH + cell.x)) return false;
      if (belowY >= BOARD_HEIGHT) return true;
      return board?.[belowY]?.[cell.x] != null;
    });
  }

  private consumeEvents(
    events: readonly GameEvent[],
    state?: GameState,
    previousBoard: GameState['board'] | null = null,
  ): void {
    const classic = state?.mode === 'marathon';
    const clearsOnLock = events.some((event) => event.type === 'clear-started');
    const seenMutationItems = new Set<MutationItem>();
    const mutationActivations = events
      .filter((event): event is Extract<GameEvent, { type: 'mutation-activated' }> => event.type === 'mutation-activated')
      .filter((event) => {
        if (seenMutationItems.has(event.item)) return false;
        seenMutationItems.add(event.item);
        return true;
      })
      .sort((left, right) => Number(right.item === 'bomb') - Number(left.item === 'bomb'));
    const suppressOrdinaryReward = mutationActivations.length > 0 || events.some((event) => (
      event.type === 'clear-started' && event.mutationBombOutcome != null
    ));
    for (const event of events) {
      if (event.type === 'piece-moved') {
        if (this.presentation) {
          const settleMs = event.cause === 'soft-drop' ? 26 : event.cause === 'gravity' ? 82 : 56;
          this.presentation.settleMs = Math.min(this.presentation.settleMs, settleMs);
        }
      } else if (event.type === 'piece-rotated') {
        this.rotationPulse = this.options.reducedMotion ? 0 : 1;
      } else if (event.type === 'restarted') {
        this.presentation = null;
        this.activeSpawnGenerationKey = null;
        this.activeSpawnEntry = null;
        this.boardShift = null;
        this.ordinaryMultiLineClearCues.length = 0;
        this.classicFeedbackCues.length = 0;
        this.clearSurvivalVisualState();
        this.mutationFlash = null;
        this.mutationArrival = null;
        this.activeMutationCarrierId = null;
        this.clearMutationVisualState();
        this.previousBoard = null;
      } else if (event.type === 'endgame-undone') {
        // Undo restores a pre-lock Core snapshot. Any lock, trail, line-impact, or
        // interpolation residue belongs to the discarded timeline and must not
        // linger over the restored board for a frame.
        this.presentation = null;
        this.activeSpawnGenerationKey = null;
        this.activeSpawnEntry = null;
        this.trail = null;
        this.lockPulse = null;
        this.ordinaryMultiLineClearCues.length = 0;
        this.classicFeedbackCues.length = 0;
        this.impact = 0;
        this.rotationPulse = 0;
        this.boardShift = null;
        this.clearSurvivalVisualState();
        this.mutationFlash = null;
        this.mutationArrival = null;
        this.activeMutationCarrierId = null;
        this.clearMutationVisualState();
        this.previousBoard = null;
      } else if (event.type === 'piece-locked') {
        this.lockPulse = {
          cells: this.landingSupportCells(event.cells, state?.board),
          elapsed: 0,
          duration: this.options.reducedMotion ? 80 : CELL_STYLE.landingImprintDurationMs,
          piece: event.piece,
          strength: clearsOnLock ? 0.55 : 1,
        };
      } else if (event.type === 'hard-dropped') {
        this.impact = this.options.reducedMotion ? 0.25 : 1;
        const lock = events.find((candidate) => candidate.type === 'piece-locked');
        if (lock?.type === 'piece-locked' && !clearsOnLock && event.distance > 0) {
          this.trail = {
            cells: lock.cells,
            distance: event.distance,
            elapsed: 0,
            duration: this.options.reducedMotion ? 1 : 50,
            piece: event.piece,
          };
        }
      } else if (event.type === 'clear-started') {
        this.pendingBombClearOutcome = event.mutationBombOutcome ?? null;
        if (event.mutationBombOutcome !== 'chain-clear') {
          this.enqueueOrdinaryMultiLineClearCue(event.rows, state, suppressOrdinaryReward);
        }
      } else if (event.type === 'lines-cleared') {
        this.impact = this.options.reducedMotion ? 0.3 : Math.min(1.4, 0.55 + event.count * 0.2);
        this.commitOrdinaryMultiLineClearCue(event.rows, suppressOrdinaryReward);
        if (classic) {
          if ((state?.combo ?? 0) > 1) {
            this.enqueueClassicFeedback('combo', {
              rows: event.rows,
              combo: state?.combo ?? 0,
            });
          }
          const previousLines = Math.max(0, (state?.lines ?? event.count) - event.count);
          const previousTier = Math.floor(previousLines / 10);
          const currentTier = Math.floor((state?.lines ?? previousLines) / 10);
          if (currentTier > previousTier) {
            this.enqueueClassicFeedback('speed-up', { tier: currentTier });
          }
        }
      } else if (event.type === 'survival-stones-spawned') {
        this.impact = Math.max(this.impact, this.options.reducedMotion ? 0.1 : 0.24);
        this.enqueueSurvivalStoneCue('spawn', event.cells);
      } else if (event.type === 'survival-stones-landed') {
        this.impact = Math.max(this.impact, this.options.reducedMotion ? 0.18 : 0.46);
        this.enqueueSurvivalStoneCue('land', event.cells);
      } else if (event.type === 'mutation-activated') {
        continue;
      } else if (event.type === 'level-up') {
        this.impact = this.options.reducedMotion ? 0.3 : 1.35;
      } else if (event.type === 'game-over' && classic) {
        this.enqueueClassicFeedback('top-out');
      } else if (event.type === 'bedrock-raised' || event.type === 'bedrock-lowered') {
        const direction = event.type === 'bedrock-raised' ? 'up' : 'down';
        this.survivalBedrockCue = {
          direction,
          height: event.height,
          elapsed: 0,
          duration: this.options.reducedMotion ? 80 : 180,
        };
        this.boardShift = this.options.reducedMotion
          ? null
          : { direction, elapsed: 0, duration: 180 };
      }
    }
    for (const event of mutationActivations) {
      this.enqueueMutationFlash({
        item: event.item,
        triggerCells: event.triggerCells ?? [],
        multiplierFactor: event.multiplierFactor ?? 2,
        score: event.score,
        previousBoard,
        bombOutcome: event.item === 'bomb' ? event.bombOutcome : null,
        blastRows: event.item === 'bomb' ? event.blastRows : [],
        chainOriginCells: event.item === 'bomb' && event.bombOutcome === 'chain-clear'
          ? event.chainOriginCells
          : [],
        chainTriggerRows: event.item === 'bomb' && event.bombOutcome === 'chain-clear'
          ? event.chainTriggerRows
          : [],
      });
    }
  }

  private drawMutationChainClear(
    graphics: Graphics,
    flash: MutationFlash,
    layout: BoardLayout,
  ): void {
    const board = flash.particlePreviousBoard;
    if (!board) return;
    const token = MUTATION_VFX_TOKENS.bomb;
    const plan = mutationChainPresentationPlan(flash.chainTriggerRows, this.options.reducedMotion);
    const visibleOriginCells = flash.chainOriginCells
      .filter((cell) => cell.y >= VISIBLE_START_ROW && cell.y < BOARD_HEIGHT)
      .map((cell) => ({ x: cell.x, y: cell.y - VISIBLE_START_ROW }));

    for (const { row, distance, startMs } of plan.rowBeats) {
      const progress = flash.elapsed < startMs
        ? 0
        : Math.min(1, (flash.elapsed - startMs) / plan.fadeMs);
      const cellAlpha = flash.elapsed < startMs ? 1 : Math.max(0, 1 - progress);
      for (let x = 0; x < BOARD_WIDTH; x += 1) {
        const material = board[row]?.[x];
        if (!material || cellAlpha <= 0) continue;
        this.drawCellGroups(
          graphics,
          [{ x, y: row - VISIBLE_START_ROW }],
          material,
          cellAlpha,
          { originX: layout.x, originY: layout.y, unit: layout.cell },
        );
      }
      if (flash.elapsed < startMs) continue;
      const alpha = Math.max(0, 1 - progress);
      if (alpha <= 0) continue;
      const rowY = layout.y + (row - VISIBLE_START_ROW) * layout.cell;
      const occupiedColumns = Array.from({ length: BOARD_WIDTH }, (_, x) => x)
        .filter((x) => board[row]?.[x]);
      const anchorColumns = occupiedColumns.length > 0
        ? [...new Set([
            occupiedColumns[0]!,
            occupiedColumns[Math.floor((occupiedColumns.length - 1) / 2)]!,
            occupiedColumns.at(-1)!,
          ])]
        : [Math.floor(BOARD_WIDTH / 2)];
      const localProgress = this.options.reducedMotion ? 0 : progress;
      const rowCenterY = rowY + layout.cell * .5;
      for (let index = 0; index < anchorColumns.length; index += 1) {
        const column = anchorColumns[index]!;
        const centerX = layout.x + (column + .5) * layout.cell;
        const seed = (row * 17 + column * 11 + index * 7) % 19;
        const coreScale = 1 - localProgress * .22;
        const radius = layout.cell * (.43 + (seed % 3) * .044 + localProgress * .17);
        const burst = mutationEmblem('bomb', false)[0]!.map((position, i) => (
          (i % 2 === 0 ? centerX : rowCenterY) + (position - 12) * radius / 12
        ));
        graphics.poly(burst).fill({
          color: distance === 0 ? token.palette.highlight : token.palette.primary,
          alpha: (distance === 0 ? .95 : .8) * alpha,
        });
        graphics
          .circle(centerX, rowCenterY, layout.cell * (.135 + (seed % 2) * .018) * coreScale)
          .fill({ color: distance === 0 ? token.palette.primary : token.palette.highlight, alpha: .96 * alpha });
        if (this.options.reducedMotion) continue;
        const ringRadius = layout.cell * (.44 + localProgress * .47 + (seed % 3) * .025);
        graphics
          .circle(centerX, rowCenterY, ringRadius)
          .stroke({
            color: token.palette.highlight,
            alpha: (distance === 0 ? .72 : .48) * alpha,
            width: Math.max(1, layout.cell * .055),
          });
        const fragmentProgress = Math.sin(localProgress * Math.PI);
        for (let fragment = 0; fragment < 3; fragment += 1) {
          const direction = ((seed + fragment * 6) % 18) / 18 * Math.PI * 2;
          const travel = layout.cell * (.18 + fragmentProgress * (.34 + fragment * .07));
          this.drawMutationFragment(
            graphics,
            centerX + Math.cos(direction) * travel,
            rowCenterY + Math.sin(direction) * travel * .62,
            layout.cell * (.15 + fragment * .025),
            layout.cell * .07,
            direction + localProgress * .9,
            fragment === 1 ? token.palette.highlight : token.palette.primary,
            .68 * alpha,
          );
        }
      }
    }

    if (flash.elapsed < plan.revealMs && visibleOriginCells.length > 0) {
      this.drawMutationPieceMaterial(
        graphics,
        visibleOriginCells,
        'T',
        'bomb',
        1,
        'settled',
        {
          originX: layout.x,
          originY: layout.y,
          unit: layout.cell,
          scale: 1 + (1 - flash.elapsed / plan.revealMs) * .06,
        },
      );
    }
  }

  private advanceEffects(deltaMs: number): void {
    this.mutationClockMs += Math.max(0, deltaMs);
    this.advanceMutationFields(deltaMs);
    this.advanceMutationParticles(deltaMs);
    if (this.trail) {
      this.trail.elapsed += deltaMs;
      if (this.trail.elapsed >= this.trail.duration) this.trail = null;
    }
    if (this.lockPulse) {
      this.lockPulse.elapsed += deltaMs;
      if (this.lockPulse.elapsed >= this.lockPulse.duration) this.lockPulse = null;
    }
    for (let index = this.classicFeedbackCues.length - 1; index >= 0; index -= 1) {
      const cue = this.classicFeedbackCues[index]!;
      cue.elapsed += Math.max(0, deltaMs);
      if (cue.elapsed >= cue.duration) this.classicFeedbackCues.splice(index, 1);
    }
    if (this.boardShift) {
      this.boardShift.elapsed += deltaMs;
      if (this.boardShift.elapsed >= this.boardShift.duration) this.boardShift = null;
    }
    if (this.mutationFlash) {
      this.mutationFlash.timeline.advance(deltaMs);
      this.mutationFlash.elapsed = this.mutationFlash.timeline.elapsed;
      this.emitDeferredBombImpact(this.mutationFlash);
      if (this.mutationFlash.timeline.complete) this.startNextMutationFlash();
    }
    if (this.mutationArrival) {
      this.mutationArrival.elapsed += deltaMs;
      if (this.mutationArrival.elapsed >= this.mutationArrival.duration) this.mutationArrival = null;
    }
    for (let index = this.survivalStoneCues.length - 1; index >= 0; index -= 1) {
      const cue = this.survivalStoneCues[index]!;
      cue.elapsed += Math.max(0, deltaMs);
      if (cue.elapsed >= cue.duration) this.survivalStoneCues.splice(index, 1);
    }
    for (let index = this.ordinaryMultiLineClearCues.length - 1; index >= 0; index -= 1) {
      const cue = this.ordinaryMultiLineClearCues[index]!;
      if (cue.fresh) {
        cue.fresh = false;
        continue;
      }
      cue.elapsed += Math.max(0, deltaMs);
      if (cue.elapsed >= cue.duration) this.ordinaryMultiLineClearCues.splice(index, 1);
    }
    if (this.survivalBedrockCue) {
      this.survivalBedrockCue.elapsed += Math.max(0, deltaMs);
      if (this.survivalBedrockCue.elapsed >= this.survivalBedrockCue.duration) {
        this.survivalBedrockCue = null;
      }
    }
    if (this.survivalEntryBedrockRise) {
      this.survivalEntryBedrockRise.elapsed += Math.max(0, deltaMs);
      if (this.survivalEntryBedrockRise.elapsed >= this.survivalEntryBedrockRise.duration) {
        this.survivalEntryBedrockRise = null;
      }
    }
    this.impact = Math.max(0, this.impact - deltaMs / 260);
    this.rotationPulse = Math.max(0, this.rotationPulse - deltaMs / 110);
  }

  private enqueueSurvivalStoneCue(kind: SurvivalStoneCue['kind'], cells: readonly Cell[]): void {
    if (cells.length === 0) return;
    this.survivalStoneCues.push({
      kind,
      cells: cells.map((cell) => ({ ...cell })),
      elapsed: 0,
      duration: this.options.reducedMotion ? 80 : kind === 'spawn' ? 140 : 340,
    });
    if (this.survivalStoneCues.length > 8) {
      this.survivalStoneCues.splice(0, this.survivalStoneCues.length - 8);
    }
  }

  private clearSurvivalVisualState(): void {
    this.survivalDebrisPresentation.clear();
    this.survivalStoneCues.length = 0;
    this.survivalBedrockCue = null;
  }

  private advanceSurvivalDebrisPresentation(state: GameState, deltaMs: number): void {
    if (state.mode !== 'race') {
      this.clearSurvivalVisualState();
      return;
    }

    const visibleIds = new Set<number>();
    for (const stone of state.survivalDebris) {
      visibleIds.add(stone.id);
      const current = this.survivalDebrisPresentation.get(stone.id);
      if (
        !current
        || this.options.reducedMotion
        || Math.abs(current.x - stone.x) + Math.abs(current.y - stone.y) > 2.5
      ) {
        this.survivalDebrisPresentation.set(stone.id, { x: stone.x, y: stone.y });
        continue;
      }
      const next = approachPresentationPoint(current, stone, deltaMs, 112);
      current.x = next.x;
      current.y = next.y;
    }
    for (const id of this.survivalDebrisPresentation.keys()) {
      if (!visibleIds.has(id)) this.survivalDebrisPresentation.delete(id);
    }
  }

  private advancePresentation(state: GameState, deltaMs: number): void {
    const active = state.active;
    if (!active) {
      this.presentation = null;
      return;
    }
    if (
      !this.presentation
      || this.presentation.type !== active.type
      || Math.abs(this.presentation.x - active.x) + Math.abs(this.presentation.y - active.y) > 4
      || this.options.reducedMotion
    ) {
      this.presentation = { type: active.type, x: active.x, y: active.y, settleMs: 56 };
      return;
    }
    const next = approachPresentationPoint(
      this.presentation,
      active,
      deltaMs,
      this.presentation.settleMs,
    );
    this.presentation.x = next.x;
    this.presentation.y = next.y;
    this.presentation.settleMs += (64 - this.presentation.settleMs) * Math.min(1, deltaMs / 90);
  }

  private syncActiveSpawnEntry(state: GameState): void {
    if (
      state.status === 'ready'
      || state.status === 'game-over'
      || state.status === 'finished'
      || !state.active
    ) {
      this.activeSpawnGenerationKey = null;
      this.activeSpawnEntry = null;
      return;
    }

    const generationKey = `${state.pieceCount}:${state.active.type}`;
    const activeCells = cellsForPiece(state.active);
    if (generationKey !== this.activeSpawnGenerationKey) {
      this.activeSpawnGenerationKey = generationKey;
      this.activeSpawnEntry = {
        generationKey,
        pending: activeCells.some((cell) => cell.y < VISIBLE_START_ROW),
      };
      return;
    }

    if (!this.activeSpawnEntry?.pending) return;
    const allRowsInsideBoard = activeCells.every((cell) => cell.y >= VISIBLE_START_ROW);
    const presentationAtCoreRow = this.options.reducedMotion
      || !this.presentation
      || Math.abs(this.presentation.y - state.active.y) < 0.02;
    if (allRowsInsideBoard && presentationAtCoreRow) this.activeSpawnEntry.pending = false;
  }

  private updateSnapshot(state: GameState, layout: BoardLayout, app: Application): void {
    const drawableActive = state.status === 'ready' ? null : state.active;
    const activeCells = drawableActive ? cellsForPiece(drawableActive) : [];
    const ghostCells = drawableActive ? [...projectedLandingCells(state)] : [];
    const visibleActiveCells = activeCellsInsideVisibleRows(activeCells, VISIBLE_START_ROW, VISIBLE_HEIGHT)
      .map((cell) => ({ x: cell.x, y: cell.y - VISIBLE_START_ROW }));
    const activeSpawnEntry = this.activeSpawnEntry?.generationKey === this.activeSpawnGenerationKey
      ? {
          generationKey: this.activeSpawnEntry.generationKey,
          pending: this.activeSpawnEntry.pending,
          visibleCellCount: visibleActiveCells.length,
          hiddenCellCount: Math.max(0, activeCells.length - visibleActiveCells.length),
        }
      : null;
    const ordinaryLineClear = state.phase === 'line-clear'
      ? lineClearReleaseSnapshot(state.pendingClearRows, state.phaseTicks)
      : null;
    this.snapshot = {
      canvas: { width: app.screen.width, height: app.screen.height, resolution: app.renderer.resolution },
      board: { x: layout.x, y: layout.y, width: layout.width, height: layout.height, cell: layout.cell },
      preview: this.previewBounds,
      previewLayerVisible: this.previewLayerVisible,
      previewPiece: this.previewPiece,
      previewPieces: [...this.previewPieces],
      previewMutationItem: this.previewMutationItem,
      previewClearBounds: this.previewClearBounds,
      previewClearPiece: this.previewClearPiece,
      scrim: this.scrimBounds,
      activeCells,
      ghostCells,
      activeSpawnEntry,
      visibleLockedCells: this.snapshot.visibleLockedCells,
      ordinaryLineClear: ordinaryLineClear
        ? {
            count: ordinaryLineClear.count,
            orderedRows: [...ordinaryLineClear.orderedRows],
            releaseTicks: [...ordinaryLineClear.releaseTicks],
            releasedRows: [...ordinaryLineClear.releasedRows],
          }
        : null,
      ordinaryMultiLineClearCues: this.ordinaryMultiLineClearCues.map((cue) => {
        const reward = ordinaryLineClearRewardTailSample(
          cue.elapsed,
          cue.count,
          cue.reducedMotion,
          cue.restrained,
        );
        return {
          count: cue.count,
          orderedRows: [...cue.orderedRows],
          elapsedMs: cue.elapsed,
          durationMs: cue.duration,
          committed: cue.committed,
          restrained: cue.restrained,
          rewardSuppressed: cue.rewardSuppressed,
          rewardTailActive: cue.committed
            && !cue.rewardSuppressed
            && !this.mutationFlash
            && reward.active,
          rewardTailProgress: reward.progress,
          rewardTailIntensity: reward.intensity,
          rewardLayerCount: reward.layerCount,
          visibleCellCount: cue.cells.reduce((visibleCount, { cell, rowOrder }) => {
            const sample = classicLineClearCellSample(
              cue.elapsed,
              cell.x,
              BOARD_WIDTH,
              rowOrder,
              cue.count,
              cue.restrained,
            );
            return visibleCount + Number(!sample.complete && sample.alpha > 0.001);
          }, 0),
        };
      }),
      presentation: drawableActive && this.presentation
        ? {
            x: this.presentation.x,
            y: this.presentation.y,
            offsetX: this.presentation.x - drawableActive.x,
            offsetY: this.presentation.y - drawableActive.y,
          }
        : null,
      boardShiftOffsetY: this.snapshot.boardShiftOffsetY,
      mutationFilters: {
        freeze: this.mutationFilterState.freeze,
        collapse: this.mutationFilterState.collapse,
        activeCount: Number(this.mutationFilterState.freeze) + Number(this.mutationFilterState.collapse),
      },
      survivalDebris: state.mode === 'race'
        ? state.survivalDebris.map((pair) => ({
            ...pair,
            presentationY: this.survivalDebrisPresentation.get(pair.id)?.y ?? pair.y,
            cells: survivalDebrisCells(pair).map((cell) => ({ ...cell })),
          }))
        : [],
      survivalDebrisWarningColumns: state.mode === 'race' ? [...state.survivalDebrisWarningColumns] : [],
      survivalDebrisWarningHeight: state.mode === 'race' ? state.survivalDebrisWarningHeight : null,
      survivalStoneCueCount: this.survivalStoneCues.length,
      survivalBedrockCue: this.survivalBedrockCue
        ? {
            direction: this.survivalBedrockCue.direction,
            height: this.survivalBedrockCue.height,
            elapsedMs: this.survivalBedrockCue.elapsed,
            durationMs: this.survivalBedrockCue.duration,
          }
        : null,
      survivalEntryBedrockRows: this.snapshot.survivalEntryBedrockRows,
      survivalEntryBedrockRise: this.snapshot.survivalEntryBedrockRise,
    };
  }
}
