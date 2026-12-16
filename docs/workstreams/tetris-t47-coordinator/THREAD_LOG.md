# T47 · Sound matched to the Bomb animation

## 2026-12-16 · Local candidate

- From `f8c7a2f53d4d5228ad38b7a47d3b6f70f3636cb4` on `codex/tetramorph`.
  The player wants the explosion to sound like what happens on this
  board, with other puzzle games as a reference. Keep the local version
  and review material only.
- Contract `276231a4` covers `docs/DESIGN.md` and the T47 section
  of `docs/CURRENT_TASK.md`. Source `ecc442a0a868a784389f03b284d0489a653a772b`
  covers only these files.

  - `src/game/audio/AudioEngine.ts`
  - `src/game/audio/AudioEngine.test.ts`
  - `src/game/audio/bombBlockPlayback.ts`
  - `src/game/audio/bombBlockPlayback.test.ts`

- Reviewed [Kıvanç Nadir's showreel](https://kivancnadir.com/#portfolio)
  in Ego Lite, especially the timed impact, break and fall around
  0:13–0:23. Read [Hydelic on Tetris Effect](https://splice.com/blog/hydelic-q-and-a/)
  on changing tempo with visual transitions, and [Moonwalk Audio on
  Royal Match and Royal Kingdom](https://moonwalkaudio.com/portfolio/royal-kingdom/)
  on playful, punchy power-ups. No third-party game media in the product
  or evidence. Kept the T46 local CC0 sample and its credits.
- The blast opens at 220 ms. The carrier centre determines when the
  expanding fronts reach each wall. Small, staggered chips ride the
  decaying impact. The clear opens at 88 ms and rises in pitch and
  brightness with the actual row beats. Short reflections, a soft
  limiter and a shared voice keep the release inside each cue.
  The art, animation clock, simulation and other cues are unchanged.
- Iterated by ear with `node --input-type=module`. Early tests caught
  over-strong peaks in the synthetic layer and a signed zero at the
  tail. Adjusted the mix and zeroed the final sample. Targeted
  `npm.cmd run typecheck` and
  `npm.cmd run test -- src/game/audio/AudioEngine.test.ts src/game/audio/bombBlockPlayback.test.ts src/animation/mutationChainTimeline.test.ts`
  passed (47 tests). Final `git diff --check f8c7a2f5 HEAD`, typecheck,
  `npm.cmd run test` (828 passed, 17 skipped) and `npm.cmd run build`
  passed. Vite warned about the 657.68 kB main chunk.
- `npm.cmd run dev -- --host 127.0.0.1 --port 4322 --strictPort`
  and `ego-browser nodejs` checked an interactive Mutation hard drop,
  one canvas, one 49196-byte sample fetch, zero overflow, no errors and
  zero canvases after exit. Replayed T44 blast, chain, edge and low
  moves against Core and checked the actual events, scores and lines.
  The browser OfflineAudioContext used the AudioEngine graph for each
  isolated Bomb, including the compressor's roughly 6 ms delay. Tested
  44.1 and 48 kHz, reduced motion, half volume, mute, restart and
  missing audio. Listened to the T46 and T47 recordings. No hardware
  latency or user preference claim.
- Captured Pixi board frames at 60 Hz from the blast and chain replays.
  Used `python -X utf8` with PyAV to present the same frames with the
  T46 and T47 audio. Held the frame before activation and the last
  Bomb frame. No gain changes. Checked decoded timing, pixels and
  correlations. FFmpeg skill probe, look and check confirmed 432
  frames and a 7.2 s audio track. The generic YouTube check suggests
  a wider frame, a higher resolution, subtitles and raised loudness.
  This local comparison keeps native board pixels, Chinese labels,
  no spoken content and actual game levels.
- `node --input-type=module` verified hashes, levels, replay and
  timings. Evidence includes this log at
  `docs/workstreams/tetris-t47-coordinator/THREAD_LOG.md` and exactly
  `docs/evidence/t47/{TetraMorph-AB.mp4,both-frames.png,blast.wav,chain.wav,both.wav,verification.json}`.

No blocker. Next step is independent QA. Local build and previews only.

## 2026-12-16 · T47-R1 · Visible bands

Read the QA report and the independent log at
`ac17595b0132ce98b09d7bc4f8100a608ec99c41`. QA identified a real
mismatch when a carrier extended outside the band or distant ordinary
bursts occurred together. The first mix averaged all carrier cells.
Contract `ec9e2289` limits this correction to the Bomb mix and its
inputs. It updates `docs/DESIGN.md` and the T47-R1 section of
`docs/CURRENT_TASK.md`.

- From the QA commit, source `399ef6abc310a2b37a0d34f62a08826158fc0df9`
  updates `src/game/audio/{AudioEngine.ts,AudioEngine.test.ts,bombBlockPlayback.ts,bombBlockPlayback.test.ts}`.
  Select visible, adjacent rows and match each band's own trigger
  cells. Share fragment gain across those bands, with one attack,
  one reflection pass and one limiter. No change to the canvas,
  trigger, timing, chain, input or fallback.
- `npm.cmd run typecheck` and
  `npm.cmd run test -- src/game/audio/AudioEngine.test.ts src/game/audio/bombBlockPlayback.test.ts src/animation/mutationChainTimeline.test.ts src/game/core/sprint.test.ts`
  passed with 77 tests. The initial test rounded down a zero-onset
  envelope. It now expects the first non-zero sample at 242.854 ms.
  Final `git diff --check f8c7a2f5 HEAD`, typecheck,
  `npm.cmd run test` (829 passed, 17 skipped) and `npm.cmd run build`
  passed. Vite warned about the 658.00 kB main chunk.
- `node --input-type=module` read both composers from Git and compared
  sample buffers with T44 event geometry. Both preview seeds and the
  low chain are bit-identical to the browser candidate at 48 kHz.
  Reused that browser evidence for these unchanged outputs. The edge
  test now starts its first chip at 230.208 ms. Compared the separated
  blast with independently centred dry mixes. Maximum absolute error
  was below 0.00000003. No additional browser pass for this isolated
  audio calculation. `docs/evidence/t47/bands.json` supersedes the
  edge entry of `verification.json` and records PCM hashes.
  The R1 evidence checkpoint changes only that file and this log.

No outstanding implementation issue. Next step is independent R1 QA.

## 2026-12-16 · Local closeout

Read the independent verdict and `docs/workstreams/tetris-qa/THREAD_LOG.md`
at `b2f11a15824bcc8a9b793f8ec3444757a92fd9d9`. QA passed for source `399ef6ab`
and evidence `290ba802`. Rechecked the build sample and all five
preview hashes. Closed the browser and local preview server. Removed
the task-only working files, including reference excerpts and drafts.
This checkpoint changes this log, the T47-R1 status in
`docs/CURRENT_TASK.md` and `docs/logs/CHANGELOG.md`.
No blocker. Next step is local listening. No push or deployment.
