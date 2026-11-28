import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const PORT = 4222;
const URL = `http://127.0.0.1:${PORT}/`;
const OUT = 'verification/v13-batch5';
const log = (...a) => console.log('[v13-b5]', ...a);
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

  // 1) 内容池规模：17 / 16 / 10 / 12
  const counts = await page.evaluate(() => window.__v9.contentCounts());
  assert(counts.units === 17, `17 units (${counts.units})`);
  assert(counts.mobs === 16, `16 mobs (${counts.mobs})`);
  assert(counts.bosses === 10, `10 bosses (${counts.bosses})`);
  assert(counts.bounties === 12, `12 bounties (${counts.bounties})`);

  // 2) 48×48 / 56×56 立绘画布
  const sizes = await page.evaluate(() => ({
    coder: window.__v9.heroSpriteSize('coder', 1),
    coder3: window.__v9.heroSpriteSize('coder', 3),
    prism: window.__v9.heroSpriteSize('pnp', 2),
  }));
  assert(sizes.coder === 48 && sizes.coder3 === 48 && sizes.prism === 56, `sprite sizes ${JSON.stringify(sizes)}`);

  // 3) ★1→★3 显著变形截图
  await page.evaluate(() => {
    window.__v9.addUnit('coder', 'normal');
    window.__v9.addUnit('firewall', 'normal');
    window.__v9.addUnit('regex', 'rare');
    window.__v9.addUnit('docker', 'rare');
    window.__v9.addUnit('rag', 'epic');
  });
  await page.waitForTimeout(300);
  let s = await state();
  const uids = s.units.map((u) => u.uid);
  await page.evaluate((uid) => window.__v9.boostUnit(uid, 2, 40, ['cleave', 'block', 'drone']), uids[0]);
  await page.evaluate((uid) => window.__v9.boostUnit(uid, 3, 120, ['cleave', 'block', 'meteor', 'venom']), uids[1]);
  await page.evaluate((uid) => window.__v9.boostUnit(uid, 3, 60, ['pierce']), uids[2]);
  await page.waitForTimeout(400);
  await shot('1920-stars-prep');

  // 4) Boids 分离 + 出怪走廊钳制
  await page.evaluate(() => {
    window.__v9.clearField();
    for (const line of ['coder', 'firewall', 'crawler', 'regex', 'barista']) window.__v9.addUnit(line, 'normal');
  });
  await page.waitForTimeout(250);
  s = await state();
  for (const u of s.units) await page.evaluate(({ uid }) => window.__v9.setPos(uid, 0.4, 0.68), { uid: u.uid });
  await page.evaluate(() => window.__v9.startBattle());
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__v9.fastForward(3.5));
  await page.waitForTimeout(500);
  const sep = await page.evaluate(() => window.__v9.minSeparation());
  log('min separation', JSON.stringify(sep));
  assert(sep && sep.allies > 0.05, `allies separated (${sep?.allies})`);
  s = await state();
  const melee = s.battle.allies.filter((a) => ['coder', 'firewall', 'crawler'].includes(a.lineId));
  for (const m of melee) assert(m.x <= 0.79, `melee corridor clamp (${m.lineId} x=${m.x.toFixed(3)})`);
  const barsVisible = await page.evaluate(() => {
    const c = document.querySelector('#world-canvas');
    return c.width > 0 && c.height > 0;
  });
  assert(barsVisible, 'battle canvas alive');
  await shot('1920-boids-bars');
  await page.evaluate(() => window.__v9.fastForward(60));
  await page.waitForTimeout(700);

  // 5) 新 Boss：第 5 波蓝屏死神 & 第 10 波回形针暴君（6800 HP）
  await page.evaluate(() => {
    window.__v9.debugSetWave(5);
    window.__v9.forceBossPair('bsod', 'paperclip');
    window.__v9.clearField();
    window.__v9.addUnit('firewall', 'rare');
    window.__v9.addUnit('regex', 'epic');
    window.__v9.addUnit('barista', 'rare');
    window.__v9.startBattle();
  });
  await page.waitForTimeout(900);
  s = await state();
  assert(s.battle && s.battle.boss === '蓝屏死神', `wave5 boss is bsod (${s.battle?.boss})`);
  const bossEnemy = s.battle.enemiesInfo.find((e) => e.isBoss);
  assert(bossEnemy && bossEnemy.hp === 2450, `mid boss 2450 hp (${bossEnemy?.hp})`);
  await shot('1920-boss-bsod');
  await page.evaluate(() => window.__v9.winBattle());
  await page.waitForTimeout(900);
  await page.evaluate(() => {
    window.__v9.debugSetWave(10);
    window.__v9.forceBossPair('bsod', 'paperclip');
    window.__v9.clearField();
    window.__v9.addUnit('firewall', 'epic');
    window.__v9.addUnit('mcp', 'legendary');
    window.__v9.addUnit('cuda', 'legendary');
    window.__v9.addUnit('balancer', 'epic');
    window.__v9.startBattle();
  });
  await page.waitForTimeout(900);
  s = await state();
  const finalBoss = s.battle?.enemiesInfo.find((e) => e.isBoss);
  assert(s.battle && s.battle.boss === '对齐失控', `wave10 boss is paperclip (${s.battle?.boss})`);
  assert(finalBoss && finalBoss.maxHp === 6800, `final boss 6800 hp (${finalBoss?.maxHp})`);
  await page.evaluate(() => window.__v9.fastForward(10));
  await page.waitForTimeout(500);
  await shot('1920-boss-paperclip');
  assert(errors.length === 0, `no runtime errors: ${errors.join(' | ')}`);

  // 6) 12 悬赏池页面仍为 3 张随机工单
  await page.evaluate(() => window.__v9.winBattle());
  await page.waitForTimeout(800);
  await page.evaluate(() => window.__v9.setTab('bounty'));
  await page.waitForTimeout(400);
  assert((await page.locator('.bounty-card').count()) === 3, '3 bounty cards from 12-pool');
  await shot('1920-bounty-12');

  log('ALL PASS');
} finally {
  if (browser) await browser.close();
  server.kill();
}
