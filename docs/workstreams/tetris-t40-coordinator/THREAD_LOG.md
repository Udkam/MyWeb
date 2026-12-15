# T40 · Alpine lake presentation

## 2026-12-16 · Coordinator disposition · Local acceptance

I reviewed the independent reports and `docs/workstreams/tetris-qa/THREAD_LOG.md`.
The R1 evidence commit `274bc994168e67128695a69b81e94d16ee8c96d0`
contains the exact content changes listed under T40-R1. QA recorded its
disposition in `efed21c4e537ad917ac5ecbcafec5e9c5fe81337`, changing
only its own log. The first-review keyboard issue is closed. The source at
`77191715fa146b88ea65383846a9a3b777ebfcf0` is accepted for local use.

The final coordinator checkpoint changes only this log, `docs/logs/CHANGELOG.md`
and `THIRD_PARTY_NOTICES.md`. It records local acceptance and the current
font packaging. The existing build is in `dist/`, with a separate
[offline screenshot album](../../evidence/t40/index.html). No push, deployment
or remote changes. All temporary task files were removed after hash checks.
The browser task has ended and no listeners remain on the five preview ports.
The inherited paths below remain unstaged. No follow-up action is pending.

## 2026-12-16 · T40-R1 · First-entry keyboard review

Independent review and the coordinator's localhost reproduction found that S
could displace the rules while leaving startup on hold. The previous source and
screenshots are retained in Git at their original checkpoints only. This round
is restricted to briefing ownership and its direct regression tests.

- Original evidence `da0137e40eae80aab540e0337b8f6bce23d132eb` changed
  the exact paths in the evidence section below.
- Review `3937739a968a1cee72082ddb99cab4d7007a0f83` changed only
  `docs/workstreams/tetris-qa/THREAD_LOG.md`. Changes required.
- Repair scope `d5b52f7aa465694416e27fb59d50d5e040dd94f0` changed only
  `docs/CURRENT_TASK.md` and `docs/DESIGN.md`, leaving the inherited path edit
  out of the index.
- Revised source `77191715fa146b88ea65383846a9a3b777ebfcf0` changed
  `src/App.tsx` and `src/App.test.ts`. The game surface is inert while the
  briefing owns focus. Settings and exit handlers respect that boundary.
- `npm.cmd run test -- src/App.test.ts -t "long first reading"` first reproduced
  all four failures. After the repair, typecheck and
  `npm.cmd run test -- src/App.test.ts src/game/input/InputController.test.ts`
  passed 92 tests, including confirmation and the S then Escape path.
- Ran `git diff --check bfd6f365 HEAD`, `npm.cmd run typecheck`,
  `npm.cmd run test`, `npm.cmd run build` against the revised source.
  800 passed, 17 opt-in skips. Vite built 781 modules with its existing
  size warning on `index-C3CuyBtf.js` (645.54 kB, gzip 194.24 kB).
  `npm.cmd run test:release` on 4289 passed all 12 cases, zero errors.
- Started `npm.cmd run preview -- --port 4291 --strictPort` on loopback.
  Used the same Ego Lite task for a fresh run. All four direct visits held
  a single rules dialog after S and retained focus on the confirmation button.
  Waits from navigation to the first probe ranged from 6.24 to 20.4 seconds.
  After confirming, S opened settings, Escape closed them and the same mode
  accepted a drop. The separate S then Escape case on a fresh Classic origin
  started its countdown at 3 and scored 76 points after two drops.
- Fresh production captures and measurements replace the earlier album in the
  current tree. The new release output was confined to `work/t40-release-77191715/`.
  No application state or test hooks were injected in the Ego Lite checks.
- Repeated 108 home layouts, 324 category layouts, 46 keyboard selections in
  two orientations, nine vertical moves, 68 active board layouts and 54 dialog
  layouts. Smallest measured level control was 44.2 px. Confirmed the four-move
  clear again. The new English Classic run cleared three lines in 21 pieces,
  showed 682 points at game over, then restarted at zero with one canvas.
