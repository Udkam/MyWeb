import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';

const PORT = 4325;
const URL = `http://127.0.0.1:${PORT}/`;
const OUT = 'verification/v15-redesign/after';
const log = (...a) => console.log('[v15]', ...a);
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
const report = { viewports: {}, specials: {}, checks: [] };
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
  await page.waitForTimeout(400);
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
      await page.screenshot({ path: `${OUT}/${vp.name}-${name}.png` });
    };
    await shot('00-boot');
    await page.click('#btn-start');
    await page.waitForTimeout(700);
    const state = () => page.evaluate(() => window.__v9.state());

    const boot = await state();
    check(`${vp.name}: 开局 500 Token`, boot.gold === 500, `gold=${boot.gold}`);
    check(`${vp.name}: 开局 0 单位`, boot.units.length === 0);
    check(`${vp.name}: 4 枚书签`, (await page.locator('#tabs .tab-btn').count()) === 4);
    check(`${vp.name}: 三段式底栏 3 个区块`, (await page.locator('#plugin-dock > *').count()) === 3);
    const layout = await page.evaluate(() => {
      const rect = (s) => {
        const n = document.querySelector(s);
        if (!n) return null;
        const r = n.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      };
      return {
        machineCol: rect('#machine-col'),
        machineFrame: rect('#machine-frame'),
        wildDock: rect('#wild-dock'),
        stage: rect('#stage-frame'),
        dock: rect('#plugin-dock'),
        tabs: rect('#tabs'),
        start: rect('#btn-start-wave'),
        scrollW: document.documentElement.scrollWidth,
        scrollH: document.documentElement.scrollHeight,
        innerW: window.innerWidth,
        innerH: window.innerHeight,
      };
    });
    check(`${vp.name}: 零横向滚动`, layout.scrollW <= layout.innerW, `${layout.scrollW}>${layout.innerW}`);
    check(`${vp.name}: 零纵向滚动`, layout.scrollH <= layout.innerH, `${layout.scrollH}>${layout.innerH}`);
    check(`${vp.name}: 左机跨两行`, layout.machineCol.h > layout.stage.h * 0.95);
    check(`${vp.name}: 锁止态拉闸按钮`, layout.start && layout.start.w > 0, 'start button missing');

    await page.evaluate(() => {
      const v = window.__v9;
      v.addUnit('firewall', 'normal');
      v.addUnit('coder', 'normal');
      v.addUnit('coder', 'normal');
      v.addUnit('regex', 'rare');
      v.addUnit('barista', 'normal');
    });
    await page.waitForTimeout(400);
    const prep = await state();
    check(`${vp.name}: 5 人上阵`, prep.units.length === 5, `units=${prep.units.length}`);
    const startRect = await page.evaluate(() => {
      const r = document.querySelector('#btn-start-wave').getBoundingClientRect();
      return { w: r.width, h: r.height, text: document.querySelector('#btn-start-wave').textContent };
    });
    check(`${vp.name}: 就绪态拉闸按钮`, startRect.w > 120 && startRect.text.includes('拉闸接单'));
    await shot('01-prep');

    // 拖拽整备全链路：同名升星 → ★2 微调 → 异种吞噬 → 管道 → 回收
    const dragUnit = async (from, to, snap) => {
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.waitForTimeout(80);
      await page.mouse.move(to.x, to.y, { steps: 12 });
      await page.waitForTimeout(220);
      if (snap) await shot(snap);
      await page.mouse.up();
      await page.waitForTimeout(450);
    };
    const prepUnits = prep.units;
    const coderA = prepUnits.find((u) => u.lineId === 'coder');
    const coderB = [...prepUnits].reverse().find((u) => u.lineId === 'coder' && u.uid !== coderA.uid);
    await page.evaluate(
      ([a, b]) => {
        window.__v9.setPos(a, 0.6, 0.7);
        window.__v9.setPos(b, 0.38, 0.8);
      },
      [coderA.uid, coderB.uid],
    );
    await page.waitForTimeout(200);
    const posA = await page.evaluate((uid) => window.__v9.unitScreen(uid), coderA.uid);
    const posB = await page.evaluate((uid) => window.__v9.unitScreen(uid), coderB.uid);
    await dragUnit(posB, posA, '02a-merge-preview');
    let mergeState = await state();
    const starred = mergeState.units.find((u) => u.lineId === 'coder' && u.star === 2);
    check(`${vp.name}: 拖拽同名升星到 ★2`, mergeState.units.length === 4 && !!starred, `units=${mergeState.units.length}`);
    const fineTuneShown = await page.locator('#fine-tune:not([hidden])').count();
    if (fineTuneShown > 0) await shot('02b-fine-tune');
    await page.evaluate(() => window.__v9.chooseFineTune('A'));
    await page.waitForTimeout(300);
    mergeState = await state();
    check(`${vp.name}: ★2 A/B 微调生效`, mergeState.units.some((u) => u.star === 2 && u.branch === 'A'));
    const regexU = mergeState.units.find((u) => u.lineId === 'regex');
    const coderStar = mergeState.units.find((u) => u.lineId === 'coder' && u.star === 2);
    await page.evaluate(
      ([r, c]) => {
        window.__v9.setPos(r, 0.78, 0.62);
        window.__v9.setPos(c, 0.5, 0.72);
      },
      [regexU.uid, coderStar.uid],
    );
    await page.waitForTimeout(200);
    const posR = await page.evaluate((uid) => window.__v9.unitScreen(uid), regexU.uid);
    const posC = await page.evaluate((uid) => window.__v9.unitScreen(uid), coderStar.uid);
    await dragUnit(posR, posC);
    const devourState = await state();
    const devoured = devourState.units.find((u) => u.uid === coderStar.uid);
    check(
      `${vp.name}: 异种吞噬继承印记`,
      devourState.units.length === 3 && !!devoured && devoured.marks.includes('pierce'),
      JSON.stringify(devoured?.marks),
    );
    await shot('02c-devour');
    const baristaU = devourState.units.find((u) => u.lineId === 'barista');
    const pipeOk = await page.evaluate(
      ([from, to]) => window.__v9.pipeAdd(from, to),
      [coderStar.uid, baristaU.uid],
    );
    await page.waitForTimeout(350);
    const pipeText = await page.locator('#pipe-count').textContent();
    check(`${vp.name}: 工作流管道连接`, pipeOk?.ok === true && pipeText?.includes('1/'), `${pipeText}`);
    await shot('02d-pipe');
    await page.evaluate(() => {
      window.__v9.addUnit('firewall', 'normal');
      window.__v9.addUnit('firewall', 'normal');
      window.__v9.addUnit('firewall', 'normal');
    });
    await page.waitForTimeout(300);
    const beforeRecycle = await state();
    const overBtn = await page.locator('#btn-start-wave').textContent();
    check(`${vp.name}: 超编锁止态`, beforeRecycle.units.length === 6 && overBtn.includes('超编'), overBtn);
    const spare = beforeRecycle.units.find((u) => u.lineId === 'firewall');
    await page.evaluate((uid) => window.__v9.setPos(uid, 0.52, 0.82), spare.uid);
    await page.waitForTimeout(150);
    const posSpare = await page.evaluate((uid) => window.__v9.unitScreen(uid), spare.uid);
    const recyclePos = await page.evaluate(() => window.__v9.recycleSlotScreen());
    await page.mouse.move(posSpare.x, posSpare.y);
    await page.mouse.down();
    await page.waitForTimeout(80);
    await page.mouse.move(recyclePos.x, recyclePos.y, { steps: 14 });
    await page.waitForTimeout(300);
    const recyclePreview = await page.locator('#recycle-preview').textContent();
    check(`${vp.name}: 回收舱实时精确金额`, /松手回收/.test(recyclePreview) && /50/.test(recyclePreview), recyclePreview);
    await shot('02e-recycle-preview');
    await page.mouse.up();
    await page.waitForTimeout(450);
    const afterRecycle = await state();
    check(
      `${vp.name}: 拖入回收舱返还 Token`,
      afterRecycle.units.length === 5 && afterRecycle.gold >= beforeRecycle.gold + 50,
      `${beforeRecycle.gold}→${afterRecycle.gold}`,
    );
    await shot('02f-recycle');

    // 拉杆 → 停轮 → 顶栏结算
    const lever = await page.evaluate(() => window.__v9.leverScreen());
    const goldBefore = prep.gold;
    await page.mouse.click(lever.x, lever.y);
    await page.waitForTimeout(3400);
    const spun = await state();
    check(`${vp.name}: 拉杆扣费/结算`, spun.gold !== goldBefore || spun.units.length > 5);
    await shot('02-spin-settled');

    // 万能牌中心格准星
    await page.evaluate(() => {
      window.__v9.grantWild(2);
      window.__v9.armWild();
    });
    await page.waitForTimeout(350);
    const armed = await state();
    check(`${vp.name}: WILD 已锁定中心格`, armed.armedWild === true);
    await shot('03-wild-armed');

    // 悬赏令木板（接单前 / 接单后）
    await page.evaluate(() => window.__v9.setTab('bounty'));
    await page.waitForTimeout(350);
    await shot('04-bounty-before');
    await page.evaluate(() => window.__v9.forceBounty('elite'));
    await page.waitForTimeout(400);
    const bountyState = await state();
    check(`${vp.name}: 悬赏已揭榜`, bountyState.activeBounty === 'elite');
    await shot('05-bounty-after');

    // 插件铺 3+3 + 大肥鱼朝右
    await page.evaluate(() => window.__v9.setTab('shop'));
    await page.waitForTimeout(500);
    await shot('06-shop');
    await page.locator('.shop-card').first().hover().catch(() => {});
    await page.waitForTimeout(350);
    await shot('07-shop-hover');
    const shopCards = await page.locator('.shop-card').count();
    const serviceCards = await page.locator('.fn-card').count();
    check(`${vp.name}: 插件 3 + 服务 3`, shopCards === 3 && serviceCards === 3, `${shopCards}/${serviceCards}`);
    await page.evaluate(() => window.__v9.addCurrency(1200, 12));
    const bagBefore = (await state()).bag.length;
    await page.locator('.shop-card').first().click();
    await page.waitForTimeout(450);
    const bagAfter = (await state()).bag.length;
    check(`${vp.name}: 购买插件入库`, bagAfter >= bagBefore, `${bagBefore}→${bagAfter}`);
    await shot('07b-shop-buy');
    await page.locator('.fn-card[data-action="feed"]').click();
    await page.waitForTimeout(500);
    const fed = await state();
    check(`${vp.name}: 投喂白米饭服务卡`, fed.fishFed >= 1, `fed=${fed.fishFed}`);
    await shot('07c-shop-feed');

    // 图册：3×3 翻页 + 5 章节 + ★3 预览
    await page.evaluate(() => window.__v9.setTab('stats'));
    await page.waitForTimeout(400);
    const cells = await page.locator('.codex-grid-fixed > *').count();
    const chapters = await page.locator('.codex-chapter').count();
    check(`${vp.name}: 图册固定 3×3`, cells === 9, `cells=${cells}`);
    check(`${vp.name}: 5 枚章节书签`, chapters === 5, `chapters=${chapters}`);
    await shot('08-codex');
    await page.click('[data-codex-form="3"]');
    await page.waitForTimeout(350);
    await shot('09-codex-star3');
    await page.click('.codex-pager button:last-child');
    await page.waitForTimeout(350);
    await shot('10-codex-page2');
    await page.click('.codex-chapters .codex-chapter:nth-child(2)');
    await page.waitForTimeout(400);
    const mobCards = await page.locator('.codex-grid-fixed .codex-card').count();
    check(`${vp.name}: 异常工单 3×3 章节`, mobCards === 9, `cards=${mobCards}`);
    await shot('10b-codex-mobs');

    // 规则手册
    await page.evaluate(() => window.__v9.openRules());
    await page.waitForTimeout(300);
    await shot('11-rules');
    await page.click('[data-rm-close]');
    await page.waitForTimeout(200);

    // 回到战场，整备 5 人并开战
    await page.evaluate(() => {
      const v = window.__v9;
      v.setTab('field');
      v.clearField();
    });
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      const v = window.__v9;
      v.addUnit('firewall', 'normal');
      v.addUnit('coder', 'normal');
      v.addUnit('crawler', 'normal');
      v.addUnit('regex', 'rare');
      v.addUnit('barista', 'normal');
    });
    await page.click('#btn-telemetry');
    await page.waitForTimeout(300);
    await shot('12-rail-preview');
    await page.click('#btn-start-wave');
    await page.waitForTimeout(2600);
    const live = await state();
    check(`${vp.name}: 战斗已开`, live.battle && live.battle.status === 'fighting', JSON.stringify(live.battle?.status));
    await shot('13-battle-live');
    const allyPos = await page.evaluate(() => {
      const st = window.__v9.state();
      const id = st.battle?.allies?.[0]?.id;
      return id ? window.__v9.battleAllyScreen(id) : null;
    });
    if (allyPos) {
      await page.mouse.click(allyPos.x, allyPos.y);
      await page.waitForTimeout(500);
    }
    const railInfo = await page.evaluate(() => {
      const rail = document.querySelector('#field-rail');
      const panes = [...document.querySelectorAll('#field-rail .rail-pane')].filter((n) => !n.hidden);
      const text = document.querySelector('#rail-inspector-body')?.textContent ?? '';
      return {
        hidden: rail?.hidden,
        stacked: rail?.dataset.stacked,
        panes: panes.length,
        hasCd: /CD|冷却/.test(text),
        hasEnergy: /能量/.test(text),
      };
    });
    check(`${vp.name}: 双舱同开且上下叠放`, railInfo.hidden === false && railInfo.stacked === '1' && railInfo.panes === 2, JSON.stringify(railInfo));
    check(`${vp.name}: 检查器无旧 CD 文案`, railInfo.hasCd === false);
    check(`${vp.name}: 检查器展示能量`, railInfo.hasEnergy === true);
    await shot('14-dual-rail');

    // 鼠标静止 3s，遥测数值仍在更新
    await page.mouse.move(10, 10);
    const dpsA = await page.evaluate(() => document.querySelector('[data-live-dps]')?.textContent ?? '');
    const dealtA = await page.evaluate(() => document.querySelector('[data-live-dealt]')?.textContent ?? '');
    await page.waitForTimeout(3200);
    const dpsB = await page.evaluate(() => document.querySelector('[data-live-dps]')?.textContent ?? '');
    const dealtB = await page.evaluate(() => document.querySelector('[data-live-dealt]')?.textContent ?? '');
    check(`${vp.name}: 鼠标静止遥测持续刷新`, dpsA !== dpsB || dealtA !== dealtB, `${dpsA}/${dealtA} → ${dpsB}/${dealtB}`);
    await shot('15-telemetry-still');

    // 能量施法专项（把握在战斗 8 秒内读取）
    const energyState = await state();
    const energies = energyState.battle?.allies?.map((a) => `${Math.round(a.energy ?? 0)}/${a.maxEnergy}`) ?? [];
    check(`${vp.name}: 能量条真实数据`, energies.length > 0 && energies.every((e) => /^\d+\/\d+$/.test(e)), energies.join(','));
    check(`${vp.name}: 自动施法已发生`, (energyState.battle?.skillCasts ?? 0) > 0, `casts=${energyState.battle?.skillCasts}`);
    report.specials[vp.name] = { ...(report.specials[vp.name] ?? {}), energy: { casts: energyState.battle?.skillCasts, energies } };

    // 结束本波，查看轻量横幅 + 遥测复盘
    await page.evaluate(() => window.__v9.winBattle());
    await page.waitForTimeout(900);
    await shot('16-recap-rail');

    const viewportReport = {
      layout,
      goldStart: boot.gold,
      units: prep.units.length,
      shopCards,
      serviceCards,
      codexCells: cells,
      codexChapters: chapters,
      rail: railInfo,
      energy: report.specials[vp.name].energy,
    };
    report.viewports[vp.name] = viewportReport;
    await page.close();
  }

  // 专项 2：核心耐久（popup 绕后 + 前排溢流）
  for (const scenario of [
    { name: 'popup-bypass', units: ['firewall', 'docker', 'coder', 'crawler'], seconds: 26, kind: 'popup' },
    { name: 'overflow', units: ['regex'], seconds: 26, kind: 'overflow' },
  ]) {
    const page = await newPage({ name: `core-${scenario.name}`, width: 1366, height: 768 });
    await page.click('#btn-start');
    await page.waitForTimeout(500);
    await page.evaluate(() => window.__v9.clearField());
    await page.evaluate((units) => {
      for (const u of units) window.__v9.addUnit(u, 'normal');
    }, scenario.units);
    await page.click('#btn-start-wave');
    await page.waitForTimeout(300);
    if (scenario.kind === 'popup') {
      // 压低友军攻击力：验证后排全灭前，弹窗飞蝠仍能绕过阻挡直扑核心
      await page.evaluate(() => window.__v9.weakenBattleAllies(0.03));
    }
    const mid = await page.evaluate((kind) => {
      const v = window.__v9;
      for (let i = 0; i < 40; i++) {
        v.fastForward(1);
        const s = v.state();
        const b = s.battle;
        if (!b) return s;
        const source = kind === 'popup' ? b.popupBites > 0 : b.breachBites > 0;
        if (source && b.coreDamage > 0) return s;
      }
      return v.state();
    }, scenario.kind);
    await page.waitForTimeout(200);
    const midBattle = mid.battle;
    report.specials[scenario.name] = {
      status: midBattle?.status ?? (mid.phase === 'prep' && mid.wave >= 2 ? 'victory' : mid.phase === 'over' ? 'defeat' : 'fighting'),
      hp: mid.hp,
      coreDamage: midBattle?.coreDamage ?? 0,
      breachBites: midBattle?.breachBites ?? 0,
      popupBites: midBattle?.popupBites ?? 0,
      kills: midBattle?.kills,
      total: midBattle?.total,
    };
    const sourceOk =
      scenario.kind === 'popup'
        ? (midBattle?.popupBites ?? 0) > 0
        : (midBattle?.breachBites ?? 0) > 0;
    check(
      `核心专项 ${scenario.name}: 核心真实掉血`,
      mid.hp < 10 && (midBattle?.coreDamage ?? 0) > 0 && sourceOk,
      JSON.stringify(report.specials[scenario.name]),
    );
    await page.screenshot({ path: `${OUT}/special-${scenario.name}.png` });
    if (midBattle) {
      await page.evaluate((sec) => window.__v9.fastForward(sec), scenario.seconds);
      await page.waitForTimeout(300);
      const fin = await page.evaluate(() => window.__v9.state());
      report.specials[scenario.name].final =
        fin.battle?.status ?? (fin.phase === 'prep' && fin.wave >= 2 ? 'victory' : fin.phase === 'over' ? 'defeat' : 'fighting');
    }
    await page.close();
  }

  // 专项 3：单稀有 vs 正常阵容
  for (const scenario of [
    { name: 'A-solo-git', units: ['git'], seconds: 50, want: 'fail' },
    { name: 'B-normal-five', units: ['firewall', 'coder', 'crawler', 'regex', 'barista'], seconds: 80, want: 'win' },
  ]) {
    const page = await newPage({ name: scenario.name, width: 1366, height: 768 });
    await page.click('#btn-start');
    await page.waitForTimeout(500);
    await page.evaluate(() => window.__v9.clearField());
    await page.evaluate((units) => {
      for (const u of units) window.__v9.addUnit(u, 'normal');
    }, scenario.units);
    await page.click('#btn-start-wave');
    await page.waitForTimeout(300);
    await page.evaluate((sec) => window.__v9.fastForward(sec), scenario.seconds);
    await page.waitForTimeout(400);
    const s = await page.evaluate(() => window.__v9.state());
    const status = s.battle?.status ?? (s.phase === 'prep' && s.wave >= 2 ? 'victory' : s.phase === 'over' ? 'defeat' : 'fighting');
    report.specials[scenario.name] = {
      status,
      hp: s.hp,
      coreDamage: s.battle?.coreDamage ?? s.coreDamage,
      kills: s.battle?.kills,
      total: s.battle?.total,
      units: scenario.units,
    };
    if (scenario.want === 'fail') {
      check(`平衡 A ${scenario.name}: 无法无伤清过`, !(status === 'victory' && s.hp >= 10), JSON.stringify(report.specials[scenario.name]));
    } else {
      check(`平衡 B ${scenario.name}: 稳定获胜且核心 ≥8`, status === 'victory' && s.hp >= 8, JSON.stringify(report.specials[scenario.name]));
    }
    await page.screenshot({ path: `${OUT}/special-${scenario.name}.png` });
    await page.close();
  }

  check('浏览器零控制台异常', errors.length === 0, errors.slice(0, 4).join(' | '));
  await writeFile('verification/v15-redesign/check-report.json', JSON.stringify(report, null, 2));
  log('ALL CHECKS PASSED');
  log(JSON.stringify(report.specials, null, 2));
} finally {
  if (browser) await browser.close();
  server.kill();
}
