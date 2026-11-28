import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';

const PORT = 4183;
const URL = `http://127.0.0.1:${PORT}/`;
const OUT = 'verification/v10-stage2a';

function log(...args) {
  console.log('[2a]', ...args);
}

function assert(cond, message) {
  if (!cond) throw new Error(`ASSERT: ${message}`);
}

async function waitForServer(url, timeoutMs = 20000) {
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
const report = {};
try {
  await waitForServer(URL);
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  const shot = async (name) => {
    await page.screenshot({ path: `${OUT}/${name}.png` });
    log('shot', name);
  };
  const state = () => page.evaluate(() => window.__v9.state());

  await page.goto(URL);
  await page.waitForTimeout(500);
  await page.click('#btn-start');
  await page.waitForTimeout(2400);
  await shot('01-prep-xp');
  let s = await state();
  assert(s.phase === 'prep', 'prep');
  assert(s.portalAnchor, 'portal anchor available');
  const dims = await page.evaluate(() => ({
    iw: window.innerWidth,
    ih: window.innerHeight,
    sw: document.documentElement.scrollWidth,
    sh: document.documentElement.scrollHeight,
  }));
  report.dims = dims;
  assert(dims.sw <= dims.iw && dims.sh <= dims.ih, `fullscreen no scrollbars ${JSON.stringify(dims)}`);
  assert(s.codexCategory && s.selectedCodexId, 'codex debug fields');
  const chrome = await page.evaluate(() => ({
    topbarH: Math.round(document.getElementById('topbar').getBoundingClientRect().height),
    resCount: document.querySelectorAll('#topbar .res').length,
    tooltipGone: !document.getElementById('tooltip'),
    itemTitle: document.getElementById('item-bar-wrap')?.textContent ?? '',
    benchTitle: document.getElementById('bench-wrap')?.textContent ?? '',
    waveNodes: document.querySelectorAll('#wave-progress .wp-node').length,
    bossNodes: document.querySelectorAll('#wave-progress .wp-node.boss').length,
  }));
  report.chrome = chrome;
  assert(chrome.topbarH >= 56, `topbar 58px (${chrome.topbarH})`);
  assert(chrome.resCount === 5, 'five topbar resources, no boss cell');
  assert(chrome.tooltipGone, 'legacy #tooltip removed');
  assert(chrome.itemTitle.includes('已装插件槽') && chrome.itemTitle.includes('0/8'), 'plugin dock title');
  assert(chrome.benchTitle.includes('待命替补席') && chrome.benchTitle.includes('拖到场上主力'), 'bench dock title + hint');
  assert(chrome.waveNodes === 10 && chrome.bossNodes === 2, 'wave progress 10 nodes + 2 boss nodes');

  // 温度 1.8 实时爆率
  const tempHeat = await page.evaluate(() => window.__v9.tempScreen(2));
  await page.mouse.click(tempHeat.x, tempHeat.y);
  await page.waitForTimeout(400);
  await shot('02-heat-odds');
  s = await state();
  assert(s.temp === 2, 'heat temp');

  // 池详情
  const pool = await page.evaluate(() => window.__v9.poolScreen());
  await page.mouse.click(pool.x, pool.y);
  await page.waitForTimeout(350);
  await shot('03-pool-panel');
  const poolRows = await page.evaluate(() => document.querySelectorAll('#pool-panel .pool-row').length);
  assert(poolRows === 13, `pool lists 13 symbols (${poolRows})`);
  await page.keyboard.press('Escape');

  // 拉杆召唤
  await page.evaluate(() => window.__v9.addUnit('coder', 'normal'));
  await page.waitForTimeout(250);
  const lever = await page.evaluate(() => window.__v9.leverScreen());
  await page.mouse.click(lever.x, lever.y);
  await page.waitForTimeout(600);
  await shot('04-spin-running');
  await page.waitForFunction(() => !window.__v9.state().spins, null, { timeout: 12000 });
  await page.waitForFunction(() => window.__v9.state().hidden.length === 0, null, { timeout: 8000 });
  await page.waitForTimeout(300);
  await shot('05-spin-settled');

  // 拖拽升星预览
  s = await state();
  const coders = s.units.filter((u) => !u.bench && u.lineId === 'coder');
  assert(coders.length >= 2, 'two coders for preview');
  const pa = await page.evaluate((uid) => window.__v9.unitScreen(uid), coders[0].uid);
  const pb = await page.evaluate((uid) => window.__v9.unitScreen(uid), coders[1].uid);
  await page.mouse.move(pa.x, pa.y - 28);
  await page.mouse.down();
  await page.mouse.move(pb.x, pb.y - 28, { steps: 10 });
  await page.waitForTimeout(350);
  await shot('06-merge-preview');
  s = await state();
  report.mergePreview = s.mergePreview;
  assert(s.mergePreview && s.mergePreview.kind === 'star', 'star preview visible');
  await page.mouse.up();
  await page.waitForTimeout(500);

  // 替补席与拖拽吞并
  await page.evaluate(() => {
    for (const line of ['firewall', 'regex', 'rag', 'crawler', 'daemon', 'barista', 'mcp', 'firewall']) {
      window.__v9.addUnit(line, 'rare');
    }
  });
  await page.waitForTimeout(400);
  await shot('07-bench-filled');
  s = await state();
  assert(s.bench >= 1, `bench has units (bench=${s.bench}, field=${s.pop})`);
  const benchUnit = s.units.find((u) => u.bench);
  const targetUnit = s.units.find((u) => !u.bench && u.lineId !== benchUnit.lineId) ?? s.units.find((u) => !u.bench);
  const benchPos = await page.evaluate((uid) => window.__v9.benchSlotScreen(uid), benchUnit.uid);
  const targetPos = await page.evaluate((uid) => window.__v9.unitScreen(uid), targetUnit.uid);
  await page.mouse.move(benchPos.x, benchPos.y);
  await page.mouse.down();
  await page.mouse.move(targetPos.x, targetPos.y - 28, { steps: 12 });
  await page.waitForTimeout(350);
  await shot('08-bench-merge-preview');
  s = await state();
  report.benchPreview = s.mergePreview;
  assert(s.mergePreview && s.mergePreview.kind === 'devour', 'bench devour preview');
  await page.mouse.up();
  await page.waitForTimeout(500);

  // 拖拽检视锁定
  s = await state();
  const inspectUnit = s.units.find((u) => !u.bench);
  const ip = await page.evaluate((uid) => window.__v9.unitScreen(uid), inspectUnit.uid);
  await page.mouse.click(ip.x, ip.y - 28);
  await page.waitForTimeout(250);
  await shot('09-unit-inspector-locked');
  const ins = await page.evaluate(() => {
    const node = document.getElementById('unit-inspector');
    const line = node.querySelector('.ins-sec p');
    return {
      hidden: node.hidden,
      locked: node.classList.contains('locked'),
      lineFont: line ? parseFloat(getComputedStyle(line).fontSize) : 0,
      nameFont: parseFloat(getComputedStyle(node.querySelector('.ins-name')).fontSize),
    };
  });
  report.inspector = ins;
  assert(!ins.hidden && ins.locked, 'clicked unit locks inspector');
  assert(ins.lineFont >= 14 && ins.nameFont >= 19, 'large inspector fonts');
  await page.keyboard.press('Escape');

  // 战斗 + 战报
  await page.evaluate(() => window.__v9.debugSetWave(1));
  await page.waitForTimeout(300);
  await page.click('#btn-battle');
  await page.waitForTimeout(700);
  await page.evaluate(() => window.__v9.fastForward(2.2));
  await page.waitForTimeout(300);
  await shot('10-battle-xp');
  s = await state();
  assert(s.battle && s.battle.status === 'fighting', 'battle running');
  await page.evaluate(() => window.__v9.winBattle());
  await page.waitForFunction(() => window.__v9.state().waveReportOpen, null, { timeout: 6000 });
  await page.waitForTimeout(600);
  await shot('11-wave-report');
  s = await state();
  assert(s.waveReportOpen, 'wave report open');
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  s = await state();
  assert(!s.waveReportOpen, 'Space closes wave report');
  // 悬停第 5 波节点查看随机 Boss 情报
  await page.hover('.wp-node[data-wave="5"]');
  await page.waitForTimeout(300);
  const bossIntel = await page.evaluate(() => document.getElementById('unit-inspector').textContent ?? '');
  assert(bossIntel.includes('机制'), 'boss intel shown from wave node');
  await shot('11b-boss-intel');
  await page.evaluate(() => window.__v9.hideTooltip());
  await page.waitForTimeout(150);

  // 插件铺
  await page.click('[data-tab="shop"]');
  await page.waitForTimeout(500);
  await shot('12-shop-inspector');
  const card = await page.$('.shop-card');
  if (card) {
    const box = await card.boundingBox();
    if (box) await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  }
  await page.waitForTimeout(300);
  await shot('13-shop-item-inspector');
  await page.evaluate(() => {
    window.__v9.addCurrency(2000, 100);
    window.__v9.buy(0);
  });
  await page.waitForTimeout(300);
  await page.click('[data-tab="field"]');
  await page.waitForTimeout(200);

  // 图册
  await page.click('[data-tab="stats"]');
  await page.waitForTimeout(400);
  await shot('14-codex-subagents');
  const mobTab = await page.$('.codex-tab[data-cat="mobs"]');
  if (mobTab) await mobTab.click();
  await page.waitForTimeout(300);
  await shot('15-codex-mobs');
  const lockedCard = await page.$('.codex-card.locked');
  if (lockedCard) await lockedCard.click();
  await page.waitForTimeout(300);
  await shot('16-codex-locked-detail');
  await page.click('.codex-tab[data-cat="items"]');
  await page.waitForTimeout(300);
  await shot('17-codex-items');
  const itemCount = await page.evaluate(() => document.querySelector('.codex-tab[data-cat="items"] b')?.textContent ?? '');
  assert(itemCount !== '(0/51)', `purchased item unlocks codex (${itemCount})`);
  await page.click('.codex-tab[data-cat="endings"]');
  await page.waitForTimeout(300);
  await shot('18-codex-endings');
  await page.click('.codex-tab[data-cat="data"]');
  await page.waitForTimeout(300);
  await shot('19-codex-data');
  await page.click('[data-tab="field"]');
  await page.waitForTimeout(200);

  // 第二幕 / 第三幕
  await page.evaluate(() => window.__v9.debugSetWave(6));
  await page.waitForTimeout(300);
  await page.click('#btn-battle');
  await page.waitForTimeout(600);
  await page.evaluate(() => window.__v9.fastForward(2.4));
  await page.waitForTimeout(250);
  await shot('20-act2-mac');
  await page.evaluate(() => window.__v9.winBattle());
  await page.waitForFunction(() => window.__v9.state().phase === 'prep', null, { timeout: 6000 });
  await page.waitForTimeout(400);
  assert((await state()).waveReportOpen, 'wave 6 report auto-opened');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  assert(!(await state()).waveReportOpen, 'Escape closes wave report');
  await page.evaluate(() => window.__v9.debugSetWave(10));
  await page.waitForTimeout(300);
  const bossPrep = await page.evaluate(() => {
    const btn = document.getElementById('btn-battle');
    const r = btn.getBoundingClientRect();
    const anchor = window.__v9.state().portalAnchor;
    return {
      label: btn.querySelector('.bb-main')?.textContent ?? '',
      bossClass: btn.classList.contains('boss'),
      dist: anchor ? Math.hypot(r.left + r.width / 2 - anchor.x, r.top + r.height / 2 - anchor.y) : 999,
    };
  });
  report.bossPrep = bossPrep;
  assert(bossPrep.label.includes('Boss') && bossPrep.bossClass, 'boss prep button variant');
  assert(bossPrep.dist < 8, `battle button anchored to portal (${bossPrep.dist})`);
  await shot('21a-boss-prep-button');
  await page.click('#btn-battle');
  await page.waitForTimeout(600);
  await page.evaluate(() => window.__v9.fastForward(2.2));
  await page.waitForTimeout(250);
  await shot('21-act3-bsod-boss');
  s = await state();
  report.finalBattle = s.battle;

  report.errors = errors;
  await writeFile(`${OUT}/report.json`, JSON.stringify(report, null, 2));
  assert(errors.length === 0, `no page errors: ${errors.join(' | ')}`);
  log('ALL BASIC 2A CHECKS PASSED');
} finally {
  if (browser) await browser.close();
  server.kill();
}
