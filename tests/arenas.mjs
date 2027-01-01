// Exercise the offline build at interactive scale. Real keyboard input and
// a deterministic standard-layout pad exposed through the Gamepad API.
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { ARENAS, FLOOD, STEPS } from '../src/arenas.js';

mkdirSync('artifacts',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1152,height:648}}), errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.setDefaultTimeout(7500);
const state = s=>page.waitForSelector('body[data-state='+s+']',{state:'attached'});
const shot = s=>page.screenshot({path:'artifacts/'+s+'.png',animations:'disabled'});
const press = k=>page.keyboard.press(k);
const name = i=>page.locator('.slot .whoPick b').nth(i).textContent();
const waitFrame = ()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
const pad = async (buttons=[],axes=[0,0])=>{
  await page.evaluate(([buttons,axes])=>{
    window.pad={index:0,connected:true,id:'Test Pro Controller',mapping:'standard',axes,
      buttons:Array.from({length:17},(_,i)=>({pressed:buttons.includes(i)}))};
  },[buttons,axes]);
  await waitFrame();
};
const tap = async b=>{await pad([b]);await pad();};
try {
  await page.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>window.pad?[window.pad]:[]}));
  await page.goto(process.env.GAME_URL || pathToFileURL('Valley Brawlers.html').href); await state('menu');
  await shot('select');
  await press('KeyD'); assert.equal(await name(0),'Thomas'); await shot('select-thomas');
  await press('KeyS'); assert.equal(await name(0),'Maddy'); await shot('select-maddy');
  await press('KeyA'); assert.equal(await name(0),'Will'); await shot('select-will');
  await press('KeyF'); await press('ArrowRight'); assert.equal(await name(1),'Chris');
  await page.selectOption('.slot:nth-child(2) .level','Beginner');
  await shot('select-chris');
  await press('Digit3'); await page.selectOption('.slot:nth-child(3) .level','Hard');
  await press('Digit4'); await page.selectOption('.slot:nth-child(4) .source','keys2');
  await press('KeyW'); await press('ArrowRight');
  assert.equal(await name(0),'John'); assert.equal(await name(3),'Maddy');
  await page.selectOption('#stocks','5');
  await shot('lineup');
  await press('KeyR'); await press('KeyD'); await shot('arenas');
  await press('Escape'); assert.equal(await page.textContent('#locationName'),'JMU Quad');
  await press('KeyR'); await press('ArrowUp'); await waitFrame();
  assert.equal(await page.textContent('.arenaTile.active b'),'King Hall');
  assert.equal(await page.textContent('#stageName'),'King Hall');
  assert.equal(await page.textContent('#stageTip'), ARENAS.king.tip);
  await page.waitForSelector('#stageScene canvas'); await shot('choose-king');
  await page.emulateMedia({reducedMotion:'reduce'}); await waitFrame();
  assert.equal(await page.locator('#stageScene canvas').count(),0);
  assert.ok(await page.locator('#stageStill').evaluate(img=>img.naturalWidth>0));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await press('Enter'); assert.equal(await page.textContent('#locationName'),'King Hall');
  await press('Enter'); await state('fight');
  assert.equal(await page.evaluate(()=>brawl.match.arena),'king');
  assert.deepEqual(await page.evaluate(()=>brawl.lineup.map(p=>p.by==='cpu'?p.level:p.by)),['keys1','Beginner','Hard','keys2']);
  await page.waitForFunction(()=>brawl.match.frame>12);
  await shot('king-four');
  await press('Escape'); await state('paused'); await page.click('#quit');
  for (const i of [3,4]) await page.selectOption('.slot:nth-child('+i+') .source','off');
  await page.selectOption('.slot:nth-child(2) .source','keys2');
  await page.click('#thomas'); await page.click('.slot:first-child .whoPick');
  await page.addStyleTag({content:'.inspect #pause,.inspect #call{display:none!important} .inspect #warning:not([hidden]){display:block!important}'});
  for(const [j,k] of Object.keys(ARENAS).entries()) {
    await press('KeyR'); await page.locator('.arenaTile').nth(j).click();
    assert.equal(await page.textContent('#locationName'),ARENAS[k].name);
    await press('Enter'); await state('fight'); await waitFrame(); await shot('ready-'+k);
    await press('Escape'); await state('paused');
    assert.equal(await page.evaluate(()=>brawl.match.arena),k);
    await page.evaluate(()=>document.body.classList.add('inspect'));
    const advance=async n=>{
      await page.evaluate(n=>{
        const m=brawl.match;
        while(m.frame<n) brawl.tickFight();
        for(let i=0;i<45;i++) brawl.view.match(m,1/60);
        brawl.hud();
      },n);
    };
    await advance(1); await shot('stage-'+k);
    await advance(105); await shot('motion-'+k);
    if(k==='mordor'){await advance(210);await shot('signal');await advance(350);await shot('flock');}
    if(k==="market"){await advance(342);await shot("cart");}
    if(k==="dome"){await advance(640);await shot("orbit");}
    if(k==="luray"){await advance(220);await shot("drop");await advance(270);await shot("rock");}
    if(k==='king'){
      const beat=STEPS.hold+STEPS.travel;
      await advance(STEPS.hold-28); await shot('king-up');
      await advance(beat+STEPS.hold-28); await shot('king-down');
      await advance(2*beat); await shot('king-inverted');
      await advance(3*beat); await shot('king-low');
    }
    if(k==='castle') {
      await advance(FLOOD.warn+5);
      assert.ok(await page.isVisible('#warning')); await shot('warning');
      await advance(FLOOD.rise+90); await shot('flood');
      assert.equal(await page.isVisible('#warning'),false);
    }
    // Force both camera extremes and verify opaque overscan.
    const transparent=await page.evaluate(()=>{
      const m=brawl.match,g=document.querySelector('#game').getContext('2d'); let gaps=0;
      for(const [x,y] of [[7,6],[-8,-4]]) {
        m.fighters.forEach(f=>Object.assign(f,{x,y}));
        for(let i=0;i<80;i++) brawl.view.match(m,1/30);
        g.clearRect(0,0,576,324); brawl.view.match(m,1/60);
        const data=g.getImageData(0,0,576,324).data;
        for(let i=3;i<data.length;i+=4) if(data[i]<255) gaps++;
      }
      return gaps;
    });
    if(k!=='quad') assert.equal(transparent,0);
    await page.evaluate(()=>document.body.classList.remove('inspect')); await page.click('#quit');
  }
  await page.selectOption('.slot:nth-child(2) .source','cpu');
  await pad([9]); await state('menu'); await pad(); await tap(15); assert.equal(await name(1),'Chris');
  await pad([],[-1,0]); await waitFrame(); await pad(); assert.equal(await name(1),'Thomas');
  await tap(4); await tap(13); await tap(12); await tap(0);
  assert.equal(await page.textContent('#locationName'),'Chicken Mordor');
  await tap(4); await tap(13); await tap(15); await tap(0);
  assert.equal(await page.textContent('#locationName'),'Western Slope');
  await page.click('#how'); await pad([0,2,9],[1,0]); await shot('diagnostic');
  assert.match(await page.textContent('#padstatus'),/standard.*Right attack jump pause/);
  await pad(); await press('Escape'); await tap(9); await state('fight');
  await page.waitForFunction(()=>brawl.match.frame>1);
  await pad([2],[1,0]); await pad(); assert.ok(await page.evaluate(()=>brawl.match.fighters[1].y>0));
  await page.evaluate(()=>{window.pad=null;}); await waitFrame(); await state('paused');
  assert.equal(await page.isEnabled('#resume'),false);
  await pad(); await tap(9); await state('fight');
  await tap(9); await state('paused'); await tap(12); await tap(0); await state('menu');
  await tap(3);
  assert.equal(await page.inputValue('.slot:nth-child(1) .source'),'pad0');
  assert.equal(await page.inputValue('.slot:nth-child(2) .source'),'cpu');
  await tap(2); assert.equal(await page.inputValue('.slot:nth-child(2) .level'),'Easy');
  await shot('solo'); await tap(9); await state('fight');
  await page.evaluate(()=>{
    while(!brawl.match.frame) brawl.tickFight();
    Object.assign(brawl.match.fighters[1],{stocks:1,x:20,ground:false,floor:null});
    for(let j=0;j<112;j++) brawl.tickFight();
  });
  await state('results'); await tap(15); await tap(0); await state('menu');
  await page.evaluate(()=>{window.pad=null;}); await waitFrame();
  assert.equal(await page.inputValue('.slot:nth-child(1) .source'),'keys1');
  assert.deepEqual(errors,[]);
  console.log('Selection, individual levels,',Object.keys(ARENAS).length,'arenas, King Hall steps, flood, overscan, remaps and simulated pad passed.');
} finally { await browser.close(); }
