# T54 · Shared game instruments

## 2026-12-17 · Local candidate

Base `f3d060f30bbe4408f09f9b06b3a43c62f7909a89` on `codex/tetramorph`.
Contract `21bf789f` updates `docs/DESIGN.md` and the T54
section of `docs/CURRENT_TASK.md`. The player asked to match
the instruments already in the game. Keep publication paused.

Source `edd279cccbbf620c42d40b566ff0ff5343ad62f5` changes

- `src/game/audio/audioAssetCatalog.ts`
- `src/game/audio/bombBlockPlayback.ts`
- `src/game/audio/bombBlockPlayback.test.ts`
- `src/assets/audio/t54/bomb-blast.wav`
- `licenses/audio/t54-bomb.json`

Rendered the hard-drop sine pair and the Multiplier marimba with
the existing tone scheduler. The descending phrase and its longer
chain response use a quiet Studio line-clear layer. The fallback
uses the shared tone recipes without the sample. Removed added noise
and pitch sweeps. Preserved the one-source limit, gain controls,
beat timing, visuals and other effects.

- Compared eight drafts and T53 in the game mix using the local
  Web Audio graph, `python -X utf8`, NumPy, SciPy and FFmpeg. Chose
  GG for its short descending run and lower chain opening.
- Ran `npm.cmd run typecheck` and
  `npm.cmd run test -- src/game/audio/AudioEngine.test.ts src/game/audio/bombBlockPlayback.test.ts src/animation/mutationChainTimeline.test.ts src/game/audio/audioAssetCatalog.test.ts`.
  The last frame of a truncated fallback initially produced signed
  zero. Set that frame to zero explicitly and passed all 53 tests.
- Final `git diff --check f3d060f3 HEAD`, `npm.cmd run typecheck`,
  `npm.cmd run test` (830 passed, 17 skipped) and `npm.cmd run build`
  passed. Vite warned on the 657.19 kB main chunk.
- Ran `npm.cmd run dev -- --host 127.0.0.1 --port 4333 --strictPort`
  and `ego-browser nodejs`. Verified the live game request, keyboard
  input, a single canvas and its removal on exit. All 16 browser
  playback cases completed without console warnings or errors.
  Closed the task space and stopped the preview server.
- The 4.1 s comparison replays seven individual game events at
  regular game volume. The 9.6 s video uses full seeded replays.
  PyAV, FFmpeg and ffprobe checked 576 frames and zero audio offset.
  PCM outside the two hits matches the archived T53 scenes exactly.
  Correlation of the main and fallback waveforms in the first 80 ms
  was 0.982 for ordinary and 0.972 for chain. This measures the
  recordings only. The player's device and preference remain untested.

Evidence checkpoint

- `docs/evidence/t54/TetraMorph-in-play.mp4`
- `docs/evidence/t54/TetraMorph-in-play.wav`
- `docs/evidence/t54/before-after.wav`
- `docs/evidence/t54/verification.json`
- `docs/workstreams/tetris-t54-coordinator/THREAD_LOG.md`
- `docs/evidence/t54/TetraMorph-tones.wav`

No blocker. Next step is independent QA. Local review only.

## 2026-12-17 · Local closeout

Read the verdict and `docs/workstreams/tetris-qa/THREAD_LOG.md` at
`35e4e2c60778d21bf72fcf6cb3b1eae0d34458b4`. Local QA passed on source `edd279cc`
and evidence `b95369fc`. Rechecked all seven recorded hashes.
Removed audition drafts, temporary scripts and frames. The 18
inherited working changes remain. This checkpoint covers this
log, the T54 status in `docs/CURRENT_TASK.md` and
`docs/logs/CHANGELOG.md`. No blocker. The next step is player
review on their device. No push or deployment.