- All 21 PNGs were recaptured after the revised build and checked against the
  [current data](../../evidence/t40/verification.json). Four had identical
  hashes to the previous images. The [local album](../../evidence/t40/index.html)
  resolved all 21 links and image dimensions at 320, 390, 760, 900 and 1440 px.
  Opening a linked image displayed its original 1280 × 720 size.
- No outstanding repair blocker. Next action is independent review of
  `bfd6f365..77191715`, particularly `3937739a..77191715` and the new evidence.
  Same inherited dirty paths as listed below. Delivery remains local.

### T40-R1 evidence paths with content changes

- `docs/evidence/t40/classic.png`
- `docs/evidence/t40/endgame-landscape.png`
- `docs/evidence/t40/endgame-mobile.png`
- `docs/evidence/t40/gallery-hard.png`
- `docs/evidence/t40/home-keys.png`
- `docs/evidence/t40/home-mist.png`
- `docs/evidence/t40/home-mobile.png`
- `docs/evidence/t40/home-night.png`
- `docs/evidence/t40/home-sun.png`
- `docs/evidence/t40/index.html`
- `docs/evidence/t40/mist-clears.png`
- `docs/evidence/t40/mist-result-mobile.png`
- `docs/evidence/t40/mutation-small.png`
- `docs/evidence/t40/settings-desktop.png`
- `docs/evidence/t40/settings.png`
- `docs/evidence/t40/sun-classic.png`
- `docs/evidence/t40/sun-settings.png`
- `docs/evidence/t40/survival.png`
- `docs/evidence/t40/verification.json`
- `docs/workstreams/tetris-t40-coordinator/THREAD_LOG.md`

## 2026-12-16 · T40-COORDINATOR-001 · Earlier candidate, superseded by T40-R1

- Coordinator is the only implementation writer on `codex/tetramorph`.
- Base `bfd6f3651f3b4f3819e7ee9edd8879c30e7986a9` already includes the local
  Embernight catalog edit. The requested delivery is strictly local. No push or deployment.
- Source candidate `f18c2dbc50db629b8e2b9f58634d5444ab533350`.
- Review the [offline album](../../evidence/t40/index.html) and the
  [browser measurements and SHA-256 list](../../evidence/t40/verification.json).
- No open implementation blocker. Next action is independent QA of the contiguous
  base-to-source range and the evidence-only commit before coordinator disposition.

### Implementation and verification

The four original vector illustrations and three locally packaged alpine landscapes
share a palette across the mode picker, gameplay and results. The lake images were
generated for this project and encoded as WebP. No packages, audio, progress formats,
scoring, levels, core simulation or game bindings changed. Font subsetting uses
the existing Noto Sans SC package, with full Simplified Chinese fallback.

- Prepared the lockfile install with `npm.cmd ci --no-audit --no-fund --prefer-offline`.
  Used Node 24.12.0, Vitest 4.1.12 and Vite 8.1.6.
- Source checkpoints used `npm.cmd run typecheck` and targeted
  `npm.cmd run test --` with the relevant theme, typography, navigation, HUD,
  settings, results, library, renderer or application tests. Four failing
  direct-entry regressions passed after deferring startup during the first reading.
- The first full smoke batch revealed a visual defect in the narrow Endgame
  queue at `2a4ac524`. A four-cell piece covered the first numeral. Reproduced
  with `npm.cmd run test -- src/styles/hud.test.ts -t "both numbers"` and
  corrected the measured preview box under the existing readability requirement.
  The final targeted run `npm.cmd run test -- src/styles/hud.test.ts src/game/render/TetrisRenderer.test.ts src/design/visualThemes.test.ts src/App.test.ts`
  passed all 165 tests. Only the fresh batch from `f18c2dbc` is retained below.
- Final candidate commands in order were `git diff --check bfd6f365 HEAD`,
  `npm.cmd run typecheck`, `npm.cmd run test`, `npm.cmd run build`.
  65 suites passed and 3 were skipped. 799 tests passed and 17 opt-in tests
  were skipped. Build succeeded with a 645.52 kB main script, 194.22 kB gzip.
  Vite still reports its size warning above 500 kB.
- Ran `npm.cmd run test:release` with the project's original Chromium harness
  on loopback port 4289. All 12 desktop, portrait and landscape cases passed.
  The stored report includes zero console/page errors. The harness checked touch,
  settings, navigation without reload, denied storage, no production QA hook,
  one gameplay canvas, and zero after exit or reloading the library.
