// Listen to the game's actual Web Audio output, including decodes and mutes.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync} from 'node:fs';
mkdirSync('artifacts',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1152,height:648}});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.setDefaultTimeout(12000);
await page.addInitScript(capture=>{
  window.tracks=[];
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
    if(this.loop){
      const line={offset:args[1],duration:this.buffer.duration,ended:false};
      this.addEventListener('ended',()=>line.ended=true);
      window.tracks.push(line);
    }
    return start.apply(this,args);
  };
  const connect=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(target,...args){
    const result=connect.call(this,target,...args);
    if(target===this.context.destination && !window.meter){
      const analyzer=window.meter=this.context.createAnalyser();
      analyzer.fftSize=4096;
      connect.call(this,analyzer);
      window.peak=()=>{
        const data=new Float32Array(analyzer.fftSize);
        analyzer.getFloatTimeDomainData(data);
        return data.reduce((max,x)=>Math.max(Math.abs(x),max),0);
      };
      if(capture){
        const recorder=this.context.createScriptProcessor(4096,1,1);
        window.recording=[]; window.rate=this.context.sampleRate;
        recorder.onaudioprocess=e=>{
          if(recording.length<130) recording.push(e.inputBuffer.getChannelData(0).slice());
        };
        connect.call(this,recorder);
        connect.call(recorder,target);
      }
    }
    return result;
  };
},!!process.env.CAPTURE_MIX);
async function playing(seconds){
  await page.waitForFunction(sec=>{
    const live=tracks.filter(t=>!t.ended);
    return live.length===1 && Math.abs(live[0].duration-sec)<0.05 && peak()>0.002;
  },seconds);
}
const silent=()=>page.waitForFunction(()=>tracks.every(t=>t.ended) && peak()<0.0001);
const pause=async()=>{await page.keyboard.press('Escape');await page.waitForSelector('#resume');await silent();};
try{
  await page.goto(process.env.GAME_URL || pathToFileURL('index.html').href);
  await page.waitForSelector('#fight');
  assert.equal(await page.evaluate(()=>tracks.length),0);
  await page.keyboard.press('KeyD'); await page.keyboard.press('KeyA');
  await playing(31.736);
  await page.screenshot({path:'artifacts/music-menu.png'});
  await page.waitForTimeout(1200);
  await page.click('#fight'); await silent();
  await playing(102.2955);
  await page.waitForFunction(()=>brawl.match.frame>2);
  await page.keyboard.press('Space',{delay:70});
  await page.keyboard.press('KeyG',{delay:70});
  await page.waitForTimeout(process.env.CAPTURE_MIX?6400:600);
  await pause();
  assert.equal(await page.textContent('#track'),'Bach BWV 847');
  await page.screenshot({path:'artifacts/music-pause.png'});
  if(process.env.CAPTURE_MIX){
    const [sampleRate,data]=await page.evaluate(()=>{
      const bytes=new Uint8Array(new Float32Array(recording.flatMap(a=>Array.from(a))).buffer);
      let str='';
      for(let i=0;i<bytes.length;i+=10000)str+=String.fromCharCode(...bytes.subarray(i,i+10000));
      return [rate,btoa(str)];
    });
    writeFileSync('artifacts/music-'+sampleRate+'.f32',Buffer.from(data,'base64'));
    console.log('Mix sample rate',sampleRate);
  }
  await page.click('#pauseMusic'); await page.click('#resume'); await playing(102.2955);
  assert.ok(await page.evaluate(()=>tracks.at(-1).offset>0.4));
  await pause(); await page.click('#pauseMusic'); await page.click('#resume');
  await page.waitForTimeout(250);
  assert.ok(await page.evaluate(()=>tracks.every(t=>t.ended)));
  await pause(); await page.click('#pauseMusic'); await page.click('#mute');
  await page.click('#resume'); await page.waitForTimeout(250);
  assert.ok(await page.evaluate(()=>peak()<0.0001));
  await pause(); await page.click('#mute'); await page.click('#quit'); await playing(31.736);
  for(const seconds of [48,53.846,102.2955]){
    await page.click('#fight'); await playing(seconds);
    await pause(); await page.click('#quit'); await playing(31.736);
  }
  await page.click('#music'); await page.reload(); await page.waitForSelector('#fight');
  assert.equal(await page.textContent('#music'),'Music: low');
  assert.deepEqual(errors,[]);
  console.log('Verified song rotation, decoded audio, master mute, music levels, pause, resume and persistence.');
} finally {await browser.close();}
