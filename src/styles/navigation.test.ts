// @vitest-environment node

// @ts-expect-error Vitest reads this source contract in Node while product types omit Node globals.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const navigation = readFileSync('src/styles/navigation.css', 'utf8');
const legacy = readFileSync('src/styles.css', 'utf8');
const main = readFileSync('src/main.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');

describe('Phase 9 navigation authority', () => {
  it('loads one dedicated navigation layer after tokens and the existing mode layers', () => {
    const importPath = "./styles/navigation.css";
    expect(main.match(new RegExp(importPath.replace('.', '\\.'), 'g'))).toHaveLength(1);
    const navigationIndex = main.indexOf(importPath);
    expect(navigationIndex).toBeGreaterThan(main.indexOf("./styles/tokens.css"));
    expect(navigationIndex).toBeGreaterThan(main.indexOf("./styles/mutation-vfx.css"));
    expect(navigationIndex).toBeGreaterThan(main.indexOf("./styles/hud.css"));
  });

  it('fits a two-by-two home and uses a single row on short landscape screens', () => {
    expect(navigation).toMatch(/\.mode-gates--workbench\s*\{[^}]*grid-template-columns:\s*repeat\(2,/);
    expect(navigation).toMatch(/\.mode-gates--workbench\s*\{[^}]*grid-template-rows:\s*repeat\(2,/);
    expect(navigation).toMatch(/max-height: 520px[\s\S]*grid-template-columns:\s*repeat\(4,/);
    expect(navigation).toMatch(/\.mode-gate strong\s*\{[^}]*font-family: var\(--font-ui\);[^}]*white-space: nowrap/);
    expect(navigation).toMatch(/\.mode-gate\s*\{[^}]*min-height: 44px/);
    expect(navigation).not.toContain('font-weight 170ms');
  });

  it('centres the lettering and keeps the text heading in forced colours, without a key legend', () => {
    expect(legacy).not.toContain('.mode-home-wordmark');
    expect(navigation).toMatch(/\.mode-home-wordmark\s*\{[^}]*width: min\(100%,[^}]*margin: 0 auto;/);
    expect(navigation).toMatch(/\.mode-home-wordmark svg\s*\{ display: none; \}/);
    expect(navigation).toMatch(/@media screen and \(forced-colors: none\)\s*\{\s*\.mode-home-wordmark span[^}]*clip-path:/);
    expect(navigation).not.toContain('.mode-keys');
    expect(app).not.toContain('className="mode-keys"');
  });

  it('does not repaint a keyboard-focused cover when the pointer leaves it', () => {
    expect(app).not.toContain('mode-gate--active');
    expect(app).not.toContain('data-selection={');
    expect(app).not.toContain('onPointerEnter={() => setFocusMode');
    expect(app).toContain('data-input-modality={inputModality}');
    expect(legacy).not.toContain('.mode-gate');
    expect(navigation).not.toContain('.mode-gate--active');
    expect(navigation).toMatch(/\.mode-gate\s*\{[^}]*appearance: none;[^}]*background: var\(--cover\)/);
    expect(navigation).toMatch(/data-input-modality="keyboard"[^}]*\.mode-gate:focus-visible\s*\{\s*--feedback: 1;\s*\}/);
    expect(navigation).toMatch(/@media \(hover: hover\)\s*\{\s*\.mode-gate:hover\s*\{\s*--feedback: 1;\s*\}/);
    expect(navigation).toMatch(/data-reduced-motion="false"[^}]*\.mode-art__subject/);
  });

  it('owns one stable T37 Settled Handoff viewport with near-opaque and reduced paths', () => {
    expect(app.match(/app-route-surface/g)).toHaveLength(3);
    expect(app.match(/className="app-route-viewport"/g)).toHaveLength(1);
    expect(navigation).toContain('T37 Settled Handoff');
    expect(navigation).toMatch(/:root\s*\{[^}]*view-transition-name:\s*none;/s);
    expect(navigation).toMatch(/\.app-route-viewport\s*\{[^}]*height:\s*100dvh;[^}]*background:\s*var\(--page\);[^}]*view-transition-name:\s*app-route;/s);
    expect(navigation).toMatch(/::view-transition-old\(app-route\)\s*\{[^}]*120ms/s);
    expect(navigation).toMatch(/::view-transition-new\(app-route\)\s*\{[^}]*200ms/s);
    expect(navigation).toMatch(/data-route-direction="forward"[\s\S]*--t37-route-enter-x:\s*6px;[\s\S]*--t37-route-leave-x:\s*-2px;/);
    expect(navigation).toMatch(/data-route-direction="back"[\s\S]*--t37-route-enter-x:\s*-6px;[\s\S]*--t37-route-leave-x:\s*2px;/);
    expect(navigation).toContain('mix-blend-mode: normal');
    expect(navigation).toMatch(/::view-transition\s*\{[^}]*pointer-events:\s*none;/s);
    expect(navigation).toMatch(/::view-transition-old\(app-route\)\s*\{[^}]*z-index:\s*1;/s);
    expect(navigation).toMatch(/::view-transition-new\(app-route\)\s*\{[^}]*z-index:\s*2;/s);
    expect(navigation).toContain('.app[data-route-transition="fallback"] > .app-route-viewport');
    expect(navigation).toContain('.app[data-route-transition="reduced"] > .app-route-viewport');
    expect(navigation).toMatch(/data-route-transition="fallback"[^}]*\{[^}]*160ms/s);
    expect(navigation).toMatch(/data-route-transition="reduced"[^}]*\{[^}]*32ms/s);
    const settleKeyframes = navigation.match(/@keyframes t37-route-settle\s*\{[\s\S]*?\n\}/)?.[0] ?? '';
    expect(settleKeyframes).toContain('opacity: .985');
    expect(settleKeyframes).not.toContain('opacity: 0;');
    expect(settleKeyframes).not.toContain('scale');
    const reducedKeyframes = navigation.match(/@keyframes t37-route-reduced\s*\{[\s\S]*?\n\}/)?.[0] ?? '';
    expect(reducedKeyframes).toContain('opacity');
    expect(reducedKeyframes).not.toContain('transform');
    expect(legacy).not.toMatch(/\.play-surface\s*\{[^}]*animation:\s*surface-in/s);
    expect(navigation).not.toContain('@media (prefers-reduced-motion: reduce)');
  });

});
