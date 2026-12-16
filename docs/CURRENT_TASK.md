# Current status — TetraMorph

## T55 · Bomb attack and level · 2026-12-17

Local QA passed for source `58b9e79f` and evidence `7bf5061b`.
Review `92fa38d5` covers both Bomb sounds. The player approved
publication on 2026-12-17 after local checkpoint `a98506e6`.
All 12 release smoke scenes passed on the same build.

From `e5527dbd`, the player requested a little more explosive force
and more volume on top of the current instruments. The coordinator
owns Bomb playback and direct audio tests. Keep the T54 bank, restore
a brief impact, and balance both cues against clear and Multiplier.
Check the fallback, playback levels and surrounding cues in context.
Keep the game volume control, visuals and timing intact. Publish
via the existing `codex/tetramorph` production branch on Vercel.

## T54 · Shared game instruments · 2026-12-16

Local QA passed for source `edd279cc` and evidence `b95369fc`.
Review `35e4e2c6` covers both Bomb sounds. Publication remains paused.

From `f3d060f3`, the player wants both Bomb sounds to match the
other game cues. Use the existing drop, Multiplier and line-clear
voices with a distinct rhythm. Remove the separate noise attack.
The coordinator owns the local bank, provenance, catalog, fallback
and direct tests. Compare with action and item audio in the same mix.
Preserve visuals, timing and other sounds. Publication remains paused.

## T53 · Clearer Bomb attacks · 2026-12-16

Local QA passed for source `5708979f` and evidence `c04f729d`.
Review `ce255710` covers both Bomb sounds. Publication remains paused.

From `16e641b2`, the player finds the new sounds muffled. Give
both impacts a distinct snap and a lighter low end, preserving
the pitched character of the surrounding effects. The coordinator
owns the local Bomb bank, provenance, catalog, fallback and direct
tests. Check attack clarity in context at the existing output level.
Preserve the effects timeline, all visuals and unrelated cues.
Local comparison and review only. Publication remains paused.

## T52 · Bomb articulation · 2026-12-16

Local QA passed for source `66740c40` and evidence `ec5bcbd3`.
Review `bea56b3a` covers both Bomb sounds. Publication remains paused.

From `c7f2da5e`, the player still hears a mismatch between Bomb
and the surrounding cues. The coordinator owns the two sounds,
their local asset and provenance, the Bomb playback module,
catalog and direct tests. Match the short attacks and pitch
of the existing action and clear sounds. Check both outcomes
in real sequences with the other items, including reduced playback.
Preserve all visuals, controls, timing and other sounds. Save local
evidence in `docs/evidence/t52`. Publication remains paused.

## T51 · Ordinary Bomb rupture · 2026-12-16

Local QA passed for source `da63de66` and evidence `ae814cbe`.
Review `44f9e441` covers the ordinary burst. Publication remains paused.

From `90a49b7f`, the player paused publication and identified the
expanding fronts as the main problem. Remove both moving arcs.
Let the blast travel through the blocks themselves, with visible
chips thrown clear. The coordinator owns the ordinary Bomb pass in
`bombBlast.ts`, `TetrisRenderer.ts` and direct renderer tests.
Check a real combo and a side hit against the same inputs before
and after. Preserve the T50 sound, scoring, input, reduced motion
and 600 ms chain clear. Local review only.

## T50 · Bomb in gameplay · 2026-12-16

Local QA passed for source `15ee58b9` and evidence `41f32ee6`.
Review `aa1aaca4` covers both Bomb cues in play. No publication.

From `743de1f4`, the player found E too bright in play, ruled out
the three isolated low effects and asked for a closer match to
the other sounds. The coordinator owns the Bomb bank, provenance,
catalog, playback comments and related tests. Use a rounded low
impact, a short break and the existing clear sound. Leave air for
the other power-ups and keep movement, placement and all timing
intact. Listen in a sequence of real game events. Include a local
gameplay clip, check both outcomes, run gates and request independent
QA. Keep evidence in docs/evidence/t50 and the T50 coordinator log.
No push or deployment.

## T49 · Cut amethyst and clear falling pieces · 2026-12-16

