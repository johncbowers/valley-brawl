import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
mkdirSync('artifacts/jimmy',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
  const p=await browser.newPage({viewport:{width:1152,height:648}}),errors=[];
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  const shot=name=>p.screenshot({path:'artifacts/jimmy/'+name+'.png'});
  const press=key=>p.keyboard.press(key);
  const state=name=>p.waitForSelector('body[data-state='+name+']',{state:'attached'});
  const battle=async loser=>{
    await state('fight');
    await p.evaluate(loser=>{
      while(!brawl.match.frame) brawl.tickFight();
      Object.assign(brawl.match.fighters[loser],{stocks:1,x:10.8,y:1,state:'stun',stun:90,vx:30,vy:3,ground:false,floor:null});
      for(let i=0;i<140 && document.body.dataset.state==='fight';i++) brawl.tickFight();
    },loser);
    await state('results');
  };
  await p.goto(process.env.GAME_URL || pathToFileURL('index.html').href);
  await state('menu');
  assert.equal(await p.locator('#jimmy').count(),0);
  await press('KeyR');await press('ArrowUp');await press('Enter');await p.click('#fight');
  await battle(1);await p.waitForSelector('#ratify');await shot('reveal');
  await p.click('#again');
  assert.deepEqual(await p.evaluate(()=>brawl.match.fighters.map(f=>[f.kind,f.stocks])),[['john',1],['jimmy',1]]);
  await battle(0);await p.waitForSelector('#ratify');await shot('retry');
  await p.click('#again');await battle(1);await shot('unlock');
  await p.click('#change');await press('KeyE');await press('KeyE');
  await p.waitForSelector('#jimmy');await press('ArrowRight');await press('ArrowRight');await p.waitForTimeout(400);await shot('roster');
  assert.ok(await p.evaluate(()=>document.querySelector('#jimmy img').src===document.querySelector('.slot:first-child .whoPick img').src));
  await press('KeyI');await shot('moves');
  assert.match(await p.textContent('#profile .moveCard'),/Checks and Balances/);
  await press('Escape'); await p.waitForSelector('#profile .moveCard',{state:'hidden'});
  const bronze=await p.getAttribute('#portrait','src');
  await press('ArrowRight'); await p.waitForTimeout(400); await shot('purple');
  assert.ok(bronze!==await p.getAttribute('#portrait','src'));
  await p.click('#jimmy');assert.ok(bronze===await p.getAttribute('#portrait','src'));
  await press('ArrowLeft');assert.equal(await p.textContent('#fighterName'),'Mike');
  await p.reload();await state('menu');await press('KeyQ');await p.waitForSelector('#jimmy');await press('ArrowRight');await press('ArrowRight');
  await p.click('#fight');await state('fight');await press('Escape');await state('paused');
  await p.addStyleTag({content:'#pause{display:none!important}'});
  for(const [id,t] of [['guard',0],['jab',6],['side',19],['nspecial',18],['sspecial',16],['uspecial',10],['dspecial',9]]) {
    await p.evaluate(([id,t])=>{
      const m=brawl.match;while(!m.frame)brawl.tickFight();
      const f=m.fighters[0];
      Object.assign(f,{x:-1.3,y:0,ground:true,floor:null,face:1,state:t?'attack':'free',moveId:id,move:f.spec.moves[id]||null,t});
      for(let i=0;i<10;i++)brawl.view.match(m,1/60);
      brawl.hud();
    },[id,t]);
    await shot(id);
  }
  assert.deepEqual(errors,[]);
  console.log('King Hall win, challenge, retry, unlock, alternate, reload and move previews passed.');
} finally {await browser.close()}
