// @ts-expect-error Vitest runs this contract test in Node while the product tsconfig omits Node globals.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CANVAS_THEME_PALETTES,
  DEFAULT_VISUAL_THEME,
  VISUAL_THEMES,
  VISUAL_THEME_STORAGE_KEY,
  canvasThemePalette,
  parseVisualTheme,
} from './visualThemes';

const themeCss = readFileSync('src/styles/themes.css', 'utf8');

describe('visual theme contract', () => {
  it('ships exactly three named environments with a stable persisted default', () => {
    expect(VISUAL_THEMES).toEqual(['mineral-mist', 'deep-tide', 'sunstone']);
    expect(DEFAULT_VISUAL_THEME).toBe('deep-tide');
    expect(VISUAL_THEME_STORAGE_KEY).toBe('tetramorph:visual-theme:v1');
    expect(parseVisualTheme('deep-tide')).toBe('deep-tide');
    expect(parseVisualTheme('unknown')).toBe(DEFAULT_VISUAL_THEME);
    expect(parseVisualTheme(null)).toBe(DEFAULT_VISUAL_THEME);
  });

  it('gives each environment its own page, well, edge, and interaction palette', () => {
    const palettes = VISUAL_THEMES.map((theme) => canvasThemePalette(theme));
    expect(new Set(palettes.map(({ well }) => well)).size).toBe(3);
    expect(new Set(palettes.map(({ edge }) => edge)).size).toBe(3);
    expect(CANVAS_THEME_PALETTES.sunstone.well).not.toBe(CANVAS_THEME_PALETTES['deep-tide'].well);

    for (const theme of VISUAL_THEMES) {
      const start = themeCss.indexOf(`.app[data-theme="${theme}"] {`);
      expect(start, theme).toBeGreaterThanOrEqual(0);
      const block = themeCss.slice(start, themeCss.indexOf('\n}', start));
      expect(block).toContain(`--well: #${canvasThemePalette(theme).well.toString(16).padStart(6, '0')};`);
      for (const token of ['--page:', '--surface:', '--well:', '--ink:', '--line:', '--action:', '--wordmark-field:']) {
        expect(block, `${theme} ${token}`).toContain(token);
      }
    }
  });

  it('renders a keyboard-sized three-option theme control with reduced-motion-safe transitions', () => {
    expect(themeCss).toMatch(/\.visual-theme-control > div\s*\{[^}]*grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\)/s);
    expect(themeCss).toMatch(/\.visual-theme-control__option\s*\{[^}]*min-height:\s*46px;[^}]*font-size:\s*13px;/s);
    expect(themeCss).toContain('.visual-theme-control__option[aria-pressed="true"]');
    expect(themeCss).toContain('.app:not([data-reduced-motion="true"])');
  });

  it('keeps all route backgrounds plain and free of landscape images and grids', () => {
    expect(themeCss).toMatch(/\.app-route-viewport\s*\{\s*background: var\(--page\);\s*\}/);
    expect(themeCss).not.toMatch(/--landscape|url\(|repeating-.*gradient/);
    expect(themeCss).toMatch(/\.endgame-gallery__stage\s*\{\s*background: var\(--well\);\s*\}/);
  });

  it('keeps the focus treatment visible for keyboard navigation', () => {
    expect(themeCss).toMatch(/\.mode-gate:focus-visible[^}]*outline:[^}]*var\(--gate-accent\)/);
    expect(themeCss).toMatch(/data-input-modality="pointer"\] \.mode-gate:focus:not\(:hover\)/);
  });

  it('keeps the DOM-anchored Next instrument frameless in the final theme layer', () => {
    expect(themeCss).toMatch(/\.game-left-rail :is\(\.preview-rail, \.next-slot, \.next-slot__segment\)\s*\{[^}]*background:\s*transparent !important;[^}]*border:\s*0 !important;[^}]*outline:\s*0 !important;[^}]*box-shadow:\s*none !important;/s);
    expect(themeCss).toMatch(/\.game-left-rail :is\(\.preview-rail, \.next-slot\)::before,[\s\S]*content:\s*none !important;/);
  });
});
