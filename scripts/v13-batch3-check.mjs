import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const PORT = 4217;
const URL = `http://127.0.0.1:${PORT}/`;
const OUT = 'verification/v13-batch3';
const log = (...a) => console.log('[v13-b3]', ...a);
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

  // 1) System Prompt 已彻底移除
  assert((await page.locator('#prompt-bar').count()) === 0, 'prompt bar removed');
  assert((await page.locator('#chip-offer').count()) === 0, 'chip offer removed');
  const chipText = await page.evaluate(() => document.body.innerText.includes('SYSTEM PROMPT'));
  assert(!chipText, 'no System Prompt copy left');

  // 2) 点击连线模式 → 依次点选两名单位建立管道
  await page.evaluate(() => {
    window.__v9.addUnit('coder', 'normal');
    window.__v9.addUnit('firewall', 'normal');
    window.__v9.addUnit('regex', 'rare');
  });
  await page.waitForTimeout(300);
  let s = await state();
  assert(s.units.length === 3, '3 units on field');
  const [a, b, c] = s.units.map((u) => u.uid);
  await page.click('#pipe-slot');
  await page.waitForTimeout(200);
  assert((await state()).pipeMode === true, 'pipe mode enabled');
  const pa = await page.evaluate((uid) => window.__v9.unitScreen(uid), a);
  const pb = await page.evaluate((uid) => window.__v9.unitScreen(uid), b);
  await page.mouse.click(pa.x, pa.y - 28);
  await page.waitForTimeout(150);
  assert((await state()).wiringFrom === a, 'wiring upstream selected');
  await page.mouse.click(pb.x, pb.y - 28);
  await page.waitForTimeout(250);
  s = await state();
  assert(s.pipes.length === 1 && s.pipes[0].fromUid === a && s.pipes[0].toUid === b, 'pipe A→B created via UI');
  assert((await page.locator('#pipe-count').innerText()).startsWith('1/'), 'pipe count 1/N');

  // 3) 第三名单位串联成 A→B→C，终端 C 获得徽记
  await page.evaluate(({ from, to }) => window.__v9.pipeAdd(from, to), { from: b, to: c });
  await page.waitForTimeout(200);
  s = await state();
  assert(s.pipes.length === 2, 'second pipe created');
  assert(s.terminalUids.includes(c), 'terminal C crowned');
  await shot('1920-pipes-prep');

  // 4) 约束：反向/重复/多出边被拒
  const reverse = await page.evaluate(({ from, to }) => window.__v9.pipeAdd(from, to), { from: b, to: a });
  assert(reverse.ok === false, 'reverse loop rejected');
  const dupOut = await page.evaluate(({ from, to }) => window.__v9.pipeAdd(from, to), { from: a, to: c });
  assert(dupOut.ok === false, 'duplicate upstream rejected');
  const off = await page.evaluate(() => window.__v9.pipeAdd(9999, 8888));
  assert(off.ok === false, 'missing units rejected');

  // 5) 右键管道无损断开
  const mid = await page.evaluate(() => window.__v9.pipeScreen(0));
  await page.mouse.click(mid.x, mid.y, { button: 'right' });
  await page.waitForTimeout(250);
  s = await state();
  assert(s.pipes.length === 1, 'right-click removed one pipe');
  await page.evaluate(({ from, to }) => window.__v9.pipeAdd(from, to), { from: a, to: b });
  await page.waitForTimeout(150);

  // 6) 开战：管道进入战斗并驱动角色协同（无异常）
  await page.evaluate(() => window.__v9.startBattle());
  await page.waitForTimeout(400);
  s = await state();
  assert(s.battle && s.battle.pipes.length === 2, 'battle carries 2 pipes');
  assert(s.battle.terminalUids.length === 1, 'battle terminal set');
  await page.evaluate(() => window.__v9.fastForward(12));
  await page.waitForTimeout(400);
  await shot('1920-pipes-battle');
  assert(errors.length === 0, `no runtime errors with pipes: ${errors.join(' | ')}`);

  // 7) RESTART 回退包含 pipes：先胜利刷新检查点 → 新建管道 → 回退
  await page.evaluate(() => window.__v9.winBattle());
  await page.waitForTimeout(800);
  s = await state();
  assert(s.phase === 'prep', 'back to prep');
  const pipesAfterWave = s.pipes.length;
  await page.evaluate(({ from, to }) => window.__v9.pipeAdd(from, to), { from: b, to: c });
  await page.waitForTimeout(150);
  await page.evaluate(() => window.__v9.restartPrep());
  await page.waitForTimeout(300);
  s = await state();
  assert(s.pipes.length === pipesAfterWave, 'RESTART restores pipes snapshot');

  // 8) 第五波后管道上限扩容至 3
  await page.evaluate(() => {
    window.__v9.debugSetWave(5);
    window.__v9.addUnit('coder', 'normal');
    window.__v9.startBattle();
    window.__v9.winBattle();
  });
  await page.waitForTimeout(900);
  s = await state();
  assert(s.wave === 6, 'advanced to wave 6');
  assert(s.maxPipes === 3, `maxPipes expanded to 3 (got ${s.maxPipes})`);
  assert((await page.locator('#pipe-count').innerText()).endsWith('/3'), 'pipe count shows /3');

  assert(errors.length === 0, `page errors: ${errors.join(' | ')}`);
  log('ALL PASS');
} finally {
  if (browser) await browser.close();
  server.kill();
}
