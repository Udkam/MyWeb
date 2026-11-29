import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { cp, mkdir, readdir, writeFile } from 'node:fs/promises';

const PORT = 4337;
const URL = `http://127.0.0.1:${PORT}/`;
const BEFORE = 'verification/v16-upgrade/before';
const AFTER = 'verification/v16-upgrade/after';
const log = (...a) => console.log('[v16]', ...a);

async function waitForServer(url, timeoutMs = 30000) {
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

// 复制 v15 改前基线截图
await mkdir(BEFORE, { recursive: true });
await mkdir(AFTER, { recursive: true });
try {
  for (const f of await readdir('verification/v15-redesign/after')) {
    if (f.endsWith('.png')) await cp(`verification/v15-redesign/after/${f}`, `${BEFORE}/${f}`);
  }
} catch {
  log('v15 baseline screenshots missing, skip copy');
}

const server = spawn(
  process.execPath,
  ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'],
  { stdio: ['ignore', 'pipe', 'pipe'] },
);
server.stdout.on('data', () => {});
server.stderr.on('data', (d) => process.stderr.write(d));

let browser;
const errors = [];
const report = { viewports: {}, checks: [] };
const check = (name, ok, detail = '') => {
  report.checks.push({ name, ok, detail });
  if (!ok) throw new Error(`CHECK FAILED: ${name} ${detail}`);
};

const newPage = async (vp) => {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(`[${vp.name}] pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`[${vp.name}] console: ${m.text()}`);
  });
  await page.addInitScript(() => {
    try {
      localStorage.setItem('subagent-os.onboarding.v1', '1');
    } catch {
      /* ignore */
    }
  });
  await page.goto(URL);
  await page.waitForTimeout(700);
  return page;
};

try {
  await waitForServer(URL);
  browser = await chromium.launch();

  for (const vp of [
    { name: '1920x1080', width: 1920, height: 1080 },
    { name: '1366x768', width: 1366, height: 768 },
  ]) {
    const page = await newPage(vp);
    const shot = async (name) => {
      await page.screenshot({ path: `${AFTER}/${vp.name}-${name}.png` });
    };
    const state = () => page.evaluate(() => window.__v9.state());

    await shot('00-boot');
    await page.click('#btn-start');
    await page.waitForTimeout(700);
    const boot = await state();
    check(`${vp.name}: 开局 500 Token`, boot.gold === 500, `gold=${boot.gold}`);

    await page.evaluate(() => {
      const v = window.__v9;
      v.addUnit('firewall', 'rare');
      v.addUnit('coder', 'rare');
      v.addUnit('crawler', 'normal');
      v.addUnit('regex', 'epic');
      v.addUnit('barista', 'normal');
    });
    await page.waitForTimeout(450);

    // ── 几何不变量 ─────────────────────────────────────────
    const geo = await page.evaluate(() => {
      const rect = (s) => {
        const n = document.querySelector(s);
        if (!n) return null;
        const r = n.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), left: r.left, top: r.top, right: r.right, bottom: r.bottom, w: Math.round(r.width), h: Math.round(r.height) };
      };
      const v = window.__v9;
      return {
        scrollW: document.documentElement.scrollWidth,
        scrollH: document.documentElement.scrollHeight,
        innerW: innerWidth,
        innerH: innerHeight,
        pool: v.poolScreen(),
        ball: v.leverBallScreen(),
        gate: v.portalCrownScreen(),
        start: rect('#btn-start-wave'),
        wildDock: rect('#wild-dock'),
        rack: rect('.pd-rack'),
        rackSlots: document.querySelectorAll('#item-bar .tray-item').length,
        slotNos: document.querySelectorAll('#item-bar .slot-no').length,
        tacticalShadow: getComputedStyle(document.querySelector('.pd-rack')).borderRadius,
      };
    });
    check(`${vp.name}: 零横向滚动`, geo.scrollW <= geo.innerW, `${geo.scrollW}>${geo.innerW}`);
    check(`${vp.name}: 零纵向滚动`, geo.scrollH <= geo.innerH, `${geo.scrollH}>${geo.innerH}`);
    const poolGap = Math.hypot(geo.pool.x - geo.ball.x, geo.pool.y - geo.ball.y);
    check(`${vp.name}: [?] 与球杆球心距离 > 24px`, poolGap > 24, `${poolGap.toFixed(1)}px`);
    check(`${vp.name}: 下舱扩容 164~190px`, geo.wildDock.h >= 164 && geo.wildDock.h <= 190, `${geo.wildDock.h}px`);
    check(`${vp.name}: 8 槽硬件背板 + 01..08 微刻`, geo.rackSlots === 8 && geo.slotNos === 8 && !!geo.rack, `${geo.rackSlots}/${geo.slotNos}`);
    const clearance = geo.gate.y - geo.start.bottom;
    check(`${vp.name}: 开战横匾距门头 ≥20px`, clearance >= 20, `${clearance.toFixed(1)}px`);
    await shot('01-prep');

    // 拉杆动画中 [?] 防撞复检
    const lever = await page.evaluate(() => window.__v9.leverScreen());
    await page.mouse.click(lever.x, lever.y);
    await page.waitForTimeout(150);
    const liveGap = await page.evaluate(() => {
      const p = window.__v9.poolScreen();
      const b = window.__v9.leverBallLive();
      return Math.hypot(p.x - b.x, p.y - b.y);
    });
    check(`${vp.name}: 拉杆动画中 [?] 净空 > 24px`, liveGap > 24, `${liveGap.toFixed(1)}px`);
    await page.waitForTimeout(3200);
    await shot('02-spin-settled');

    // WILD 装填
    await page.evaluate(() => {
      window.__v9.grantWild(2);
      window.__v9.armWild();
    });
    await page.waitForTimeout(400);
    const armed = await state();
    check(`${vp.name}: WILD 装填锁定中心格`, armed.armedWild === true);
    await shot('03-wild-armed');

    // ★2 升星 → 微调 → ★3 进化 + 吞噬
    await page.evaluate(() => window.__v9.clearField());
    await page.evaluate(() => {
      const v = window.__v9;
      v.addUnit('firewall', 'rare');
      v.addUnit('coder', 'rare');
      v.addUnit('coder', 'rare');
      v.addUnit('regex', 'epic');
      v.addUnit('barista', 'normal');
    });
    await page.waitForTimeout(350);
    const units0 = (await state()).units;
    const coderA = units0.find((u) => u.lineId === 'coder');
    const coderB = [...units0].reverse().find((u) => u.lineId === 'coder' && u.uid !== coderA.uid);
    await page.evaluate(
      ([a, b]) => {
        window.__v9.setPos(a, 0.6, 0.7);
        window.__v9.setPos(b, 0.4, 0.8);
      },
      [coderA.uid, coderB.uid],
    );
    await page.waitForTimeout(200);
    const posA = await page.evaluate((uid) => window.__v9.unitScreen(uid), coderA.uid);
    const posB = await page.evaluate((uid) => window.__v9.unitScreen(uid), coderB.uid);
    await page.mouse.move(posB.x, posB.y);
    await page.mouse.down();
    await page.waitForTimeout(80);
    await page.mouse.move(posA.x, posA.y, { steps: 12 });
    await page.waitForTimeout(220);
    await page.mouse.up();
    await page.waitForTimeout(450);
    let mergeState = await state();
    check(`${vp.name}: 拖拽同名升星 ★2`, mergeState.units.some((u) => u.lineId === 'coder' && u.star === 2));
    if ((await page.locator('#fine-tune:not([hidden])').count()) > 0) {
      await page.evaluate(() => window.__v9.chooseFineTune('A'));
      await page.waitForTimeout(300);
    }
    const starred = (await state()).units.find((u) => u.lineId === 'coder' && u.star === 2);
    await page.evaluate((uid) => window.__v9.boostUnit(uid, 3, 140, ['cleave']), starred.uid);
    await page.waitForTimeout(500);
    const star3 = await state();
    check(`${vp.name}: ★3 进化形态`, star3.units.some((u) => u.lineId === 'coder' && u.star === 3));
    await shot('04-star3-evolve');
    const regexU = star3.units.find((u) => u.lineId === 'regex');
    await page.evaluate(
      ([r, c]) => {
        window.__v9.setPos(r, 0.8, 0.62);
        window.__v9.setPos(c, 0.52, 0.72);
      },
      [regexU.uid, starred.uid],
    );
    await page.waitForTimeout(200);
    const posR = await page.evaluate((uid) => window.__v9.unitScreen(uid), regexU.uid);
    const posC = await page.evaluate((uid) => window.__v9.unitScreen(uid), starred.uid);
    await page.mouse.move(posR.x, posR.y);
    await page.mouse.down();
    await page.waitForTimeout(80);
    await page.mouse.move(posC.x, posC.y, { steps: 12 });
    await page.waitForTimeout(220);
    await page.mouse.up();
    await page.waitForTimeout(450);
    const dev = await state();
    check(`${vp.name}: 异种吞噬继承印记`, dev.units.find((u) => u.uid === starred.uid)?.marks.includes('pierce') === true);
    await shot('05-devour');

    // ── 悬赏令 ─────────────────────────────────────────────
    await page.evaluate(() => window.__v9.setTab('bounty'));
    await page.waitForTimeout(500);
    await shot('04-bounty-before');
    const bountyGeo = await page.evaluate(() => {
      const posters = [...document.querySelectorAll('.bb-paper')].map((n) => {
        const r = n.getBoundingClientRect();
        const goal = n.querySelector('.bb-goal');
        const cost = n.querySelector('.bb-cost');
        return {
          h: Math.round(r.height),
          medal: !!n.querySelector('.bb-medal canvas'),
          medalW: n.querySelector('.bb-medal canvas')?.width ?? 0,
          loot: n.querySelectorAll('.bb-loot canvas').length,
          overflow: goal ? goal.scrollWidth - goal.clientWidth : 0,
          costOverflow: cost ? cost.scrollWidth - cost.clientWidth : 0,
        };
      });
      return { posters, seals: document.querySelectorAll('.bb-seal').length };
    });
    check(`${vp.name}: 悬赏海报黄金比例 ≤400px`, bountyGeo.posters.every((p) => p.h <= 402 && p.h >= 260), JSON.stringify(bountyGeo.posters.map((p) => p.h)));
    check(`${vp.name}: 12 类悬赏徽章 68px 渲染`, bountyGeo.posters.every((p) => p.medal && p.medalW === 68), JSON.stringify(bountyGeo.posters.map((p) => p.medalW)));
    check(`${vp.name}: 战利品图标栏存在`, bountyGeo.posters.every((p) => p.loot >= 1) && bountyGeo.seals === 3, JSON.stringify(bountyGeo.posters.map((p) => p.loot)));
    check(`${vp.name}: 悬赏文字无横向溢出`, bountyGeo.posters.every((p) => p.overflow <= 1 && p.costOverflow <= 1));
    await page.evaluate(() => window.__v9.forceBounty('elite'));
    await page.waitForTimeout(450);
    const stamped = await page.locator('.bb-stamped').count();
    check(`${vp.name}: 悬赏揭榜朱砂印`, stamped >= 1, `${stamped}`);
    await shot('05-bounty-after');

    // ── 插件铺 ─────────────────────────────────────────────
    await page.evaluate(() => window.__v9.setTab('shop'));
    await page.waitForTimeout(600);
    await shot('06-shop');
    const shopGeo = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.shop-card')].map((n) => {
        const r = n.getBoundingClientRect();
        const desc = n.querySelector('.item-desc');
        const name = n.querySelector('.item-name-sm');
        return {
          h: Math.round(r.height),
          overflow: Math.max(desc ? desc.scrollWidth - desc.clientWidth : 0, name ? name.scrollWidth - name.clientWidth : 0),
          socket: !!n.querySelector('.shop-socket canvas'),
          buy: !!n.querySelector('.shop-buy'),
        };
      });
      return {
        ledger: document.querySelectorAll('.shop-ledger').length,
        cards,
        services: document.querySelectorAll('.fn-card').length,
        serviceIcons: document.querySelectorAll('.fn-card .fn-icon canvas').length,
      };
    });
    check(`${vp.name}: 黑棕账本块已移除`, shopGeo.ledger === 0, `${shopGeo.ledger}`);
    check(`${vp.name}: 三层陈列柜 3+3`, shopGeo.cards.length === 3 && shopGeo.services === 3, `${shopGeo.cards.length}/${shopGeo.services}`);
    check(`${vp.name}: 盒装硬件卡含芯片槽与购买键`, shopGeo.cards.every((c) => c.socket && c.buy && c.h >= 180 && c.h <= 430), JSON.stringify(shopGeo.cards));
    check(`${vp.name}: 商店文字无横向溢出`, shopGeo.cards.every((c) => c.overflow <= 1));
    check(`${vp.name}: 服务卡 40px 像素插画`, shopGeo.serviceIcons === 3, `${shopGeo.serviceIcons}`);
    await page.locator('.shop-card').first().hover().catch(() => {});
    await page.waitForTimeout(350);
    await shot('07-shop-hover');

    // ── 技术图册 ───────────────────────────────────────────
    await page.evaluate(() => window.__v9.unlockCodexAll());
    await page.waitForTimeout(300);
    await page.evaluate(() => window.__v9.setTab('stats'));
    await page.waitForTimeout(500);
    await shot('08-codex');
    const codexRight = () =>
      page.evaluate(() => {
        const p = document.querySelector('.codex-page-right');
        if (!p) return null;
        const last = p.lastElementChild;
        return {
          sh: p.scrollHeight,
          ch: p.clientHeight,
          lastBottom: last ? Math.round(last.getBoundingClientRect().bottom) : 0,
          pageBottom: Math.round(p.getBoundingClientRect().bottom),
          cards: document.querySelectorAll('.codex-grid-fixed .codex-card').length,
          dots: document.querySelectorAll('.codex-card-dot').length,
          roles: document.querySelectorAll('.codex-card-role').length,
        };
      });
    let rightGeo = await codexRight();
    check(`${vp.name}: 图册左页 3×3 + 品质点/职业章`, rightGeo.cards === 9 && rightGeo.dots === 9, `${rightGeo.cards}/${rightGeo.dots}`);
    check(`${vp.name}: 图册右页零裁切（默认）`, rightGeo.sh <= rightGeo.ch + 2 && rightGeo.lastBottom <= rightGeo.pageBottom + 2, JSON.stringify(rightGeo));
    await page.click('[data-codex-form="2"][data-codex-branch="A"]');
    await page.waitForTimeout(350);
    rightGeo = await codexRight();
    check(`${vp.name}: 图册 ★2A 预览零裁切`, rightGeo.sh <= rightGeo.ch + 2, JSON.stringify(rightGeo));
    await shot('09b-codex-star2');
    await page.click('[data-codex-form="3"]');
    await page.waitForTimeout(400);
    rightGeo = await codexRight();
    check(`${vp.name}: 图册 ★3 预览零裁切`, rightGeo.sh <= rightGeo.ch + 2 && rightGeo.lastBottom <= rightGeo.pageBottom + 2, JSON.stringify(rightGeo));
    await shot('09-codex-star3');
    await page.click('.codex-chapters .codex-chapter:nth-child(2)');
    await page.waitForTimeout(500);
    await page.locator('.codex-grid-fixed .codex-card').first().click();
    await page.waitForTimeout(300);
    rightGeo = await codexRight();
    check(`${vp.name}: 异常工单页零裁切`, rightGeo.sh <= rightGeo.ch + 2, JSON.stringify(rightGeo));
    await shot('10b-codex-mobs');
    const bossFilter = page.locator('.codex-filter', { hasText: 'Boss' });
    if ((await bossFilter.count()) > 0) await bossFilter.first().click();
    await page.waitForTimeout(400);
    await page.locator('.codex-grid-fixed .codex-card').first().click();
    await page.waitForTimeout(350);
    rightGeo = await codexRight();
    check(`${vp.name}: Boss 图鉴页零裁切`, rightGeo.sh <= rightGeo.ch + 2, JSON.stringify(rightGeo));
    await shot('08b-codex-boss');

    // 精灵画布尺寸/像素占比抽检
    const audit = await page.evaluate(() => window.__v9.spriteAudit());
    const prism = new Set(['pnp', 'rsi', 'turing']);
    const heroOk = audit.heroes.every((s) => (prism.has(s.id) ? s.w === 56 : s.w === 48) && s.coverage >= 0.3);
    const enemyOk = audit.enemies.every((s) => (['legacy', 'howler', 'oom', 'cors'].includes(s.id) ? s.w === 48 : s.w === 44) && s.coverage >= 0.3);
    const finalBoss = new Set(['legacywall', 'dualpms', 'threeam', 'droptable', 'paperclip']);
    const bossOk = audit.bosses.every((s) => (finalBoss.has(s.id) ? s.w === 80 : s.w === 72) && s.coverage >= 0.3);
    const minHero = Math.min(...audit.heroes.map((s) => s.coverage));
    const minEnemy = Math.min(...audit.enemies.map((s) => s.coverage));
    const minBoss = Math.min(...audit.bosses.map((s) => s.coverage));
    check(`${vp.name}: 全部 17 角色画布 48/56 且非空 ≥30%`, audit.heroes.length === 17 && heroOk, JSON.stringify(audit.heroes.filter((s) => !(prism.has(s.id) ? s.w === 56 : s.w === 48) || s.coverage < 0.3)));
    check(`${vp.name}: 全部 16 工单画布 44/48 且非空 ≥30%`, audit.enemies.length === 16 && enemyOk, JSON.stringify(audit.enemies.filter((s) => s.coverage < 0.3)));
    check(`${vp.name}: 全部 10 Boss 画布 72/80 且非空 ≥30%`, audit.bosses.length === 10 && bossOk, JSON.stringify(audit.bosses.filter((s) => s.coverage < 0.3)));
    check(`${vp.name}: 像素覆盖率底线`, minHero >= 0.3 && minEnemy >= 0.3 && minBoss >= 0.3, `${minHero.toFixed(3)}/${minEnemy.toFixed(3)}/${minBoss.toFixed(3)}`);
    const sprites = { minHero: +minHero.toFixed(3), minEnemy: +minEnemy.toFixed(3), minBoss: +minBoss.toFixed(3) };

    // ── 规则手册 ───────────────────────────────────────────
    await page.evaluate(() => window.__v9.openRules());
    await page.waitForTimeout(400);
    await shot('11-rules');
    await page.click('[data-rm-close]');
    await page.waitForTimeout(250);

    // ── 混战 + Boss + 双舱 ─────────────────────────────────
    await page.evaluate(() => {
      const v = window.__v9;
      v.setTab('field');
      v.clearField();
    });
    await page.evaluate(() => {
      const v = window.__v9;
      v.addUnit('firewall', 'epic');
      v.addUnit('coder', 'epic');
      v.addUnit('crawler', 'rare');
      v.addUnit('regex', 'epic');
      v.addUnit('barista', 'rare');
    });
    await page.evaluate(() => {
      const v = window.__v9;
      v.forceBossPair('bsod', 'paperclip');
      v.debugSetWave(5);
    });
    await page.waitForTimeout(500);
    await page.click('#btn-start-wave');
    await page.waitForTimeout(600);
    let bossFound = false;
    for (let i = 0; i < 90; i++) {
      const s = await page.evaluate(() => {
        window.__v9.fastForward(0.5);
        return window.__v9.state();
      });
      if (!s.battle || s.battle.status !== 'fighting') break;
      if (s.battle.enemiesInfo.some((e) => e.isBoss && e.hp > 0)) {
        bossFound = true;
        break;
      }
    }
    await page.evaluate(() => window.__v9.spawnExtra(3, 'cors'));
    await page.waitForTimeout(500);
    check(`${vp.name}: Boss 波登场`, bossFound === true);
    await shot('13-battle-boss');
    await page.click('#btn-telemetry');
    await page.waitForTimeout(300);
    const allyPos = await page.evaluate(() => {
      const st = window.__v9.state();
      const id = st.battle?.allies?.[0]?.id;
      return id ? window.__v9.battleAllyScreen(id) : null;
    });
    if (allyPos) {
      await page.mouse.click(allyPos.x, allyPos.y);
      await page.waitForTimeout(450);
    }
    const railInfo = await page.evaluate(() => {
      const panes = [...document.querySelectorAll('#field-rail .rail-pane')].filter((n) => !n.hidden);
      const bar = document.querySelector('#btn-start-wave');
      return {
        panes: panes.length,
        startHidden: bar ? bar.hidden : true,
      };
    });
    check(`${vp.name}: 战报/检视双舱同开`, railInfo.panes === 2, JSON.stringify(railInfo));
    await shot('14-dual-rail');

    report.viewports[vp.name] = {
      poolGap: +poolGap.toFixed(1),
      liveGap: +liveGap.toFixed(1),
      clearance: +clearance.toFixed(1),
      wildDockHeight: geo.wildDock.h,
      sprites,
      bounty: bountyGeo.posters,
      shop: shopGeo.cards,
      codexRight: rightGeo,
    };
    await page.close();
  }

  check('浏览器零控制台异常', errors.length === 0, errors.slice(0, 4).join(' | '));
  await writeFile('verification/v16-upgrade/check-report.json', JSON.stringify(report, null, 2));
  log('ALL v16 CHECKS PASSED');
  log(JSON.stringify(report.viewports, null, 2));
} finally {
  if (browser) await browser.close();
  server.kill();
}
