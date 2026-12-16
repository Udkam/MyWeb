# Tetris Independent QA Log

## 2026-12-17 — T55-QA-001 · Bomb impact and level pass local review

- Reviewed `e5527dbd60b80b013943a675f3911f4fb78ad073..58b9e79fe78e15734568e849c790ac611c5bd3d4`
  and direct evidence child `7bf5061b746b8769e64255e97d0db443e46454ce`.
  QA changed only `docs/workstreams/tetris-qa/THREAD_LOG.md`.
- Listened to both comparisons, the seven cues and gameplay. The T54
  bank hash is unchanged. At fixed game volume the first 100 ms RMS
  rose 5.71 dB for blast and 5.24 dB for chain. After the 70 ms burst,
  both phrases match T54 at about 1.5× amplitude. Gameplay PCM outside
  both windows is identical. The separate cue comparison has one sample
  before the hits differing by one PCM16 unit.
- All 16 recorded cases respect the single-source limit and 0.32 raw
  ceiling. Main hits remain at 220 and 88 ms. Fallback uses the same burst.
  Reduced, half-volume, mute and cancel agree with the playback controls.
  The 576-frame clip aligns with its WAV.
- Used `git log`, `git diff`, `git diff --check`, `git show`, `ffprobe`,
  `ffmpeg` and read-only Node and Python checks. Reused Ego evidence,
  typecheck, 53 targeted and 830 full passes, 17 skips and build with
  size warning. No blocker. Keep local for player feedback. No publication.

## 2026-12-17 — T54-QA-001 · Shared Bomb instruments pass local review

- Reviewed `f3d060f30bbe4408f09f9b06b3a43c62f7909a89..edd279cccbbf620c42d40b566ff0ff5343ad62f5`
  and direct evidence child `b95369fcaad8369cab9201a1e92309bbea0e6cee`.
  QA changed only `docs/workstreams/tetris-qa/THREAD_LOG.md`.
- Listened to the seven cues, both comparisons and gameplay. Rebuilt the
  hard-drop and Multiplier notes independently. Their first 80 ms match
  the bank at 0.982 and 0.972 cosine similarity. Adding the documented
  Studio clear sample at 1.18× gives over 0.994 for each complete take.
  The fallback uses both tone recipes without the recording or added noise.
- Verified bank, source and clip hashes and all 16 recorded playback cases.
  Both normal starts remain at 220 and 88 ms within 600 ms. Reduced,
  missing, mute and cancel cases respect the single-source limit. PCM
  outside both windows matches T53 exactly. AAC aligns with the WAV.
- Used `git log`, `git diff`, `git diff --check`, `git show`, `ffprobe`,
  `ffmpeg` and read-only Node and Python checks. Reused Ego evidence,
  typecheck, 53 targeted and 830 full passes, 17 skips and build with
  size warning. No blocker. Keep local for player feedback. No publication.

## 2026-12-16 — T53-QA-001 · Clearer Bomb attacks pass local review

- Reviewed `16e641b24be5ddd71c25f203f1db75c5095c659b..5708979fa0da85546bfc06d807dfcfc20aa3cacf`
  and direct evidence child `c04f729da8fc7c58b85d08af6671375cee9dbaec`.
  QA changed only `docs/workstreams/tetris-qa/THREAD_LOG.md`.
- Heard a sharper break in both gameplay comparisons. Across the first
  20 ms after output latency, the 900 Hz to below 5 kHz energy share rose
  from 1.98% to 18.97% for the blast and 0.84% to 18.82% for the chain.
  Gains are unchanged. Both restored takes and the CC0 source match.
- Checked 16 cases including the brighter single-voice fallback, reduced
  motion, mute and cancel. Normal starts remain 220 and 88 ms. Both fit
  within 600 ms. The MP4 audio aligns with the WAV. The line cue matches
  T52 exactly. Outside the hit windows one chain sample differs by one unit.
- Used `git log`, `git diff`, `git diff --check`, `git show`, `ffprobe`,
  `ffmpeg` and read-only Node and Python checks. Reused Ego results,
  typecheck, 53 targeted and 830 full passes, 17 skips and build with
  size warning. No blocker. Keep local for player feedback. No publication.

## 2026-12-16 — T52-QA-001 · Both Bomb cues pass local mix review

- Reviewed `c7f2da5eee1e7c9d1c8366bc41109370de4b0235..66740c402044b303f6fd74bd64921c8a5230833a`
  and direct evidence child `ec5bcbd3c797a6dcc185225afd2e9bd95425da91`.
  QA changed only `docs/workstreams/tetris-qa/THREAD_LOG.md`.
- Listened to the gameplay WAV and both comparisons. The ordinary hit
  decays quickly and the chain adds a distinct rise. The bank, restored
  takes and sole CC0 Studio sample match their hashes. The fallback
  shares the rotation and drop pitches and schedules one voice.
- Checked all 16 recorded cases including missing assets, reduced motion,
  mute and cancel. Normal hits stay at 220 and 88 ms within 600 ms.
  WAV and decoded AAC align at zero shift. Compared with T50, window
  energy fell by 2.44 and 3.26 dB. The line clear is byte-identical.
  Outside the allowed windows one chain sample differs by one PCM16 unit.
- Used `git log`, `git diff --check`, `git diff`, `git show`, read-only
  Node checks, `ffprobe` and `ffmpeg`. Reused Ego results, typecheck,
  53 targeted and 830 full passes, 17 skips and build with size warning.
- No blocker. Keep local for player feedback. Publication remains paused.

