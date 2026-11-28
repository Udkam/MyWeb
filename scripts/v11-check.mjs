import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const PORT = 4179;
const URL = `http://127.0.0.1:${PORT}/`;
const OUT = 'verification/v11-final';
const log = (...a) => console.log('[v11]', ...a);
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
const results = {};
try {
  await waitForServer(URL);
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  const shot = async (name) => {
    await page.screenshot({ path: `${OUT}/${name}.png` });
    log('shot', name);
  };
  const state = () => page.evaluate(() => window.__v9.state());

  await page.goto(URL);
  await page.waitForTimeout(700);

  // 1. boot
  const boot = await page.evaluate(() => ({
    frame: !!document.querySelector('.boot-frame'),
    canvasW: document.getElementById('boot-canvas').width,
    top: !!document.querySelector('.boot-top'),
    bottom: !!document.querySelector('.boot-bottom'),
    titleSize: parseFloat(getComputedStyle(document.querySelector('.boot-title')).fontSize),
    bg: getComputedStyle(document.body).backgroundColor,
  }));
  assert(!boot.frame, 'boot must not use centered black card');
  assert(boot.canvasW === 640, 'boot canvas 320@2x');
  assert(boot.top && boot.bottom, 'boot top/bottom log bars');
  assert(boot.titleSize >= 48, 'boot title large');
  assert(boot.bg === 'rgb(229, 226, 218)', `global warm bg, got ${boot.bg}`);
  await shot('01-boot-1440');
  await page.click('#btn-guide');
  await page.waitForTimeout(250);
  await shot('02-boot-rules');
  await page.click('#btn-guide');

  // 2. enter game
  await page.click('#btn-start');
  await page.waitForTimeout(800);
  const s0 = await state();
  assert(s0.rates.normal === 0.709 && s0.rates.rare === 0.21 && s0.rates.epic === 0.07, 'calibrated rates');
  assert(s0.rates.legendary === 0.01 && s0.rates.prismatic === 0.001, 'legend/prism calibrated');
  const canvasStyle = await page.evaluate(() => {
    const c = document.getElementById('machine-canvas');
    const st = getComputedStyle(c);
    const r = c.getBoundingClientRect();
    return { bw: st.borderTopWidth, br: st.borderRadius, sh: st.boxShadow, aspect: r.width / r.height };
  });
  assert(canvasStyle.bw === '0px' && canvasStyle.br === '0px' && canvasStyle.sh === 'none', 'machine canvas frameless');
  assert(Math.abs(canvasStyle.aspect - 364 / 520) < 0.02, `machine 364x520 aspect, got ${canvasStyle.aspect}`);
  const runBtns = await page.evaluate(() => document.querySelectorAll('.runmode-btn').length);
  assert(runBtns === 3, 'three run modes in topbar');
  await shot('03-prep-1440');

  // 3. run mode decoupled from rates
  await page.evaluate(() => window.__v9.setTemp(2));
  await page.waitForTimeout(250);
  const sHeat = await state();
  assert(sHeat.temp === 2, 'set heat mode');
  assert(sHeat.rates.epic === s0.rates.epic && sHeat.rates.prismatic === s0.rates.prismatic, 'run mode does not alter rates');
  await shot('04-runmode-heat');

  // 4. batch spin ×3
  await page.evaluate(() => window.__v9.setBatch(3));
  const beforeSpins = (await state()).spinCount;
  await page.evaluate(() => window.__v9.spin());
  await page.waitForTimeout(200);
  await shot('05-batch-spin-mid');
  await page.evaluate(() => window.__v9.settleNow());
  await page.waitForTimeout(400);
  const sBatch = await state();
  assert(sBatch.batch === 3, 'batch set 3');
  assert(sBatch.spinCount - beforeSpins === 3, `batch produced 3 spins, got ${sBatch.spinCount - beforeSpins}`);
  await shot('06-batch-settled');
  await page.evaluate(() => window.__v9.setBatch(1));

  // 5. system prompt chips
  await page.evaluate(() => window.__v9.offerChips());
  await page.waitForTimeout(350);
  const offer = (await state()).chipOffer;
  assert(offer && offer.length >= 1, 'chip offer exists');
  await shot('07-chip-offer');
  await page.evaluate((id) => window.__v9.chooseChip(id), offer[0]);
  await page.waitForTimeout(300);
  const sChip = await state();
  assert(sChip.chipOffer === null, 'chip offer consumed');
  assert(sChip.chips.includes(offer[0]), 'chip mounted');
  await shot('08-prompt-bar');

  // 6. ★2 fine tune
  await page.evaluate(() => window.__v9.fineTuneDemo());
  await page.waitForTimeout(350);
  const ft = await state();
  assert(ft.fineTuneUid !== null, 'fine tune pending');
  await shot('09-fine-tune');
  await page.evaluate(() => window.__v9.chooseFineTune('A'));
  await page.waitForTimeout(300);
  const sTuned = await state();
  assert(sTuned.fineTuneUid === null, 'fine tune resolved');
  assert(sTuned.units.some((u) => u.star === 2 && u.branch === 'A'), 'branch A applied');
  await shot('10-after-fine-tune');

  // 7. prismatic supreme items
  const items = await page.evaluate(() => {
    window.__v9.addItem('halting_oracle');
    window.__v9.addItem('maxwell_demon');
    window.__v9.addItem('godel_wedge');
    window.__v9.addItem('von_neumann');
    return window.__v9.state().bag;
  });
  assert(items.length >= 4, 'prismatic items in bag');
  await shot('11-prismatic-tray');

  // 8. apex summons
  await page.evaluate(() => {
    window.__v9.clearField();
    window.__v9.summonApex('rsi');
    window.__v9.summonApex('pnp');
  });
  await page.waitForTimeout(400);
  const sApex = await state();
  assert(sApex.units.some((u) => u.lineId === 'rsi'), 'RSI summoned');
  assert(sApex.units.some((u) => u.lineId === 'pnp'), 'P=NP summoned');
  await shot('12-field-apex');

  // 9. pipeline bounty + battle + 429
  await page.evaluate(() => {
    window.__v9.forceBounty('pipeline');
    const s = window.__v9.state();
    const rsi = s.units.find((u) => u.lineId === 'rsi');
    const pnp = s.units.find((u) => u.lineId === 'pnp');
    window.__v9.setPos(rsi.uid, 0.16, 0.6);
    window.__v9.setPos(pnp.uid, 0.22, 0.78);
    window.__v9.addUnit('coder', 'epic');
    const after = window.__v9.state();
    const coder = after.units.find((u) => u.lineId === 'coder' && !u.bench);
    window.__v9.setPos(coder.uid, 0.62, 0.66);
  });
  await page.waitForTimeout(200);
  const sPipe = await state();
  assert(sPipe.activeBounty === 'pipeline', 'pipeline accepted');
  assert(sPipe.pipelineReady === true, 'pipeline formation ready');
  await page.evaluate(() => window.__v9.startBattle());
  await page.evaluate(() => window.__v9.fastForward(1.2));
  await page.waitForTimeout(250);
  const sBattle = await state();
  assert(sBattle.battle && sBattle.battle.pipeline === true, 'pipeline lines active in battle');
  await shot('13-battle-pipeline');
  await page.evaluate(() => window.__v9.debugRush429());
  await page.evaluate(() => window.__v9.fastForward(0.4));
  await page.waitForTimeout(250);
  const s429 = await state();
  assert(s429.battle && s429.battle.rush429 === true, '429 surge triggered');
  await shot('14-battle-429');
  await page.evaluate(() => window.__v9.fastForward(5));
  await page.waitForTimeout(250);
  await shot('15-battle-apex-mechanics');
  if ((await state()).battle) await page.evaluate(() => window.__v9.winBattle());
  await page.waitForTimeout(1000);
  const sReport = await state();
  assert(sReport.waveReportOpen === true, 'wave report open');
  await shot('16-wave-report-bounty');
  await page.keyboard.press('Space');
  await page.waitForTimeout(400);

  // 10. surge rates arrows
  await page.evaluate(() => window.__v9.setRateBuff(3, 0.05, 0.01));
  await page.waitForTimeout(300);
  await shot('17-rate-buff-arrows');

  // 11. codex double page
  await page.evaluate(() => window.__v9.setTab('stats'));
  await page.waitForTimeout(400);
  const book = await page.evaluate(() => ({
    book: !!document.querySelector('.codex-book'),
    pages: document.querySelectorAll('.codex-page').length,
    spine: !!document.querySelector('.codex-spine'),
    groups: document.querySelectorAll('.codex-group-head').length,
    apexCards: document.querySelectorAll('.codex-card.apex').length,
    branches: document.querySelectorAll('.codex-page-right .cd-branches').length,
  }));
  assert(book.book && book.pages === 2 && book.spine, 'double-page codex');
  assert(book.groups >= 3, 'codex groups filled');
  assert(book.apexCards === 2, 'two apex cards');
  assert(book.branches >= 1, '★2 branch preview in detail');
  await shot('18-codex-units');
  await page.evaluate(() => document.querySelector('[data-cat="items"]')?.click());
  await page.waitForTimeout(300);
  await page.evaluate(() => [...document.querySelectorAll('.codex-filter')].find((b) => b.textContent === '棱彩')?.click());
  await page.waitForTimeout(300);
  await shot('19-codex-prismatic');
  await page.evaluate(() => document.querySelector('[data-cat="mobs"]')?.click());
  await page.waitForTimeout(300);
  await shot('20-codex-mobs');

  // 12. shop
  await page.evaluate(() => window.__v9.setTab('shop'));
  await page.waitForTimeout(400);
  const shop = await page.evaluate(() => ({
    cards: document.querySelectorAll('.shop-card').length,
    fns: document.querySelectorAll('.fn-card').length,
    shopTitle: document.body.innerText.includes('MCP SHOP') && document.body.innerText.includes('MCP PLUGIN SHOP'),
  }));
  assert(shop.cards === 3 && shop.fns === 2, '3 products + 2 services');
  assert(!shop.shopTitle, 'no duplicated MCP SHOP titles');
  await shot('21-shop');
  await page.evaluate(() => window.__v9.setTab('field'));

  // 13. layout & overflow
  const layout = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
    sh: document.documentElement.scrollHeight,
    ch: document.documentElement.clientHeight,
  }));
  assert(layout.sw === layout.cw && layout.sh === layout.ch, 'no page overflow at 1440x900');
  results.layout = layout;

  // 14. mobile snapshot
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);
  await shot('22-mobile-game');
  results.errors = errors;
  assert(errors.length === 0, `no runtime errors: ${errors.join(' | ')}`);
  log('ALL CHECKS PASSED', JSON.stringify(results));
} finally {
  if (browser) await browser.close();
  server.kill();
}
