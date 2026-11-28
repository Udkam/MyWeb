import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const PORT = 4213;
const URL = `http://127.0.0.1:${PORT}/`;
const OUT = 'verification/v13-batch1';
const log = (...a) => console.log('[v13-b1]', ...a);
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
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });

  const shot = async (name) => {
    await page.screenshot({ path: `${OUT}/${name}.png` });
    log('shot', name);
  };
  const state = () => page.evaluate(() => window.__v9.state());
  const rect = (sel) =>
    page.evaluate((s) => {
      const el = document.querySelector(s);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom };
    }, sel);

  await page.goto(URL);
  await page.addInitScript(() => {
    try {
      localStorage.setItem('subagent-os.onboarding.v1', '1');
    } catch {
      /* ignore */
    }
  });
  await page.reload();
  await page.click('#btn-start');
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__v9.finishOnboarding());
  await page.waitForTimeout(400);
  await shot('1920-field');

  // 1) 顶底 1px 严丝合缝：采样机与战场主框
  for (const [w, h] of [
    [1920, 1080],
    [1440, 900],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(450);
    const mf = await rect('#machine-frame');
    const sf = await rect('#stage-frame');
    assert(mf && sf, 'frames exist');
    assert(Math.abs(mf.y - sf.y) <= 1 && Math.abs(mf.bottom - sf.bottom) <= 1, `machine/stage vertical baseline @${w} (${mf.y}/${sf.y} ${mf.bottom}/${sf.bottom})`);
    const wd = await rect('#wild-dock');
    const pd = await rect('#plugin-dock');
    assert(Math.abs(wd.h - 82) <= 1.5 && Math.abs(pd.h - 82) <= 1.5, `docks height 82 @${w}`);
    assert(Math.abs(wd.y - pd.y) <= 1.5, `docks top aligned @${w}`);
    assert(Math.abs(pd.right - sf.right) <= 2, `plugin dock right aligns stage @${w}`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert(overflow <= 0, `no horizontal overflow @${w} (${overflow})`);
    await shot(`${w}-field`);
  }

  // 2) 无待命席 / 两组五书签
  assert((await rect('#bench-wrap')) === null, 'bench removed');
  const tabCount = await page.locator('#tabs .tab-btn').count();
  assert(tabCount === 5, `5 tabs, got ${tabCount}`);
  assert((await page.locator('#tabs .tab-group').count()) === 2, 'two tab groups');
  assert((await page.locator('#tabs .tab-btn[data-tab="bounty"]').count()) === 1, 'bounty tab');

  // 3) 悬停说明紧贴目标（采样机符号）
  const mc = await rect('#machine-canvas');
  await page.mouse.move(mc.x + mc.w * 0.3, mc.y + mc.h * 0.32);
  await page.waitForTimeout(260);
  const tip = await rect('#unit-inspector');
  if (tip) {
    const mx = mc.x + mc.w * 0.3;
    assert(tip.right <= mx - 6 || tip.x >= mx + 6, 'tooltip not covering pointer anchor');
    assert(tip.right <= (await page.evaluate(() => innerWidth)) + 1, 'tooltip inside viewport');
    log('tooltip anchor ok', JSON.stringify(tip));
  } else {
    log('tooltip did not appear on default cell (non-fatal)');
  }

  // 4) 抽卡后 RESTART 完整回退
  await page.evaluate(() => {
    window.__v9.state();
  });
  const before = await state();
  await page.evaluate(() => window.__v9.spin());
  await page.evaluate(() => window.__v9.settleNow());
  await page.waitForTimeout(350);
  const after = await state();
  assert(after.hasPrepChanges, 'prep dirty after spin');
  const rs = await page.evaluate(() => window.__v9.restartScreen());
  await page.mouse.click(rs.x, rs.y);
  await page.waitForTimeout(400);
  const back = await state();
  assert(!back.hasPrepChanges, 'restart cleared prep changes');
  assert(back.units.length === before.units.length, 'restart restores roster');
  assert(back.gold === before.gold, `restart restores gold ${back.gold} vs ${before.gold}`);

  // 5) 备战超编拦截
  await page.evaluate(() => {
    for (let i = 0; i < 8; i++) window.__v9.addUnit('coder', 'normal');
  });
  await page.waitForTimeout(250);
  const over = await state();
  assert(over.pop > over.popCap, `overcap state ${over.pop}/${over.popCap}`);
  assert(over.pop <= 12, 'grass cap 12');
  const popOver = await page.evaluate(() => document.querySelector('.res.pop')?.classList.contains('over'));
  assert(popOver, 'topbar pop flashes overcap');
  await page.evaluate(() => window.__v9.startBattle());
  await page.waitForTimeout(250);
  const blocked = await state();
  assert(blocked.phase === 'prep', 'battle blocked while overcap');
  await shot('1920-overcap');

  // 6) 回收槽返还
  const units = (await state()).units;
  const target = units[units.length - 1];
  const goldBeforeRecycle = (await state()).gold;
  const rc = await page.evaluate((uid) => window.__v9.recycleUnit(uid), target.uid);
  assert(rc.ok && rc.gold > 0, 'recycle refunds');
  assert((await state()).gold === goldBeforeRecycle + rc.gold, 'recycle gold applied');

  // 7) 悬赏令大页面 & 接单
  await page.evaluate(() => {
    // 清场并恢复可接状态
    window.__v9.restartPrep();
  });
  await page.evaluate(() => window.__v9.setTab('bounty'));
  await page.waitForTimeout(300);
  const cards = await page.locator('.bounty-card').count();
  assert(cards === 3, `3 bounty cards, got ${cards}`);
  await shot('1920-bounty');
  const sealCount = await page.locator('.bc-seal').count();
  let accepted = false;
  for (let i = 0; i < sealCount; i++) {
    const seal = page.locator('.bc-seal').nth(i);
    if (await seal.isDisabled()) continue;
    await seal.click();
    await page.waitForTimeout(250);
    if ((await state()).activeBounty) {
      accepted = true;
      break;
    }
  }
  assert(accepted, 'bounty accepted (one of 3 cards)');

  // 8) 战报大页面
  await page.evaluate(() => window.__v9.setTab('report'));
  await page.waitForTimeout(300);
  assert((await page.locator('#report-layer .rp-empty').count()) > 0, 'report empty state');
  await shot('1920-report');

  // 9) 实际开战一场（战报实时页可用）
  await page.evaluate(() => window.__v9.setTab('field'));
  await page.evaluate(() => {
    window.__v9.clearField();
    window.__v9.addUnit('coder', 'normal');
    window.__v9.addUnit('regex', 'rare');
  });
  await page.evaluate(() => window.__v9.startBattle());
  await page.waitForTimeout(600);
  assert((await state()).phase === 'battle', 'battle started with 2 units');
  await page.evaluate(() => window.__v9.setTab('report'));
  await page.waitForTimeout(500);
  assert((await page.locator('#report-layer .rp-kpi').count()) >= 4, 'live report kpis');
  await page.evaluate(() => window.__v9.fastForward(2));
  await page.waitForTimeout(300);
  await shot('1920-report-live');

  // 10) 实时 DPS 迷你胶囊条
  await page.evaluate(() => window.__v9.setTab('field'));
  await page.waitForTimeout(300);
  const toggleHidden = await page.locator('#live-toggle').isHidden();
  assert(!toggleHidden, 'live toggle visible during battle');
  await page.click('#btn-live-dps');
  await page.waitForTimeout(400);
  assert(!(await page.locator('#live-dps').isHidden()), 'live dps capsule shown');
  await shot('1920-live-dps');

  // 11) 每波战报卡自动弹出并 3.5s 自动收起
  await page.evaluate(() => window.__v9.winBattle());
  await page.waitForTimeout(700);
  assert(!(await page.locator('#wave-report').isHidden()), 'wave report card auto-shown');
  await shot('1920-wave-card');
  await page.waitForTimeout(3800);
  assert(await page.locator('#wave-report').isHidden(), 'wave report auto-hidden');

  assert(errors.length === 0, `page errors: ${errors.join(' | ')}`);
  log('ALL PASS');
} finally {
  if (browser) await browser.close();
  server.kill();
}