## 2026-12-16 — T51-QA-001 · Ordinary Bomb fragments pass local review

- Reviewed `90a49b7f454287c62f2c83dac193b31a1430d3a3..da63de66a689858b2e9ded47444787c2512ff57c`
  and direct evidence child `ae814cbeb305ec293d6135e629a267d719f0083c`.
  QA changed only `docs/workstreams/tetris-qa/THREAD_LOG.md`.
- The traveling arcs are gone in both regular and edge captures.
  The local flash starts at 220 ms. Visible bands use saved faces and
  material colours. Intact tiles, splitting and airborne chips share
  each tile's delay while the board hold is valid. A new lock wins.
  Both ordinary captures peak at 42 reserved particle slots. Reduced
  motion has no debris. All seven sampled 600 ms chain frames match.
- The four timed replays report identical events before and after.
  The 187,200-sample PCM hash matches the T50 gameplay excerpt. The
  decoded video audio matches it at zero shift with 0.999996 cosine
  similarity. Compared three real-time frames with their silent slow
  replays. Source changes stay in the renderer and its direct tests.
- Used `git log --reverse`, `git diff`, `git diff --check`, `git show`,
  `view_image`, `ffprobe`, `ffmpeg` and read-only Node and Python checks.
  Reused browser evidence and coordinator gates. Typecheck, 97 targeted
  and 830 full tests and build passed with 17 skips and a size warning.
- No blocker. Retain the local preview for player review. No publication.

## 2026-12-16 — T50-QA-001 · Low Bomb mix passes local technical review

- Reviewed `743de1f4325e83ea5fb7b6db27cedaec3cb4f109..15ee58b95787943c1e6759cc8e360321ab8b94e6`
  and direct evidence child `41f32ee6706202744a96636333f216d08aef22cf`.
  QA changed only `docs/workstreams/tetris-qa/THREAD_LOG.md`.
- Matched the clear sample to Studio progress, the 174.61 Hz note to
  hard drop and three Kenney hashes to the local CC0 records. Restored
  both take hashes from the shipped bank. Energy below 300 Hz rose from
  34% to 87% for the blast and from 25% to 89% for the chain versus E.
- Heard all three excerpts with movement, drops, clears and subsequent
  items. Checked frames around both hits in the 9.6 s video. The source
  hits at 220/88 ms and 600 ms clear remain intact. Recorded batch drift
  was at most 2 ms. Each decoded excerpt matches the corresponding WAV
  above 0.9998 cosine similarity with zero shift. Mute and restart
  yielded silence. Reviewed reduced motion, rates and fallback.
- Used `git log --reverse`, `git diff`, `git diff --check`, `git show`,
  `git grep`, read-only Node and Python checks, `ffprobe`, `ffmpeg` and
  `view_image`. Verified five media hashes. Reused the browser records
  and reported gates, including 829 passes, 17 skips and a build warning.
- No technical blocker. Keep L local for player review. Hardware latency
  and player preference remain unverified.

## 2026-12-16 — T49-QA-001 · Cut amethyst and falling pieces pass local review

- Reviewed `b105ddc9a2acd559fa731e5bedb7113d52228274..f67cc50c56d3db3f50c934f7a7ee107ef45ab2f1`
  and direct evidence child `e5e2bfde6c7a964e22e2dd68ed04beec686b3bfc`.
  QA changed only `docs/workstreams/tetris-qa/THREAD_LOG.md`.
- Decoded both 768 × 768 atlases. All four amethyst faces changed.
  All alpha values and every pixel outside their 384 × 384 region
  match the base. The local WebP grew from 185,566 to 680,484 bytes.
  Saw distinct facets in Next, play, the locked stack and mobile view.
- The renderer drops the two airborne copies. It keeps the four-cell
  landing guide, normal hard drop and lock feedback. Verified the five
  affected pieces and the ordinary sixth. All 14,504 pixels sampled
  above the five pieces stayed below or at the brightness thresholds.
  The renderer test covers normal and reduced motion at two heights.
- Used `git log --reverse`, `git diff`, `git diff --check`, `git show`,
  `view_image` and read-only Python pixel and hash checks on both
  atlases and all 12 PNGs. Reused browser evidence and coordinator
  gates. Typecheck, 829 tests and build passed with 17 skips and a
  Vite size warning. Mobile used a simulated viewport. No blocker.
- Close T49 locally and retain the stills for review.

## 2026-12-16 — T48-QA-001 · Both selected crystal cues pass local review

- Reviewed `69d24c05ed1288547628691e8401c349a719a5eb..364ca9a1040a41cfd2a4aecefc4bbe203599cc75`
  and direct evidence child `c4fc08a550d1fed031517fe194e64b52d5c7c30c`.
  QA changed only `docs/workstreams/tetris-qa/THREAD_LOG.md`.
- Restoring the two silent leads to the local bank reproduced the exact
  E0 and E1 audition WAV hashes. Decoded the DEF segments at 3.2 and
  4.8 seconds and the final 216-frame preview. After the compressor's
  6 ms delay the captured blast and clear match the selected waveforms
  at 0.99997 and 0.99965 cosine similarity. Heard both cues.
- The original 220/88 ms hits, per-band and row accents, 600 ms clear
  and single voice are preserved. Reviewed 44.1/48 kHz, reduced motion,
  half volume, mute, cancellation and missing-sample records.
- Used `git log --reverse`, `git diff`, `git diff --check`, `git show`,
  `git ls-files --eol`, `Get-FileHash`, read-only Node calculations,
  `ffprobe`, `ffmpeg` and `view_image`. The seven media hashes match.
  The two audition JSON hashes match Windows CRLF files. Git stores LF.
