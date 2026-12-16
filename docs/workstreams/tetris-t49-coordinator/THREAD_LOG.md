# T49 · Amethyst and trail-free falling pieces

## 2026-12-16 · Local candidate

Base `b105ddc9a2acd559fa731e5bedb7113d52228274` on `codex/tetramorph`.
Contract `c6c6a451` covers `docs/DESIGN.md` and the T49 section of
`docs/CURRENT_TASK.md`. The player asked for more crystalline gravity
tiles and no moving afterimages once Supergravity activates.

Source `f67cc50c56d3db3f50c934f7a7ee107ef45ab2f1` covers only

- `src/assets/tiles/mutation.webp`
- `src/game/render/TetrisRenderer.ts`
- `src/game/render/TetrisRenderer.test.ts`

Generated a new sheet of four distinct amethyst cuts with ImageGen.
Used `node --input-type=module` with installed Sharp to repack the
four faces in the existing coordinates. Preserved all alpha values
and all RGBA bytes outside that corner, including fully transparent
pixels. Keeping the other faces exact increases the single WebP from
185566 to 680484 bytes. No new runtime requests or dependencies.
Removed the two copies drawn behind each airborne cell. Ordinary
landing guides, hard-drop ticks, lock feedback, activation and
column settling remain. The graphics test compares the falling
piece on an empty well under both rules and motion settings.

- `npm.cmd run typecheck` and `npm.cmd run test -- src/design/tileArt.test.ts src/game/render/TetrisRenderer.test.ts src/game/core/sprint.test.ts`
  passed 109 checks. Final `git diff --check b105ddc9 HEAD`,
  `npm.cmd run typecheck`, `npm.cmd run test` (829 passed, 17 skipped)
  and `npm.cmd run build` passed. Vite warned on the 655.93 kB main
  chunk. The packaged atlas matches the source and local browser hash.
- `ego-browser nodejs` used the local server on 4323 and existing
  development controls. Seed 2497818816 reached the purple J in
  Next, play and the stack. Checked the same active piece at a
  390 × 844 mobile viewport. Its score and settled score matched T42
  after applying each delay before its input. Checked all five pieces
  after activation and the sixth. The guide has four cells each
  time. Of 14504 sampled pixels immediately above the five falling
  shapes, none exceeded the recorded red or blue threshold.
  Saw one canvas in play, no overflow or errors, none left on exit.
  Inspected the normal game and renderer comparison. All stills.
- `node --input-type=module` checked hashes, geometry, state, guide,
  quota and pixels. Evidence covers `docs/workstreams/tetris-t49-coordinator/THREAD_LOG.md`
  and the following files in `docs/evidence/t49/`.

- `home49.png`
- `next49.png`
- `gravity.png`
- `locked.png`
- `mobile.png`
- `first-board.png`
- `second-board.png`
- `third-board.png`
- `fourth-board.png`
- `fifth-board.png`
- `sixth-board.png`
- `amethyst.png`
- `verification.json`

No blocker. Next step is independent QA. Keep the local server
available for the requested Bomb audio follow-up. No publication.

## 2026-12-16 · Local closeout

Read the report and `docs/workstreams/tetris-qa/THREAD_LOG.md`
at `34f917c19c31ab1fbfc69f1fb13cf7d712c039a3`. Local QA passed
for `f67cc50c` and evidence `e5e2bfde` including the stills, quota
and unchanged RGBA values. The atlas growth is documented.
This checkpoint covers this log, the T49 status in
`docs/CURRENT_TASK.md` and `docs/logs/CHANGELOG.md`.
No blocker. Next step is to review the Bomb in gameplay context.
No push or deployment.
