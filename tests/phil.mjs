// Exercise the built offline file. Freeze only the automatic clock to
// capture the exact startup, release and recovery frames with real input.
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';

mkdirSync('artifacts',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1152,height:648}});
const errors=[];
page.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,250));});
page.setDefaultTimeout(8000);
const shot=name=>page.screenshot({path:'artifacts/phil-'+name+'.png',animations:'disabled'});
const state=name=>page.waitForSelector('body[data-state='+name+']',{state:'attached'});
const keys=async list=>{for(const k of list) await page.keyboard.press(k);};
async function pose(dir,move,n,stops) {
  await page.evaluate(dir=>{
    const m=brawl.match; m.shots.length=0; brawl.view.setFighters(brawl.lineup);
    m.fighters.forEach((f,i)=>Object.assign(f,{
      x:dir*(i?3.1:-3),y:0,face:i?-dir:dir,state:'free',ground:true,floor:null,
      t:0,move:null,moveId:null,crouch:false,hitstop:0,damage:0,stun:0,invuln:0,spun:false,
      jumps:1,vx:0,vy:0,prev:{x:0,y:0},buffer:{jump:0,attack:0,special:0,shield:0}
    }));
    brawl.tickFight(); brawl.view.match(m,1/60); brawl.hud();
  },dir);
  const buttons=[...(n?[n]:[]),'KeyG'];
  for(const k of buttons)await page.keyboard.down(k);
  let prev=0;
  for(const [t,action] of stops) {
    const result=await page.evaluate(t=>{
      const m=brawl.match;
      for(let i=0;i<t;i++) {
        brawl.tickFight(); brawl.view.match(m,1/60);
      }
      brawl.hud();
      return [m.fighters[0].moveId,...m.shots.map(p=>p.type)];
    },t-prev);
    if(!prev)for(const k of buttons)await page.keyboard.up(k);
    prev=t;
    if(move==='espresso' && t===20)assert.deepEqual(result,['nspecial','espresso']);
    if(move==='packing' && t===36)assert.deepEqual(result,['sspecial','packing']);
    await shot(move+'-'+action+(dir===1?'':'-left'));
  }
}
try{
  await page.goto(pathToFileURL('Valley Brawlers.html').href);await state('menu');
  await keys(['KeyS','KeyA']);
  assert.equal(await page.textContent('#fighterName'),'Phil');
  await shot('selection'); await page.click('#how'); await shot('controls'); await keys(['Escape']);
  await page.selectOption('.slot:nth-child(2) .source','keys2');
  await page.click('#arena'); await page.locator('.arenaTile').nth(2).click(); await page.click('#fight');
  await state('fight'); await page.waitForFunction(()=>brawl.match.frame>2);
  await shot('guard'); await keys(['Escape']); await state('paused');
  await page.addStyleTag({content:'#pause,#call{display:none!important}'});
  for(const dir of [1,-1]) {
    await pose(dir,'espresso',null,[[6,'windup'],[11,'release'],[20,'flight']]);
    await pose(dir,'packing',dir===1?'KeyD':'KeyA',[[14,'focus'],[19,'release'],[36,'flight']]);
    await pose(dir,'press','KeyS',[[11,'windup'],[19,'hit']]);
    await pose(dir,'lift','KeyW',[[3,'windup'],[13,'launch'],[21,'rise']]);
  }
  await page.evaluate(()=>{
    const m=brawl.match;
    Object.assign(m.fighters[1],{x:20,stocks:1,floor:null,ground:false});
    for(let j=0;j<112;j++) brawl.tickFight();
  });
  await state('results');assert.match(await page.textContent('#winner'),/Phil wins/);
  await shot('win');
  assert.deepEqual(errors,[]); console.log('Phil portrait, both facings, four specials and results passed.');
} finally {await browser.close();}