- Reused coordinator gates and browser evidence. Typecheck and build
  passed, 829 tests passed, 17 skipped, with a Vite chunk warning.
  No hardware latency check. No blocker. Close T48 locally.

## 2026-12-16 — T47-R1-QA-001 · Visible band timing passes local review

- Reviewed `f8c7a2f53d4d5228ad38b7a47d3b6f70f3636cb4..399ef6abc310a2b37a0d34f62a08826158fc0df9`
  with direct evidence child `290ba802140addd2ad0fd56b5b7ebbf883433bd0`.
  Focused on the delta since `ac17595b0132ce98b09d7bc4f8100a608ec99c41`.
  QA changed only `docs/workstreams/tetris-qa/THREAD_LOG.md`.
- AudioEngine passes the blast rows. Audio and rendering now filter the
  same cells per contiguous visible band. Hidden bands add no fragments.
  At 48 kHz the edge fragment first contributes at 230.208 ms. Split
  centres 3.5 and 8.5 yield near/far onsets of 283.625/356.333 ms and
  242.854/418.938 ms. Both bands share the gain, attack and mono voice.
- Used `git log --reverse`, `git diff`, `git diff --check`, `git show`
  and read-only Node calculations. Matched the runtime and five preview
  hashes. The preview blast retains centre 7.5 and the chain path is
  unchanged. The recorded pre-bus PCM hashes agree across revisions for
  both preview events and the low chain. Reuse the T47 captures for those
  events and use `bands.json` for the corrected edge.
- Coordinator reports 77 targeted and 829 full passes, 17 skips, successful
  typecheck and build with a chunk warning. No fresh browser or hardware
  check. Close T47-QA-001 and retain the other local findings. No blocker.

## 2026-12-16 — T47-QA-001 · Fix ordinary blast timing by visible band

- Reviewed `f8c7a2f53d4d5228ad38b7a47d3b6f70f3636cb4..ecc442a0a868a784389f03b284d0489a653a772b`
  and direct evidence child `63562dec91745f84de1a213a89ca39162d041465`.
  QA changed only `docs/workstreams/tetris-qa/THREAD_LOG.md`.
- **Repair required.** `src/game/audio/bombBlockPlayback.ts:131` averages
  all trigger cells. `src/game/render/bombBlast.ts:43` computes a separate
  centre per contiguous visible band, using only cells in that band.
  In the T44 edge replay, row 30 falls outside rows 31–33. The visual
  centre is 5/6 of a cell and the audio centre is 1. In the split blast
  from `src/game/core/sprint.test.ts:503`, visual centres 3.5 and 8.5
  reach the walls at 283.6/356.3 and 242.8/418.9 ms. Sound uses centre
  6 and schedules only 294.6/342.9 ms. These are source-clock times.
- Main replay events and results match T44. The 220 ms blast, 88 ms
  sweep, 600 ms clear window, reduced chain, half volume, mute, restart
  and fallback evidence otherwise agree with the code. Mono is intentional.
- Used `git log --reverse`, `git diff --check`, `git diff`, `git show`,
  `git grep`, read-only Node calculations, `view_image`, `ffprobe` and
  `ffmpeg`. Verified five evidence hashes and the runtime clip, heard
  both cues and checked both board frames. The 432-frame video matches
  the new WAVs at the recorded offsets with correlations above 0.997.
  Reused the coordinator's browser and test records. No hardware check.
- Next, use the renderer's visible bands for fragments in the same mono
  voice. Cover the edge and split cases and return T47-R1 for local QA.

## 2026-12-16 — T46-QA-001 · Sampled Bomb cues pass local review

- Reviewed `4aa85cb25c8645569bf8701a16e631f1ded6e563..eab4d40d075e9643a4044b70e9451a01b911ab11`
  and direct evidence child `ec20051010bd8fc46088178fbeed316448048dd6`.
  QA changed only `docs/workstreams/tetris-qa/THREAD_LOG.md`.
- The catalog loads one local mix. The manifest records Listener and
  Kenney, CC0, source links, edits and hashes. Checked all four WAV
  hashes and PCM headers, the exact 480 ms join and both T44 events.
  The combined preview has a sharp attack and a deeper, longer chain tail.
- At 44.1 and 48 kHz the source hits land at 220 and 88 ms. The captured
  compressor adds about 6 ms. Each cue uses one voice. Reduced motion,
  half volume and missing-sample fallback produced bounded output.
  Mute and restart cancellation yielded silence.
- Used `git log --reverse`, `git diff`, `git diff --check`, `git show`
  and read-only Node assertions. Reviewed the coordinator's browser
  records and offline renders. Typecheck, 825 tests and build passed
  per that report, with 17 skips and a Vite chunk warning. QA did
  not repeat the gates, fetch originals or measure speaker output.
- No blocker. Close T46 locally and retain the previews without publishing.

## 2026-12-16 — T45-QA-001 · Settings switches pass local review

- Reviewed `6cbf9695c4da4caf7ef5b68922f2c761e6b23ee2..0d86b9fd4b054dfb820156725d53fc06315ed54c`
  and direct evidence child `feb23d48976be0d153c7e87a78db72a1ba36ca71`.
  QA changed only `docs/workstreams/tetris-qa/THREAD_LOG.md`.
- Sound and Reduce motion keep focus and pressed state semantics. Both
  toggled and returned to their initial states without a box on mouse
  or emulated touch. Clicking a keyboard-focused switch hid its ring.
  Shift+Tab, arrows, Space and Enter showed keyboard focus. Language
  hover and the selected theme remained visible. Escape resumed play.