Local QA passed for source `f67cc50c` and evidence `e5e2bfde`.
Review `34f917c1` checked the atlas, falling pieces and guide. Local only.

From b105ddc9, the coordinator owns the gravity tile and the
post-activation trail. Replace only the four purple faces in
`src/assets/tiles/mutation.webp`. Keep the atlas layout and all
other pixels. Remove the two airborne copies in TetrisRenderer and
update its direct tests. Preserve landing guides, lock, activation,
column settling, the five-piece limit and the other materials.
Verify the four cuts in Next, play and the stack. Check the fall
under gravity at normal and reduced motion. Run gates and independent
QA with local stills in docs/evidence/t49 and a T49 coordinator log.
The requested lower Bomb options are a separate audition. Stay local.

## T48 · New Bomb timbres · 2026-12-16

Local QA passed for source `364ca9a1` and evidence `c4fc08a5`.
Review `999b65c6` checked the two E takes. The player now wants deeper sounds.

The player ruled out the A/B/C set and asked for a crisper sound.
Compare D (brittle), E (ringing) and F (short punch). Use one
locally decoded asset with separate ordinary and full-clear takes.
Retain only quiet movement accents on the shared geometry and beats.
Keep the original load-failure path and one cancellable source.

From 69d24c05 the player still finds the T47 sound out of place.
The coordinator owns an audiovisual audition on identical gameplay
frames. Replace the old blast source and metallic tail. Contrast a hot
pressure wave, a rounded arcade burst and a heavy crumbling hit.
Use original and clearly reusable sounds with source records. Compare
ordinary and chain outcomes at matched levels. A quiet intake can follow
the inward light before the main impact. Keep the hits at 220 and 88 ms,
the 600 ms clear, band and row timing, cancellation, volume, reduced
motion, game rules and graphics. Only switch the local mix after the
audition. Limit product work to the Bomb sample, its license record,
catalog, playback and direct tests. Capture final playback, run gates
and request independent QA for a source candidate. Local evidence in
docs/evidence/t48 and T48 coordinator log. No push or deployment.

## T47-R1 · Separated Bomb bands · 2026-12-16

Local QA passed for source `399ef6ab` and evidence `290ba802`.
Review `b2f11a15` covers the board-timed audio and local preview. No deployment.

Independent review of 63562dec found a mismatch for off-band cells
and simultaneous distant ordinary blasts. The coordinator owns only
the ordinary audio calculation in Bomb playback, the AudioEngine event
handoff and direct tests. Use the same visible bands and per-band
centres as drawBombBlast. Keep one impact, one voice and bounded levels.
No change to the renderer, inputs, timeline, Core or chain. Recheck
final gates. Verify timing for separated, clipped and hidden bands.
Compare the actual PCM of both preview seeds before and after this
audio-only correction, retaining prior browser recordings where identical.
Log R1 checks under T47 for independent QA. No push or deployment.

## T47 · Bomb sound matched to the board · 2026-12-16

From f8c7a2f5 the Tetris coordinator owns Bomb audio and its tests.
Study how other puzzle games connect feedback to motion. Give the
ordinary burst and full clear distinct, synchronized sound envelopes.
Keep a single explosive attack, then follow the fragments and the
travelling light. Keep the licensed local clip, existing fallback,
volume, mute, cancellation, device rates and reduced motion. Preserve
the 220 ms hit and 600 ms clear, gameplay, art and other cues. Scope
is Bomb playback, its AudioEngine call site and direct tests. Run final
gates and browser checks against seeded events. Record a synchronized
local preview in docs/evidence/t47 and a coordinator log for independent
QA. No push or deployment.

## T46 · Sampled Bomb impact · 2026-12-16

Local QA passed for source `eab4d40d` and evidence `ec200510`.
Review `a822e396` covers both playback rates and cue timing. No deployment.

