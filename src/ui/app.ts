import {
  Run,
  BOUNTIES,
  type RunSpinResult,
  type RunNudgeResult,
  type MergeResult,
  type MergePreview,
} from '../core/run';
import type { Battle, BattleAlly, BattleEnemy } from '../core/battle';
import type {
  ApexLineId,
  BountyId,
  BossDef,
  BossId,
  ItemCat,
  MobId,
  Quality,
  SceneTab,
  SpinPlan,
  SymbolId,
  Unit,
  UnitLineId,
} from '../core/types';
import { MachineRenderer, type AnchorRect, type MachineHover } from '../render/reelCanvas';
import { WorldRenderer, type DragVisual } from '../render/worldCanvas';
import { FxLayer } from '../render/fx';
import { bountyBadgeCanvas } from '../render/badges';
import {
  drawSprite,
  iconCanvas,
  spriteCanvas,
  uiIconCanvas,
  getHeroSprite,
  getEnemySprite,
  getBossSprite,
  getSymbolSprite,
  getItemSprite,
  silhouetteSprite,
} from '../render/pixel';
import {
  SYMBOLS,
  SYMBOL_BY_ID,
  QUALITY_META,
  QUALITIES,
  UNIT_LINES,
  UNIT_LINE_BY_ID,
  MARKS,
  FINE_TUNE,
} from '../data/units';
import { ITEM_BY_ID, CAT_META, ITEMS } from '../data/items';
import { BOSSES, BOSS_BY_ID, MOBS, waveGroups, waveTotal } from '../data/bosses';
import { TEMPS } from '../data/temperature';
import { ALL_ENDINGS, ALL_EGGS, CODEX_TOTALS } from '../core/codex';
import { sound } from '../audio/sound';
import { btn, chip, windowBar, windowShell } from './dom';

const QUALITY_EN: Record<Quality, string> = {
  normal: 'NORMAL',
  rare: 'RARE',
  epic: 'EPIC',
  legendary: 'LEGENDARY',
  prismatic: 'PRISMATIC',
};

const QUALITY_RANK: Record<Quality, number> = {
  normal: 0,
  rare: 1,
  epic: 2,
  legendary: 3,
  prismatic: 4,
};

const APEX_NAME: Record<ApexLineId, string> = {
  rsi: 'RSI · 递归奇点',
  pnp: 'P=NP · 全知归约核',
  turing: '图灵完备造物主',
};

function $(id: string): HTMLElement {
  const clean = id.startsWith('#') ? id.slice(1) : id;
  const node = document.getElementById(clean);
  if (!node) throw new Error(`missing #${clean}`);
  return node;
}

const el = {
  boot: $('#boot'),
  bootCanvas: $('boot-canvas') as HTMLCanvasElement,
  game: $('#game'),
  topbar: $('#topbar'),
  machineFrame: $('#machine-frame'),
  machineCanvas: $('machine-canvas') as HTMLCanvasElement,
  itemBar: $('#item-bar'),
  worldCanvas: $('world-canvas') as HTMLCanvasElement,
  stageFrame: $('#stage-frame'),
  stageBadge: $('stage-badge'),
  tabs: $('#tabs'),
  shopLayer: $('#shop-layer'),
  bountyLayer: $('#bounty-layer'),
  reportLayer: $('#report-layer'),
  statsLayer: $('#stats-layer'),
  tooltip: $('#unit-inspector'),
  poolPanel: $('#pool-panel'),
  mergePreview: $('#merge-preview'),
  waveReport: $('#wave-report'),
  rulesModal: $('#rules-modal'),
  onboarding: $('#onboarding'),
  liveDps: $('#live-dps'),
  liveToggle: $('#live-toggle'),
  btnLiveDps: $('btn-live-dps') as HTMLButtonElement,
  wildCount: $('#wild-count'),
  wildCards: $('#wild-cards'),
  tomeDock: $('#tome-dock'),
  pipeCount: $('#pipe-count'),
  pipeSlot: $('pipe-slot') as HTMLButtonElement,
  pipeClear: $('#pipe-clear'),
  recycleSlot: $('#recycle-slot'),
  waveProgress: $('#wave-progress'),
  fineTune: $('#fine-tune'),
  itemCount: $('#item-count'),
  toasts: $('#toasts'),
  overlay: $('#overlay'),
  fxCanvas: $('#fx-canvas') as HTMLCanvasElement,
  telemetryBtn: $('btn-telemetry') as HTMLButtonElement,
  startWaveBtn: $('btn-start-wave') as HTMLButtonElement,
  fieldRail: $('#field-rail'),
  railTelemetry: $('#rail-telemetry'),
  railInspector: $('#rail-inspector'),
  railTelemetryBody: $('#rail-telemetry-body'),
  railInspectorBody: $('#rail-inspector-body'),
  railTelemetryTitle: $('#rail-telemetry-title'),
  recyclePreview: $('#recycle-preview'),
  pluginDock: $('#plugin-dock'),
};

let run!: Run;
let machine!: MachineRenderer;
let world!: WorldRenderer;
let fx!: FxLayer;
let battle: Battle | null = null;
let tab: SceneTab = 'field';
let started = false;
let lastFrame = 0;
let clock = 0;
let pendingBatch: RunSpinResult[] | null = null;
let pendingNudge: RunNudgeResult | null = null;
let hiddenUids = new Set<number>();
let summonTimers: number[] = [];

function clearSummonTimers(): void {
  for (const id of summonTimers) window.clearTimeout(id);
  summonTimers = [];
}
let playerMoved = false;
let pointerOnWorld = false;
let waveReportOpen = false;
let waveReportTimer = 0;
let liveDpsRefreshAt = 0;
let liveDpsOn = false;
let pipeMode = false;
let wiringFrom: number | null = null;
let wireCursor: { x: number; y: number } | null = null;
let hoverUnitUid: number | null = null;
let hoverPipe = -1;
let lastBattleData: BattleReportData | null = null;
let onboardingStep = -1;
let poolOpen = false;
let currentMerge: MergePreview | null = null;
type CodexCategory = 'units' | 'mobs' | 'items' | 'marks' | 'records';
let codexCategory: CodexCategory = 'units';
let selectedCodexId = 'coder';
let codexPage = 0;
let codexFilter = 'all';
let codexForm: 1 | 2 | 3 = 1;
let codexBranch: 'A' | 'B' = 'A';
let inspectorLockedUid: number | null = null;
let inspectorAnchor: AnchorRect | null = null;
let waveSig = '';
let lastMouse = { x: 0, y: 0 };
let layoutRaf = 0;
let railTelemetryOpen = false;
let railInspectorSel: { kind: 'ally' | 'enemy'; id: number } | null = null;
let railAcc = 0;
let startBtnSig = '';
let telemetryBtnSig = '';
let railTelemetryBuiltFor = '';
let railInspectorBuiltFor = '';

interface BattleReportData {
  wave: number;
  boss: string | null;
  elapsed: number;
  hp: number;
  maxHp: number;
  totalDealt: number;
  dmgTaken: number;
  dpsWindow: { t: number; dps: number; hot: boolean }[];
  eventLog: { time: number; tag: string; kind: string; detail: string }[];
  allies: { id: number; lineId: UnitLineId; quality: Quality; star: number; dealt: number; kills: number; hp: number; maxHp: number }[];
}

interface DragState {
  uid: number;
  x: number;
  y: number;
  startClientX: number;
  startClientY: number;
  moved: boolean;
  insideWorld: boolean;
  targetUid: number | null;
  mode: 'move' | 'star' | 'devour' | null;
  pointerId: number;
}

let dragging: DragState | null = null;
let rmClicks = 0;
let rmTimer = 0;
const resNums = new Map<string, HTMLElement>();
const tabButtons = new Map<SceneTab, HTMLButtonElement>();
const topCache = new Map<string, string>();

// ── 启动 ─────────────────────────────────────────────────────
export function boot(): void {
  drawBootArt();
  $('btn-start').addEventListener('click', startGame);
  const guide = $('btn-guide');
  const rules = $('boot-rules');
  guide.addEventListener('click', () => {
    const show = rules.hidden;
    rules.hidden = !show;
    guide.setAttribute('aria-expanded', String(show));
    sound.init();
    sound.click();
  });
  window.addEventListener('resize', scheduleLayoutSync);
  new ResizeObserver(scheduleLayoutSync).observe(el.stageFrame);
  new ResizeObserver(scheduleLayoutSync).observe(el.machineFrame);

  el.tooltip.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('[data-inspector-close]')) closeInspector();
  });

  const v9 = {
    state: () => ({
      wave: run.wave,
      act: run.act(),
      gold: run.gold,
      gems: run.gems,
      hp: battle ? battle.hp : run.hp,
      maxHp: run.maxHp,
      phase: run.phase,
      tab,
      temp: run.tempIndex,
      tempLabel: run.temp.label,
      hallucination: Math.round(run.hallucination),
      overload: run.hallucinationOverload,
      freeSpins: run.freeSpins,
      paidSpins: run.paidSpins,
      stageIndex: run.stageIndex,
      stageSpins: run.stageSpins,
      spinCost: run.spinCostPreview(),
      lastSpin: run.slot.lastPlan
        ? {
            wins: run.slot.lastPlan.wins.length,
            jackpot: run.slot.lastPlan.jackpot,
            apex: run.slot.lastPlan.apex,
            jokerEgg: run.slot.lastPlan.jokerEgg,
            grid: run.slot.lastPlan.grid,
          }
        : null,
      overdriveSpins: run.overdriveSpins,
      tomeCharge: run.tomeCharge,
      nudgesLeft: run.nudgesLeft,
      batch: run.batch,
      rates: run.rates(),
      rateBuff: { ...run.rateBuff },
      wildCards: run.wildCards,
      armedWild: run.armedWild,
      bountyChoices: [...run.bountyChoices],
      activeBounty: run.activeBounty,
      lastBountyResult: run.lastBountyResult,
      fineTuneUid: run.pendingFineTune,
      apexAwakened: [...run.apexAwakened],
      pipelineReady: run.pipelineFormationOk(),
      hasPrepChanges: run.hasPrepChanges(),
      pipes: run.pipes.map((x) => ({ ...x })),
      maxPipes: run.maxPipes,
      terminalUids: run.units.filter((u) => run.pipeTerminal(u.uid)).map((u) => u.uid),
      pipeMode,
      wiringFrom,
      canRestart: canRestartNow(),
      lineStats: Object.fromEntries(Object.entries(run.lineStats).map(([k, v]) => [k, { ...v }])),
      catQuest: run.catQuest,
      catQuestClaimed: run.catQuestClaimed,
      fishFed: run.fishFed,
      eggs: [...run.codex.data.eggs],
      popLock: run.popLock,
      tempLocked: run.tempLocked,
      healNerf: run.healNerf,
      liveDpsOn,
      onboardingStep,
      pop: run.fieldCount(),
      popCap: run.popCap,
      overCap: run.isOverCap(),
      spinCount: run.spinCount,
      spins: machine.spinning,
      units: run.units.map((u) => ({
        uid: u.uid,
        lineId: u.lineId,
        quality: u.quality,
        star: u.star,
        branch: u.branch ?? null,
        x: u.pos.x,
        y: u.pos.y,
        damage: u.damage,
        marks: u.marks,
        hallucinated: u.hallucinated,
      })),
      bag: run.bag.map((b) => ({ ...b })),
      shop: run.shopItems.map((s) => ({ ...s })),
      hidden: [...hiddenUids],
      petClicks: run.petClicks,
      battle: battle
        ? {
            pipes: battle.pipes.map((x) => ({ ...x })),
            terminalUids: [...battle.terminalUids],
            status: battle.status,
            kills: battle.kills,
            total: battle.total,
            elapsed: battle.elapsed,
            hp: battle.hp,
            coreDamage: battle.coreDamage,
            breachBites: battle.breachBites,
            popupBites: battle.popupBites,
            shieldsBroken: battle.shieldsBroken,
            skillCasts: battle.skillCasts,
            paused: battle.spawnPausedT,
            rush: battle.rushT,
            rush429: battle.rush429Triggered,
            oracleUsed: battle.oracleUsed,
            pipeline: battle.pipeline,
            boss: battle.boss ? battle.boss.name : null,
            lastSpawnAt: battle.lastSpawnAt,
            lastSpawnKind: battle.lastSpawnKind,
            hotfix: battle.hotfixActive,
            mireT: battle.mireT,
            twinT: battle.twinT,
            audit: battle.audit ? { ...battle.audit } : null,
            billing: battle.billingHeat(),
            mutationWarn: battle.mutationWarn ? { ...battle.mutationWarn } : null,
            eventLog: battle.eventLog.map((e) => ({ ...e })),
            enemiesInfo: battle.enemies.map((e) => ({
              mobId: e.mobId,
              variant: e.variant,
              shield: e.shield,
              billing: !!e.billing,
              isBoss: e.isBoss,
              hp: e.hp,
              maxHp: e.maxHp,
              spawnT: e.spawnT,
              x: e.x,
              y: e.y,
              speed: e.speed,
            })),
            dpsWindow: battle.dpsWindow.map((d) => ({ ...d })),
            dmgTaken: battle.dmgTaken,
            totalDealt: battle.totalDealt,
            allies: battle.allies.map((a) => ({
              id: a.id,
              hallu: a.hallu,
              distract: a.distractT,
              lineId: a.lineId,
              x: a.x,
              y: a.y,
              atk: a.atk,
              hp: a.hp,
              maxHp: a.maxHp,
              dealt: a.dealt,
              kills: a.kills,
              shield: a.shield,
              bannedT: a.bannedT,
              energy: a.energy,
              maxEnergy: a.maxEnergy,
              temp: a.temp,
              iters: a.lineId === 'rsi' ? a.atk : 0,
            })),
            enemies: battle.enemies.length,
          }
        : null,
      bossPair: { mid: run.bossPair.mid.id, final: run.bossPair.final.id },
      removed: [...run.removedSymbols],
      bestQuality: run.bestQuality,
      ending: run.ending,
      lastBattle: lastBattleData ? { ...lastBattleData, allies: lastBattleData.allies.map((a) => ({ ...a })), eventLog: lastBattleData.eventLog.map((e) => ({ ...e })), dpsWindow: lastBattleData.dpsWindow.map((d) => ({ ...d })) } : null,
      portalAnchor: started ? world.getPortalScreenAnchor() : null,
      waveReportOpen,
      mergePreview: currentMerge ? { ...currentMerge } : null,
      codexCategory,
      selectedCodexId,
    }),
    spin: () => doSpin(),
    nudge: (col: number) => doNudge(col),
    restartPrep: () => doRestartPrep(),
    restartScreen: () => (started ? world.getRestartScreenCenter() : null),
    taskbar: () => (started ? world.debugTaskbar() : null),
    startBattle: () => startBattle(),
    winBattle: () => {
      if (battle) battle.debugEndVictory();
    },
    castSkills: () => {
      if (!battle) return;
      for (const a of battle.allies) a.energy = a.maxEnergy;
    },
    fastForward: (seconds: number) => {
      if (!battle) return;
      const steps = Math.ceil(seconds / 0.05);
      for (let i = 0; i < steps && battle && battle.status === 'fighting'; i++) battle.update(0.05);
    },
    setHp: (v: number) => {
      if (battle) battle.hp = v;
    },
    weakenBattleAllies: (mult = 0.05) => {
      if (!battle) return false;
      for (const a of battle.allies) a.atk *= mult;
      return true;
    },
    settleNow: () => {
      for (let i = 0; i < 80 && machine.spinning; i++) machine.update(80, run);
    },
    setTab: (t: SceneTab) => setTab(t),
    buy: (index: number) => buyShopItem(index),
    openRemove: () => openRemovePop(),
    removeSymbol: (sym: SymbolId) => removeSymbol(sym),
    clickPet: () => doPet(),
    addUnit: (lineId: UnitLineId, quality: Quality, hallucinated = false) => {
      const spot = run.placeSummon(lineId, quality, hallucinated);
      renderDocks();
      updateTopbar(true);
      return !!spot.unit;
    },
    summonApex: (lineId: 'rsi' | 'pnp') => {
      const spot = run.placeSummon(lineId, 'prismatic');
      if (spot.unit) {
        world.popIn(spot.unit.uid);
        const p = world.toScreenPosition(spot.unit.pos.x, spot.unit.pos.y);
        fx.burst(p.x, p.y - 30, '#C026D3', 22, true);
      }
      updateTopbar(true);
      return spot.unit ? spot.unit.uid : null;
    },
    setBatch: (n: number) => {
      run.setBatch(n);
      updateTopbar(true);
    },
    resetSpinBuffs: () => {
      run.overdriveSpins = 0;
      run.freeSpins = 0;
      run.tomeCharge = 0;
      updateTopbar(true);
      renderDocks();
    },
    chooseFineTune: (branch: 'A' | 'B') => applyFineTuneChoice(branch),
    acceptBounty: (id: BountyId) => {
      const ok = run.acceptBounty(id);
      if (ok) {
        toast(`已接取工作流悬赏：${run.bountyDef(id).name}`, 'good');
        renderBountyLayer();
        updateTopbar(true);
        refreshTabs();
      }
      return ok;
    },
    setCatQuest: (id: 'noise' | 'fish' | 'marks') => {
      run.catQuest = id;
      run.catQuestClaimed = false;
      run.fishFed = 0;
      renderShop();
      return true;
    },
    claimCatQuest: () => {
      const res = run.claimCatQuest();
      if (res.ok) {
        renderShop();
        renderBag();
        updateTopbar(true);
      }
      return res;
    },
    feedFish: () => {
      const res = run.feedFish();
      if (res.ok) {
        renderShop();
        updateTopbar(true);
      }
      return res;
    },
    toggleReport: () => {
      if (!started) return;
      if (railTelemetryOpen) closeRailPane('telemetry');
      else openRailTelemetry();
    },
    openRules: () => openRules(),
    startOnboarding: () => startOnboarding(true),
    finishOnboarding: () => dismissOnboarding(true),
    setPos: (uid: number, x: number, y: number) => {
      run.setPos(uid, x, y);
    },
    clearField: () => {
      run.units = [];
      run.savePrepCheckpoint();
      renderDocks();
      updateTopbar(true);
    },
    recycleUnit: (uid: number) => run.recycleUnit(uid),
    grantWild: (n = 1) => {
      run.addWildCards(n);
      renderDocks();
      updateTopbar(true);
      return run.wildCards;
    },
    armWild: () => {
      run.setArmedWild(true);
      renderDocks();
      return run.armedWild;
    },
    symbols: () => SYMBOLS.map((s) => ({ id: s.id, tier: s.tier, kind: s.kind, weight: s.weight })),
    spinOnce: () => {
      const r = run.spin();
      if (!r) return null;
      return {
        cost: r.outcome.cost,
        gold: r.outcome.reward.gold,
        gems: r.outcome.reward.gems,
        wins: r.outcome.plan.wins.map((w) => ({ kind: w.kind, symbol: w.symbol, quality: w.quality })),
        grid: r.outcome.plan.grid,
      };
    },
    addItem: (itemId: string) => {
      const res = run.addItem(itemId);
      renderBag();
      updateTopbar(true);
      return res;
    },
    setRateBuff: (spins: number, legendary?: number, prismatic?: number, minRare = false) => {
      run.rateBuff = { spins, legendary, prismatic, minRare };
      updateTopbar(true);
    },
    clearBounty: () => {
      run.activeBounty = null;
      run.bountyChoices = BOUNTIES.map((b) => b.id);
      renderBountyLayer();
      refreshTabs();
      return true;
    },
    forceBounty: (id: BountyId) => {
      run.bountyChoices = [id];
      const ok = run.acceptBounty(id);
      renderBountyLayer();
      updateTopbar(true);
      refreshTabs();
      return ok;
    },
    debugRush429: () => {
      if (!battle) return false;
      battle.debugRush429();
      return true;
    },
    fineTuneDemo: () => {
      if (run.fieldCount() >= run.popCap) {
        const field = run.fieldUnits();
        run.units = run.units.filter((u) => u.uid !== field[field.length - 1].uid);
      }
      const a = run.placeSummon('coder', 'rare');
      const b = run.placeSummon('coder', 'rare');
      if (a.unit && b.unit) {
        run.tryMerge(a.unit.uid, b.unit.uid);
        renderFineTune();
      }
      return run.pendingFineTune;
    },
    unitScreen: (uid: number) => {
      const u = run.units.find((x) => x.uid === uid);
      if (!u) return null;
      return world.toScreenPosition(u.pos.x, u.pos.y);
    },
    battleAllyScreen: (id: number) => {
      const a = battle?.allies.find((x) => x.id === id);
      if (!a) return null;
      return world.toScreenPosition(a.x, a.y);
    },
    pipeAdd: (fromUid: number, toUid: number) => {
      const res = run.addPipe(fromUid, toUid);
      if (res.ok) renderDocks();
      return res;
    },
    pipeClear: () => {
      run.clearPipes();
      renderDocks();
    },
    pipeScreen: (index: number) => {
      const link = run.pipes[index];
      if (!link) return null;
      const a = run.units.find((u) => u.uid === link.fromUid);
      const b = run.units.find((u) => u.uid === link.toUid);
      if (!a || !b) return null;
      const pa = world.toScreenPosition(a.pos.x, a.pos.y);
      const pb = world.toScreenPosition(b.pos.x, b.pos.y);
      return { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 4 + (Math.min(pa.y, pb.y) - 26) / 2 };
    },
    recycleSlotScreen: () => {
      const r = el.recycleSlot.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    },
    leverScreen: () => machine.leverScreen(),
    nudgeScreen: (col: number) => machine.nudgeScreen(col),
    petScreen: () => machine.petScreen(),
    tempScreen: (index: number) => {
      const btn = el.topbar.querySelector<HTMLElement>(`[data-temp="${Math.max(0, Math.min(2, index))}"]`);
      const r = btn ? btn.getBoundingClientRect() : el.topbar.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    },
    halluScreen: () => {
      const bar = el.topbar.querySelector<HTMLElement>('.overheat-bar');
      const r = bar ? bar.getBoundingClientRect() : el.topbar.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    },
    portalScreen: () => {
      if (!started) return null;
      const r = el.startWaveBtn.getBoundingClientRect();
      if (!el.startWaveBtn.hidden && r.width > 0) return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      return world.getPortalScreenAnchor();
    },
    portalGateScreen: () => (started ? world.getPortalGateScreen() : null),
    portalCrownScreen: () => (started ? world.getPortalCrownScreen() : null),
    portalHitTest: (x: number, y: number) => world.portalHit(x, y),
    soundMode: () => sound.getMode(),
    heroSpriteSize: (id: UnitLineId, star = 1) => getHeroSprite(id, star).canvas.width,
    leverBallScreen: () => (started ? machine.leverBallScreen() : null),
    leverBallLive: () => (started ? machine.leverBallLive() : null),
    enemySpriteSize: (id: MobId) => getEnemySprite(id).canvas.width,
    bossSpriteSize: (id: BossId) => getBossSprite(id).canvas.width,
    spriteStats: (kind: 'hero' | 'enemy' | 'boss', id: string) => {
      const sprite =
        kind === 'hero'
          ? getHeroSprite(id as UnitLineId, 3)
          : kind === 'enemy'
            ? getEnemySprite(id as MobId)
            : getBossSprite(id as BossId);
      const { width, height } = sprite.canvas;
      const data = sprite.canvas.getContext('2d')!.getImageData(0, 0, width, height).data;
      let on = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 20) on++;
      return { w: width, h: height, coverage: on / (width * height) };
    },
    unlockCodexAll: () => {
      for (const l of UNIT_LINES) run.codex.seeUnit(l.id);
      for (const m of MOBS) run.codex.seeMob(m.id);
      for (const b of BOSSES) run.codex.seeBoss(b.id);
      for (const it of ITEMS) run.codex.seeItem(it.id);
      renderStats();
    },
    spriteAudit: () => {
      const stats = (sprite: { canvas: HTMLCanvasElement }) => {
        const { width, height } = sprite.canvas;
        const data = sprite.canvas.getContext('2d')!.getImageData(0, 0, width, height).data;
        let on = 0;
        for (let i = 3; i < data.length; i += 4) if (data[i] > 20) on++;
        return { id: '', w: width, h: height, coverage: on / (width * height) };
      };
      return {
        heroes: UNIT_LINES.map((l) => ({ ...stats(getHeroSprite(l.id, 3)), id: l.id })),
        enemies: MOBS.map((m) => ({ ...stats(getEnemySprite(m.id)), id: m.id })),
        bosses: BOSSES.map((b) => ({ ...stats(getBossSprite(b.id)), id: b.id })),
      };
    },
    contentCounts: () => ({ units: UNIT_LINES.length, mobs: MOBS.length, bosses: BOSSES.length, bounties: BOUNTIES.length }),
    forceBossPair: (mid: BossId, final: BossId) => {
      run.bossPair = { mid: BOSS_BY_ID[mid], final: BOSS_BY_ID[final] };
      battle = null;
      updateTopbar(true);
      renderWaveProgress(true);
      return true;
    },
    minSeparation: () => {
      if (!battle) return null;
      const allies = battle.allies.filter((a) => !a.temp);
      const enemies = battle.enemies.filter((e) => !e.isBoss);
      const minOf = (arr: { x: number; y: number }[]): number => {
        let min = 9;
        for (let i = 0; i < arr.length; i++) {
          for (let j = i + 1; j < arr.length; j++) {
            min = Math.min(min, Math.hypot((arr[i].x - arr[j].x) * 1.6, arr[i].y - arr[j].y));
          }
        }
        return min;
      };
      return { allies: minOf(allies), enemies: minOf(enemies) };
    },
    fishState: () => ({ fed: run.fishFed, claimed: run.catQuestClaimed, wild: run.wildCards }),
    setTemp: (index: number) => applyTemp(index, true),
    setHallucination: (value: number) => {
      run.hallucination = Math.max(0, Math.min(100, value));
    },
    clearFx: () => {
      fx.clear();
      run.overdriveSpins = 0;
      updateTopbar(true);
    },
    forceMutation: (id: 'twin' | 'hotfix' | 'mire' | 'audit' | 'billing') => {
      battle?.debugActivateMutation(id);
    },
    spawnExtra: (count = 3, mob = 'voice') => {
      battle?.spawnExtra(count, mob as never, 'mutated');
    },
    boostUnit: (uid: number, star: number, absorbHp: number, marks: string[]) => {
      const u = run.units.find((x) => x.uid === uid);
      if (!u) return false;
      u.star = Math.max(1, Math.min(3, star));
      u.absorbHp = absorbHp;
      u.absorbAtk = absorbHp > 0 ? 20 : 0;
      u.maxHp = Math.round(u.maxHp * (1 + absorbHp / 220));
      u.marks = marks as typeof u.marks;
      if (u.star >= 2 && !u.branch && u.lineId !== 'rsi' && u.lineId !== 'pnp') u.branch = 'A';
      updateTopbar(true);
      return true;
    },
    rmrfButton: () => {
      const btn = el.shopLayer.querySelector<HTMLElement>('.rmrf-btn');
      if (!btn) return null;
      const r = btn.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    },
    overdrive: () => {
      run.chargeTome(5);
      fx.overdrive();
      sound.overdrive();
      updateTopbar(true);
    },
    addCurrency: (gold: number, gems: number) => {
      run.gold += gold;
      run.gems += gems;
      updateTopbar(true);
      renderShop();
    },
    debugSetWave: (w: number) => {
      run.wave = Math.max(1, Math.min(10, w));
      run.phase = 'prep';
      run.stageIndex = Math.floor((run.wave - 1) / 5);
      run.stageSpins = 0;
      run.popLock = 0;
      run.tempLocked = false;
      run.healNerf = false;
      battle = null;
      hideTooltip();
      run.totalThisWave = waveTotal(run.wave);
      run.rollShop();
      run.savePrepCheckpoint();
      closeWaveReport();
      renderShop();
      updateTopbar(true);
      renderWaveProgress(true);
    },
    hideTooltip: () => closeInspector(),
    closeWaveReport: () => closeWaveReport(),
    poolScreen: () => machine.poolScreen(),
  };
  (window as unknown as { __v9: typeof v9 }).__v9 = v9;
}

let bootRaf = 0;
let bootCodexShown = false;

function bootCodexProgress(): { seen: number; total: number } {
  try {
    const raw = localStorage.getItem('subagent-os.codex.v1');
    if (!raw) return { seen: 0, total: CODEX_TOTALS.units };
    const parsed = JSON.parse(raw) as { units?: string[] };
    return { seen: Array.isArray(parsed.units) ? parsed.units.length : 0, total: CODEX_TOTALS.units };
  } catch {
    return { seen: 0, total: CODEX_TOTALS.units };
  }
}

function updateBootCodex(): void {
  if (bootCodexShown) return;
  bootCodexShown = true;
  const { seen, total } = bootCodexProgress();
  const count = document.getElementById('boot-codex-count');
  const fill = document.getElementById('boot-codex-fill');
  if (count) count.textContent = `已点亮 ${seen} / ${total} 位 Subagent · 异种工单与 Boss 图鉴同步收录`;
  if (fill) (fill as HTMLElement).style.width = `${Math.round((seen / Math.max(1, total)) * 100)}%`;
}

/** 520×320 动态像素微缩战场剧场：CRT 画框内两帧循环对峙场景。 */
function drawBootArt(): void {
  updateBootCodex();
  const canvas = el.bootCanvas;
  const W = 520;
  const H = 320;
  const dpr = 2;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const t0 = performance.now();
  const draw = (now: number): void => {
    renderBootFrame(ctx, W, H, (now - t0) / 1000);
    if (!el.boot.hidden) bootRaf = requestAnimationFrame(draw);
  };
  bootRaf = requestAnimationFrame(draw);
}

