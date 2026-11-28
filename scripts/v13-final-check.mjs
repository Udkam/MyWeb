import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const PORT = 4223;
const URL = `http://127.0.0.1:${PORT}/`;
const OUT = 'verification/v13-final';
const log = (...a) => console.log('[v13-final]', ...a);
const assert = (cond, msg) => {
  if (!cond) throw new Error(`ASSERT: ${msg}`);
};

async function waitForServer(url, timeoutMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('preview server did not start');
}

await mkdir(OUT, { recursive: true });
const server = spawn(
  process.execPath,
  ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'],
  { stdio: ['ignore', 'pipe', 'pipe'] },
);
server.stdout.on('data', () => {});
server.stderr.on('data', (d) => process.stderr.write(d));

let browser;
const errors = [];
try {
  await waitForServer(URL);
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.addInitScript(() => {
    try {
      localStorage.setItem('subagent-os.onboarding.v1', '1');
    } catch {
      /* ignore */
    }
  });
  const shot = async (name) => {
    await page.screenshot({ path: `${OUT}/${name}.png` });
    log('shot', name);
  };
  const rect = (sel) =>
    page.evaluate((s) => {
      const el = document.querySelector(s);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom };
    }, sel);

  await page.goto(URL);
  await page.click('#btn-start');
  await page.waitForTimeout(600);
  await page.evaluate(() => window.__v9.finishOnboarding());

  for (const [w, h] of [
    [1920, 1080],
    [1440, 900],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(450);
    await page.evaluate(() => window.__v9.setTab('shop'));
    await page.waitForTimeout(600);
    const sf = await rect('#stage-frame');
    const shop = await rect('.shop-right');
    const insp = await rect('#shop-inspector');
    const plugins = await rect('.shop-row-plugins');
    const tools = await rect('.shop-row-tools');
    const bubble = await rect('.whale-bubble');
    assert(shop && insp && plugins && tools && bubble, `shop elements @${w}`);
    assert(shop.right <= sf.right - 2 && shop.bottom <= sf.bottom - 2, `shop right/bottom inside stage @${w}`);
    assert(tools.bottom <= shop.bottom + 2, `tools inside shop column @${w}`);
    assert(bubble.right < shop.x, `whale bubble clear of shelves @${w}`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert(overflow <= 0, `no horizontal overflow @${w}`);
    await shot(`${w}-shop`);

    await page.evaluate(() => window.__v9.setTab('bounty'));
    await page.waitForTimeout(500);
    const cards = await page.locator('.bb-paper').count();
    assert(cards === 3, `3 bounty papers @${w}`);
    const firstCard = await rect('.bb-paper');
    assert(firstCard && firstCard.x >= sf.x && firstCard.right <= sf.right, `bounty card inside stage @${w}`);
    await shot(`${w}-bounty`);

    await page.evaluate(() => window.__v9.setTab('field'));
    await page.waitForTimeout(300);
    await page.evaluate(() => window.__v9.toggleReport());
    await page.waitForTimeout(350);
    const rail = await rect('#field-rail');
    assert(rail && rail.w <= 296 && rail.right <= sf.right + 1, `field rail fits @${w}`);
    await shot(`${w}-rail`);
    await page.evaluate(() => window.__v9.toggleReport());

    await page.evaluate(() => window.__v9.setTab('stats'));
    await page.waitForTimeout(400);
    const codexCards = await page.locator('.codex-card').count();
    assert(codexCards === 9, `codex fixed 3x3 has 9 cards @${w} (got ${codexCards})`);
    await shot(`${w}-codex`);
    await page.evaluate(() => window.__v9.setTab('field'));
  }

  assert(errors.length === 0, `page errors: ${errors.join(' | ')}`);
  log('ALL PASS');
} finally {
  if (browser) await browser.close();
  server.kill();
}
