import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {FIGHTERS} from '../src/fighters.js';
mkdirSync('artifacts/mike',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
  const p=await browser.newPage({viewport:{width:1152,height:648}}),errors=[];
  p.setDefaultTimeout(9000);
  p.on('pageerror',e=>errors.push(e.message));
  const key=k=>p.keyboard.press(k);
  const shot=name=>p.screenshot({path:'artifacts/mike/'+name+'.png',animations:'disabled'});
  const state=s=>p.waitForSelector('body[data-state='+s+']',{state:'attached'});
  await p.goto(process.env.GAME_URL||pathToFileURL('index.html').href);
  await state('menu');
  await key('KeyQ');await key('ArrowRight');await p.waitForTimeout(300);
  await shot('portrait');await key('KeyI');await shot('guide');
  assert.deepEqual(await p.locator('#profile .moveCard b').allTextContents(),FIGHTERS.mike.specials);
  await key('Escape');await p.selectOption('.slot:nth-child(2) .source','keys2');
  await key('KeyR');await p.locator('.arenaTile').filter({hasText:'Western Slope'}).click();
  await p.click('#fight');await state('fight');await key('Escape');await state('paused');
  await p.addStyleTag({content:'#pause,#call{display:none!important}'});
  const tick=n=>p.evaluate(n=>{
    const m=brawl.match;
    for(let i=0;i<n;i++){brawl.tickFight(); brawl.view.match(m,1/60);}
    brawl.hud();
  },n);
  const press=async(keys,n)=>{
    for(const k of keys)await p.keyboard.down(k);
    await tick(n);
    for(const k of keys)await p.keyboard.up(k);
  };
  for(const [name,keys,n] of [['shield',['KeyH'],4],['taunt',['KeyT'],25],['mail',['KeyG'],23],['scooter',['KeyD','KeyG'],20],['overclock',['KeyW','KeyG'],15],['parallel',['KeyS','KeyG'],32]]){
    await p.evaluate(()=>{
      const m=brawl.match;
      while(!m.frame)brawl.tickFight();
      m.shots.length=0;
      m.fighters.forEach((f,i)=>Object.assign(f,{x:i?4.6:-2,y:0,vx:0,vy:0,state:'free',ground:true,floor:null,move:null,inbox:0}));
    });
    await tick(2);await press(keys,1);await press(name==='shield'?keys:[],n);
    await shot(name);
    if(keys.includes('KeyG'))assert.equal(await p.evaluate(()=>brawl.match.fighters[0].inbox),5,name);
  }
  await press(['KeyD','KeyF'],17);await shot('book');
  await key('Escape');await state('fight');
  await p.evaluate(()=>{
    Object.assign(brawl.match.fighters[1],{stocks:1,x:10.8,y:1,state:'stun',stun:90,vx:30,vy:3,ground:false,floor:null});
    for(let i=0;i<140 && document.body.dataset.state==='fight';i++) brawl.tickFight();
  });
  await state('results');await p.waitForTimeout(1800);await shot('win');
  assert.deepEqual(errors,[]);
  console.log('Mike selection, guide, boosted specials and victory passed.');
} finally {await browser.close();}
