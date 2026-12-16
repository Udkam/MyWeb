# T42 · Ordinary pieces and four-cell materials

## 2026-12-16 · Local QA disposition

Reviewed the T41 texture verdict at `35cfd8a721d482c7740644d9d086f9e5e6c1ef11`
and carried its audio finding through T42. Read the T42 independent report
and `docs/workstreams/tetris-qa/THREAD_LOG.md` at
`45c1052948b87656a75fe5803b7b321c407d31ab`. The evidence parent of that review is
`f50c588605e6fb721e5833cee6ea49b55f974345`, directly above the source
listed below. Both QA checkpoints changed only the independent QA log.

Checked the packaged WebP hashes against all three source assets and the
34 PNG hashes against the manifest with Node. Closed the local browser
task and both Vite sessions. Removed the superseded probes and temporary
test outputs after checking their paths. The 18 pre-existing workspace
changes listed in the T41 coordinator log stay outside the commits.

This local disposition updates `docs/logs/CHANGELOG.md`, the T42 status
hunk of `docs/CURRENT_TASK.md` and this coordinator log. Used `git diff`,
`git log`, `git status --short -uall`, explicit staging and cached path
and whitespace checks. No open implementation blocker. Leave the build
and still gallery available for local review. No push or deployment.

## 2026-12-16 · Candidate for independent QA

Owner is the Tetris coordinator on `codex/tetramorph`. Base
`35cfd8a721d482c7740644d9d086f9e5e6c1ef11`. Source ends at
`5a728c789e5c7d71f7c51b003a4fa42a6f724156`. The player wants the
working build, screenshots and review files on this machine. No push,
deployment or import into the separate personal site.

### Ordered contracts and source paths

- `0279b15975f2bd3be7f304f913ae8ace3cefd1c3` `docs/CURRENT_TASK.md`, `docs/DESIGN.md`
- `d842265079a8a6793ced34261e11ae1ba3d4af3c` `src/game/render/TetrisRenderer.test.ts`, `src/game/render/TetrisRenderer.ts`, `src/game/render/theme.test.ts`, `src/game/render/theme.ts`
- `2775b54c0127254d86a09026addd0df63f98894c` `docs/CURRENT_TASK.md`, `docs/DESIGN.md`
- `a45f039fd1c5dd6bcac93ac69c8ebe6e67a1e811` `src/App.test.ts`, `src/App.tsx`
- `88cdf0eb2c2b8236f2156ebc8f70d1597ed13d58` `src/game/audio/AudioEngine.test.ts`, `src/game/audio/AudioEngine.ts`
- `890c58a1d4d03d4c95e3e05497f99578213d45af` `docs/CURRENT_TASK.md`, `docs/DESIGN.md`
- `e3e57625144ef5849ef77c194295dd9918219afe` `docs/CURRENT_TASK.md`, `docs/DESIGN.md`
- `7e2a057858be437f493975e6d84d2184a1b44e16` `src/assets/tiles/mutation.webp`, `src/assets/tiles/shelf.webp`, `src/assets/tiles/slate.webp`, `src/design/tileArt.test.ts`, `src/design/tileArt.ts`
- `1f5c3035f0b286f4abf1fecd32d8596ed9b992bf` `src/game/render/TetrisRenderer.test.ts`, `src/game/render/TetrisRenderer.ts`, `src/game/render/theme.test.ts`, `src/game/render/theme.ts`, `src/game/render/tileTextures.ts`
- `da3f11dc49ac342e21e4dc576600c15c90cde7e7` `src/game/render/TetrisRenderer.test.ts`, `src/game/render/TetrisRenderer.ts`, `src/game/render/basalt.ts`
- `54063ea7f2355fcd8bc5871b6f3508f9684d3a43` `src/App.test.ts`, `src/App.tsx`, `src/design/mutationEmblems.ts`, `src/game/render/TetrisRenderer.ts`, `src/ui/ModeArt.tsx`, `src/ui/TileFace.tsx`, `src/ui/localization.ts`
- `7f6815284de62c158f805f411790b66a2ea7ad93` `docs/DESIGN.md`
- `284dee975f4c1d126d1e10aebfbea46fe76d64c8` `src/assets/tiles/mutation.webp`, `src/assets/tiles/slate.webp`, `src/design/tileArt.ts`
- `45eeccc452947383866a9297c4922372fb3745fc` `docs/CURRENT_TASK.md`, `docs/DESIGN.md`
- `77687dca9f4de4b42b7e5dba93e5388b8d35be5a` `src/assets/tiles/mutation.webp`, `src/assets/tiles/slate.webp`, `src/design/tileArt.test.ts`, `src/design/tileArt.ts`, `src/game/render/TetrisRenderer.test.ts`, `src/game/render/TetrisRenderer.ts`, `src/game/render/tileTextures.ts`, `src/ui/TileFace.tsx`
- `3d4735f1ece75726c7baf7c7632299012953042f` `docs/CURRENT_TASK.md`, `docs/DESIGN.md`
- `7ac212d4af435a9f9294ef5f32c86401bf8757f5` `src/assets/tiles/mutation.webp`, `src/design/tileArt.ts`, `src/game/render/TetrisRenderer.test.ts`, `src/game/render/TetrisRenderer.ts`, `src/game/render/tileTextures.ts`, `src/ui/TileFace.tsx`
- `3509c83144a5b168c9aecdd992b5f3567ccaed73` `docs/CURRENT_TASK.md`, `docs/DESIGN.md`
- `8b7cd0644995f50342cd0c2dbcd812b79fbbbc00` `src/assets/tiles/mutation.webp`, `src/game/render/TetrisRenderer.test.ts`, `src/game/render/TetrisRenderer.ts`
- `581a775600a262a563572038e7676befd1f1c22d` `docs/CURRENT_TASK.md`, `docs/DESIGN.md`
- `5a728c789e5c7d71f7c51b003a4fa42a6f724156` `src/assets/tiles/mutation.webp`, `src/game/render/TetrisRenderer.test.ts`, `src/game/render/TetrisRenderer.ts`

