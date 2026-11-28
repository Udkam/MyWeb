import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const PORT = 4215;
const URL = `http://127.0.0.1:${PORT}/`;
const OUT = 'verification/v13-batch2';
const log = (...a) => console.log('[v13-b2]', ...a);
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
  const state = () => page.evaluate(() => window.__v9.state());

  await page.goto(URL);
  await page.click('#btn-start');
  await page.waitForTimeout(600);
  await page.evaluate(() => window.__v9.finishOnboarding());
  await page.waitForTimeout(300);
  await shot('1920-field');

  // 1) 20 自然符号 + WILD，内禀五阶
  const symbols = await page.evaluate(() => window.__v9.symbols());
  assert(symbols.length === 21, `21 symbol defs, got ${symbols.length}`);
  const natural = symbols.filter((s) => s.id !== 'wild');
  assert(natural.length === 20, '20 natural symbols');
  const byTier = (t) => natural.filter((s) => s.tier === t).length;
  assert(byTier('normal') === 5 && byTier('rare') === 5 && byTier('epic') === 4 && byTier('legendary') === 3 && byTier('prismatic') === 3, 'tier distribution 5/5/4/3/3');
  assert(symbols.find((s) => s.id === 'wild').weight === 0, 'wild weight 0');

  // 2) 空转严格 0 产出
  await page.evaluate(() => {
    window.__v9.addCurrency(5000, 0);
  });
  let emptyTried = 0;
  let emptyOk = true;
  for (let i = 0; i < 40 && emptyTried < 3; i++) {
    const r = await page.evaluate(() => window.__v9.spinOnce());
    if (!r) break;
    if (r.wins.length === 0) {
      emptyTried += 1;
      if (r.gold !== 0 || r.gems !== 0) emptyOk = false;
    }
  }
  assert(emptyTried > 0, 'observed empty spins');
  assert(emptyOk, 'empty spins grant zero rewards');

  // 3) 万能牌：悬赏产出 → 装填 → 中心格 WILD → 消耗；RESTART 回退
  await page.evaluate(() => window.__v9.addCurrency(2000, 0));
  await page.evaluate(() => window.__v9.grantWild(1));
  await page.evaluate(() => window.__v9.armWild());
  let s = await state();
  assert(s.wildCards === 1 && s.armedWild, 'wild granted + armed');
  const armedSpin = await page.evaluate(() => window.__v9.spinOnce());
  assert(armedSpin && armedSpin.grid[1][1] === 'wild', 'armed wild lands at center [1][1]');
  s = await state();
  assert(s.wildCards === 0 && !s.armedWild, 'wild consumed after spin');
  // 再次装填后 RESTART，应完整回退到本波检查点（含万能牌状态）
  await page.evaluate(() => window.__v9.grantWild(1));
  await page.evaluate(() => window.__v9.armWild());
  await page.evaluate(() => window.__v9.restartPrep());
  s = await state();
  assert(s.wildCards === 0 && !s.armedWild, 'RESTART restores wild card state');

  // 4) 悬赏任务跑通 → 产出万能牌
  await page.evaluate(() => {
    window.__v9.clearField();
    window.__v9.addUnit('coder', 'normal');
    window.__v9.forceBounty('multiclass');
    window.__v9.startBattle();
  });
  await page.waitForTimeout(500);
  const beforeBounty = await state();
  assert(beforeBounty.phase === 'battle', 'bounty battle started');
  await page.evaluate(() => window.__v9.winBattle());
  await page.waitForTimeout(700);
  s = await state();
  assert(s.wildCards >= 1, `bounty multiclass grants wild (got ${s.wildCards})`);
  assert(s.lastBountyResult !== null, 'bounty result recorded');

  // 5) 采样机顶栏瘦身截图 + 符号池 21 行
  const machine = await page.evaluate(() => {
    const r = document.querySelector('#machine-canvas').getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
  await page.mouse.move(machine.x + machine.w * 0.45, machine.y + 20);
  await shot('1920-machine-top');
  const poolBtn = await page.evaluate(() => window.__v9.poolScreen());
  await page.mouse.click(poolBtn.x, poolBtn.y);
  await page.waitForTimeout(350);
  const poolRows = await page.locator('#pool-panel .pool-row').count();
  assert(poolRows === 21, `pool panel lists 21 symbols, got ${poolRows}`);
  await shot('1920-symbol-pool');
  await page.click('#pool-panel .pool-close');

  assert(errors.length === 0, `page errors: ${errors.join(' | ')}`);
  log('ALL PASS');
} finally {
  if (browser) await browser.close();
  server.kill();
}