function renderBootFrame(ctx: CanvasRenderingContext2D, W: number, H: number, t: number): void {
  const frame = Math.floor(t * 2) % 2;
  ctx.clearRect(0, 0, W, H);
  // ── 立体 CRT 画框 ──────────────────────────────────────────
  const bez = ctx.createLinearGradient(0, 0, 0, H);
  bez.addColorStop(0, '#343A46');
  bez.addColorStop(1, '#1E222B');
  ctx.fillStyle = bez;
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 14);
  ctx.fill();
  ctx.strokeStyle = '#0F131B';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(18, 3, W - 36, 1);
  // 底部铭牌与电源灯
  ctx.fillStyle = '#8A93A2';
  ctx.font = '700 8px "Cascadia Mono", Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SUBAGENT.OS · LIVE MICRO THEATER', 22, H - 8);
  ctx.fillStyle = Math.floor(t * 1.2) % 2 === 0 ? '#7DE3BC' : '#3FA97A';
  ctx.beginPath();
  ctx.arc(W - 26, H - 8, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0B0F16';
  ctx.fillRect(W - 74, H - 11, 22, 2);
  ctx.fillRect(W - 74, H - 7, 22, 2);
  // ── 屏幕 ──────────────────────────────────────────────────
  const SX = 14;
  const SY = 12;
  const SW = W - 28;
  const SH = H - 32;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(SX, SY, SW, SH, 9);
  ctx.clip();
  const groundY = SY + Math.max(200, SH - 60);
  // 天空像素色带
  const sky = [
    ['#4E7FB5', 0, 60],
    ['#6797C6', 60, 62],
    ['#8AB5D8', 122, 44],
    ['#B4D2E6', 166, 34],
  ] as const;
  for (const [color, off, hh] of sky) {
    ctx.fillStyle = color;
    ctx.fillRect(SX, SY + (off / 244) * SH * 0.82, SW, Math.ceil((hh / 244) * SH * 0.82) + 1);
  }
  // 云朵（像素块）
  const clouds = [
    [68, 54, 1.0],
    [210, 40, 0.7],
    [352, 68, 0.9],
  ] as const;
  ctx.fillStyle = 'rgba(250,252,255,0.85)';
  for (const [cx, cy, s] of clouds) {
    const drift = ((t * 7 * s) % 60) - 30;
    ctx.fillRect(cx + drift, cy, 46 * s, 7 * s);
    ctx.fillRect(cx + 10 + drift, cy - 7 * s, 26 * s, 7 * s);
    ctx.fillRect(cx + 18 + drift, cy + 7 * s, 34 * s, 5 * s);
  }
  // 二进制星屑
  ctx.font = '700 7px "Cascadia Mono", Consolas, monospace';
  for (let i = 0; i < 12; i++) {
    const bx = SX + 20 + ((i * 97 + Math.sin(t * 0.6 + i) * 12) % (SW - 40));
    const by = SY + 16 + ((i * 41 + t * (14 + (i % 3) * 6)) % 140);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(180,220,255,0.55)' : 'rgba(255,255,255,0.3)';
    ctx.fillText(i % 2 === 0 ? '1' : '0', bx, by);
    ctx.fillText(i % 2 === 0 ? '0' : '1', bx + 4, by + 8);
  }
  // 草坡双色地平线
  const grassTop = groundY - 26;
  ctx.fillStyle = '#5B9E3E';
  ctx.fillRect(SX, grassTop, SW, SH - (grassTop - SY));
  ctx.fillStyle = '#6FB449';
  ctx.beginPath();
  ctx.moveTo(SX, grassTop + 8);
  for (let x = 0; x <= SW; x += 16) {
    ctx.lineTo(SX + x, grassTop + 2 + Math.round(Math.sin(x * 0.12) * 3) + (x % 32 === 0 ? -2 : 0));
  }
  ctx.lineTo(SX + SW, SY + SH);
  ctx.lineTo(SX, SY + SH);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4C8C34';
  for (let i = 0; i < 46; i++) {
    const gx = SX + ((i * 53) % SW);
    const gy = grassTop + 10 + ((i * 29) % (SH - (grassTop - SY) - 14));
    ctx.fillRect(gx, gy, 2, 1);
  }
  // ── 左侧 LOCALHOST CORE ──────────────────────────────────
  const coreX = SX + 54;
  const coreBase = groundY - 4;
  ctx.fillStyle = 'rgba(20,26,20,0.22)';
  ctx.fillRect(coreX - 34, coreBase + 2, 68, 5);
  ctx.fillStyle = '#2B313C';
  ctx.beginPath();
  ctx.roundRect(coreX - 30, coreBase - 58, 60, 58, 3);
  ctx.fill();
  ctx.strokeStyle = '#0F131B';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#3A424F';
  for (let i = 0; i < 3; i++) ctx.fillRect(coreX - 24, coreBase - 50 + i * 14, 20, 9);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i === 0 ? '#7DE3BC' : i === 1 ? '#FBBF24' : '#67E8F9';
    const blink = Math.floor(t * 3 + i) % 2 === 0;
    if (blink) ctx.fillRect(coreX - 20, coreBase - 47 + i * 14, 2, 2);
    ctx.fillRect(coreX - 15, coreBase - 47 + i * 14, 2, 2);
  }
  ctx.fillStyle = '#1B202A';
  ctx.fillRect(coreX - 26, coreBase - 44, 10, 40);
  // 顶部算力水晶
  const coreGlow = 0.55 + Math.sin(t * 3) * 0.25;
  ctx.fillStyle = `rgba(103,232,249,${coreGlow * 0.4})`;
  ctx.beginPath();
  ctx.arc(coreX, coreBase - 72, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#67E8F9';
  ctx.beginPath();
  ctx.moveTo(coreX, coreBase - 86);
  ctx.lineTo(coreX + 7, coreBase - 72);
  ctx.lineTo(coreX, coreBase - 58);
  ctx.lineTo(coreX - 7, coreBase - 72);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#E0F9FF';
  ctx.fillRect(coreX - 2, coreBase - 80, 3, 12);
  // 装甲血条
  ctx.fillStyle = 'rgba(12,16,22,0.78)';
  ctx.beginPath();
  ctx.roundRect(coreX - 40, coreBase - 108, 80, 15, 4);
  ctx.fill();
  ctx.strokeStyle = '#F2D28A';
  ctx.lineWidth = 1;
  ctx.stroke();
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i < 8 ? '#7DE3BC' : i < 9 ? '#FBBF24' : '#E04832';
    ctx.fillRect(coreX - 36 + i * 7.2, coreBase - 104, 5.4, 7);
  }
  ctx.fillStyle = '#FBF6E8';
  ctx.font = '700 6px "Arial Rounded MT Bold", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LOCALHOST CORE 8/10', coreX, coreBase - 113);
  // ── 我方 4 名主力 ────────────────────────────────────────
  const allies: { line: UnitLineId; x: number; size: number; star: 1 | 2 | 3; float?: number }[] = [
    { line: 'firewall', x: SX + 132, size: 54, star: 2 },
    { line: 'regex', x: SX + 186, size: 50, star: 2 },
    { line: 'coder', x: SX + 240, size: 50, star: 2 },
    { line: 'rag', x: SX + 292, size: 46, star: 2, float: 4 },
  ];
  for (const a of allies) {
    const bob = frame === 1 ? 1 : 0;
    const fy = a.float ? Math.round(Math.sin(t * 2.4) * 2) : 0;
    const bottom = groundY + 6 - (a.float ?? 0) + bob + fy;
    ctx.fillStyle = 'rgba(20,26,20,0.22)';
    ctx.beginPath();
    ctx.ellipse(a.x, groundY + 9, a.size * 0.3, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    drawSprite(ctx, getHeroSprite(a.line, a.star), a.x - a.size / 2, bottom - a.size, a.size, a.size);
  }
  // 码农全息键盘盾墙
  ctx.fillStyle = 'rgba(103,232,249,0.28)';
  ctx.fillRect(SX + 210, groundY - 20, 62, 18);
  ctx.strokeStyle = 'rgba(103,232,249,0.55)';
  ctx.strokeRect(SX + 210.5, groundY - 19.5, 61, 17);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#67E8F9' : '#A78BFA';
    ctx.fillRect(SX + 214 + i * 11, groundY - 16, 7, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(SX + 214 + i * 11, groundY - 16, 7, 1);
  }
  // ── 大肥鱼挥手彩蛋（左下角） ─────────────────────────────
  const fishX = SX + 16;
  const fishY = groundY + 14;
  const wave = Math.sin(t * 5) * 2;
  ctx.fillStyle = 'rgba(20,30,40,0.2)';
  ctx.beginPath();
  ctx.ellipse(fishX + 16, fishY + 3, 18, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2E6F94';
  ctx.beginPath();
  ctx.ellipse(fishX + 15, fishY - 9, 17, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3E8CB5';
  ctx.beginPath();
  ctx.ellipse(fishX + 14, fishY - 12, 13, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8FD3E8';
  ctx.beginPath();
  ctx.ellipse(fishX + 10, fishY - 15, 7, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1C4A63';
  ctx.beginPath();
  ctx.moveTo(fishX - 2, fishY - 10);
  ctx.lineTo(fishX - 10, fishY - 18);
  ctx.lineTo(fishX - 11, fishY - 6);
  ctx.closePath();
  ctx.fill();
  // 眼睛与嘴
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(fishX + 22, fishY - 13, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#10202C';
  ctx.beginPath();
  ctx.arc(fishX + 23, fishY - 13, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#163A4E';
  ctx.fillRect(fishX + 24, fishY - 6, 4, 2);
  // 挥手鱼鳍
  ctx.strokeStyle = '#3E8CB5';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(fishX + 24, fishY - 6);
  ctx.lineTo(fishX + 32, fishY - 14 + wave);
  ctx.stroke();
  ctx.fillStyle = '#8FD3E8';
  ctx.beginPath();
  ctx.arc(fishX + 33, fishY - 15 + wave, 3, 0, Math.PI * 2);
  ctx.fill();
  // ── 右侧 INGRESS GATE ────────────────────────────────────
  const gateX = SX + SW - 96;
  const gateBase = groundY + 6;
  // 传送漩涡
  const swirl = ctx.createRadialGradient(gateX + 36, gateBase - 48, 4, gateX + 36, gateBase - 48, 40);
  swirl.addColorStop(0, '#D8B4FE');
  swirl.addColorStop(0.4, '#7C3AED');
  swirl.addColorStop(0.75, '#3B1D6E');
  swirl.addColorStop(1, '#141020');
  ctx.fillStyle = swirl;
  ctx.fillRect(gateX + 4, gateBase - 88, 64, 88);
  for (let i = 0; i < 18; i++) {
    const an = i * 0.52 + t * (1.2 + (i % 3) * 0.4);
    const rad = 6 + ((i * 7 + t * 22) % 30);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(216,180,254,0.8)' : 'rgba(124,58,237,0.7)';
    ctx.fillRect(gateX + 36 + Math.cos(an) * rad - 1, gateBase - 48 + Math.sin(an) * rad - 1, 2, 2);
  }
  // 门框
  ctx.fillStyle = '#3A424F';
  ctx.fillRect(gateX, gateBase - 96, 8, 96);
  ctx.fillRect(gateX + 64, gateBase - 96, 8, 96);
  ctx.fillStyle = '#565F70';
  ctx.fillRect(gateX - 6, gateBase - 102, 84, 8);
  ctx.fillStyle = '#1E242E';
  ctx.fillRect(gateX + 8, gateBase - 94, 56, 90);
  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.arc(gateX + 4, gateBase - 100, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(gateX + 68, gateBase - 100, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // 斜纹坡道
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#C9A227' : '#232830';
    ctx.beginPath();
    ctx.moveTo(gateX + 4 + i * 10, gateBase - 10);
    ctx.lineTo(gateX + 10 + i * 10, gateBase - 10);
    ctx.lineTo(gateX + 2 + i * 10, gateBase + 6);
    ctx.lineTo(gateX - 4 + i * 10, gateBase + 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#141923';
  ctx.fillRect(gateX - 2, gateBase - 13, 78, 4);
  ctx.fillStyle = '#FBF6E8';
  ctx.font = '700 6px "Arial Rounded MT Bold", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('INGRESS GATE', gateX + 38, gateBase + 16);
  // ── 敌方：语音条 / 大饼 / 蓝屏死神投影 ──────────────────
  const enemies: { id: MobId; x: number; size: number }[] = [
    { id: 'voice', x: gateX - 40, size: 34 },
    { id: 'pie', x: gateX - 76, size: 32 },
  ];
  for (const e of enemies) {
    const bob = frame === 1 ? 1 : 0;
    const jitter = Math.round(Math.sin(t * 6 + e.x) * 1.2);
    ctx.fillStyle = 'rgba(20,26,20,0.2)';
    ctx.beginPath();
    ctx.ellipse(e.x, groundY + 9, e.size * 0.3, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    drawSprite(ctx, getEnemySprite(e.id, frame), e.x - e.size / 2, groundY + 6 - e.size + bob + jitter, e.size, e.size, true);
  }
  // 蓝屏死神投影
  const bsodY = SY + 108 + Math.round(Math.sin(t * 1.6) * 3);
  ctx.fillStyle = 'rgba(60,80,160,0.18)';
  ctx.beginPath();
  ctx.ellipse(gateX - 6, bsodY + 46, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  drawSprite(ctx, getBossSprite('bsod', frame), gateX - 34, bsodY, 58, 58, true, 0.92);
  ctx.fillStyle = 'rgba(118,150,255,0.16)';
  ctx.fillRect(gateX - 38, bsodY - 4, 66, 66);
  // 弹幕：狙击激光 & 敌方能量弹
  const boltY = groundY - 24;
  ctx.save();
  ctx.globalAlpha = 0.8;
  const boltX = SX + 60 + ((t * 190) % 260);
  ctx.fillStyle = '#67E8F9';
  ctx.fillRect(boltX, boltY - 8, 26, 2);
  ctx.fillStyle = '#E0F9FF';
  ctx.fillRect(boltX + 18, boltY - 8.5, 8, 1);
  ctx.restore();
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.6 + i / 3) % 1;
    const ex = gateX - 20 - p * 150;
    const ey = groundY - 30 - Math.sin(p * Math.PI) * 26;
    ctx.fillStyle = i % 2 === 0 ? '#F87171' : '#C084FC';
    ctx.beginPath();
    ctx.arc(ex, ey, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // 伤害跳字
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.9 + i * 0.37) % 1;
    const alpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
    const dx = gateX - 42 + i * 14;
    const dy = groundY - 44 - p * 30;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '800 11px "Arial Rounded MT Bold", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(20,16,24,0.9)';
    ctx.lineWidth = 3;
    ctx.strokeText(i === 1 ? 'CRIT -248' : '-96', dx, dy);
    ctx.fillStyle = i === 1 ? '#FFD166' : '#FFFFFF';
    ctx.fillText(i === 1 ? 'CRIT -248' : '-96', dx, dy);
    ctx.restore();
  }
  // 星屑粒子
  for (let i = 0; i < 7; i++) {
    const px = SX + 40 + ((i * 83 + Math.sin(t * 1.3 + i * 1.7) * 20 + 260) % (SW - 60));
    const py = SY + 30 + ((i * 47 + Math.cos(t * 0.9 + i) * 14 + 160) % 150);
    const size = i % 3 === 0 ? 2 : 1;
    ctx.fillStyle = i % 3 === 0 ? '#FCD34D' : i % 3 === 1 ? '#67E8F9' : '#F0ABFC';
    ctx.fillRect(px, py, size + 1, size + 1);
  }
  // CRT 扫描线
  ctx.fillStyle = 'rgba(8,12,20,0.06)';
  for (let y = SY; y < SY + SH; y += 3) ctx.fillRect(SX, y, SW, 1);
  ctx.restore();
}

function startGame(): void {
  sound.init();
  sound.setScene('prep');
  if (bootRaf) {
    cancelAnimationFrame(bootRaf);
    bootRaf = 0;
  }
  el.boot.hidden = true;
  el.game.hidden = false;
  started = true;
  fx = new FxLayer(el.fxCanvas);
  world = new WorldRenderer(el.worldCanvas);
  machine = new MachineRenderer(el.machineCanvas, {
    onLever: doSpin,
    onNudge: doNudge,
    onNudgeSettled: handleNudgeSettled,
    onPet: doPet,
    onBatch: () => {
      if (machine.spinning || machine.nudgeBusy) return;
      run.setBatch(run.batch === 1 ? 2 : run.batch === 2 ? 3 : 1);
      sound.click();
      updateTopbar(true);
    },
    onHover: handleMachineHover,
    onStop: (c) => sound.reelStop(c),
    onSettled: handleSpinSettled,
    onBite: () => sound.clunk(),
    onPool: () => togglePoolPanel(),
    onTick: () => sound.reelTick(),
  });
  buildTopbar();
  buildTabs();
  bindItemBar();

  bindShopEvents();
  bindStatsEvents();
  bindWaveReport();
  bindWorldEvents();
  bindKeyboard();
  bindFineTuneEvents();
  bindBountyLayer();
  bindReportLayer();
  bindDockEvents();
  bindLiveToggle();
  bindRailEvents();
  bindRulesEvents();
  resetRun();
  lastFrame = performance.now();
  requestAnimationFrame(frame);
  window.setTimeout(() => toast('拉下机械拉杆 · 3×3 暖白滚筒已就绪 · 战斗数据在右上「📊 遥测」随时查看', 'good'), 600);
  window.setTimeout(() => maybeShowOnboarding(), 900);
}

function resetRun(): void {
  clearSummonTimers();
  run = new Run();
  battle = null;
  pendingBatch = null;
  pendingNudge = null;
  hiddenUids.clear();
  dragging = null;
  rmClicks = 0;
  tab = 'field';
  sound.setScene('prep');
  pipeMode = false;
  cancelWiring();
  machine.reset();
  fx.clear();
  el.overlay.hidden = true;
  el.stageBadge.hidden = true;
  closeWaveReport();
  closePoolPanel();
  closeInspector();
  currentMerge = null;
  el.mergePreview.hidden = true;
  el.fineTune.hidden = true;
  el.rulesModal.hidden = true;
  dismissOnboarding(false);
  codexFilter = 'all';
  codexPage = 0;
  codexForm = 1;
  codexBranch = 'A';
  codexCategory = 'units';
  selectedCodexId = 'coder';
  renderBag();
  renderShop();
  renderStats();
  renderDocks();
  renderBountyLayer();
  renderReportPage();
  renderFineTune();
  closeRail();
  setTab('field');
  updateTopbar(true);
  renderWaveProgress(true);
  fitMachine();
}

// ── 主循环 ───────────────────────────────────────────────────
function frame(now: number): void {
  if (!started) return;
  const dt = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 0.016;
  lastFrame = now;
  clock += dt;
  run.tickHallucination(dt);
  if (battle) {
    battle.halluOverload = run.hallucinationOverload;
    battle.update(dt);
    if (battle.billingHeat()) run.addHallucination(1.6 * dt);
    if (battle.tokenDrops > 0) {
      run.gold += battle.tokenDrops;
      battle.tokenDrops = 0;
      updateTopbar(true);
    }
    if (battle.status !== 'fighting') {
      const won = battle.status === 'victory';
      finishBattle(won);
    }
  }
  machine.update(dt * 1000, run);
  machine.render(run);
  const canRestart = canRestartNow();
  const hoverRestart = canRestart && tab === 'field' && pointerOnWorld && world.restartHit(lastMouse.x, lastMouse.y);
  if (tab === 'field' || tab === 'shop') {
    world.render(
      run,
      battle,
      tab,
      clock,
      dragging ? dragVisual() : null,
      { x: lastMouse.x, y: lastMouse.y, inside: playerMoved },
      hiddenUids,
      { can: canRestart, hover: hoverRestart },
      { fromUid: wiringFrom, hoverUid: hoverUnitUid, hoverPipe, cursor: wireCursor },
    );
  }
  fx.update(dt);
  fx.render();
  refreshTopbar();
  renderWaveProgress();
  refreshTabs();
  renderStartButton();
  renderTelemetryButton();
  if (tab === 'field') {
    el.recycleSlot.classList.toggle('drag-ready', !!dragging);
    if (dragging) {
      const du = run.units.find((u) => u.uid === dragging?.uid);
      const refund = du ? (du.star >= 3 ? 260 : du.star === 2 ? 120 : 50) : 0;
      el.recyclePreview.textContent = `松手回收 → +${refund} Token`;
    } else {
      el.recyclePreview.textContent = '★1:50 / ★2:120 / ★3:260';
    }
    railAcc += dt;
    if (railAcc >= 0.2) {
      railAcc = 0;
      if (railTelemetryOpen) {
        const sig = `${telemetryMode()}:${battle ? battle.wave : run.wave}:${run.phase}:${run.units.length}:${battle ? battle.allies.length : 0}`;
        if (sig !== railTelemetryBuiltFor) buildRailTelemetry();
        syncRailTelemetry();
      }
      if (railInspectorSel) {
        const sig = `${railInspectorSel.kind}:${railInspectorSel.id}:${battle ? battle.wave : 'prep'}`;
        if (sig !== railInspectorBuiltFor) buildRailInspector();
        syncRailInspector();
      }
    }
  }
  if (liveDpsOn && battle && tab === 'field' && performance.now() - liveDpsRefreshAt > 250) {
    liveDpsRefreshAt = performance.now();
    renderLiveDps();
  }
  requestAnimationFrame(frame);
}

function dragVisual(): DragVisual | null {
  if (!dragging || !dragging.insideWorld) return null;
  return {
    uid: dragging.uid,
    x: dragging.x,
    y: dragging.y,
    targetUid: dragging.targetUid,
    mode: dragging.mode,
  };
}

function fitMachine(): void {
  if (!machine) return;
  machine.resize();
}

function scheduleLayoutSync(): void {
  if (!started || layoutRaf) return;
  layoutRaf = requestAnimationFrame(() => {
    layoutRaf = 0;
    fitMachine();
    world.resize();
    fx.resize();
    if (!el.tooltip.hidden) positionTooltip();
    if (onboardingStep >= 0) renderOnboardingStep();
  });
}

// ── 顶栏：贴顶无外框平铺通栏 ────────────────────────────────
const tempButtons = new Map<number, HTMLButtonElement>();
let overheatFill: HTMLElement | null = null;
let overheatWrap: HTMLElement | null = null;
let waveTagEl: HTMLElement | null = null;
let waveTicksEl: HTMLElement | null = null;

function buildTopbar(): void {
  el.topbar.innerHTML = '';
  tempButtons.clear();
  const brand = document.createElement('div');
  brand.className = 'tb-brand';
  const ticks = Array.from({ length: 10 }, () => '<i></i>').join('');
  brand.innerHTML = `<b class="tb-logo">SUBAGENT<span>.OS</span></b>
    <span class="wave-capsule" title="关卡进度：当前波次 / 10"><span class="tb-wave">WAVE 1/10</span><span class="wave-ticks" aria-hidden="true">${ticks}</span></span>`;
  waveTagEl = brand.querySelector('.tb-wave');
  waveTicksEl = brand.querySelector('.wave-ticks');
  el.topbar.appendChild(brand);

  const resGroup = document.createElement('div');
  resGroup.className = 'tb-res';
  const defs = [
    { key: 'gold', icon: 'gold', cls: 'gold', label: 'Token' },
    { key: 'hp', icon: 'heart', cls: 'hp', label: '核心' },
    { key: 'pop', icon: 'pop', cls: 'pop', label: '阵容' },
    { key: 'gem', icon: 'gem', cls: 'gem', label: '晶石' },
    { key: 'kills', icon: 'skull', cls: 'kills', label: '本波歼敌' },
  ];
  for (const def of defs) {
    const group = document.createElement('div');
    group.className = `res ${def.cls}`;
    group.dataset.key = def.key;
    const icon = uiIconCanvas(def.icon, 24);
    const text = document.createElement('span');
    text.className = 'res-text';
    const label = document.createElement('span');
    label.className = 'res-label';
    label.textContent = def.label;
    const num = document.createElement('span');
    num.className = 'res-num';
    num.textContent = '0';
    text.append(label, num);
    group.append(icon, text);
    group.addEventListener('mouseenter', () => showTooltip(resourceTooltip(def.key), false, group.getBoundingClientRect()));
    group.addEventListener('mouseleave', hideTooltip);
    resGroup.appendChild(group);
    resNums.set(def.key, num);
  }
  el.topbar.appendChild(resGroup);

  const right = document.createElement('div');
  right.className = 'tb-right';
  const mode = document.createElement('div');
  mode.className = 'runmode';
  const modeLabel = document.createElement('span');
  modeLabel.className = 'runmode-label';
  modeLabel.textContent = '运行模式';
  mode.appendChild(modeLabel);
  const seg = document.createElement('div');
  seg.className = 'runmode-seg';
  TEMPS.forEach((t, i) => {
    const btn = document.createElement('button');
    btn.className = 'runmode-btn';
    btn.dataset.temp = String(i);
    btn.innerHTML = `<b>${t.label}</b>${t.name}`;
    btn.title = `${t.label} ${t.name}：${t.desc}（只影响战斗表现，不改采样概率）`;
    btn.addEventListener('click', () => applyTemp(i));
    seg.appendChild(btn);
    tempButtons.set(i, btn);
  });
  mode.appendChild(seg);
  const heat = document.createElement('div');
  heat.className = 'overheat';
  const heatLabel = document.createElement('span');
  heatLabel.textContent = '过热';
  const bar = document.createElement('div');
  bar.className = 'overheat-bar';
  const fill = document.createElement('i');
  bar.appendChild(fill);
  overheatFill = fill;
  overheatWrap = heat;
  heat.append(heatLabel, bar);
  mode.appendChild(heat);
  right.appendChild(mode);

  const soundBtn = document.createElement('button');
  soundBtn.className = 'sound-btn';
  soundBtn.title = '音效开关';
  const icon = uiIconCanvas('sound', 18);
  soundBtn.appendChild(icon);
  let soundIcon = icon;
  const paintSound = (): void => {
    const mode = sound.getMode();
    const next = uiIconCanvas(mode === 'off' ? 'mute' : 'sound', 18);
    soundIcon.replaceWith(next);
    soundIcon = next;
    soundBtn.title = mode === 'all' ? '声音：BGM + 音效（点击 → 仅音效）' : mode === 'sfx' ? '声音：仅音效（点击 → 静音）' : '声音：静音（点击 → 全开）';
    soundBtn.classList.toggle('sfx-only', mode === 'sfx');
  };
  paintSound();
  soundBtn.addEventListener('click', () => {
    sound.init();
    sound.cycleMode();
    paintSound();
    sound.click();
  });
  right.appendChild(soundBtn);
  const ruleBtn = document.createElement('button');
  ruleBtn.className = 'rule-btn';
  ruleBtn.title = '规则速查手册（快捷键 H 或 ?）';
  ruleBtn.innerHTML = '<b>?</b><span class="rb-text">规则</span>';
  ruleBtn.addEventListener('click', () => openRules());
  right.appendChild(ruleBtn);
  el.topbar.appendChild(right);
}

function resourceTooltip(key: string): string {
  switch (key) {
    case 'gold':
      return `<div class="tt-title">Token 金币 ${run.gold}</div><div class="tt-line">付费采样与插件铺通用货币。当前第 ${run.stageIndex + 1} 阶段单价 ${run.unitSpinCost()} Token，本阶段每抽满 2 次单价 +50；击败 Boss 后进入下一阶段。</div>`;
    case 'hp':
      return `<div class="tt-title">核心耐久 ${battle ? battle.hp : run.hp}/${run.maxHp}</div><div class="tt-line">右侧故障隧道门涌出的异常工单突破左端防线（x ≤ 0.095）会撕咬左侧本地服务器核心并扣血。Boss 波必须全歼。</div>`;
    case 'pop':
      return `<div class="tt-title">上阵 Subagent ${run.fieldCount()}/${run.popCap}</div><div class="tt-line">拖拽同名同品阶升星，拖拽异种吞并腾位涨属性；替补席可直接拖上场。</div>`;
    case 'gem':
      return `<div class="tt-title">算力晶石 ${run.gems}</div><div class="tt-line">插件小铺专属货币，可买插件 / 格式化删符 / 重Roll骰子。</div>`;
    case 'kills':
      return `<div class="tt-title">本波清理 ${battle ? battle.kills : 0}/${battle ? battle.total : waveTotal(run.wave)}</div><div class="tt-line">清空本波全部异常工单即可进入备战，并自动弹出交付战报。</div>`;
    default:
      return '';
  }
}

function refreshTopbar(): void {
  if (!started) return;
  const kills = battle ? battle.kills : 0;
  const total = battle ? battle.total : waveTotal(run.wave);
  const hp = battle ? battle.hp : run.hp;
  const values: Record<string, string> = {
    gold: `${run.gold}`,
    hp: `${Math.max(0, hp)}/${run.maxHp}`,
    pop: `${run.fieldCount()}/${run.popCap}`,
    gem: `${run.gems}`,
    kills: `${Math.min(kills, total)}/${total}`,
  };
  for (const [key, value] of Object.entries(values)) {
    if (topCache.get(key) === value) continue;
    topCache.set(key, value);
    const node = resNums.get(key);
    if (node) {
      node.textContent = value;
      node.classList.remove('bump');
      void node.offsetWidth;
      node.classList.add('bump');
      window.setTimeout(() => node.classList.remove('bump'), 150);
    }
  }
  if (waveTagEl) waveTagEl.textContent = `WAVE ${Math.min(10, run.wave)}/10`;
  if (waveTicksEl) {
    const wave = Math.min(10, run.wave);
    Array.from(waveTicksEl.children).forEach((tick, i) => {
      tick.classList.toggle('on', i < wave - 1);
      tick.classList.toggle('now', i === wave - 1);
    });
  }
  const popGroup = el.topbar.querySelector<HTMLElement>('.res.pop');
  if (popGroup) popGroup.classList.toggle('over', run.phase === 'prep' && run.isOverCap());
  for (const [i, btn] of tempButtons) btn.classList.toggle('active', run.tempIndex === i);
  if (overheatFill) {
    overheatFill.style.width = `${Math.max(0, Math.min(100, run.hallucination))}%`;
    overheatFill.style.background = run.hallucination > 80 ? '#E04832' : run.hallucination > 50 ? '#C87A0A' : '#149660';
  }
  overheatWrap?.classList.toggle('warn', run.hallucination > 80 && run.mods.maxwell <= 0);
}

function updateTopbar(force = false): void {
  if (force) topCache.clear();
  refreshTopbar();
}

// ── 波次进度条 / 深渊开战按钮 ────────────────────────────────
function renderWaveProgress(force = false): void {
  if (!started) return;
  el.waveProgress.hidden = tab !== 'field';
  if (!force && tab !== 'field') return;
  const sig = [
    run.wave,
    run.phase,
    tab,
    run.bossPair.mid.id,
    run.bossPair.final.id,
    battle ? battle.kills : -1,
    battle ? battle.total : -1,
    waveReportOpen ? 1 : 0,
  ].join(':');
  if (!force && sig === waveSig) return;
  waveSig = sig;
  const compact = !!battle;
  el.waveProgress.classList.toggle('compact', compact);
  const mid = run.bossPair.mid;
  const final = run.bossPair.final;
  const nodes: string[] = [];
  for (let i = 1; i <= 10; i++) {
    const cleared = i < run.wave;
    const current = i === run.wave && run.phase !== 'over';
    const bossNode = i === 5 || i === 10;
    const label = cleared ? '✓' : bossNode ? (i === 5 ? '💀5' : '👹10') : current ? `第${i}波` : `${i}`;
    const cls = ['wp-node', cleared ? 'cleared' : '', current ? 'current' : '', bossNode ? 'boss' : ''].join(' ');
    nodes.push(`<button class="${cls}" data-wave="${i}" title="${bossNode ? (i === 5 ? '中期审判 Boss 节点' : '终局 Boss 节点') : `第 ${i} 波`}"><i>${label}</i></button>`);
    if (i < 10) nodes.push('<span class="wp-link"></span>');
  }
  if (battle) {
    nodes.push(`<span class="wp-live">交战中 ${battle.kills}/${battle.total}</span>`);
  }
  el.waveProgress.innerHTML = `<div class="wp-nodes">${nodes.join('')}</div>`;
  el.waveProgress.querySelectorAll<HTMLElement>('.wp-node.boss').forEach((node) => {
    node.addEventListener('mouseenter', () => {
      const wave = Number(node.dataset.wave);
      showTooltip(bossIntelHtml(wave === 5 ? mid : final), false, node.getBoundingClientRect());
    });
    node.addEventListener('mouseleave', hideTooltip);
  });
}

// ── v15：拉闸接单大按钮 / 右上遥测 / 右侧边缘停靠双舱 ─────────
let railSelMeta: { name: string; sub: string; trait: string } | null = null;

function railIsOpen(): boolean {
  return railTelemetryOpen || railInspectorSel !== null;
}

function syncRailLayout(): void {
  const open = railIsOpen() && tab === 'field';
  el.fieldRail.hidden = !open;
  el.railTelemetry.hidden = !railTelemetryOpen;
  el.railInspector.hidden = railInspectorSel === null;
  const stacked = railTelemetryOpen && railInspectorSel !== null;
  el.fieldRail.dataset.stacked = stacked ? '1' : '0';
  if (started) {
    const width = open ? el.fieldRail.getBoundingClientRect().width || 292 : 0;
    world.setRightInset(width);
  }
  renderStartButton(true);
  renderTelemetryButton(true);
}

function closeRailPane(kind: 'telemetry' | 'inspector'): void {
  if (kind === 'telemetry') railTelemetryOpen = false;
  else {
    railInspectorSel = null;
    railSelMeta = null;
    inspectorLockedUid = null;
  }
  if (!railIsOpen()) {
    el.fieldRail.hidden = true;
    if (started) world.setRightInset(0);
  }
  syncRailLayout();
  sound.click();
}

function closeRail(): void {
  railTelemetryOpen = false;
  railInspectorSel = null;
  railSelMeta = null;
  inspectorLockedUid = null;
  el.fieldRail.hidden = true;
  if (started) world.setRightInset(0);
  renderTelemetryButton(true);
  renderStartButton(true);
}

function openRailTelemetry(): void {
  railTelemetryOpen = true;
  railTelemetryBuiltFor = '';
  buildRailTelemetry();
  syncRailLayout();
  syncRailTelemetry();
  sound.click();
}

function selectRailAlly(id: number): void {
  railInspectorSel = { kind: 'ally', id };
  railInspectorBuiltFor = '';
  inspectorLockedUid = id;
  el.tooltip.hidden = true;
  buildRailInspector();
  syncRailLayout();
  syncRailInspector();
}

function selectRailEnemy(id: number, meta: { name: string; sub: string; trait: string }): void {
  railInspectorSel = { kind: 'enemy', id };
  railSelMeta = meta;
  railInspectorBuiltFor = '';
  inspectorLockedUid = -1;
  el.tooltip.hidden = true;
  buildRailInspector();
  syncRailLayout();
  syncRailInspector();
}

function renderTelemetryButton(force = false): void {
  if (!started) return;
  const visible = tab === 'field';
  el.telemetryBtn.hidden = !visible;
  if (!visible) return;
  let label = '📊 遥测 ▾';
  if (battle) {
    const dps = Math.round(battle.totalDealt / Math.max(0.6, battle.elapsed));
    label = `📊 团队 ${dps} DPS ▾`;
  } else if (run.phase === 'prep' && lastBattleData && run.wave > 1) {
    const mvpId = lastBattleData.allies[0]?.lineId;
    const mvp = mvpId ? UNIT_LINE_BY_ID[mvpId].name : '—';
    label = `📊 上波复盘 · MVP ${mvp} ▾`;
  } else if (run.phase === 'prep') {
    label = '📊 本波编队预览 ▾';
  } else {
    label = '📊 战报复盘 ▾';
  }
  if (force || label !== telemetryBtnSig) {
    el.telemetryBtn.innerHTML = label;
    telemetryBtnSig = label;
  }
  el.telemetryBtn.classList.toggle('on', railTelemetryOpen);
}

function renderStartButton(force = false): void {
  if (!started) return;
  const visible = tab === 'field' && run.phase === 'prep' && !battle && !el.stageFrame.hidden;
  if (!visible) {
    el.startWaveBtn.hidden = true;
    startBtnSig = '';
    return;
  }
  const empty = run.fieldCount() === 0;
  const over = run.isOverCap();
  const sig = `${run.wave}:${empty}:${over}:${run.fieldCount()}:${run.popCap}:${railIsOpen()}:${run.phase}`;
  el.startWaveBtn.hidden = false;
  if (force || sig !== startBtnSig) {
    startBtnSig = sig;
    el.startWaveBtn.classList.toggle('locked', empty);
    el.startWaveBtn.classList.toggle('over', !empty && over);
    const label = empty
      ? '🔒 请先拉杆召唤智能体'
      : over
        ? `⚠️ 超编 ${run.fieldCount()}/${run.popCap} · 请合并或回收`
        : `⚡ 拉闸接单 · WAVE ${run.wave}`;
    const sub = empty
      ? '拉下右侧红球 · 3×3 三连出货'
      : over
        ? '拖入回收槽或吞并后再开战'
        : `迎击 ${waveTotal(run.wave)} 份工单 [Enter]`;
    el.startWaveBtn.innerHTML = `${label}<small>${sub}</small>`;
    el.startWaveBtn.disabled = empty || over;
  }
  const anchor = world.getPortalCrownScreen();
  const stageRect = el.stageFrame.getBoundingClientRect();
  let left = anchor.x - stageRect.left;
  if (railIsOpen()) {
    const railW = el.fieldRail.getBoundingClientRect().width || 292;
    left = Math.min(left, stageRect.width - railW - 120);
  }
  const btnH = el.startWaveBtn.offsetHeight || 52;
  const top = Math.max(28, Math.round(anchor.y - stageRect.top - btnH / 2 - 22));
  el.startWaveBtn.style.left = `${Math.round(left)}px`;
  el.startWaveBtn.style.top = `${top}px`;
}

function telemetryMode(): 'live' | 'recap' | 'preview' {
  if (battle) return 'live';
  if (lastBattleData) return 'recap';
  return 'preview';
}

function buildRailTelemetry(): void {
  if (!started || !railTelemetryOpen) return;
  const mode = telemetryMode();
  const sig = `${mode}:${battle ? battle.wave : run.wave}:${run.phase}:${run.units.length}`;
  if (sig === railTelemetryBuiltFor) return;
  railTelemetryBuiltFor = sig;
  const body = el.railTelemetryBody;
  if (mode === 'live' && battle) {
    el.railTelemetryTitle.textContent = `📊 实时战报舱 · WAVE ${battle.wave}`;
    const ids = battle.allies
      .filter((a) => !a.temp && a.unit)
      .sort((x, y) => y.dealt - x.dealt)
      .slice(0, 4)
      .map((a) => a.id);
    body.innerHTML = `<div class="rl-kpis">
        <div class="rl-kpi">实时团队 DPS<b data-live-dps>0</b></div>
        <div class="rl-kpi">核心耐久<b data-live-core>${battle.hp}/${battle.initialHp}</b></div>
        <div class="rl-kpi">累计伤害<b data-live-dealt>0</b></div>
        <div class="rl-kpi">交战时长<b data-live-time>00:00</b></div>
      </div>
      <div class="rl-spark" data-live-spark>${Array.from({ length: 20 }, () => '<i class="rl-null"></i>').join('')}</div>
      <div class="rl-top" data-live-top>${ids
        .map((id) => {
          const a = battle?.allies.find((x) => x.id === id);
          if (!a) return '';
          return `<div class="rl-top-row" data-ally-id="${id}">
            <span data-rail-hero="${a.lineId}"></span>
            <div><div>${UNIT_LINE_BY_ID[a.lineId].name}</div><div class="rl-top-bar"><i data-bar></i></div></div>
            <b data-num>0</b>
          </div>`;
        })
        .join('')}</div>
      <div class="rl-events" data-live-events></div>`;
    body.querySelectorAll<HTMLElement>('[data-rail-hero]').forEach((node) => {
      const id = node.dataset.railHero as UnitLineId | undefined;
      if (id) node.appendChild(spriteCanvas(getHeroSprite(id), 18));
    });
    return;
  }
  if (mode === 'recap' && lastBattleData) {
    const d = lastBattleData;
    const mvpId = d.allies[0]?.lineId;
    el.railTelemetryTitle.textContent = `📊 上波复盘 · WAVE ${d.wave}`;
    const maxDealt = Math.max(1, ...d.allies.map((a) => a.dealt));
    body.innerHTML = `<div class="rl-kpis">
        <div class="rl-kpi">MVP<b>${mvpId ? UNIT_LINE_BY_ID[mvpId].name : '—'}</b></div>
        <div class="rl-kpi">团队总伤害<b>${Math.round(d.totalDealt)}</b></div>
        <div class="rl-kpi">核心剩余<b>${Math.max(0, Math.round(d.hp))}/${d.maxHp}</b></div>
        <div class="rl-kpi">交战时长<b>${d.elapsed.toFixed(1)}s</b></div>
      </div>
      <div class="rl-preview-row"><span>战利品</span><b>+${run.lastWaveReport?.gold ?? 0} Token · +${run.lastWaveReport?.gems ?? 0} 晶石</b></div>
      <div class="rl-top">${d.allies
        .slice(0, 5)
        .map(
          (a) => `<div class="rl-top-row"><span data-rail-hero="${a.lineId}"></span>
            <div><div>${UNIT_LINE_BY_ID[a.lineId].name} <small>${'★'.repeat(a.star)}</small></div>
            <div class="rl-top-bar"><i style="--pct:${Math.round((a.dealt / maxDealt) * 100)}%"></i></div></div>
            <b>${a.dealt}</b></div>`,
        )
        .join('')}</div>
      <div class="rl-events">${d.eventLog
        .slice(-4)
        .map((e) => `<div class="rl-event"><b>${e.tag}</b>${e.detail}</div>`)
        .join('')}</div>
      <button class="rl-more" data-show-wave-report="1">查看完整战报与事件轴</button>`;
    body.querySelectorAll<HTMLElement>('[data-rail-hero]').forEach((node) => {
      const id = node.dataset.railHero as UnitLineId | undefined;
      if (id) node.appendChild(spriteCanvas(getHeroSprite(id), 18));
    });
    return;
  }
  el.railTelemetryTitle.textContent = `📊 本波编队预览 · WAVE ${run.wave}`;
  const groups = waveGroups(run.wave);
  const boss = run.isBossWave() ? (run.wave === 5 ? run.bossPair.mid : run.bossPair.final) : null;
  const enemies = groups
    .map((g) => `<div class="rl-preview-row"><span>${MOBS.find((m) => m.id === g.mob)?.name ?? g.mob}${g.elite ? ' · 精英' : ''}</span><b>×${g.count}</b></div>`)
    .join('');
  const totalHp = run.units.reduce((s, u) => s + u.maxHp, 0);
  const totalAtk = run.units.reduce((s, u) => s + u.atk, 0);
  body.innerHTML = `<div class="rl-preview-row"><span>本波敌军总数</span><b>${waveTotal(run.wave)} 份工单</b></div>
    ${enemies}
    ${boss ? `<div class="rl-preview-row"><span>☠ 本波 Boss</span><b>${boss.name}</b></div>` : ''}
    <div class="rl-preview-row"><span>当前上阵</span><b>${run.fieldCount()}/${run.popCap}</b></div>
    <div class="rl-preview-row"><span>阵容总生命</span><b>${totalHp}</b></div>
    <div class="rl-preview-row"><span>阵容总攻击</span><b>${Math.round(totalAtk * 10) / 10}</b></div>
    <div class="rl-preview-row"><span>核心耐久</span><b>${run.hp}/${run.maxHp}</b></div>
    <p class="rl-note">开战前点开也有情报价值：按上表补齐前排守卫与后排远程，点击「⚡ 拉闸接单」迎击。</p>`;
}

function buildRailInspector(): void {
  if (!started || !railInspectorSel) return;
  const sel = railInspectorSel;
  const sig = `${sel.kind}:${sel.id}:${battle ? battle.wave : 'prep'}`;
  if (sig === railInspectorBuiltFor) return;
  railInspectorBuiltFor = sig;
  const body = el.railInspectorBody;
  if (sel.kind === 'ally') {
    const unit = run.units.find((u) => u.uid === sel.id);
    const ally = battle?.allies.find((a) => a.id === sel.id);
    if (!unit && !ally) {
      body.innerHTML = '<div class="rl-empty">该单位已不在场</div>';
      return;
    }
    const lineId = (unit?.lineId ?? ally?.lineId) as UnitLineId;
    const line = UNIT_LINE_BY_ID[lineId];
    const star = unit?.star ?? ally?.star ?? 1;
    const quality = (unit?.quality ?? ally?.quality ?? 'normal') as Quality;
    const marks = unit?.marks ?? ally?.marks ?? [];
    const skillLabel = ally ? `能量 ${Math.round(ally.energy)}/${ally.maxEnergy}` : `满能量 ${line.maxEnergy}`;
    body.innerHTML = `<div class="ins-head">
        <div class="ins-portrait" data-rail-portrait="hero:${lineId}" data-quality="${quality}"></div>
        <div class="ins-title"><b class="ins-name">${line.name}</b>
          <div class="ins-chips">${qualityChip(quality)}<span class="ins-star">${'★'.repeat(star)}</span><span class="ins-role">${line.role}</span></div>
        </div>
      </div>
      <div class="ins-stats">
        <div class="ins-stat"><span>❤️ 生命</span><b data-live-al-hp>—</b></div>
        <div class="ins-stat"><span>⚔️ 攻击</span><b data-live-al-atk>—</b></div>
        <div class="ins-stat"><span>🛡 护盾</span><b data-live-al-shield>—</b></div>
        <div class="ins-stat"><span>⚡ 能量</span><b data-live-al-energy>—</b></div>
        <div class="ins-stat"><span>💥 伤害</span><b data-live-al-dealt>—</b></div>
        <div class="ins-stat"><span>🎯 击杀</span><b data-live-al-kills>—</b></div>
      </div>
      <div class="ins-sec"><b class="ins-sec-title">⚡ 主动技：${line.skillName}（${skillLabel}）</b><p>${line.skillDesc}</p></div>
      <div class="ins-sec"><b class="ins-sec-title">🧬 印记 (${marks.length})</b>
        <div class="ins-mark own"><b>【${MARKS[line.mark].name}】</b><span>${MARKS[line.mark].desc}</span></div>
        ${marks.map((m) => `<div class="ins-mark"><b>🧬 ${MARKS[m].name}</b><span>${MARKS[m].desc}</span></div>`).join('')}
      </div>
      <div class="ins-note" data-live-al-state>${battle ? '交战中 · 数据每 200ms 刷新' : '备战期 · 点击拉闸接单开战'}</div>`;
  } else {
    const enemy = battle?.enemies.find((e) => e.id === sel.id);
    const meta = railSelMeta;
    body.innerHTML = `<div class="ins-head">
        <div class="ins-portrait enemy" data-rail-portrait="enemy:${enemy?.mobId ?? 'voice'}"></div>
        <div class="ins-title"><b class="ins-name">${enemy?.boss?.name ?? enemy?.mob.name ?? meta?.name ?? '异常工单'}</b>
          <div class="ins-chips"><span class="tt-q enemy-chip">${enemy?.isBoss ? 'BOSS' : '异常工单'}</span><span class="ins-role">${enemy?.boss?.epithet ?? meta?.sub ?? ''}</span></div>
        </div>
      </div>
      <div class="ins-stats">
        <div class="ins-stat"><span>❤️ 生命</span><b data-live-en-hp>—</b></div>
        <div class="ins-stat"><span>⚔️ 攻击</span><b data-live-en-atk>—</b></div>
        <div class="ins-stat"><span>🛡 护盾</span><b data-live-en-shield>—</b></div>
        <div class="ins-stat"><span>🏃 移速</span><b data-live-en-speed>—</b></div>
      </div>
      <div class="ins-sec"><b class="ins-sec-title">👾 讨伐情报</b><p>${enemy?.boss?.desc ?? enemy?.mob.trait ?? meta?.trait ?? ''}</p></div>
      <div class="ins-note" data-live-en-state>${enemy ? '交战中 · 已被锁定' : '已击破 / 不在场'}</div>`;
  }
  body.querySelectorAll<HTMLElement>('[data-rail-portrait]').forEach((node) => {
    const spec = node.dataset.railPortrait;
    if (!spec) return;
    const [kind, id] = spec.split(':');
    if (kind === 'hero') node.appendChild(spriteCanvas(getHeroSprite(id as UnitLineId), 54));
    else node.appendChild(spriteCanvas(getEnemySprite(id as MobId), 54));
  });
}

function fmtLive(n: number): string {
  return n >= 10000 ? `${(n / 1000).toFixed(1)}k` : `${Math.round(n)}`;
}

function syncRailTelemetry(): void {
  if (!railTelemetryOpen || !battle || telemetryMode() !== 'live') return;
  const bt = battle;
  const body = el.railTelemetryBody;
  const set = (sel: string, text: string): void => {
    const node = body.querySelector<HTMLElement>(sel);
    if (node) node.textContent = text;
  };
  set('[data-live-dps]', String(Math.round(bt.totalDealt / Math.max(0.6, bt.elapsed))));
  set('[data-live-core]', `${Math.max(0, bt.hp)}/${bt.initialHp}`);
  set('[data-live-dealt]', fmtLive(bt.totalDealt));
  set('[data-live-time]', fmtClock(bt.elapsed));
  const spark = body.querySelectorAll<HTMLElement>('[data-live-spark] i');
  const windowData = bt.dpsWindow.slice(-20);
  const maxDps = Math.max(1, ...windowData.map((d) => d.dps));
  spark.forEach((bar, i) => {
    const d = windowData[i - (20 - windowData.length)];
    if (!d) {
      bar.className = 'rl-null';
      bar.style.setProperty('--h', '2px');
      return;
    }
    bar.className = i === spark.length - 1 ? 'now' : d.hot ? 'hot' : '';
    bar.style.setProperty('--h', `${Math.max(3, Math.round((d.dps / maxDps) * 42))}px`);
  });
  const top = [...bt.allies].filter((a) => !a.temp && a.unit).sort((x, y) => y.dealt - x.dealt).slice(0, 4);
  const maxDealt = Math.max(1, ...top.map((a) => a.dealt));
  for (const a of top) {
    const row = body.querySelector<HTMLElement>(`.rl-top-row[data-ally-id="${a.id}"]`);
    if (!row) continue;
    const bar = row.querySelector<HTMLElement>('[data-bar]');
    if (bar) bar.style.setProperty('--pct', `${Math.round((a.dealt / maxDealt) * 100)}%`);
    const num = row.querySelector<HTMLElement>('[data-num]');
    if (num) num.textContent = `${Math.round(a.dealt / Math.max(1, bt.elapsed))} DPS`;
  }
  const events = body.querySelector<HTMLElement>('[data-live-events]');
  if (events) {
    const recent = bt.eventLog.slice(-4).reverse();
    events.innerHTML = recent.length
      ? recent.map((e) => `<div class="rl-event"><b>[${fmtClock(e.time)}] ${e.tag}</b>${e.detail}</div>`).join('')
      : '<div class="rl-empty">暂无事件记录</div>';
  }
}

function syncRailInspector(): void {
  if (!railInspectorSel) return;
  const body = el.railInspectorBody;
  const set = (sel: string, text: string): void => {
    const node = body.querySelector<HTMLElement>(sel);
    if (node) node.textContent = text;
  };
  if (railInspectorSel.kind === 'ally') {
    const ally = battle?.allies.find((a) => a.id === railInspectorSel?.id);
    const unit = run.units.find((u) => u.uid === railInspectorSel?.id);
    if (ally) {
      set('[data-live-al-hp]', `${Math.ceil(ally.hp)}/${Math.round(ally.maxHp)}`);
      set('[data-live-al-atk]', `${Math.round(ally.atk * 10) / 10}`);
      set('[data-live-al-shield]', `${Math.round(ally.shield)}`);
      set('[data-live-al-energy]', `${Math.round(ally.energy)}/${ally.maxEnergy}`);
      set('[data-live-al-dealt]', fmtLive(ally.dealt));
      set('[data-live-al-kills]', String(ally.kills));
      set('[data-live-al-state]', ally.bannedT > 0 ? `⛔ 风控封禁 ${ally.bannedT.toFixed(1)}s · 无法普攻与回能` : '交战中 · 数据每 200ms 刷新');
    } else if (unit) {
      set('[data-live-al-hp]', `${unit.maxHp}`);
      set('[data-live-al-atk]', `${Math.round(unit.atk * 10) / 10}`);
      set('[data-live-al-shield]', '0');
      set('[data-live-al-energy]', `${unit.startEnergy}/${unit.maxEnergy}`);
      set('[data-live-al-dealt]', `${unit.damage}`);
      set('[data-live-al-kills]', `${unit.kills}`);
      set('[data-live-al-state]', '备战期 · 点击拉闸接单开战');
    } else {
      set('[data-live-al-hp]', '已阵亡');
      set('[data-live-al-state]', '该单位已在本波阵亡');
    }
  } else {
    const enemy = battle?.enemies.find((e) => e.id === railInspectorSel?.id);
    if (enemy) {
      set('[data-live-en-hp]', `${Math.ceil(enemy.hp)}/${Math.round(enemy.maxHp)}`);
      set('[data-live-en-atk]', `${Math.round(enemy.atk)}`);
      set('[data-live-en-shield]', `${Math.round(enemy.shield)}`);
      set('[data-live-en-speed]', enemy.speed.toFixed(3));
      set(
        '[data-live-en-state]',
        enemy.breached ? '⚠ 已突破防线 · 正在啃咬核心' : enemy.stealth ? '🌫 隐身中 · 需检索/雷达破隐' : '交战中 · 已被锁定',
      );
    } else {
      set('[data-live-en-state]', '✅ 已击破 / 不在场');
    }
  }
}

// ── 书签：上方主场景 + 下方情报图鉴 ─────────────────────────
function buildTabs(): void {
  el.tabs.innerHTML = '';
  const groups: { cls: string; defs: { id: SceneTab; icon: string; label: string }[] }[] = [
    {
      cls: 'tab-group top',
      defs: [
        { id: 'field', icon: 'field', label: '战场' },
        { id: 'shop', icon: 'shop', label: '插件铺' },
      ],
    },
    {
      cls: 'tab-group bottom',
      defs: [
        { id: 'bounty', icon: 'star', label: '悬赏令' },
        { id: 'stats', icon: 'codex', label: '图册' },
      ],
    },
  ];
  for (const group of groups) {
    const wrap = document.createElement('div');
    wrap.className = group.cls;
    wrap.setAttribute('role', 'tablist');
    wrap.setAttribute('aria-label', group.cls.includes('top') ? '主场景' : '信息面板');
    for (const def of group.defs) {
      const btn = document.createElement('button');
      btn.className = 'tab-btn';
      btn.dataset.tab = def.id;
      btn.setAttribute('role', 'tab');
      btn.id = `tab-${def.id}`;
      btn.setAttribute('aria-selected', 'false');
      const icon = uiIconCanvas(def.icon, 24);
      const label = document.createElement('span');
      label.className = 'tab-label';
      label.textContent = def.label;
      btn.append(icon, label);
      btn.addEventListener('click', () => {
        sound.play('uiClick3');
        setTab(def.id);
      });
      wrap.appendChild(btn);
      tabButtons.set(def.id, btn);
    }
    el.tabs.appendChild(wrap);
  }
}

function setTab(next: SceneTab): void {
  if (battle && next !== 'field') {
    toast('战斗进行中：保持战场视角，可打开右上「📊 遥测」查看实时战报与检视舱', 'warn');
    return;
  }
  if ((machine.spinning || machine.nudgeBusy) && next !== tab) {
    toast('滚轮采样中，停稳结算后再切换页面', 'warn');
    return;
  }
  const switching = next !== tab;
  tab = next;
  if (switching) closeWaveReport();
  if (next !== 'field') {
    cancelWiring();
    closeRail();
  }
  for (const [id, btn] of tabButtons) {
    btn.classList.toggle('active', id === next);
    btn.setAttribute('aria-selected', id === next ? 'true' : 'false');
  }
  el.shopLayer.hidden = next !== 'shop';
  el.bountyLayer.hidden = next !== 'bounty';
  el.reportLayer.hidden = true;
  el.statsLayer.hidden = next !== 'stats';
  el.statsLayer.classList.toggle('open', next === 'stats');
  el.pluginDock.classList.toggle('standby-ops', next !== 'field');
  el.waveProgress.hidden = next !== 'field';
  el.liveToggle.hidden = true;
  el.liveDps.hidden = next !== 'field' || !battle || !liveDpsOn;
  closeInspector();
  closePoolPanel();
  closeRemovePop();
  if (next === 'shop') {
    renderShop();
    world.enterShop();
  }
  if (next === 'bounty') renderBountyLayer();
  if (next === 'stats') renderStats();
  if (!battle) sound.setScene(next === 'field' ? 'prep' : 'shop');
  renderWaveProgress(true);
  refreshTabs();
  renderTelemetryButton(true);
  renderStartButton(true);
}

// ── 战场推理运行模式（只影响战斗，不改采样概率） ────────────
function applyTemp(index: number, viaDebug = false): void {
  if (!started) return;
  const clamped = Math.max(0, Math.min(2, Math.round(index))) as 0 | 1 | 2;
  if (run.tempLocked && run.phase !== 'over') {
    toast('超频极限竞速悬赏锁定 1.8 超频 · 本波结束前不可切回', 'warn');
    sound.error();
    return;
  }
  if (run.tempIndex === clamped) {
    if (viaDebug) updateTopbar(true);
    return;
  }
  run.setTemp(clamped);
  battle?.setBattleTemp(clamped);
  hideTooltip();
  sound.click();
  const preset = run.temp;
  toast(`运行模式 → ${preset.label} ${preset.name} · ${preset.desc}`, clamped === 2 ? 'warn' : 'good');
  if (clamped === 2) {
    fx.banner('OVERCLOCK 1.8', '#E04832', '攻速与技伤 +35% · 持续累积过热走神', 2.4);
    sound.overdrive();
  } else if (clamped === 0) {
    fx.banner('RIGOR 0.1', '#2563EB', '严谨减伤 +15% · 每秒回复 · 攻速微降', 2.2);
  }
  updateTopbar(true);
}

// ── 拉杆 / 微调 / 彩蛋 ───────────────────────────────────────
function doSpin(): void {
  if (!started) return;
  if (waveReportOpen) closeWaveReport();
  if (poolOpen) closePoolPanel();
  if (run.pendingFineTune !== null) {
    toast('先完成 ★2 模型微调转职二选一', 'warn');
    renderFineTune();
    return;
  }
  if (run.phase !== 'prep') {
    machine.shake();
    if (run.phase === 'battle') toast('战斗中无法抽卡，先打完这波', 'warn');
    return;
  }
  if (machine.spinning || machine.nudgeBusy || machine.leverAnimating) return;
  const staged = run.beginSpinBatch();
  if (!staged) {
    machine.shake();
    sound.error();
    const mode = run.concurrentMode();
    toast(
      mode.costMult > 1
        ? `Token 不足 · ×${mode.costMult} 费用需 ${run.unitSpinCost() * mode.costMult}（可切回结果×1）`
        : 'Token 不足 · 赢下一波再去插件铺理财',
      'warn',
    );
    return;
  }
  pendingBatch = staged.results;
  const last = staged.results[staged.results.length - 1];
  machine.pullLever();
  machine.playSpin(last.outcome.plan, run);
  sound.lever();
  if (!el.tooltip.hidden) hideTooltip();
}

function handleSpinSettled(plan: SpinPlan): void {
  if (!pendingBatch || pendingBatch[pendingBatch.length - 1].outcome.plan !== plan) return;
  const committed = run.commitStagedSpin();
  const batch = committed ?? pendingBatch;
  pendingBatch = null;
  const result = batch[0];
  const summons = batch.flatMap((r) => r.summons);
  const best = bestQualityOf(summons);
  const halluCount = summons.filter((s) => s.hallucinated).length;
  const apexList = batch.map((r) => r.apex).filter((a): a is ApexLineId => !!a);
  const overdriveTriggered = batch.some((r) => r.overdriveTriggered);
  const jokerEgg = batch.some((r) => r.outcome.plan.jokerEgg);
  const jackpot = batch.some((r) => r.outcome.plan.jackpot);
  const wins = result?.outcome.plan.wins ?? [];
  const anyWin = wins.length > 0 || jokerEgg || result?.outcome.plan.nineSame;
  const ceremony =
    apexList.length > 0 ||
    overdriveTriggered ||
    jokerEgg ||
    jackpot ||
    wins.length >= 2 ||
    (best !== null && QUALITY_RANK[best] >= 2);
  if (anyWin) machine.cheer();
  if (apexList.length > 0) {
    const apex = apexList[0];
    fx.overdrive();
    sound.overdrive();
    const color = apex === 'rsi' ? '#0891B2' : apex === 'turing' ? '#6D28D9' : '#9333EA';
    fx.banner('PRISMATIC SINGULARITY', color, `${APEX_NAME[apex]} 降临 · 棱彩三连`, 3.4);
    toast(`棱彩三连！${APEX_NAME[apex]} 降临`, 'good');
  } else if (overdriveTriggered) {
    fx.overdrive();
    sound.overdrive();
  } else if (jokerEgg) {
    fx.joker();
    sound.egg();
  } else if (jackpot) {
    fx.jackpot();
    sound.jackpot();
  } else if (ceremony && best && QUALITY_RANK[best] >= 1) {
    const meta = QUALITY_META[best];
    fx.banner(`${QUALITY_EN[best]}!`, meta.color, wins.length >= 2 ? 'MULTI LINE · 多线连中' : 'SUMMON', 1.8);
    sound.win(best);
  } else if (wins.length > 0) {
    // 普通/稀有单线三连：只留中奖连线 + 光球飞行 + 角色登场，绝不弹全屏横幅
    if (wins.some((w) => w.kind === 'gold')) sound.coinTriple();
    if (wins.some((w) => w.kind === 'gem')) sound.gemTriple();
    if (wins.some((w) => w.kind === 'unit')) sound.win(best ?? 'normal');
  } else if (!anyWin) {
    // 未中三连：严格 0 产出，只保留微调救场提示
    sound.reelStop(0);
    if (run.nudgesLeft > 0) toast('空转 · 未凑成三连，差一格可点「▼ 微调」救场', '');
  }
  if (run.batch > 1) {
    toast(`并发采样 ×${run.batch} 结算完成 · 召唤 ${summons.length} 个结果`, 'good');
  }
  if (halluCount > 0) {
    fx.banner('幻觉超模神兵', '#7C3AED', `×1.8 面板 · 过热槽 ${Math.round(run.hallucination)}%`, 2.2);
    toast('幻觉态 Subagent 现世 · 面板 ×1.8，小心过热走神', 'warn');
  }
  animateSummons(summons);
  renderDocks();
  updateTopbar(true);
  if (tab === 'shop') renderShop();
  if (tab === 'stats') renderStats();
}

function doNudge(col: number): void {
  if (!started || run.phase !== 'prep' || machine.spinning || machine.nudgeBusy) return;
  const result: RunNudgeResult | null = run.beginNudge(col);
  if (!result) {
    machine.shake();
    sound.error();
    toast('本波微调次数用完了 · 插件铺的发条扳手可以 +2 次', 'warn');
    return;
  }
  pendingNudge = result;
  machine.playNudge(col, result.grid, result.wins);
  hideTooltip();
  sound.nudge();
}

function handleNudgeSettled(): void {
  const result = run.commitStagedNudge() ?? pendingNudge;
  pendingNudge = null;
  if (!result) return;
  const best = bestQualityOf(result.summons);
  if (result.apex) {
    fx.overdrive();
    sound.overdrive();
    fx.banner('PRISMATIC SINGULARITY', '#9333EA', `${APEX_NAME[result.apex]} 降临`, 3);
    toast(`微调命中棱彩三连！${APEX_NAME[result.apex]} 降临`, 'good');
  } else if (result.overdriveTriggered) {
    fx.overdrive();
    sound.overdrive();
  } else if (best && QUALITY_RANK[best] >= 1) {
    fx.banner(`${QUALITY_EN[best]}!`, QUALITY_META[best].color, 'NUDGE LUCK', 1.5);
    sound.win(best);
  }
  animateSummons(result.summons);
  renderDocks();
  updateTopbar(true);
  if (tab === 'shop') renderShop();
  if (tab === 'stats') renderStats();
}

function doPet(): void {
  if (!started || run.phase === 'over') return;
  const res = run.clickPet();
  hideTooltip();
  sound.click();
  if (res.rewarded) {
    machine.flashEgg();
    const r = el.machineCanvas.getBoundingClientRect();
    fx.coinRain(r.left + (84 / 360) * r.width, r.top + (70 / 560) * r.height, 26);
    fx.banner('SECRET MEDAL', '#FFC94D', '摸鱼免死金牌 · +3 算力晶石', 2.6);
    sound.egg();
    toast('彩蛋解锁：AI 宠物吐出摸鱼免死金牌 + 3 晶石', 'good');
    renderBag();
    updateTopbar(true);
  } else if (run.petClicks === 4) {
    toast('小电视的眼睛好像亮了一下…', 'warn');
  }
}

function animateSummons(
  list: { lineId: UnitLineId; quality: Quality; cell: [number, number]; hallucinated: boolean }[],
): void {
  let delay = 120;
  for (const summon of list) {
    const spot = run.placeSummon(summon.lineId, summon.quality, summon.hallucinated);
    if (!spot.unit) {
      toast('场上已 12 人满编 · 召唤折现 +25 Token', 'warn');
      continue;
    }
    const uid = spot.unit.uid;
    hiddenUids.add(uid);
    const from = machine.cellScreenPoint(summon.cell[1], summon.cell[0]);
    const wait = delay;
    delay += 170;
    const timerId = window.setTimeout(() => {
      summonTimers = summonTimers.filter((id) => id !== timerId);
      if (!started) return;
      const target = world.unitAnchorScreen(spot.target.x, spot.target.y);
      fx.flyOrb(from, target, summon.quality, () => {
        hiddenUids.delete(uid);
        world.popIn(uid);
        sound.summon(summon.quality);
        fx.burst(target.x, target.y - 20, summon.hallucinated ? '#B07CFF' : QUALITY_META[summon.quality].color, 10, true);
      });
    }, wait);
    summonTimers.push(timerId);
  }
  renderDocks();
  updateTopbar(true);
}

function bestQualityOf(list: { quality: Quality }[]): Quality | null {
  let best: Quality | null = null;
  for (const s of list) {
    if (!best || QUALITY_RANK[s.quality] > QUALITY_RANK[best]) best = s.quality;
  }
  return best;
}

// ── 拖拽整备 / 管道连线 ──────────────────────────────────────
function beginDrag(uid: number, e: PointerEvent): void {
  const u = run.units.find((x) => x.uid === uid);
  if (!u) return;
  const f = world.toField(e.clientX, e.clientY);
  dragging = {
    uid,
    x: f?.x ?? u.pos.x,
    y: f?.y ?? u.pos.y,
    startClientX: e.clientX,
    startClientY: e.clientY,
    moved: false,
    insideWorld: !!f,
    targetUid: null,
    mode: null,
    pointerId: e.pointerId,
  };
  closeInspector();
  hideMergePreview();
  el.worldCanvas.style.cursor = 'grabbing';
}

function cancelWiring(): void {
  wiringFrom = null;
  wireCursor = null;
}

function completePipe(toUid: number): void {
  const from = wiringFrom;
  cancelWiring();
  if (from === null) return;
  const res = run.addPipe(from, toUid);
  if (res.ok) {
    sound.pipeLink();
    const fromName = UNIT_LINE_BY_ID[run.units.find((u) => u.uid === from)?.lineId ?? 'coder'].name;
    const toName = UNIT_LINE_BY_ID[run.units.find((u) => u.uid === toUid)?.lineId ?? 'coder'].name;
    toast(`🔗 工作流管道已接通：${fromName} → ${toName}`, 'good');
  } else {
    toast(res.reason ?? '无法建立管道', 'warn');
    sound.error();
  }
  renderDocks();
  updateTopbar(true);
}

function canRestartNow(): boolean {
  return started && run.phase === 'prep' && run.hasPrepChanges() && !machine.spinning && !machine.nudgeBusy;
}

function doRestartPrep(): boolean {
  if (!started) return false;
  if (run.phase !== 'prep') {
    toast('仅在备战期间可回退至上一波结算完成状态', 'warn');
    sound.error();
    return false;
  }
  if (!run.hasPrepChanges()) return false;
  if (machine.spinning || machine.nudgeBusy) {
    toast('请等待当前滚轮采样停稳后再重置备战', 'warn');
    return false;
  }
  clearSummonTimers();
  pendingBatch = null;
  pendingNudge = null;
  hiddenUids.clear();
  dragging = null;
  cancelWiring();
  hideMergePreview();
  if (!run.restartPrep()) return false;
  machine.syncGrid(run.slot.lastGrid);
  fx.clear();
  closeWaveReport();
  closePoolPanel();
  closeRemovePop();
  closeInspector();
  renderBag();
  renderShop();
  renderStats();
  renderDocks();
  renderBountyLayer();
  renderFineTune();
  updateTopbar(true);
  renderWaveProgress(true);
  sound.click();
  toast('↺ 已回退至本波备战初始状态', 'good');
  return true;
}

function bindWorldEvents(): void {
  const canvas = el.worldCanvas;
  canvas.addEventListener('pointerdown', (e) => {
    if (tab !== 'field') return;
    if (world.restartHit(e.clientX, e.clientY)) {
      if (canRestartNow()) doRestartPrep();
      else if (run.phase !== 'prep') toast('战斗进行中无法回退，请等待本波结算', 'warn');
      return;
    }
    if (battle && tab === 'field') {
      const ally = battleAllyAt(e.clientX, e.clientY);
      if (ally) {
        selectRailAlly(ally.id);
        return;
      }
      const foe = world.pickEnemy(battle, e.clientX, e.clientY);
      if (foe) {
        selectRailEnemy(foe.id, {
          name: foe.boss?.name ?? foe.mob.name,
          sub: foe.boss?.epithet ?? mobFaction(foe.mob.behavior),
          trait: foe.boss?.desc ?? foe.mob.trait ?? '',
        });
        return;
      }
    }
    if (run.phase !== 'prep') return;
    const unit = world.pickUnit(run, e.clientX, e.clientY);
    if (unit && (pipeMode || e.shiftKey || e.button === 2)) {
      if (wiringFrom !== null && wiringFrom !== unit.uid) {
        completePipe(unit.uid);
        return;
      }
      if (wiringFrom === unit.uid) return;
      canvas.setPointerCapture(e.pointerId);
      wiringFrom = unit.uid;
      wireCursor = { x: e.clientX, y: e.clientY };
      closeInspector();
      sound.click();
      return;
    }
    if (unit) {
      canvas.setPointerCapture(e.pointerId);
      beginDrag(unit.uid, e);
      return;
    }
    if (pipeMode) {
      toast('请点击场上的 Subagent 作为上游起点', 'warn');
      return;
    }
    if (world.portalHit(e.clientX, e.clientY) && !machine.spinning) startBattle();
  });
  window.addEventListener('pointermove', (e) => {
    playerMoved = true;
    lastMouse = { x: e.clientX, y: e.clientY };
    const overCanvas = e.target === el.worldCanvas;
    pointerOnWorld = overCanvas;
    const f = overCanvas ? world.toField(e.clientX, e.clientY) : null;
    if (overCanvas && tab === 'field' && run.phase === 'prep' && !dragging) {
      const overPortal = world.portalHit(e.clientX, e.clientY);
      world.setPortalHover(overPortal);
      if (overPortal) canvas.style.cursor = 'pointer';
      const hu = world.pickUnit(run, e.clientX, e.clientY);
      hoverUnitUid = hu?.uid ?? null;
      hoverPipe = wiringFrom === null ? world.pickPipe(run, e.clientX, e.clientY) : -1;
    } else {
      hoverUnitUid = null;
      hoverPipe = -1;
      world.setPortalHover(false);
    }
    if (wiringFrom !== null) wireCursor = { x: e.clientX, y: e.clientY };
    if (dragging) {
      if (Math.hypot(e.clientX - dragging.startClientX, e.clientY - dragging.startClientY) > 4) dragging.moved = true;
      const overRecycle = !!document.elementFromPoint(e.clientX, e.clientY)?.closest('#recycle-slot');
      el.recycleSlot.classList.toggle('hot', overRecycle);
      if (f) {
        dragging.x = f.x;
        dragging.y = f.y;
        dragging.insideWorld = true;
        const target = world.pickUnit(run, e.clientX, e.clientY);
        if (target && target.uid !== dragging.uid) {
          const preview = run.previewMerge(target.uid, dragging.uid);
          if (preview) {
            dragging.targetUid = target.uid;
            dragging.mode = preview.kind;
            currentMerge = preview;
            renderMergePreview(preview, target);
          } else {
            dragging.targetUid = null;
            dragging.mode = 'move';
            hideMergePreview();
          }
        } else {
          dragging.targetUid = null;
          dragging.mode = 'move';
          hideMergePreview();
        }
      } else {
        dragging.insideWorld = false;
        dragging.targetUid = null;
        dragging.mode = null;
        hideMergePreview();
      }
      canvas.style.cursor = dragging.targetUid ? 'copy' : overRecycle ? 'copy' : 'grabbing';
      return;
    }
    if (wiringFrom !== null) {
      canvas.style.cursor = 'crosshair';
      return;
    }
    if (overCanvas && tab === 'field' && !inspectorLockedUid && wiringFrom === null) {
      if (world.restartHit(e.clientX, e.clientY)) {
        if (canRestartNow()) {
          showTooltip(
            `<div class="tt-title">RESTART · 重置本波备战</div>
            <div class="tt-line">将本波已发生的抽卡、站位、升星/吞并、插件购买与悬赏接取恢复至<b>${run.wave === 1 ? '第 1 波开局' : `第 ${run.wave - 1} 波刚打完且奖励已结算`}</b>的状态。</div>
            <div class="tt-line good">仅回退本轮备战期的改动，绝不重复发放上一波通关奖励。</div>`,
            false,
            world.getRestartButtonScreenRect(),
          );
          canvas.style.cursor = 'pointer';
        } else {
          hideTooltip();
          canvas.style.cursor = 'default';
        }
        return;
      }
      if (run.phase === 'prep') {
        const unit = world.pickUnit(run, e.clientX, e.clientY);
        if (unit) {
          const p = world.toScreenPosition(unit.pos.x, unit.pos.y);
          showTooltip(unitTooltipHtml(unit), false, { left: p.x - 22, top: p.y - 78, right: p.x + 22, bottom: p.y });
        } else hideTooltip();
        canvas.style.cursor = unit ? 'grab' : 'default';
      } else if (battle) {
        const ally = battleAllyAt(e.clientX, e.clientY);
        if (ally) {
          const p = world.toScreenPosition(ally.x, ally.y);
          showTooltip(unitTooltipHtml(ally.unit ?? pseudoUnit(ally), ally), false, { left: p.x - 22, top: p.y - 78, right: p.x + 22, bottom: p.y });
        } else {
          const foe = world.pickEnemy(battle, e.clientX, e.clientY);
          if (foe) {
            const p = world.toScreenPosition(foe.x, foe.y);
            showTooltip(enemyTooltipHtml(foe), false, { left: p.x - 26, top: p.y - 80, right: p.x + 26, bottom: p.y });
          } else hideTooltip();
        }
        canvas.style.cursor = 'default';
      }
    }
  });
  window.addEventListener('pointerup', (e) => {
    if (wiringFrom !== null) {
      const target = world.pickUnit(run, e.clientX, e.clientY);
      if (target && target.uid !== wiringFrom) completePipe(target.uid);
      else if (!target) cancelWiring();
      // 点选模式下在同一单位上松开：保持待连线状态，等第二次点击目标
      return;
    }
    finishDrag(e);
  });
  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (tab !== 'field' || run.phase !== 'prep') return;
    const idx = world.pickPipe(run, e.clientX, e.clientY);
    if (idx >= 0) {
      run.removePipe(idx);
      renderDocks();
      sound.pipeLink();
      toast('已无损断开该工作流管道', '');
    }
  });
  canvas.addEventListener('pointercancel', () => {
    dragging = null;
    el.recycleSlot.classList.remove('hot');
    hideMergePreview();
    canvas.style.cursor = 'default';
  });
  canvas.addEventListener('pointerleave', () => {
    pointerOnWorld = false;
    hoverUnitUid = null;
    hoverPipe = -1;
    if (!dragging) {
      hideTooltip();
      canvas.style.cursor = 'default';
    }
  });
}

function finishDrag(e: PointerEvent): void {
  const d = dragging;
  if (!d) return;
  dragging = null;
  el.worldCanvas.style.cursor = 'default';
  el.recycleSlot.classList.remove('hot');
  hideMergePreview();
  const u = run.units.find((x) => x.uid === d.uid);
  if (!u) return;
  const overRecycle = !!document.elementFromPoint(e.clientX, e.clientY)?.closest('#recycle-slot');
  if (overRecycle) {
    const res = run.recycleUnit(d.uid);
    if (res.ok) {
      sound.coin();
      toast(`♻️ 已回收 ${UNIT_LINE_BY_ID[u.lineId].name} · 返还 ${res.gold} Token`, 'good');
      fx.coinRain(el.recycleSlot.getBoundingClientRect().left + 60, el.recycleSlot.getBoundingClientRect().top, 12);
      renderDocks();
      updateTopbar(true);
    }
    return;
  }
  const target = world.pickUnit(run, e.clientX, e.clientY);
  const targetUid = target && target.uid !== d.uid ? target.uid : d.targetUid;
  if (targetUid) {
    applyMerge(targetUid, d.uid);
    return;
  }
  if (!d.moved) {
    lockUnitInspector(u);
    return;
  }
  const f = world.toField(e.clientX, e.clientY);
  if (f) {
    run.setPos(d.uid, f.x, f.y);
    sound.deploy();
  }
}

function applyMerge(targetUid: number, sourceUid: number): void {
  const result: MergeResult | null = run.tryMerge(targetUid, sourceUid);
  if (!result) return;
  const target = run.units.find((u) => u.uid === targetUid);
  if (target) {
    const p = world.toScreenPosition(target.pos.x, target.pos.y);
    if (result.kind === 'star') {
      fx.levelUp(p.x, p.y - 30, result.star ?? 2);
      sound.starUp(result.star ?? 2);
      toast(`${result.targetName} 升星至 ★${result.star}`, 'good');
    } else {
      fx.devour(p.x, p.y - 20);
      sound.devour();
      const mark = result.mark ? ` · 继承印记「${MARKS[result.mark].name}」` : '';
      const washed = result.washed ? ' · 幻觉副作用已洗白' : '';
      toast(`${result.targetName} 吞并进化${mark}${washed}`, 'good');
    }
    if (result.refund) toast('指令芯片生效：吞并返还 1 次免费采样 · 继承 +15%', 'good');
    if (inspectorLockedUid === target.uid) lockUnitInspector(target);
  }
  updateTopbar(true);
  if (run.pendingFineTune !== null) renderFineTune(true);
  else renderFineTune();
  if (tab === 'stats') renderStats();
}

function renderMergePreview(preview: MergePreview, target: Unit): void {
  const p = world.unitAnchorScreen(target.pos.x, target.pos.y);
  const dHp = preview.hpAfter - preview.hpBefore;
  const dAtk = Math.round((preview.atkAfter - preview.atkBefore) * 10) / 10;
  let markBlock = '';
  if (preview.kind === 'devour' && preview.markName) {
    if (preview.markInherited) {
      markBlock = `<div class="mp-mark learn">✨ 习得新被动技能：【${preview.markName}】${preview.markDesc}（印记槽 ${preview.markCount + 1}/${preview.markCap}）</div>`;
    } else if (preview.markRepeated) {
      markBlock = `<div class="mp-mark repeat">ℹ️ 已拥有【${preview.markName}】印记 · 本次仅吸收生命与攻击属性</div>`;
    } else {
      markBlock = `<div class="mp-mark full">⚠️ 印记槽已满 (${preview.markCount}/${preview.markCap}) · 本次仅吸收属性（插件铺可扩容印记槽）</div>`;
    }
    if (preview.washed) markBlock += '<div class="mp-mark wash">🧼 净化学术洗白：保留 ×1.8 高额属性养分，彻底消除幻觉走神副作用！</div>';
    if (preview.gold > 0 || preview.gems > 0) markBlock += `<div class="mp-mark gain">+🪙${preview.gold} / +💎${preview.gems}</div>`;
  }
  el.mergePreview.className = preview.kind === 'star' ? 'mp star' : 'mp devour';
  el.mergePreview.innerHTML = preview.kind === 'star'
    ? `<div class="mp-title">✨ 同名升星：★${preview.targetStar} → ★${preview.nextStar}</div>
      <div class="mp-row">❤️ 最大生命：${preview.hpBefore} → <b>${preview.hpAfter}</b> <i>+${dHp}</i></div>
      <div class="mp-row">⚔️ 攻击面板：${preview.atkBefore.toFixed(1)} → <b>${preview.atkAfter.toFixed(1)}</b> <i>+${dAtk}</i></div>
      <div class="mp-tip">⚡ 体型进阶 · 技能伤害与护盾同步随面板暴涨！</div>`
    : `<div class="mp-title">🍴 吞并进化：${preview.targetName} 吸收 ${preview.sourceName}</div>
      <div class="mp-row">❤️ 最大生命：${preview.hpBefore} → <b>${preview.hpAfter}</b> <i>+${dHp}</i></div>
      <div class="mp-row">⚔️ 攻击面板：${preview.atkBefore.toFixed(1)} → <b>${preview.atkAfter.toFixed(1)}</b> <i>+${dAtk}</i></div>
      ${markBlock}`;
  el.mergePreview.hidden = false;
  const width = 340;
  let left = p.x + 48;
  if (left + width > window.innerWidth - 12) left = p.x - width - 48;
  left = Math.max(12, left);
  const top = Math.max(12, Math.min(window.innerHeight - 250, p.y - 160));
  el.mergePreview.style.left = `${Math.round(left)}px`;
  el.mergePreview.style.top = `${Math.round(top)}px`;
}

function battleAllyAt(clientX: number, clientY: number): BattleAlly | null {
  if (!battle) return null;
  let best: BattleAlly | null = null;
  let bestD = 42;
  for (const a of battle.allies) {
    const p = world.toScreenPosition(a.x, a.y);
    const d = Math.hypot(clientX - p.x, clientY - (p.y - 30));
    if (d < bestD) {
      bestD = d;
      best = a;
    }
  }
  return best;
}

function pseudoUnit(a: BattleAlly): Unit {
  return {
    uid: a.id,
    lineId: a.lineId,
    quality: a.quality as Quality,
    star: a.star,
    maxHp: a.maxHp,
    atk: a.atk,
    range: a.range,
    speed: a.speed,
    interval: a.interval,
    maxEnergy: a.maxEnergy,
    startEnergy: a.energy,
    marks: a.marks,
    pos: { x: a.x, y: a.y },
    damage: a.dealt,
    kills: a.kills,
    absorbHp: 0,
    absorbAtk: 0,
    devourCount: 0,
    hallucinated: a.hallu,
  };
}

// ── 大字号一体式战术检视面板（紧贴悬停目标） ───────────────
function showTooltip(html: string, locked = false, anchor?: AnchorRect): void {
  if (inspectorLockedUid !== null && !locked) return;
  if (!html) {
    hideTooltip();
    return;
  }
  inspectorAnchor = anchor ?? { left: lastMouse.x, top: lastMouse.y, right: lastMouse.x, bottom: lastMouse.y };
  el.tooltip.innerHTML = `${locked ? '<button class="ins-close" data-inspector-close="1" aria-label="关闭">✕</button>' : ''}${html}`;
  el.tooltip.classList.toggle('locked', locked);
  el.tooltip.hidden = false;
  positionTooltip();
  mountPortraits();
}

function mountPortraits(): void {
  el.tooltip.querySelectorAll<HTMLElement>('[data-portrait]').forEach((node) => {
    const spec = node.dataset.portrait;
    if (!spec) return;
    const [kind, id] = spec.split(':');
    const sprite =
      kind === 'hero'
        ? getHeroSprite(id as UnitLineId)
        : kind === 'enemy'
          ? getEnemySprite(id as MobId)
          : kind === 'boss'
            ? getBossSprite(id as BossId)
            : getSymbolSprite(id as SymbolId);
    node.appendChild(spriteCanvas(sprite, 52));
  });
}

function positionTooltip(): void {
  const gap = 12;
  const tipW = el.tooltip.offsetWidth || 292;
  const tipH = el.tooltip.offsetHeight || 210;
  const a = inspectorAnchor ?? { left: lastMouse.x, top: lastMouse.y, right: lastMouse.x, bottom: lastMouse.y };
  // 默认紧贴目标右侧；若右侧超出视口，则翻转至目标左侧
  let x = a.right + gap;
  if (x + tipW > window.innerWidth - 12) {
    x = Math.max(12, a.left - tipW - gap);
  }
  // 纵向与目标中心对齐，并钳制在视口安全区内
  const centerY = (a.top + a.bottom) / 2;
  let y = Math.round(centerY - tipH / 2);
  y = Math.max(12, Math.min(window.innerHeight - tipH - 12, y));
  el.tooltip.style.left = `${Math.round(x)}px`;
  el.tooltip.style.top = `${y}px`;
}

function hideTooltip(): void {
  if (inspectorLockedUid !== null) return;
  el.tooltip.hidden = true;
}

function lockUnitInspector(u: Unit): void {
  el.tooltip.hidden = true;
  selectRailAlly(u.uid);
}

function qualityChip(q: Quality): string {
  if (q === 'prismatic') return '<span class="tt-q q-prismatic">棱彩</span>';
  const meta = QUALITY_META[q];
  return `<span class="tt-q q-${q}">${meta.label}</span>`;
}

function isApex(id: UnitLineId): boolean {
  return id === 'rsi' || id === 'pnp';
}

const UNIT_TACTICS: Record<UnitLineId, { synergy: string; counter: string }> = {
  coder: { synergy: '搭配「暴击透镜 / 战争手套」走高攻速横扫，吞并 regex 继承穿透印记录入旋风。', counter: '身板中等，别单顶 Boss 重锤；用守卫前排或回能插件补足循环。' },
  firewall: { synergy: '「护盾芯片 + 急救插件箱」形成永动前排；吞并 rag 补技能回能。', counter: '对正面减伤怪收益低，需后排 regex/rag 越过盾墙输出；B 分支可全队套盾。' },
  crawler: { synergy: '「监工战旗 + 上阵工牌」人海冲锋；B 分支沿线友军攻速光环。', counter: '冲锋后会脱离阵型，注意别让它单独撞进 howler 加速敌群。' },
  barista: { synergy: '「护盾芯片 + 双头负载均衡器」做成永动奶位；B 分支 6 秒咖啡因军令。', counter: '治疗对前排受 healNerf 的悬赏局打折，谨慎接「前后端解耦架构」。' },
  regex: { synergy: '「超频充能沙漏 + 雷电数据线」让贯穿激光高频覆盖整列，并触发检索→执行管道制导。', counter: '怕 popup 飞行绕后与 inject 眩晕；用守卫贴身掩护维持输出环境。' },
  daemon: { synergy: '「强杀进程刀」堆暴击斩杀后排治疗；B 分支毒雾封锁补丁机。', counter: '优先切入 promiser / rainbow，避免正面硬碰 legacy 钢盾。' },
  docker: { synergy: '蓝鲸集装箱专治突进刺客与自爆怪；接在检索位下游可稳定触发 Context 制导。', counter: '禁锢对 Boss 无效，别拿它单顶终局大魔王，需后排补足输出。' },
  git: { synergy: 'git blame 把离核心最近的敌群回扯挂追责，专门为检索/执行友军叠加 18% 伤害；作为检索上游可精准制导。', counter: '缺爆发，遇到护盾热修需要 RAG/CUDA 补范围伤害；★2A 扩目标、★2B 给友军护盾。' },
  rag: { synergy: '「星图日志残页 / 棱镜显卡透镜」叠高史诗率；在场持续压制过热幻觉。', counter: '被 stealth 与飞行怪贴脸时脆弱，靠 firewall 与「协同导热硅脂」阵型保护。' },
  sandbox: { synergy: '酸液池降伤 20% 是长线消耗核心，适合与守卫拦截泵组成防御流水线。', counter: '酸池需要时间铺场，Boss 爆发期要提前丢在必经走廊。' },
  balancer: { synergy: '均血 + 折射光环把单核优势摊给全队，是三级工作流的中枢运维。', counter: '没有直接爆发，别全押它一人，需搭配执行位收尾。' },
  mcp: { synergy: '「备用电池 / 蜂巢核心」叠加浮游炮数量，B 分支全军 +15% 攻击。', counter: '浮游炮寿命有限，Boss 战需要守卫泵能与回能插件维持循环。' },
  cuda: { synergy: '6 束 195% 齐射是清屏核心，放在守卫泵盾下游可吃满攻速与护盾增益。', counter: '身板偏脆，需 docker/firewall 顶住出怪走廊。' },
  zeroday: { synergy: '专杀高血 Boss 与回血补丁机；击杀掉 Token，滚雪球经济极强。', counter: '无护盾无位移，别单独放在最前排，等守卫铺好再切入。' },
  pnp: { synergy: '普攻无视护甲 + 满能量多项式坍缩，专治钢盾与高血量 Boss。', counter: '自身较脆，放在后排并用守卫与战术流插件保命。' },
  rsi: { synergy: '九宫同源觉醒后每 3.5 秒 ×1.14 无上限递归，越拖越强；配「图灵停机神谕」保命。', counter: '成型前怕爆发秒杀，用 0.1 严谨或护盾前排拖过前 10 秒。' },
  turing: { synergy: '黄金镜像复制最强友军，作为运维下游可让终端汇总吃到双倍收益。', counter: '大招依赖场上已有高攻友军，空场时收益骤降。' },
};

const CAT_TACTICS: Record<ItemCat, string> = {
  luck: '适合作为抽卡经济核心：先叠爆率再拉杆，把阶段涨价摊薄到高价值三连上。',
  devour: '吞并流核心：把低星素材喂给主力，属性继承 + 印记卫星越多，单核越强。',
  army: '军团流：配人口/替补扩容与战旗，靠数量压制 429 并发洪流。',
  skill: '技能流：回能效率与技伤叠加，让「普攻攒能 → 满格自动施法」的循环转起来。',
  tactic: '战术流：完全自动触发——前后排谐振、周期雷达、破盾协同与夜视破隐，摆好阵型就能吃满收益。',
  prism: '棱彩至高算物：0.1% 上架率，拿到即改变本局规则，优先围绕它构筑。',
};

function mobTactics(behavior: string): string {
  switch (behavior) {
    case 'melee': return '近战冲锋：用 firewall/守卫顶住第一线，阻挡容量溢出时多余近战会直扑核心。';
    case 'ranged': return '远程投掷：优先 regex/daemon 切入后排，守卫贴脸可限制其输出角度。';
    case 'stealth': return '周期隐身：检索位 0.38 感知圈或「红外夜视仪」可破隐，别让它绕过前排。';
    case 'explode': return '定时自爆：贴近前排前集火击破，别让 TODO 炸弹在阵型中心读秒。';
    case 'aura': return '加速光环：先秒夺命扩音器，否则整波敌军移速暴涨。';
    case 'heal': return '治疗单位：热修打补丁机必须优先集火，否则前排伤害被持续抹平。';
    case 'tank': return '高减伤钢盾：远程伤害会被正面减免，让 daemon 从背后突刺或使用 P=NP。';
    case 'flyer': return '飞行绕后：popup 会越过前排直扑核心，仅能被射程覆盖它的远程单位击落。';
    default: return '观察其行为标签，用阵型与职业克制。';
  }
}

function lineRecord(lineId: UnitLineId): { summons: number; bestStar: number; damage: number } {
  return run.lineStats[lineId] ?? { summons: 0, bestStar: 1, damage: 0 };
}

const ROLE_TAG_META: Record<'guard' | 'recon' | 'striker' | 'support', { label: string; color: string }> = {
  guard: { label: '🛡 守卫', color: '#1D4ED8' },
  recon: { label: '🔍 检索', color: '#0D9488' },
  striker: { label: '⚡ 执行', color: '#B45309' },
  support: { label: '☕ 运维', color: '#BE185D' },
};

function unitTooltipHtml(u: Unit, ally?: BattleAlly): string {
  const line = UNIT_LINE_BY_ID[u.lineId];
  const roleMeta = ROLE_TAG_META[line.roleTag];
  const downPipe = run.pipes.find((p) => p.fromUid === u.uid);
  const upPipe = run.pipes.find((p) => p.toUid === u.uid);
  const pipeNote = downPipe
    ? `<div class="ins-note">🔗 下游管道 → ${UNIT_LINE_BY_ID[run.units.find((x) => x.uid === downPipe.toUid)?.lineId ?? 'coder'].name}${run.pipeTerminal(downPipe.toUid) ? '（终端 +25% 技能伤害）' : ''}</div>`
    : upPipe
      ? `<div class="ins-note">🔗 上游管道 ← ${UNIT_LINE_BY_ID[run.units.find((x) => x.uid === upPipe.fromUid)?.lineId ?? 'coder'].name}</div>`
      : '';
  const hp = ally ? `${Math.ceil(ally.hp)}/${Math.round(ally.maxHp)}` : `${u.maxHp}`;
  const atk = Math.round((ally?.atk ?? u.atk) * 10) / 10;
  const stars = '★'.repeat(u.star);
  const cap = 3 + Math.floor(run.mods.markCapBonus);
  const ownMark = MARKS[line.mark];
  const markList = u.marks.length
    ? u.marks
        .map((m) => `<div class="ins-mark"><b>🧬 ${MARKS[m].name}</b><span>${MARKS[m].desc}</span></div>`)
        .join('')
    : '<div class="ins-empty">尚未继承任何被动印记</div>';
  const hallu = u.hallucinated
    ? '<div class="ins-note warn">⚠️ 幻觉态：面板 ×1.8，幻觉过载时会走神放彩虹烟花；吞并可洗净副作用</div>'
    : '';
  const energyLabel = ally
    ? `能量 ${Math.round(ally.energy)}/${ally.maxEnergy}`
    : `满能量 ${line.maxEnergy}`;
  return `<div class="ins-head">
      <div class="ins-portrait" data-portrait="hero:${u.lineId}" data-quality="${u.quality}"></div>
      <div class="ins-title"><b class="ins-name">${line.name}</b>
        <div class="ins-chips">${qualityChip(u.quality)}<span class="tt-q role-tag ${line.roleTag}">${roleMeta.label}</span><span class="ins-star">${stars}</span><span class="ins-role">${
          u.branch && !isApex(u.lineId) ? `【${FINE_TUNE[u.lineId as Exclude<UnitLineId, ApexLineId>][u.branch].name}】` : line.role
        }</span></div>
      </div>
    </div>
    <div class="ins-stats">
      <div class="ins-stat"><span>❤️ 生命</span><b>${hp}</b>${u.absorbHp > 0 ? '<small>+吞并</small>' : ''}</div>
      <div class="ins-stat"><span>⚔️ 攻击</span><b>${atk}</b>${u.absorbAtk > 0 ? '<small>+吞并</small>' : ''}</div>
      <div class="ins-stat"><span>⚡ 攻速</span><b>${(1 / u.interval).toFixed(2)}/s</b></div>
      <div class="ins-stat"><span>🎯 射程</span><b>${u.range.toFixed(2)}</b></div>
    </div>
    <div class="ins-sec"><b class="ins-sec-title">⚡ 主动技：${line.skillName}（${energyLabel}）</b><p>${line.skillDesc}</p></div>
    <div class="ins-sec"><b class="ins-sec-title">🧬 自身印记 / 已继承 (${u.marks.length}/${cap})</b>
      <div class="ins-mark own"><b>【${ownMark.name}】</b><span>${ownMark.desc}（被吞并时献出）</span></div>
      ${markList}
    </div>
    ${hallu}${pipeNote}`;
}

function enemyTooltipHtml(e: BattleEnemy): string {
  if (e.isBoss && e.boss) {
    const ratio = Math.max(0, Math.round((e.hp / e.maxHp) * 100));
    return `<div class="ins-head">
        <div class="ins-portrait" data-portrait="boss:${e.boss.id}" data-tone style="--tone:${e.boss.accent}"></div>
        <div class="ins-title"><b class="ins-name">${e.boss.name}</b>
          <div class="ins-chips"><span class="tt-q" style="--qc:${e.boss.accent}">BOSS</span><span class="ins-role">${e.boss.epithet}</span></div>
        </div>
      </div>
      <div class="ins-stats">
        <div class="ins-stat"><span>❤️ 生命</span><b>${Math.ceil(e.hp)}/${Math.round(e.maxHp)}</b></div>
        <div class="ins-stat"><span>⚔️ 攻击</span><b>${Math.round(e.atk)}</b></div>
        <div class="ins-stat"><span>⚡ 攻速</span><b>${(1 / e.interval).toFixed(2)}/s</b></div>
        <div class="ins-stat"><span>🎯 进度</span><b>${ratio}%</b></div>
      </div>
      <div class="ins-sec"><b class="ins-sec-title">💀 机制</b><p>${e.boss.desc}</p></div>
      <div class="ins-note">🛡 祖传旧接口：侧后方攻击或主动技能命中触发接口绕过 ×1.25；需求分裂症用检索扫描识破虚影。</div>`;
  }
  return `<div class="ins-head">
      <div class="ins-portrait enemy" data-portrait="enemy:${e.mobId}"></div>
      <div class="ins-title"><b class="ins-name">${e.mob.name}</b>
        <div class="ins-chips"><span class="tt-q enemy-chip">异常工单</span><span class="tt-q warn-soft">${mobFaction(e.mob.behavior)}</span><span class="ins-role">${behaviorLabel(e.mob.behavior)}</span></div>
      </div>
    </div>
    <div class="ins-stats">
      <div class="ins-stat"><span>❤️ 生命</span><b>${Math.ceil(e.hp)}/${Math.round(e.maxHp)}</b></div>
      <div class="ins-stat"><span>⚔️ 攻击</span><b>${Math.round(e.atk)}</b></div>
      <div class="ins-stat"><span>⚡ 攻速</span><b>${(1 / e.interval).toFixed(2)}/s</b></div>
      <div class="ins-stat"><span>🏃 移速</span><b>${e.speed.toFixed(3)}</b></div>
    </div>
    <div class="ins-sec"><b class="ins-sec-title">👾 讨伐情报</b><p>${e.mob.trait ?? ''}</p></div>
    <div class="ins-note">🔍 检索位普攻或主动技能可 250% 破盾；隐身/虚影用检索感知、雷达或红外夜视仪识破。</div>`;
}

function mobFaction(behavior: string): string {
  return behavior === 'tank' || behavior === 'heal' || behavior === 'aura' ? '死线故障源' : '线上阻塞体';
}

function behaviorLabel(behavior: string): string {
  return (
    {
      melee: '近战 · 冲锋',
      ranged: '远程 · 投掷',
      stealth: '隐身 · 偷袭',
      explode: '自爆 · 敢死',
      aura: '光环 · 加速',
      heal: '奶妈 · 画饼',
      tank: '坦克 · 高护甲',
      flyer: '飞行 · 弹窗',
    } as Record<string, string>
  )[behavior] ?? behavior;
}

function handleMachineHover(hover: MachineHover, anchor: AnchorRect | null = null): void {
  if (inspectorLockedUid !== null) return;
  if (!started || !hover) {
    hideTooltip();
    return;
  }
  const tip = (html: string): void => showTooltip(html, false, anchor ?? undefined);
  if (hover.type === 'symbol') {
    const def = SYMBOL_BY_ID[hover.sym];
    const line = def.lineId ? UNIT_LINE_BY_ID[def.lineId] : null;
    tip(`<div class="ins-head">
        <div class="ins-portrait symbol" data-portrait="symbol:${hover.sym}"></div>
        <div class="ins-title"><b class="ins-name">${def.name}</b>
          <div class="ins-chips"><span class="tt-q q-${def.tier}">${QUALITY_META[def.tier].label}</span></div>
        </div>
      </div>
      <div class="ins-stats">
        <div class="ins-stat"><span>🎲 出现率</span><b>${(hover.chance * 100).toFixed(1)}%</b></div>
        <div class="ins-stat"><span>📦 类型</span><b>${def.kind === 'unit' ? '召唤单位' : def.kind === 'gold' ? '货币' : def.kind === 'gem' ? '晶石' : def.kind === 'tome' ? '秘典' : def.kind === 'joker' ? '万能卡' : '干扰'}</b></div>
      </div>
      <div class="ins-sec"><b class="ins-sec-title">🧩 三连效果</b><p>${def.hint}</p></div>
      ${line ? `<div class="ins-sec"><b class="ins-sec-title">⚡ 召唤对象：${line.name}（${line.role}）</b><p>主动技【${line.skillName}】${line.skillDesc}</p></div>` : ''}
      <div class="ins-note">📌 滚轮上方常驻爆率圆点实时反映插件与工作流悬赏加成，不再受运行模式影响。</div>`);
  } else if (hover.type === 'pool') {
    tip(`<div class="tt-title">当前采样符号池</div>
      <div class="tt-line">点击机面上的 <b>[?]</b> 按钮，在右侧打开全部 20 种自然符号 + WILD 的像素图标、精确出现率与三连效果。</div>
      <div class="tt-line good">已格式化的符号会标灰为 0%，其余符号出现率自动重算；WILD 仅由悬赏令产出。</div>`);
  } else if (hover.type === 'lever') {
    const rates = run.rates();
    const chips = QUALITIES.map(
      (q) => `<span class="tt-q q-${q}">${QUALITY_META[q].label} ${(rates[q] * 100).toFixed(1)}%</span>`,
    ).join('');
    const mode = run.concurrentMode();
    const costLine =
      run.phase !== 'prep'
        ? '战斗中拉杆禁用'
        : hover.free
          ? run.overdriveSpins > 0
            ? `狂热免费连抽剩余 ${run.overdriveSpins} 次`
            : `本次拉杆 FREE · 本波免费剩余 ${run.freeSpins} 次`
          : `本次实际消耗 ${hover.cost} Token（单价 ${run.unitSpinCost()} ×${mode.costMult} 费用 · 结果 ×${mode.mult}）`;
    tip(`<div class="tt-title">TOKEN_SAMPLER 机械球杆</div>
      <div class="tt-line">${costLine} · 空格键也可拉杆</div>
      <div class="tt-line">阶段 ${run.stageIndex + 1} · 本阶段已付费采样 ${run.stageSpins} 次（每满 2 次单价 +50，过普通波不重置，击败 Boss 后重置并 +50 底价）。</div>
      <div class="tt-chips">${chips}</div>
      <div class="ins-note">🎯 中奖连线会从格心飞向左侧场上的精确站位，地面先亮起预瞄法阵。</div>`);
  } else if (hover.type === 'batch') {
    tip(`<div class="tt-title">并发采样 · 结果 ×${hover.value}</div>
      <div class="tt-line">点击循环切换 <b>结果×1/费用×1</b> → <b>结果×2/费用×3</b> → <b>结果×3/费用×6</b>：一次付费采样按结果倍率复制全部召唤单位与三连奖励，但只计 1 次阶段抽数与 1 层爆率 Buff。</div>
      <div class="tt-line good">×2 命中单位三连会直接复制 2 只同名同品质 Subagent，当场即可合成 ★2！</div>`);
  } else if (hover.type === 'pet') {
    tip(`<div class="tt-title">AI 电子小电视宠物头</div>
      <div class="tt-line">它正用颜文字盯着你：${run.petClicks >= 4 ? '(> ▽ <)' : '( •̀ ω •́ )'}</div>
      <div class="tt-line">已点 ${hover.clicks}/5 次 · 总感觉它藏了点什么…</div>`);
  } else if (hover.type === 'nudge') {
    tip(`<div class="tt-title">▼ 滚轮微调键帽</div>
      <div class="tt-line">本波剩余 <b>${hover.left}</b> 次 · 差一格时按下，滚轮整列下滚 1 格</div>`);
  } else {
    hideTooltip();
  }
}

function bindFineTuneEvents(): void {
  el.fineTune.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const card = target.closest<HTMLElement>('[data-branch]');
    if (card?.dataset.branch) applyFineTuneChoice(card.dataset.branch as 'A' | 'B');
  });
}

// ── 工作流悬赏布告栏（独立大页面） ─────────────────────────
function acceptBountyAction(id: BountyId): boolean {
  const def = run.bountyDef(id);
  const ok = run.acceptBounty(id);
  if (!ok) {
    toast(
      run.activeBounty
        ? '本波已揭榜 1 张悬赏 · 完成后自动发放奖励'
        : id === 'sla'
          ? '押注需要 80 Token'
          : id === 'devour2'
            ? '需先在备战期完成至少 1 次异种吞并（消耗队友）'
            : '战斗中或当前状态无法接取该悬赏',
      'warn',
    );
    sound.error();
    return false;
  }
  sound.coin();
  toast(`已接取工作流悬赏：${def.name} · ${def.costDesc}`, 'good');
  renderBountyLayer();
  renderDocks();
  updateTopbar(true);
  refreshTabs();
  return true;
}

const BOUNTY_TIER: Record<BountyId, 'easy' | 'mid' | 'hard'> = {
  sla: 'easy',
  noNudge: 'easy',
  elite: 'mid',
  multiclass: 'mid',
  devour2: 'mid',
  flash: 'mid',
  wild2: 'mid',
  breaker: 'mid',
  pipeline: 'hard',
  overclock: 'hard',
  solo: 'hard',
  bossrush: 'hard',
};

const BOUNTY_STAMP: Record<BountyId, string> = {
  sla: '🛡',
  elite: '💀',
  multiclass: '👥',
  overclock: '🌡',
  pipeline: '🔗',
  devour2: '🧬',
  solo: '🕊',
  noNudge: '🚫',
  flash: '⚡',
  wild2: '🃏',
  breaker: '🛡',
  bossrush: '☠',
};

const BOUNTY_TIER_LABEL: Record<'easy' | 'mid' | 'hard', string> = {
  easy: '常规绿',
  mid: '高压琥珀',
  hard: '死线赤红',
};

function bountyHint(id: BountyId): string {
  switch (id) {
    case 'sla':
      return `押金核对：${run.gold}/80 Token · 核心 ${run.hp}/${run.maxHp}`;
    case 'devour2':
      return `吞并核对：本波已吞并 ${run.devoursThisWave}/1 次`;
    case 'noNudge':
      return `微调核对：本波已用 ${run.nudgesUsedThisWave} 次`;
    case 'wild2':
      return `管道核对：已连 ${run.pipes.length}/2 条 · 终端 ${run.units.some((u) => run.pipeTerminal(u.uid)) ? '已接通' : '未接通'}`;
    case 'multiclass':
      return `编制核对：上阵 ${run.fieldCount()}/3 · 编制上限 ${run.popCap}`;
    case 'flash':
      return `节奏核对：目标 18 秒内清场 · 当前核心 ${run.hp}/${run.maxHp}`;
    case 'overclock':
      return `节奏核对：目标 22 秒内清场 · 超频锁定就绪`;
    case 'bossrush':
      return `Boss 核对：当前第 ${run.wave} 波${run.isBossWave() ? ' · 可接' : ' · 非 Boss 波'}`;
    case 'breaker':
      return `破盾核对：前 4 名敌军 35% 护盾 · 需击破 3 层`;
    default:
      return `阵容核对：${run.fieldCount()}/${run.popCap} 人 · 核心 ${run.hp}/${run.maxHp}`;
  }
}

function bountyReady(id: BountyId): boolean {
  if (run.phase !== 'prep' || run.activeBounty) return false;
  switch (id) {
    case 'sla':
      return run.gold >= 80;
    case 'devour2':
      return run.devoursThisWave >= 1;
    case 'noNudge':
      return run.nudgesUsedThisWave === 0;
    case 'wild2':
      return run.pipes.length >= 2 && run.units.some((u) => run.pipeTerminal(u.uid));
    case 'bossrush':
      return run.isBossWave();
    case 'multiclass':
      return run.fieldCount() <= 3 || !run.isOverCap();
    default:
      return true;
  }
}

function renderBountyLayer(): void {
  if (!started) return;
  const active = run.activeBounty ? run.bountyDef(run.activeBounty) : null;
  const list: BountyId[] = active ? [active.id] : run.bountyChoices;
  const buff =
    run.rateBuff.spins > 0
      ? `<span class="meta-chip good">爆率倾斜 ×${run.rateBuff.spins}${run.rateBuff.minRare ? ' · 必出稀有+' : ''}</span>`
      : '';
  const cards = list
    .map((id, i) => {
      const b = run.bountyDef(id);
      const tier = BOUNTY_TIER[id];
      const tilt = ['-0.7deg', '0.4deg', '-0.5deg'][i % 3];
      const isActive = active?.id === id;
      const ready = isActive ? true : bountyReady(id);
      const accept = run.phase === 'prep' && ready && !active;
      const tokenM = b.reward.match(/\+(\d+)\s*Token/);
      const gemM = b.reward.match(/\+(\d+)\s*算力晶石/);
      const wildM = b.reward.match(/\+(\d+)\s*张\s*🃏/);
      const loot = [
        tokenM ? `<span class="bb-loot"><i data-loot-icon="coin"></i><b>+${tokenM[1]}</b></span>` : '',
        gemM ? `<span class="bb-loot"><i data-loot-icon="gem"></i><b>+${gemM[1]}</b></span>` : '',
        wildM ? `<span class="bb-loot"><i data-loot-icon="wild"></i><b>×${wildM[1]}</b></span>` : '',
      ].join('');
      return `<article class="bb-paper tier-${tier}${isActive ? ' active' : ''}" style="--tilt:${tilt}" data-stamp="${BOUNTY_STAMP[id]}">
        <i class="bb-pin" aria-hidden="true"></i>
        <header class="bb-paper-head">
          <div class="bb-head-top"><span class="bb-id">#BOUNTY-0${i + 1}</span><span class="bb-tier-tag">${BOUNTY_TIER_LABEL[tier]}</span></div>
          <h4>${b.name}</h4>
          <span class="bb-target-stamp" title="目标剪影印章">${BOUNTY_STAMP[id]}</span>
        </header>
        <div class="bb-medal" data-medal="${id}" title="讨伐徽章插画"></div>
        <p class="bb-goal">🎯 ${b.desc}</p>
        <p class="bb-cost">⚠️ 代价：${b.costDesc}</p>
        <div class="bb-progress">${bountyHint(id)}</div>
        <div class="bb-reward-band">
          <div class="bb-loot-row">${loot || '<span class="bb-loot"><b>🎁 增益</b></span>'}</div>
          <p class="bb-reward-text">${b.reward}</p>
        </div>
        <footer class="bb-paper-foot">
          <span class="bb-ready ${ready ? 'ok' : 'wait'}">${isActive ? '契约生效中' : ready ? '条件已满足' : '条件未满足'}</span>
          ${
            isActive
              ? '<span class="bb-stamped">已揭榜 · 待结算</span>'
              : `<button class="bb-seal" data-bounty="${id}" ${accept ? '' : 'disabled'}>${run.phase === 'prep' ? '【揭榜接单】' : '战斗中'}</button>`
          }
        </footer>
      </article>`;
    })
    .join('');
  const facts = [
    `上阵 ${run.fieldCount()}/${run.popCap}`,
    `本波已吞并 ${run.devoursThisWave} 次`,
    `已连管道 ${run.pipes.length}/${run.maxPipes} 条`,
    `可用押金 ${run.gold} Token`,
    `本波微调剩余 ${run.nudgesLeft} 次`,
    `核心耐久 ${run.hp}/${run.maxHp}`,
  ]
    .map((f) => `<span class="bb-fact">${f}</span>`)
    .join('');
  el.bountyLayer.innerHTML = windowShell({
    icon: '📜',
    title: 'SUBAGENT.OS · 街头悬赏布告栏',
    subtitle: 'WORKFLOW BOUNTY BOARD · 每波限揭 1 张 · 完成自动结算',
    meta: `${buff}${chip('🃏 万能牌', { value: `${run.wildCards}/3` })}${chip('🪙', { value: run.gold })}${chip('💎', { value: run.gems })}`,
    bodyClass: 'os-window__body bb-window-body',
    body: `<div class="bb-board">
      <div class="bb-planks"><div class="bb-plaque">SUBAGENT.OS · 悬赏布告板 · WORKFLOW BOUNTY</div>${cards || '<div class="bb-empty">本次没有可接悬赏 · 打完本波会刷新新的工单</div>'}</div>
      <div class="bb-contract">
        <div class="bb-contract-head"><b>📋 本波契约就绪度监测</b><span>不用切回战场也能判断哪张单子能接</span></div>
        <div class="bb-facts">${facts}</div>
        <div class="bb-wild-note">
          <b>🃏 万能牌便签</b>
          <span>持有 ${run.wildCards}/3 张 · 悬赏令稳定产出；在采样机下舱装填后，下一抽中心格必落 WILD（覆盖 4 条连线）。</span>
        </div>
      </div>
    </div>`,
  });
  el.bountyLayer.querySelectorAll<HTMLElement>('[data-medal]').forEach((node) => {
    const id = node.dataset.medal as BountyId;
    if (id) node.appendChild(bountyBadgeCanvas(id));
  });
  el.bountyLayer.querySelectorAll<HTMLElement>('[data-loot-icon]').forEach((node) => {
    const kind = node.dataset.lootIcon;
    const canvas =
      kind === 'coin' ? uiIconCanvas('gold', 28) : kind === 'gem' ? uiIconCanvas('gem', 28) : spriteCanvas(getSymbolSprite('wild'), 28);
    node.appendChild(canvas);
  });
  el.bountyLayer.hidden = tab !== 'bounty';
}

function bindBountyLayer(): void {
  el.bountyLayer.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-bounty]');
    if (!btn?.dataset.bounty) return;
    acceptBountyAction(btn.dataset.bounty as BountyId);
  });
}

// ── 战报复盘大屏 / 实时迷你 DPS ─────────────────────────────
function fmtClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function renderReportPage(): void {
  if (!started) return;
  const live = !!battle;
  const data: BattleReportData | null = battle
    ? {
        wave: battle.wave,
        boss: battle.boss ? battle.boss.name : null,
        elapsed: battle.elapsed,
        hp: battle.hp,
        maxHp: battle.initialHp,
        totalDealt: Math.round(battle.totalDealt),
        dmgTaken: Math.round(battle.dmgTaken),
        dpsWindow: battle.dpsWindow.map((d) => ({ ...d })),
        eventLog: battle.eventLog.map((e) => ({ ...e })),
        allies: battle.allies
          .filter((a) => a.unit)
          .map((a) => ({
            id: a.id,
            lineId: a.lineId,
            quality: a.quality as Quality,
            star: a.star,
            dealt: Math.round(a.dealt),
            kills: a.kills,
            hp: Math.max(0, Math.round(a.hp)),
            maxHp: Math.round(a.maxHp),
          })),
      }
    : lastBattleData;
  const barTitle = live ? '战术遥测 · 实时战报' : '战术遥测 · 战报复盘';
  const subtitle = `WAVE ${data?.wave ?? run.wave}${data?.boss ? ` · ${data.boss}` : ''}${live ? ' · 200ms 刷新' : ' · 上一场'}`;
  const meta = `${live ? '<i class="rp-live">LIVE</i>' : ''}${chip('切回「战场」继续指挥')}`;
  if (!data) {
    el.reportLayer.innerHTML = windowShell({
      icon: '📊',
      title: barTitle,
      subtitle,
      meta,
      body: `<div class="empty-state">
        <span class="empty-state__icon" data-empty-icon="chart"></span>
        <h3>暂无战报</h3>
        <p>开战后这里会实时显示团队秒伤曲线、贡献排行与事件归因时间轴；每波结束也会自动弹出精炼交付战报卡。</p>
        ${btn('← 返回战场', { cls: 'btn--ghost rp-back', attrs: 'data-report-back="1"' })}
      </div>`,
    });
    el.reportLayer.querySelector<HTMLElement>('[data-empty-icon]')?.appendChild(uiIconCanvas('chart', 64));
    return;
  }
  const dpsNow = data.dpsWindow.length ? data.dpsWindow[data.dpsWindow.length - 1].dps : 0;
  const dpsMax = Math.max(1, ...data.dpsWindow.map((d) => d.dps));
  const rawSpark = data.dpsWindow.slice(-20);
  const spark: ({ dps: number; t: number; hot: boolean } | null)[] = [
    ...Array.from({ length: Math.max(0, 20 - rawSpark.length) }, () => null),
    ...rawSpark,
  ];
  const sparkBars = spark
    .map((d, i) => {
      if (!d) return '<i class="spark-null"></i>';
      const h = Math.max(4, Math.round((d.dps / dpsMax) * 46));
      const cls = i === spark.length - 1 ? 'now' : d.hot ? 'hot' : '';
      return `<i class="${cls}" style="--h:${h}px" title="${d.dps} DPS / ${d.t}s"></i>`;
    })
    .join('');
  const maxDealt = Math.max(1, ...data.allies.map((a) => a.dealt));
  const liveAlly = new Map<number, { bannedT: number; energyRatio: number; shield: number; hallu: boolean; temp: boolean; iters: number }>();
  let shieldNow = 0;
  let hpNow = 0;
  if (battle) {
    for (const a of battle.allies) {
      shieldNow += a.shield;
      hpNow += Math.max(0, a.hp);
      liveAlly.set(a.id, {
        bannedT: a.bannedT,
        energyRatio: a.energy / Math.max(1, a.maxEnergy),
        shield: a.shield,
        hallu: a.hallu,
        temp: a.temp,
        iters: a.lineId === 'rsi' ? a.atk : 0,
      });
    }
  }
  const allyRows = [...data.allies]
    .sort((a, b) => b.dealt - a.dealt)
    .map((a) => {
      const line = UNIT_LINE_BY_ID[a.lineId];
      const info = liveAlly.get(a.id);
      const dps = Math.round(a.dealt / Math.max(1, data.elapsed));
      const tags: string[] = [];
      if (info) {
        if (info.bannedT > 0) tags.push('<span class="rp-tag hot">🔒 风控冻结</span>');
        if (info.energyRatio >= 0.999) tags.push('<span class="rp-tag good">⚡ 满能待发</span>');
        if (battle?.tempIndex === 2) tags.push('<span class="rp-tag hot">🔥 1.8 超频</span>');
        if (info.hallu) tags.push('<span class="rp-tag">💫 幻觉走神</span>');
        if (info.shield > 0) tags.push('<span class="rp-tag">🛡 护盾</span>');
        if (info.iters > 0) tags.push(`<span class="rp-tag">♾ RSI 递归 ×${info.iters.toFixed(0)}</span>`);
        if (info.temp) tags.push('<span class="rp-tag">召唤物</span>');
      }
      return `<div class="rp-ally">
        <span data-report-hero="${a.lineId}"></span>
        <div><div class="rp-ally-name q-${a.quality}">${line.name} <small>${'★'.repeat(a.star)}</small></div>
          <div class="rp-ally-bar q-${a.quality}" style="--pct:${Math.round((a.dealt / maxDealt) * 100)}%"><i></i></div>
          <div class="rp-tags">${tags.join('')}</div></div>
        <div class="rp-ally-num"><b>${a.dealt}</b> 伤害<small>${dps} DPS · 击杀 ${a.kills}</small></div>
      </div>`;
    })
    .join('');
  const logRows = data.eventLog
    .slice(-18)
    .map(
      (e) => `<div class="rp-log-row ${e.kind}"><span class="rp-log-time">[${fmtClock(e.time)}]</span><div class="rp-log-body"><b>${e.tag}</b><span>${e.detail}</span></div></div>`,
    )
    .join('');
  const shieldPct = hpNow + shieldNow > 0 ? Math.round((shieldNow / (hpNow + shieldNow)) * 100) : 0;
  el.reportLayer.innerHTML = windowShell({
    icon: '📊',
    title: barTitle,
    subtitle,
    meta,
    body: `<div class="rp-body">
      <div class="rp-col">
        <div class="rp-sec-title">全队输出与承伤 <small>近 20 秒每秒 DPS 采样</small></div>
        <div class="rp-kpis">
          <div class="rp-kpi">团队总伤害<b>${data.totalDealt}</b></div>
          <div class="rp-kpi">实时团队 DPS<b>${dpsNow}</b></div>
          <div class="rp-kpi">承受伤害<b>${data.dmgTaken}</b></div>
          <div class="rp-kpi">核心剩余耐久<b>${Math.max(0, data.hp)}/${data.maxHp}</b></div>
        </div>
        <div class="rp-stats-row">
          <div class="rp-kpi">护盾/治疗覆盖<b>${live ? `${shieldPct}%` : '—'}</b></div>
          <div class="rp-kpi">交战时长<b>${data.elapsed.toFixed(1)}s</b></div>
        </div>
        <div class="rp-spark">${sparkBars || '<div class="rp-empty">等待第一秒 DPS 采样…</div>'}</div>
        <div class="rp-sec-title rp-sec-title--tight">⚡ 战场事件归因时间轴 <small>为什么这一刻输出暴涨 / 掉血</small></div>
        <div class="rp-log">${logRows || '<div class="rp-empty">暂无事件记录</div>'}</div>
      </div>
      <div class="rp-col">
        <div class="rp-sec-title">智能体贡献排行 <small>${data.allies.length} 名参战 · ${data.elapsed.toFixed(1)}s</small></div>
        ${allyRows || '<div class="rp-empty">本场无上阵单位</div>'}
      </div>
    </div>`,
  });
  el.reportLayer.querySelectorAll<HTMLElement>('[data-report-hero]').forEach((node) => {
    const id = node.dataset.reportHero as UnitLineId | undefined;
    if (id) node.appendChild(spriteCanvas(getHeroSprite(id), 30));
  });
}

function renderLiveDps(): void {
  const on = liveDpsOn && !!battle && tab === 'field';
  el.liveDps.hidden = !on;
  const bt = battle;
  if (!on || !bt) return;
  const elapsed = Math.max(0.6, bt.elapsed);
  const top = bt.allies
    .filter((a) => !a.temp && a.unit)
    .sort((x, y) => y.dealt - x.dealt)
    .slice(0, 3);
  const teamDps = Math.round(bt.totalDealt / elapsed);
  const items = top
    .map(
      (a) =>
        `<span class="ld-item"><span data-live-hero="${a.lineId}"></span>${UNIT_LINE_BY_ID[a.lineId].name.slice(0, 4)} <b>${Math.round(a.dealt / elapsed)}</b></span>`,
    )
    .join('');
  el.liveDps.innerHTML = `<span class="ld-item">团队 DPS <b>${teamDps}</b></span>${items}`;
  el.liveDps.querySelectorAll<HTMLElement>('[data-live-hero]').forEach((node) => {
    const id = node.dataset.liveHero as UnitLineId | undefined;
    if (id) node.appendChild(spriteCanvas(getHeroSprite(id), 18));
  });
}

function bindReportLayer(): void {
  el.reportLayer.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('[data-report-back]')) setTab('field');
  });
}

