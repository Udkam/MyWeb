import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const PORT = 4183;
const URL = `http://127.0.0.1:${PORT}/`;
const OUT = 'verification/v12-batch3';
const log = (...a) => console.log('[batch3]', ...a);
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
  await page.waitForTimeout(250);
  await shot('01-prep-tunnel');

  const prepText = await page.evaluate(() => document.body.innerText);
  assert(!prepText.includes('99+ 未读急件'), 'no duplicate 99+ pill');
  assert(!prepText.includes('甲方需求网关'), 'no old portal title');
  assert(!prepText.includes('甲方魔物'), 'no old faction name in prep UI');

  // 让阵容变强，随后开战观察隧道与刷怪脉冲
  await page.evaluate(() => {
    const a = window.__v9.addUnit('coder', 'epic');
    const b = window.__v9.addUnit('firewall', 'epic');
    const c = window.__v9.addUnit('regex', 'rare');
    const s = window.__v9.state();
    window.__v9.setPos(s.units[0].uid, 0.62, 0.62);
    window.__v9.setPos(s.units[1].uid, 0.5, 0.78);
    window.__v9.setPos(s.units[2].uid, 0.3, 0.6);
    void a;
    void b;
    void c;
  });
  await page.evaluate(() => window.__v9.debugSetWave(2));
  await page.evaluate(() => window.__v9.startBattle());
  await page.waitForTimeout(1000);
  await shot('02-battle-spawn-pulse');
  const sSpawn = await state();
  assert(sSpawn.battle && sSpawn.battle.lastSpawnAt >= 0, 'spawn event recorded');
  assert(sSpawn.battle.enemiesInfo && sSpawn.battle.enemiesInfo.length > 0, 'enemies spawned');
  assert(sSpawn.battle.enemiesInfo.every((e) => typeof e.spawnT === 'number'), 'spawn-in animation active');

  // 预警横幅（wave 2 在 6s 触发 twin，4s 起显示 2s 预警）
  await page.evaluate(() => window.__v9.fastForward(4.3));
  await page.waitForTimeout(200);
  const sWarn = await state();
  assert(sWarn.battle.mutationWarn !== null, 'mutation warning banner active');
  await shot('03-mutation-warning');

  // 五类需求变更逐一触发
  await page.evaluate(() => window.__v9.forceMutation('twin'));
  await page.evaluate(() => window.__v9.fastForward(0.25));
  await page.waitForTimeout(200);
  let st = await state();
  assert(st.battle.twinT > 0, 'twin surge active');
  assert(st.battle.eventLog.some((e) => e.tag.includes('双线程')), 'twin logged');
  await shot('04-mutation-twin');

  await page.evaluate(() => window.__v9.forceMutation('hotfix'));
  await page.evaluate(() => window.__v9.spawnExtra(3, 'voice'));
  await page.evaluate(() => window.__v9.fastForward(1.4));
  await page.waitForTimeout(200);
  st = await state();
  assert(st.battle.hotfix === true, 'hotfix shields active');
  assert(st.battle.enemiesInfo.some((e) => e.shield > 0), 'newly spawned enemies carry shields');
  await shot('05-mutation-hotfix');

  await page.evaluate(() => window.__v9.forceMutation('mire'));
  await page.evaluate(() => window.__v9.fastForward(0.2));
  await page.waitForTimeout(200);
  st = await state();
  assert(st.battle.mireT > 0, 'mire zone active');
  await shot('06-mutation-mire');

  await page.evaluate(() => window.__v9.winBattle());
  await page.waitForTimeout(1300);

  // Claude 封号：聚光灯保护主力 → 免封并加速
  await page.evaluate(() => window.__v9.setHp(10));
  await page.evaluate(() => window.__v9.startBattle());
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__v9.forceMutation('audit'));
  const auditTarget = await page.evaluate(() => {
    const s = window.__v9.state();
    const id = s.battle.audit.allyId;
    const u = s.units.find((x) => x.uid === id);
    return { id, screen: window.__v9.unitScreen(u.uid) };
  });
  // 模拟玩家持续用聚光灯追踪移动中的主力
  for (let i = 0; i < 26; i++) {
    const p = await page.evaluate((id) => window.__v9.battleAllyScreen(id), auditTarget.id);
    if (p) await page.mouse.move(p.x, p.y - 10);
    await page.evaluate(() => window.__v9.fastForward(0.1));
  }
  await page.waitForTimeout(250);
  st = await state();
  assert(st.battle.audit && st.battle.audit.resolved && st.battle.audit.saved === true, 'audit saved by spotlight');
  await page.mouse.move(12, 12);
  await page.waitForTimeout(120);
  await shot('07-mutation-audit-saved');
  await page.evaluate(() => window.__v9.winBattle());
  await page.waitForTimeout(1200);

  // Claude 封号：无聚光灯 → 冻结
  await page.mouse.move(10, 10);
  await page.evaluate(() => window.__v9.setHp(10));
  await page.evaluate(() => window.__v9.startBattle());
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__v9.forceMutation('audit'));
  await page.evaluate(() => window.__v9.fastForward(3));
  await page.waitForTimeout(250);
  st = await state();
  assert(st.battle.allies.some((a) => a.bannedT > 0), 'banned ally frozen without spotlight');
  await shot('08-mutation-audit-banned');

  // 计费刺客
  await page.evaluate(() => window.__v9.setHp(10));
  await page.evaluate(() => window.__v9.forceMutation('billing'));
  await page.evaluate(() => window.__v9.fastForward(0.4));
  await page.waitForTimeout(200);
  st = await state();
  assert(st.battle.enemiesInfo.some((e) => e.billing), 'billing assassins spawned');
  await shot('09-mutation-billing');
  await page.evaluate(() => window.__v9.winBattle());
  await page.waitForTimeout(1300);

  // 友军升阶/吞噬形态 + 精英混战
  await page.evaluate(() => window.__v9.debugSetWave(3));
  await page.evaluate(() => {
    const ids = window.__v9.state().units.filter((u) => !u.bench).map((u) => u.uid);
    if (ids[0]) window.__v9.boostUnit(ids[0], 3, 120, ['cleave', 'haste', 'crit']);
    if (ids[1]) window.__v9.boostUnit(ids[1], 2, 20, ['block']);
    if (ids[2]) window.__v9.boostUnit(ids[2], 2, 0, ['focus']);
  });
  await page.evaluate(() => window.__v9.startBattle());
  await page.evaluate(() => window.__v9.fastForward(2.6));
  await page.waitForTimeout(350);
  st = await state();
  assert(st.battle.enemiesInfo.some((e) => e.variant === 'elite'), 'elite enemies present from wave 3');
  await shot('10-evolved-vs-elites');
  await page.evaluate(() => window.__v9.winBattle());
  await page.waitForTimeout(1300);

  // 图册异常工单页签无魔物字样
  await page.evaluate(() => window.__v9.setTab('stats'));
  await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelector('[data-cat="mobs"]')?.click());
  await page.waitForTimeout(300);
  const codexText = await page.evaluate(() => document.body.innerText);
  assert(codexText.includes('异常工单'), 'codex uses 异常工单');
  assert(!codexText.includes('魔物'), 'codex has no 魔物');
  await shot('11-codex-mobs-renamed');
  await page.evaluate(() => window.__v9.setTab('field'));
  await page.waitForTimeout(250);

  await page.setViewportSize({ width: 1024, height: 768 });
  await page.waitForTimeout(500);
  await shot('12-1024x768');
  const layout = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
    sh: document.documentElement.scrollHeight,
    ch: document.documentElement.clientHeight,
  }));
  assert(layout.sw === layout.cw && layout.sh === layout.ch, `no overflow: ${JSON.stringify(layout)}`);
  assert(errors.length === 0, `no runtime errors: ${errors.join(' | ')}`);
  log('BATCH 3 ALL CHECKS PASSED');
} finally {
  if (browser) await browser.close();
  server.kill();
}
