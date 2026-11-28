import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const PORT = 4218;
const URL = `http://127.0.0.1:${PORT}/`;
const OUT = 'verification/v15-redesign/_shots';

async function waitForServer(url, timeoutMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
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
server.stderr.on('data', (d) => process.stderr.write(d));
let browser;
const errors = [];
try {
  await waitForServer(URL);
  browser = await chromium.launch();
  for (const vp of [
    { name: '1920x1080', width: 1920, height: 1080 },
    { name: '1366x768', width: 1366, height: 768 },
  ]) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => errors.push(`[${vp.name}] pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`[${vp.name}] console: ${m.text()}`);
    });
    await page.addInitScript(() => {
      try {
        localStorage.setItem('subagent-os.onboarding.v1', '1');
      } catch {}
    });
    await page.goto(URL);
    await page.waitForTimeout(500);
    await page.click('#btn-start');
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${OUT}/${vp.name}-1-prep.png` });
    await page.evaluate(() => {
      const v = window.__v9;
      v.addUnit('firewall', 'normal');
      v.addUnit('coder', 'normal');
      v.addUnit('regex', 'rare');
      v.addUnit('barista', 'normal');
      v.addUnit('crawler', 'normal');
    });
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/${vp.name}-2-units.png` });
    await page.evaluate(() => window.__v9.setTab('bounty'));
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/${vp.name}-6-bounty.png` });
    await page.evaluate(() => window.__v9.setTab('shop'));
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${OUT}/${vp.name}-7-shop.png` });
    await page.evaluate(() => window.__v9.setTab('stats'));
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/${vp.name}-8-codex.png` });
    await page.click('[data-codex-form="3"]');
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/${vp.name}-9-codex-star3.png` });
    await page.click('.codex-chapters .codex-chapter:nth-child(2)');
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/${vp.name}-10-codex-mobs.png` });
    await page.evaluate(() => window.__v9.setTab('field'));
    await page.waitForTimeout(300);
    await page.click('#btn-telemetry');
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/${vp.name}-3-telemetry.png` });
    await page.click('#btn-start-wave');
    await page.waitForTimeout(5200);
    await page.screenshot({ path: `${OUT}/${vp.name}-4-battle.png` });
    await page.locator('#rail-telemetry').screenshot({ path: `${OUT}/${vp.name}-4b-telemetry-live.png` });
    const pos = await page.evaluate(() => {
      const st = window.__v9.state();
      const id = st.battle?.allies?.[0]?.id;
      return id ? window.__v9.battleAllyScreen(id) : null;
    });
    if (pos) {
      await page.mouse.click(pos.x, pos.y);
      await page.waitForTimeout(700);
      await page.screenshot({ path: `${OUT}/${vp.name}-5-dual-rail.png` });
    }
    const info = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const rect = (s) => {
        const n = q(s);
        if (!n) return null;
        const r = n.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      };
      return {
        layout: rect('#layout'),
        machineCol: rect('#machine-col'),
        machineFrame: rect('#machine-frame'),
        wildDock: rect('#wild-dock'),
        stage: rect('#stage-frame'),
        dock: rect('#plugin-dock'),
        tabs: rect('#tabs'),
        rail: rect('#field-rail'),
        startBtn: rect('#btn-start-wave'),
        telemetryBtn: rect('#btn-telemetry'),
        wave: rect('#wave-progress'),
        scrollW: document.documentElement.scrollWidth,
        scrollH: document.documentElement.scrollHeight,
      };
    });
    console.log(vp.name, JSON.stringify(info));
    await page.close();
  }
} finally {
  if (browser) await browser.close();
  server.kill();
}
if (errors.length) {
  console.log('ERRORS:', errors.slice(0, 12));
} else {
  console.log('NO CONSOLE ERRORS');
}
