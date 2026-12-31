import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { review } from './fighter.mjs';

const newCast=['michael','alvin','isaac','kevin'];
mkdirSync('artifacts',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
try {
  const page=await browser.newPage({viewport:{width:1152,height:648}});
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(16000);
  await page.goto(process.env.GAME_URL||pathToFileURL('index.html').href);
  await page.waitForSelector('#menu');
  for(const [i,kind] of newCast.entries()) {
    await page.keyboard.press('Digit'+(i+1));
    await page.keyboard.press('KeyE');
    await page.click('#'+kind);
    await page.waitForTimeout(180);
    const fit=await page.evaluate(()=>{
      const tip=document.getElementById('plan');
      return tip.scrollHeight<=tip.clientHeight+1;
    });
    assert.ok(fit,kind+' selection tip fits two lines');
  }
  await page.screenshot({path:'artifacts/colleagues.png'});
  await page.click('#fight');
  await page.waitForFunction(()=>brawl.match?.frame>1);
  assert.deepEqual(await page.evaluate(()=>brawl.lineup.map(p=>p.kind)),newCast);
  await page.keyboard.down('KeyG'); await page.waitForTimeout(100); await page.keyboard.up('KeyG');
  await page.waitForFunction(()=>brawl.match.frame>24);
  await page.screenshot({path:'artifacts/colleagues-match.png'});
  await page.waitForFunction(()=>brawl.match.fighters.some(f=>f.damage>0));
  assert.deepEqual(errors,[]);
  console.log('Four colleagues selected together, active in one match.');
} finally {await browser.close();}

for(const kind of newCast) await review(kind);
