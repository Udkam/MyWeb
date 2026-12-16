import type { GestureVoice } from './audioGesture';
import type { AcceptedVoiceHooks } from './acceptedPlayback';

export const BOMB_BLOCK_SAMPLE_RATE = 48_000;

export const BOMB_BLOCK_PLAYBACK_CONTRACT = Object.freeze({
  normalImpactMs: 220,
  fullTailMs: 256,
  chainTailMs: 132,
  reducedTailMs: 90,
  rawPeakCeiling: 0.18,
} as const);

export interface ComposeBombBlockEventOptions {
  readonly beatStartsMs: readonly number[];
  readonly reducedMotion: boolean;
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

/** A single attack, even on a 20-row chain. A short pitch drop gives it
 * weight. The two filter differences split the crack from its softer wake. */
function strike(output: Float32Array, start: number, reduced: boolean): void {
  const { fullTailMs, reducedTailMs } = BOMB_BLOCK_PLAYBACK_CONTRACT;
  const length = Math.min(output.length - start, (reduced ? reducedTailMs : fullTailMs) * FRAMES_PER_MS);
  let seed = 0x473d21;
  let low = 0, mid = 0, high = 0, phase = 0;
  for (let i = 0; i < length; i++) {
    const t = i / RATE;
    const fade = 1 - i / (length - 1);
    const attack = Math.min(1, i / 68) * fade;
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    const white = seed / 2147483648;
    high += .54 * (white - high);
    mid += .108 * (white - mid);
    low += .014 * (white - low);
    phase += TAU / RATE * (74 + 186 * Math.exp(-t * 64) + 17 * mid);
    const punch = .092 * Math.sin(phase) + .034 * Math.sin(phase * 1.97 + .35);
    const crack = .153 * (high - mid) * Math.exp(-t * 97);
    const body = .19 * (mid - low) * Math.exp(-t * 10);
    output[start + i]! += attack * (punch * Math.exp(-t * 14) + crack + body);
  }
}

/** Short, differently tuned impacts keep tightly spaced rows from
 * stacking identical oscillators into a continuous buzz. */
function chip(output: Float32Array, start: number, index: number, rise: number, gain: number): void {
  const variation = (index * 37 + 9) % 23 / 23;
  const pitch = (510 + variation * 335) * (1 + rise * 1.38);
  const length = Math.min(output.length - start, Math.round((34 + 37 * variation) * FRAMES_PER_MS));
  let seed = 0x7ac32 + index * 941, tone = 0;
  for (let i = 0; i < length; i++) {
    const t = i / RATE;
    const env = Math.min(1, i / 48) * (1 - i / (length - 1)) ** 3;
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    tone += .32 * (seed / 2147483648 - tone);
    const phase = TAU * t * pitch * (1 - t * 2.9);
    const ring = Math.sin(phase) + .44 * Math.sin(phase * 1.64);
    output[start + i]! += env * gain * (.57 * ring + tone * 2.2);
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
    output[i]! += (wash + (air - low) * .081 + close) * Math.min(1, p * 6) * tail ** 2;
  }
  for (let k = 1; k < starts.length; k++) {
    const rise = (starts[k]! - begin) / span;
    chip(output, starts[k]!, k, rise, k === starts.length - 1 ? .042 : .013 + (k % 3) * .006);
  }
}

/** One bounded, cancellable buffer per activation. No sound before the visual hit. */
export function composeBombBlockEventSamples(
  options: ComposeBombBlockEventOptions,
): Float32Array {
  const starts = frameStarts(options.beatStartsMs);
  const chain = starts.length > 1;
  const { fullTailMs, chainTailMs, reducedTailMs } = BOMB_BLOCK_PLAYBACK_CONTRACT;
  const tailMs = options.reducedMotion ? reducedTailMs : chain ? chainTailMs : fullTailMs;
  const output = new Float32Array(starts.at(-1)! + tailMs * FRAMES_PER_MS);
  const hit = starts[0]!;
  strike(output, hit, options.reducedMotion);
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
  for (const sample of output) {
    if (!Number.isFinite(sample) || Math.abs(sample) > BOMB_BLOCK_PLAYBACK_CONTRACT.rawPeakCeiling) {
      throw new Error('Bomb block-break mix exceeded its finite quiet range.');
    }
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
  if (context.sampleRate !== BOMB_BLOCK_SAMPLE_RATE || samples.length === 0) {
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