- Used `git log --reverse`, `git diff`, `git diff --check` and `git show`
  to review both contracts, source, tests, coordinator log and T45
  verification JSON. Inspected all three PNGs with `view_image` and
  matched their SHA-256 hashes using `Get-FileHash`.
- Coordinator reports typecheck and build passed, 820 tests passed and
  17 skipped, with a Vite size warning. QA reused these results and the
  browser evidence. Physical touch devices remain unverified.
- No blocker. Close T45 locally and retain the evidence without publishing.

## 2026-12-16 — T44-QA-001 · Home, results and Bomb feedback pass local review

- Reviewed `3e60b0c9059186b9b6542c98e2afc1bb8a816d8c..88554286501d665869899b9eca048451957e1e2a`
  and direct evidence child `2d5614c95e5772ab1eeefe092df5e95b32a7a776`.
  Checked the nine ordered contracts and source checkpoints against the
  coordinator manifest. QA changed only `docs/workstreams/tetris-qa/THREAD_LOG.md`.
- One named heading retains a forced-colour text fallback. The blue tile
  in the o leaves the yellow T on Classic. Checked 114 layouts across three
  themes, five result views with the supporting divider and no short accent,
  and three exits with no canvas left at home.
- The ordinary blast holds the stack until impact when no later lock or
  competing cue intervenes. The live trace shows 68 cells at 217 ms and
  35 with 42 fragments at 225 ms. Normal chain timing totals 600 ms at
  every height. Tall and sparse runs match T43 inputs, triggers and results.
  The reduced tall run takes 360 ms. Live play resumed with an empty board
  and queue, then accepted left and hard drop at 5,054 → 5,092 points.
- Used `git log --reverse`, `git diff`, `git diff --check`, `git show`,
  `git cat-file --batch` and read-only Node assertions. Verified 29 asset
  hashes, 23 linked frames and all 26 still PNGs, each inspected with
  `view_image`. Both mono 48 kHz PCM previews retain leading silence.
  First nonzero samples follow 220 and 88 ms respectively, lengths are
  476 and 600 ms, and absolute peaks are about 0.0974 and 0.1600.
- Reused coordinator typecheck, 819 full passes with 17 skips, successful
  build with size warning and 12 smoke scenes without errors. QA ran no
  browser or suite. Physical devices, playback smoothness and subjective
  audio quality remain unverified. No material blocker found. Return for
  local coordinator disposition without push or deployment.

## 2026-12-16 — T43-QA-001 · Mutation chain passes local review

- Reviewed `9ae9c70502a441154b7d124f4bfce0a451a354c0..79a50991d5e4cc60b1db437516d2927fa4277b0e`
  with contract `498aa8624a06381187218106c4fcc876a8224262` and direct
  evidence child `87e5a73025f9a378d1cfb61b1856fff556a78a45`. QA changed only
  `docs/workstreams/tetris-qa/THREAD_LOG.md`.
- The chain preserves the outgoing board and rotated item faces behind
  incoming pieces. Cuts follow occupied cells outward from the full rows,
  leaving light along the walls. Reduced motion fades tiles in place.
  The ordinary blast retains its local path. Core, scoring, input, art
  and the shared renderer and audio beat plan are unchanged.
- Checked all five recorded timelines against their trigger rows. The sparse
  replay matches the baseline trigger, grid, carriers and 2,660 points in
  eight lines. Both tall-board runs finish at 3,162 points in 20 lines.
  The live two-row chain cleared the board and carriers. After the queue
  drained, left moved the T from x=3 to 2 and hard drop locked four cells,
  raising 1,750 to 1,788 points. Exit left zero canvases.
- Used `git log --reverse`, `git diff --check`, `git diff`, `git grep`,
  `git show`, `git cat-file --batch` and read-only Node assertions.
  Verified 23 PNG hashes, dimensions and static format, 22 gallery links
  and 20 frame times. Inspected all 23 PNGs with `view_image`.
- Reused recorded typecheck, 114 targeted and 816 full passes, 17 skips,
  successful build with size warning and 12 smoke scenes without errors.
  QA ran no suite or browser. Stills and emulated viewports cannot verify
  frame pacing or listening quality. No material blocker found. Return to
  the coordinator for local disposition without push or deployment.

## 2026-12-16 — T42-QA-001 · Static crystal and original pieces pass local review

- Reviewed `35cfd8a721d482c7740644d9d086f9e5e6c1ef11..5a728c789e5c7d71f7c51b003a4fa42a6f724156`
  and direct evidence child `f50c588605e6fb721e5833cee6ea49b55f974345`.
  Checked all 21 ordered contracts and source checkpoints against the
  coordinator log. QA changed only `docs/workstreams/tetris-qa/THREAD_LOG.md`.
- Four separate violet crops follow the cells. The final change removes
  settling grains, deposits and the gravity-specific landing glint. Reviewed
  all seven shapes in four orientations, the same J falling and settled,
  and the retained activation cues for all four items. The stone faces have
  no drawn cracks. The painted wall retains the shared texture and height
  transform. Ordinary bevels, seams and ghosts agree with `bfd6f365`.
  The recorded comparison found zero differences in 42,624 draw operations
  across 448 cases. GPU pixel identity remains unverified.
- Closed the T41-R1 audio finding. Pending resume, suspend and fetch work
  checks the retiring context. The direct tests cover both resume outcomes
  and preserve failure reporting for live contexts. Three recorded departures
  returned to zero canvases and diagnostics contain no exceptions.
