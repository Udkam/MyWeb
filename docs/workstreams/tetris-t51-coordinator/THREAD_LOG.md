# T51 · Ordinary Bomb rupture

## 2026-12-16 · Local candidate

Base `90a49b7f454287c62f2c83dac193b31a1430d3a3` on `codex/tetramorph`.
The player stopped publication and singled out the ordinary Bomb's
expanding arcs. No push or deployment. Contract `0a7d357e` updates
`docs/DESIGN.md` and the T51 section of `docs/CURRENT_TASK.md`.

Source `da63de66a689858b2e9ded47444787c2512ff57c` changes

- `src/game/render/bombBlast.ts`
- `src/game/render/TetrisRenderer.ts`
- `src/game/render/TetrisRenderer.test.ts`

The pre-impact warning stays. The flash at 220 ms is local. Each
occupied tile in a band retains its original face until it splits.
Its fragments use the same delay and the existing fixed particle
pool. A new lock takes precedence. No edits to game rules, audio,
the full clear or its 600 ms timeline.

- Inspected earlier geometry with `git show` and `git diff`. Ran
  `npm.cmd run typecheck` and
  `npm.cmd run test -- src/game/render/TetrisRenderer.test.ts src/animation/mutationTimeline.test.ts src/game/audio/bombBlockPlayback.test.ts` (97 passed).
- Final `git diff --check 90a49b7f HEAD`, `npm.cmd run typecheck`,
  `npm.cmd run test` (830 passed, 17 skipped) and `npm.cmd run build`
  passed. Vite warned about the 657.40 kB main chunk.
- Used `npm.cmd run dev -- --host 127.0.0.1 --port 4327 --strictPort`
  and `ego-browser nodejs` for before and after Pixi captures from
  T44 inputs. Checked the complete ordinary burst and a side hit.
  Adjusted the first cut after watching repeated diagonal edges in
  slow motion. Verified the chain frames match, reduced motion has
  no debris and /play/mutation takes input, fetches the same audio
  and releases its canvas on exit. Closed the space and local server.
- Used `python -X utf8` to compare captured RGB and PCM. Ran `ffmpeg`
  for the side-by-side crop, 60 fps encode and quarter-speed replay,
  `ffprobe` and PyAV to check the result. All 187,200 mono samples
  were identical before encoding. Decoded audio had zero sample shift.
  No browser warnings or errors were recorded by the capture.

This evidence checkpoint includes

- `docs/evidence/t51/TetraMorph-blast.mp4`
- `docs/evidence/t51/comparison.png`
- `docs/evidence/t51/edge.png`
- `docs/evidence/t51/verification.json`
- `docs/workstreams/tetris-t51-coordinator/THREAD_LOG.md`

No blocker. Next step is independent QA. Local review only.

## 2026-12-16 · Local closeout

Read the independent verdict and `docs/workstreams/tetris-qa/THREAD_LOG.md`
at `44f9e441a373778c789a4c7b87c256784e2c53b3`. Source `da63de66` and evidence
`ae814cbe` passed local QA. Checked all seven evidence digests,
including the built sound. Removed temporary frames, recordings,
scripts and cancelled preflight captures. The original 18 working
changes remain. This checkpoint updates the T51 entry in
`docs/CURRENT_TASK.md`, `docs/logs/CHANGELOG.md` and this log.
No blocker. The next step is player review of the comparison.
No push or deployment.