function bindRailEvents(): void {
  el.telemetryBtn.addEventListener('click', () => {
    if (railTelemetryOpen) closeRailPane('telemetry');
    else openRailTelemetry();
  });
  el.startWaveBtn.addEventListener('click', () => {
    if (!started || battle || run.phase !== 'prep') return;
    sound.click();
    startBattle();
  });
  el.fieldRail.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const close = target.closest<HTMLElement>('[data-rail-close]');
    if (close) {
      closeRailPane(close.dataset.railClose === 'inspector' ? 'inspector' : 'telemetry');
      return;
    }
    if (target.closest('[data-show-wave-report]')) showWaveReport();
  });
  window.addEventListener('resize', () => {
    if (!started) return;
    syncRailLayout();
    renderStartButton(true);
  });
}

function bindLiveToggle(): void {
  try {
    liveDpsOn = localStorage.getItem('subagent-os.liveDps') === '1';
  } catch {
    liveDpsOn = false;
  }
  el.btnLiveDps.classList.toggle('on', liveDpsOn);
  el.btnLiveDps.addEventListener('click', () => {
    liveDpsOn = !liveDpsOn;
    try {
      localStorage.setItem('subagent-os.liveDps', liveDpsOn ? '1' : '0');
    } catch {
      /* ignore */
    }
    el.btnLiveDps.classList.toggle('on', liveDpsOn);
    el.liveToggle.hidden = !(tab === 'field' && !!battle);
    el.liveDps.hidden = !(liveDpsOn && !!battle && tab === 'field');
    if (liveDpsOn && battle) renderLiveDps();
    sound.click();
  });
}