- Used `git log --reverse`, `git diff`, `git diff --check`, `git show`,
  `git cat-file --batch`, `rg`, `Get-Content -Encoding UTF8` and read-only
  Node assertions. Verified three WebP hashes and all 34 still PNG hashes,
  dimensions, links and absence of animation chunks or gallery playback.
  Inspected 20 PNGs with `view_image`. Checked 70 home and 39 sheet layouts,
  three focus traces and the in-game reduced-motion switch.
- Reused the recorded typecheck, 813 passes with 17 skips, build with size
  warning and 12 smoke scenes without errors. QA ran no suite or browser.
  System motion emulation timed out. Physical screens and listening quality
  remain unverified. No material blocker found. Return for local coordinator
  disposition without push or deployment.

## 2026-12-16 — T41-QA-002 · R1 closes the shelf texture issue

- Reviewed `988330f3a67d8ce1bef617b7c61b83f6a780e07c..1ee0fef8e193359279062fb85a5f4893feb48e67`
  with direct evidence child `268ba2e833fb668883126f79881545a138965918`.
  Reused QA-001 at `138a16b3ac859ef0b0f48ee2f5c643dca5f770ce` for unchanged work.
  The R1 contract `bd4b97baecf652f009aed2c290b0d47d1c4920b6` precedes
  the three-path renderer repair. QA changed only this log.
- The shelf now samples the top N/20 of a single 560 × 1120 texture.
  Height changes and renderer teardown leave the shared source and fixed
  piece and frost fills intact. The new Pixi GraphicsContextSystem test
  uses a stub renderer, checks actual UVs, one paint, one binding group
  and no null resources across three rise and relief cycles and a second
  renderer. The separate fill test checks identity and stops after teardown.
- Used `git log --reverse`, `git diff`, `git diff --check`, `rg`,
  `Get-Content -Encoding UTF8`, `Get-FileHash` and `view_image`. Verified
  all four R1 PNGs and the source-bound report. Seed 1094821467 shows a
  two-rock landing and a 3 → 4 → 3 shelf. Recorded remounts alternate one
  game canvas and none at home without texture or sampler warnings.
- Reused coordinator results of 82 targeted passes, clean typecheck, 807
  full passes with 17 skips, successful build with size warning and 12
  smoke scenes. QA ran no renderer, browser, suite or build. This verdict
  closes only QA-001. The active-exit probe recorded three unhandled closed
  AudioContext rejections. Carry those separately into T42 before acceptance.

## 2026-12-16 — T41-QA-001 · Changes required for Survival shelf textures

- Reviewed `988330f3a67d8ce1bef617b7c61b83f6a780e07c..bd505517e7f96726aff423954171e311df85ce76`
  and direct evidence child `6ab9af121615fdd647320a59727d31af683def6a`.
  QA changed only `docs/workstreams/tetris-qa/THREAD_LOG.md`.
- **Required fix.** In `src/game/render/TetrisRenderer.ts:1693–1712`,
  each shelf height change destroys the previous texture source while Pixi
  can still hold its source and sampler in a cached BindGroup. Clearing the
  drawing context does not release that group. Repeated rises and reliefs
  allocate new resource IDs and leave stale bindings in the batch cache.
  In an isolated Node probe using the installed Pixi GraphicsContextSystem,
  a textured shelf and four three-layer cells produced 704 vertex coordinates
  and a non-batchable context. After confirming the binding, clearing the
  context and calling `destroy(true)` emitted both textureSource and
  textureSampler warnings and left two null resources. This reproduces the
  lifetime issue without a GPU. No frame corruption was established.
- Verified the localized home labels and absent key legend, the near-white
  baseline and the unchanged Classic fill through keyboard and pointer use
  across three themes. Checked 70 home layouts, 195 sheet layouts and 28
  retests, 68 ungridded 1:2 board layouts, four first-visit routes, 162 level
  layouts, a saved four-move clear and 54 stacked Mutation status layouts.
  Reviewed the distinct carrier emblems, frost, gravity, blast, chain, ×2 and
  ×4 cues, rock warning, fall, impact and three-to-four-row rise. Reduced
  motion was checked through renderer branches, tests and recorded settings.
  No further material issue identified.
- Used `git log --reverse`, `git diff`, `git diff --check`, `git show`,
  `git cat-file --batch`, `rg`, `Get-Content -Encoding UTF8` and read-only
  `node --input-type=commonjs -e` probes. Verified 16 ordered checkpoints,
  all 150 PNG hashes, dimensions and album references, including 98 samples
  in eight sequences. Inspected 43 images with `view_image`.
- Coordinator reports typecheck and build passed with a bundle size warning,
  805 tests passed and 17 skipped. Recorded smoke covers 12 scenes with zero
  errors. QA reused these results and emulated layouts without a new browser,
  suite or build. Next, reuse a bounded shelf texture source across row changes,
  exercise repeated 3 → 4 → 3 transitions against actual Pixi bindings and
  return the repaired source and matched evidence for independent review.

## 2026-12-16 — T40-QA-002 · R1 passes independent local review

- Reviewed `bfd6f3651f3b4f3819e7ee9edd8879c30e7986a9..77191715fa146b88ea65383846a9a3b777ebfcf0`
  and direct evidence child `274bc994168e67128695a69b81e94d16ee8c96d0`.
  Reused QA-001 for unchanged code. After `3937739a`, the contract update
  `d5b52f7a` precedes the repair in `src/App.tsx` and `src/App.test.ts`.
  QA changed only `docs/workstreams/tetris-qa/THREAD_LOG.md`.
