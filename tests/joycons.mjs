// Simulate Chrome's three original Joy-Con reports at the Gamepad API boundary.
// No Bluetooth hardware or operating-system pairing is exercised here.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
mkdirSync('artifacts',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1152,height:648}}), errors=[];
page.on('pageerror',e=>{errors.push(e.message); console.error(e.message);});
page.setDefaultTimeout(12000);
const shot=name=>page.screenshot({path:'artifacts/joy-'+name+'.png'});
const state=s=>page.waitForSelector('body[data-state='+s+']',{state:'attached'});
const sources=()=>page.locator('.source').evaluateAll(items=>items.map(e=>e.value));
const seats=async(...ids)=>assert.deepEqual(await sources(),ids.concat(Array(4-ids.length).fill('off')));
const setup=async()=>{await page.click('#how');await page.click('#joySetup');};
const pad=(id,index,buttons=[],axes=[0,0,0,0])=>({id,index,axes,buttons});
const L=(...args)=>pad('Joy-Con (L) (STANDARD GAMEPAD Vendor: 057e Product: 2006)',0,...args);
const R=(...args)=>pad('Joy-Con (R) (STANDARD GAMEPAD Vendor: 057e Product: 2007)',1,...args);
const set=(...pads)=>page.evaluate(list=>{
  window.devices=[];
  for(const p of list) devices[p.index]={...p,connected:true,mapping:'standard',
    buttons:Array.from({length:22},(_,i)=>({pressed:p.buttons.includes(i)}))};
  return new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
},pads);
const pair=(...args)=>set(pad('Joy-Con L+R (STANDARD GAMEPAD)',2,...args));
const tap=async b=>{await pair([b]); await pair();};
const fight=async()=>{await state('fight'); await page.waitForFunction(()=>brawl.match.frame>3);};
const x=()=>page.evaluate(()=>brawl.match.fighters.map(f=>f.x));
const exit=async()=>{await page.click('#quit'); await state('menu');};
try{
  await page.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>window.devices||[]}));
  await page.goto(process.env.GAME_URL||pathToFileURL('index.html').href);
  await state('menu'); await setup(); await shot('waiting');
  assert.ok(await page.isDisabled('#useJoy'));
  await set(L([0])); await seats('keys1','padjoy0L');
  assert.match(await page.textContent('#joyLive'),/Joy Lattack/);
  await set(L(),R([2,9])); await seats('keys1','padjoy0P');
  assert.match(await page.textContent('#joyLive'),/Joy L\+Rattack pause/);
  await pair([0,4,9],[1,0,0,0]); await shot('paired');
  assert.match(await page.textContent('#joyLive'),/Right attack shield pause/);
  await pair(); await page.click('#useJoy'); await seats('padjoy0P','cpu');
  await tap(15); assert.equal(await page.textContent('#fighterName'),'Thomas');
  await tap(14); assert.equal(await page.textContent('#fighterName'),'John');
  await tap(4); await page.waitForSelector('#stages'); await tap(1);
  await tap(9); await fight();
  await pair([2]); await pair(); await page.waitForFunction(()=>brawl.match.fighters[0].y>0);
  await set(L()); await state('paused'); assert.ok(await page.isDisabled('#resume'));
  await set(L([0])); await state('paused'); await shot('lost');
  await set(L(),R()); assert.ok(await page.isEnabled('#resume'));
  await set(L(),R([9])); await state('fight'); await pair(); await tap(9); await exit();

  await setup(); await page.click('#sideways'); await pair([14,2,20],[0,1,0,1]);
  assert.match(await page.textContent('#joyLive'),/Joy LRight attackJoy RLeft jump shield/);
  await shot('sideways'); await pair();
  await page.click('#useJoy'); await seats('padjoy0L','padjoy0R'); await shot('seats');
  await tap(8); await fight();
  const start=await x(); await pair([],[0,1,0,1]); await page.waitForTimeout(150); await pair();
  const moved=await x(); assert.ok(moved[0]>start[0] && moved[1]<start[1]);
  await pair([12,2]); await pair(); await page.waitForFunction(()=>brawl.match.fighters.every(f=>f.y>0));
  await shot('duel'); await set(R()); await state('paused');
  assert.ok(await page.isDisabled('#resume'));
  await set(); await set(L());
  assert.match(await page.textContent('#unplugged'),/P2 disconnected/);
  await pair(); await tap(9); await state('fight');
  await page.evaluate(()=>{
    const m=brawl.match;
    Object.assign(m.fighters[1],{stocks:1,x:20,ground:false,floor:null});
    for(let j=0;j<112;j++) brawl.tickFight();
  });
  await state('results'); await tap(13); await state('menu');
  await setup(); await page.click('#together'); await pair();
  await page.click('#useJoy'); await seats('padjoy0P','cpu');
  await set(); await seats('keys1','cpu');
  await setup(); await set(R()); await page.click('#useJoy'); await seats('padjoy0R','cpu');
  await set(R([9])); await fight(); await set(R()); await pair();
  await state('fight'); await tap(9); await state('paused'); await exit();
  await set(); await seats('keys1','cpu');
  await setup(); await page.keyboard.press('Escape'); await page.waitForSelector('#controlGuide');
  await page.keyboard.press('Escape'); await page.waitForSelector('#how');
  await page.selectOption('.slot:nth-child(2) .source','keys2');
  await setup(); await page.click('#sideways'); await pair();
  assert.ok(await page.isDisabled('#useJoy'));
  await seats('keys1','keys2','padjoy0L','padjoy0R');
  await page.click('#together'); await pair(); await seats('keys1','keys2','padjoy0P');
  await page.click('#useJoy'); await seats('padjoy0P','keys2');
  await page.selectOption('.slot:nth-child(3) .source','keys1');
  await set(); await seats('cpu','keys2','keys1');
  assert.deepEqual(errors,[]);
  console.log('Simulated single, split and paired Joy-Cons passed through setup, combat, recovery and results.');
} catch(error) {
  await shot('error'); console.error(await sources(),await page.textContent('#joyLive'));
  throw error;
} finally {await browser.close();}
