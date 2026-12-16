# T41 · Arcade artwork and readability

## 2026-12-16 · T41-R1 · Texture lifetime review

The independent report and QA log at `138a16b3ac859ef0b0f48ee2f5c643dca5f770ce`
identified stale Pixi resource bindings. The initial evidence commit was
`6ab9af121615fdd647320a59727d31af683def6a`. The review changed only
`docs/workstreams/tetris-qa/THREAD_LOG.md`. The player has since requested
another artwork pass. This review concerns resource lifetime only.

- Scope `bd4b97baecf652f009aed2c290b0d47d1c4920b6` changed only `docs/DESIGN.md` and
  the T41-R1 hunk of `docs/CURRENT_TASK.md` using selective staging.
- Repair `1ee0fef8e193359279062fb85a5f4893feb48e67` changed
  `src/game/render/TetrisRenderer.ts`, `src/game/render/basalt.ts` and
  `src/game/render/TetrisRenderer.test.ts`. One lazy rock texture covers
  20 rows. Local UV transforms reveal the required rows. The fixed material
  fills are shared while the individual applications own their GPU uploads.
- `npm.cmd run test -- src/game/render/TetrisRenderer.test.ts -t "uses one rock texture|shares the fixed piece"`
  reproduced both issues before the repair. Typecheck and targeted renderer
  and theme tests passed 82 checks after the repair and the addition of the
  real Pixi binding check. One group, one sheet and correct sampled height
  held through three rise-and-relief cycles and remount with no null slots.
- Final `git diff --check`, `npm.cmd run typecheck`, `npm.cmd run test`
  (807 passed, 17 skipped), `npm.cmd run build` (647.11 kB main chunk,
  warning retained) and `npm.cmd run test:release` (4316, 12 scenes, no
  errors) passed. Used `npm.cmd run dev -- --host 127.0.0.1 --port 4314 --strictPort`
  with Ego Lite. Initial sandbox servers on 4314/4315 were inaccessible.
  Confirmed their PIDs and closed them before starting host-only replacements.
- This evidence checkpoint changes only this log and the following files
  under `docs/evidence/t41/r1/` — `report.json`, `qa-rock-01.png`,
  `qa-rock-13.png`, `qa-rock-rise-07.png`, `relief-10.png`.
  Live survival seed 1094821467 ran through a two-rock impact, then
  three to four to three layers without a BindGroup warning.
- A separate stress probe involving a suspended audio context, Mutation
  input and route changes reported three unhandled closed-context errors.
  The unchanged audio code needs a targeted follow-up before acceptance.
  No push or deployment. Next action is independent resource review.

## 2026-12-16 · Local candidate for independent QA

Coordinator scope on `codex/tetramorph`, based on
`988330f3a67d8ce1bef617b7c61b83f6a780e07c`.
The product source ends at `bd505517e7f96726aff423954171e311df85ce76`.
The player requested a local build and screenshots only. No push, deployment,
remote changes or imports into the personal site.

### Ordered checkpoints and exact paths

- `b137e9f4c51e46b5fda473be571f290eab3a268a` define local artwork, material and focus checks
  - `docs/CURRENT_TASK.md`
  - `docs/DESIGN.md`
- `a18558d7009c260a22cf2f23138f48c581ce615d` give pieces a rounded solid face and remove playfield grid lines
  - `src/game/render/TetrisRenderer.test.ts`
  - `src/game/render/TetrisRenderer.ts`
  - `src/game/render/theme.test.ts`
  - `src/game/render/theme.ts`
- `6c9e6b8eeba7bf48f9ec0e4720f81ac6952aa9a2` reveal consistent basalt strata and sculpt the falling stone pair
  - `src/game/render/TetrisRenderer.test.ts`
  - `src/game/render/TetrisRenderer.ts`
  - `src/game/render/basalt.ts`
- `946de6222abfe312b0d6f57b9f6d71d8310f75dd` show readable warnings and localized stone and shelf impacts
  - `src/game/render/TetrisRenderer.test.ts`
  - `src/game/render/TetrisRenderer.ts`
