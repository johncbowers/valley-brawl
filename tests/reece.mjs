import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {KINDS,FIGHTERS} from '../src/fighters.js';
mkdirSync('artifacts/reece',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
  const p=await browser.newPage({viewport:{width:1152,height:648}}),errors=[];
  p.setDefaultTimeout(9000);
  p.on('pageerror',e=>errors.push(e.message));
  const key=k=>p.keyboard.press(k);
  const shot=name=>p.screenshot({path:'artifacts/reece/'+name+'.png',animations:'disabled'});
  const state=s=>p.waitForSelector('body[data-state='+s+']',{state:'attached'});
  await p.goto(process.env.GAME_URL||pathToFileURL('index.html').href);
  await state('menu');await p.click('#profile .moveToggle');
  for(const kind of KINDS.filter(k=>k!=='jimmy')){
    if(!await p.isVisible('#'+kind)) await key('KeyE');
    await p.click('#'+kind);
    assert.deepEqual(await p.locator('#profile .moveCard b').allTextContents(),FIGHTERS[kind].specials);
    assert.ok(await p.locator('#profile .moveCard').evaluate(el=>el.scrollWidth<=el.clientWidth && el.scrollHeight<=el.clientHeight));
  }
  await p.click('#reece');await shot('guide');await key('Escape');await p.waitForTimeout(250);await shot('portrait');
  await p.selectOption('.slot:nth-child(2) .source','keys2');
  await p.waitForTimeout(260); await shot('roster');
  await p.addStyleTag({content:'#pause,#call{display:none!important}'});
  for(const arena of ['Court Square','Chicken Mordor']){
    await key('KeyR'); await p.locator('.arenaTile').filter({hasText:arena}).click();
    await p.click('#fight');await state('fight');await key('Escape');await state('paused');
    const tick=n=>p.evaluate(n=>{
      const m=brawl.match;
      for(let i=0;i<n;i++){brawl.tickFight(); brawl.view.match(m,1/60);}
      brawl.hud();
    },n);
    await p.evaluate(()=>{
      const m=brawl.match;
      while(!m.frame)brawl.tickFight();
      m.fighters.forEach((f,i)=>Object.assign(f,{x:i?3.15:-1.9,y:0,ground:true,floor:null}));
    });
    const special=async k=>{
      if(k) await p.keyboard.down(k);
      await p.keyboard.down('KeyG');await tick(1);await p.keyboard.up('KeyG');
      if(k) await p.keyboard.up(k);
    };
    await special('KeyS');await tick(26);await shot(arena+'-setup');
    await p.keyboard.down('Space');await tick(1);await p.keyboard.up('Space');await tick(26);await shot(arena+'-wave');    assert.ok(await p.evaluate(()=>brawl.match.fighters[0].y>0));
    assert.equal(await p.evaluate(()=>brawl.match.tour.slot),0);
    await tick(29);await shot(arena+'-reveal');
    if(arena==='Court Square'){
      await tick(30);await special();await tick(22);await shot('note');
      await tick(60);await special('KeyD');await tick(23);await shot('blue');
      await tick(58);await special('KeyW');await tick(11);await shot('stack');
    }
    await p.evaluate(()=>document.querySelector('#quit').click());await state('menu');
  }
  assert.deepEqual(errors,[]);
  console.log('Move cards, Court Square, Chicken Mordor and all Reece specials passed.');
} finally {await browser.close();}
