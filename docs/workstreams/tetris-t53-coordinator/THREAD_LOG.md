# T53 · Clearer Bomb attacks

## 2026-12-16 · Local candidate

Base `16e641b24be5ddd71c25f203f1db75c5095c659b` on `codex/tetramorph`.
Contract `56ae3204` updates `docs/DESIGN.md` and the T53 section
of `docs/CURRENT_TASK.md`. The player found both hits muffled.
Keep delivery local.

Source `5708979fa0da85546bfc06d807dfcfc20aa3cacf` changes

- `src/game/audio/audioAssetCatalog.ts`
- `src/game/audio/bombBlockPlayback.ts`
- `src/game/audio/bombBlockPlayback.test.ts`
- `src/assets/audio/t53/bomb-blast.wav`
- `licenses/audio/t53-bomb.json`

The new hit has a dry, band-limited attack over a shorter low
note, five small pitched chips and a lighter rising response on
the chain. Both use the local Studio progress sample. Kept the
same gain settings, voice count, timeline and game visuals.

- Used `python -X utf8`, NumPy, SciPy and FFmpeg to audition five
  drafts in context. Compared three shortlisted drafts and T52 in
  the in-game audio graph. Selected Z for its clear initial break
  and short low note. Matched it against the final runtime sound.
- Ran `npm.cmd run typecheck` and
  `npm.cmd run test -- src/game/audio/AudioEngine.test.ts src/game/audio/bombBlockPlayback.test.ts src/animation/mutationChainTimeline.test.ts src/game/audio/audioAssetCatalog.test.ts` (53 passed).
  Final `git diff --check 16e641b2 HEAD`, `npm.cmd run typecheck`,
  `npm.cmd run test` (830 passed, 17 skipped) and `npm.cmd run build`
  passed. Vite warned on the 657.57 kB main chunk.
- Ran `npm.cmd run dev -- --host 127.0.0.1 --port 4331 --strictPort`
  and `ego-browser nodejs` for seeded Pixi replays, the live sound
  graph and 16 playback cases. Checked input, the new WAV request,
  a single canvas and its removal on exit. No browser errors.
  Finished the task space and stopped the local server.
- Compared the first 20 ms of each impact at the same game volume.
  The share of energy in the 900–5000 Hz band rose from 1.98% to
  18.97% for ordinary and 0.84% to 18.82% for chain. The surrounding
  audio matches the previous recording except for a one-unit PCM16
  difference at one sample in a later item. Used PyAV, `ffprobe`
  and FFmpeg to verify 576 frames and zero audio offset.

Evidence checkpoint

- `docs/evidence/t53/TetraMorph-in-play.mp4`
- `docs/evidence/t53/TetraMorph-in-play.wav`
- `docs/evidence/t53/before-after.wav`
- `docs/evidence/t53/verification.json`
- `docs/workstreams/tetris-t53-coordinator/THREAD_LOG.md`

No blocker. Next step is independent QA. Local review only.

## 2026-12-16 · Local closeout

Read the verdict and `docs/workstreams/tetris-qa/THREAD_LOG.md` at
`ce25571067227ab25dd4820c6f5d8a864f816272`. Local QA passed on source `5708979f`
and evidence `c04f729d`. Rechecked all six recorded hashes.
Removed audition drafts, temporary scripts and frames. The 18
inherited working changes remain. This checkpoint covers this
log, the T53 status in `docs/CURRENT_TASK.md` and
`docs/logs/CHANGELOG.md`. No blocker. The next step is player
review on their device. No push or deployment.