From 4aa85cb2 the Tetris coordinator owns the Mutation Bomb sound.
Find and audition web audio cleared for modification and redistribution.
Use a local blast with a sharp attack, low body and short debris decay.
Preserve the 220 ms impact, 600 ms normal chain window, motion preference,
volume, mute, cancellation, gameplay, artwork and other cues. Cover the
44.1 kHz playback gap found during source review as well as 48 kHz.
Limit changes to the Bomb asset, its credits and hashes, the audio catalog,
Bomb playback, AudioEngine and direct tests. Run final gates and browser
audio checks. Save local WAV previews in docs/evidence/t46 and the coordinator
log for independent QA. Keep all work local. No push or deployment.

## T45 · Settings switches · 2026-12-16

Local QA passed for source `0d86b9fd` and evidence `feb23d48`.
Review `66eb3b29` covers pointer, touch and keyboard use. No deployment.

The Tetris coordinator owns the two settings switch styles from
6cbf9695. Remove the box on mouse hover, click and touch for Sound
and Reduce motion. Preserve visible keyboard focus, target sizes,
switch state and feedback for other controls. The first browser pass
found that clicking an already keyboard-focused switch can keep its
focus ring. Limit the fix to those switches in src/App.tsx,
src/styles/settings.css and their direct tests. Check pointer,
touch and keyboard interaction in a browser, run the final gates
and record local evidence in docs/evidence/t45 and the T45 log.
Independent QA reviews the candidate. No push or deployment.

## T44 · Home lettering and results · 2026-12-16

Local QA passed for source `88554286` and static evidence `2d5614c9`.
Review `cfe9a300` covers both UI changes, Bomb timing and audio. No deployment.

The Tetris coordinator owns two local UI changes from 3e60b0c9.
Remove the small accent bar directly under the final score or time
in all layouts. Preserve the metric, supporting rule and ranking.
Give the home heading original, game-specific lettering. Integrate
the initial into the type without repeating the Classic cover. Retain
the real TetraMorph heading, language choices, cover
geometry, input, motion preferences and all scoring behaviour.
The player also requested a refined ordinary Bomb effect, a faster
full-board clear and improved sounds for both. The follow-up sets
the total normal chain time to 0.6 seconds. Preserve trigger and
scoring rules, the reduced-motion option, and one shared beat plan.
Scope is result and navigation styles, home heading and artwork,
Bomb rendering, shared timing, audio synthesis and direct tests.
Check actual single and chain activations and their sound buffers.
Check light and dark themes, short and
narrow screens and the transition from play to results and home.
Capture static browser evidence under docs/evidence/t44 and record
the T44 coordinator log. Run final gates and independent QA.
Retain the build and evidence locally. No push or deployment.

## T43 · Bomb chain clear · 2026-12-16

Local QA passed for source `79a50991` and static evidence `87e5a730`.
Review `7b0ec7b7` covers propagation and the return to play. No deployment.

The Tetris coordinator owns the local renderer change from 9ae9c705.
Redesign only the full-board Mutation chain. Keep the normal blast,
block art, simulation, input, scoring, queue and shared audio timing.
Show the original materials until the front reaches each occupied cell.
Start at the real trigger rows, break the surfaces outward in both
directions and let the remaining light travel at the sides of the well.
Preserve a stationary reduced-motion alternative. Exercise a sparse
board, two-way propagation, motion changes and the handoff to play.
Scope is src/game/render/TetrisRenderer.ts, the chain drawing helper
and their direct tests. Use the T43 coordinator log and source-bound
static PNGs in docs/evidence/t43. Run final gates and independent QA.
Leave the build and stills local. No push or deployment.

## T42 · Original piece finish and object art · 2026-12-16

Local QA passed for source `5a728c78` and static evidence `f50c5886`.
Review `45c10529` covers the T41 audio follow-up. No deployment.

The coordinator owns this local revision from 35cfd8a7 on codex/tetramorph.
Restore ordinary blocks from bfd6f365, including outlines, Next and puzzle
previews. Keep the unruled board, T41 menu, settings and input fixes. Use
original ImageGen art for all four Mutation tiles, falling rocks and wall.
Use science-fiction materials with no lettering, weights or explosive packs.
Retain score feedback and original piece geometry. Give each of the four
cells a distinct face within its material, including after rotation. Use
four static violet faces with sparse suspended glints and clear bases.
Keep the local proof gallery still, with no animated images or playback.
Keep the four rock faces free of drawn cracks and retain the wall.
Cover effects, instructions and previews. Include the audio teardown
race observed in T41-R1. Scope
covers bundled assets and provenance, renderer, UI and AudioEngine,
plus direct tests. Preserve rules, records, touch, reduced motion and the
shared Pixi resource lifetime. Compare with the original, then run final
gates, collect fresh evidence under docs/evidence/t42 and request QA.
Use the T42 coordinator log. Leave inherited work, remote and deployment
untouched. Keep the playable build and evidence local.