- QA-001 is closed. The game is inert during the briefing. Both settings and
  exit actions and their window listeners respect the same guard. The four
  direct-entry tests check one startup and the original canvas. The recorded
  S probes retain one rules dialog and focus on confirmation. After confirmation
  each mode opens and dismisses settings, preserves its route and accepts play.
  Separate Classic S then Escape evidence advances from countdown 3 to 76 points.
  The retiring rules briefly remain in the DOM, inert and without a dialog role.
- Used `git log --reverse`, `git diff`, `git diff --check`, `git show`, `rg`,
  `Get-Content -Encoding UTF8` and read-only `node --input-type=commonjs -e`
  assertions to check ancestry, declared paths, modal states, layout measurements,
  album links, dimensions and SHA-256 hashes. Inspected all 21 PNGs with
  `view_image`. The 68 board samples retain 1:2 geometry, the minimum level
  target is 44.2 px and the four-move result survives reload.
- Coordinator reports 92 targeted passes, clean typecheck, 800 full passes with
  17 optional skips and a successful build with the existing size warning.
  Stored smoke evidence shows 12 scenes and zero errors. QA ran no suite, build
  or browser. Mobile checks used emulation. No open blocker.
- Next action is coordinator sign-off and local album delivery. No push or deployment.

## 2026-12-16 — T40-QA-001 · Changes required for first-entry keyboard handling

- Reviewed `bfd6f3651f3b4f3819e7ee9edd8879c30e7986a9..f18c2dbc50db629b8e2b9f58634d5444ab533350`.
  Evidence `da0137e40eae80aab540e0337b8f6bce23d132eb` is its direct child.
  QA changed only `docs/workstreams/tetris-qa/THREAD_LOG.md`.
- Blocking issue in `src/App.tsx` lines 2348–2363 and 2468–2477. On a first
  visit to `/play/classic`, press S during the rules, then Escape. The coordinator
  reproduced a board with no countdown or scoring. Source review confirms that
  settings can claim the only dialog while the runtime is ready. Closing settings
  clears the active dialog in `src/ui/ActionSheet.tsx` without restoring the briefing.
  The still-true `entryRulesOpen` suppresses startup at lines 2149 and 2163 of
  `src/App.tsx`. All four direct play modes share this path.
- Ran `git log --reverse`, `git diff`, `git diff --check`, `git show`, `rg`,
  `Get-Content -Encoding UTF8` and read-only `node --input-type=commonjs -e`
  assertions. Verified the coordinator's per-commit paths, album links and all
  21 PNG dimensions and SHA-256 hashes from Git. Inspected every PNG with
  `view_image`, including both narrow Endgame queues. Rechecked the stored
  108 home, 324 library, 92 level, nine keyboard, 68 gameplay and 54 sheet
  samples, 44.2 px minimum level target, 1:2 boards and 12 error-free smoke
  scenes. The recorded four-move clear survives reload.
- Used the coordinator's test, build and browser results. QA ran no browser,
  build or suite. Device layouts were emulated. Local review only.
- Next action is for the coordinator to keep the briefing in control of input,
  cover S and subsequent confirmation in all four direct-entry regressions,
  and submit the corrected source and fresh evidence for independent review.

## 2026-07-24 — TETRIS-T13-QA-READONLY-001 isolated reproducibility audit

REPORT TETRIS-T13-QA TETRIS-T13-QA-READONLY-001 TECHNICAL-PASS / EXTERNAL-DISPOSITION-PENDING
HEAD `6411b5efaead87c91138285305b3ce7e9c48988e`; detached clean-worktree audit only;
no product source, Puzzle definitions, queues, anchors, selector, or visuals changed.
ENVIRONMENT fresh `npm.cmd ci --no-audit --no-fund` in an exact detached candidate
worktree, then `npm.cmd run typecheck`, default `npm.cmd run test` (22 files / 138
tests), and `npm.cmd run build` (743 modules) all exited 0. A separately streamed
default test run produced first stdout at 294 ms and no stderr, so the historic
silent-start symptom is not reproducible on this candidate.
CORE schema-6 static/test review covers all 20 Puzzle IDs, two public-dispatch route
families per level, early divergence, terminal target clearance, immutable anchors,
fixed Puzzle queues, fresh random Classic/Survival bags, Survival's seven bedrock rows
and 13→6 pressure, and endless Collapse top-ten ordering.
BROWSER isolated Vite evidence at 1440×900, 390×844, 844×390, and reduced motion
records Settings, four modes, seven visible Survival bedrock rows, 13-second opening
pressure, untimed Collapse rail, all-open Puzzle selection, absent row caption and
checkmark, `B` undo, two Next pieces, one gameplay canvas, zero DOM board cells, no
overflow, zero console/page errors, and visual inspection of seven fresh frames.
RESOURCES only audit-owned port 5174 and its exact detached worktree were released;
the pre-existing VS Code listener on port 5173 was retained.
LIMITATION this isolated read-only audit was executed by the coordinator, not an
external independent reviewer. It establishes a technical PASS but must not be treated
as an independent acceptance signature.
NEXT retain the candidate and request/await external independent disposition before
formal acceptance. LOG `docs/workstreams/tetris-qa/THREAD_LOG.md` only.

Coordinator: primary task `019f4deb-7e83-7583-8cd5-8e6f075bc331`

Candidate: `b2075ba5093defee1c397b9e2b48bceaa0e92962`

## 2026-07-14 — Independent acceptance