Contracts reflect the successive player decisions. The current direction
keeps the original player pieces, the shared silhouette, the rock wall and the
new clean stone faces. Each violet face is clear to the bottom with sparse
fixed glints. The latest source removes the settling layer, moving grains
and landing accent. Existing game events retain their own feedback.
Distinct UV regions follow the physical
cells. No numeric labels or props on the cells. An earned factor appears
only in feedback. Instructions and accessible copy still explain the scores.
The earlier change in AudioEngine cancels pending work on teardown.

### Commands and checks

- Ran `git status --short`, `git diff --cached --name-only`,
  `git diff --cached --check` and explicit-path staging. Used `git add -p --
  docs/CURRENT_TASK.md` only for the new task sections. Existing T27 and
  workspace-migration edits remain outside this range.
- Ran `npm.cmd run typecheck` and `npm.cmd run test --` against each
  checkpoint's direct test paths. Initial ordinary-piece and puzzle runs
  each passed 82 checks. Audio passed 45, the first atlas one, carrier
  mapping 82 and stone rendering 81. Updated UI tests to check the actual
  texture views after replacing polygon icons. UI and rendering passed
  163 checks. Later combined runs on `src/design/tileArt.test.ts`,
  `src/App.test.ts`, `src/game/render/TetrisRenderer.test.ts` and
  `src/game/render/theme.test.ts` passed 164, 165, 165, 166 and 166.
  The last check compares gravity drawing commands as time advances,
  immediately after landing and with reduced motion enabled.
- Compared previous public asset studies and local prototypes. All shipped
  textures are original ImageGen artwork. FFmpeg packed them into local
  WebP resources. The manifest records source and runtime image hashes.
- For the last source revision, ran `git diff --check 988330f3 HEAD`,
  `npm.cmd run typecheck`, `npm.cmd run test` (813 passed, 17 skipped),
  `npm.cmd run build` (647.51 kB main script, 195.45 kB gzip, Vite size
  warning) and `npm.cmd run test:release` on 4316 (12 scenes, no errors).
  Earlier builds belong to superseded artwork. Only the last source and
  its captures are represented in this evidence checkpoint.
- Used `npm.cmd run dev -- --host 127.0.0.1 --port 4314 --strictPort`,
  `npm.cmd run preview -- --port 4315 --strictPort` and
  `ego-browser nodejs`. The development view uses the project's QA hooks,
  legal moves and controlled times. The production preview uses normal
  browser input. The release smoke script has its own browser.
- Measured all 448 combinations of seven types, four rotations, four
  sizes and four drawing configurations against the ordinary
  `drawCellGroups` implementation from `bfd6f365`. Compared 42,624 draw
  operations including gradient stops. No differences. This compares draw
  calls, without claiming physical GPU pixel identity.
- Survival seed 4277990279 produced two stacked stones. Seed 2497818816
  produced all four items, the same violet J before and after landing,
  each activation and simultaneous frost, gravity and fourfold scoring.
  Retained one still per activation. The two comparison sheets use the
  game renderer outside play. All other images are from running games.
  Three mount and teardown cycles returned to a single canvas in play
  and none on returning home, with no captured exceptions or warnings.
- Checked 70 home layouts in two languages, focus and pointer changes
  in three themes and 39 settings, rules and controls layouts. No
  geometry violations. A system motion emulation attempt timed out on
  an existing profile. Cleared the emulation, used normal motion for
  the home sweep and verified the in-game switch off, on and off.
  Viewport emulation does not test physical screens or audio quality.
- This checkpoint contains only `docs/workstreams/tetris-t42-coordinator/THREAD_LOG.md`
  and `docs/evidence/t42/` with `index.html`, `verification.json` and
  every PNG in that manifest's `assets` object. Verified local links,
  checksums and the absence of animated PNGs. Viewed both gallery sizes
  in Ego Lite. All 34 images decoded and no animations were running.

No blocker. Next action is independent review of the source and its direct
evidence child. Keep all work local.