- Ran `npm.cmd run preview -- --port 4290 --strictPort` on 127.0.0.1 and
  used `ego-browser nodejs` for the interactive evidence. Temporary scripts and
  captures were confined to `work/ego/t40-20261216-0505/`, release smoke files
  to `work/t40-release-f18c2dbc/` and `work/t40-release-2a4ac524/`. Optional
  font tooling under `work/font-tools/` was used with `scripts/subset-ui-fonts.py`.

### Observations at the source candidate

- 54 sizes per language, Chinese and English. 108 home and 324 library layout
  samples. No clipped labels or controls in these checks. Four crystal animations
  in normal motion, zero in reduced motion. Arrow keys and Enter tested on home.
- Walked all 46 levels by keyboard in English and inspected every selection at
  320 × 568 and 568 × 320. Verified nine vertical navigation cases across the
  three categories at 1366 × 768, 568 × 320 and 390 × 844. Smallest measured
  level target across the matrices was 44.2 CSS px. Level details remain available
  even when a mastery requirement disables the Start button.
- 17 viewport sizes per mode, 68 live samples. Verified 1:2 frame geometry,
  one canvas, rail bounds, no overlap with the board and separate Endgame queue
  numbers. For each first direct link, read the introduction for at least
  10 seconds from navigation before confirming. The same URL accepted play
  input after confirmation. Results and settings added 54 dialog checks.
- Used real keypresses for the existing four-drop Intro 01 route from
  `docs/workstreams/tetris-t37-endgame/fixtures/t32/endgame-levels-changed-01-03.json`.
  Remaining targets went from 24 to 17, 8, 8 and 0. Escape returned to the
  library. Reload preserved the completion mark and best of four moves.
  Classic in English recorded two lines and 20 pieces. Play again reset
  the counters and preserved a single canvas.
- Initial Chinese 500/700 font resources totalled 130,824 bytes compared with
  2,331,372 bytes for the full pair. This measures those fonts only. The complete
  fallback files are still packaged. All 21 images in the standalone local album
  decoded at their native sizes, with valid links at five viewport widths.
- Device sizes and touch are browser emulations. No physical mobile OS, external
  deployment or subjective audio evaluation was part of this local verification.

## Ordered contract and implementation paths

### `35102fc0ceecf64ee7041556ca28b9b5642fa042`

docs(t40): define the alpine lake presentation and navigation scope

- `docs/CURRENT_TASK.md`
- `docs/DESIGN.md`

### `0b3ce7798ce5da5db8a306b986e7098718be2008`

feat(theme): give each environment a local alpine lake and dim it for play

- `index.html`
- `src/assets/lake/deep-tide.webp`
- `src/assets/lake/mineral-mist.webp`
- `src/assets/lake/sunstone.webp`
- `src/design/visualThemes.test.ts`
- `src/styles/themes.css`

### `a239e786ae4f1f5924b8b7eaf7d4ccd055cfa2fa`

style(type): unify the interface in Noto Sans with a dedicated Latin wordmark weight

- `index.html`
- `src/design/tokens/tokens.test.ts`
- `src/design/tokens/typography.ts`
- `src/styles/fonts.css`
- `src/styles/tokens.css`

### `91e3bc7b23054ffa88985cd544aa675ea369506e`

feat(home): present four glass pieces with spatial navigation and theme shortcuts

- `src/App.test.ts`
- `src/App.tsx`
- `src/design/visualThemes.test.ts`
- `src/styles/navigation.css`
- `src/styles/navigation.test.ts`
- `src/styles/themes.css`
- `src/ui/ModeCrystal.tsx`

### `da1766939bdb95c0603d90b10e0df50fbee26bed`

feat(render): cache the guided well and clarify piece bevels and landing outlines

- `src/game/render/TetrisRenderer.test.ts`
- `src/game/render/TetrisRenderer.ts`
- `src/game/render/theme.test.ts`
- `src/game/render/theme.ts`

### `e431662baddaa0b790a3511e0a77190cb5f5bcac`

