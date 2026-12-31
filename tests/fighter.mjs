// Capture real keyboard sequences in the offline build. Pausing the automatic
// clock lets us sample startup, contact, and recovery on exact game ticks.
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { FIGHTERS, KINDS } from '../src/fighters.js';
import { COLS, PAGE, pageOf } from '../src/roster.js';

export async function review(kind) {
  const info=FIGHTERS[kind];
  mkdirSync('artifacts', {recursive:true});
  const browser = await chromium.launch({channel:'chrome', headless:true});
  const page = await browser.newPage({viewport:{width:1152,height:648}});
  const errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.log(e.message.slice(0,250)); });
  page.setDefaultTimeout(9000);
  const shot = name => page.screenshot({path:'artifacts/'+kind+'-'+name+'.png', animations:'disabled'});
  const state = name => page.waitForSelector('body[data-state='+name+']',{state:'attached'});
  const reset = (dir,air=false) => page.evaluate(({dir,air})=>{
    const m=brawl.match;
    m.shots.length=0;
    brawl.view.setFighters(brawl.lineup);
    m.fighters.forEach((f,i)=>Object.assign(f,{
      dogs:null,x:dir*(i?3:-2.15),y:air&&!i?2:0,face:i?-dir:dir,state:'free',ground:!air||!!i,
      floor:null,t:0,move:null,moveId:null,crouch:false,hitstop:0,damage:0,stun:0,
      invuln:0,spun:false,jumps:1,vx:0,vy:air&&!i?4:0,
      prev:{x:0,y:0},buffer:{jump:0,attack:0,special:0,shield:0}
    }));
    brawl.tickFight(); brawl.view.match(m,1/60); brawl.hud();
  }, {dir,air});
  const tick = n => page.evaluate(n=>{
    const m=brawl.match;
    for(let j=0;j<n;j++){ brawl.tickFight(); brawl.view.match(m,1/60); }
    brawl.hud();
    const f=m.fighters[0];
    return { move:f.moveId, state:f.state, t:f.t, shots:m.shots.map(s=>s.type) };
  },n);
  try {
    await page.goto(process.env.GAME_URL||pathToFileURL('Valley Brawlers.html').href); await state('menu');
    await shot('menu');
    const target=pageOf(KINDS.indexOf(kind));
    for(let i=0;i<target;i++) await page.keyboard.press('KeyE');
    const offset=KINDS.indexOf(kind)%PAGE;
    if(offset>=COLS) await page.keyboard.press('KeyS');
    for(let i=0;i<offset%COLS;i++) await page.keyboard.press('KeyD');
    assert.equal(await page.textContent('#fighterName'),info.name);
    await page.click('#'+kind);
    await shot('selection');
    await page.click('#how');
    assert.ok((await page.textContent('#moves')).includes(info.specials[0]));
    await shot('controls'); await page.keyboard.press('Escape');
    await page.selectOption('.slot:nth-child(2) .source','keys2');
    await page.click('#arena'); await page.locator('.arenaTile').nth(2).click();
    await page.click('#fight'); await state('fight');
    await page.waitForFunction(()=>brawl.match.frame>45);
    await shot('guard'); await page.keyboard.press('Escape'); await state('paused');
    await page.addStyleTag({content:'#pause,#call{display:none!important}'});
    for(const dir of [1,-1]){
      const suffix=dir>0?'':'-left', forward=dir>0?'KeyD':'KeyA';
      const moves={jab:null,side:forward,up:'KeyW',down:'KeyS',nair:null,fair:forward,
        uair:'KeyW',dair:'KeyS',nspecial:null,sspecial:forward,uspecial:'KeyW',dspecial:'KeyS'};
      for(const [name,direction] of Object.entries(moves)) {
        await reset(dir,name.endsWith('air'));
        const buttons=[direction,name.endsWith('special')?'KeyG':'KeyF'].filter(Boolean);
        for(const k of buttons) await page.keyboard.down(k);
        const {startup,active,shoot}=info.moves[name];
        const windup = kind==='kellie' && name==='nspecial';
        const visor=kind==='isaac' && name==='nspecial';
        if(visor) {
          for(let j=1;j<=3;j++) {await tick(3); await shot('visor'+j+suffix);}
        }
        if(windup) { await tick(8); await shot('windup'+suffix); }
        const start=await tick(startup-2-(windup?8:visor?9:0));
        for(const k of buttons) await page.keyboard.up(k);
        assert.equal(start.move,name);
        if(windup||name==='side'||name==='dspecial')await shot(name+'-ready'+suffix);
        const result=await tick(3+(name==='dspecial' && kind==='kevin'?1:Math.ceil(active/2)));
        assert.equal(result.move,name);
        assert.ok(result.t>startup && result.t<=startup+active);
        await shot(name+suffix);
        if(shoot){
          assert.deepEqual(result.shots,[shoot]); await tick(15); await shot((info.faculty?shoot+'-flight':'flight')+suffix);
          if(shoot==='bot') { await tick(38); await shot('patrol-shot'+suffix); }
        }
      }
    }
    if(kind==='kris'){
      await reset(1);
      for (let i=0;i<5;i++) {await tick(43); await shot('roam-'+i);}
      await page.keyboard.down('KeyD'); await tick(18); await page.keyboard.up('KeyD');
      await page.keyboard.down('KeyA'); await page.keyboard.down('KeyF');
      await tick(7); await shot('turn');
      await page.keyboard.up('KeyF'); await page.keyboard.up('KeyA');
      await tick(9); await shot('turn-strike');
    }
    for(const [button,name,n] of [['KeyD','run',13],['Space','jump',16],['KeyH','shield',8]]){
      await reset(1);
      await page.keyboard.down(button); await tick(n); await page.keyboard.up(button);
      await shot(name);
    }
    await reset(1);
    await page.evaluate(()=>Object.assign(brawl.match.fighters[0],{x:-5.06}));
    await tick(40); await shot('edge');
    if(kind==='kris'){
      for(const dir of [1,-1]){
        await reset(dir);
        await page.evaluate(d=>Object.assign(brawl.match.fighters[0],{x:-5.09*d}),dir);
        await tick(45);
        await page.keyboard.down('KeyF'); await tick(6); await page.keyboard.up('KeyF');
        await shot(dir>0?'edge-inward':'edge-inward-left');
      }
      await reset(1);
    }
    await page.evaluate(()=>Object.assign(brawl.match.fighters[0],{x:-5.5,y:-1,vy:-1,ground:false}));
    assert.equal((await tick(2)).state,'ledge'); await shot('ledge');
    await page.evaluate(()=>{
      const m=brawl.match;
      Object.assign(m.fighters[1],{x:20,stocks:1,floor:null,ground:false});
      for(let j=0;j<112;j++) brawl.tickFight();
    });
    await state('results'); assert.match(await page.textContent('#winner'),new RegExp(info.name+' wins'));
    await shot('win');
    assert.deepEqual(errors,[]);
    console.log(info.name+' selection, controls, movements, ledge, 12 attacks both ways, results passed.');
  } finally { await browser.close(); }
}
