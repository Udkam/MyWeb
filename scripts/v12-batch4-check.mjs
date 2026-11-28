import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const PORT = 4197;
const URL = `http://127.0.0.1:${PORT}/`;
const OUT = 'verification/v12-batch4';
const SIZES = [
  { w: 1920, h: 1080 },
  { w: 1440, h: 900 },
  { w: 1280, h: 800 },
  { w: 1024, h: 768 },
];
const log = (...a) => console.log('[batch4]', ...a);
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
  await page.waitForTimeout(500);
  await page.click('#btn-start');
  await page.waitForTimeout(1600);

  // ── 新手引导 4 步 ─────────────────────────────────────────
  let st = await state();
  assert(st.onboardingStep === 0, `onboarding starts at step 0, got ${st.onboardingStep}`);
  await shot('01-onboarding-step1');
  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => document.querySelector('[data-ob-next]')?.click());
    await page.waitForTimeout(220);
  }
  const obStep = (await state()).onboardingStep;
  assert(obStep === 3, `reached 4th step, got ${obStep}`);
  await shot('02-onboarding-step4');
  await page.evaluate(() => document.querySelector('[data-ob-next]')?.click());
  await page.waitForTimeout(250);
  const seen = await page.evaluate(() => localStorage.getItem('subagent-os.onboarding.v1'));
  assert(seen === '1', 'onboarding seen flag persisted');

  // ── 规则手册 & 重播引导 ───────────────────────────────────
  await page.keyboard.press('h');
  await page.waitForTimeout(300);
  assert(await page.evaluate(() => !document.getElementById('rules-modal').hidden), 'rules opened by H');
  await shot('03-rules');
  await page.evaluate(() => document.querySelector('[data-rm-replay]')?.click());
  await page.waitForTimeout(400);
  assert((await state()).onboardingStep === 0, 'rules can replay onboarding');
  await page.evaluate(() => window.__v9.finishOnboarding());

  // ── 插件铺委托：无效沟通清理 / 大肥鱼 / 养蛊 ───────────────
  await page.evaluate(() => window.__v9.setCatQuest('noise'));
  await page.evaluate(() => window.__v9.removeSymbol('noise'));
  await page.evaluate(() => window.__v9.setTab('shop'));
  await page.waitForTimeout(300);
  const q0 = await state();
  assert(q0.catQuest === 'noise' && q0.catQuestClaimed === false, 'noise quest active');
  assert(await page.evaluate(() => !document.querySelector('[data-cat-claim]')?.disabled), 'noise quest claim enabled');
  const gemsBefore = q0.gems;
  await page.evaluate(() => document.querySelector('[data-cat-claim]')?.click());
  await page.waitForTimeout(300);
  const q1 = await state();
  assert(q1.catQuestClaimed === true && q1.gems >= gemsBefore + 1, 'noise quest claimed + gem');

  await page.evaluate(() => window.__v9.setCatQuest('fish'));
  await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelector('[data-feed-fish]')?.click());
  await page.waitForTimeout(250);
  await page.evaluate(() => document.querySelector('[data-feed-fish]')?.click());
  await page.waitForTimeout(400);
  const q2 = await state();
  assert(q2.fishFed === 2 && q2.catQuestClaimed === true, 'fat fish fed twice and claimed');
  assert(q2.eggs.includes('fat_fish'), 'fat fish egg unlocked');
  await shot('04-shop-quest-fish');

  await page.evaluate(() => {
    const uid = window.__v9.addUnit('coder', 'rare');
    const s = window.__v9.state();
    window.__v9.boostUnit(s.units[0].uid, 2, 10, ['cleave', 'haste']);
    window.__v9.setCatQuest('marks');
    void uid;
  });
  await page.waitForTimeout(350);
  const q3 = await state();
  assert(q3.catQuest === 'marks', 'marks quest active');
  assert(await page.evaluate(() => !document.querySelector('[data-cat-claim]')?.disabled), 'marks quest ready with 2 marks');
  await page.evaluate(() => document.querySelector('[data-cat-claim]')?.click());
  await page.waitForTimeout(300);
  assert((await state()).catQuestClaimed === true, 'marks quest claimed');

  // ── RESTART 完整回退新增备战状态 ──────────────────────────
  await page.evaluate(() => window.__v9.restartPrep());
  await page.waitForTimeout(500);
  const r0 = await state();
  assert(r0.gold === 300, `restart restores gold 300, got ${r0.gold}`);
  assert(r0.catQuestClaimed === false && r0.fishFed === 0, 'restart rolls back cat quest state');
  assert(r0.units.length === 0, 'restart restores empty roster');
  assert(r0.popLock === 0 && r0.tempLocked === false && r0.healNerf === false, 'restart clears bounty locks');

  // ── 悬赏代价互斥验证 ──────────────────────────────────────
  await page.evaluate(() => window.__v9.clearBounty());
  let before = await state();
  await page.evaluate(() => window.__v9.forceBounty('sla'));
  let after = await state();
  assert(after.activeBounty === 'sla' && after.gold === before.gold - 80, 'SLA stake 80 token');

  await page.evaluate(() => window.__v9.clearBounty());
  await page.evaluate(() => {
    window.__v9.addUnit('coder', 'rare');
    window.__v9.addUnit('regex', 'rare');
    window.__v9.addUnit('rag', 'rare');
    window.__v9.addUnit('firewall', 'rare');
  });
  await page.waitForTimeout(200);
  await page.evaluate(() => window.__v9.forceBounty('multiclass'));
  const mul = await state();
  assert(mul.popLock === 3 && mul.units.filter((u) => !u.bench).length === 3, 'pop locked to 3 & excess benched');

  await page.evaluate(() => window.__v9.clearBounty());
  await page.evaluate(() => window.__v9.forceBounty('overclock'));
  const ov = await state();
  assert(ov.tempLocked === true && ov.temp === 2, 'overclock locks heat mode');
  await page.evaluate(() => window.__v9.setTemp(0));
  assert((await state()).temp === 2, 'locked temp cannot change');

  await page.evaluate(() => window.__v9.clearBounty());
  await page.evaluate(() => window.__v9.forceBounty('pipeline'));
  assert((await state()).healNerf === true, 'pipeline heal/shield nerf active');

  await page.evaluate(() => window.__v9.clearBounty());
  const devourOk = await page.evaluate(() => window.__v9.forceBounty('devour2'));
  assert(devourOk === false, 'devour2 requires a devour first');

  // 重置到干净备战，构筑多分辨率验证阵容
  await page.evaluate(() => window.__v9.restartPrep());
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    window.__v9.addUnit('coder', 'legendary');
    window.__v9.addUnit('firewall', 'epic');
    window.__v9.addUnit('regex', 'epic');
    window.__v9.addUnit('rag', 'rare');
    const s = window.__v9.state();
    window.__v9.boostUnit(s.units[0].uid, 3, 120, ['cleave', 'haste', 'crit']);
    window.__v9.boostUnit(s.units[1].uid, 2, 30, ['block']);
    window.__v9.setPos(s.units[0].uid, 0.6, 0.62);
    window.__v9.setPos(s.units[1].uid, 0.5, 0.78);
    window.__v9.setPos(s.units[2].uid, 0.3, 0.6);
    window.__v9.setPos(s.units[3].uid, 0.2, 0.7);
    window.__v9.debugSetWave(2);
  });
  await page.waitForTimeout(500);

  const geometry = async () =>
    page.evaluate(() => {
      const R = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height };
      };
      const clipped = (sel) =>
        [...document.querySelectorAll(sel)].map((el) => ({
          text: (el.textContent || '').trim().slice(0, 26),
          sw: el.scrollWidth,
          cw: el.clientWidth,
          sh: el.scrollHeight,
          ch: el.clientHeight,
        }));
      return {
        stage: R('#stage-frame'),
        prompt: R('#prompt-bar'),
        wave: R('#wave-progress'),
        shopRight: R('.shop-right'),
        insp: R('#shop-inspector'),
        rowP: R('.shop-row-plugins'),
        rowT: R('.shop-row-tools'),
        footer: R('.shop-footer'),
        quest: R('.shop-quest'),
        bench: R('#bench-wrap'),
        benchBar: R('#bench-bar'),
        actions: R('.stage-bottom-actions'),
        tabs: clipped('.codex-tab'),
        promptChips: clipped('.prompt-chip'),
        actionTexts: clipped('.stage-action b, .stage-action small'),
        shopNames: clipped('.shop-card .item-name-sm'),
        toolTexts: clipped('.fn-card .fn-label, .fn-card .fn-desc'),
        book: R('.codex-book'),
        report: R('#battle-report'),
        play: R('#btn-battle'),
        overflow: {
          sw: document.documentElement.scrollWidth,
          cw: document.documentElement.clientWidth,
          sh: document.documentElement.scrollHeight,
          ch: document.documentElement.clientHeight,
        },
      };
    });
  const intersect = (a, b) => !!(a && b && a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1);

  for (const size of SIZES) {
    await page.setViewportSize({ width: size.w, height: size.h });
    await page.waitForTimeout(650);
    await page.evaluate(() => window.__v9.setTab('field'));
    await page.waitForTimeout(300);
    await shot(`10-field-${size.w}x${size.h}`);
    let g = await geometry();
    assert(g.overflow.sw === g.overflow.cw && g.overflow.sh === g.overflow.ch, `no page overflow @${size.w}`);
    assert(g.prompt && g.prompt.r <= g.stage.r + 1 && g.prompt.l >= g.stage.l - 1, `prompt inside stage @${size.w}`);
    assert(!intersect(g.prompt, g.wave), `prompt bar does not overlap wave progress @${size.w}`);
    assert(g.actions && g.actions.r <= g.stage.r + 80, `bottom actions within panel @${size.w}`);
    assert(g.promptChips.every((c) => c.sh <= c.ch + 1 && c.sw <= c.cw + 1), `prompt chips unclipped @${size.w}: ${JSON.stringify(g.promptChips)}`);
    assert(g.actionTexts.every((c) => c.sw <= c.cw + 1), `stage action text unclipped @${size.w}: ${JSON.stringify(g.actionTexts)}`);

    await page.evaluate(() => window.__v9.setTab('shop'));
    await page.waitForTimeout(400);
    await shot(`11-shop-${size.w}x${size.h}`);
    g = await geometry();
    assert(g.insp && g.rowP && g.rowT && g.footer, `shop blocks present @${size.w}`);
    assert(g.insp.b <= g.rowP.t + 1, `inspector above plugin row @${size.w}`);
    assert(g.rowP.b <= g.rowT.t + 1, `3-plugin row above 2-tool row @${size.w}`);
    assert(g.rowT.b <= g.footer.b + 1, `tool row above footer @${size.w}`);
    assert(g.quest && g.quest.r <= g.shopRight.l + 1, `quest card does not overlap right shelf @${size.w}`);
    assert(g.rowT.r <= g.shopRight.r + 1 && g.rowP.l >= g.shopRight.l - 1, `shop rows inside right shelf @${size.w}`);
    assert(g.shopNames.every((c) => c.sh <= c.ch + 2), `shop names/desc not cut @${size.w}: ${JSON.stringify(g.shopNames.filter((c) => c.sh > c.ch + 2))}`);
    assert(g.toolTexts.every((c) => c.sw <= c.cw + 1), `tool text unclipped @${size.w}: ${JSON.stringify(g.toolTexts)}`);

    await page.evaluate(() => window.__v9.setTab('stats'));
    await page.waitForTimeout(400);
    await shot(`12-codex-${size.w}x${size.h}`);
    g = await geometry();
    assert(g.tabs.every((c) => c.sh <= c.ch + 1 && c.sw <= c.cw + 1), `codex tabs unclipped @${size.w}: ${JSON.stringify(g.tabs)}`);
    assert(g.book && g.book.l >= 0 && g.book.r <= size.w + 1, `codex book inside viewport @${size.w}`);
    await page.evaluate(() => document.querySelector('[data-cat="items"]')?.click());
    await page.waitForTimeout(300);
    await shot(`13-codex-items-${size.w}x${size.h}`);
    await page.evaluate(() => window.__v9.setTab('field'));
    await page.waitForTimeout(250);
  }

  // ── 战中实时战报 4 分辨率 ─────────────────────────────────
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    window.__v9.startBattle();
    window.__v9.fastForward(4.5);
  });
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__v9.toggleReport());
  await page.waitForTimeout(700);
  st = await state();
  assert(st.battle && st.reportOpen, 'report open in battle');
  assert(st.battle.eventLog.length >= 2, `event attribution log filled, got ${st.battle.eventLog.length}`);
  assert(st.battle.dpsWindow.length >= 1 && st.battle.totalDealt > 0, 'live DPS and damage tracked');
  await shot('20-report-live-1440x900');
  for (const size of SIZES) {
    await page.setViewportSize({ width: size.w, height: size.h });
    await page.waitForTimeout(500);
    await page.evaluate(() => window.__v9.setHp(10));
    const g = await geometry();
    assert(g.report, `report visible @${size.w}`);
    assert(g.report.l >= g.stage.l + g.stage.w * 0.5, `report keeps center clear @${size.w}: ${JSON.stringify(g.report)} vs ${JSON.stringify(g.stage)}`);
    assert(g.report.r <= g.stage.r + 1 && g.report.b <= g.stage.b + 1, `report inside stage @${size.w}`);
    if (size.w === 1920) await shot('21-report-live-1920x1080');
    if (size.w === 1280) await shot('22-report-live-1280x800');
    if (size.w === 1024) await shot('23-report-live-1024x768');
  }
  // 战斗结束后仍可查看战报回放，且不遮挡接单按钮
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__v9.winBattle());
  await page.waitForTimeout(1600);
  st = await state();
  assert(st.reportOpen === true, 'report remains open after battle');
  assert(st.onboardingStep === -1, 'onboarding stays dismissed');
  const gEnd = await geometry();
  assert(gEnd.play, 'play button visible in prep after battle');
  assert(!intersect(gEnd.report, gEnd.play), `report does not cover play button: ${JSON.stringify(gEnd.report)} vs ${JSON.stringify(gEnd.play)}`);
  await shot('24-report-after-battle');

  // 悬赏面板（底右浮层）与结算双按钮
  await page.evaluate(() => document.querySelector('[data-close-report]')?.click());
  await page.evaluate(() => document.querySelector('#btn-bounty')?.click());
  await page.waitForTimeout(350);
  assert(await page.evaluate(() => !document.getElementById('bounty-note').hidden), 'bounty popover opens');
  await shot('25-bounty-popover');
  await page.evaluate(() => document.querySelector('#btn-bounty')?.click());

  // 1024 布局最终确认
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.waitForTimeout(500);
  const finalLayout = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
    sh: document.documentElement.scrollHeight,
    ch: document.documentElement.clientHeight,
  }));
  assert(finalLayout.sw === finalLayout.cw && finalLayout.sh === finalLayout.ch, 'final 1024 no overflow');
  assert(errors.length === 0, `no runtime errors: ${errors.join(' | ')}`);
  log('BATCH 4 ALL CHECKS PASSED');
} finally {
  if (browser) await browser.close();
  server.kill();
}