Verdict: **ACCEPT**

- Scope was read-only against the candidate. No Temple source, evidence, or assets were
  changed; pre-existing untracked `docs/screenshots/temple/` remains outside this QA
  commit.
- Static review confirms the player-facing name is `Tetris`, remaining player copy is
  Chinese, `Hold` and `Next` each draw one piece with `Next` below `Hold`, and no
  Preferences/Seed/Patterns/manual reduced-motion/high-contrast control is exposed.
- Race gravity is a deterministic, locked-piece-count curve (`42` through `2` ticks),
  capped at two ticks; mode and piece count are included in replay/hash coverage.
- Input review and live probes confirm immediate soft drop, three-tick delay, then
  per-tick repeat, with keyboard and touch releases cancelling repetition immediately.
  Pixi presentation follows targets continuously without overshoot.
- Clean `npm.cmd ci --no-audit --no-fund`, `npm.cmd run typecheck`, full
  `npm.cmd run test` (8 files / 41 tests), and `npm.cmd run build` all passed.
- A single live Playwright evidence pass passed with zero console/page errors:
  desktop `1440 × 900 DPR1`, portrait `390 × 844 DPR3`, and landscape
  `844 × 390 DPR3` each had one canvas, zero gameplay DOM cells, a complete 1:2 board,
  and no horizontal overflow. Keyboard and touch soft-drop both moved Y `19 → 26` and
  remained at `26` after release. Race's first lock had `mode=race` and `pieceCount=1`.
  System reduced motion remained automatic; malformed local leaderboard data rendered
  zero records (fail-closed).
- `docs/qa/tetris-browser-evidence.json` was checked against all nine submitted Tetris
  PNG files; every SHA-256 matched the manifest. Visual review of desktop ready/paused,
  portrait, and landscape images confirms a board-led, measured-paper presentation and
  a clear board-local `已暂停` state without a heavy card treatment.

QA handoff: this commit adds only this workstream log and is intentionally not pushed.

## 2026-07-14 — TETRIS-QA-003 canonical Git-blob checksum review

REPORT TETRIS-QA TETRIS-QA-003 ACCEPTED
HEAD `9d704d95850ce5c04f03bbe6406bbd97873f38d9`; PARENT `b4a51c19d372d72870c416181566855c8c9dcc19`; QA_SHA pending log-only commit.
SCOPE direct delta is only `docs/qa/evidence/tetris-t2/SHA256SUMS.md` and `docs/workstreams/tetris-t2/THREAD_LOG.md`; whitespace clean, with no product/evidence JSON/PNG/package/config/Temple/root CHANGELOG delta.
CHECKSUMS manifest explicitly specifies canonical raw Git blob SHA-256 (not working-tree/checkout-filter bytes); streamed all 18 `git show` blobs under `core.autocrlf=true` and `false`: 0 mismatches.
CHECKSUMS required values matched in both runs: `browser-evidence.json=bd1bed9445d058143b9aac6c8af5f6eaccf634addb2a5f5eaf1baa1b203b6c10`; `rules-replay.json=97fafadc2c29c6161aa56a3ac21e60b2d12545def7ab5f2fec1511b2016c9194`.
REUSED GATES QA-001 clean ci/typecheck/47-test/build plus rules and visual findings; this docs-only delta ran no npm, tests, build, browser, capture, or selector probe.
BLOCKER none; QA-002 commit `eabbcb6d5746ac4c90fa82e357c82eed73d42a29` is superseded and neither integrated nor pushed.
NEXT coordinator integration/push authorization only; no production changes.
LOG `docs/workstreams/tetris-qa/THREAD_LOG.md` only.

## Recoverable status reports

REPORT TETRIS-QA TETRIS-QA-000 READY
HEAD `c13961d9a079c7d6928471b7cb32ee0700d408c0`; dirty `docs/screenshots/temple/` (pre-existing untracked, untouched).
Candidate none; evidence no QA run under the current wait instruction.
Blocker awaiting a new Tetris candidate SHA from coordinator `019f4deb-7e83-7583-8cd5-8e6f075bc331`.
Next: on candidate instruction, begin `TETRIS-QA-001`; otherwise remain idle.
Log `docs/workstreams/tetris-qa/THREAD_LOG.md`.

## 2026-07-14 — TETRIS-T3R-QA-002 replacement acceptance

REPORT TETRIS-T3R-QA TETRIS-T3R-QA-002 ACCEPTED
HEAD `a096d96056457ebd2158bb6955cf7760fc36e238`; PARENT `e96f759006a953def64ebf6cceb680272021fb8f`; QA_SHA pending log-only commit.
SCOPE direct delta is exactly `docs/workstreams/tetris-t3-rules/tests/campaign.verifier.test.ts` and `docs/workstreams/tetris-t3-rules/THREAD_LOG.md`; whitespace clean, no product/Temple/root/package delta.
FIX only the required fail-closed threshold changed: levels 4–6 now require `distinctLandingXs >= 3`; stored replay values remain `5/4/3`, with no other weakening.
DEPENDENCIES fresh detached worktree lacked `node_modules`; authorized `npm.cmd ci --no-audit --no-fund` ran once and added 105 packages.
GATES exactly one targeted `npm.cmd run test -- docs/workstreams/tetris-t3-rules/tests/campaign.verifier.test.ts` passed: 1 file / 18 tests; no full test/typecheck/build/browser/capture.
REUSED QA-001 static review for unchanged contract/levels/replays/visual handoff and the 20-line Race requirement.
D5 `e31a0b665ff0864a0af35ab05dde4072bc96bbf5` is a separate divergent design-chain QA commit; it is neither integrated nor authorized by this acceptance.
RESIDUAL this accepts design/rules evidence only and grants no production implementation authority.
NEXT coordinator integration decision only; QA does not push.
LOG `docs/workstreams/tetris-qa/THREAD_LOG.md` only.

