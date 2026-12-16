// @ts-expect-error Vitest runs this contract test in Node while the product tsconfig omits Node globals.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const settingsCss = readFileSync('src/styles/settings.css', 'utf8');
const themesCss = readFileSync('src/styles/themes.css', 'utf8');

describe('Settings', () => {
  it('keeps three tabs above a scrollable panel and a two-action footer', () => {
    expect(settingsCss).toMatch(/\.settings-console\s*\{[^}]*grid-template-rows:\s*auto minmax\(0, 1fr\) auto;/);
    expect(settingsCss).toMatch(/\.settings-console__tabs\s*\{[^}]*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
    expect(settingsCss).toMatch(/\.settings-console__panel\s*\{[^}]*overflow-y:\s*auto;/);
    expect(settingsCss).toMatch(/\.settings-console__actions\s*\{[^}]*grid-template-columns:\s*2fr 3fr;/);
    expect(settingsCss).toContain('env(safe-area-inset-bottom)');
    expect(settingsCss).not.toMatch(/font-size:\s*(?:9|9\.5|10|11\.5)px/);
  });

  it('keeps copy in the UI face and data in the numeric face', () => {
    expect(settingsCss).toMatch(/\.settings-console__panel--rules > \.mode-rule-summary li\s*\{[^}]*font-family:\s*var\(--font-ui\)/);
    expect(settingsCss).toMatch(/\.settings-console__key-group > span\s*\{[^}]*font-family:\s*var\(--font-ui\)/);
    expect(settingsCss).toMatch(/\.settings-console__keyboard kbd\s*\{[^}]*font-family:\s*var\(--font-data\)/);
    expect(settingsCss).toMatch(/\.settings-console__controls \.audio-volume output\s*\{[^}]*font-family:\s*var\(--font-data\)/);
  });

  it('switches position and colour for both toggles and limits motion to opt-in', () => {
    expect(settingsCss).toContain('[aria-pressed="true"] > .settings-switch::before');
    expect(settingsCss).toMatch(/\.app\[data-reduced-motion="false"\] \.settings-switch::before\s*\{[^}]*transition:/);
    expect(settingsCss).toMatch(/\.settings-console :is\(button, input\):focus-visible\s*\{[^}]*outline:/);
    expect(settingsCss).toContain('.settings-console__tabs button[aria-selected="true"]::after');
    expect(settingsCss).toContain('.app[data-theme="deep-tide"] .settings-console');
    expect(themesCss).not.toContain('.settings-console__tabs');
  });

  it('keeps the hover frame on other buttons and suppresses tap highlights on the two switches', () => {
    expect(settingsCss).toMatch(/\.settings-console button:hover:not\(:disabled, \.audio-toggle, \.motion-toggle\)\s*\{[^}]*box-shadow: inset/);
    expect(settingsCss).toMatch(/\.settings-console :is\(\.audio-toggle, \.motion-toggle\)\s*\{\s*-webkit-tap-highlight-color: transparent;/);
    expect(settingsCss).toContain('.settings-console button[data-pointer-focus]:focus-visible');
  });

  it('keeps palette choices side by side and rearranges long English pace names', () => {
    expect(themesCss).toMatch(/\.visual-theme-control > div\s*\{[^}]*grid-template-columns:\s*repeat\(3,/);
    expect(themesCss).not.toMatch(/\.visual-theme-control > div\s*\{[^}]*grid-template-columns:\s*minmax/);
    expect(settingsCss).toMatch(/\[lang="en"\] \.classic-speed-control__preset:nth-last-child\(-n\+2\)\s*\{[^}]*grid-column:\s*span 3/);
    expect(settingsCss).toMatch(/\.settings-console__keyboard\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\);/);
  });
});
