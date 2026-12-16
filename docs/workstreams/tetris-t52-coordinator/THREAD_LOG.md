# T52 · Bomb articulation

## 2026-12-16 · Local candidate

Base `c7f2da5eee1e7c9d1c8366bc41109370de4b0235`, branch `codex/tetramorph`.
Contract `21798dd5` updates `docs/DESIGN.md` and the T52 section
of `docs/CURRENT_TASK.md`. The player requested a closer fit to
the other effects. Publication remains paused.

Source `66740c402044b303f6fd74bd64921c8a5230833a` changes

- `src/game/audio/audioAssetCatalog.ts`
- `src/game/audio/audioAssetCatalog.test.ts`
- `src/game/audio/bombBlockPlayback.ts`
- `src/game/audio/bombBlockPlayback.test.ts`
- `src/assets/audio/t52/bomb-blast.wav`
- `licenses/audio/t52-bomb.json`

Replaced the layered explosion recordings with short synthesized
tones, filtered transients and the game's own Studio progress sample.
The attack falls from 293.66 Hz, shares the hard drop's 174.61 and
349.23 Hz tones and resolves lower on the chain. The fallback uses
the same pitches. The visual timeline and other sounds remain intact.

- Used `python -X utf8` with NumPy and SciPy to compare pitch, decay
  and energy, build nine local drafts and audition them in sequence.
  The short trial left too little of the ordinary tail. Moved its last
  chip from 104 to 113 ms and let it decay gently. Retained the original
  minimum tail check and added an upper bound after 100 ms.
- Ran `npm.cmd run typecheck` and
  `npm.cmd run test -- src/game/audio/AudioEngine.test.ts src/game/audio/bombBlockPlayback.test.ts src/animation/mutationChainTimeline.test.ts src/game/audio/audioAssetCatalog.test.ts` (53 passed).
  Final `git diff --check c7f2da5e HEAD`, `npm.cmd run typecheck`,
  `npm.cmd run test` (830 passed, 17 skipped) and `npm.cmd run build`
  passed. Vite warned about the 657.47 kB main chunk.
- Ran `npm.cmd run dev -- --host 127.0.0.1 --port 4329 --strictPort`.
  Local access timed out under sandboxing. Verified the listener and
  restarted the loopback server outside the sandbox. Used the same
  Ego Lite space with `ego-browser nodejs` to capture real inputs,
  576 Pixi frames, three live game mixes and 16 AudioEngine cases.
  Both samples match the chosen draft during the Bomb windows.
  Across the later chain items one sample differs by one PCM16 unit.
  Checked movement, drop, a single gameplay canvas, local WAV fetch
  and exit to home. Closed the browser space and stopped the server.
- Used FFmpeg, ffprobe and PyAV to audition, encode and check the clips.
  The WAV comparison uses identical game levels. Each segment in the
  MP4 decodes with zero sample shift. Built WAV matches the catalog.

Evidence checkpoint

- `docs/evidence/t52/TetraMorph-in-play.mp4`
- `docs/evidence/t52/TetraMorph-in-play.wav`
- `docs/evidence/t52/before-after.wav`
- `docs/evidence/t52/verification.json`
- `docs/workstreams/tetris-t52-coordinator/THREAD_LOG.md`

No blocker. Next step is independent QA. Local review only.

## 2026-12-16 · Local closeout

Read the verdict and `docs/workstreams/tetris-qa/THREAD_LOG.md` at
`bea56b3a6c901dc1291b4e91af8ee41ca10b6852`. Source `66740c40` and evidence
`ec5bcbd3` passed local QA. Verified the six recorded hashes.
Removed local scratch renders, scripts and intermediate frames.
The original 18 working changes remain. This checkpoint covers
this log, the T52 status in `docs/CURRENT_TASK.md` and
`docs/logs/CHANGELOG.md`. No blocker. The next step is listening
on the player's own device. No push or deployment.
