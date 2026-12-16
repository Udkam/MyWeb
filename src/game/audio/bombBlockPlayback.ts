import { BOARD_HEIGHT, BOARD_WIDTH, VISIBLE_START_ROW } from '../core/constants';
import type { Cell } from '../core';
import type { GestureVoice } from './audioGesture';
import { ACTION_A_CONTRACT, type AcceptedActionTone, type AcceptedVoiceHooks } from './acceptedPlayback';
import { audioCue } from './audioPalette';

export const BOMB_BLOCK_SAMPLE_RATE = 48_000;

export const BOMB_BLOCK_PLAYBACK_CONTRACT = Object.freeze({
  normalImpactMs: 220,
  sampledTailMs: 380,
  fullTailMs: 256,
  chainTailMs: 132,
  reducedTailMs: 90,
  rawPeakCeiling: 0.32,
} as const);

export interface ComposeBombBlockEventOptions {
  readonly beatStartsMs: readonly number[];
  readonly reducedMotion: boolean;
  readonly triggerCells?: readonly Cell[];
  readonly blastRows?: readonly number[];
  readonly blast?: Pick<AudioBuffer, 'getChannelData' | 'sampleRate'>;
}

function frameStarts(beatStartsMs: readonly number[]): number[] {
  if (beatStartsMs.length === 0) throw new Error('Bomb block-break event requires one impact beat.');
  const starts: number[] = [];
  for (const beatMs of beatStartsMs) {
    const frame = beatMs * (BOMB_BLOCK_SAMPLE_RATE / 1_000);
    if (!Number.isFinite(beatMs) || beatMs < 0 || !Number.isInteger(frame)) {
      throw new Error('Bomb block-break beat must be a finite non-negative frame time.');
    }
    if (starts.length > 0 && frame <= starts[starts.length - 1]!) {
      throw new Error('Bomb block-break beats must be strictly increasing.');
    }
    starts.push(frame);
  }
  return starts;
}

const TAU = 2 * Math.PI;
const RATE = BOMB_BLOCK_SAMPLE_RATE;
const FRAMES_PER_MS = RATE / 1000;

// Until the bank decodes, render the same two instruments into the single
// event buffer. Both recipes use fixed pitches and exponential gain ramps.
function note(tones: readonly AcceptedActionTone[], pitch = tones[0]!.frequency): Float32Array {
  const length = Math.max(...tones.map(t => (t.delay ?? 0) + t.duration));
  const samples = new Float32Array(Math.ceil(length * RATE));
  const ratio = pitch / tones[0]!.frequency;
  for (const tone of tones) {
    const start = Math.round((tone.delay ?? 0) * RATE);
    const peak = Math.min(ACTION_A_CONTRACT.voiceGainCeiling, tone.gain * ACTION_A_CONTRACT.voiceGainBoost);
    const attack = Math.min(tone.attack, tone.duration * .25);
    const step = TAU * tone.frequency * ratio / RATE;
    const frames = Math.round(tone.duration * RATE);
    for (let i = 0; i < frames; i++) {
      const t = i / RATE;
      const ramp = t < attack ? 1 - t / attack : (t - attack) / (tone.duration - attack);
      const sine = Math.sin(i * step);
      const wave = tone.waveform === 'triangle' ? 2 / Math.PI * Math.asin(sine) : sine;
      samples[start + i]! += wave * peak * (.0001 / peak) ** ramp;
    }
  }
  const peak = samples.reduce((max, s) => Math.max(max, Math.abs(s)), 0);
  if (peak > 0) {
    for (let i = 0; i < samples.length; i++) samples[i]! /= peak;
  }
  return samples;
}

// The bank adds a quiet line-clear sample to this score. Keep the same
// contour if the audio files are unavailable, without waiting for a fetch.
function playScore(output: Float32Array, hit: number, chain: boolean): void {
  const drop = note(ACTION_A_CONTRACT.recipes['hard-drop']);
  const marimba = audioCue('multiplier-4').tones.slice(0, 2);
  const c4 = note(marimba, 261.63);
  const f4 = note(marimba, 349.23);
  const c5 = note(marimba);
  const g5 = note(marimba, 783.99);
  const play = (ms: number, voice: Float32Array, level: number) => {
    const start = hit + ms * FRAMES_PER_MS;
    const count = Math.min(voice.length, output.length - start);
    for (let i = 0; i < count; i++) output[start + i]! += level * voice[i]!;
  };

  if (!chain) {
    play(0, g5, .82);
    play(7, drop, .72);
    play(15, c5, .84);
    play(36, drop, .52);
    play(40, f4, .66);
    play(72, c4, .42);
    play(142, c5, .125);
    return;
  }
  play(0, drop, .8);
  play(4, c5, .7);
  play(21, note(marimba, 392), .72);
  play(28, drop, .56);
  play(42, c4, .55);
  play(80, f4, .34);
  play(120, c5, .32);
  play(155, f4, .28);
  play(198, c4, .3);
  play(236, g5, .35);
  play(279, c5, .35);
  play(325, f4, .33);
  play(325, drop, .31);
}

