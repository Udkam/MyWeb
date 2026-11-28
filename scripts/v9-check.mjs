import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';

const PORT = 4179;
const URL = `http://127.0.0.1:${PORT}/`;
const OUT = 'verification/v9-stage1';

function log(...args) {
  console.log('[v9]', ...args);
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
  const hideTip = () => page.evaluate(() => window.__v9.hideTooltip());

  await page.goto(URL);
  await page.waitForTimeout(700);
  await shot('01-boot');

  await page.click('#btn-start');
  await page.waitForTimeout(3800);
  await shot('02-prep-sunny-desktop');

  const dims = await page.evaluate(() => ({
    iw: window.innerWidth,
    ih: window.innerHeight,
    sw: document.documentElement.scrollWidth,
    sh: document.documentElement.scrollHeight,
  }));
  assert(dims.sw <= dims.iw && dims.sh <= dims.ih, `fullscreen without scrollbars ${JSON.stringify(dims)}`);
  report.dims = dims;

  let s = await state();
  assert(s.phase === 'prep', 'starts in prep');
  assert(s.temp === 1, 'default temp 0.7');
  assert(s.units.length === 1 && s.units[0].lineId === 'coder', 'starter is coder subagent');
  report.initial = s;

  const machineBacking = await page.evaluate(() => {
    const c = document.getElementById('machine-canvas');
    return { w: c.width, h: c.height, smoothing: c.getContext('2d').imageSmoothingEnabled };
  });
  report.machineBacking = machineBacking;
  assert(machineBacking.w === 720 && machineBacking.h === 1120, 'machine canvas is 2x retina');
  assert(machineBacking.smoothing === true, 'image smoothing enabled for HD rendering');

  // 回归：拖拽同名升星
  await page.evaluate(() => window.__v9.addUnit('coder', 'normal'));
  await page.waitForTimeout(350);
  s = await state();
  const fieldCoders = s.units.filter((u) => !u.bench && u.lineId === 'coder');
  assert(fieldCoders.length >= 2, 'two coders on field for drag merge');
  const pa = await page.evaluate((uid) => window.__v9.unitScreen(uid), fieldCoders[0].uid);
  const pb = await page.evaluate((uid) => window.__v9.unitScreen(uid), fieldCoders[1].uid);
  const countBeforeDrag = s.units.length;
  await page.mouse.move(pa.x, pa.y - 28);
  await page.mouse.down();
  await page.mouse.move(pb.x, pb.y - 28, { steps: 8 });
  await page.waitForTimeout(220);
  await page.mouse.up();
  await page.waitForTimeout(500);
  await shot('02b-drag-star-merge');
  s = await state();
  assert(s.units.length === countBeforeDrag - 1, 'drag star merge consumes source');
  assert(s.units.some((u) => u.star >= 2), 'target reached star 2');

  // 回归：右书签切换
  await page.click('[data-tab="stats"]');
  await page.waitForTimeout(300);
  s = await state();
  assert(s.tab === 'stats', 'stats bookmark opens');
  await page.click('[data-tab="field"]');
  await page.waitForTimeout(200);

  // 彩蛋：连点 AI 宠物 5 次
  const pet = await page.evaluate(() => window.__v9.petScreen());
  for (let i = 0; i < 5; i++) {
    await page.mouse.click(pet.x, pet.y);
    await page.waitForTimeout(140);
  }
  await page.waitForTimeout(500);
  await shot('02c-pet-egg');
  s = await state();
  assert(s.bag.some((b) => b.itemId === 'rm_medal'), 'pet egg grants rm_medal');

  const tempHeat = await page.evaluate(() => window.__v9.tempScreen(2));
  await page.mouse.move(tempHeat.x, tempHeat.y);
  await page.waitForTimeout(450);
  await shot('03-temp-tooltip');
  await hideTip();

  const tempCalm = await page.evaluate(() => window.__v9.tempScreen(0));
  await page.mouse.click(tempCalm.x, tempCalm.y);
  await page.waitForTimeout(700);
  await shot('04-temp-calm');
  s = await state();
  assert(s.temp === 0, 'temp switched to 0.1 calm');

  await page.mouse.click(tempHeat.x, tempHeat.y);
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__v9.setHallucination(62));
  await page.waitForTimeout(200);
  await shot('05-temp-heat');

  const lever = await page.evaluate(() => window.__v9.leverScreen());
  await page.mouse.click(lever.x, lever.y);
  await page.waitForTimeout(500);
  await shot('06-heat-spin-rolling');
  await page.waitForFunction(() => !window.__v9.state().spins, null, { timeout: 9000 });
  await page.waitForTimeout(700);
  await page.waitForFunction(() => window.__v9.state().hidden.length === 0, null, { timeout: 6000 });
  await shot('07-heat-spin-result');
  s = await state();
  assert(s.temp === 2, 'heat temp active');
  assert(s.hallucination >= 78, `heat spin adds hallucination: ${s.hallucination}`);
  report.heatSpin = { hallucination: s.hallucination, overload: s.overload, units: s.units };

  // 回归：滚轮微调
  const nudge = await page.evaluate(() => window.__v9.nudgeScreen(0));
  await page.mouse.click(nudge.x, nudge.y);
  await page.waitForTimeout(450);
  await shot('07b-nudge');
  s = await state();
  assert(s.nudgesLeft === 0, 'nudge consumed one use');

  await page.evaluate(() => window.__v9.clearFx());
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    window.__v9.addUnit('firewall', 'epic');
    window.__v9.addUnit('regex', 'rare');
    window.__v9.addUnit('rag', 'legendary', true);
    window.__v9.addUnit('barista', 'epic');
    window.__v9.addUnit('mcp', 'rare', true);
    window.__v9.debugSetWave(4);
  });
  await page.waitForTimeout(400);
  await page.click('#btn-battle');
  await page.waitForTimeout(700);
  await page.evaluate(() => window.__v9.fastForward(2.6));
  const fieldPoint = await page.evaluate(() => {
    const c = document.getElementById('world-canvas').getBoundingClientRect();
    return { x: c.left + c.width * 0.56, y: c.top + c.height * 0.62 };
  });
  await page.mouse.move(fieldPoint.x, fieldPoint.y, { steps: 4 });
  await page.waitForTimeout(300);
  await hideTip();
  await shot('08-desktop-sandbox-battle');
  s = await state();
  report.sandboxBattle = s.battle;
  assert(s.battle && s.battle.status === 'fighting', 'sandbox battle running');

  await page.evaluate(() => window.__v9.forceReply('顺便把底层架构也免费重写了吧？'));
  await page.waitForTimeout(500);
  await shot('09-client-reply-bubble');
  s = await state();
  assert(s.reply.active === true, 'reply bubble active');
  await page.click('.reply-options button[data-reply="logs"]');
  await page.waitForTimeout(600);
  await shot('10-reply-logs-effect');
  s = await state();
  assert(s.reply.active === false, 'reply consumed');
  assert(s.battle && s.battle.paused > 0, 'spawns paused by reply');

  await page.waitForTimeout(600);
  await page.evaluate(() => window.__v9.forceReply('能不能做出五彩斑斓的极简白？'));
  await page.waitForTimeout(350);
  await page.click('.reply-options button[data-reply="quantum"]');
  await page.waitForTimeout(600);
  await shot('11-reply-quantum-effect');
  s = await state();
  report.quantum = { hallucination: s.hallucination, battle: s.battle };

  await page.evaluate(() => window.__v9.winBattle());
  await page.waitForFunction(() => window.__v9.state().phase === 'prep', null, { timeout: 6000 });
  await page.waitForTimeout(500);

  await page.click('[data-tab="shop"]');
  await page.evaluate(() => window.__v9.clearFx());
  await page.waitForTimeout(2900);
  await shot('12-mcp-plugin-shop');
  report.shop = await state();

  await page.click('[data-tab="field"]');
  await page.evaluate(() => window.__v9.debugSetWave(6));
  await page.waitForTimeout(350);
  await page.click('#btn-battle');
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__v9.fastForward(4.4));
  await page.waitForTimeout(250);
  await hideTip();
  await shot('13-act2-ide-battle');
  await page.evaluate(() => window.__v9.winBattle());
  await page.waitForFunction(() => window.__v9.state().phase === 'prep', null, { timeout: 6000 });
  await page.waitForTimeout(350);

  await page.evaluate(() => window.__v9.debugSetWave(10));
  await page.waitForTimeout(350);
  await page.click('#btn-battle');
  await page.waitForTimeout(700);
  await page.evaluate(() => window.__v9.fastForward(3));
  await page.waitForTimeout(300);
  s = await state();
  if (s.reply.active) {
    await page.evaluate(() => window.__v9.chooseReply('rush'));
    await page.waitForTimeout(400);
  }
  await hideTip();
  await shot('14-act3-boss-battle');
  s = await state();
  report.bossBattle = s.battle;
  assert(s.battle && s.battle.status === 'fighting', 'boss battle running');
  assert(s.battle.total >= 16, 'boss wave includes boss + adds');

  // 超时未回复 → 默认卑微接单
  await page.evaluate(() => window.__v9.forceReply('测试：超时催命'));
  await page.waitForTimeout(5600);
  const timeoutState = await state();
  assert(timeoutState.reply.active === false, 'reply auto-resolves after 5s timeout');
  await shot('14b-reply-timeout-default');

  await page.evaluate(() => window.__v9.winBattle());
  await page.waitForFunction(() => window.__v9.state().phase !== 'battle', null, { timeout: 6000 });
  await page.waitForTimeout(700);
  await shot('15-aftermath');

  report.errors = errors;
  await writeFile(`${OUT}/report.json`, JSON.stringify(report, null, 2));
  assert(errors.length === 0, `no page errors: ${errors.join(' | ')}`);
  log('ALL V9 CHECKS PASSED');
} finally {
  if (browser) await browser.close();
  server.kill();
}
