import type { Quality } from '../core/types';

export type SoundMode = 'all' | 'sfx' | 'off';
export type BgmScene = 'prep' | 'shop' | 'battle1' | 'battle2' | 'boss';

const MODE_KEY = 'i-am-agentman.soundMode';

const BGM: Record<BgmScene, { file: string; vol: number }> = {
  prep: { file: 'bgm-prep-village.ogg', vol: 0.34 },
  shop: { file: 'bgm-shop-dream.ogg', vol: 0.32 },
  battle1: { file: 'bgm-battle-stage1.ogg', vol: 0.38 },
  battle2: { file: 'bgm-battle-stage2.ogg', vol: 0.4 },
  boss: { file: 'bgm-boss-fight.ogg', vol: 0.44 },
};

const SFX: Record<string, { file: string; vol: number; gap?: number }> = {
  leverPull: { file: 'lever-pull.wav', vol: 0.5, gap: 80 },
  reelTick: { file: 'reel-tick.wav', vol: 0.22, gap: 55 },
  reelStop: { file: 'reel-stop.wav', vol: 0.45, gap: 40 },
  nudgeStep: { file: 'nudge-step.wav', vol: 0.45, gap: 60 },
  winNormal: { file: 'win-normal.wav', vol: 0.5 },
  winRare: { file: 'win-rare.wav', vol: 0.52 },
  winEpic: { file: 'win-epic.wav', vol: 0.56 },
  winLegendary: { file: 'win-legendary.wav', vol: 0.6 },
  winPrismatic: { file: 'win-prismatic.wav', vol: 0.62 },
  coinTriple: { file: 'coin-triple.wav', vol: 0.55 },
  gemTriple: { file: 'gem-triple.wav', vol: 0.55 },
  tomeOverdrive: { file: 'tome-overdrive.wav', vol: 0.6 },
  star2: { file: 'star-up-2.wav', vol: 0.55 },
  star3: { file: 'star-up-3.wav', vol: 0.6 },
  energyFull: { file: 'energy-full.wav', vol: 0.42, gap: 260 },
  cardArm: { file: 'card-arm.wav', vol: 0.45, gap: 60 },
  gateOpen: { file: 'gate-open.wav', vol: 0.58 },
  pageFlip: { file: 'page-flip.wav', vol: 0.4, gap: 80 },
  devour: { file: 'devour-absorb.wav', vol: 0.55 },
  pipe: { file: 'pipe-connect.wav', vol: 0.5 },
  shopBuy: { file: 'shop-buy.wav', vol: 0.5 },
  rice: { file: 'rice-feed.wav', vol: 0.55 },
  hitMelee: { file: 'hit-melee.wav', vol: 0.22, gap: 60 },
  shootSniper: { file: 'shoot-sniper.wav', vol: 0.22, gap: 60 },
  shootOrb: { file: 'shoot-orb.wav', vol: 0.18, gap: 70 },
  skillCast: { file: 'skill-cast.wav', vol: 0.42, gap: 90 },
  shieldUp: { file: 'shield-up.wav', vol: 0.4, gap: 120 },
  explosion: { file: 'explosion.wav', vol: 0.32, gap: 90 },
  bossWarning: { file: 'boss-warning.wav', vol: 0.55 },
  coreHit: { file: 'core-hit.wav', vol: 0.4, gap: 250 },
  waveVictory: { file: 'wave-victory.wav', vol: 0.55 },
  waveDefeat: { file: 'wave-defeat.wav', vol: 0.55 },
  uiClick1: { file: 'ui-click_001.wav', vol: 0.42, gap: 45 },
  uiClick3: { file: 'ui-click_003.wav', vol: 0.42, gap: 45 },
  uiConfirm1: { file: 'ui-confirmation_001.wav', vol: 0.45 },
  uiConfirm2: { file: 'ui-confirmation_002.wav', vol: 0.45 },
  uiDrop: { file: 'ui-drop_002.wav', vol: 0.42 },
  uiError: { file: 'ui-error_004.wav', vol: 0.45 },
  uiBong: { file: 'ui-bong_001.wav', vol: 0.5 },
};

interface Deck {
  src: AudioBufferSourceNode;
  gain: GainNode;
  scene: BgmScene;
}

class SoundEngine {
  private ac: AudioContext | null = null;
  private master: GainNode | null = null;
  private bgmBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private mode: SoundMode = 'all';
  private buffers = new Map<string, AudioBuffer>();
  private loading = new Set<string>();
  private failed = new Set<string>();
  private deckA: Deck | null = null;
  private deckB: Deck | null = null;
  private useA = true;
  private scene: BgmScene | null = null;
  private lastPlay = new Map<string, number>();
  muted = false;