fix(hud): keep a 1:2 board and align mode-coloured information across viewports

- `src/App.tsx`
- `src/styles/hud.css`
- `src/styles/hud.test.ts`
- `src/styles/themes.css`

### `9163a92e5e6cc0d753218cef4516dde20654ac61`

fix(ui): fit bilingual settings and first-play rules to small screens

- `src/styles.css`
- `src/styles/settings.css`
- `src/styles/settings.test.ts`
- `src/styles/themes.css`

### `65695b21dd11e547d8d972d0902cac0335129608`

style(results): pair mode colors with legible scorecards and responsive ranks

- `src/styles/result.css`
- `src/styles/result.test.ts`

### `eef7564a8092cb714db68743744009b95011aba1`

docs(t40): record local delivery and direct-entry reading behavior

- `docs/CURRENT_TASK.md`
- `docs/DESIGN.md`

### `94b3b27983ade8c306703764e526aade584a93ba`

fix(entry): keep direct play links ready until the first briefing closes

- `src/App.test.ts`
- `src/App.tsx`

### `159588a18984578382c35c9d520d54e4d9c37742`

style(endgame): fit a single faceted puzzle preview over the lake

- `src/App.test.ts`
- `src/App.tsx`
- `src/styles/endgame-library.css`
- `src/styles/themes.css`

### `ff031dd0122030b8fe84595cbe24071d45120606`

docs(t40): define responsive level selection and visible target sizes

- `docs/CURRENT_TASK.md`
- `docs/DESIGN.md`

### `d6984e08d07b54c6f42f7667e2bd86bc4a0b41ab`

fix(endgame): fit each level list to its pane and follow its rows with the keyboard

- `src/App.test.ts`
- `src/App.tsx`
- `src/styles/endgame-library.css`
- `src/styles/endgame-library.test.ts`
- `src/styles/themes.css`

### `2a4ac5248f487445d55b93d08aae5113671be8e9`

perf(fonts): ship compact UI glyphs with full local Chinese fallback

- `public/font-licenses.txt`
- `scripts/subset-ui-fonts.py`
- `src/assets/fonts/ui-sc-400.woff2`
- `src/assets/fonts/ui-sc-500.woff2`
- `src/assets/fonts/ui-sc-600.woff2`
- `src/assets/fonts/ui-sc-700.woff2`
- `src/design/tokens/tokens.test.ts`
- `src/design/tokens/typography.ts`
- `src/styles/fonts.css`
- `src/styles/tokens.css`

### `f18c2dbc50db629b8e2b9f58634d5444ab533350`

fix(hud): reserve separate number gutters for endgame previews

- `src/styles/hud.css`
- `src/styles/hud.test.ts`

## Evidence checkpoint paths

- `docs/evidence/t40/home-night.png`
- `docs/evidence/t40/home-mist.png`
- `docs/evidence/t40/home-sun.png`
- `docs/evidence/t40/classic.png`
- `docs/evidence/t40/mist-clears.png`
- `docs/evidence/t40/sun-classic.png`
- `docs/evidence/t40/home-mobile.png`
- `docs/evidence/t40/survival.png`
- `docs/evidence/t40/mutation-small.png`
- `docs/evidence/t40/endgame-mobile.png`
- `docs/evidence/t40/gallery-completed.png`
- `docs/evidence/t40/gallery-small-en.png`
- `docs/evidence/t40/endgame-landscape.png`
- `docs/evidence/t40/home-keys.png`
- `docs/evidence/t40/gallery-hard.png`
- `docs/evidence/t40/win-mobile.png`
- `docs/evidence/t40/mist-result-mobile.png`
- `docs/evidence/t40/rules.png`
- `docs/evidence/t40/settings-desktop.png`
- `docs/evidence/t40/settings.png`
- `docs/evidence/t40/sun-settings.png`
- `docs/evidence/t40/index.html`
- `docs/evidence/t40/verification.json`
- `docs/workstreams/tetris-t40-coordinator/THREAD_LOG.md`

## Inherited changes excluded from staging

Only the T40 task paragraphs were staged in the shared current-task document.
The pre-existing path edit and all other owner changes were left in place.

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