function refreshTabs(): void {
  if (!started) return;
  const bountyBtn = tabButtons.get('bounty');
  if (bountyBtn) {
    const need = run.phase === 'prep' && !run.activeBounty && run.bountyChoices.length > 0;
    let pulse = bountyBtn.querySelector('.tab-pulse');
    if (need && !pulse) {
      pulse = document.createElement('i');
      pulse.className = 'tab-pulse';
      bountyBtn.appendChild(pulse);
    } else if (!need && pulse) {
      pulse.remove();
    }
  }

}

function refreshOverlayStates(): void {
  el.liveToggle.hidden = !(tab === 'field' && !!battle);
  el.liveDps.hidden = !(liveDpsOn && !!battle && tab === 'field');
}

// ── ★2 模型微调转职 ─────────────────────────────────────────
function renderFineTune(_force = false): void {
  const uid = run.pendingFineTune;
  el.fineTune.hidden = uid === null || tab !== 'field';
  if (uid === null) return;
  const unit = run.units.find((u) => u.uid === uid);
  if (!unit) {
    run.pendingFineTune = null;
    el.fineTune.hidden = true;
    return;
  }
  const branches = run.fineTuneBranches(unit.lineId);
  if (!branches) {
    el.fineTune.hidden = true;
    return;
  }
  const line = UNIT_LINE_BY_ID[unit.lineId];
  const card = (k: 'A' | 'B'): string => {
    const b = branches[k];
    return `<button class="ft-card" data-branch="${k}">
      <span class="ft-kicker">FINE-TUNE ${k}</span>
      <b>${b.name}</b>
      <p>${b.desc}</p>
      <em>主动技：${b.skill}</em>
    </button>`;
  };
  el.fineTune.innerHTML = `<div class="ft-panel">
    <div class="ft-head"><span>FINE-TUNE · ★2 模型微调</span><b>${line.name} 该走哪条专精路线？</b><p>选择后立刻换上进阶头衔并改变主动技能形态（不可撤销）。</p></div>
    <div class="ft-cards">${card('A')}${card('B')}</div>
  </div>`;
}

