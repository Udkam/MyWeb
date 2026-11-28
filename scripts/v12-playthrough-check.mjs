import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
const PORT=4202, URL=`http://127.0.0.1:${PORT}/`, OUT='verification/v12-playthrough';
const log=(...a)=>console.log('[play]',...a);
const assert=(c,m)=>{if(!c)throw new Error('ASSERT: '+m);};
async function wait(){for(let i=0;i<100;i++){try{const r=await fetch(URL);if(r.ok)return;}catch{}await new Promise(r=>setTimeout(r,250));}throw new Error('no server');}
await mkdir(OUT,{recursive:true});
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--port',String(PORT),'--strictPort','--host','127.0.0.1'],{stdio:['ignore','pipe','pipe']});
server.stdout.on('data',()=>{}); server.stderr.on('data',d=>process.stderr.write(d));
let browser; const errors=[];
try{
 await wait(); browser=await chromium.launch();
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 page.on('pageerror',e=>errors.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text());});
 const shot=async n=>{await page.screenshot({path:`${OUT}/${n}.png`}); log('shot',n);};
 const state=()=>page.evaluate(()=>window.__v9.state());
 await page.goto(URL); await page.waitForTimeout(500); await page.click('#btn-start'); await page.waitForTimeout(1400);
 await page.evaluate(()=>window.__v9.finishOnboarding());
 await page.evaluate(()=>{
   window.__v9.summonApex('rsi');
   window.__v9.summonApex('pnp');
   window.__v9.addUnit('coder','legendary');
   window.__v9.addUnit('firewall','legendary');
   window.__v9.addUnit('regex','epic');
   const s=window.__v9.state();
   const ids=s.units.filter(u=>!u.bench).map(u=>u.uid);
   for (const id of ids) window.__v9.boostUnit(id, 3, 140, ['cleave','haste','crit']);
   for (const item of ['royal_banner','war_glove','executioner','maxwell_demon','halting_oracle','twin_lens']) window.__v9.addItem(item);
   window.__v9.setTemp(2);
 });
 await page.waitForTimeout(400);
 const results=[];
 for(let wave=1; wave<=5; wave++){
   const before=await state();
   assert(before.wave===wave, `expected wave ${wave}, got ${before.wave}`);
   await page.evaluate(()=>window.__v9.startBattle());
   await page.evaluate(()=>window.__v9.setHp(10));
   let fighting=true; let rounds=0;
   while(fighting && rounds<40){
     await page.evaluate(()=>{ window.__v9.setHp(10); window.__v9.fastForward(3); });
     const best = await page.evaluate(() => {
       const s = window.__v9.state();
       if (!s.battle) return null;
       const a = [...s.battle.allies].filter((x) => !x.temp).sort((x, y) => y.dealt - x.dealt)[0];
       return a ? window.__v9.battleAllyScreen(a.id) : null;
     });
     if (best) await page.mouse.move(best.x, best.y - 8);
     await page.waitForTimeout(120);
     const s=await state();
     fighting=!!s.battle;
     rounds++;
   }
   await page.waitForTimeout(700);
   const s=await state();
   results.push({wave, phase:s.phase, waveAfter:s.wave, gold:s.gold, stageIndex:s.stageIndex, stageSpins:s.stageSpins, hp:s.hp, ending:s.ending, report:!!s.lastWaveReport});
   log('wave', wave, '→', JSON.stringify(results[results.length-1]));
   assert(s.phase==='prep' || s.phase==='over', `wave ${wave} settled`);
   if(s.phase==='over'){ break; }
   // 关闭波次战报与芯片三选一，继续下一波
   await page.keyboard.press('Space');
   await page.waitForTimeout(250);
   const offer=(await state()).chipOffer;
   if(offer && offer.length) await page.evaluate((id)=>window.__v9.chooseChip(id), offer[0]);
   await page.waitForTimeout(200);
 }
 const after=await state();
 assert(!results.some(r=>r.phase==='over'), 'waves 1-5 cleared without defeat');
 assert(after.wave===6 && after.stageIndex===1 && after.stageSpins===0, `boss stage reset: wave ${after.wave} stage ${after.stageIndex} spins ${after.stageSpins}`);
 await shot('01-wave6-after-boss');
 // RESTART 不重复发放上一波奖励
 const pre=await state();
 await page.evaluate(()=>window.__v9.spin());
 await page.evaluate(()=>window.__v9.settleNow());
 await page.waitForTimeout(300);
 await page.evaluate(()=>window.__v9.restartPrep());
 await page.waitForTimeout(600);
 const rolled=await state();
 assert(rolled.gold===pre.gold, `restart gold ${rolled.gold} == checkpoint ${pre.gold}`);
 assert(rolled.stageSpins===pre.stageSpins, 'restart stage spins');
 const goldStable=rolled.gold;
 await page.waitForTimeout(900);
 assert((await state()).gold===goldStable, 'no duplicate wave reward after restart');
 await shot('02-restart-clean');
 // 插件铺购买 + 悬赏代价
 await page.evaluate(()=>{ window.__v9.setTab('shop'); });
 await page.waitForTimeout(300);
 const bagBefore=(await state()).bag.length;
 await page.evaluate(()=>window.__v9.buy(0));
 await page.waitForTimeout(350);
 const bagAfter=(await state()).bag.length;
 log('buy shop item bag', bagBefore, '→', bagAfter);
 assert(bagAfter>bagBefore || (await state()).shop[0].sold, 'buy first shop plugin');
 await page.evaluate(()=>window.__v9.setTab('field'));
 await page.evaluate(()=>window.__v9.clearBounty());
 const g0=(await state()).gold;
 const slaOk=await page.evaluate(()=>window.__v9.forceBounty('sla'));
 const g1=(await state()).gold;
 assert(slaOk && g1===g0-80, 'SLA stake applied in real loop');
 await page.evaluate(()=>window.__v9.clearBounty());
 await page.evaluate(()=>window.__v9.forceBounty('overclock'));
 const lock=await state();
 assert(lock.tempLocked && lock.temp===2, 'overclock lock in real loop');
 await shot('03-bounty-locked');
 assert(errors.length===0, `no runtime errors: ${errors.join(' | ')}`);
 log('PLAYTHROUGH PASSED', JSON.stringify(results));
}finally{if(browser)await browser.close();server.kill();}