## 2026-07-14 — TETRIS-D5-QA-002 design-only replacement acceptance

REPORT TETRIS-D5-QA TETRIS-D5-QA-002 ACCEPTED
HEAD `4e13fcc01f2fec703e66f9027d7df25847bbe235`; PARENT `f7afb0ae4bedc872db47afae380bf3e2db43bf1a`; QA_SHA pending log-only commit.
SCOPE direct 19-path correction stays under `docs/workstreams/tetris-visual-design/**`; whitespace clean, no production/root/package/Temple delta.
EVIDENCE manually reviewed all 12 recaptured PNGs; `d5-geometry-evidence.json` reports 16 cases, 0 console errors, no overflow/overlap, board ratio 2, and controls at least `52 × 48`.
VISUAL complete `Tetris` is visibly inside all desktop/portrait/landscape images; title safe top inset is 8px desktop/portrait and 4px landscape, with no giant title, stripe, dark well, card grid, modal, Hold, or 暂存.
LAYOUT all 16 cases have essential/help/control/action copy ≥12px; six representative flat level rows are scroll-reachable (including row 6), selected `关卡 3/6`, a graphical single Next only while playing, and board-contained pause.
RULES race copy is `完成 20 行`; prototype source has no stale `40 行`, Hold, or 暂存; names are explicitly representative (`示例`) rather than frozen T3R production names.
GATES no npm, product tests, build, browser, or static-verifier rerun; candidate-provided geometry and formal PNGs were independently inspected read-only.
RESIDUAL production must still bind these mock state/data contracts to real canonical state and Pixi; this acceptance grants no production authority.
NEXT coordinator may integrate design-only acceptance; no push by QA.
LOG `docs/workstreams/tetris-qa/THREAD_LOG.md` only.

## 2026-07-14 — TETRIS-T3-C1-QA independent acceptance

REPORT TETRIS-T3-C1-QA TETRIS-T3-C1-QA ACCEPTED
HEAD `8323203b92c5ca7d52d07297461062bc1dc1c0d5`; PARENT `a59d6a638e40329129c83796b6455976c6857d10`; QA_SHA pending log-only commit.
SCOPE direct candidate delta is exactly the nine authorized C1 core/runtime/test/log paths; direct ancestry and whitespace are clean, with no unrelated production or root-document delta.
RULES six compiled definitions exactly equal accepted `levels.json`; no `offset-01..03` alias remains, and `puzzleTargetLines` is only declared/null-initialized/asserted. Canonical state contains queue/index/goal/outcome/completed/unlock fields; Puzzle resolves hidden top-out, canonical empty success, budget/queue exhaustion, then next spawn, with delayed clears, inert terminal commands, and exact restart.
RULES all campaign play uses production initialization and public `dispatch`; no core filesystem, browser, Pixi, storage, or random-draw Puzzle path. The migrated verifier has no adapter state injection and treats historical adapter hashes only as static-shape evidence.
GATES fresh detached dependency install (`npm.cmd ci --no-audit --no-fund`, 105 packages) once; exactly one `npm.cmd run test` passed 11 files / 73 tests. Candidate log provenance records final `npm.cmd run typecheck` and `npm.cmd run build` as passed.
BLOCKERS none.
NEXT coordinator integration decision only; this QA acceptance does not authorize push, frontend work, or further production edits.
LOG `docs/workstreams/tetris-qa/THREAD_LOG.md` only.

## 2026-07-14 — TETRIS-T3-V1-QA-002 narrow evidence-integrity acceptance

REPORT TETRIS-T3-V1-QA TETRIS-T3-V1-QA-002 ACCEPTED
HEAD `6fb1728f6a3e9cf4398304ac9a638df2ddf4c1d7`; PARENT `3bed71f8a84e4608beae4bbaf4479cfbed4e69ed`; QA_SHA pending log-only commit.
SCOPE relative to QA-001-rejected `0a9fdd8f4466c03c3951e30d9fd426754af75e53`, the correction is exactly the two T3 `SHA256SUMS.txt` files and `tetris-t3-frontend/THREAD_LOG.md`; direct candidate scope is otherwise identical, whitespace clean, with no source/evidence JSON/PNG/package/core/Temple/root CHANGELOG correction delta.
CHECKSUMS each manifest explicitly defines SHA-256 over raw candidate Git blob bytes, not checkout-filtered worktree bytes. Streamed all 32 listed blobs through `git show` under `core.autocrlf=true` and `false`: 32/32 match and config-identical; all 30 PNG hashes are unchanged from QA-001.
CHECKSUMS browser JSON raw blob hashes match `development=ff88e171ff9dca0b47d1ab2d1d3656553e371e709c10fcc1d09ea8353f281fef` and `final=3a53f191118396a2b327aa920b70d034f6af6dce3fb006733afa6133e920baaf`.
REUSED GATES QA-001's fresh `npm.cmd ci`, typecheck, 12-file/78-test suite, build, and four-viewport browser review; this evidence-only re-review ran no npm/test/build/browser command.
BLOCKERS none.
NEXT coordinator integration/push decision only; acceptance authorizes no Temple or further Tetris scope.
LOG `docs/workstreams/tetris-qa/THREAD_LOG.md` only.