function applyFineTuneChoice(branch: 'A' | 'B'): void {
  const uid = run.pendingFineTune;
  if (uid === null) return;
  const unit = run.units.find((u) => u.uid === uid);
  if (!unit) return;
  const branches = run.fineTuneBranches(unit.lineId);
  if (!branches || !run.applyFineTune(uid, branch)) return;
  const meta = QUALITY_META[unit.quality];
  fx.banner('FINE-TUNE COMPLETE', meta.color, `${UNIT_LINE_BY_ID[unit.lineId].name} → ${branches[branch].name}`, 2.8);
  sound.summon('epic');
  toast(`${UNIT_LINE_BY_ID[unit.lineId].name} 完成模型微调：${branches[branch].name} · ${branches[branch].desc}`, 'good');
  renderFineTune();
  if (inspectorLockedUid === uid) lockUnitInspector(unit);
  updateTopbar(true);
}

// ── 背包 / 替补 ──────────────────────────────────────────────
function renderBag(): void {
  el.itemBar.innerHTML = '';
  el.itemCount.textContent = `${run.bag.length}/${run.bagCap}`;
  el.itemCount.classList.toggle('full', run.bag.length >= run.bagCap);
  for (let i = 0; i < 8; i++) {
    const entry = run.bag[i];
    const slot = document.createElement('div');
    slot.className = 'tray-item';
    const num = document.createElement('span');
    num.className = 'slot-no';
    num.textContent = String(i + 1).padStart(2, '0');
    slot.appendChild(num);
    if (!entry) {
      slot.classList.add('empty');
      el.itemBar.appendChild(slot);
      continue;
    }
    const def = ITEM_BY_ID[entry.itemId];
    slot.dataset.item = entry.itemId;
    slot.title = `${def.name} Lv.${entry.level}`;
    slot.appendChild(iconCanvas(def.icon, 36));
    const dot = document.createElement('i');
    dot.className = 'tray-dot';
    dot.style.background = QUALITY_META[def.quality].color;
    slot.appendChild(dot);
    if (entry.level > 1) {
      const lv = document.createElement('span');
      lv.className = 'tray-lv';
      lv.textContent = `×${entry.level}`;
      slot.appendChild(lv);
    }
    el.itemBar.appendChild(slot);
  }
}

