// Drive a composite pair and standalone sideways controllers at the browser
// boundary. Every call changes both players' inputs before the same frame.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

mkdirSync('artifacts',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1152,height:648}});
const errors=[];
page.on('pageerror',e=>{ errors.push(e.message); console.error(e.message); });
page.setDefaultTimeout(12000);
const state=s=>page.waitForSelector('body[data-state='+s+']',{state:'attached'});
const frame=devices=>page.evaluate(devices=>{
  window.devices=devices.map(({id,axes,buttons=[]},index)=>({
    id,index,connected:true,mapping:'standard',axes,
    buttons:Array.from({length:22},(_,n)=>({pressed:buttons.includes(n)}))
  }));
  return new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
},devices);
const pair=([lx,ly]=[0,0],[rx,ry]=[0,0],buttons=[])=>frame([
  {id:'Joy-Con L+R (STANDARD GAMEPAD Vendor: 057e Product: 200e)',axes:[-ly,lx,ry,-rx],buttons}
]);
const tap=async(...args)=>{ await pair(...args); await pair(); };
const press=(...buttons)=>tap(undefined,undefined,buttons);
const seats=()=>page.locator('.source').evaluateAll(els=>els.map(el=>el.value));
const picks=()=>page.locator('.station:visible .nameplate b').allTextContents();
const ready=()=>page.locator('.station:visible .lock').evaluateAll(els=>els.map(el=>el.getAttribute('aria-pressed')==='true'));
const shot=async name=>{
  await page.evaluate(()=>Promise.all([...document.querySelectorAll('.station:not([hidden]) img')].map(el=>el.decode())));
  await page.screenshot({path:'artifacts/selection-'+name+'.png',animations:'disabled'});
};
const checkLayout=async()=>{
  assert.deepEqual(await page.evaluate(()=>{
    const issues=[];
    for(const el of document.querySelectorAll('.station:not([hidden])')) {
      const rect=el.getBoundingClientRect();
      for(const item of el.querySelectorAll('button:not([hidden]), .nameplate span,.stationHead span')) {
        if(!item.offsetWidth) continue;
        const r=item.getBoundingClientRect();
        if(r.left<rect.left || r.right>rect.right || r.top<rect.top || r.bottom>rect.bottom ||
           (item.matches('button:not(.tile),span') && item.scrollWidth>item.clientWidth+1))
          issues.push([el.dataset.slot,item.textContent]);
      }
    }
    const fight=document.querySelector('#fight').getBoundingClientRect();
    if(fight.right>document.querySelector('#screen').getBoundingClientRect().right ||
       document.querySelector('#legend').getBoundingClientRect().right>fight.left) issues.push('footer');
    return issues;
  }),[]);
};
try {
  await page.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>window.devices||[]}));
  await page.goto(process.env.GAME_URL||pathToFileURL('index.html').href);
  await state('menu');
  await page.click('#how'); await page.click('#joySetup'); await page.click('#sideways');
  await pair(); await page.click('#useJoy'); await pair();
  assert.deepEqual(await seats(),['padjoy0L','padjoy0R','off','off']);
  assert.deepEqual(await picks(),['John','Thomas']);
  await checkLayout(); await shot('duel');
  await press(13,3);
  const cards=()=>page.locator('.station:visible .moveCard:visible').evaluateAll(els=>els.map(el=>el.dataset.kind));
  assert.deepEqual(await cards(),['john','thomas']);
  await shot('cards'); await checkLayout();
  await press(13); await tap(undefined,[1,0]);
  assert.deepEqual(await cards(),['chris']);
  await tap(undefined,[-1,0]); await press(3);
  assert.deepEqual(await cards(),[]);
  assert.deepEqual(await ready(),[false,false]);
  await press(12,0);
  assert.deepEqual(await picks(),['Kris','Kellie']);
  await press(12,0);
  assert.deepEqual(await picks(),['Reece','Reece']);
  await press(12,0); await tap(undefined,[1,0]);
  assert.deepEqual(await picks(),['John','Thomas']);
  for(const scale of [1,3,2]) {
    await page.setViewportSize({width:576*scale,height:324*scale});
    await pair(); await checkLayout();
  }

  // Run the new bottom row in both directions and wrap back around.
  await tap([0,-1],[0,-1]);
  assert.deepEqual(await picks(),['Reece','Reece']);
  await tap([0,-1],[0,-1]); await tap(undefined,[1,0]);
  assert.deepEqual(await picks(),['Alvin','Isaac']);
  await shot('isaac');
  await tap([-1,0],[0,-1]);
  assert.deepEqual(await picks(),['Kevin','Kellie']);
  await tap([0,-1],[0,-1]);
  assert.deepEqual(await picks(),['Michael','Maddy']);
  await tap([0,-1],[0,-1]);
  await tap([0,-1]);
  await tap([1,0]);
  assert.deepEqual(await picks(),['John','Thomas']);

  // Page two on P1, page one on P2. Changing just one stick leaves the
  // other player on the same face, even with the first stick held down.
  await pair([0,1],[0,1]);
  await pair(); await pair([0,1],[0,0]);
  assert.deepEqual(await picks(),['Kris','Maddy']);
  await pair([0,1],[1,0]);
  await pair();
  assert.deepEqual(await picks(),['Kris','Phil']);
  assert.deepEqual(await page.locator('.station:visible .stationNav span').allTextContents(),['2/3','1/3']);
  await press(14);
  await tap([1,0],[-1,0],[15]);
  assert.deepEqual(await picks(),['Kris','Maddy']);
  assert.deepEqual(await ready(),[true,false]);
  await checkLayout(); await shot('pages');
  await press(13,1);
  assert.deepEqual(await ready(),[false,true]);
  await tap([1,0],[0,1]);
  assert.deepEqual(await picks(),['Kellie','Maddy']);
  await press(3);

  // Duplicates use different outfits without changing a locked P2.
  await page.click('.station[data-slot="0"] .prev');
  await page.click('.station[data-slot="0"] [aria-label=Chris]');
  await page.click('.station[data-slot="1"] [aria-label=Thomas]');
  const art=()=>page.getAttribute('.station[data-slot="1"] .poster img','src');
  const fixed=await art();
  await tap([-1,0]);
  assert.equal(fixed===await art(),true);
  await tap([1,0]);
  await press(1);
  await tap([-1,0],[-1,0]);
  assert.deepEqual(await picks(),['Thomas','Thomas']);
  assert.equal(fixed===await art(),true);
  await press(14);
  await shot('mirror');

  // Only the initiating controller navigates the shared arena.
  await press(20);
  await page.waitForSelector('#stages');
  assert.match(await page.textContent('#stageHeading'),/P2/);
  await tap([1,0],undefined,[14]);
  assert.equal(await page.textContent('.arenaTile.active b'),'JMU Quad');
  await tap(undefined,[0,-1]);
  assert.equal(await page.textContent('.arenaTile.active b'),'King Hall');
  await tap(undefined,[0,1]);
  assert.equal(await page.textContent('.arenaTile.active b'),'JMU Quad');
  await tap([-1,0],[1,0]);
  await press(1,13);
  assert.equal(await page.textContent('#locationName'),'Massanutten');
  assert.deepEqual(await ready(),[true,true]);

  // Sampling both edges before starting prevents an immediate pause.
  await press(8,9); await state('fight');
  await page.waitForFunction(()=>brawl.match?.frame>3);
  assert.deepEqual(await page.evaluate(()=>brawl.lineup.map(p=>[p.kind,p.look,p.by])),
    [['thomas',1,'padjoy0L'],['thomas',0,'padjoy0R']]);
  await press(9); await state('paused'); await page.click('#quit'); await state('menu');
  assert.deepEqual(await ready(),[false,false]);

  // Controller movement doesn't steal host keyboard editing or dropdown focus.
  await page.keyboard.press('Digit3');
  await page.focus('.slot:nth-child(4) select');
  await tap([-1,0],[1,0]);
  assert.ok(await page.evaluate(()=>document.activeElement===document.querySelector('.slot:nth-child(4) select')));
  await page.evaluate(()=>document.activeElement.blur());
  await page.keyboard.press('s');
  assert.deepEqual(await picks(),['John','Chris','Phil']);
  await checkLayout(); await shot('three');
  await press(12);
  assert.equal(await page.inputValue('.slot:nth-child(3) .level'),'Medium');
  assert.deepEqual(await picks(),['John','Chris','Phil']);
  await page.selectOption('.slot:nth-child(4) select','keys2');
  await page.keyboard.press('ArrowUp');
  assert.deepEqual(await picks(),['John','Chris','Phil','John']);
  await checkLayout(); await shot('four');
  await press(13,3);await checkLayout();await shot('compact-cards');await press(13,3);
  await page.selectOption('.slot:nth-child(3) .source','off');
  await page.selectOption('.slot:nth-child(4) .source','off');
  await press(15,2);
  const randomized=await picks();
  assert.notEqual(randomized[0],'John'); assert.notEqual(randomized[1],'Chris');
  assert.deepEqual(await seats(),['padjoy0L','padjoy0R','off','off']);

  // A lost arena owner can never leave the lobby stuck waiting.
  await press(18); await page.waitForSelector('#stages');
  const half=(hand,axes=[0,0],buttons=[])=>({id:'Joy-Con ('+hand+')',axes,buttons});
  await frame([half('R')]);
  assert.ok(await page.isHidden('#stages'));
  assert.ok(await page.isVisible('#profile'));
  await frame([half('L'),half('R')]);
  assert.deepEqual(await seats(),['padjoy0L','padjoy0R','off','off']);
  assert.deepEqual(await picks(),randomized);
  for(const [n,name] of ['John','Thomas'].entries()) {
    const station=page.locator('.station[data-slot="'+n+'"]');
    const tile=station.getByRole('button',{name,exact:true});
    for(let j=0;j<2 && !await tile.isVisible();j++) await station.locator('.next').click();
    await tile.click();
  }
  await frame([half('L',[1,0]),half('R',[-1,0])]);
  assert.deepEqual(await picks(),['Thomas','John']);
  await frame([half('L'),half('R')]);
  await frame([half('L',[0,0],[9]),half('R',[0,1])]); await state('fight');
  assert.deepEqual(await page.evaluate(()=>brawl.lineup.map(p=>p.kind)),['thomas','will']);
  await frame([half('L'),half('R')]);
  await frame([half('L'),half('R',[0,0],[9])]); await state('paused');
  await page.click('#quit'); await state('menu');

  // Two real pairs still own four distinct cursors in compact view.
  const four=(buttons=[])=>frame([half('L'),half('R'),half('L',[0,0],buttons),half('R',[0,0],buttons)]);
  await four();
  assert.deepEqual(await seats(),['padjoy0L','padjoy0R','padjoy1L','padjoy1R']);
  const before=await picks();
  await four([2]); await four();
  assert.deepEqual((await picks()).slice(0,2),before.slice(0,2));
  assert.deepEqual((await picks()).slice(2),['Kevin','Kris']);
  await four([0]); await four();
  assert.deepEqual(await ready(),[false,false,true,true]);
  await checkLayout(); await shot('pairs');
  assert.deepEqual(errors,[]);
  console.log('Two-player simultaneous selection, locks, pages, duplicate outfits, arena, extra seats, reconnect and match passed.');
} finally { await browser.close(); }
