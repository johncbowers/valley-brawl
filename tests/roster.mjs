// In-game captures. Pause the clock and drive real ticks with the keyboard
// so short poses like a one-frame release are repeatable on slow machines.
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

mkdirSync('artifacts', { recursive: true });
const browser = await chromium.launch({channel:'chrome', headless:true});
const page = await browser.newPage({viewport:{width:1152,height:648}});
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.setDefaultTimeout(8000);
const state = name => page.waitForSelector('body[data-state='+name+']',{state:'attached'});
const shot = name => page.screenshot({path:'artifacts/'+name+'.png'});
async function choose(...names) {
  for (const [i,name] of names.entries()) {
    const slot = page.locator('.slot').nth(i);
    for (let n=0; n<5 && await slot.locator('b').textContent()!==name; n++) await slot.locator('button').click();
    assert.equal(await slot.locator('b').textContent(),name);
  }
  await page.waitForTimeout(100);
  await shot(names.join('-'));
  await page.click('#fight');
  await state('fight');
  await page.keyboard.press('Escape');
  await state('paused');
  await page.evaluate(() => {
    while (!brawl.match.frame) brawl.tickFight();
    document.body.classList.add('inspect');
  });
}
async function reset(reverse=false, spacing=2.6) {
  await page.evaluate(([reverse,spacing])=>{
    const m=brawl.match;
    m.shots.length=0;
    m.fighters.forEach((f,i)=>{
      const side=(i?1:-1)*(reverse?-1:1);
      Object.assign(f,{ x:side*spacing,y:0,ground:true,face:-side,vx:0,vy:0,floor:null,
        state:'free',move:null,moveId:null,t:0,crouch:false,hitstop:0,invuln:0,
        damage:0,stun:0,spun:false,jumps:1 });
    });
    for(let i=0;i<36;i++) brawl.view.match(m,1/30);
    brawl.hud();
  },[reverse,spacing]);
}
// Optional capture of the canvas after every other simulation tick.
async function capture(name, keys, count) {
  if (!process.env.CAPTURE) return;
  const folder='artifacts/'+name;
  mkdirSync(folder, {recursive:true});
  await reset(false,name==='jumps'?1.34:2.6);
  await tick(1,keys);
  const pngs=await page.evaluate(count=>{
    const m=brawl.match, canvas=document.querySelector('#game'), pngs=[];
    for(let i=0;i<count;i++) {
      brawl.tickFight();
      brawl.view.match(m,1/60);
      if(i%2===0) pngs.push(canvas.toDataURL().split(',')[1]);
    }
    return pngs;
  },count);
  pngs.forEach((data,i)=>writeFileSync(folder+'/'+String(i).padStart(3,'0')+'.png',Buffer.from(data,'base64')));
}
async function leave(){
  await page.evaluate(()=>document.body.classList.remove('inspect'));
  await page.click('#quit');
  await state('menu');
}
async function tick(n, keys=[], name) {
  for(const key of keys) await page.keyboard.down(key);
  const result=await page.evaluate(n=>{
    for(let i=0;i<n;i++) {
      brawl.tickFight();
      brawl.view.match(brawl.match,1/60);
    }
    brawl.hud();
    return brawl.match.shots.map(s=>s.type);
  },n);
  for(const key of keys) await page.keyboard.up(key);
  if(name) await shot(name);
  return result;
}
try {
  await page.goto(pathToFileURL('Valley Brawlers.html').href);
  await state('menu');
  await page.addStyleTag({content:'.inspect #pause,.inspect #call{display:none!important}'});
  await page.selectOption('.slot:nth-child(2) select', 'keys2');
  await choose('John','Thomas');
  await reset();
  await shot('guards');
  await tick(1,['ArrowLeft','Period']);
  await tick(10,[],'windup');
  assert.deepEqual(await tick(5,[],'cap-out'),['cap']);
  await tick(16,[],'bare');
  await tick(4,['ArrowRight'],'bare-run');
  assert.deepEqual(await tick(68,[],'cap-back'),[]);
  await reset(true);
  await tick(1,['ArrowRight','Period']);
  await tick(16,[],'cap-right');
  await reset(false,1.34);
  await tick(1,['Space','KeyM']);
  await tick(25,[],'fall');
  await tick(8,[],'fall-open');
  await tick(13,[],'landing');
  await reset();
  await tick(12,['KeyA','ArrowRight'],'reverse');
  await tick(8,['KeyD','ArrowLeft'],'forward');
  await capture('throw',['ArrowLeft','Period'],90);
  await capture('jumps',['Space','KeyM'],68);
  await leave();
  await choose('Will','Chris');
  await reset();
  await shot('uncles');
  await tick(1,['KeyD','KeyG']);
  await tick(10,[],'sloth-prepare');
  assert.deepEqual(await tick(8,[],'sloth-release'),['sloth']);
  await tick(10,[],'sloth-flight');
  await tick(13,[],'sloth-return');
  assert.deepEqual(await tick(6,[],'sloth-catch'),[]);
  await reset(true);
  await tick(1,['KeyA','KeyG','Period']);
  assert.deepEqual(await tick(19,[],'sloth-smoke'),['sloth','smoke']);
  await reset();
  await tick(1,['KeyG','ArrowLeft','Period']);
  await tick(12,[],'photo-coney');
  await reset();
  await tick(1,['KeyW','KeyG','ArrowDown','Period']);
  await tick(15,[],'spoon-vent');
  await capture('toss',['KeyD','KeyG'],78);
  await leave();
  await choose('Maddy','Will');
  await reset();
  await shot('patrol');
  await tick(1,['KeyG','Period']);
  await tick(12,[],'flash');
  await reset(true);
  await tick(1,['KeyA','KeyG','ArrowDown','Period']);
  await tick(17,[],'cone-hug');
  await reset();
  await tick(1,['KeyW','KeyG','ArrowUp','Period']);
  await tick(13,[],'airborne');
  await leave();
  assert.deepEqual(errors,[]);
  console.log('Roster, two facings, shots, recovery and catch passed.');
} finally {
  await browser.close();
}