let itemBarBound = false;
function bindItemBar(): void {
  if (itemBarBound) return;
  itemBarBound = true;
  el.itemBar.addEventListener('mouseover', (e) => {
    const slot = (e.target as HTMLElement).closest<HTMLElement>('[data-item]');
    if (!slot) return;
    const entry = run.bag.find((b) => b.itemId === slot.dataset.item);
    if (!entry) return;
    const def = ITEM_BY_ID[entry.itemId];
    showTooltip(`<div class="tt-title">${def.name} ${qualityChip(def.quality)} <span class="lv-tag">Lv.${entry.level}</span></div>
      <div class="tt-line">${CAT_META[def.cat].label} · ${def.desc}</div>
      <div class="tt-line">同类插件自动叠加升级（最高 Lv.3）。</div>`, false, slot.getBoundingClientRect());
  });
  el.itemBar.addEventListener('mouseleave', hideTooltip);
}

// ── 采样机底托 / 战场底托 ───────────────────────────────────

function renderDocks(): void {
  if (!started) return;
  el.itemCount.textContent = `${run.bag.length}/${run.bagCap}`;
  el.itemCount.classList.toggle('full', run.bag.length >= run.bagCap);
  el.wildCount.textContent = `${run.wildCards}/${run.wildCap}`;
  el.wildCount.classList.toggle('full', run.wildCards >= run.wildCap);
  const slots: string[] = [];
  for (let i = 0; i < run.wildCap; i++) {
    const filled = i < run.wildCards;
    const armed = filled && i === 0 && run.armedWild;
    slots.push(
      `<button class="wild-slot${filled ? ' filled' : ''}${armed ? ' armed' : ''}" data-wild-slot="${i}" ${filled ? '' : 'disabled'} title="${filled ? '点击装填 / 收回万能牌' : '通过悬赏令赢取万能牌'}">
        <span class="wild-card" aria-hidden="true"><em>WILD</em><i>🃏</i></span>
        <span class="wild-info">
          <b>${filled ? '万能牌 ×1' : '空卡槽'}</b>
          <small>${filled ? (armed ? '已装填 · 中心格锁定' : '点击装填 · 中心格必出') : '悬赏令赢取后点亮'}</small>
        </span>
      </button>`,
    );
  }
  el.wildCards.innerHTML = slots.join('');
  const pips: string[] = [];
  for (let i = 0; i < 5; i++) {
    pips.push(`<i class="${run.tomeCharge > i ? (run.overdriveSpins > 0 ? 'od' : 'on') : ''}"></i>`);
  }
  const roman = ['I', 'II', 'III', 'IV', 'V', 'VI'][Math.min(5, run.stageIndex)] ?? 'I';
  const preview = run.spinCostPreview();
  el.tomeDock.innerHTML = `
    <div class="tome-line"><span class="tome-icon">📖</span><span class="tome-pips">${pips.join('')}</span><b>${Math.min(5, run.tomeCharge)}/5</b></div>
    <div class="tome-hint">${run.overdriveSpins > 0 ? `狂热未用 ×${run.overdriveSpins} · 免费采样` : '命运秘典 · 满 5 格触发 3 次免费狂热'}</div>
    <div class="tome-stage">阶段 ${roman} 抽价刻度 · 本抽 <b>${preview.free ? 'FREE' : preview.cost}</b> Token</div>`;
  el.pipeCount.textContent = `${run.pipes.length}/${run.maxPipes}`;
  el.pipeSlot.classList.toggle('pipe-on', pipeMode);
}

function bindDockEvents(): void {
  el.wildCards.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-wild-slot]');
    if (!btn) return;
    if (run.phase !== 'prep') {
      toast('战斗中无法装填万能牌', 'warn');
      return;
    }
    if (run.armedWild) {
      run.setArmedWild(false);
      toast('已收回万能牌装填', '');
    } else if (run.wildCards > 0) {
      run.setArmedWild(true);
      sound.click();
      sound.cardArm();
      toast('🃏 已装填万能牌 · 下一抽中心格必定落入 WILD（覆盖 4 条连线）', 'good');
    }
    renderDocks();
    updateTopbar(true);
  });
  el.pipeSlot.addEventListener('click', () => {
    if (run.phase !== 'prep') {
      toast('仅备战期可以编排工作流管道', 'warn');
      return;
    }
    pipeMode = !pipeMode;
    if (!pipeMode) cancelWiring();
    renderDocks();
    sound.click();
    toast(
      pipeMode
        ? '🔗 连线模式：依次点击两名 Subagent（上游 → 下游），或按住 Shift/右键直接拖拽'
        : '已退出连线模式 · 右键任意管道可无损断开',
      pipeMode ? 'good' : '',
    );
  });
  el.pipeClear.addEventListener('click', (e) => {
    e.stopPropagation();
    if (run.phase !== 'prep') return;
    run.clearPipes();
    cancelWiring();
    renderDocks();
    sound.pipeLink();
    toast('已清空全部工作流管道', '');
  });
  el.recycleSlot.addEventListener('mouseenter', () => {
    if (run.phase === 'prep' && dragging) el.recycleSlot.classList.add('hot');
  });
  el.recycleSlot.addEventListener('mouseleave', () => {
    if (!dragging) el.recycleSlot.classList.remove('hot');
  });
}

// ── 插件小铺：左叙事舞台 + 右上 3 下 2 货架 ─────────────────
function renderShop(): void {
  const layer = el.shopLayer;
  if (!layer) return;
  layer.innerHTML = '';
  const right = document.createElement('div');
  right.className = 'shop-right';

  const inspector = document.createElement('aside');
  inspector.id = 'shop-inspector';
  inspector.className = 'shop-inspector';
  shopInspectorEl = inspector;
  right.appendChild(inspector);

  const plugins = document.createElement('div');
  plugins.className = 'shop-row-plugins';
  run.shopItems.forEach((stock, index) => {
    const def = ITEM_BY_ID[stock.itemId];
    if (!def) return;
    const meta = QUALITY_META[def.quality];
    const card = document.createElement('button');
    card.className = `shop-card q-${def.quality}${stock.sold ? ' sold' : ''}`;
    card.dataset.index = String(index);
    card.style.color = meta.color;
    if (def.quality === 'prismatic') card.classList.add('prism');
    const band = document.createElement('span');
    band.className = 'shop-band';
    band.textContent = `${meta.label} · ${def.cat === 'prism' ? '至高算物' : CAT_META[def.cat].label}`;
    const socket = document.createElement('span');
    socket.className = 'shop-socket';
    const icon = iconCanvas(def.icon, 64);
    icon.className = 'icon';
    socket.appendChild(icon);
    const name = document.createElement('span');
    name.className = 'item-name-sm';
    name.textContent = def.name;
    const desc = document.createElement('span');
    desc.className = 'item-desc';
    desc.textContent = def.desc;
    const owned = run.bag.find((b) => b.itemId === def.id);
    const badge = document.createElement('span');
    badge.className = 'owned-badge';
    badge.textContent = owned ? `已装 Lv.${owned.level}${owned.level >= 3 ? ' · 满级质变' : ' · 再购可强化'}` : '未装备 · 购入激活 Lv.1';
    const level = document.createElement('span');
    level.className = 'shop-level';
    for (let n = 1; n <= 3; n++) {
      if (n > 1) {
        const arrow = document.createElement('em');
        arrow.textContent = '›';
        level.appendChild(arrow);
      }
      const node = document.createElement('i');
      node.textContent = `Lv.${n}`;
      if (owned && owned.level >= n) node.classList.add('on');
      level.appendChild(node);
    }
    const buy = document.createElement('span');
    buy.className = 'shop-buy';
    if (stock.sold) {
      buy.textContent = '已装入机箱';
    } else {
      buy.append(uiIconCanvas(stock.price.kind === 'gem' ? 'gem' : 'gold', 16), document.createTextNode(`${stock.price.amount} 购入`));
    }
    card.append(band, socket, name, desc, badge, level, buy);
    if (stock.sold) {
      const stamp = document.createElement('span');
      stamp.className = 'sold-stamp';
      stamp.textContent = '已装入机箱';
      card.appendChild(stamp);
    }
    plugins.appendChild(card);
  });
  right.appendChild(plugins);

  const tools = document.createElement('div');
  tools.className = 'shop-row-tools';
  const makeTool = (action: string, icon: HTMLElement | string, label: string, desc: string, priceNode: HTMLElement, cls = ''): HTMLButtonElement => {
    const card = document.createElement('button');
    card.className = `fn-card${cls ? ' ' + cls : ''}`;
    card.dataset.action = action;
    const iconWrap = document.createElement('span');
    iconWrap.className = 'fn-icon';
    if (typeof icon === 'string') iconWrap.textContent = icon;
    else iconWrap.appendChild(icon);
    const textWrap = document.createElement('span');
    textWrap.className = 'fn-text';
    const labelEl = document.createElement('span');
    labelEl.className = 'fn-label';
    labelEl.textContent = label;
    const descEl = document.createElement('span');
    descEl.className = 'fn-desc';
    descEl.textContent = desc;
    textWrap.append(labelEl, descEl);
    card.append(iconWrap, textWrap, priceNode);
    return card;
  };
  const removePrice = document.createElement('span');
  removePrice.className = 'price-row';
  const removeCost = run.removeCost('coder');
  if (removeCost === 0) removePrice.textContent = '免费';
  else removePrice.append(uiIconCanvas('gem', 16), document.createTextNode(`${removeCost}`));
  tools.appendChild(makeTool('remove', uiIconCanvas('scissors', 40), '格式化删符', '永久从采样池删 1 种符号', removePrice));

  const rerollPrice = document.createElement('span');
  rerollPrice.className = 'price-row';
  const rerollCost = run.rerollCost();
  if (rerollCost === 0) rerollPrice.textContent = '免费';
  else rerollPrice.append(uiIconCanvas('gem', 16), document.createTextNode(`${rerollCost}`));
  tools.appendChild(makeTool('reroll', iconCanvas('dice', 40), '刷新货架', '重掷 3 件插件商品', rerollPrice, 'dice'));
  const feedPrice = document.createElement('span');
  feedPrice.className = 'price-row';
  if (run.catQuestClaimed) feedPrice.textContent = '已达成';
  else feedPrice.append(uiIconCanvas('gold', 16), document.createTextNode('40'));
  tools.appendChild(
    makeTool(
      'feed',
      uiIconCanvas('rice', 40),
      '投喂店长白米饭',
      run.catQuestClaimed ? '今日已吃饱打嗝' : `进度 ${run.fishFed}/2 · 喂满得 💎×2 + 🃏×1`,
      feedPrice,
      'feed',
    ),
  );
  right.appendChild(tools);

  layer.appendChild(right);
  layer.appendChild(buildWhaleBubble());
  const rm = document.createElement('button');
  rm.className = 'rmrf-btn';
  rm.dataset.action = 'rmrf';
  rm.textContent = '⚠ rm -rf';
  layer.appendChild(rm);
  const first = run.shopItems.findIndex((x) => !x.sold);
  renderShopInspector(first >= 0 ? 'item' : 'default', first >= 0 ? first : undefined);
}

const WHALE_LINES = [
  '欢迎光临～今天想淘点 MCP 硬件吗？',
  '老板，来碗白米饭吗？我最近在学 DeepSeek 的省钱哲学。',
  '这台 CRT 是本地主控淘汰下来的，还能用！',
  'EPIC 以上的货我都想自己留着…',
  '你抽到的棱彩奇点，能不能分我一点算力？',
  '仓库里的 Docker 鲸是我表哥，真的。',
];

function buildWhaleBubble(): HTMLElement {
  const bubble = document.createElement('div');
  bubble.className = 'whale-bubble';
  const line = document.createElement('div');
  line.className = 'wb-line';
  line.textContent = run.catQuestClaimed
    ? '呃啊…吃饱了，今天打烊前都不饿了。'
    : run.fishFed > 0
      ? '好吃！再来一碗就能凑整啦～'
      : WHALE_LINES[Math.floor(Math.random() * WHALE_LINES.length)];
  const hint = document.createElement('small');
  hint.className = 'wb-hint';
  hint.textContent = run.catQuestClaimed
    ? '本局已领取：+2 晶石 · +1 万能牌'
    : `投喂进度 ${run.fishFed}/2 · 请点下方「🍚 投喂白米饭」服务卡`;
  bubble.append(line, hint);
  return bubble;
}

let shopInspectorEl: HTMLElement | null = null;

function renderShopInspector(kind: 'default' | 'item' | 'remove' | 'reroll' | 'rmrf' | 'feed', index?: number): void {
  if (!shopInspectorEl) return;
  if (kind === 'default') {
    const idx = run.shopItems.findIndex((x) => !x.sold);
    if (idx >= 0) {
      renderShopInspector('item', idx);
      return;
    }
    shopInspectorEl.innerHTML = `<div class="si-kicker">MCP HARDWARE · 规格说明区</div>
      <div class="si-title">货架已售罄</div>
      <p class="si-desc">本波 3 件插件均已售出，可用右下「刷新货架」重掷新货。</p>
      <div class="si-foot"><span>Token <b>${run.gold}</b></span><span>晶石 <b>${run.gems}</b></span></div>`;
    return;
  }
  if (kind === 'item') {
    const stock = index !== undefined ? run.shopItems[index] : undefined;
    if (!stock) return;
    const def = ITEM_BY_ID[stock.itemId];
    const meta = QUALITY_META[def.quality];
    const owned = run.bag.find((b) => b.itemId === def.id);
    const after = owned ? Math.min(3, owned.level + 1) : 1;
    const preview = owned
      ? owned.level >= 3
        ? '已装 Lv.3（满级）· 无法继续叠加'
        : `已装 Lv.${owned.level} → 购入后升至 Lv.${after}（${after === 3 ? '质变满级' : '效果翻倍'}）`
      : '未装备 → 购入后激活 Lv.1';
    const lvNodes = [1, 2, 3]
      .map((n) => `<i class="${owned && owned.level >= n ? 'on' : ''}">Lv.${n}</i>`)
      .join('<em>›</em>');
    shopInspectorEl.innerHTML = `<div class="si-kicker">MCP HARDWARE · SPEC LCD</div>
      <div class="si-row">
        <span class="si-ic q-${def.quality}" data-shop-icon="${def.icon}"></span>
        <div class="si-main">
          <div class="si-title">${def.name}</div>
          <div class="si-tags"><span class="si-tag q-${def.quality}">${meta.label}</span><span class="si-tag cat-${def.cat}">${def.cat === 'prism' ? '至高算物' : CAT_META[def.cat].label}</span></div>
          <p class="si-desc">${highlightNumbers(def.desc)}</p>
          <div class="si-level">${lvNodes}</div>
        </div>
        <div class="si-side">
          <span class="si-price">${stock.price.amount}<small>${stock.price.kind === 'gem' ? '晶石' : 'Token'}</small></span>
          <span class="si-owned">${owned ? `已装 Lv.${owned.level}` : '未装备'}</span>
          <span class="si-state">${stock.sold ? '已装入机箱' : run.canAfford(stock.price) ? '● 可购买' : '货币不足'}</span>
        </div>
      </div>`;
    const iconWrap = shopInspectorEl.querySelector<HTMLElement>('[data-shop-icon]');
    if (iconWrap) iconWrap.appendChild(iconCanvas(def.icon, 56));
    const previewNote = shopInspectorEl.querySelector<HTMLElement>('.si-level');
    if (previewNote) previewNote.title = preview;
    return;
  }
  const fnMap = {
    remove: {
      title: '格式化删符',
      tags: ['采样池', '首次免费'],
      desc: `从采样池永久删除 1 种符号（WILD 除外），提升其余符号出现率。当前费用：<b>${run.removeCost('coder') === 0 ? '免费' : `${run.removeCost('coder')} 晶石`}</b>。`,
    },
    reroll: {
      title: '刷新货架',
      tags: ['货架刷新', '晶石'],
      desc: `重掷 3 件随机插件，费用 <b>${run.rerollCost()}</b> 晶石。已售出的货架会整批刷新。`,
    },
    rmrf: {
      title: 'rm -rf',
      tags: ['禁断按钮', '不要按'],
      desc: '大肥鱼店长说：这个按钮千万别按。连按两次会触发删库跑路结局，并解锁彩蛋图鉴。',
    },
    feed: {
      title: '投喂店长白米饭',
      tags: ['常驻服务', '大肥鱼特供'],
      desc: run.catQuestClaimed
        ? '大肥鱼今天已经吃饱打嗝了。本局奖励已发放：<b>+2 晶石 · +1 张万能牌</b>。'
        : `花 <b>40 Token</b> 端上一碗白米饭（当前 ${run.fishFed}/2）。喂满两碗，大肥鱼会回赠 <b>+2 算力晶石 + 1 张万能牌</b>。`,
    },
  } as const;
  const info = fnMap[kind];
  shopInspectorEl.innerHTML = `<div class="si-kicker">MCP HARDWARE · 规格说明区</div>
    <div class="si-title">${info.title}</div>
    <div class="si-tags">${info.tags.map((t) => `<span class="si-tag">${t}</span>`).join('')}</div>
    <p class="si-desc">${highlightNumbers(info.desc)}</p>
    <div class="si-foot"><span>Token <b>${run.gold}</b></span><span>晶石 <b>${run.gems}</b></span></div>`;
}

function highlightNumbers(text: string): string {
  return text.replace(/([+\-]?\d+(?:\.\d+)?%?)/g, '<b>$1</b>');
}

function bindShopEvents(): void {
  el.shopLayer.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target.closest('.rmrf-btn')) {
      handleRmrf();
      return;
    }
    const card = target.closest<HTMLElement>('.shop-card');
    if (card) {
      buyShopItem(Number(card.dataset.index));
      return;
    }
    const fn = target.closest<HTMLElement>('.fn-card');
    if (fn) {
      if (fn.dataset.action === 'remove') openRemovePop();
      else if (fn.dataset.action === 'reroll') rerollShop();
      else if (fn.dataset.action === 'feed') feedFishAction();
      return;
    }
    const sym = target.closest<HTMLElement>('.sym-cell');
    if (sym && sym.dataset.sym) {
      removeSymbol(sym.dataset.sym as SymbolId);
      return;
    }
    if (target.closest('[data-close-remove]')) closeRemovePop();
  });
  el.shopLayer.addEventListener('mouseover', (e) => {
    const target = e.target as HTMLElement;
    const card = target.closest<HTMLElement>('.shop-card');
    if (card) {
      renderShopInspector('item', Number(card.dataset.index));
      const stock = run.shopItems[Number(card.dataset.index)];
      const def = stock ? ITEM_BY_ID[stock.itemId] : null;
      world.setShopHoverTier(def?.quality ?? null);
      return;
    }
    const fn = target.closest<HTMLElement>('.fn-card');
    if (fn) {
      const action = fn.dataset.action;
      renderShopInspector(action === 'remove' ? 'remove' : action === 'feed' ? 'feed' : 'reroll');
      world.setShopHoverTier(null);
      if (action === 'feed') world.showShopFace('peek', 900);
      return;
    }
    if (target.closest('.rmrf-btn')) {
      renderShopInspector('rmrf');
      world.setShopHoverTier(null);
      world.showShopFace('work-boss', 900);
    }
  });
  el.shopLayer.addEventListener('mouseleave', () => {
    renderShopInspector('default');
    world.setShopHoverTier(null);
  });

}

function buyShopItem(index: number): void {
  if (run.phase !== 'prep' || machine.spinning || machine.nudgeBusy) {
    toast(run.phase !== 'prep' ? '战斗中无法交易 · 先打完这一波' : '请等待滚轮采样结算完成', 'warn');
    sound.error();
    return;
  }
  const result = run.buyShopItem(index);
  if (!result.ok) {
    toast(result.reason ?? '无法购买', 'warn');
    world.showShopFace('broke', 1600);
    sound.error();
    return;
  }
  sound.coin();
  world.showShopFace(Math.random() < 0.55 ? 'celebrate' : 'heart', 1600);
  const item = result.item;
  if (item) {
    toast(`购入 ${item.name}${result.level && result.level > 1 ? ` · 强化至 Lv.${result.level}` : ''}`, 'good');
  }
  renderShop();
  renderBag();
  updateTopbar(true);
}

function feedFishAction(): void {
  const res = run.feedFish();
  toast(res.reward, res.ok ? 'good' : 'warn');
  if (res.ok) {
    sound.riceFeed();
    world.showShopFace(res.done ? 'celebrate' : 'eat-rice', 1700);
    if (res.done) {
      sound.egg();
      fx.banner('RICE OVERLOAD', '#2563EB', '大肥鱼吃饱啦 · +2 晶石 +1 张万能牌', 3);
    }
    renderShop();
    renderDocks();
    updateTopbar(true);
  } else {
    world.showShopFace('broke', 1600);
    sound.error();
  }
}

function rerollShop(): void {
  if (run.phase !== 'prep' || machine.spinning || machine.nudgeBusy) {
    toast(run.phase !== 'prep' ? '战斗中无法刷新货架' : '请等待滚轮采样结算完成', 'warn');
    return;
  }
  if (!run.rerollShop()) {
    toast('晶石不足，无法刷新', 'warn');
    world.showShopFace('broke', 1600);
    sound.error();
    return;
  }
  sound.click();
  world.showShopFace('smug', 1500);
  renderShop();
  updateTopbar(true);
}

function openRemovePop(): void {
  if (run.phase !== 'prep' || machine.spinning || machine.nudgeBusy) {
    toast(run.phase !== 'prep' ? '战斗中无法修改采样池' : '请等待滚轮采样结算完成', 'warn');
    return;
  }
  closeRemovePop();
  const pop = document.createElement('div');
  pop.className = 'remove-pop';
  const title = document.createElement('h4');
  const cost = run.removeCost('coder');
  title.textContent = `格式化 1 种采样符号 · ${cost === 0 ? '首次免费' : `${cost} 晶石`}`;
  const grid = document.createElement('div');
  grid.className = 'sym-grid';
  for (const sym of SYMBOLS) {
    if (sym.id === 'wild') continue;
    const cell = document.createElement('button');
    cell.className = `sym-cell${run.canRemoveSymbol(sym.id) ? '' : ' disabled'}`;
    cell.dataset.sym = sym.id;
    const icon = spriteCanvas(getSymbolSprite(sym.id), 32);
    const chance = document.createElement('span');
    chance.className = 'sym-chance';
    chance.textContent = `${(run.symbolChance(sym.id) * 100).toFixed(1)}%`;
    cell.append(icon, chance);
    grid.appendChild(cell);
  }
  const actions = document.createElement('div');
  actions.className = 'remove-actions';
  const close = document.createElement('button');
  close.className = 'pixel-btn-sm';
  close.dataset.closeRemove = '1';
  close.textContent = '再想想';
  actions.appendChild(close);
  pop.append(title, grid, actions);
  el.shopLayer.appendChild(pop);
}

function closeRemovePop(): void {
  el.shopLayer.querySelector('.remove-pop')?.remove();
}

function removeSymbol(sym: SymbolId): void {
  if (!run.canRemoveSymbol(sym)) return;
  const cost = run.removeCost(sym);
  if (!run.removeSymbol(sym)) {
    toast('晶石不足，无法删除', 'warn');
    sound.error();
    return;
  }
  sound.coin();
  world.showShopFace('smug', 1500);
  const def = SYMBOL_BY_ID[sym];
  toast(`已格式化「${def.name}」${cost === 0 ? ' · 免费' : ''}`, 'good');
  closeRemovePop();
  renderShop();
  updateTopbar(true);
}

function handleRmrf(): void {
  if (run.phase === 'over') return;
  if (rmClicks === 0) {
    rmClicks = 1;
    rmTimer = window.setTimeout(() => {
      rmClicks = 0;
      el.shopLayer.querySelector('.rmrf-btn')?.classList.remove('armed');
    }, 3500);
    el.shopLayer.querySelector('.rmrf-btn')?.classList.add('armed');
    world.showShopFace('smug', 1500);
    toast('大肥鱼：这个红色按钮千万别按…', 'warn');
    sound.egg();
    return;
  }
  window.clearTimeout(rmTimer);
  rmClicks = 0;
  triggerDeletion();
}