## T41 · Arcade artwork and readability · 2026-12-16

T41-R1 follows the independent resource review. The coordinator owns the
bounded renderer repair in `src/game/render/{TetrisRenderer.ts,basalt.ts}`
and the direct renderer tests. Fix texture replacement during shelf changes
and teardown of shared material fills without changing movement, cell shape,
art, input or rules. Check texture identity, sampling and cleanup across
heights and sessions. After the repair, run the final gates and collect
fresh source-bound browser evidence, then request independent review again.
Keep the same evidence folder and local-only delivery.

The coordinator owns implementation on `codex/tetramorph` from `988330f3`.
Replace the previous scenic backgrounds, home composition and block finish.
Keep mode labels in the selected language only, omit the home key legend and
fix the near-white tile after keyboard focus followed by pointer movement.
Prioritize Survival floor, falling rocks and impacts, and the four Mutation
materials and their activation sequences. Remove the playfield grid. Refine
settings across themes, languages and small screens. Preserve the name, icon,
rules, keys, touch controls, audio, saves, reduced motion and single canvas.
No additional dependencies. Verify the focus regression from computed styles,
rendered gameplay in motion, responsive layouts and existing release gates.
Record source-bound captures in docs/evidence/t41 and use the T41 coordinator
log in place of inherited progress.md. Independent QA reviews the candidate.
Local delivery only. No push, deployment or changes to the inherited work.

## T40 · Alpine lake visual refresh · 2026-12-16

Coordinator is the sole implementation writer on `codex/tetramorph`, base
`bfd6f365`. Scope covers home composition and navigation, bundled landscapes,
typography and three themes, gameplay presentation, library, sheets, startup and
direct tests. Preserve deterministic rules, input bindings, records, audio, existing
user changes and the accepted icon. No new dependencies. Validate both languages,
keyboard and touch, narrow and wide layouts, motion preferences, canvas lifecycle
and release gates. Independent read-only QA reviews the candidate before publication.
Use the workstream log for this task instead of the inherited dirty progress file.
Local delivery only, with verified screenshots. No push or deployment.
The first-visit direct game URL must keep its canvas and selected level while the
rules are read. Cover slow confirmation and subsequent input with regression tests.
Endgame acceptance includes visible Intro names, keyboard movement matching the
rendered columns, all 5 / 25 / 16 levels in view and 44 px targets on small screens.

T40-R1 follows independent review 3937739a. The coordinator owns a bounded
repair to first-visit modal input in src/App.tsx and src/App.test.ts.
Pressing S while reading must leave the rules available. After confirming, the
same game must start once and accept both play and settings. Repeat final
verification and replace the review evidence from the corrected source.

Updated 2026-10-18. This is the sole current task entrypoint; archived instructions
and old BLOCKED/ACTIVE labels do not authorize restarting work.

## Current delivery

- Website: https://tetramorph.vercel.app/ . Keep the existing Vercel project and domain.
- Source: https://github.com/Udkam/MyWeb/tree/codex/tetramorph . Local branch is
  `codex/tetramorph`; `origin` is `Udkam/MyWeb`, while `legacy` retains `Udkam/TetraMorph`.
- Canonical local source: `E:\Proj\Active\MyWeb\TetraMorph`. The complete accepted
  1,908-commit history through `96057f1b` is preserved. Other websites occupy separate
  branches; their product trees are not merged into this game.
- Vercel project `tetramorph` is connected to `Udkam/MyWeb`, with production branch
  `codex/tetramorph`. Migration commit `ac7afcea` is Ready/current; the public homepage,
  `/play` and `/endgames` return 200, with Classic and Endgame verified in the UI.
