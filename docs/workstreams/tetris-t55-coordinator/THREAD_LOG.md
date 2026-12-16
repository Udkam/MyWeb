# T55 · Bomb attack and level

## 2026-12-17 · Local candidate

Base `e5527dbd60b80b013943a675f3911f4fb78ad073` on `codex/tetramorph`.
Contract `580cf06c` updates `docs/DESIGN.md` and the T55 section
of `docs/CURRENT_TASK.md`. The player wants to keep the instruments,
hear a little more explosive force and raise the Bomb level.

Source `58b9e79fe78e15734568e849c790ac611c5bd3d4` changes

- `src/game/audio/bombBlockPlayback.ts`
- `src/game/audio/bombBlockPlayback.test.ts`
- `src/game/audio/AudioEngine.test.ts`

Kept the T54 bank byte for byte. One 70 ms burst mixes a low falling
tone and a short filtered crack into each event. Raised the level of
the underlying notes by 50% in amplitude. The same mix runs on the
fallback. Soft limiting keeps raw peaks under 0.32. No changes to
voices, master volume, other cues, visuals or trigger times.

- Auditioned variants through the local Web Audio graph with seeded
  input. Early drafts matched only the full 600 ms buffer. Included
  the shorter chain path before comparing both cues. Selected W.
  The in-game recordings match W to one PCM16 unit.
- Ran `npm.cmd run typecheck` and
  `npm.cmd run test -- src/game/audio/AudioEngine.test.ts src/game/audio/bombBlockPlayback.test.ts src/animation/mutationChainTimeline.test.ts src/game/audio/audioAssetCatalog.test.ts`.
  Moved a resampling probe from a wall accent to 80 ms, after
  the burst and before the accent. All 53 tests passed.
- Final `git diff --check e5527dbd HEAD`, `npm.cmd run typecheck`,
  `npm.cmd run test` (830 passed, 17 skipped) and `npm.cmd run build`
  passed. Vite flagged the 657.73 kB main chunk.
- Ran `npm.cmd run dev -- --host 127.0.0.1 --port 4335 --strictPort`
  and `ego-browser nodejs`. Checked the actual asset request, keyboard
  input and canvas mount and removal. Verified 16 playback cases with
  no console issues. Closed the task space and stopped the server.
- Used `python -X utf8`, NumPy, PyAV, FFmpeg and ffprobe to check
  sound levels and all 576 frames. Audio offset was zero. At the
  same game volume, RMS over the first 100 ms increased 5.71 dB
  for ordinary and 5.24 dB for chain. In-play samples outside the
  two hits match T54. The separate seven-cue excerpt differs by one
  PCM16 unit at one sample before the Bomb. No listening device
  calibration or player approval claimed.

Evidence checkpoint

- `docs/evidence/t55/TetraMorph-in-play.mp4`
- `docs/evidence/t55/TetraMorph-in-play.wav`
- `docs/evidence/t55/before-after.wav`
- `docs/evidence/t55/verification.json`
- `docs/workstreams/tetris-t55-coordinator/THREAD_LOG.md`
- `docs/evidence/t55/TetraMorph-tones.wav`

No blocker. Next step is independent QA. Local review only.

## 2026-12-17 · Local closeout

Read the verdict and `docs/workstreams/tetris-qa/THREAD_LOG.md` at
`92fa38d509ddd4db746357c8db688e0425ed6733`. Local QA passed on source `58b9e79f`
and evidence `7bf5061b`. Rechecked all seven recorded hashes.
Removed audition drafts, temporary scripts and frames. The 18
inherited working changes remain. This checkpoint covers this
log, the T55 status in `docs/CURRENT_TASK.md` and
`docs/logs/CHANGELOG.md`. No blocker. The next step is player
review on their device. No push or deployment.

## 2026-12-17 · Publication approval

The player approved publication after local checkpoint
`a98506e65087b7b25c61f52115aa11b8876f953f`. The remote and Vercel
production alias both matched `e399a773`. This checkpoint updates
this log, `docs/CURRENT_TASK.md` and `docs/logs/CHANGELOG.md` only.
Reused the verified source build and local QA above. Ran
`npm.cmd run test:release` on that build with 12 passing scenes,
the storage-denied check and zero browser errors. Verified the
linear range with `git fetch`, `git merge-base` and `git diff --check`.
No blocker. Next step is a fast-forward push to `origin/codex/tetramorph`
and verification of the target revision on the existing domain.