function triggerDeletion(): void {
  sound.deleteAll();
  battle = null;
  pendingBatch = null;
  machine.reset();
  run.deleteDatabase();
  el.stageBadge.hidden = true;
  el.overlay.hidden = true;
  setTab('field');
  fx.rmrf(() => showEndingOverlay('删库跑路'));
  updateTopbar(true);
}

// ── 每波交付战报卡（顶部悬浮 · 3.5s 自动收起） ──────────────
function showWaveReport(): void {
  const report = run.lastWaveReport;
  if (!report) return;
  const rows = [...report.rows].sort((a, b) => b.damage - a.damage).slice(0, 3);
  const maxDmg = Math.max(1, ...rows.map((r) => r.damage));
  el.waveReport.innerHTML = '';
  const panel = document.createElement('div');
  panel.className = 'wr-panel';
  const mvp = report.mvp;
  const head = document.createElement('div');
  head.className = 'wr-head';
  head.innerHTML = `<div class="wr-kicker">本波交付战报 · WAVE ${report.waveCleared} · ⏱ 3.5s 后自动收起</div>
    <div class="wr-title">第 ${report.waveCleared} 波需求成功交付${mvp ? ` · MVP ${UNIT_LINE_BY_ID[mvp.lineId].name}` : ''}</div>
    <div class="wr-rewards"><span>+🪙 ${report.gold} Token</span><span>+💎 ${report.gems} 算力晶石</span><span>团队输出 ${report.rows.reduce((s, r) => s + r.damage, 0)}</span></div>
    ${report.bounty ? `<div class="wr-bounty"><b>工作流悬赏达成 · ${report.bounty.name}</b><span>${report.bounty.reward}</span></div>` : ''}`;
  panel.appendChild(head);
  const list = document.createElement('div');
  list.className = 'wr-list';
  rows.forEach((row, i) => {
    const line = UNIT_LINE_BY_ID[row.lineId];
    const meta = QUALITY_META[row.quality];
    const item = document.createElement('div');
    item.className = `wr-row${i === 0 && report.mvp ? ' mvp' : ''}`;
    const iconWrap = document.createElement('span');
    iconWrap.className = 'wr-avatar';
    iconWrap.style.borderColor = meta.color;
    iconWrap.appendChild(spriteCanvas(getHeroSprite(row.lineId), 34));
    const name = document.createElement('span');
    name.className = 'wr-name';
    name.innerHTML = `${line.name} <small class="q-${row.quality}">${'★'.repeat(row.star)}</small>${i === 0 && report.mvp ? ' <b class="wr-crown">👑 MVP</b>' : ''}`;
    const bar = document.createElement('div');
    bar.className = 'wr-bar';
    const fill = document.createElement('i');
    fill.style.width = `${Math.round((row.damage / maxDmg) * 100)}%`;
    fill.style.color = meta.color;
    bar.appendChild(fill);
    const num = document.createElement('span');
    num.className = 'wr-num';
    num.innerHTML = `<b>${row.damage}</b> 伤害<small>击杀 ${row.kills}</small>`;
    item.append(iconWrap, name, bar, num);
    list.appendChild(item);
  });
  panel.appendChild(list);
  const actions = document.createElement('div');
  actions.className = 'wr-actions';
  const cont = document.createElement('button');
  cont.className = 'pixel-btn-sm gold wr-continue';
  cont.dataset.action = 'continue';
  cont.textContent = '⚡ 继续备战';
  const reportBtn = document.createElement('button');
  reportBtn.className = 'pixel-btn-sm wr-shop';
  reportBtn.dataset.action = 'report';
  reportBtn.textContent = '📊 查看完整战报';
  actions.append(reportBtn, cont);
  panel.appendChild(actions);
  el.waveReport.appendChild(panel);
  el.waveReport.hidden = false;
  waveReportOpen = true;
  renderWaveProgress(true);
  sound.win('rare');
  window.clearTimeout(waveReportTimer);
  waveReportTimer = window.setTimeout(() => closeWaveReport(), 3500);
  armWaveReportDismiss();
}

let waveReportDismiss: ((e: PointerEvent) => void) | null = null;

function armWaveReportDismiss(): void {
  if (waveReportDismiss) window.removeEventListener('pointerdown', waveReportDismiss, true);
  waveReportDismiss = (e: PointerEvent) => {
    const target = e.target as HTMLElement | null;
    const action = target?.closest?.('[data-action]')?.getAttribute('data-action') ?? '';
    closeWaveReport();
    if (action === 'shop') setTab('shop');
    else if (action === 'report') setTab('report');
  };
  window.setTimeout(() => {
    if (waveReportOpen && waveReportDismiss) window.addEventListener('pointerdown', waveReportDismiss, true);
  }, 0);
}

function bindWaveReport(): void {
  el.waveReport.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const action = target.closest<HTMLElement>('[data-action]')?.dataset.action;
    if (action === 'report') {
      closeWaveReport();
      setTab('report');
      return;
    }
    if (action === 'continue') closeWaveReport();
  });
}

// ── 双页精装技术档案手册 ────────────────────────────────────
interface CodexCardView {
  id: string;
  name: string;
  sub?: string;
  locked: boolean;
  color: string;
  sprite: HTMLCanvasElement;
  apex?: boolean;
  tier?: Quality;
  roleTag?: string;
}

function cardSprite(
  kind: 'hero' | 'enemy' | 'boss' | 'item' | 'symbol',
  id: string,
  size: number,
  locked: boolean,
): HTMLCanvasElement {
  const sprite =
    kind === 'hero'
      ? getHeroSprite(id as UnitLineId)
      : kind === 'enemy'
        ? getEnemySprite(id as MobId)
        : kind === 'boss'
          ? getBossSprite(id as BossId)
          : kind === 'item'
            ? getItemSprite(id)
            : getSymbolSprite(id as SymbolId);
  return spriteCanvas(locked ? silhouetteSprite(sprite) : sprite, size);
}

function eggIcon(eggId: string): string {
  if (eggId === 'pet_medal') return 'medal';
  if (eggId === 'rm_rf') return 'pact';
  return 'star';
}

function endingIcon(endingId: string): string {
  if (endingId === '上市敲钟') return 'medal';
  if (endingId === '弹尽粮绝') return 'skull';
  return 'pact';
}

function unitCardView(lineId: UnitLineId, size = 44): CodexCardView {
  const line = UNIT_LINE_BY_ID[lineId];
  const locked = !run.codex.data.units.includes(lineId);
  return {
    id: lineId,
    name: line.name,
    sub: line.role,
    locked,
    color: line.accent,
    sprite: cardSprite('hero', lineId, size, locked),
    apex: lineId === 'rsi' || lineId === 'pnp',
    tier: line.tier,
    roleTag: line.roleTag,
  };
}

function markCardView(markId: keyof typeof MARKS): CodexCardView {
  const mark = MARKS[markId];
  const grant = UNIT_LINES.find((u) => u.mark === markId);
  const known = grant ? run.codex.data.units.includes(grant.id) : false;
  return {
    id: `mark:${markId}`,
    name: mark.name,
    sub: '吞并印记',
    locked: !known,
    color: '#7C3AED',
    sprite: cardSprite('symbol', grant?.symbol ?? 'wild', 40, !known),
  };
}

function itemCardView(itemId: string, size = 40): CodexCardView {
  const item = ITEM_BY_ID[itemId];
  const locked = !run.codex.data.items.includes(item.id);
  return {
    id: item.id,
    name: item.name,
    sub: CAT_META[item.cat].label,
    locked,
    color: QUALITY_META[item.quality].color,
    sprite: cardSprite('item', item.icon, size, locked),
  };
}

function codexTabDefs(): { key: CodexCategory; label: string; value: number; total: number }[] {
  const codex = run.codex.data;
  const eggCount = ALL_EGGS.filter((egg) => run.codex.eggUnlocked(egg)).length;
  return [
    { key: 'units', label: '智能体', value: codex.units.length, total: CODEX_TOTALS.units },
    { key: 'mobs', label: '异常工单', value: codex.mobs.length + codex.bosses.length, total: CODEX_TOTALS.mobsBosses },
    { key: 'items', label: '插件硬件', value: codex.items.length, total: CODEX_TOTALS.items },
    { key: 'marks', label: '吞并印记', value: Object.keys(MARKS).length, total: Object.keys(MARKS).length },
    { key: 'records', label: '战绩彩蛋', value: codex.endings.length + eggCount, total: CODEX_TOTALS.endingsEggs },
  ];
}

function makeCard(entry: CodexCardView, iconSize = 44): HTMLButtonElement {
  const card = document.createElement('button');
  card.className = `codex-card${entry.locked ? ' locked' : ''}${entry.id === selectedCodexId ? ' selected' : ''}${
    entry.apex ? ' apex' : ''
  }`;
  card.dataset.id = entry.id;
  const dot = document.createElement('span');
  dot.className = 'codex-card-dot';
  dot.style.background = entry.tier ? QUALITY_META[entry.tier].color : entry.color;
  card.appendChild(dot);
  const roleGlyph: Record<string, string> = { guard: '🛡', striker: '⚡', recon: '🔍', support: '☕' };
  if (entry.roleTag && !entry.locked) {
    const role = document.createElement('span');
    role.className = 'codex-card-role';
    role.textContent = roleGlyph[entry.roleTag] ?? '·';
    card.appendChild(role);
  }
  const icon = document.createElement('span');
  icon.className = 'codex-card-icon';
  icon.appendChild(entry.sprite);
  card.appendChild(icon);
  if (!entry.locked) {
    const name = document.createElement('span');
    name.className = 'codex-card-name';
    name.textContent = entry.name;
    card.appendChild(name);
  } else {
    const sub = document.createElement('small');
    sub.className = 'codex-card-sub';
    sub.textContent = '未解锁';
    card.appendChild(sub);
  }
  card.addEventListener('click', () => {
    selectedCodexId = entry.id;
    codexForm = 1;
    codexBranch = 'A';
    sound.click();
    refreshCodexSelection();
  });
  void iconSize;
  return card;
}





function codexFilters(): { key: string; label: string }[] {
  if (codexCategory === 'units') {
    return [
      { key: 'all', label: '全部' },
      { key: 'guard', label: '🛡 守卫' },
      { key: 'striker', label: '⚡ 执行' },
      { key: 'recon', label: '🔍 检索' },
      { key: 'support', label: '☕ 运维' },
      { key: 'prismatic', label: '✦ 棱彩' },
    ];
  }
  if (codexCategory === 'mobs') {
    return [
      { key: 'all', label: '全部' },
      { key: 'melee', label: '近战' },
      { key: 'ranged', label: '远程' },
      { key: 'heavy', label: '重装' },
      { key: 'special', label: '特种' },
      { key: 'boss', label: '💀 Boss' },
    ];
  }
  if (codexCategory === 'items') {
    return [
      { key: 'all', label: '全部' },
      { key: 'luck', label: '欧皇' },
      { key: 'devour', label: '吞噬' },
      { key: 'army', label: '军团' },
      { key: 'skill', label: '技能' },
      { key: 'tactic', label: '战术' },
      { key: 'prism', label: '棱彩' },
    ];
  }
  if (codexCategory === 'marks') {
    return [
      { key: 'all', label: '全部' },
      { key: 'attack', label: '进攻' },
      { key: 'defense', label: '生存' },
      { key: 'utility', label: '功能' },
    ];
  }
  return [
    { key: 'all', label: '全部' },
    { key: 'ending', label: '结局' },
    { key: 'egg', label: '彩蛋' },
  ];
}

function mobGroup(behavior: string): string {
  if (behavior === 'melee' || behavior === 'explode') return 'melee';
  if (behavior === 'ranged') return 'ranged';
  if (behavior === 'tank' || behavior === 'heal' || behavior === 'aura') return 'heavy';
  return 'special';
}

const MARK_FILTER_GROUP: Record<string, string> = {
  cleave: 'attack',
  haste: 'attack',
  crit: 'attack',
  pierce: 'attack',
  meteor: 'attack',
  chain: 'attack',
  execute: 'attack',
  venom: 'attack',
  block: 'defense',
  regen: 'defense',
  swarm: 'defense',
  drone: 'defense',
  frost: 'defense',
  focus: 'utility',
  charge: 'utility',
  prism: 'utility',
};

function codexEntries(): CodexCardView[] {
  const f = codexFilter;
  if (codexCategory === 'units') {
    return UNIT_LINES.filter((line) => {
      if (f === 'all') return true;
      if (f === 'prismatic') return line.tier === 'prismatic';
      return line.roleTag === f;
    }).map((line) => unitCardView(line.id, 72));
  }
  if (codexCategory === 'mobs') {
    const list: CodexCardView[] = [];
    if (f === 'all' || f !== 'boss') {
      for (const mob of MOBS) {
        if (f !== 'all' && mobGroup(mob.behavior) !== f) continue;
        const locked = !run.codex.data.mobs.includes(mob.id);
        list.push({
          id: mob.id,
          name: mob.name,
          sub: behaviorLabel(mob.behavior),
          locked,
          color: '#E04832',
          sprite: cardSprite('enemy', mob.id, 64, locked),
        });
      }
    }
    if (f === 'all' || f === 'boss') {
      for (const boss of BOSSES) {
        const locked = !run.codex.data.bosses.includes(boss.id);
        list.push({
          id: boss.id,
          name: boss.name,
          sub: boss.epithet,
          locked,
          color: boss.accent,
          sprite: cardSprite('boss', boss.id, 72, locked),
        });
      }
    }
    return list;
  }
  if (codexCategory === 'items') {
    return ITEMS.filter((item) => f === 'all' || item.cat === f).map((item) => itemCardView(item.id, 56));
  }
  if (codexCategory === 'marks') {
    return (Object.keys(MARKS) as (keyof typeof MARKS)[])
      .filter((id) => f === 'all' || MARK_FILTER_GROUP[id] === f)
      .map((id) => markCardView(id));
  }
  const out: CodexCardView[] = [];
  if (f === 'all' || f === 'ending') {
    for (const ending of ALL_ENDINGS) {
      const locked = !run.codex.data.endings.includes(ending.id);
      out.push({
        id: ending.id,
        name: ending.name,
        sub: '结局',
        locked,
        color: '#C87A0A',
        sprite: cardSprite('item', endingIcon(ending.id), 48, locked),
      });
    }
  }
  if (f === 'all' || f === 'egg') {
    for (const egg of ALL_EGGS) {
      const locked = !run.codex.eggUnlocked(egg);
      out.push({
        id: egg.id,
        name: egg.name,
        sub: '彩蛋',
        locked,
        color: '#C026D3',
        sprite:
          egg.id === 'prompt_rainbow'
            ? cardSprite('symbol', 'wild', 48, locked)
            : cardSprite('item', eggIcon(egg.id), 48, locked),
      });
    }
  }
  return out;
}

function renderStats(): void {
  const layer = el.statsLayer;
  layer.innerHTML = '';
  const win = document.createElement('div');
  win.className = 'os-window';
  const barWrap = document.createElement('div');
  barWrap.innerHTML = windowBar({
    icon: '📚',
    title: 'SUBAGENT 技术档案手册',
    subtitle: 'TECHNICAL CODEX · 精装双页 · 左页 3×3 索引 / 右页规格书',
    meta: `${chip('Token', { value: run.gold })}${chip('晶石', { value: run.gems })}${chip('WAVE', { value: `${Math.min(10, run.wave)}/10` })}`,
  });
  const bar = barWrap.firstElementChild as HTMLElement;
  const body = document.createElement('div');
  body.className = 'os-window__body codex-body';
  const book = document.createElement('div');
  book.className = 'codex-book';
  const left = document.createElement('div');
  left.className = 'codex-page codex-page-left';
  const right = document.createElement('div');
  right.className = 'codex-page codex-page-right';
  const spine = document.createElement('div');
  spine.className = 'codex-spine';
  const chapters = document.createElement('div');
  chapters.className = 'codex-chapters';

  const defs = codexTabDefs();
  for (const def of defs) {
    const btn = document.createElement('button');
    btn.className = `codex-chapter${codexCategory === def.key ? ' active' : ''}`;
    btn.innerHTML = `<span>${def.label}</span><b>${def.value}/${def.total}</b>`;
    btn.addEventListener('click', () => {
      if (codexCategory === def.key) return;
      codexCategory = def.key;
      codexFilter = 'all';
      codexPage = 0;
      codexForm = 1;
      selectedCodexId = def.key === 'units' ? 'coder' : '';
      sound.pageFlip();
      renderStats();
    });
    chapters.appendChild(btn);
  }

  const entries = codexEntries();
  const pages = Math.max(1, Math.ceil(entries.length / 9));
  codexPage = Math.max(0, Math.min(pages - 1, codexPage));
  if (!selectedCodexId && entries.length > 0) selectedCodexId = entries[0].id;
  const chapterLabel = defs.find((d) => d.key === codexCategory)?.label ?? '技术档案';
  const head = document.createElement('div');
  head.className = 'cd-page-head';
  head.innerHTML = `<b>${chapterLabel}</b><span>固定 3×3 · 第 ${codexPage + 1} / ${pages} 页 · 共 ${entries.length} 条</span>`;
  left.appendChild(head);

  const filters = document.createElement('div');
  filters.className = 'codex-filters';
  for (const f of codexFilters()) {
    const btn = document.createElement('button');
    btn.className = `codex-filter${codexFilter === f.key ? ' active' : ''}`;
    btn.textContent = f.label;
    btn.addEventListener('click', () => {
      if (codexFilter === f.key) return;
      codexFilter = f.key;
      codexPage = 0;
      selectedCodexId = '';
      sound.click();
      renderStats();
    });
    filters.appendChild(btn);
  }
  left.appendChild(filters);

  const grid = document.createElement('div');
  grid.className = 'codex-grid-fixed';
  const pageEntries = entries.slice(codexPage * 9, codexPage * 9 + 9);
  for (let i = 0; i < 9; i++) {
    const entry = pageEntries[i];
    if (entry) grid.appendChild(makeCard(entry, 56));
    else {
      const empty = document.createElement('div');
      empty.className = 'codex-cell-empty';
      empty.textContent = '·';
      grid.appendChild(empty);
    }
  }
  left.appendChild(grid);

  const pager = document.createElement('div');
  pager.className = 'codex-pager';
  const prev = document.createElement('button');
  prev.textContent = '◀ 上一页';
  prev.disabled = codexPage <= 0;
  prev.addEventListener('click', () => {
    if (codexPage <= 0) return;
    codexPage -= 1;
    sound.pageFlip();
    renderStats();
  });
  const info = document.createElement('span');
  info.textContent = `第 ${codexPage + 1} / ${pages} 页`;
  const next = document.createElement('button');
  next.textContent = '下一页 ▶';
  next.disabled = codexPage >= pages - 1;
  next.addEventListener('click', () => {
    if (codexPage >= pages - 1) return;
    codexPage += 1;
    sound.pageFlip();
    renderStats();
  });
  pager.append(prev, info, next);
  left.appendChild(pager);
  const note = document.createElement('div');
  note.className = 'codex-page-note';
  const notes: Record<CodexCategory, string> = {
    units: '★1 基础轻装 · ★2 双肩甲与 A/B 专精分支 · ★3 金冠 + 流光披风 + 浮游武装。升阶后体态会放大 16% / 33%，剪影一眼可辨。',
    mobs: '近战工单会冲击前排阻挡容量，溢出者直扑 LOCALHOST CORE；绕后的弹窗飞蝠只能被射程覆盖它的远程击落。',
    items: '同名插件自动叠加至 Lv.3 质变；战术流全部自动触发——阵型、雷达、破盾协同与破隐夜视无需额外操作。',
    marks: '吞并异种时献出印记；默认 3 槽，「哥德尔不完备楔子」可扩至 5 槽。重复印记只转移属性，不再占槽。',
    records: '结局与隐藏彩蛋会在对应条件达成时自动点亮；每局 Boss 组合随机，图鉴可记录全部遭遇。',
  };
  note.textContent = notes[codexCategory];
  left.appendChild(note);

  book.append(left, spine, right, chapters);
  body.appendChild(book);
  win.append(bar, body);
  layer.appendChild(win);
  renderCodexDetail(right);
}

function refreshCodexSelection(): void {
  el.statsLayer.querySelectorAll<HTMLElement>('.codex-card').forEach((card) => {
    card.classList.toggle('selected', card.dataset.id === selectedCodexId);
  });
  const right = el.statsLayer.querySelector<HTMLElement>('.codex-page-right');
  if (right) renderCodexDetail(right);
}

function renderCodexDetail(right: HTMLElement): void {
  right.innerHTML = '';
  if (codexCategory === 'marks') {
    const id = selectedCodexId.startsWith('mark:') ? selectedCodexId.slice(5) : selectedCodexId;
    renderCodexMarkDetail(right, id as keyof typeof MARKS);
    return;
  }
  if (codexCategory === 'units') renderCodexUnitDetail(right, selectedCodexId as UnitLineId);
  else if (codexCategory === 'mobs') renderCodexMobDetail(right, selectedCodexId);
  else if (codexCategory === 'items') renderCodexItemDetail(right, selectedCodexId);
  else renderCodexLoreDetail(right, selectedCodexId);
}

function detailHero(sprite: HTMLCanvasElement, title: string, tags: string[], unlocked: boolean): HTMLElement {
  const head = document.createElement('div');
  head.className = 'cd-hero';
  head.appendChild(sprite);
  const info = document.createElement('div');
  info.className = 'cd-hero-info';
  info.innerHTML = `<h3>${title}</h3><div class="cd-tags">${tags
    .map((t) => `<span>${t}</span>`)
    .join('')}<span class="${unlocked ? 'ok' : 'lock'}">${unlocked ? '已解锁' : '未解锁'}</span></div>`;
  head.appendChild(info);
  return head;
}

function renderCodexUnitDetail(right: HTMLElement, lineId: UnitLineId): void {
  const line = UNIT_LINE_BY_ID[lineId];
  if (!line) return;
  const apex = lineId === 'rsi' || lineId === 'pnp';
  const unlocked = apex
    ? run.apexAwakened.includes(lineId) || run.codex.data.units.includes(lineId)
    : run.codex.data.units.includes(lineId);
  const form: 1 | 2 | 3 = apex ? 3 : codexForm;
  const branch = form >= 2 && !apex ? codexBranch : undefined;
  const sprite = unlocked
    ? spriteCanvas(getHeroSprite(lineId, form, branch), 96)
    : cardSprite('hero', lineId, 96, true);
  const tactics = UNIT_TACTICS[lineId];
  const mark = MARKS[line.mark];
  const rec = lineRecord(lineId);
  const mults = [1, 1.52, 2.31];
  const tiers = mults
    .map(
      (m, i) =>
        `<div class="cdv2-tier q-${line.tier}"><span>★${i + 1}</span><b>${Math.round(line.hp * m)}</b><small>${(line.atk * m).toFixed(1)}</small></div>`,
    )
    .join('');
  let formsHtml = '';
  if (unlocked && !apex) {
    const active = (f: 1 | 2 | 3, b: 'A' | 'B') => (form === f && (f === 1 || codexBranch === b) ? ' active' : '');
    formsHtml = `<div class="cdv2-forms">
      <button data-codex-form="1" class="${active(1, 'A')}">★1</button>
      <button data-codex-form="2" data-codex-branch="A" class="${active(2, 'A')}">★2A</button>
      <button data-codex-form="2" data-codex-branch="B" class="${active(2, 'B')}">★2B</button>
      <button data-codex-form="3" class="${active(3, 'A')}">★3</button>
    </div>`;
  } else {
    formsHtml = `<div class="cdv2-forms static"><span>${apex ? '棱彩至高 · 自动满阶' : unlocked ? '单形态序列' : '未点亮 · 无形态预览'}</span></div>`;
  }
  right.insertAdjacentHTML(
    'beforeend',
    `<div class="cdv2-top">
      <div class="cdv2-portrait">
        <div class="cdv2-stage" data-codex-stage></div>
        ${formsHtml}
      </div>
      <div class="cdv2-head">
        <div class="cdv2-name">
          <h3>${unlocked ? line.name : '？？？'}</h3>
          <span class="cdv2-role">${ROLE_TAG_META[line.roleTag].label}</span>
          <span class="cdv2-state ${unlocked ? 'ok' : 'lock'}">${unlocked ? '已点亮' : '未解锁'}</span>
        </div>
        <div class="cdv2-quick">
          <div class="cdv2-stats">
            <div><span>生命</span><b>${line.hp}</b></div>
            <div><span>攻击</span><b>${line.atk}</b></div>
            <div><span>攻速</span><b>${(1 / line.interval).toFixed(2)}/s</b></div>
            <div><span>射程</span><b>${line.range < 0.1 ? '近战' : line.range.toFixed(2)}</b></div>
          </div>
          <div class="cdv2-growth">
            <b>星级成长速查（★1 / ★2 / ★3 面板）</b>
            <div class="cdv2-tiers">${tiers}</div>
          </div>
        </div>
      </div>
    </div>`,
  );
  right.querySelector('[data-codex-stage]')?.appendChild(sprite);
  if (!unlocked) {
    right.insertAdjacentHTML(
      'beforeend',
      `<div class="cdv2-note"><b>解锁线索</b><span>${
        apex
          ? lineId === 'rsi'
            ? '九宫格 9 格转出同一种符号（WILD 可补位）触发九宫同源共振，RSI 直接降临。'
            : `凑成 3 枚【${line.name}】符号连线（WILD 万能牌可百搭）。`
          : `在采样机中凑齐三连【${SYMBOLS.find((s) => s.lineId === lineId)?.name ?? line.name}】符号。`
      }</span></div>
      <div class="cdv2-foot">
        <div class="cdv2-tactics"><b>战术情报框架 · ${apex ? '棱彩至高序列' : '常规主力序列'}</b><span>${tactics.synergy}</span></div>
        <div class="cdv2-record"><span>主动技 <b>${line.skillName}</b></span><span>本局召唤 <b>0</b></span></div>
      </div>`,
    );
    return;
  }
  if (apex) {
    right.insertAdjacentHTML(
      'beforeend',
      `<div class="cdv2-skill wide"><b>⚡ 棱彩至高规则 · ${line.skillName}</b><em>满能量 ${line.maxEnergy} · 初始 ${line.startEnergy}</em><p>${
        lineId === 'rsi'
          ? '战斗中每 3 秒自我代码重写迭代：攻击、攻速与护盾上限叠乘 ×1.18，无上限递归膨胀。'
          : '普攻无视护甲与减伤；每 4.5 秒 O(1) 坍缩抹除普通怪 40% 最大生命，Boss 8% 真实伤害并破甲。'
      }</p></div>
      <div class="cdv2-foot">
        <div class="cdv2-tactics"><b>协同流派与实战克制</b><span>${tactics.synergy}</span><span>${tactics.counter}</span></div>
        <div class="cdv2-record"><span>本局召唤 <b>${rec.summons}</b></span><span>最高星级 <b>★${rec.bestStar}</b></span><span>总伤害 <b>${rec.damage}</b></span></div>
      </div>`,
    );
    return;
  }
  const branches = FINE_TUNE[lineId as Exclude<UnitLineId, ApexLineId>];
  right.insertAdjacentHTML(
    'beforeend',
    `<div class="cdv2-mid">
      <div class="cdv2-skill"><b>⚡ 主动技能 · ${line.skillName}</b><em>满能量 ${line.maxEnergy} · 初始 ${line.startEnergy}</em><p>${line.skillDesc}</p></div>
      <div class="cdv2-mark"><b>🧬 吞并献祭印记 · ${mark.name}</b><p>${mark.desc}</p></div>
    </div>
    <div class="cdv2-branches">
      <div><b>A · ${branches?.A.name ?? '专精 A'}</b><p>${branches?.A.desc ?? ''}</p><em>${branches?.A.skill ?? ''}</em></div>
      <div><b>B · ${branches?.B.name ?? '专精 B'}</b><p>${branches?.B.desc ?? ''}</p><em>${branches?.B.skill ?? ''}</em></div>
    </div>
    <div class="cdv2-foot">
      <div class="cdv2-tactics"><b>协同流派与实战克制</b><span>${tactics.synergy}</span><span>${tactics.counter}</span></div>
      <div class="cdv2-record"><span>本局召唤 <b>${rec.summons}</b></span><span>最高星级 <b>★${rec.bestStar}</b></span><span>总伤害 <b>${rec.damage}</b></span></div>
    </div>`,
  );
}

function renderCodexMarkDetail(right: HTMLElement, markId: keyof typeof MARKS): void {
  const mark = MARKS[markId];
  if (!mark) return;
  const grant = UNIT_LINES.find((u) => u.mark === markId);
  const sprite = cardSprite('symbol', grant?.symbol ?? 'wild', 72, false);
  right.appendChild(detailHero(sprite, mark.name, ['吞并印记', grant?.name ?? ''], true));
  right.insertAdjacentHTML(
    'beforeend',
    `<p class="cd-desc">${mark.desc}</p>
    <h4>获取方式</h4>
    <p class="cd-desc">把「${grant?.name ?? '对应单位'}」作为材料吞并给主力时，若目标印记槽未满且未拥有该印记，即可继承。</p>
    <h4>印记槽</h4>
    <p class="cd-desc">默认 3 槽；§哥德尔不完备楔子可扩至 5 槽。重复印记只转移属性，不再占槽。</p>`,
  );
}