- Vercel uses the existing Node 24/Vite/root/`dist` configuration. Its custom Ignored
  Build Step is `test "$VERCEL_GIT_COMMIT_REF" != "codex/tetramorph"`; exit 0 skips
  other branches and exit 1 builds this branch.
- The former `Udkam/TetraMorph` repository is archived read-only and retained as
  `legacy`; no history or inherited local material was deleted.
- User accepted the ice-blue, 18-degree tilted isometric cube icon. Geometry
  source `993b9942`; typecheck/build, 789 tests, 12 browser scenes and independent QA pass.
- Documentation is organized; historical content is retained, not deleted. Old local
  output, Playwright logs and inactive Serena files are under `.local/archive/`.
- No custom-domain purchase or DNS change is authorized by the current request.

## Authorized security maintenance — 2026-10-18

- Coordinator-authorized slice `myweb-security-alerts-20261018`, base
  `08c077ba13f0cd8a1728d52e0ca87012ed635fb7`; one writer, no gameplay changes.
- Exact implementation scope: only `package-lock.json` may move the existing
  `source-map-js` transitive lock from 1.2.1 to the advisory-fixed 1.2.2. Preserve
  the existing high-severity audit gate and all direct dependency ranges.
- GitHub secret-scanning alert 1 remains open with validity unknown. The reported
  historical HTML blob differs from HEAD; the current file has zero standard or
  encoded `sk.` prefixes. Do not alter it speculatively or read/export the old value.
  No credential revocation, rotation, alert resolution or history rewriting is authorized.
- Contract paths: this file and `docs/DESIGN.md`. Final verification facts belong in
  `docs/logs/CHANGELOG.md`. The 13 inherited modified/untracked files must retain
  their pre-slice SHA-256 hashes and remain unstaged.
- Required gates: focused source-map rejection/control, clean-lock installation,
  `npm audit --audit-level=high --registry=https://registry.npmjs.org`, typecheck,
  full test suite, production build and existing 12-scene release smoke. Inspect
  independent read-only review, current branch CI and Vercel status before reporting.
- Separate contract, dependency and final verification checkpoints; the coordinator
  explicitly authorizes this worker to push only this accepted linear chain.
- Source candidate `8034ff9c` locks source-map-js to 1.2.2. Clean `npm ci`, audit
  (zero vulnerabilities), typecheck, 789 tests (17 pre-existing optional skips),
  production build and all 12 release-smoke scenes pass with zero browser errors.
  A normal map resolves correctly; six malformed/oversized/nested offset classes
  are rejected. Independent read-only candidate review found no actionable issue.
- The current archived HTML is unchanged: zero standard/encoded secret-token
  candidates, current blob `c7f492a6` differs from alert commit blob `826d4505`.
  The historical alert remains open, validity unknown; no revocation is implied.
- All 13 inherited file hashes are unchanged and remain unstaged. Remote CI and
  deployment are verified separately in the task report, not inferred from local gates.

## Preserved boundaries

- T37 exact proof searches remain explicitly deferred. Keep only verified certificates.
- User selected the icon and directed release; do not infer renewed audio acceptance.
- Inherited T27 evidence, T27 follow-up directory and root `progress.md` are uncommitted
  user-owned material. Do not stage, move or delete them as part of housekeeping.
- Preserve `docs/workstreams/**/fixtures`, existing evidence paths and their consumers.
- Follow [commit policy](COMMIT_POLICY.md) and [design contract](DESIGN.md).

## Navigation

- [Documentation index](README.md)
- [Current release / deployment](release/README.md)
- [Publication record](agent-runs/t39-publication/STATE.md)
- [Independent QA](agent-runs/t39-publication/QA.md)
- [Previous accumulated task record](archive/2026-09-22/CURRENT_TASK.md)

Repository migration changes documentation and Git metadata only. Preserve the
inherited T27/progress files byte-for-byte and keep them unstaged. Release gates for
future gameplay changes remain unchanged; source movement does not authorize new
features, broad cleanup, or deletion of the previous GitHub repository.
