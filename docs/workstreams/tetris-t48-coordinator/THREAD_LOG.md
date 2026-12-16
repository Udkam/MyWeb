# T48 · Bomb audio selection

## 2026-12-16 · Candidate for independent review

- Base `69d24c05ed1288547628691e8401c349a719a5eb`, branch `codex/tetramorph`.
  Contracts `7735e00b` and `7cb08181` cover `docs/DESIGN.md` and
  the T48 section of `docs/CURRENT_TASK.md`. The player requested
  a closer visual match, ruled out A/B/C and chose E 晶响 at 3.2 s
  in the crisper D/E/F set.
- Source `364ca9a1040a41cfd2a4aecefc4bbe203599cc75` changes only

  - `src/game/audio/AudioEngine.test.ts`
  - `src/game/audio/audioAssetCatalog.test.ts`
  - `src/game/audio/audioAssetCatalog.ts`
  - `src/game/audio/bombBlockPlayback.ts`
  - `src/game/audio/bombBlockPlayback.test.ts`
  - `src/assets/audio/t48/bomb-blast.wav`
  - `licenses/audio/t48-bomb.json`

- Checked the CC0 credits from [150 Combat Sound Effects](https://opengameart.org/content/150-combat-sound-effects)
  alongside [CoMiGo](https://comigo.itch.io/bleeps-n-bloops) and
  [lentikula](https://lentikula.itch.io/freecc0-basic-spell-impacts-sfx).
  `curl.exe` retrieved the archive. `python -X utf8` with PyAV,
  NumPy and SciPy prepared, level matched and checked six pairs
  on the same previously recorded T47 board frames. Recorded source
  licenses, hashes, edits, levels, timestamps and decoded comparisons.
  E0 and E1 retain their exact PCM, with leading silence restored
  by the game. The runtime uses a single local 48 kHz mono asset.
  The ordinary attack lands at 220 ms. The clear opens at 88 ms
  and fits the 600 ms animation. Quiet gain changes follow the
  existing bands and row clock.
- `npm.cmd run typecheck` and `npm.cmd run test -- src/game/audio/AudioEngine.test.ts src/game/audio/bombBlockPlayback.test.ts src/animation/mutationChainTimeline.test.ts src/game/audio/audioAssetCatalog.test.ts`
  passed with 53 tests. `git diff --check 69d24c05 HEAD`, final
  `npm.cmd run typecheck`, `npm.cmd run test` (829 passed, 17 skipped)
  and `npm.cmd run build` passed. Vite flagged the 656.56 kB chunk.
- `npm.cmd run dev -- --host 127.0.0.1 --port 4323 --strictPort` and
  `ego-browser nodejs` checked a Mutation hard drop, a single canvas,
  a single 85676-byte sample fetch, no overflow, no browser errors
  and zero canvases after exit. Replayed the four T44 seeds through
  Core. Captured actual AudioEngine output via browser OfflineAudioContext,
  including master gain and compression, for each isolated Bomb.
  Checked 44.1/48 kHz, edge, low, reduced motion, half volume,
  mute, cancellation and missing sample. Listened to both final cues.
  Hardware latency remains unmeasured.
- For the final E clip, captured fresh Pixi frames of the same two
  boards at 60 Hz. Held the pre-activation and final Bomb frames
  and excluded adjacent effects. PyAV decoded 216 frames and checked
  both impacts with zero audio shift. FFmpeg probe verified 3.6 seconds.
  `node --input-type=module` checked sample and build hashes, replay
  results, the two captured levels and the E waveform matches, both
  above 0.999 after the compressor's 6 ms delay.
- Evidence covers `docs/workstreams/tetris-t48-coordinator/THREAD_LOG.md` and
  the following files under `docs/evidence/t48/`.

  - `TetraMorph-ABC.mp4`
  - `TetraMorph-DEF.mp4`
  - `TetraMorph-E.mp4`
  - `audition.json`
  - `crisp.json`
  - `both-frames.png`
  - `blast.wav`
  - `chain.wav`
  - `both.wav`
  - `verification.json`

No blocker. Next step is independent QA. Keep the local server for
the player's gravity material follow-up. No publication.

## 2026-12-16 · Local technical review

Read the reviewer report and `docs/workstreams/tetris-qa/THREAD_LOG.md`
at `999b65c624175fbe7dc623cc49b561b379082c86`. Independent technical QA
passed for `364ca9a1` with evidence `c4fc08a5`. The two audition
JSON hashes use Windows CRLF. The media hashes are independent
of newlines. The player tried E and requested deeper alternatives.
Keep E as the local comparison baseline. No technical blocker.
Next step is the requested gravity update and low register audition.
This checkpoint covers this log, `docs/logs/CHANGELOG.md` and
the T48 status in `docs/CURRENT_TASK.md`. No push or deployment.