// Match drawBombBlast's visible, contiguous bands. A carrier can also
// extend past the affected rows, where its cells do not steer the fronts.
function bandCentres(rows: readonly number[] | undefined, cells: readonly Cell[]): number[] {
  const centre = (hits: readonly Cell[]) => hits.length
    ? hits.reduce((sum, cell) => sum + cell.x + .5, 0) / hits.length
    : BOARD_WIDTH / 2;
  if (!rows) return [centre(cells)];
  const visible = [...new Set(rows.filter(y => y >= VISIBLE_START_ROW && y < BOARD_HEIGHT))]
    .sort((a, b) => a - b);
  const centres: number[] = [];
  for (let i = 0; i < visible.length; i++) {
    const first = visible[i]!;
    while (visible[i + 1] === visible[i]! + 1) i++;
    const last = visible[i]!;
    centres.push(centre(cells.filter(c => c.y >= first && c.y <= last)));
  }
  return centres;
}

// Emphasize the decay briefly as a front crosses the wall
// or the next row. No extra oscillator or repeated impact.
function accent(envelope: Float32Array, start: number, gain: number): void {
  const length = Math.min(envelope.length - start, 16 * FRAMES_PER_MS);
  for (let i = 1; i < length; i++) {
    const attack = Math.min(1, i / FRAMES_PER_MS);
    envelope[start + i]! += gain * attack * (1 - i / length) ** 2;
  }
}

function frontAccents(
  envelope: Float32Array, starts: readonly number[], options: ComposeBombBlockEventOptions,
): void {
  if (starts.length > 1) {
    for (const beat of starts.slice(1)) accent(envelope, beat, .075);
    return;
  }
  const centres = bandCentres(options.blastRows, options.triggerCells ?? []);
  for (const x of centres) {
    // Keep the small wall accents in the decay, separate from the centre attack.
    for (const distance of [x, BOARD_WIDTH - x]) {
      const travel = 1 - Math.sqrt(1 - Math.max(0, distance - .28) / 11);
      const arrival = starts[0]! + Math.round(400 * travel * FRAMES_PER_MS);
      accent(envelope, arrival, .06 / centres.length);
    }
  }
}

// One file holds the blast and full clear, with their silent leads
// removed. Read in device frames, but keep the beat clock at 48 kHz.
function sampledBlast(
  blast: NonNullable<ComposeBombBlockEventOptions['blast']>, starts: readonly number[],
  options: ComposeBombBlockEventOptions,
) {
  const { sampledTailMs, chainTailMs, reducedTailMs } = BOMB_BLOCK_PLAYBACK_CONTRACT;
  const chain = starts.length > 1;
  const tail = options.reducedMotion ? reducedTailMs : chain ? chainTailMs : sampledTailMs;
  const hit = starts[0]!;
  const end = starts.at(-1)! + tail * FRAMES_PER_MS;
  const output = new Float32Array(end);
  frontAccents(output, starts, options);
  const firstFrame = chain ? Math.round(sampledTailMs * blast.sampleRate / 1000) : 0;
  const source = blast.getChannelData(0);
  const step = blast.sampleRate / RATE;
  for (let i = hit; i < end; i++) {
    const position = firstFrame + (i - hit) * step;
    const index = Math.floor(position);
    const a = source[index] ?? 0;
    const sample = a + ((source[index + 1] ?? 0) - a) * (position - index);
    const fade = Math.min(1, (end - 1 - i) / (25 * FRAMES_PER_MS));
    output[i] = sample * (1 + output[i]!) * fade;
  }
  output[end - 1] = 0;
  return output;
}

