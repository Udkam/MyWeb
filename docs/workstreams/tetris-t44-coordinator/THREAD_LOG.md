# T44 · Home lettering, results and Bomb feedback

## 2026-12-16 · Local candidate

Branch `codex/tetramorph` from `3e60b0c9059186b9b6542c98e2afc1bb8a816d8c`.
The player requested removal of the short result accent, a stylised
title distinct from the Classic cover, more legible local blasts,
faster chain clears and new sounds. The final duration request of
0.6 seconds applies to a full chain at normal motion. No publication.

### Range and exact paths

```text
3e949bef9c43cc45a564d5d7bd03cfbe6c8068e0 docs(t44): define original home lettering and an unadorned result value

docs/CURRENT_TASK.md
docs/DESIGN.md
9bc03eaf4585efc8d1ec7a49bf39fd0fc56623bd fix(result): remove the short accent below the final score or time

src/styles/result.css
src/styles/result.test.ts
558bbb7bf67a4fdd827191aabf9de56b71824f1c docs(t44): separate the lettering from Classic and extend the Bomb brief

docs/CURRENT_TASK.md
docs/DESIGN.md
359f413bea2e1b5b5d8be032bb5c0f48003c73a7 feat(home): draw original arcade lettering with one inset blue tile

src/App.test.ts
src/App.tsx
src/styles/navigation.css
src/styles/navigation.test.ts
src/ui/HomeLettering.tsx
ce5e8de1f0cb66d31fe04dcd20de6871d76dc058 perf(mutation): run the full chain sweep and its sound in under a second

src/animation/mutationChainTimeline.test.ts
src/animation/mutationChainTimeline.ts
src/game/audio/AudioEngine.test.ts
src/game/render/TetrisRenderer.test.ts
c5e06d701d9fc2dd3d03359f22daf1a942db913b feat(render): ignite the ordinary Bomb on its locked tiles and sweep the band

src/game/render/TetrisRenderer.test.ts
src/game/render/TetrisRenderer.ts
src/game/render/bombBlast.ts
src/game/render/chainClear.ts
b59e1953873f708d65ba498e836cb129fcd22b77 docs(t44): set the full clear duration to six tenths of a second

docs/CURRENT_TASK.md
docs/DESIGN.md
b27140fcf3190c7719f044ab4e87698242a84cd4 feat(mutation): fit ignition, sweep and decay inside 600 ms at any height

src/animation/mutationChainTimeline.test.ts
src/animation/mutationChainTimeline.ts
src/game/audio/AudioEngine.test.ts
src/game/render/TetrisRenderer.test.ts
88554286501d665869899b9eca048451957e1e2a feat(audio): give the Bomb a compact impact and a rising chain sweep

src/game/audio/AudioEngine.test.ts
src/game/audio/AudioEngine.ts
src/game/audio/bombBlockPlayback.test.ts
src/game/audio/bombBlockPlayback.ts
```

Each source checkpoint passed `npm.cmd run typecheck`. Targeted runs
with `npm.cmd run test --` passed on the respective revisions.

- 9bc03eaf · 87 tests · `src/styles/result.test.ts src/App.test.ts`.
- 359f413b · 94 tests · `src/styles/navigation.test.ts src/App.test.ts src/design/tokens/tokens.test.ts`.
- ce5e8de1 and b27140fc · 114 and 116 tests · `src/animation/mutationTimeline.test.ts src/animation/mutationChainTimeline.test.ts src/game/render/TetrisRenderer.test.ts src/game/audio/AudioEngine.test.ts`.
- c5e06d70 · 83 tests · `src/game/render/TetrisRenderer.test.ts src/animation/mutationTimeline.test.ts`.
- 88554286 · 40 tests · `src/game/audio/bombBlockPlayback.test.ts src/game/audio/AudioEngine.test.ts src/animation/mutationChainTimeline.test.ts`.
  An early pass caught signed zero and a local peak above 0.11.
  Preserve leading silence and round off peaks in the local strike.

### Verification at `88554286501d665869899b9eca048451957e1e2a`

- Ran `git diff --check 3e60b0c9 HEAD`, `npm.cmd run typecheck`,
  `npm.cmd run test` (819 passed, 17 skipped), `npm.cmd run build`
  (654.88 kB main chunk, Vite size warning) and
  `npm.cmd run test:release` (port 4319, 12 scenes, no errors).
- Ran `npm.cmd run dev -- --host 127.0.0.1 --port 4318 --strictPort`
  and `ego-browser nodejs`. The home page retains one named heading.
  The new static lettering has a blue inset at the o, leaving the
  yellow T in Classic. Tested 38 viewports per theme, including
  English on Mineral Mist. No overlaps or targets smaller than 44 px.
  Forced colours showed text. ArrowRight focused Survival.
- Verified the result metric, the retained section divider and absence
  of the short bar on Survival, Classic and Mutation. Text readback
  matched mode, status, score and lines. One canvas in play, none on
  return. No browser exceptions or console warnings in the captures.
- In the actual Mutation app, seed 4145651858, the 17th placement
  cleared four rows. 68 visible cells at 217 ms became 35 at 225 ms
  with 42 fragments. Seed 301275193 gave a 600 ms chain on placement
  42. After the clear the board, carriers and queue were empty at
  5054 points and 20 lines. ArrowLeft moved the T from x=3 to x=2
  and Space advanced to 43 pieces at 5092. The run ended at 5268.
- Replayed legal moves with Core and TetrisRenderer on an isolated
  board. No edits to boards or events. The same inputs, pre-state,
  activation and final scores matched the normal blast before the
  visual change and both T43 chain cases. Also covered the left wall,
  reduced motion and the freeze cue at the 600 ms handoff.
- Used `node --input-type=module` to render both 48 kHz WAV previews
  through the game synthesizer. Compared every PCM sample, checked
  headroom and leading silence, and decoded both files in Ego Lite.
  The 476 ms ordinary buffer includes 220 ms before impact. The
  600 ms chain example starts at the bottom. Previews omit music and
  game volume. No hardware sound or physical phone claim.
- Direct evidence in `docs/evidence/t44/verification.json` covers all
  assets listed by relative name and SHA-256 there, including the
  gallery `index.html`, 26 PNGs and both WAV files. All 23 linked
  frames decoded. Also checked the two low-stack frames and overview.
  No running animation in the gallery. The only other path in this
  checkpoint is `docs/workstreams/tetris-t44-coordinator/THREAD_LOG.md`.
  Inherited edits and untracked files stay outside this range.

No blocker. Next step is independent review of the range and evidence.
Keep the build and evidence local.

## 2026-12-16 · Local closeout

Read the independent review in `docs/workstreams/tetris-qa/THREAD_LOG.md`
at `cfe9a300bac1f88281d94ba8322c49a02a4ed8e4`. QA passed for source `88554286` and direct evidence
`2d5614c9`. Checked all 29 recorded asset hashes against their Git
objects and local files. Closed the task browser and preview server.
Removed task drafts, duplicate captures and temporary scripts.
Kept the local build, static evidence and isolated audio previews.
Only this log, `docs/logs/CHANGELOG.md` and the T44 review status in
`docs/CURRENT_TASK.md` change in this checkpoint. No blocker.
Next step is local player review. No push or deployment.
