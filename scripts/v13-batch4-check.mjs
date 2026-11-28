import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const PORT = 4219;
const URL = `http://127.0.0.1:${PORT}/`;
const OUT = 'verification/v13-batch4';
const log = (...a) => console.log('[v13-b4]', ...a);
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
const assets = new Map();
try {
  await waitForServer(URL);
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('response', (res) => {
    const u = res.url();
    if (u.includes('/assets/')) assets.set(u.replace(URL, ''), res.status());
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
  await page.waitForTimeout(700);
  await page.evaluate(() => window.__v9.finishOnboarding());
  await page.waitForTimeout(1600);
  await shot('1920-bliss-field');

  // 1) 素材请求成功
  const blissKey = [...assets.keys()].find((k) => k.includes('xp-bliss-pixel-480x270.png'));
  assert(blissKey && assets.get(blissKey) === 200, 'Bliss wallpaper 200');
  const whaleKey = [...assets.keys()].find((k) => k.includes('dafeiyu-') && k.includes('-pixel.png'));
  assert(whaleKey && assets.get(whaleKey) === 200, 'whale pixel sprites 200');
  const bgmKey = [...assets.keys()].find((k) => k.includes('bgm-prep-village.ogg'));
  assert(bgmKey, `prep BGM fetched (${[...assets.keys()].filter((k) => k.includes('audio')).join(',')})`);

  // 2) 无 HTML 红框开战按钮；裂隙门本体可点击开战
  assert((await page.locator('#btn-battle').count()) === 0, 'old battle button removed');
  await page.evaluate(() => window.__v9.addUnit('coder', 'normal'));
  await page.waitForTimeout(300);
  const gate = await page.evaluate(() => window.__v9.portalGateScreen());
  await page.mouse.move(gate.x, gate.y);
  await page.waitForTimeout(300);
  await shot('1920-rift-hover');
  await page.mouse.click(gate.x, gate.y);
  await page.waitForTimeout(600);
  assert((await state()).phase === 'battle', 'clicking rift gate starts battle');
  await shot('1920-rift-battle');
  await page.evaluate(() => window.__v9.winBattle());
  await page.waitForTimeout(900);

  // 3) 插件铺：大肥鱼店长 + 三层货架 + 投喂白米饭
  await page.evaluate(() => window.__v9.setTab('shop'));
  await page.waitForTimeout(900);
  assert((await page.locator('.whale-bubble').count()) === 1, 'whale bubble exists');
  assert((await page.locator('.shop-card').count()) === 3, '3 plugin cards');
  assert((await page.locator('.fn-card').count()) === 2, '2 service cards');
  const insp = await page.locator('#shop-inspector').boundingBox();
  const plugins = await page.locator('.shop-row-plugins').boundingBox();
  const tools = await page.locator('.shop-row-tools').boundingBox();
  assert(insp && plugins && tools, 'three shelf layers exist');
  assert(plugins.y > insp.y + insp.height - 2, 'plugins below inspector');
  assert(tools.y > plugins.y + plugins.height - 2, 'tools below plugins');
  await shot('1920-shop-greet');

  const beforeFeed = await state();
  await page.click('.wb-feed');
  await page.waitForTimeout(350);
  await shot('1920-whale-eat-rice');
  await page.click('.wb-feed');
  await page.waitForTimeout(800);
  const fish = await page.evaluate(() => window.__v9.fishState());
  assert(fish.fed === 2 && fish.claimed, 'rice fed twice');
  assert(fish.wild === beforeFeed.wildCards + 1, 'rice rewards +1 wild');
  assert((await state()).gems >= beforeFeed.gems + 2, 'rice rewards +2 gems');
  await shot('1920-shop-fed');

  // 4) 声音模式循环（全开 → 仅音效 → 静音 → 全开）
  const modes = [];
  modes.push(await page.evaluate(() => window.__v9.soundMode()));
  await page.click('.sound-btn');
  modes.push(await page.evaluate(() => window.__v9.soundMode()));
  await page.click('.sound-btn');
  modes.push(await page.evaluate(() => window.__v9.soundMode()));
  await page.click('.sound-btn');
  modes.push(await page.evaluate(() => window.__v9.soundMode()));
  assert(modes.join(',') === 'all,sfx,off,all', `sound cycle ${modes.join(',')}`);

  // 5) 抽卡触发 SFX 资源
  await page.evaluate(() => window.__v9.setTab('field'));
  await page.evaluate(() => window.__v9.addCurrency(2000, 0));
  await page.evaluate(() => window.__v9.spin());
  await page.evaluate(() => window.__v9.settleNow());
  await page.waitForTimeout(900);
  const leverKey = [...assets.keys()].find((k) => k.includes('lever-pull.wav'));
  const tickKey = [...assets.keys()].find((k) => k.includes('reel-tick.wav'));
  assert(leverKey, 'lever-pull SFX fetched');
  assert(tickKey, 'reel-tick SFX fetched');

  // 6) 三幕 Bliss 滤镜
  await page.evaluate(() => window.__v9.debugSetWave(6));
  await page.waitForTimeout(700);
  await shot('1920-bliss-dusk');
  await page.evaluate(() => window.__v9.debugSetWave(8));
  await page.waitForTimeout(700);
  await shot('1920-bliss-night');

  assert(errors.length === 0, `page errors: ${errors.join(' | ')}`);
  log('ALL PASS');
} finally {
  if (browser) await browser.close();
  server.kill();
}
