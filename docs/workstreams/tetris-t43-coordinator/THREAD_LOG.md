# T43 · Mutation chain clear

## 2026-12-16 · Local candidate

- Branch `codex/tetramorph` starts this task at `9ae9c70502a441154b7d124f4bfce0a451a354c0`.
  The player accepted ordinary Bomb blasts and requested a different
  full-board clear. No remote operations or deployment.
- Scope `498aa8624a06381187218106c4fcc876a8224262` updates `docs/DESIGN.md`
  and only the T43 section of `docs/CURRENT_TASK.md`. Inherited workspace
  changes, including the other task file hunk, stay outside this range.
- Candidate `79a50991d5e4cc60b1db437516d2927fa4277b0e` changes only
  `src/game/render/TetrisRenderer.ts`, `src/game/render/chainClear.ts`
  and `src/game/render/TetrisRenderer.test.ts`. Retain the locked faces
  until the split reaches them. Ignite at the intersecting Bomb, open
  the outside edges of each trigger band, shed coloured fragments at
  occupied cells and leave only a glint at the walls across gaps.
  Reduced motion fades the same rows in place. Render the incoming
  piece in front. Keep the shared clock, audio, ordinary blast, input
  and Core rules unchanged.
- The first targeted pass exposed tests tied to counting old rings
  and a drawing offset assumption. Replaced shape counts with checks
  on the occupied front, the empty well, still faces and motion changes.
  `npm.cmd run typecheck` and `npm.cmd run test -- src/animation/mutationTimeline.test.ts src/animation/mutationChainTimeline.test.ts src/game/render/TetrisRenderer.test.ts src/game/audio/AudioEngine.test.ts`
  passed (114 tests).
- Final `git diff --check 9ae9c705 HEAD`, `npm.cmd run typecheck`,
  `npm.cmd run test` (816 passed, 17 skipped), `npm.cmd run build`
  and `npm.cmd run test:release` (port 4316, 12 scenes without errors)
  passed. Vite reported the 651.02 kB main chunk over 500 kB.
- Used `npm.cmd run dev -- --host 127.0.0.1 --port 4314 --strictPort` and
  `ego-browser nodejs`. Compared seed 174306826 before and after on
  a four-row stack. The same 17 placements gave the same three Bombs,
  trigger, empty result, 2660 points and eight lines. Replayed legal
  inputs through Core and the renderer on seed 174600611 in both motion
  modes and on 175070667 for three adjacent trigger rows. No grid edits
  or synthetic chain events. Next appears at the upper left only in
  the isolated renderer captures.
- Ran the app at `/play/mutation` on seed 2757209590. After 28 placements
  rows 35 and 38 opened together. The board, carriers and activation
  queue cleared. ArrowLeft moved the T from x=3 to x=2. Space locked
  exactly four cells. Score rose from 1750 to 1788 with 14 lines.
  One canvas in play at 1366×820 and 390×844, no horizontal overflow,
  no canvas after leaving and no exceptions in the captures. The narrow
  screen is emulated. This does not evaluate hardware or audio quality.
- This checkpoint contains `docs/workstreams/tetris-t43-coordinator/THREAD_LOG.md`,
  `docs/evidence/t43/index.html`, `docs/evidence/t43/verification.json`
  and all 23 PNG files listed under `assets` there. Checked hashes
  and gallery links. All 22 gallery frames decoded. Reviewed the
  desktop and phone layouts. The first four frames also appear in
  `overview.png`. No animation in the gallery.

No blocker. Next step is independent review of the candidate and the
direct evidence commit. Retain only the local build and stills.

## 2026-12-16 · Local closeout

Read the independent QA report and `docs/workstreams/tetris-qa/THREAD_LOG.md`
at `7b0ec7b7`. Review passed for source `79a50991` and direct evidence
`87e5a730` with no blocker. Kept the source, build and static evidence.
Closed the task browser and local server and removed the temporary
captures and scripts. The final checkpoint touches this log,
`docs/logs/CHANGELOG.md` and the T43 status in `docs/CURRENT_TASK.md`.
Next step is local player review. No push or deployment.
