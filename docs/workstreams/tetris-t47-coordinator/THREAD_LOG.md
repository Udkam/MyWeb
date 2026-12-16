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
