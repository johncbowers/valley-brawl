// Chrome reports from a Mac with one real pair. Simulate WebHID at its
// public boundary so the test never prompts for physical device access.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
mkdirSync('artifacts',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1152,height:648}});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.setDefaultTimeout(9000);
const shot=name=>page.screenshot({path:'artifacts/link-'+name+'.png'});
const labels=()=>page.locator('#joyLive b').allTextContents();
const seats=()=>page.locator('.source').evaluateAll(items=>items.map(e=>e.value));
const frames=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
const open=async()=>{await page.click('#how');await page.click('#joySetup');};
try{
  await page.addInitScript(()=>{
    window.auto=[]; window.requests=0; window.bits=0; window.running=true;
    Object.defineProperty(navigator,'getGamepads',{value:()=>{
      if(window.blocked) throw new DOMException('Denied','SecurityError');
      return window.auto;
    }});
    const device=window.controller=Object.assign(new EventTarget(),{
      vendorId:0x057e,productId:0x2006,opened:false,
      async open(){this.opened=true;}, async close(){this.opened=false;}
    });
    const hid=Object.assign(new EventTarget(),{async requestDevice(){
      window.requests++; return window.cancel ? [] : [device];
    }});
    Object.defineProperty(navigator,'hid',{value:hid});
    window.report=()=>{
      if(!device.opened || !window.running)return;
      const bytes=new Uint8Array(48);
      bytes[4]=window.bits; bytes[5]=2; bytes[6]=40; bytes[7]=128;
      device.dispatchEvent(Object.assign(new Event('inputreport'),{reportId:0x30,data:new DataView(bytes.buffer)}));
    };
    setInterval(window.report,16);
    const pad=(index,id,n)=>({index,id,connected:true,mapping:'standard',axes:[0,0,0,0],
      buttons:Array.from({length:n},()=>({pressed:false}))});
    window.systemPad=pad(0,'Joy-Con (L/R) (STANDARD GAMEPAD)',17);
    window.nativePad=pad(1,'Joy-Con L+R (STANDARD GAMEPAD Vendor: 057e Product: 200e)',22);
  });
  await page.goto(process.env.GAME_URL||pathToFileURL('index.html').href);
  await open(); await page.click('#sideways'); await frames();
  assert.equal(await page.evaluate(()=>requests),0);
  await page.evaluate(()=>{window.auto=[systemPad];}); await frames();
  assert.deepEqual(await labels(),['Joy L','Joy R']);
  await page.evaluate(()=>{window.auto.push(nativePad);nativePad.buttons[20].pressed=true;}); await frames();
  assert.deepEqual(await labels(),['Joy L','Joy R']);
  assert.deepEqual(await page.locator('#joyLive span').allTextContents(),['Neutral','Neutral shield']);
  assert.equal(await page.textContent('#joyCount'),'2 connected');
  await shot('mac'); await page.click('#useJoy');
  assert.deepEqual(await seats(),['padjoy0L','padjoy0R','off','off']);
  await page.evaluate(()=>{window.auto=[];window.blocked=true;});
  await open(); await frames();
  assert.match(await page.textContent('#joyMessage'),/blocked/);
  await page.evaluate(()=>{window.blocked=false;window.cancel=true;});
  await page.click('#directJoy'); await frames(); assert.match(await page.textContent('#joyMessage'),/No selection/);
  await page.evaluate(()=>{window.cancel=false;});
  await page.click('#directJoy'); await page.waitForSelector('#joyLive b');
  assert.deepEqual(await labels(),['Joy L']);
  await page.evaluate(()=>{window.bits=8;report();}); await frames();
  assert.match(await page.textContent('#joyLive'),/attack/); await shot('single');
  await page.evaluate(()=>{window.bits=0;report();window.auto=[nativePad,systemPad];}); await frames();
  assert.deepEqual(await labels(),['Joy L','Joy R']);
  await page.evaluate(()=>{window.auto=[];}); await frames();
  assert.deepEqual(await labels(),['Joy L']);
  await page.click('#useJoy');
  assert.deepEqual(await seats(),['padjoy0L','cpu','off','off']);
  await page.click('#fight'); await page.waitForFunction(()=>brawl.match.frame>3);
  await page.evaluate(()=>{window.bits=0x10;report();});
  await page.waitForFunction(()=>brawl.match.fighters[0].state==='shield');
  await page.evaluate(()=>{window.running=false;});
  await page.waitForSelector('#retryJoy'); assert.ok(await page.isDisabled('#resume'));
  await shot('stalled');
  await page.evaluate(()=>{navigator.hid.dispatchEvent(Object.assign(new Event('disconnect'),{device:controller}));window.running=true;window.bits=0;});
  await page.click('#retryJoy'); await page.waitForFunction(()=>!document.querySelector('#resume').disabled);
  await page.click('#resume'); await page.keyboard.press('Escape'); await page.click('#quit');
  await open(); await page.click('#stopJoy'); await frames();
  assert.deepEqual(await labels(),[]); assert.equal(await page.evaluate(()=>controller.opened),false);
  assert.deepEqual(errors,[]);
  console.log('Mac alias handoff, rail buttons, blocked access, direct fallback, no double seating, timeout and recovery passed.');
} catch(err){await shot('error');console.log(errors);throw err;}
finally {await browser.close();}
