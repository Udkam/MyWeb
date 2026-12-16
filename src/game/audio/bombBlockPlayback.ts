import { BOARD_HEIGHT, BOARD_WIDTH, VISIBLE_START_ROW } from '../core/constants';
import type { Cell } from '../core';
import type { GestureVoice } from './audioGesture';
import type { AcceptedVoiceHooks } from './acceptedPlayback';

export const BOMB_BLOCK_SAMPLE_RATE = 48_000;

export const BOMB_BLOCK_PLAYBACK_CONTRACT = Object.freeze({
  normalImpactMs: 220,
  sampledTailMs: 380,
  fullTailMs: 256,
  chainTailMs: 132,
  reducedTailMs: 90,
  rawPeakCeiling: 0.18,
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

/** Keep the snap audible even if a hit lands before the bank has decoded. */
function strike(output: Float32Array, start: number, reduced: boolean, chain: boolean): void {
  const { fullTailMs, reducedTailMs } = BOMB_BLOCK_PLAYBACK_CONTRACT;
  const length = Math.min(output.length - start, (reduced ? reducedTailMs : fullTailMs) * FRAMES_PER_MS);
  const bodyHz = chain ? 110 : 130.81;
  let seed = 0x473d21;
  let low = 0, mid = 0, high = 0, phase = 0;
  for (let i = 0; i < length; i++) {
    const t = i / RATE;
    const fade = 1 - i / (length - 1);
    const attack = Math.min(1, t / .0036) ** 2 * fade;
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    const white = seed / 2147483648;
    high += .54 * (white - high);
    mid += .108 * (white - mid);
    low += .014 * (white - low);
    phase += TAU / RATE * (bodyHz + (382 - bodyHz) * Math.exp(-t / .0058));
    const punch = .091 * Math.sin(phase) * Math.exp(-t / (chain ? .029 : .025));
    const drop = .049 * Math.sin(TAU * 174.61 * t) + .039 * Math.sin(TAU * 349.23 * t);
    // The upper partials peak before the body and die away within the first chip.
    const edge = .036 * Math.sin(TAU * 1046.5 * t) + .028 * Math.sin(TAU * 1568 * t);
    const crack = (edge + .146 * (high - mid)) * Math.exp(-t / .0058) + .084 * (mid - low) * Math.exp(-t / .013);
    output[start + i]! += attack * (punch + drop * Math.exp(-t * 72))
      + Math.min(1, t / .0006) * fade * crack;
  }
}

/** Short, differently tuned impacts keep tightly spaced rows from
 * stacking identical oscillators into a continuous buzz. */
function chip(output: Float32Array, start: number, index: number, rise: number, gain: number): void {
  const variation = (index * 37 + 9) % 23 / 23;
  const pitch = (392 + variation * 267.25) * (1 + rise * .32);
  const length = Math.min(output.length - start, Math.round((34 + 37 * variation) * FRAMES_PER_MS));
  let seed = 0x7ac32 + index * 941, tone = 0;
  for (let i = 0; i < length; i++) {
    const t = i / RATE;
    const env = Math.min(1, i / 48) * (1 - i / (length - 1)) ** 3;
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    tone += .32 * (seed / 2147483648 - tone);
    const phase = TAU * t * pitch * (1 - t * 2.9);
    const ring = Math.sin(phase) + .44 * Math.sin(phase * 1.64);
    output[start + i]! += env * gain * (.83 * ring + tone * .53);
  }
}

/** A pitched rush connects the lighter row impacts. End the gesture
 * with a brief resonant release on the last beat. */
function sweep(output: Float32Array, starts: readonly number[]): void {
  const begin = starts[0]!, end = starts.at(-1)!;
  const span = end - begin;
  let phase = 0;
  let seed = 0x35b872;
  let air = 0, low = 0;
  for (let i = begin; i < output.length; i++) {
    const p = Math.min(1, (i - begin) / span);
    const tail = i < end ? 1 : (output.length - 1 - i) / (output.length - 1 - end);
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    air += (.055 + .22 * p) * (seed / 2147483648 - air);
    low += .024 * (air - low);
    phase += TAU / RATE * (152 + 187 * p * p + air * 86);
    const wash = .009 * Math.sin(phase) + .004 * Math.sin(1.51 * phase + air);
    const close = i > end ? .034 * Math.sin((i - end) * TAU * 127 / RATE) : 0;
    output[i]! += (wash + (air - low) * .023 + close) * Math.min(1, p * 6) * tail ** 2;
  }
  for (let k = 1; k < starts.length; k++) {
    const rise = (starts[k]! - begin) / span;
    chip(output, starts[k]!, k, rise, k === starts.length - 1 ? .042 : .013 + (k % 3) * .006);
  }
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
  const gain = options.reducedMotion ? .128 : chain ? .166 : .18;
  for (let i = hit; i < end; i++) {
    const position = firstFrame + (i - hit) * step;
    const index = Math.floor(position);
    const a = source[index] ?? 0;
    const sample = a + ((source[index + 1] ?? 0) - a) * (position - index);
    const fade = Math.min(1, (end - 1 - i) / (25 * FRAMES_PER_MS));
    const v = sample * gain * (1 + output[i]!) * fade;
    output[i] = Math.max(-.1799, Math.min(.1799, v));
  }
  output[end - 1] = 0;
  return output;
}

/** One bounded, cancellable buffer per activation. No sound before the visual hit. */
export function composeBombBlockEventSamples(
  options: ComposeBombBlockEventOptions,
): Float32Array {
  const starts = frameStarts(options.beatStartsMs);
  // An early trigger or unavailable local audio must never play a late second hit.
  const output = options.blast
    ? sampledBlast(options.blast, starts, options)
    : synthesizeFallback(starts, options.reducedMotion);
  for (const sample of output) {
    if (!Number.isFinite(sample) || Math.abs(sample) > BOMB_BLOCK_PLAYBACK_CONTRACT.rawPeakCeiling) {
      throw new Error('Bomb block-break mix exceeded its finite quiet range.');
    }
  }
  return output;
}

function synthesizeFallback(starts: readonly number[], reducedMotion: boolean): Float32Array {
  const chain = starts.length > 1;
  const { fullTailMs, chainTailMs, reducedTailMs } = BOMB_BLOCK_PLAYBACK_CONTRACT;
  const tailMs = reducedMotion ? reducedTailMs : chain ? chainTailMs : fullTailMs;
  const output = new Float32Array(starts.at(-1)! + tailMs * FRAMES_PER_MS);
  const hit = starts[0]!;
  strike(output, hit, reducedMotion, chain);
  if (chain) {
    sweep(output, starts);
  } else {
    for (const [i, delay] of [0, 13, 39, 67, 114, 161].entries()) {
      if (delay >= tailMs) break;
      chip(output, hit + delay * FRAMES_PER_MS, i, 0, .035 * .78 ** i);
    }
  }

  // Reserve headroom for the mix. Round off isolated transients on the
  // ordinary hit to keep its former .11 peak limit without losing the tail.
  const peak = output.reduce((maximum, sample) => Math.max(maximum, Math.abs(sample)), 0);
  const scale = Math.min(1, .16 / Math.max(.16, peak));
  for (let i = hit; i < output.length; i++) {
    const v = output[i]! * scale;
    output[i] = chain ? v : .108 * Math.tanh(v / .108);
  }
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
