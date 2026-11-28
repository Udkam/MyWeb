import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const PORT = 4182;
const URL = `http://127.0.0.1:${PORT}/`;
const OUT = 'verification/v12-batch2';
const log = (...a) => console.log('[batch2]', ...a);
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
  const shot = async (name) => {
    await page.screenshot({ path: `${OUT}/${name}.png` });
    log('shot', name);
  };
  const state = () => page.evaluate(() => window.__v9.state());

  await page.goto(URL);
  await page.waitForTimeout(600);
  await page.click('#btn-start');
  await page.waitForTimeout(1400);
  await page.evaluate(() => window.__v9.finishOnboarding());
  await page.waitForTimeout(200);

  const s0 = await state();
  assert(s0.gold === 500, `start 500 token, got ${s0.gold}`);
  assert(s0.units.length === 0, `start empty roster, got ${s0.units.length}`);
  assert(s0.freeSpins === 0, 'start zero free spins');
  assert(s0.stageIndex === 0 && s0.stageSpins === 0, 'stage starts at 0/0');
  assert(s0.spinCost.free === false && s0.spinCost.cost === 150 && s0.spinCost.unitCost === 150, 'first spin costs 150');
  await shot('01-start-500');

  // 阶段价格阶梯 150/150/200/200，并在第二抽后满额保底至少 1 只
  await page.evaluate(() => window.__v9.spin());
  await page.evaluate(() => window.__v9.settleNow());
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__v9.resetSpinBuffs());
  await page.waitForTimeout(120);
  const s1 = await state();
  assert(s1.stageSpins === 1, 'stageSpins 1 after first paid spin');
  assert(s1.spinCost.unitCost === 150, 'second spin still 150');
  await shot('02-first-spin-settled');

  await page.evaluate(() => window.__v9.spin());
  await page.evaluate(() => window.__v9.settleNow());
  await page.waitForTimeout(400);
  await page.evaluate(() => window.__v9.resetSpinBuffs());
  await page.waitForTimeout(120);
  const s2 = await state();
  assert(s2.stageSpins === 2, 'stageSpins 2');
  assert(s2.spinCost.unitCost === 200, `third spin 200, got ${s2.spinCost.unitCost}`);
  assert(s2.units.length >= 1, 'forced unit guarantee produced at least one unit');
  await shot('03-second-spin-200');

  // ×2 并发：费用 3 倍、结果 2 倍、仅计 1 次阶段抽数
  await page.evaluate(() => window.__v9.addCurrency(1200, 0));
  await page.evaluate(() => window.__v9.resetSpinBuffs());
  await page.evaluate(() => window.__v9.setBatch(2));
  await page.waitForTimeout(200);
  const beforeBatch = await state();
  assert(beforeBatch.spinCost.cost === 600, `×2 actual cost 600, got ${beforeBatch.spinCost.cost}`);
  assert(beforeBatch.spinCost.resultMult === 2 && beforeBatch.spinCost.costMult === 3, '×2 multipliers');
  await shot('04-batch-x2-status');
  await page.evaluate(() => window.__v9.spin());
  await page.evaluate(() => window.__v9.settleNow());
  await page.waitForTimeout(500);
  const s3 = await state();
  assert(s3.stageSpins === 3, '×2 only advances 1 stage spin');
  assert(s3.batch === 2, 'batch stays 2');
  await shot('05-batch-x2-settled');
  await page.evaluate(() => window.__v9.setBatch(1));

  // 单抽未中三连：无横幅，仅副标题散落回收（反复抽直到出现 no-win）
  let noWin = false;
  for (let i = 0; i < 40 && !noWin; i++) {
    await page.evaluate(() => window.__v9.addCurrency(3000, 0));
    await page.evaluate(() => window.__v9.resetSpinBuffs());
    await page.evaluate(() => window.__v9.spin());
    await page.evaluate(() => window.__v9.settleNow());
    await page.waitForTimeout(120);
    const st = await state();
    if (st.lastSpin && st.lastSpin.wins === 0 && !st.lastSpin.jokerEgg && !st.lastSpin.apex) noWin = true;
  }
  assert(noWin, 'found a no-win spin for effect check');
  await page.waitForTimeout(3600);
  await shot('06-no-win-clean');

  // 打完第 1 波 → 第 2 波应保留 stageSpins（不重置），RESTART 完整回退
  await page.evaluate(() => window.__v9.startBattle());
  await page.waitForTimeout(500);
  await shot('07-wave1-battle');
  await page.evaluate(() => window.__v9.winBattle());
  await page.waitForTimeout(1400);
  const s4 = await state();
  assert(s4.wave === 2, `advanced to wave 2, got ${s4.wave}`);
  assert(s4.gold >= 0, 'gold after victory');
  assert(s4.phase === 'prep', 'prep after victory');
  await shot('08-wave2-prep');

  const beforeRestart = await state();
  await page.evaluate(() => window.__v9.resetSpinBuffs());
  await page.evaluate(() => window.__v9.spin());
  await page.evaluate(() => window.__v9.settleNow());
  await page.waitForTimeout(250);
  const spun = await state();
  assert(spun.stageSpins === beforeRestart.stageSpins + 1, 'spin advanced stage counter');
  await page.evaluate(() => window.__v9.restartPrep());
  await page.waitForTimeout(400);
  const afterRestart = await state();
  assert(afterRestart.gold === beforeRestart.gold, `restart restores gold ${beforeRestart.gold}, got ${afterRestart.gold}`);
  assert(afterRestart.stageSpins === beforeRestart.stageSpins, 'restart restores stageSpins');
  assert(afterRestart.stageIndex === beforeRestart.stageIndex, 'restart restores stageIndex');
  assert(afterRestart.units.length === beforeRestart.units.length, 'restart restores roster');
  await shot('09-restart-rollback');

  // Boss 击败后阶段重置：跳到第 5 波，验证抽卡价 250 起步、击败 Boss 后变 200
  await page.evaluate(() => window.__v9.debugSetWave(5));
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__v9.addCurrency(3000, 0));
  await page.evaluate(() => window.__v9.startBattle());
  await page.waitForTimeout(300);
  const bossBattle = await state();
  assert(bossBattle.battle && bossBattle.battle.boss, 'wave 5 boss spawned');
  await shot('10-wave5-boss');
  await page.evaluate(() => window.__v9.winBattle());
  await page.waitForTimeout(1500);
  const s6 = await state();
  assert(s6.wave === 6, `wave 6 after boss, got ${s6.wave}`);
  assert(s6.stageIndex === 1, `stageIndex 1 after boss, got ${s6.stageIndex}`);
  assert(s6.stageSpins === 0, 'stageSpins reset after boss');
  assert(s6.spinCost.unitCost === 200, `stage 2 starts at 200, got ${s6.spinCost.unitCost}`);
  await shot('11-stage2-200');

  // 1024×768 快速布局检查
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.waitForTimeout(500);
  await shot('12-1024x768');
  const layout = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
    sh: document.documentElement.scrollHeight,
    ch: document.documentElement.clientHeight,
  }));
  assert(layout.sw === layout.cw && layout.sh === layout.ch, `no overflow at 1024x768: ${JSON.stringify(layout)}`);
  assert(errors.length === 0, `no runtime errors: ${errors.join(' | ')}`);
  log('BATCH 2 ALL CHECKS PASSED');
} finally {
  if (browser) await browser.close();
  server.kill();
}