// Add one short burst per activation. The falling low note lands under
// the first marimba strike. Two smoothing stages round off the top of
// the noise, and subtracting the slow filter keeps the low end pitched.
function mixImpact(samples: Float32Array, hit: number, chain: boolean, reduced: boolean): void {
  const gain = reduced ? .192 : chain ? .249 : .27;
  const burst = reduced ? .13 : .185;
  const length = 70 * FRAMES_PER_MS;
  const bass = chain ? 110 : 130.81;
  let seed = 0x718b2f, fast = 0, mid = 0, slow = 0, phase = 0;

  for (let i = 0; i < samples.length - hit; i++) {
    let v = samples[hit + i]! * gain;
    if (i < length) {
      const t = i / RATE;
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      const white = seed / 2147483648;
      fast += .38 * (white - fast);
      mid += .52 * (fast - mid);
      slow += .046 * (white - slow);
      phase += TAU / RATE * (bass + 392 * Math.exp(-t / .004));
      const body = (Math.sin(phase) + .32 * Math.sin(phase * 1.78)) * Math.exp(-t / .019);
      const crack = (mid - slow) * (2.35 * Math.exp(-t / .025) + 1.6 * Math.exp(-t / .0035));
      const attack = Math.min(1, i / (.75 * FRAMES_PER_MS));
      const fade = Math.min(1, (length - i) / (10 * FRAMES_PER_MS));
      v += burst * Math.tanh((body + crack) * attack) * fade;
    }

    // Round off coincident peaks without turning down the quieter notes.
    if (Math.abs(v) > .235) {
      v = Math.sign(v) * (.235 + .083 * Math.tanh((Math.abs(v) - .235) / .083));
    }
    samples[hit + i] = v;
  }
}

/** One bounded, cancellable buffer per activation. No sound before the visual hit. */
export function composeBombBlockEventSamples(
  options: ComposeBombBlockEventOptions,
): Float32Array {
  const starts = frameStarts(options.beatStartsMs);
  // An early trigger or unavailable local audio must never play a late second hit.
  const output = options.blast
    ? sampledBlast(options.blast, starts, options)
    : synthesizeFallback(starts, options);
  mixImpact(output, starts[0]!, starts.length > 1, options.reducedMotion);
  for (const sample of output) {
    if (!Number.isFinite(sample) || Math.abs(sample) > BOMB_BLOCK_PLAYBACK_CONTRACT.rawPeakCeiling) {
      throw new Error('Bomb block-break mix exceeded its finite peak limit.');
    }
  }
  return output;
}

function synthesizeFallback(starts: readonly number[], options: ComposeBombBlockEventOptions): Float32Array {
  const { reducedMotion } = options;
  const chain = starts.length > 1;
  const { fullTailMs, chainTailMs, reducedTailMs } = BOMB_BLOCK_PLAYBACK_CONTRACT;
  const tailMs = reducedMotion ? reducedTailMs : chain ? chainTailMs : fullTailMs;
  const output = new Float32Array(starts.at(-1)! + tailMs * FRAMES_PER_MS);
  const hit = starts[0]!;
  playScore(output, hit, chain);
  const accents = new Float32Array(output.length);
  frontAccents(accents, starts, options);
  let peak = 0;
  for (let i = hit; i < output.length; i++) {
    const fade = Math.min(1, (output.length - 1 - i) / (5 * FRAMES_PER_MS));
    output[i]! *= (1 + accents[i]!) * fade;
    peak = Math.max(peak, Math.abs(output[i]!));
  }
  // Match the bank's peak before applying the same playback gain and burst.
  const scale = .945 / Math.max(peak, .0001);
  for (let i = hit; i < output.length; i++) output[i]! *= scale;
  output[output.length - 1] = 0;
  return output;
}

export interface ScheduleBombBlockEventOptions extends AcceptedVoiceHooks {
  readonly startAt?: number;
}

/** Schedules the complete normal or chain event as one cancellable mono BufferSource. */
export function scheduleBombBlockEventBuffer(
  context: AudioContext,
  destination: AudioNode,
  samples: Float32Array,
  options: ScheduleBombBlockEventOptions = {},
): GestureVoice {
  // AudioBufferSourceNode converts this buffer to the destination rate.
  if (samples.length === 0) {
    throw new Error('Bomb block-break scheduling requires a non-empty 48 kHz buffer.');
  }
  const startAt = options.startAt ?? context.currentTime;
  const buffer = context.createBuffer(1, samples.length, BOMB_BLOCK_SAMPLE_RATE);
  buffer.getChannelData(0).set(samples);
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(destination);
  let disconnected = false;
  const voice: GestureVoice = {
    source,
    gain: destination as GainNode,
    stop(at = 0): void { try { source.stop(at); } catch { /* The one-shot may already have ended. */ } },
    disconnect(): void {
      if (disconnected) return;
      disconnected = true;
      source.disconnect();
    },
  };
  source.onended = () => {
    voice.disconnect();
    options.onVoiceEnd?.(voice);
  };
  options.onVoiceStart?.(voice);
  source.start(startAt);
  source.stop(startAt + samples.length / BOMB_BLOCK_SAMPLE_RATE);
  return voice;
}