  constructor() {
    try {
      const raw = localStorage.getItem(MODE_KEY);
      if (raw === 'sfx' || raw === 'off' || raw === 'all') this.mode = raw;
    } catch {
      /* ignore */
    }
    this.muted = this.mode === 'off';
  }

  getMode(): SoundMode {
    return this.mode;
  }

  cycleMode(): SoundMode {
    this.mode = this.mode === 'all' ? 'sfx' : this.mode === 'sfx' ? 'off' : 'all';
    this.muted = this.mode === 'off';
    try {
      localStorage.setItem(MODE_KEY, this.mode);
    } catch {
      /* ignore */
    }
    if (!this.ac) return this.mode;
    if (this.mode === 'off') {
      this.stopBgm(0.2);
    } else if (this.mode === 'all' && this.scene) {
      const s = this.scene;
      this.scene = null;
      this.setScene(s);
    }
    return this.mode;
  }

  init(): void {
    if (!this.ac) {
      try {
        this.ac = new AudioContext();
        this.master = this.ac.createGain();
        this.master.gain.value = 0.9;
        this.master.connect(this.ac.destination);
        this.bgmBus = this.ac.createGain();
        this.bgmBus.gain.value = 1;
        this.bgmBus.connect(this.master);
        this.sfxBus = this.ac.createGain();
        this.sfxBus.gain.value = 1;
        this.sfxBus.connect(this.master);
      } catch {
        this.ac = null;
      }
    }
    if (!this.ac) return;
    if (this.ac.state === 'suspended') void this.ac.resume();
    for (const f of ['lever-pull.wav', 'reel-tick.wav', 'reel-stop.wav', 'ui-click_001.wav', 'ui-click_003.wav', 'hit-melee.wav', 'shoot-sniper.wav', 'shop-buy.wav']) {
      void this.loadBuffer(f, 'sfx');
    }
    if (this.mode === 'all' && !this.scene) this.setScene('prep');
  }

  private async loadBuffer(file: string, dir: 'bgm' | 'sfx'): Promise<AudioBuffer | null> {
    const key = `${dir}/${file}`;
    if (this.buffers.has(key)) return this.buffers.get(key) ?? null;
    if (this.failed.has(key) || !this.ac) return null;
    if (this.loading.has(key)) {
      for (let i = 0; i < 120 && this.loading.has(key); i++) await new Promise((r) => setTimeout(r, 50));
      return this.buffers.get(key) ?? null;
    }
    this.loading.add(key);
    try {
      const res = await fetch(`/assets/audio/${dir}/${file}`);
      if (!res.ok) throw new Error('fetch failed');
      const raw = await res.arrayBuffer();
      const buf = await this.ac.decodeAudioData(raw);
      this.buffers.set(key, buf);
      return buf;
    } catch {
      this.failed.add(key);
      return null;
    } finally {
      this.loading.delete(key);
    }
  }

  setScene(scene: BgmScene): void {
    this.scene = scene;
    if (!this.ac) return;
    if (this.mode !== 'all') {
      this.stopBgm(0.25);
      return;
    }
    void this.crossfade(scene);
  }

  private async crossfade(scene: BgmScene): Promise<void> {
    if (!this.ac || !this.bgmBus) return;
    const cfg = BGM[scene];
    const buffer = await this.loadBuffer(cfg.file, 'bgm');
    if (!buffer || !this.ac || !this.bgmBus) return;
    if (this.scene !== scene) return;
    const prev = this.useA ? this.deckA : this.deckB;
    const gain = this.ac.createGain();
    gain.gain.setValueAtTime(0.0001, this.ac.currentTime);
    gain.gain.linearRampToValueAtTime(cfg.vol, this.ac.currentTime + 0.6);
    const src = this.ac.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.connect(gain).connect(this.bgmBus);
    src.start();
    const deck: Deck = { src, gain, scene };
    if (this.useA) this.deckB = deck;
    else this.deckA = deck;
    this.useA = !this.useA;
    if (prev) {
      prev.gain.gain.cancelScheduledValues(this.ac.currentTime);
      prev.gain.gain.setValueAtTime(prev.gain.gain.value, this.ac.currentTime);
      prev.gain.gain.linearRampToValueAtTime(0.0001, this.ac.currentTime + 0.6);
      const old = prev.src;
      window.setTimeout(() => {
        try {
          old.stop();
        } catch {
          /* ignore */
        }
      }, 680);
    }
  }