function renderCodexMobDetail(right: HTMLElement, id: string): void {
  const boss = BOSSES.find((b) => b.id === id);
  const mob = MOBS.find((m) => m.id === id);
  if (!boss && !mob) return;
  const unlocked = boss ? run.codex.data.bosses.includes(boss.id) : run.codex.data.mobs.includes(mob!.id);
  const sprite = cardSprite(boss ? 'boss' : 'enemy', id, 72, !unlocked);
  right.appendChild(detailHero(sprite, unlocked ? (boss ? boss.name : mob!.name) : '？？？', [boss ? '随机 Boss · 死线故障源' : `异常工单 · ${mobFaction(mob!.behavior)}`, boss ? boss.epithet : ''], unlocked));
  if (!unlocked) {
    right.insertAdjacentHTML(
      'beforeend',
      `<div class="cd-hint"><b>解锁线索</b><p>${boss ? '在第 5 波或第 10 波随机遭遇并战胜该大魔王。' : '在对应波次的战斗中遭遇该异常工单即可点亮图鉴。'}</p></div>
      <div class="cd-locked-frame"><b>战术情报框架 · ${boss ? '死线故障源' : '线上阻塞体'}</b>
        <p>${boss ? '第 5 / 10 波随机登场的 Boss 级工单，机制与词缀组合会改变整波应对策略。' : mobTactics(mob!.behavior)}</p>
      </div>
      <div class="cd-tactics"><b>实战克制建议</b><p>${boss ? '先观察 Boss 机制预警，再决定守卫站位与工作流分配。' : mobTactics(mob!.behavior)}</p></div>`,
    );
    return;
  }
  if (boss) {
    right.insertAdjacentHTML(
      'beforeend',
      `<div class="cd-stats"><div><span>生命</span><b>${boss.hp}</b></div><div><span>攻击</span><b>${boss.atk}</b></div><div><span>移速</span><b>${boss.speed.toFixed(3)}</b></div><div><span>称号</span><b>${boss.epithet}</b></div></div>
      <h4>Boss 机制</h4><p class="cd-desc">${boss.desc}</p>
      <h4>克制技巧</h4><p class="cd-desc">祖传旧接口从右侧背刺或主动技能命中触发 ×1.25 接口绕过；需求分裂症的虚影用检索扫描识破。</p>
      <div class="cd-tactics"><b>实战克制建议</b><p>第 5 波 Boss 基础生命 1850~2050（5 选 1），第 10 波终局 Boss 约 6800（5 选 1），局局不同。开场先攒好主动技与护盾，Boss 登场 0.8 秒内不要交空技能。</p></div>`,
    );
    return;
  }
  right.insertAdjacentHTML(
    'beforeend',
    `<div class="cd-stats"><div><span>生命</span><b>${mob!.hp}</b></div><div><span>攻击</span><b>${mob!.atk}</b></div><div><span>移速</span><b>${mob!.speed.toFixed(3)}</b></div><div><span>射程</span><b>${mob!.range < 0.1 ? '近战' : mob!.range.toFixed(2)}</b></div></div>
    <h4>怪物机制</h4><p class="cd-desc">${mob!.trait ?? ''}</p>
    <h4>协同压迫</h4><p class="cd-desc">盾卫掩护后排、注入波与死循环连线干扰前排；每波过半还会触发 429 并发洪流混编小队。</p>
    <div class="cd-tactics"><b>实战克制建议</b><p>${mobTactics(mob!.behavior)}</p></div>
    <div class="cd-record"><div>图鉴状态<b>已点亮</b></div><div>所属序列<b>${mobFaction(mob!.behavior)}</b></div><div>混编起点<b>${mob!.behavior === 'melee' && mob!.id === 'legacy' ? '第 3 波' : '按波次编队'}</b></div></div>`,
  );
}

function renderCodexItemDetail(right: HTMLElement, itemId: string): void {
  const item = ITEM_BY_ID[itemId];
  if (!item) return;
  const unlocked = run.codex.data.items.includes(item.id);
  const meta = QUALITY_META[item.quality];
  const sprite = cardSprite('item', item.icon, 72, !unlocked);
  const catLabel = item.cat === 'prism' ? '至高算物' : CAT_META[item.cat].label;
  right.appendChild(detailHero(sprite, unlocked ? item.name : '？？？', [meta.label, catLabel], unlocked));
  if (!unlocked) {
    right.insertAdjacentHTML(
      'beforeend',
      `<div class="cd-hint"><b>解锁线索</b><p>在插件铺购置该插件，或通过战利品 / 工作流悬赏获得后点亮图鉴。</p></div>
      <div class="cd-locked-frame"><b>战术情报框架 · ${catLabel}</b>
        <p>定位：${meta.label} · ${catLabel} · 售价 ${item.price.amount} ${item.price.kind === 'gem' ? '晶石' : 'Token'}</p>
        <p>${CAT_TACTICS[item.cat]}</p>
      </div>
      <div class="cd-tactics"><b>协同流派与实战建议</b><p>${CAT_TACTICS[item.cat]}</p><p>获取途径：插件铺随波刷新 / 工作流悬赏 / 敌方掉落与彩蛋奖励。</p></div>
      <div class="cd-record"><div>图鉴状态<b>未解锁</b></div><div>所属流派<b>${catLabel}</b></div><div>商店定价<b>${item.price.amount} ${item.price.kind === 'gem' ? '晶石' : 'Token'}</b></div></div>`,
    );
    return;
  }
  const owned = run.bag.find((b) => b.itemId === item.id);
  right.insertAdjacentHTML(
    'beforeend',
    `<p class="cd-desc">${item.desc}</p>
    <div class="cd-stats"><div><span>售价</span><b>${item.price.amount} ${item.price.kind === 'gem' ? '晶石' : 'Token'}</b></div><div><span>叠加上限</span><b>Lv.3</b></div><div><span>当前持有</span><b>${owned ? `Lv.${owned.level}` : '未装备'}</b></div><div><span>流派</span><b>${CAT_META[item.cat].label}</b></div></div>
    <h4>升级规则</h4><p class="cd-desc">同名插件再次购入自动升 1 级；Lv.3 满级后数值质变。</p>
    <div class="cd-tactics"><b>协同流派与实战建议</b><p>${CAT_TACTICS[item.cat]}</p></div>
    <div class="cd-record"><div>图鉴状态<b>已收录</b></div><div>当前持有<b>${owned ? `Lv.${owned.level}` : '未装备'}</b></div><div>商店定价<b>${item.price.amount} ${item.price.kind === 'gem' ? '晶石' : 'Token'}</b></div></div>`,
  );
}

function renderCodexLoreDetail(right: HTMLElement, id: string): void {
  const ending = ALL_ENDINGS.find((e) => e.id === id);
  const egg = ALL_EGGS.find((e) => e.id === id);
  if (!ending && !egg) return;
  const unlocked = ending ? run.codex.data.endings.includes(ending.id) : run.codex.eggUnlocked(egg!);
  const sprite =
    egg?.id === 'prompt_rainbow'
      ? cardSprite('symbol', 'wild', 72, !unlocked)
      : cardSprite('item', ending ? endingIcon(ending.id) : eggIcon(egg!.id), 72, !unlocked);
  right.appendChild(detailHero(sprite, unlocked ? (ending?.name ?? egg!.name) : '？？？', [ending ? '结局' : '彩蛋'], unlocked));
  if (!unlocked) {
    right.insertAdjacentHTML(
      'beforeend',
      `<div class="cd-hint"><b>解锁线索</b><p>${ending?.hint ?? egg?.hint ?? ''}</p></div>
      <div class="cd-locked-frame"><b>档案情报框架 · ${ending ? '结局档案' : '隐藏彩蛋'}</b>
        <p>${ending ? '结局只会在整局结算时判定，图鉴会永久记录你的每一次上市或跑路。' : '彩蛋不提供直接战力，但会永久点亮图鉴并记录在导出战报中。'}</p>
      </div>
      <div class="cd-tactics"><b>实战情报</b><p>${ending ? '主模式第 10 波结算判定；摸鱼免死金牌可避免「弹尽粮绝」一次。' : '按提示在局内完成特定交互即可解锁，解锁后可在结局彩蛋页永久回看。'}</p></div>
      <div class="cd-record"><div>图鉴状态<b>未解锁</b></div><div>所属序列<b>${ending ? '结局' : '彩蛋'}</b></div><div>获取难度<b>${ending ? '通关判定' : '隐藏交互'}</b></div></div>`,
    );
    return;
  }
  right.insertAdjacentHTML(
    'beforeend',
    `<p class="cd-desc">${ending?.desc ?? egg?.desc ?? ''}</p><h4>达成方式</h4><p class="cd-desc">${ending?.hint ?? egg?.hint ?? ''}</p>
    <div class="cd-tactics"><b>实战情报</b><p>${ending ? '结局会在主模式第 10 波结算时判定；摸鱼免死金牌可避免「弹尽粮绝」一次。' : '彩蛋不影响主流程战力，但会永久点亮图鉴并记录在导出战报里。'}</p></div>`,
  );
}





function bindStatsEvents(): void {
  el.statsLayer.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const formBtn = target.closest<HTMLElement>('[data-codex-form]');
    if (formBtn?.dataset.codexForm) {
      codexForm = Number(formBtn.dataset.codexForm) as 1 | 2 | 3;
      if (formBtn.dataset.codexBranch) codexBranch = formBtn.dataset.codexBranch as 'A' | 'B';
      const right = el.statsLayer.querySelector<HTMLElement>('.codex-page-right');
      if (right) renderCodexDetail(right);
      sound.click();
      return;
    }
    if (!target.closest('[data-export]')) return;
    const report = {
      exportedAt: new Date().toISOString(),
      wave: run.wave,
      gold: run.gold,
      gems: run.gems,
      hp: run.hp,
      temp: run.temp.label,
      hallucination: Math.round(run.hallucination),
      batch: run.batch,
      bounty: run.lastBountyResult,
      rateBuff: run.rateBuff,
      apexAwakened: run.apexAwakened,
      spinCount: run.spinCount,
      bestQuality: run.bestQuality,
      bossPair: { mid: run.bossPair.mid.name, final: run.bossPair.final.name },
      bag: run.bag,
      units: run.units.map((u) => ({
        line: UNIT_LINE_BY_ID[u.lineId].name,
        quality: u.quality,
        star: u.star,
        branch: u.branch ?? null,
        hallucinated: u.hallucinated,
        damage: u.damage,
        kills: u.kills,
        marks: u.marks,
      })),
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `subagent-os-report-wave${run.wave}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    sound.click();
    toast('战报已导出', 'good');
  });
  el.statsLayer.addEventListener('mouseleave', hideTooltip);
}

// ── 战斗 ─────────────────────────────────────────────────────
function startBattle(): void {
  if (!started || run.phase !== 'prep') return;
  if (machine.spinning || machine.nudgeBusy) {
    toast('等滚轮停稳再开战', 'warn');
    return;
  }
  if (run.fieldCount() === 0) {
    toast('先拉杆召唤至少 1 名 Subagent', 'warn');
    machine.shake();
    sound.error();
    return;
  }
  if (run.isOverCap()) {
    toast(
      `当前上阵 ${run.fieldCount()}/${run.popCap} 超出编制！请先拖拽同名升星、吞并吸收或拖至底栏回收`,
      'warn',
    );
    world.shakeOvercap();
    sound.error();
    return;
  }
  el.fineTune.hidden = true;
  closeWaveReport();
  hiddenUids.clear();
  pipeMode = false;
  cancelWiring();
  hoverPipe = -1;
  hoverUnitUid = null;
  closeInspector();
  const b = run.startBattle();
  if (!b) {
    toast('先拉杆召唤至少 1 名 Subagent', 'warn');
    machine.shake();
    sound.error();
    return;
  }
  battle = b;
  setTab('field');
  railTelemetryBuiltFor = '';
  if (railTelemetryOpen) {
    buildRailTelemetry();
    syncRailLayout();
  }
  renderDocks();
  refreshTabs();
  refreshOverlayStates();
  el.stageBadge.hidden = true;
  sound.battleStart();
  sound.gateOpen();
  sound.setScene(b.boss ? 'boss' : run.wave <= 4 ? 'battle1' : 'battle2');
  if (b.boss) toast(`随机 Boss 登场：${b.boss.name} · ${b.boss.epithet}`, 'warn');
  toast(`WAVE ${run.wave} 开战 · 异常工单正在从故障隧道涌入`, '');
  updateTopbar(true);
}

function finishBattle(won: boolean): void {
  const b = battle;
  const hadBounty = run.activeBounty;
  const bountyBefore = hadBounty ? run.bountyDef(hadBounty).name : null;
  const finish = run.finishBattle(won);
  if (b) {
    lastBattleData = {
      wave: b.wave,
      boss: b.boss ? b.boss.name : null,
      elapsed: b.elapsed,
      hp: b.hp,
      maxHp: b.initialHp,
      totalDealt: Math.round(b.totalDealt),
      dmgTaken: Math.round(b.dmgTaken),
      dpsWindow: b.dpsWindow.map((d) => ({ ...d })),
      eventLog: b.eventLog.map((e) => ({ ...e })),
      allies: b.allies
        .filter((a) => a.unit)
        .map((a) => ({
          id: a.id,
          lineId: a.lineId,
          quality: a.quality as Quality,
          star: a.star,
          dealt: Math.round(a.dealt),
          kills: a.kills,
          hp: Math.max(0, Math.round(a.hp)),
          maxHp: Math.round(a.maxHp),
        })),
    };
  }
  battle = null;
  if (hadBounty && !finish.bounty) toast(`工作流悬赏未达成：${bountyBefore} · 代价已结算`, 'warn');
  el.stageBadge.hidden = true;
  setTab('field');
  hideTooltip();
  if (finish.bounty) {
    fx.banner('BOUNTY CLEARED', '#149660', `${finish.bounty.name} · ${finish.bounty.reward}`, 3);
    toast(`工作流悬赏达成：${finish.bounty.name} · ${finish.bounty.reward}`, 'good');
  }
  if (finish.revived) {
    sound.egg();
    sound.setScene('prep');
    fx.banner('REVIVED', '#C87A0A', '摸鱼免死金牌发动 · 核心满血复活', 2.4);
    toast('摸鱼免死金牌发动 · 核心满血复活', 'good');
  } else if (!won) {
    sound.waveDefeat();
    sound.setScene('prep');
    showEndingOverlay('弹尽粮绝');
  } else if (finish.ending === '上市敲钟') {
    sound.jackpot();
    showEndingOverlay('上市敲钟');
  } else {
    sound.waveVictory();
    sound.setScene('prep');
    toast(`WAVE ${run.wave - 1} CLEAR · +${finish.gold} Token · +${finish.gems} 晶石`, 'good');
    const r = el.worldCanvas.getBoundingClientRect();
    fx.coinRain(r.left + r.width / 2, r.top + r.height * 0.45, 22);
    renderShop();
    renderStats();
    fx.banner('WAVE CLEAR', '#149660', `+${finish.gold} Token · +${finish.gems} 晶石`, 2.2);
    railTelemetryOpen = true;
  }
  railTelemetryBuiltFor = '';
  if (railTelemetryOpen) {
    buildRailTelemetry();
    syncRailLayout();
    syncRailTelemetry();
  }
  renderDocks();
  renderBountyLayer();
  renderReportPage();
  renderFineTune();
  updateTopbar(true);
  renderWaveProgress(true);
  refreshTabs();
  refreshOverlayStates();
}

// ── 结算 / 重开 ──────────────────────────────────────────────
function showEndingOverlay(id: string): void {
  const meta = ALL_ENDINGS.find((e) => e.id === id);
  if (!meta) return;
  el.overlay.hidden = false;
  const danger = id === '删库跑路' || id === '弹尽粮绝';
  el.overlay.innerHTML = `<div class="overlay-panel">
    <div class="overlay-title${danger ? ' danger' : ''}">${meta.name}</div>
    <p class="overlay-sub">${meta.desc}</p>
    <div class="overlay-stats">
      <div class="overlay-stat">坚守波次<b>${run.wavesCleared}/10</b></div>
      <div class="overlay-stat">最终 Token<b>${run.gold}</b></div>
      <div class="overlay-stat">最高品质<b class="quality-text q-${run.bestQuality}">${QUALITY_META[run.bestQuality].label}</b></div>
      <div class="overlay-stat">拉杆次数<b>${run.spinCount}</b></div>
    </div>
    <div class="overlay-btns">
      <button class="overlay-btn" id="btn-again">再战一局</button>
    </div>
  </div>`;
  document.getElementById('btn-again')?.addEventListener('click', () => {
    el.overlay.hidden = true;
    resetRun();
    toast('新的战役开始 · 每局 Boss 都不一样', 'good');
  });
}

// ── 键盘 ────────────────────────────────────────────────────
function bindKeyboard(): void {
  window.addEventListener('keydown', (e) => {
    if (!started) return;
    if (e.code === 'Escape') {
      if (wiringFrom !== null || pipeMode) {
        cancelWiring();
        pipeMode = false;
        renderDocks();
        return;
      }
      if (!el.rulesModal.hidden) {
        closeRules();
        return;
      }
      if (onboardingStep >= 0) {
        dismissOnboarding(true);
        return;
      }
      if (tab === 'report' && !battle) {
        setTab('field');
        return;
      }
      if (tab === 'bounty' || tab === 'stats' || tab === 'shop') {
        setTab('field');
        return;
      }
      if (waveReportOpen) {
        closeWaveReport();
        return;
      }
      if (inspectorLockedUid !== null) {
        closeInspector();
        return;
      }
      if (poolOpen) {
        closePoolPanel();
        return;
      }
    }
    if (onboardingStep >= 0 || !el.rulesModal.hidden) return;
    if (e.code === 'Space') {
      if (waveReportOpen) {
        e.preventDefault();
        closeWaveReport();
        return;
      }
      if (!el.overlay.hidden) return;
      e.preventDefault();
      if (tab === 'field' || tab === 'shop') doSpin();
    }
    if (e.key === 't' || e.key === 'T') {
      applyTemp((run.tempIndex + 1) % 3);
    }
    if (e.key === '?' || e.key === 'h' || e.key === 'H') {
      openRules();
    }
    if (e.key === '1') setTab('field');
    if (e.key === '2') setTab('shop');
    if (e.key === '3') setTab('bounty');
    if (e.key === '4') setTab('stats');
    if (e.key === '5') setTab('stats');
    if (tab === 'stats' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      codexPage = Math.max(0, codexPage + (e.key === 'ArrowLeft' ? -1 : 1));
      renderStats();
    }
  });
}

// ── ? 规则速查手册 ──────────────────────────────────────────
function openRules(): void {
  if (!started) return;
  el.rulesModal.hidden = false;
  el.rulesModal.innerHTML = `<div class="rm-panel">
    <div class="rm-head">
      <div><h3>SUBAGENT.OS · 规则速查手册</h3><p>双栏速查 · 快捷键 H / ? 随时打开 · Esc 关闭</p></div>
      <button class="rm-close" data-rm-close="1" aria-label="关闭">✕</button>
    </div>
    <div class="rm-grid">
      <div class="rm-card"><h4>① 拉杆抽奖（开局 500 Token）</h4>
        <p>开局拥有 <b>500 Token</b>：第 1 阶段前 3 抽单价 150 / 150 / 200，恰好覆盖首波阵容。每满 2 抽 +50，击败 Boss 后重置抽数、底价 +50。<br/>
        拉下红球或按 Space，3×3 滚轮横/竖/斜三连即出货；差一格可点列底 ▼ 微调，右上可切并发采样倍率。</p></div>
      <div class="rm-card"><h4>② 吞噬与升阶构筑</h4>
        <p>召唤出的 Subagent 落在战场上。拖拽同名同品质合并升星（★2 触发 A/B 微调，解锁专属形态）；拖拽异种吞噬可吸收属性并继承其被动印记。<br/>
        开战前上阵人数须 ≤ 编制上限，多余低阶单位拖入底栏「♻️ 算力回收槽」返还 50 / 120 / 260 Token。</p></div>
      <div class="rm-card"><h4>③ 拉闸开战与能量大招</h4>
        <p>点击战场右侧闸门上的「⚡ 拉闸接单」（或按 Enter）开启自动战斗。单位<b>普攻命中与受击时积攒能量</b>，头顶黄条充满后自动施放主动技能。<br/>
        顶栏右侧可随时切换 0.1 严谨 / 0.7 标准 / 1.8 超频 调整全队攻防节奏。</p></div>
      <div class="rm-card"><h4>④ 守护核心耐久</h4>
        <p>左侧 LOCALHOST CORE 拥有 <b>10 点跨波次耐久</b>。用前排守卫阻挡冲锋工单，用远程及时点杀绕后的弹窗飞蝠；前排阻挡溢出时多余近战会直扑核心。<br/>
        清完本波前只要核心耐久 &gt; 0 即获胜，归零则防线崩盘——漏怪会永久消耗整局容错！</p></div>
    </div>
    <div class="rm-advanced">
      <b>进阶速览</b>
      <span>📜 悬赏令：每波限接 1 张，赢取 🃏 万能牌装填中心格</span>
      <span>🔗 工作流管道：串联两名友军触发泵能 / 制导 / 协同波</span>
      <span>↺ RESTART：备战失误可一键回退至本波起点</span>
    </div>
    <div class="rm-actions">
      <button class="rm-replay" data-rm-replay="1">↺ 重新播放新手引导</button>
      <button data-rm-close="1">关闭</button>
    </div>
  </div>`;
  sound.click();
}

function closeRules(): void {
  el.rulesModal.hidden = true;
  el.rulesModal.innerHTML = '';
}

function bindRulesEvents(): void {
  el.rulesModal.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target.closest('[data-rm-replay]')) {
      closeRules();
      startOnboarding(true);
      return;
    }
    if (target.closest('[data-rm-close]') || target === el.rulesModal) closeRules();
  });
}

// ── 首次进入 4 步高亮交互教学 ──────────────────────────────
const ONBOARDING_KEY = 'subagent-os.onboarding.v1';

interface OnboardingStep {
  title: string;
  text: string;
  spot: () => { x: number; y: number; w: number; h: number };
}

function onboardingSteps(): OnboardingStep[] {
  return [
    {
      title: '① 拉杆采样',
      text: '开局拥有 500 Token（前 3 抽 150/150/200），拉下红球或按空格召唤首批智能体。',
      spot: () => {
        const p = (window as unknown as { __v9: { leverScreen: () => { x: number; y: number } } }).__v9.leverScreen();
        return { x: p.x - 95, y: p.y - 130, w: 190, h: 250 };
      },
    },
    {
      title: '② 摆阵与进化',
      text: '拖拽同名同品升星转职，拖拽异种吞并继承被动；操作失误可点左下 RESTART 回退本波备战。',
      spot: () => {
        const r = el.worldCanvas.getBoundingClientRect();
        return { x: r.left + r.width * 0.02, y: r.top + r.height * 0.36, w: r.width * 0.96, h: r.height * 0.6 };
      },
    },
    {
      title: '③ 模式与书签',
      text: '右上切换 0.1 / 0.7 / 1.8 战斗节奏；右侧 4 枚书签：上方战场/插件铺，下方悬赏令/图册。战斗数据改由右上「📊 遥测」边缘停靠双舱承载。',
      spot: () => {
        const r = el.tabs.getBoundingClientRect();
        if (!r.width) return { x: window.innerWidth - 90, y: 70, w: 80, h: 320 };
        return { x: r.left - 8, y: r.top - 4, w: r.width + 16, h: r.height + 8 };
      },
    },
    {
      title: '④ 拉闸接单',
      text: '点击工单闸门上的「⚡ 拉闸接单」开战！单位普攻与受击攒满能量自动放大招；守住左侧核心 10 点耐久，清场即胜利。',
      spot: () => {
        const p = (window as unknown as { __v9: { portalScreen: () => { x: number; y: number } | null } }).__v9.portalScreen();
        if (!p) return { x: window.innerWidth / 2 - 150, y: window.innerHeight / 2 - 150, w: 300, h: 300 };
        return { x: p.x - 130, y: p.y - 200, w: 260, h: 320 };
      },
    },
  ];
}

function maybeShowOnboarding(): void {
  try {
    if (localStorage.getItem(ONBOARDING_KEY) === '1') return;
  } catch {
    return;
  }
  startOnboarding(false);
}

function startOnboarding(_force: boolean): void {
  if (!started) return;
  onboardingStep = 0;
  el.onboarding.hidden = false;
  renderOnboardingStep();
  sound.click();
}

function renderOnboardingStep(): void {
  if (onboardingStep < 0) return;
  const steps = onboardingSteps();
  const step = steps[Math.min(onboardingStep, steps.length - 1)];
  const spot = step.spot();
  const card = document.createElement('div');
  card.className = 'ob-card';
  const cardW = Math.min(370, window.innerWidth - 24);
  let left = spot.x + spot.w + 16;
  if (left + cardW > window.innerWidth - 12) left = spot.x - cardW - 16;
  if (left < 12) left = Math.max(12, window.innerWidth / 2 - cardW / 2);
  let top = Math.max(12, Math.min(window.innerHeight - 190, spot.y + 10));
  card.style.left = `${Math.round(left)}px`;
  card.style.top = `${Math.round(top)}px`;
  card.innerHTML = `<div class="ob-step">ONBOARDING ${onboardingStep + 1}/${steps.length} · 预计 20 秒</div>
    <div class="ob-title">${step.title}</div>
    <div class="ob-text">${step.text}</div>
    <div class="ob-actions">
      <button class="ob-skip" data-ob-skip="1">跳过教学</button>
      <button class="ob-next" data-ob-next="1">${onboardingStep >= steps.length - 1 ? '开始营业' : '下一步 →'}</button>
    </div>`;
  el.onboarding.innerHTML = '';
  const spotEl = document.createElement('div');
  spotEl.className = 'ob-spot';
  spotEl.style.left = `${Math.max(4, Math.round(spot.x))}px`;
  spotEl.style.top = `${Math.max(4, Math.round(spot.y))}px`;
  spotEl.style.width = `${Math.max(24, Math.round(spot.w))}px`;
  spotEl.style.height = `${Math.max(24, Math.round(spot.h))}px`;
  el.onboarding.append(spotEl, card);
  el.onboarding.querySelector('[data-ob-skip]')?.addEventListener('click', () => dismissOnboarding(true));
  el.onboarding.querySelector('[data-ob-next]')?.addEventListener('click', () => {
    if (onboardingStep >= steps.length - 1) {
      dismissOnboarding(true);
      toast('工作台操作已解锁 · 祝接单顺利', 'good');
    } else {
      onboardingStep += 1;
      renderOnboardingStep();
      sound.click();
    }
  });
}

function dismissOnboarding(markSeen: boolean): void {
  if (onboardingStep >= 0 && markSeen) {
    try {
      localStorage.setItem(ONBOARDING_KEY, '1');
    } catch {
      /* ignore */
    }
  }
  onboardingStep = -1;
  el.onboarding.hidden = true;
  el.onboarding.innerHTML = '';
}

// ── 提示 ────────────────────────────────────────────────────
function toast(message: string, kind: 'good' | 'warn' | '' = ''): void {
  while (el.toasts.children.length >= 2) el.toasts.firstElementChild?.remove();
  const node = document.createElement('div');
  node.className = `toast${kind ? ' ' + kind : ''}`;
  node.textContent = message;
  el.toasts.appendChild(node);
  window.setTimeout(() => {
    node.style.opacity = '0';
    node.style.transition = 'opacity 0.3s ease';
    window.setTimeout(() => node.remove(), 320);
  }, 2600);
}


function hideMergePreview(): void {
  currentMerge = null;
  el.mergePreview.hidden = true;
}

function togglePoolPanel(): void {
  poolOpen = !poolOpen;
  el.poolPanel.hidden = !poolOpen;
  if (poolOpen) renderPoolPanel();
}

function closePoolPanel(): void {
  poolOpen = false;
  el.poolPanel.hidden = true;
}

function renderPoolPanel(): void {
  const rows = SYMBOLS.map((sym) => {
    const removed = run.removedSymbols.has(sym.id);
    const chance = run.symbolChance(sym.id);
    const line = sym.lineId ? UNIT_LINE_BY_ID[sym.lineId] : null;
    const effect =
      sym.kind === 'unit'
        ? `三连召唤 ${line?.name ?? ''}（${QUALITY_META[sym.tier].label}）`
        : sym.kind === 'gold'
          ? '三连 +165 Token'
          : sym.kind === 'gem'
            ? '三连 +4 算力晶石'
            : sym.kind === 'tome'
              ? '三连直接触发 3 次 Fate Overdrive 狂热采样'
              : '悬赏产出的百搭牌 · 仅装填后落中心格';
    const canvas = spriteCanvas(getSymbolSprite(sym.id), 30);
    const wrap = document.createElement('div');
    wrap.className = `pool-row${removed ? ' removed' : ''}`;
    const icon = document.createElement('span');
    icon.className = 'pool-icon';
    icon.appendChild(canvas);
    const body = document.createElement('div');
    body.className = 'pool-body';
    body.innerHTML = `<b>${sym.name}</b><small>${removed ? '已格式化 0%' : `出现率 ${(chance * 100).toFixed(1)}%`} · ${effect}</small><em>${sym.hint}</em>`;
    wrap.append(icon, body);
    return wrap;
  });
  el.poolPanel.innerHTML = '';
  const head = document.createElement('div');
  head.className = 'pool-head';
  head.innerHTML = '<b>当前采样符号池</b><small>精确出现率 · 随插件与工作流悬赏实时变化（运行模式不干预概率）</small>';
  const close = document.createElement('button');
  close.className = 'pool-close';
  close.textContent = '✕';
  close.addEventListener('click', () => closePoolPanel());
  head.appendChild(close);
  const list = document.createElement('div');
  list.className = 'pool-list';
  for (const row of rows) list.appendChild(row);
  el.poolPanel.append(head, list);
}

function bossIntelHtml(boss: BossDef): string {
  const ability =
    boss.ability === 'gaze'
      ? '凝视激光锁定输出最高单位'
      : boss.ability === 'splitking'
        ? '血量阈值分裂护卫 + 泰山压顶'
        : boss.ability === 'necro'
          ? '吐骷髅 + 减速引力场'
          : boss.ability === 'colossus'
            ? '正面减伤 + 重锤眩晕前排'
            : boss.ability === 'twins'
              ? '半血分裂真假双身'
              : boss.ability === 'bsod'
                ? '蓝屏死机区冻结 + 落雷'
                : boss.ability === 'hydra'
                  ? '快攻叠层 + 爆发断首眩晕'
                  : boss.ability === 'droptable'
                    ? '锁链拖拽 + 半血红温狂暴'
                    : boss.ability === 'paperclip'
                      ? '回形针虫群增殖 + 反算力力场'
                      : '死线陨石雨';
  return `<div class="tt-title">${boss.name} · ${boss.epithet}</div>
    <div class="tt-line">生命 <b>${boss.hp}</b> · 攻击 <b>${boss.atk}</b> · 移速 <b>${boss.speed.toFixed(3)}</b></div>
    <div class="tt-line">${boss.desc}</div>
    <div class="tt-line gold">机制：${ability}</div>
    <div class="tt-line good">克制：祖传旧接口请从右侧背刺或主动技能触发接口绕过；分裂虚影用检索扫描识破。</div>`;
}

function closeWaveReport(): void {
  window.clearTimeout(waveReportTimer);
  if (waveReportDismiss) {
    window.removeEventListener('pointerdown', waveReportDismiss, true);
    waveReportDismiss = null;
  }
  if (!waveReportOpen && el.waveReport.hidden) return;
  waveReportOpen = false;
  el.waveReport.hidden = true;
  renderWaveProgress(true);
}

function closeInspector(): void {
  if (inspectorLockedUid !== null) inspectorLockedUid = null;
  el.tooltip.hidden = true;
}
