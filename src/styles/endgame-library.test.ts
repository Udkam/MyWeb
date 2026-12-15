// @vitest-environment node

// @ts-expect-error Vitest reads this source contract in Node while product types omit Node globals.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const gallery = readFileSync('src/styles/endgame-library.css', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const main = readFileSync('src/main.tsx', 'utf8');

describe('Phase 12 Endgame curriculum authority', () => {
  it('loads one dedicated gallery layer after navigation and before result presentation', () => {
    const importPath = "./styles/endgame-library.css";
    expect(main.match(new RegExp(importPath.replace('.', '\\.'), 'g'))).toHaveLength(1);
    expect(main.indexOf(importPath)).toBeGreaterThan(main.indexOf("./styles/navigation.css"));
    expect(main.indexOf(importPath)).toBeLessThan(main.indexOf("./styles/result.css"));
  });

  it('renders three semantic curriculum categories around one canonical preview', () => {
    expect(app).toContain("const ENDGAME_CATEGORY_IDS: readonly EndgameCategoryId[] = Object.freeze(['intro', 'easy', 'hard'])");
    expect(app).not.toContain('ENDGAME_PAGE_SIZE');
    expect(app).toContain('role="tablist"');
    expect(app).toContain('role="tabpanel"');
    expect(app).toContain('data-endgame-category={categoryId}');
    expect(app).toContain('data-endgame-category-motion={reducedMotion ? \'reduced\' : \'full\'}');
    expect(app).toContain('data-endgame-detail-motion={reducedMotion ? \'reduced\' : \'full\'}');
    expect(app).toContain('endgame-gallery__hero');
    expect(app).toContain('endgame-gallery__board');
    expect(app).toContain('endgame-gallery__title');
    expect(app).toContain('endgame-gallery__start');
    expect(app).toContain('endgame-gallery__lesson');
    expect(app).toContain('endgame-gallery__mastery');
    expect(app).toContain('endgame-gallery__requirement');
    expect(app).not.toContain('ENDGAME_TARGET_ROW_TIERS');
    expect(app).not.toContain('endgameMatrixColumnCount');
  });

  it('uses a named Intro list and fits all numeric targets to the available pane', () => {
    expect(gallery).toMatch(/\.endgame-gallery\s*\{[\s\S]*align-self:\s*stretch;[\s\S]*height:\s*100%;[\s\S]*max-height:\s*740px;/);
    expect(gallery).toMatch(/\.library-shell--gallery\s*\{[^}]*grid-template-rows:\s*44px min\(740px,\s*calc\(100dvh - 80px\)\);[^}]*align-content:\s*center;[^}]*gap:\s*16px;/s);
    expect(gallery).toMatch(/@media \(max-width:\s*479px\),\s*\(orientation:\s*portrait\)[\s\S]*\.library-shell--gallery\s*\{[^}]*calc\(100dvh - 66px\)[^}]*gap:\s*8px;/s);
    expect(gallery).toMatch(/@media [^{]*\(min-width:\s*480px\) and \(max-height:\s*620px\)[\s\S]*\.library-shell--gallery\s*\{[^}]*calc\(100dvh - 58px\)[^}]*gap:\s*4px;/s);
    expect(gallery).toMatch(/\.endgame-gallery__grid\s*\{[\s\S]*grid-template-columns:\s*repeat\(5,\s*minmax\(44px,\s*1fr\)\)/);
    expect(gallery).toMatch(/\.endgame-gallery__grid\s*\{[\s\S]*align-content:\s*center;[\s\S]*width:\s*min\(100cqw,\s*100cqh,\s*560px\)/);
    expect(gallery).toContain('container: levels / size');
    expect(gallery).toMatch(/\.endgame-gallery__grid\[data-endgame-category="intro"\]\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1fr\)/s);
    expect(app).toContain('className="endgame-gallery__name">{levelName}');
    expect(gallery).toMatch(/\.endgame-gallery__grid\[data-endgame-category="hard"\]\s*\{[^}]*repeat\(4,/s);
    expect(gallery).toMatch(/\.endgame-gallery__grid\[data-endgame-category="easy"\]\s*\{[^}]*repeat\(7,/s);
    expect(gallery).toMatch(/\.endgame-gallery__node\s*\{[\s\S]*aspect-ratio:\s*1;/);
    expect(gallery).toMatch(/\.endgame-gallery__node > button\s*\{[\s\S]*min-width:\s*44px;[\s\S]*min-height:\s*44px;/);
    expect(gallery).not.toMatch(/overflow-(?:x|y):\s*(?:auto|scroll)/);
    expect(gallery).toMatch(/\.endgame-gallery__node > button:hover\s*\{[\s\S]*transform:\s*none;/);
    expect(gallery).not.toContain('.endgame-gallery__node--selected > button::before');
  });

  it('keeps lessons and mastery compact while animating only D2B category and detail swaps', () => {
    expect(gallery).toMatch(/\.endgame-gallery__lesson\s*\{[^}]*grid-template-columns:\s*max-content minmax\(0,\s*1fr\)/s);
    expect(gallery).toMatch(/\.endgame-gallery__mastery > div\s*\{[^}]*repeat\(3,/s);
    expect(gallery).toMatch(/\.endgame-gallery__node--locked > button\s*\{[^}]*border-style:\s*dashed;/s);
    expect(gallery).toMatch(/@media \(max-width:\s*479px\),\s*\(orientation:\s*portrait\)[\s\S]*\.endgame-gallery\s*\{[\s\S]*grid-template-rows:/);
    expect(gallery).toMatch(/@container levels \(height < 232px\)\s*\{\s*\.endgame-gallery__grid\[data-endgame-category="intro"\]\s*\{[^}]*repeat\(5,/s);
    expect(gallery).toMatch(/@container levels \(height < 232px\) and \(width >= 320px\)\s*\{\s*\.endgame-gallery__grid\[data-endgame-category="easy"\]\s*\{[^}]*repeat\(7,/s);
    expect(gallery).toMatch(/@container levels \(height < 185px\)[\s\S]*\.endgame-gallery__grid\[data-endgame-category="hard"\]\s*\{[^}]*repeat\(6,/s);
    expect(gallery).toMatch(/\.endgame-gallery__grid--motion\[data-endgame-category-motion="full"\]\s*\{[^}]*120ms[^}]*180ms[^}]*120ms/s);
    expect(gallery).toMatch(/\.endgame-gallery__hero--motion\[data-endgame-detail-motion="full"\]\s*\{[^}]*120ms/s);
    expect(gallery).toMatch(/\.endgame-gallery__grid--motion\[data-endgame-category-motion="reduced"\][\s\S]*32ms[\s\S]*transform:\s*none !important/s);
    expect(gallery).toMatch(/@keyframes endgame-gallery-category-release\s*\{[\s\S]*translateY\(4px\)/s);
    expect(gallery).toMatch(/@keyframes endgame-gallery-detail-settle\s*\{[\s\S]*translateY\(3px\)/s);
  });

  it('keeps localized Endgame titles inside a complete glyph box', () => {
    expect(gallery).toMatch(/\.endgame-gallery__title\s*\{[^}]*min-block-size:\s*1\.34em;[^}]*padding-block:\s*\.06em;[^}]*overflow:\s*visible;[^}]*line-height:\s*1\.2;[^}]*text-overflow:\s*clip;/s);
    expect(gallery).not.toMatch(/\.endgame-gallery__title\s*\{[^}]*text-overflow:\s*ellipsis;/s);
  });

  it('implements independent keyboard navigation for category tabs and level grids', () => {
    expect(app).toContain('const movePageFocus');
    expect(app).toContain('const moveLevelFocus');
    expect(app).toContain('gridTemplateColumns');
    expect(app).toContain("event.key === 'ArrowLeft'");
    expect(app).toContain("event.key === 'ArrowRight'");
    expect(app).toContain("event.key === 'ArrowUp'");
    expect(app).toContain("event.key === 'ArrowDown'");
    expect(app).toContain("event.key === 'Home'");
    expect(app).toContain("event.key === 'End'");
    expect(app).toContain('onKeyDown={(event) => movePageFocus(event, index)}');
    expect(app).toContain('onKeyDown={(event) => moveLevelFocus(event, localIndex)}');
  });
});
