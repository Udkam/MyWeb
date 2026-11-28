import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const PORT = 4207;
const URL = `http://127.0.0.1:${PORT}/`;
const OUT = 'verification/v12.1';
const log = (...a) => console.log('[v12.1]', ...a);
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
  const taskbar = () => page.evaluate(() => window.__v9.taskbar());
  const clickRestart = async () => {
    const r = await page.evaluate(() => window.__v9.restartScreen());
    await page.mouse.click(r.x, r.y);
    await page.waitForTimeout(450);
  };
  const currentBeijingTime = () =>
    page.evaluate(() => {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Shanghai',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(new Date());
      const hh = parts.find((p) => p.type === 'hour')?.value ?? '00';
      const mm = parts.find((p) => p.type === 'minute')?.value ?? '00';
      return `${hh === '24' ? '00' : hh}:${mm}`;
    });

  await page.goto(URL);
  await page.waitForTimeout(500);
  await page.click('#btn-start');
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.__v9.finishOnboarding());
  await page.waitForTimeout(3000);

  // 初始：无改动、RESTART 暗态、像素时钟
  let s = await state();
  let tb = await taskbar();
  assert(s.hasPrepChanges === false && s.canRestart === false, 'initial restart disabled');
  assert(tb.restartState === 0, `initial restartState 0, got ${tb.restartState}`);
  assert(tb.timeStr === (await currentBeijingTime()), `pixel clock uses Asia/Shanghai, got ${tb.timeStr}`);
  const initialGold = s.gold;
  await shot('01-act1-disabled');
  const r0 = await page.evaluate(() => window.__v9.restartScreen());
  await page.mouse.move(r0.x, r0.y);
  await page.waitForTimeout(250);
  assert((await page.evaluate(() => document.getElementById('world-canvas').style.cursor)) === 'default', 'disabled restart cursor default');
  const toastsBefore = await page.evaluate(() => document.querySelectorAll('#toasts .toast').length);
  await clickRestart();
  assert((await state()).gold === initialGold, 'disabled restart does not change gold');
  assert((await page.evaluate(() => document.querySelectorAll('#toasts .toast').length)) <= toastsBefore, 'disabled restart no error toast');
  await shot('02-act1-taskbar-crop-disabled').catch(() => {});

  // 抽卡后：RESTART 高亮、悬停可点
  await page.mouse.move(900, 400);
  await page.evaluate(() => {
    window.__v9.spin();
    window.__v9.settleNow();
  });
  await page.waitForTimeout(1300);
  s = await state();
  assert(s.hasPrepChanges === true && s.canRestart === true, 'restart enables after paid spin');
  tb = await taskbar();
  assert(tb.restartState === 1, `enabled restartState 1, got ${tb.restartState}`);
  await shot('03-act1-enabled');
  await page.mouse.move(r0.x, r0.y);
  await page.waitForTimeout(300);
  tb = await taskbar();
  assert(tb.restartState === 2, `hover restartState 2, got ${tb.restartState}`);
  assert((await page.evaluate(() => document.getElementById('world-canvas').style.cursor)) === 'pointer', 'enabled restart cursor pointer');
  await shot('04-act1-enabled-hover');
  const goldAfterSpin = (await state()).gold;
  assert(goldAfterSpin !== initialGold || s.units.length > 0, 'spin changed prep state');
  await clickRestart();
  s = await state();
  assert(s.gold === initialGold && s.units.length === 0, 'restart fully rolls back spin');
  assert(s.hasPrepChanges === false && s.canRestart === false, 'restart disables itself after rollback');
  tb = await taskbar();
  assert(tb.restartState === 0, 'restartState returns to 0');
  await page.mouse.move(900, 400);
  await page.waitForTimeout(250);
  await shot('05-act1-after-restart');

  // 位置改变启用 / 手动回退
  await page.evaluate(() => {
    window.__v9.addUnit('coder', 'rare');
    const st = window.__v9.state();
    const uid = st.units[st.units.length - 1].uid;
    window.__v9.setPos(uid, 0.52, 0.62);
  });
  await page.waitForTimeout(350);
  assert((await state()).canRestart === true, 'position change enables restart');
  await shot('06-act1-after-move');
  await clickRestart();

  // 买插件 / 接悬赏后启用
  await page.evaluate(() => {
    window.__v9.addCurrency(1000, 10);
    window.__v9.setTab('shop');
  });
  await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelector('.shop-card')?.click());
  await page.waitForTimeout(400);
  assert((await state()).hasPrepChanges === true, 'buying shop item marks prep dirty');
  await page.evaluate(() => window.__v9.setTab('field'));
  await page.waitForTimeout(250);
  await clickRestart();
  await page.evaluate(() => window.__v9.forceBounty('sla'));
  await page.waitForTimeout(300);
  assert((await state()).hasPrepChanges === true, 'accepting bounty marks prep dirty');
  await shot('07-act1-bounty-enabled');
  await clickRestart();

  // 战斗中不可点
  await page.evaluate(() => {
    window.__v9.addUnit('coder', 'legendary');
    window.__v9.addUnit('firewall', 'legendary');
    window.__v9.startBattle();
  });
  await page.waitForTimeout(500);
  tb = await taskbar();
  s = await state();
  assert(tb.restartState === 0, `battle restartState 0, got ${tb.restartState}`);
  assert(s.canRestart === false, 'battle restart disabled');
  await shot('08-act1-battle-disabled');
  await page.evaluate(() => window.__v9.winBattle());
  await page.waitForTimeout(1500);
  assert((await state()).hasPrepChanges === false, 'new wave checkpoint is clean');

  // 三幕背景与底栏
  for (const [wave, name] of [
    [1, 'act1'],
    [6, 'act2'],
    [9, 'act3'],
  ]) {
    await page.evaluate((w) => window.__v9.debugSetWave(w), wave);
    await page.waitForTimeout(600);
    tb = await taskbar();
    assert(tb.timeStr === (await currentBeijingTime()), `${name} pixel clock current`);
    await shot(`10-${name}-1440`);
    if (wave > 1) {
      // 第二/三幕使用同一热区与 canRestart 逻辑
      await page.evaluate(() => {
        const st = window.__v9.state();
        const uid = st.units.find((u) => !u.bench)?.uid;
        if (uid) window.__v9.setPos(uid, 0.5, 0.64);
        else window.__v9.addUnit('coder', 'rare');
      });
      await page.waitForTimeout(300);
      const rr = await page.evaluate(() => window.__v9.restartScreen());
      await page.mouse.move(rr.x, rr.y);
      await page.waitForTimeout(300);
      assert((await taskbar()).restartState === 2, `${name} restart hover works`);
      await page.mouse.click(rr.x, rr.y);
      await page.waitForTimeout(400);
      assert((await taskbar()).restartState === 0, `${name} restart disables after rollback`);
      await page.mouse.move(900, 400);
    }
  }

  // 单位踩地：脚底应在草坡地平线以下
  await page.evaluate(() => {
    window.__v9.debugSetWave(1);
    window.__v9.addUnit('coder', 'rare');
    window.__v9.addUnit('regex', 'rare');
  });
  await page.waitForTimeout(400);
  const footCheck = await page.evaluate(() => {
    const canvas = document.getElementById('world-canvas').getBoundingClientRect();
    const horizon = canvas.top + (123 / 202) * canvas.height;
    const s = window.__v9.state();
    return s.units
      .filter((u) => !u.bench)
      .map((u) => ({ uid: u.uid, y: window.__v9.unitScreen(u.uid).y, horizon }));
  });
  assert(footCheck.length >= 1 && footCheck.every((u) => u.y > u.horizon + 4), `units stand on grass: ${JSON.stringify(footCheck)}`);

  // 1024×768 三幕底栏与左上 Prompt 区域
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.waitForTimeout(600);
  for (const [wave, name] of [
    [1, 'act1'],
    [6, 'act2'],
    [9, 'act3'],
  ]) {
    await page.evaluate((w) => window.__v9.debugSetWave(w), wave);
    await page.waitForTimeout(500);
    await shot(`20-${name}-1024`);
  }
  const layout = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
    sh: document.documentElement.scrollHeight,
    ch: document.documentElement.clientHeight,
  }));
  assert(layout.sw === layout.cw && layout.sh === layout.ch, 'no overflow 1024');
  assert(errors.length === 0, `no runtime errors: ${errors.join(' | ')}`);
  log('v12.1 ALL CHECKS PASSED');
} finally {
  if (browser) await browser.close();
  server.kill();
}