  private stopBgm(fade: number): void {
    if (!this.ac) return;
    for (const deck of [this.deckA, this.deckB]) {
      if (!deck) continue;
      deck.gain.gain.cancelScheduledValues(this.ac.currentTime);
      deck.gain.gain.setValueAtTime(deck.gain.gain.value, this.ac.currentTime);
      deck.gain.gain.linearRampToValueAtTime(0.0001, this.ac.currentTime + fade);
      const src = deck.src;
      window.setTimeout(() => {
        try {
          src.stop();
        } catch {
          /* ignore */
        }
      }, fade * 1000 + 60);
    }
    this.deckA = null;
    this.deckB = null;
  }

  play(name: keyof typeof SFX | string, opts: { vol?: number; pitch?: number } = {}): void {
    if (this.mode === 'off' || !this.ac || !this.sfxBus) return;
    const def = SFX[name];
    if (!def) return;
    const now = performance.now();
    if (def.gap && now - (this.lastPlay.get(name) ?? 0) < def.gap) return;
    this.lastPlay.set(name, now);
    const buffer = this.buffers.get(`sfx/${def.file}`);
    if (!buffer) {
      void this.loadBuffer(def.file, 'sfx');
      return;
    }
    const src = this.ac.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = (opts.pitch ?? 1) * (0.94 + Math.random() * 0.12);
    const gain = this.ac.createGain();
    gain.gain.value = (opts.vol ?? 1) * def.vol;
    src.connect(gain).connect(this.sfxBus);
    src.start();
  }

  // ── 语义化封装 ──────────────────────────────────────────────
  click(): void {
    this.play('uiClick1');
  }

  lever(): void {
    this.play('leverPull');
  }

  clunk(): void {
    this.play('leverPull', { pitch: 0.9 });
  }

  reelTick(): void {
    this.play('reelTick');
  }

  reelStop(col = 0): void {
    this.play('reelStop', { pitch: 0.95 + col * 0.04 });
  }

  nudge(): void {
    this.play('nudgeStep');
  }

  win(quality: Quality): void {
    const map = {
      normal: 'winNormal',
      rare: 'winRare',
      epic: 'winEpic',
      legendary: 'winLegendary',
      prismatic: 'winPrismatic',
    } as const;
    this.play(map[quality]);
  }

  summon(quality: Quality): void {
    this.play(quality === 'normal' ? 'uiConfirm1' : quality === 'rare' ? 'uiConfirm2' : 'uiBong', { vol: 0.7 });
  }

  coin(): void {
    this.play('shopBuy');
  }

  error(): void {
    this.play('uiError');
  }

  overdrive(): void {
    this.play('tomeOverdrive');
  }

  energyFull(): void {
    this.play('energyFull');
  }

  cardArm(): void {
    this.play('cardArm');
  }

  gateOpen(): void {
    this.play('gateOpen');
  }

  pageFlip(): void {
    this.play('pageFlip');
  }

  jackpot(): void {
    this.play('winPrismatic');
    this.play('coinTriple');
  }

  egg(): void {
    this.play('uiBong');
  }

  deleteAll(): void {
    this.play('explosion', { vol: 1.4 });
    this.play('waveDefeat');
  }

  battleStart(): void {
    this.play('uiConfirm2');
    this.play('bossWarning', { vol: 0.5 });
  }

  hit(): void {
    this.play('hitMelee');
  }

  skill(): void {
    this.play('skillCast');
  }

  deploy(): void {
    this.play('uiDrop');
  }

  starUp(star: number): void {
    this.play(star >= 3 ? 'star3' : 'star2');
  }

  devour(): void {
    this.play('devour');
  }

  pipeLink(): void {
    this.play('pipe');
  }

  riceFeed(): void {
    this.play('rice');
  }

  coinTriple(): void {
    this.play('coinTriple');
  }

  gemTriple(): void {
    this.play('gemTriple');
  }

  shieldUp(): void {
    this.play('shieldUp');
  }

  explosion(): void {
    this.play('explosion');
  }

  coreHit(): void {
    this.play('coreHit');
  }

  waveVictory(): void {
    this.play('waveVictory');
  }

  waveDefeat(): void {
    this.play('waveDefeat');
  }

  toggle(): boolean {
    return this.cycleMode() === 'off';
  }
}

export const sound = new SoundEngine();