- `e986a44281462fbc2fe45624b7826be36d1a431e` print legible emblems on four distinct carrier materials
  - `src/design/mutationEmblems.ts`
  - `src/game/render/TetrisRenderer.test.ts`
  - `src/game/render/TetrisRenderer.ts`
  - `src/game/render/theme.test.ts`
  - `src/game/render/theme.ts`
- `4569419c92d8b5f8b761e17b89f308732b28a895` grow crystal fans and settle gravity chevrons onto the trigger cells
  - `src/game/render/TetrisRenderer.test.ts`
  - `src/game/render/TetrisRenderer.ts`
- `216d469389507dca1833c22d6d22bcf0ee0c88df` keep multiplier rewards legible over sparks and at well edges
  - `src/design/mutationTokens.ts`
  - `src/game/render/TetrisRenderer.test.ts`
  - `src/game/render/TetrisRenderer.ts`
- `cceec85b617e2afd01c9f0246bcc16e77acadb3f` shape the burst around cleared rows and bound fragment travel
  - `src/design/mutationTokens.ts`
  - `src/game/render/TetrisRenderer.test.ts`
  - `src/game/render/TetrisRenderer.ts`
- `6e9fb8b81afcf953dc6a640959cedf631d993f6e` replace scenic images with simple ink, mist and sand grounds
  - `index.html`
  - `src/assets/lake/deep-tide.webp`
  - `src/assets/lake/mineral-mist.webp`
  - `src/assets/lake/sunstone.webp`
  - `src/design/visualThemes.test.ts`
  - `src/design/visualThemes.ts`
  - `src/styles/themes.css`
- `b6c08ae50d2d9527369a83c4b062153829a1babb` eliminate stale white focus styles and show only localized entry text
  - `src/App.test.ts`
  - `src/App.tsx`
  - `src/game/render/theme.test.ts`
  - `src/styles.css`
  - `src/styles/navigation.css`
  - `src/styles/navigation.test.ts`
- `41763500a7bb09fe17a7ab3a7d9bf24795b895dc` illustrate the four game modes with responsive arcade covers
  - `src/App.test.ts`
  - `src/App.tsx`
  - `src/design/visualThemes.test.ts`
  - `src/styles/navigation.css`
  - `src/styles/navigation.test.ts`
  - `src/styles/themes.css`
  - `src/ui/ModeArt.tsx`
  - `src/ui/ModeCrystal.tsx`
- `26b3415a020cfa8066dcb4f9a88ab22d21a9bbe1` group preferences, preview palettes and keep actions in reach
  - `src/App.test.ts`
  - `src/App.tsx`
  - `src/styles.css`
  - `src/styles/settings.css`
  - `src/styles/settings.test.ts`
  - `src/styles/themes.css`
  - `src/ui/ActionSheet.tsx`
  - `src/ui/localization.ts`
- `7db4adbf9034acc2ea849ce55df7633950543aed` pair each mutation rule with its playable emblem
  - `src/App.test.ts`
  - `src/App.tsx`
  - `src/styles/settings.css`
  - `src/ui/localization.ts`
- `f85cf2c92a579d8e6a72b92bef9a10f1538ee7d3` match puzzle previews and start action to the rounded play pieces
  - `src/App.test.ts`
  - `src/App.tsx`
  - `src/styles/endgame-library.css`
  - `src/ui/localization.ts`
- `203a24632da3a932ad83f57a7dca5620b8861919` cut square shadows away from debris and light its contact edge
  - `src/game/render/TetrisRenderer.test.ts`
  - `src/game/render/TetrisRenderer.ts`
- `bd505517e7f96726aff423954171e311df85ce76` carry the item marks into active effects and separate survival units
  - `src/App.test.ts`
  - `src/App.tsx`
  - `src/styles/hud.css`
  - `src/styles/hud.test.ts`
  - `src/styles/mutation-vfx.css`
  - `src/ui/localization.ts`

### Commands and findings

- Checked the repository, branch and diff with `git status --short`,
  `git rev-parse HEAD`, `git log`, `git diff` and `git diff --check`.
  The contract added only the T41 section of the inherited task file to the
  index. Subsequent checkpoints staged exact paths with `git add --` and
  verified the cached names and whitespace before local commits.
