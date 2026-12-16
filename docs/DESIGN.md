# TetraMorph — Current design contract

This document defines current product boundaries. Older proposals and rejected
iterations live in [the historical design record](archive/2026-09-22/DESIGN.md).

## Identity and visual direction

- Public name: TetraMorph. Keep the name as a single text heading.
  Use original geometric lettering on the home screen. Echo the game's
  interlocking shapes within the letters. Leave the tilted yellow
  piece in the Classic cover alone.
  Keep the title static and readable in all themes and forced colours.
  Avoid commercial trade dress.
- Present the main score or survival time without an accent bar below
  the number. Keep the dividers between supporting metrics and records.
- Three quiet colour grounds, with original graphic illustrations for the four
  game modes. Keep spatial navigation. Each entry uses only
  the selected language, without a keyboard legend. Show the focus ring without
  bleaching the artwork when a pointer moves. Keep first-entry rules separate.
  Home shortcuts and settings share preferences. Use clear grouped controls,
  labelled theme samples, and keyboard and touch targets across screen sizes.
  Sound and Reduce motion show their state with the switch alone on
  hover, click and tap, even after keyboard use. Restore the focus
  ring when the player resumes keyboard navigation.
- Keep the playfield unruled. Ordinary pieces use the original bfd6f365 colours,
  shallow facets, small corner radii, fine seams and exposed outlines in play
  and preview. Keep the open Next area.
  Survival shows a continuous stratified floor, distinct falling and settled
  stones, and pressure, impact and relief cues separate from playable blocks.
  Reveal one stable rock texture from the top as the floor changes height.
  Reuse immutable material fills across rounds. Changing rows and returning
  home must not dispose textures still held by Pixi's batch cache.
- Opening a play URL for the first time lets the player read its introduction
  before the start countdown. Confirming it retains the active route and canvas,
  including a specific Endgame puzzle. Home still opens the mode on confirmation.
  The briefing owns keyboard focus until dismissed. The underlying game's
  settings and exit actions cannot replace it or strand the ready board.
- Endgame keeps one canonical preview, with level names in a five-row Intro list.
  Easy and Hard fit their numbered grids to the remaining space. Very short
  landscape views may compact the list to a numbered row. Arrow keys follow the
  rendered columns, completed levels retain their checkmarks, and locked levels
  remain selectable for reading the prerequisite.
- Accepted site icon: ice-blue isometric cube, tilted 18 degrees, one lowest vertex;
  bright top, cobalt side, dark side, thin cold-white ridges. Dark Apple background;
  transparent SVG and 16/32/64 PNG favicons. Shared deterministic generator geometry.
- Single gameplay canvas: React owns composition/lifecycle; PixiJS owns board rendering.
- Mutation cells have square, translucent science-fiction surfaces. Represent
  freeze with fractured ice, supergravity with cut amethyst and broad
  refracting facets across each face, blast
  with a radial rupture and doubling with split light. Each piece uses four
  related faces on the ordinary bevel, outline and seam geometry. Keep their
  identity through rotation, landing and clear. Use the same art in Next
  and the interface. Keep text and pictograms off the tiles. The gravity
  material remains still with a clear base in every pose. During
  supergravity draw one falling piece with its column landing guide.
  Keep the space behind it free of afterimages. Show earned
  factors in score feedback. Use four cool stone faces with solid planes
  and natural edges, without drawn cracks. Keep the rock wall beneath them.
  Each activation originates in its actual event, with separate cues for frost,
  accelerating gravity, explosion and multiplier. Retain reduced-motion
  endpoints. Cancel pending audio work on departure.
  Presentation never changes simulation time.
- A full-board Bomb chain follows the trigger rows in both directions on
  the shared audio clock. Keep every visible piece and item face until
  the wave reaches it. A hot edge cuts through occupied cells, releasing
  fragments in their original colours. Empty rows carry only a glint at
  each wall. Fit ignition, sweep and decay in 600 ms across the different
  trigger positions. Reduced motion retains its shorter in-place fade.
  An ordinary Bomb briefly lights its affected rows and
  breaks outward from the carrier. Show the spread through staggered
  breaks in the actual tiles and bright tumbling chips. Keep the flash
  local to the source and omit traveling arcs. Pair the central flash
  with the hard-drop sine pair and a short descending answer on the
  Multiplier marimba. Use the existing line-clear sound for emphasis.
  Layer a brief percussive burst at impact. Leave the notes clearly
  audible as it falls away. Give the hit slightly more presence than
  a line clear or Multiplier at the same volume. Time the fragments
  from the centre of the trigger cells inside each visible horizontal
  band.
  Keep one attack when separated bands burst together. Let the full clear
  open deeper and rise in brightness with the shared row beats, then
  release as the light fades. Keep peaks and playback voices bounded.

## Product scope

- Classic: five fixed speed presets. Survival: atomic pressure/relief settlement.
- Mutation: freeze, supergravity, Bomb, multiplier. Endgame: 46 levels in 5/25/16 groups,
  undo, mastery progression and three verified optimal certificates.
- Deferred exact-proof work is outside release scope; never manufacture certificates.
- Core is deterministic and renderer-independent. No React, DOM, audio, storage or
  browser clock inside `src/game/core`.
- Browser-local settings/progress; no account/cloud-sync promise. Preserve unreadable
  or future-version stored data and disclose storage failures.

## Security maintenance boundary

Dependency maintenance preserves gameplay, rendering, authored evidence and saved
progress. Build tools must reject malformed indexed source-map section offsets
without unbounded work; normal source maps and the existing production build must
remain usable. Security gates retain the current high-severity failure threshold.
Historical third-party evidence is not product code: an alert against an older
blob does not prove that the current archived response still contains a secret.
Credential ownership, effective revocation and historical cleanup are separate
from a dependency fix and may not be inferred from a successful build.

## Verification and publication

Typecheck, full test suite, production build, source-bound browser evidence and
independent QA precede publication. A screenshot alone is not gameplay proof.
Check exactly one canvas, zero errors, input, responsive layout and lifecycle cleanup.
Maintain deterministic replay coverage and bounded audio/presentation behavior.

The existing Vercel `tetramorph` project is connected to `Udkam/MyWeb`, production
branch `codex/tetramorph`, with the original public domain. Its Ignored Build Step
skips other branches so other website trees do not trigger a TetraMorph build.
Vercel publishes only `dist/`. Game routes use SPA rewrites; missing static
assets must remain 404. No private work logs or development evidence in production.
Subjective player acceptance must be distinguished from automated tests.

See [release guidance](release/README.md), [project structure](PROJECT_STRUCTURE.md)
and [commit policy](COMMIT_POLICY.md) for execution details.
