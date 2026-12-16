# T50 · Bomb in gameplay

## 2026-12-16 · Local candidate

Base `743de1f4325e83ea5fb7b6db27cedaec3cb4f109`, branch `codex/tetramorph`.
Contract `517469b3` covers `docs/DESIGN.md` and the T50 section
of `docs/CURRENT_TASK.md`. The player asked for lower sounds after
hearing E in use, then rejected G, H and I and requested a better
fit alongside the other sounds.

Source `15ee58b95787943c1e6759cc8e360321ab8b94e6` covers only

- `src/game/audio/audioAssetCatalog.test.ts`
- `src/game/audio/audioAssetCatalog.ts`
- `src/game/audio/bombBlockPlayback.ts`
- `src/game/audio/bombBlockPlayback.test.ts`
- `src/assets/audio/t50/bomb-blast.wav`
- `licenses/audio/t50-bomb.json`

- Searched OpenGameArt, downloaded public CC0 assets with `curl.exe`
  and checked their licenses. The first three low options paired
  short impact and full clear excerpts from the T49 game, with the
  three temporary banks supplied to its existing loader. Their
  credits are in `low-audition.json`. None is in the final bank.
- Listened to E in context and to the existing action and clear cues.
  Used `python -X utf8` with NumPy, SciPy and PyAV to lower and trim
  the game's existing Studio progress cue and layer it with three
  [Kenney](https://opengameart.org/content/sci-fi-sounds) fragments.
  Added short, damped resonances at the drop pitch and above it.
  Compared four local mixes in play. The coordinator chose L locally
  for its rounded attack and pitched release. The player has not
  signed off on this version. Source hashes, edits and take boundaries
  are recorded in `licenses/audio/t50-bomb.json`.
- Ran `npm.cmd run typecheck` and
  `npm.cmd run test -- src/game/audio/AudioEngine.test.ts src/game/audio/bombBlockPlayback.test.ts src/animation/mutationChainTimeline.test.ts src/game/audio/audioAssetCatalog.test.ts`
  with 53 passed. Final `git diff --check 743de1f4 HEAD`,
  `npm.cmd run typecheck`, `npm.cmd run test` (829 passed, 17 skipped)
  and `npm.cmd run build` passed. Vite warned on the 655.93 kB chunk.
- `ego-browser nodejs` on the local server on port 4323 checked
  keyboard motion, hard drop, one canvas and one fetched 85676-byte
  bank, zero overflow, no errors and zero canvases after exit.
  The first check stopped before the asynchronous fetch finished.
  Waited for that fetch explicitly on the follow-up. Tested
  44.1 and 48 kHz, quieter playback, reduced motion, mute, reset,
  missing samples, edge and low triggers. The 220 and 88 ms hits
  and 600 ms clear remain unchanged.
- Recorded three separate, controlled excerpts using actual Core
  actions and ticks, Pixi board frames and the complete AudioEngine
  event batches. Verified ordinary clearing and both Bomb outcomes,
  scores and follow-up items with the T44 seeds. Fixed a preliminary
  offline harness that dropped the platform prototype and verified
  the recordings with the real platform methods. Audio events use
  browser OfflineAudioContext times within one render quantum of
  the simulation. No extra mix gain. Device latency is unmeasured.
- `node --input-type=module` checked all WAV samples outside the
  Bomb intervals against T49. Both game excerpts also matched the
  L tests byte for byte. PyAV and FFmpeg probe verified 576 frames,
  9.6 seconds and zero decoded audio shift. Listened to the final
  video and inspected all three scenes.
- Evidence covers `docs/workstreams/tetris-t50-coordinator/THREAD_LOG.md` and
  the following files in `docs/evidence/t50/`.

- `TetraMorph-in-play.mp4`
- `TetraMorph-in-play.wav`
- `context.png`
- `TetraMorph-GHI.mp4`
- `GHI.wav`
- `low-audition.json`
- `verification.json`

No blocker. Next step is independent QA. Local review only.

## 2026-12-16 · Local closeout

Read the technical verdict and `docs/workstreams/tetris-qa/THREAD_LOG.md`
at `aa1aaca4e3321728e8d6cebfb7a64efbb7941944`. QA passed for source
`15ee58b9` and evidence `41f32ee6`. Rechecked the final build
against its source files and the T48–T50 evidence hashes. Finished
the browser session, stopped this task's local server, and removed
the task's temporary downloads, scripts, audio drafts and frames.
Confirmed the original 18 unrelated working changes remain.
This checkpoint covers this log, the T50 status in
`docs/CURRENT_TASK.md` and `docs/logs/CHANGELOG.md`.
No blocker. The next step is listening on the player's device.
No push or deployment.
