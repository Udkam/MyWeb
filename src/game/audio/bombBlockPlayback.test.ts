import { describe, expect, it, vi } from 'vitest';
// @ts-expect-error Vitest reads the PCM fixture in Node.
import { readFileSync } from 'node:fs';
import { mutationChainPresentationPlan } from '../../animation/mutationChainTimeline';
import {
  BOMB_BLOCK_PLAYBACK_CONTRACT,
  BOMB_BLOCK_SAMPLE_RATE,
  composeBombBlockEventSamples,
  scheduleBombBlockEventBuffer,
} from './bombBlockPlayback';

class FakeNode {
  readonly connections: unknown[] = [];
  disconnected = false;
  connect(target?: unknown): void { this.connections.push(target); }
  disconnect(): void { this.disconnected = true; }
}

class FakeSource extends FakeNode {
  buffer: AudioBuffer | null = null;
  onended: (() => void) | null = null;
  readonly starts: number[] = [];
  readonly stops: number[] = [];
  start(at = 0): void { this.starts.push(at); }
  stop(at = 0): void { this.stops.push(at); }
}

const peak = (samples: Float32Array): number => samples.reduce(
  (maximum, sample) => Math.max(maximum, Math.abs(sample)),
  0,
);

const energy = (samples: Float32Array): number => samples.reduce(
  (total, sample) => total + sample * sample,
  0,
);

