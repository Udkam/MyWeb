import { describe, expect, it } from 'vitest';
import { VISIBLE_START_ROW } from '../game/core';
import { mutationChainPresentationPlan } from './mutationChainTimeline';

describe('Mutation chain presentation plan', () => {
  it('fits ignition, travel and the sound tail inside 600 ms at every trigger height', () => {
    for (let i = 0; i < 20; i++) {
      const plan = mutationChainPresentationPlan([VISIBLE_START_ROW + i]);
      expect(plan.durationMs).toBe(600);
      expect(plan.beatStartsMs.every(Number.isInteger)).toBe(true);
      expect(plan.beatStartsMs.at(-1)! + 132).toBeLessThanOrEqual(plan.durationMs);
      expect(plan.beatMs).toBeGreaterThanOrEqual(20);
    }
  });

  it('groups equal-distance rows on one beat and reaches both visible edges', () => {
    const origin = VISIBLE_START_ROW + 7;
    const plan = mutationChainPresentationPlan([origin]);
    const byRow = new Map(plan.rowBeats.map((beat) => [beat.row, beat]));
    expect(byRow.get(origin)).toMatchObject({ distance: 0, startMs: 88 });
    expect(byRow.get(origin - 1)?.startMs).toBe(byRow.get(origin + 1)?.startMs);
    expect(plan.rowBeats[0]?.row).toBe(VISIBLE_START_ROW);
    expect(plan.rowBeats.at(-1)?.row).toBe(VISIBLE_START_ROW + 19);
    expect(plan.durationMs).toBe(600);
  });

  it('clamps a hidden trigger to the nearest visible boundary with no hidden delay', () => {
    const plan = mutationChainPresentationPlan([3]);
    expect(plan.originVisible).toBe(false);
    expect(plan.rowBeats[0]).toEqual({ row: VISIBLE_START_ROW, distance: 0, startMs: 88 });
    expect(plan.distanceBeats).toEqual(Array.from({ length: 20 }, (_, index) => index));
    expect(plan.beatStartsMs[0]).toBe(88);
    expect(plan.durationMs).toBe(600);
  });

  it('keeps reduced motion causal while shortening every beat', () => {
    const plan = mutationChainPresentationPlan([VISIBLE_START_ROW + 5], true);
    expect(plan.rowBeats.find(({ distance }) => distance === 0)?.startMs).toBe(50);
    expect(plan.rowBeats.find(({ distance }) => distance === 1)?.startMs).toBe(70);
    expect(plan.durationMs).toBe(420);
  });

  it('sorts and deduplicates multiple trigger rows before sharing distance beats', () => {
    const plan = mutationChainPresentationPlan([
      VISIBLE_START_ROW + 15,
      VISIBLE_START_ROW + 3,
      VISIBLE_START_ROW + 15,
    ]);
    const byRow = new Map(plan.rowBeats.map((beat) => [beat.row, beat]));
    expect(byRow.get(VISIBLE_START_ROW + 3)).toMatchObject({ distance: 0, startMs: 88 });
    expect(byRow.get(VISIBLE_START_ROW + 15)).toMatchObject({ distance: 0, startMs: 88 });
    expect(byRow.get(VISIBLE_START_ROW + 2)?.startMs).toBe(byRow.get(VISIBLE_START_ROW + 4)?.startMs);
    expect(plan.distanceBeats[0]).toBe(0);
    expect(plan.durationMs).toBe(600);
  });

  it('uses the exact trigger row even when the carrier geometry crosses another row', () => {
    const trigger = VISIBLE_START_ROW + 8;
    const plan = mutationChainPresentationPlan([trigger]);
    const byRow = new Map(plan.rowBeats.map((beat) => [beat.row, beat]));
    expect(byRow.get(trigger)).toMatchObject({ distance: 0, startMs: 88 });
    expect(byRow.get(trigger - 1)).toMatchObject({ distance: 1, startMs: 121 });
    expect(byRow.get(trigger + 1)).toMatchObject({ distance: 1, startMs: 121 });
  });
});
