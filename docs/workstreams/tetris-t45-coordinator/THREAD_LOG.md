# T45 · Settings switches

## 2026-12-16 · Local candidate

- Branch `codex/tetramorph` at base `6cbf9695c4da4caf7ef5b68922f2c761e6b23ee2`.
  Remove the boxes on Sound and Reduce motion for clicks and taps.
  Preserve keyboard focus, switch behaviour and other settings controls.
- Scope `4cfc6af6` and follow-up `df67bb12` each touch `docs/DESIGN.md`
  and only the T45 section of `docs/CURRENT_TASK.md`.
- `223b45a4` changes `src/styles/settings.css` and `src/styles/settings.test.ts`.
  Reproduced a 2 px inset shadow on pointer hover, press and release.
  Excluded both switches from that shadow and cleared their tap highlight.
  The first browser pass found a separate keyboard ring could remain on
  a mouse click when the same button already had keyboard focus.
- Source `0d86b9fd4b054dfb820156725d53fc06315ed54c` changes those two CSS and test
  files plus `src/App.tsx` and `src/App.test.ts`. Keep focus in place,
  suppress that ring on pointer input, restore the keyboard path on
  blur, cancellation or keyboard activation.
- Each source passed `npm.cmd run typecheck` and
  `npm.cmd run test -- src/styles/settings.test.ts src/App.test.ts -t "Settings|settings|reduced motion"`
  (21 matching tests). Each pass ran `git diff --check 6cbf9695 HEAD`,
  typecheck, `npm.cmd run test` and `npm.cmd run build`. After the
  mixed-input correction all gates passed with 820 tests passed,
  17 skipped and a Vite size warning on the 655.07 kB main script.
- Ran `npm.cmd run dev -- --host 127.0.0.1 --port 4320 --strictPort` and
  `ego-browser nodejs` on the local Classic settings panel. At 1280 × 800
  both switches toggled twice without a frame. Shift+Tab, direction
  keys, Space and Enter kept visible keyboard focus. Clicking either
  already focused button removed the ring. The language hover and
  selected theme styles remained visible. At 390 × 844 emulated touch
  toggled both switches twice without a box. Escape resumed play with
  one canvas. No console warnings or errors in final checks.
- Evidence paths are this `docs/workstreams/tetris-t45-coordinator/THREAD_LOG.md`
  and `docs/evidence/t45/{switches.png,touch.png,keyboard-sound.png,verification.json}`.
  The two desktop pointer captures matched byte for byte and share
  one PNG. Verified states and hashes with `node --input-type=module`.

No blocker. Next step is independent review. Retain local build and
screenshots without publication.

## 2026-12-16 · Local closeout

Reviewed the independent verdict and `docs/workstreams/tetris-qa/THREAD_LOG.md`
at `66eb3b2995da538c702b918b37345af1d3178740`. QA passed for source `0d86b9fd`
and evidence `feb23d48`. Verified three screenshots against the Git
objects. Closed the task browser and local server. Removed only temporary
task captures and scripts. This checkpoint updates this log, T45 status
in `docs/CURRENT_TASK.md` and `docs/logs/CHANGELOG.md`. No blocker.
Next step is local player review. No push or deployment.