- Ran `npm.cmd run typecheck` and targeted `npm.cmd run test --` subsets while
  editing. Direct suites included the changed tests above for the renderer,
  palettes, App, home navigation, HUD and settings.
- Ran the final gates after the last source change. `npm.cmd run typecheck`
  passed. `npm.cmd run test` passed 805 tests in 65 files with 17 skipped
  tests and 3 skipped files. `npm.cmd run build` produced `dist/`. Vite
  warned that `index-CPg1lpjm.js` was 647.85 kB, 195.98 kB gzipped.
- Ran the existing `npm.cmd run test:release` with
  `T38_PREVIEW_PORT=4313`, `T38_SMOKE_OUTPUT` resolved to
  `work/t41-release-bd505517`. All 12 scenes passed with zero reported
  browser errors. This checks the production bundle, including keyboard and
  touch, reduced motion, canvas teardown and a separate denied-storage visit.
- Ran `npm.cmd run dev -- --host 127.0.0.1 --port 4311 --strictPort`
  and `npm.cmd run preview -- --port 4312 --strictPort`. Used
  `ego-browser skill` and `ego-browser nodejs` with UTF-8 scripts under
  `work/ego/t41-20261216-0637/`. One browser task, finished with no tabs kept.
  Compact and mobile layouts were browser emulations, not physical devices.
- The old keyboard focus then pointer exit path produced an almost white fill
  before capture. On a fresh load of each new theme, the Classic fill stayed
  at RGB 127, 226, 192 through focus, hover, exit and all six pre-capture
  readings. The focus outline remains for keyboard input.
- Preview checks covered 70 home layouts, 68 running board layouts, 195
  settings/control/rules layouts and 162 catalog layouts. Text bounds and
  footer hit tests resolved the initial swatch and clipped scroll-area
  overflow readings. Each direct route kept the briefing and one canvas
  through S, then opened and dismissed settings after confirmation. Four
  placements cleared 补行. The best of four survived return and reload.
- The development QA clock advanced legal moves on seeded boards. Reviewed
  the warning, fall, debris and three-to-four-row rise, all four carriers,
  four timed activations, ×4 and chain propagation. Two languages at 27
  sizes retained all three concurrent statuses. These captures are sampled
  frames from the same source. The production bundle has no development hook.
- Verified 150 PNG dimensions and SHA-256 digests, the local album links,
  navigation and image decoding at seven viewport sizes. Stepped through 98
  time samples in eight sequences. Confirmed zoom and full-frame links match,
  and playback stops on pause or leaving the player. Settled frames repeat
  on purpose. Sample playback does not measure production performance.

### Evidence paths

This checkpoint writes only `docs/workstreams/tetris-t41-coordinator/THREAD_LOG.md`,
`docs/evidence/t41/index.html`, `docs/evidence/t41/verification.json`
and the 150 paths given by joining `docs/evidence/t41/` to every exact
`assets` key in that JSON. The [album](../../evidence/t41/index.html)
uses only relative links. The [record](../../evidence/t41/verification.json)
includes measurements, move sequences, settings retests, source and hashes.

### Inherited changes left out of the index

- `AGENTS.md`
- `README.md`
- `docs/COMMIT_POLICY.md`
- `docs/CURRENT_TASK.md`
- `docs/MYWEB-WORKSPACES.md`
- `docs/evidence/t27/capture-t27-mutation-evidence.mjs`
- `docs/evidence/t27/mutation-audit.json`
- `docs/evidence/t27/mutation-freeze-carrier-en.png`
- `docs/evidence/t27/mutation-freeze-next-en.png`
- `docs/evidence/t27/mutation-idle-en.png`
- `docs/evidence/t27/mutation-multiplier-active-en.png`
- `docs/evidence/t27/mutation-supergravity-active-en.png`
- `docs/evidence/t27/settings-en.png`
- `progress.md`
- `docs/evidence/t27-r1-followup/audit.json`
- `docs/evidence/t27-r1-followup/capture-followup.mjs`
- `docs/evidence/t27-r1-followup/settings-deep-tide.png`
- `docs/evidence/t27-r1-followup/settings-restart-countdown.png`

No open implementation blocker. Next action is independent QA of the full
candidate and evidence before local disposition.