describe('Bomb impact and chain', () => {
  // A flat recording makes the timing and strength of gain accents
  // measurable independently of the source material's transients.
  const flat = { sampleRate: 48_000, getChannelData: () => new Float32Array(42_816).fill(.3) };
  it('keeps the edited sample aligned and bounded for ordinary, chain and reduced playback', () => {
    const bytes = readFileSync('src/assets/audio/t54/bomb-blast.wav');
    const pcm = Float32Array.from({ length: 42_816 }, (_, i) => bytes.readInt16LE(44 + i * 2) / 32768);
    const blast = { sampleRate: 48_000, getChannelData: () => pcm };
    for (const reducedMotion of [false, true]) {
      for (const rows of [[], [39], [28], [35, 38]]) {
        const plan = mutationChainPresentationPlan(rows, reducedMotion);
        const beatStartsMs = rows.length ? plan.beatStartsMs : [220];
        const hit = beatStartsMs[0]! * 48;
        const samples = composeBombBlockEventSamples({ blast, beatStartsMs, reducedMotion });
        expect(energy(samples.subarray(0, hit))).toBe(0);
        expect(energy(samples.subarray(hit, hit + 960))).toBeGreaterThan(1);
        // Compare the actual waveform with the drop + Multiplier score.
        // Allow for the quiet Studio clear layer and different output gains.
        const synth = composeBombBlockEventSamples({ beatStartsMs, reducedMotion });
        const attack = samples.subarray(hit, hit + 80 * 48);
        const reference = synth.subarray(hit, hit + attack.length);
        const dot = attack.reduce((sum, v, i) => sum + v * reference[i]!, 0);
        expect(dot / Math.sqrt(energy(attack) * energy(reference))).toBeGreaterThan(.9);
        // A short burst should precede the strongest note without turning
        // into a high-frequency click. Keep the response on the original bank.
        const onset = attack.subarray(0, 960);
        const changes = onset.subarray(1).map((v, i) => v - onset[i]!);
        expect(energy(onset.subarray(0, 8 * 48))).toBeGreaterThan(1);
        expect(energy(changes) / energy(onset)).toBeGreaterThan(.015);
        expect(energy(changes) / energy(onset)).toBeLessThan(.08);
        if (!reducedMotion) {
          const offset = rows.length ? 380 * 48 : 0;
          const dry = pcm.subarray(offset, offset + 100 * 48);
          const previous = energy(dry) * (rows.length ? .166 : .18) ** 2;
          const current = energy(samples.subarray(hit, hit + 100 * 48));
          expect(current / previous).toBeGreaterThan(2.5);
          expect(current / previous).toBeLessThan(5);
          if (!rows.length) {
            // Before the centre hit's two wall accents at about 98 ms.
            const tail = samples.subarray(hit + 70 * 48, hit + 95 * 48);
            expect(tail.every((v, i) => Math.abs(v - dry[i + 70 * 48]! * .27) < 1e-6)).toBe(true);
          }
        }
        expect(peak(samples)).toBeLessThanOrEqual(BOMB_BLOCK_PLAYBACK_CONTRACT.rawPeakCeiling);
        expect(samples.length).toBeLessThanOrEqual((rows.length ? plan.durationMs : 620) * 48);
        expect(samples.at(-1)).toBe(0);
        if (!reducedMotion && !rows.length) {
          // Only a quiet marimba response remains by the next item.
          const body = energy(samples.subarray(hit, hit + 100 * 48));
          expect(energy(samples.subarray(hit + 100 * 48))).toBeLessThan(body * .02);
          const tail = energy(samples.subarray(hit + 120 * 48, hit + 250 * 48));
          expect(tail).toBeGreaterThan(.02);
          expect(tail).toBeLessThan(energy(samples.subarray(hit, hit + 960)) * .1);
        }
      }
    }
  });

  it('moves the first scatter with the near wall and mirrors the same mono hit', () => {
    const render = (x: number) => composeBombBlockEventSamples({
      beatStartsMs: [220], reducedMotion: false,
      triggerCells: [{ x, y: 38 }, { x: x + 1, y: 38 }],
      blast: flat,
    });
    const left = render(0), centre = render(4), right = render(8);
    expect(left.every((v, i) => v === right[i])).toBe(true);
    // At one cell from the wall, the front crosses at 13.31 ms after impact.
    const change = left.findIndex((v, i) => v !== centre[i]) / 48;
    expect(change).toBeCloseTo(233.31, 1);
    expect(energy(left.subarray(425 * 48))).toBeGreaterThan(energy(centre.subarray(425 * 48)));
  });

  it('matches the visible edge of each band and ignores off-band and hidden cells', () => {
    const render = (blastRows: number[], triggerCells: { x: number; y: number }[]) =>
      composeBombBlockEventSamples({
        beatStartsMs: [220], reducedMotion: false, blastRows, triggerCells,
        blast: flat,
      });
    const hidden = render([19], [{ x: 0, y: 19 }]);
    const edge = [{ x: 0, y: 31 }, { x: 1, y: 31 }, { x: 0, y: 32 }];
    const clipped = render([33, 31, 32, 31, 19], [...edge, { x: 1, y: 30 }, { x: 8, y: 19 }]);
    const visible = render([31, 32, 33], edge);
    expect(clipped.every((v, i) => v === visible[i])).toBe(true);
    expect(clipped.findIndex((v, i) => v !== hidden[i]) / 48).toBeCloseTo(230.2, 1);

    // Two simultaneous, separated bands, as in the Core rows 30 and 39 fixture.
    const cells = [{ x: 3, y: 30 }, { x: 8, y: 39 }];
    const first = render([29, 30, 31], cells);
    const last = render([38, 39], cells);
    const both = render([29, 30, 31, 38, 39], cells);
    // The attack envelope starts at zero. First non-zero is one sample later.
    expect(first.findIndex((v, i) => v !== hidden[i]) / 48).toBeCloseTo(283.625, 2);
    expect(last.findIndex((v, i) => v !== hidden[i]) / 48).toBeCloseTo(242.854, 2);
    expect(both.every((v, i) => Math.abs(v - (first[i]! + last[i]!) / 2) < 1e-6)).toBe(true);
  });

  it('keeps the phrase continuous but places each accent on its actual row beat', () => {
    const render = (middle: number) => composeBombBlockEventSamples({
      beatStartsMs: [88, middle, 148], reducedMotion: false,
      blast: flat,
    });
    const a = render(116), b = render(119);
    expect(a.findIndex((v, i) => v !== b[i])).toBe(116 * 48 + 1);
    expect(energy(a.subarray(148 * 48, 190 * 48))).toBeGreaterThan(.1);
    expect(a.at(-1)).toBe(0);
  });

  it('reads decoded 44.1 kHz samples at their original time on the 48 kHz beat clock', () => {
    const pcm = new Float32Array(39_337);
    // Probe 80 ms into each take, between the burst and the wall accents.
    pcm[3528] = .25;
    pcm[380 * 44.1 + 3528] = .5;
    const samples = composeBombBlockEventSamples({
      beatStartsMs: [88, 108], reducedMotion: false,
      blast: { sampleRate: 44_100, getChannelData: () => pcm },
    });
    expect(samples[168 * 48]).toBeCloseTo(.5 * .249, 4);
    const ordinary = composeBombBlockEventSamples({
      beatStartsMs: [220], reducedMotion: false,
      blast: { sampleRate: 44_100, getChannelData: () => pcm },
    });
    expect(ordinary[300 * 48]).toBeCloseTo(.25 * .27, 4);
    expect(samples[88 * 48 + 3528]).toBe(0);
  });

  it('keeps the first strike stronger than the rolling hits and ends within the visual window', () => {
    for (const rows of [[39], [28], [32, 33, 34], [35, 38]]) {
      const plan = mutationChainPresentationPlan(rows);
      const s = composeBombBlockEventSamples({ beatStartsMs: plan.beatStartsMs, reducedMotion: false });
      const first = plan.revealMs * 48;
      expect(s.length).toBeLessThanOrEqual(600 * 48);
      expect(energy(s.slice(0, first))).toBe(0);
      expect(energy(s.slice(first, first + 960))).toBeGreaterThan(energy(s.slice(first + 4800, first + 5760)) * 3);
      expect(peak(s)).toBeGreaterThan(.22);
      expect(peak(s)).toBeLessThanOrEqual(BOMB_BLOCK_PLAYBACK_CONTRACT.rawPeakCeiling);
      expect(s.at(-1)).toBe(0);
    }
  });

  it('keeps normal Bomb silent until the 220 ms visual impact and bounded afterward', () => {
    const samples = composeBombBlockEventSamples({
      beatStartsMs: [BOMB_BLOCK_PLAYBACK_CONTRACT.normalImpactMs],
      reducedMotion: false,
    });
    const impact = BOMB_BLOCK_PLAYBACK_CONTRACT.normalImpactMs * 48;

    expect(samples).toHaveLength((220 + 256) * 48);
    expect(energy(samples.slice(0, impact))).toBe(0);
    expect(energy(samples.slice(impact))).toBeGreaterThan(0);
    expect(peak(samples)).toBeGreaterThan(.23);
    expect(energy(samples.slice(impact + 140 * 48))).toBeGreaterThan(.001);
    expect(energy(samples.slice(impact + 140 * 48))).toBeLessThan(energy(samples.slice(impact, impact + 960)) * .1);
    expect(peak(samples)).toBeLessThanOrEqual(BOMB_BLOCK_PLAYBACK_CONTRACT.rawPeakCeiling);
    expect(samples.every(Number.isFinite)).toBe(true);
  });

  it('merges full-motion chain beats into one source while keeping every causal impact audible', () => {
    const starts = [88, 108, 128];
    const samples = composeBombBlockEventSamples({ beatStartsMs: starts, reducedMotion: false });

    expect(samples).toHaveLength((128 + 132) * 48);
    for (const start of starts) {
      const frame = start * 48;
      expect(energy(samples.slice(frame, frame + 48_000 * 0.03))).toBeGreaterThan(0.00001);
    }
    expect(peak(samples)).toBeLessThanOrEqual(BOMB_BLOCK_PLAYBACK_CONTRACT.rawPeakCeiling);
    const single = composeBombBlockEventSamples({ beatStartsMs: [88], reducedMotion: false });
    expect(energy(samples.slice(88 * 48, 108 * 48))).toBeGreaterThanOrEqual(
      energy(single.slice(88 * 48, 108 * 48)) * .65,
    );
  });

  it('is deterministic and bounds dense chains without a discontinuous onset', () => {
    const options = { beatStartsMs: Array.from({ length: 30 }, (_, i) => 50 + i * 2), reducedMotion: true };
    const samples = composeBombBlockEventSamples(options);
    expect(samples).toEqual(composeBombBlockEventSamples(options));
    expect(peak(samples)).toBeLessThanOrEqual(BOMB_BLOCK_PLAYBACK_CONTRACT.rawPeakCeiling);
    expect(samples[50 * 48]).toBe(0);
    expect(samples.at(-1)).toBe(0);
  });

  it('uses the same beat grammar in reduced motion with its shorter causal tail', () => {
    const samples = composeBombBlockEventSamples({
      beatStartsMs: [50, 70, 90],
      reducedMotion: true,
    });
    expect(samples).toHaveLength((90 + 90) * 48);
    expect(energy(samples.slice(0, 50 * 48))).toBe(0);
    expect(energy(samples.slice(50 * 48))).toBeGreaterThan(0);
  });

  it('fails closed on malformed shared-plan beat input', () => {
    for (const beatStartsMs of [[], [-1], [220, 220], [220, Number.NaN], [0.001]]) {
      expect(() => composeBombBlockEventSamples({ beatStartsMs, reducedMotion: false })).toThrow();
    }
  });

  it.each([44_100, 48_000])('schedules one cancellable mono BufferSource at %i Hz', (rate) => {
    const source = new FakeSource();
    const channel = new Float32Array(480);
    const createBuffer = vi.fn(() => ({
      getChannelData: (index: number) => {
        expect(index).toBe(0);
        return channel;
      },
    } as unknown as AudioBuffer));
    const createBufferSource = vi.fn(() => source as unknown as AudioBufferSourceNode);
    const context = {
      sampleRate: rate,
      currentTime: 2,
      createBuffer,
      createBufferSource,
    } as unknown as AudioContext;
    const destination = new FakeNode() as unknown as AudioNode;
    const samples = new Float32Array(480).fill(0.05);
    const ended = vi.fn();

    const voice = scheduleBombBlockEventBuffer(context, destination, samples, {
      startAt: 2.5,
      onVoiceEnd: ended,
    });

    expect(createBuffer).toHaveBeenCalledOnce();
    expect(createBuffer).toHaveBeenCalledWith(1, 480, BOMB_BLOCK_SAMPLE_RATE);
    expect(createBufferSource).toHaveBeenCalledOnce();
    expect(source.buffer).not.toBeNull();
    expect(source.starts).toEqual([2.5]);
    expect(source.stops).toEqual([2.51]);
    expect(Array.from(channel)).toEqual(Array.from(samples));
    voice.stop(2.6);
    expect(source.stops).toContain(2.6);
    source.onended?.();
    expect(source.disconnected).toBe(true);
    expect(ended).toHaveBeenCalledWith(voice);
  });
});
