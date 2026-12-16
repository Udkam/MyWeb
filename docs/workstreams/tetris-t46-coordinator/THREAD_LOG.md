# T46 · Sampled Bomb impact

## 2026-12-16 · Local candidate

- Branch `codex/tetramorph` from `4aa85cb25c8645569bf8701a16e631f1ded6e563`.
  The player wants an explosive crack and boom from reusable game
  audio. Keep the timing, art, input, scores and all other sounds.
- Scope `3ea49eb4` touches `docs/DESIGN.md` and the T46 hunk of
  `docs/CURRENT_TASK.md` only. Source `eab4d40d075e9643a4044b70e9451a01b911ab11`
  has these exact files.

  - `src/game/audio/AudioEngine.test.ts`
  - `src/game/audio/AudioEngine.ts`
  - `src/game/audio/audioAssetCatalog.ts`
  - `src/game/audio/audioAssetCatalog.test.ts`
  - `src/game/audio/bombBlockPlayback.test.ts`
  - `src/game/audio/bombBlockPlayback.ts`
  - `src/assets/audio/t46/bomb-blast.wav`
  - `licenses/audio/t46-bomb.json`

- Checked the original OpenGameArt pages for Listener, Kenney,
  EZduzziteh and NenadSimic against CC0. Used `curl.exe` for the public
  files, `ffprobe`, `ffmpeg` and `python -X utf8` with zipfile, NumPy and
  SciPy for 13 auditions and local edits. The final mix uses only
  Listener's blast and Kenney's crunch and low-frequency recordings.
  Source URLs, licenses, edits and hashes are in the manifest. No
  external request is needed by the player.
- The normal clip runs slightly faster than the chain. Row beats
  modulate the debris instead of retriggering the explosion. A load
  failure uses the previous synthesizer. One bounded voice per cue.
  Use the decoded device rate when reading the sample. Schedule the
  composed buffer even on devices whose context runs at 44.1 kHz.
- Targeted `npm.cmd run typecheck` and
  `npm.cmd run test -- src/game/audio/AudioEngine.test.ts src/game/audio/bombBlockPlayback.test.ts src/game/audio/audioAssetCatalog.test.ts src/animation/mutationChainTimeline.test.ts`
  passed (49). Final `git diff --check 4aa85cb2 HEAD`, typecheck,
  `npm.cmd run test` (825 passed, 17 skipped) and `npm.cmd run build`
  passed. Vite flags a 655.83 kB main chunk. The built WAV matches the
  source hash and occupies 49196 bytes.
- Ran `npm.cmd run dev -- --host 127.0.0.1 --port 4321 --strictPort` and `ego-browser nodejs`.
  Mutation loaded the WAV once, accepted a hard drop, kept one canvas
  and removed it on exit. No browser errors. Replayed the T44 blast
  and low fixtures from legal moves using the current Core. Matched
  events and results. Rendered the isolated Bomb events in the browser
  through the actual AudioEngine graph with OfflineAudioContext at
  44.1 and 48 kHz. Both start at 220 and 88 ms on their source clocks.
  The compressor adds about 6 ms. Checked half volume, mute, restart
  cancellation, missing-sample fallback and reduced motion. Listened
  to both rendered outputs. No physical speaker or user preference claim.
- `node --input-type=module` checked browser records, timings and hashes.
  This evidence commit contains only `docs/workstreams/tetris-t46-coordinator/THREAD_LOG.md`
  and `docs/evidence/t46/{blast.wav,chain.wav,both.wav,verification.json}`.
  Both individual 680 ms captures include silence around the sound.
  The combined file places 480 ms of silence between them.

No blocker. Next step is independent QA. Local build and previews only.

## 2026-12-16 · Local closeout

Read the independent verdict and `docs/workstreams/tetris-qa/THREAD_LOG.md`
at `a822e39628b8a80a3eabc833d89f979f4ae8ff0b`. QA passed for source `eab4d40d`
and evidence `ec200510`. Verified all source, archive member, build
and audition hashes. Closed the browser and loopback server and removed
the temporary downloads, scripts and drafts. This checkpoint changes
this log, the T46 status in `docs/CURRENT_TASK.md` and
`docs/logs/CHANGELOG.md`. No blocker. Next step is local player
listening. No push or deployment.
