// Grow the actual lobby in an isolated in-memory build. Reuse Phil's
// art for stand-ins. The game file on disk is never changed.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync} from 'node:fs';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {files} from '../src/atlas.js';
import {KINDS} from '../src/fighters.js';
import {PAGE} from '../src/roster.js';

mkdirSync('artifacts',{recursive:true});
const text=f=>readFileSync(f,'utf8');
const count=(Math.max(3,Math.ceil(KINDS.length/PAGE))+1)*PAGE-5;
// The fresh lobby omits locked fighters.
const initial=KINDS.filter(k=>k!=='jimmy').length;
const aliases=Array.from({length:count-initial},(_,i)=>'guest'+(i+1));
const images=Object.fromEntries(files.map(k=>[k,'data:image/png;base64,'+readFileSync('art/'+k+'.png').toString('base64')]));
for(const k of aliases) {
  for(const dir of ['Left','Right']) images['actions/'+k+'-'+dir]=images['actions/phil-'+dir];
  images['select/'+k]=images['select/phil'];
}
const fixture='for (const k of '+JSON.stringify(aliases)+') FIGHTERS[k]={...FIGHTERS.phil,guard:"Phil",name:k};';
const bundle=await build({entryPoints:['src/main.js'],write:false,bundle:true,format:'iife',
  define:{BUNDLED_PNGS:JSON.stringify(images)},plugins:[{name:'extra-fighters',setup(api){
    api.onLoad({filter:/fighters\.js$/},({path})=>({
      contents:text(path).replace('export const KINDS',fixture+'\nexport const KINDS'),loader:'js'
    }));
  }}]});
const html=text('src/index.html').replace('/*STYLE*/',()=>text('src/style.css').replace('PIXEL_FONT',
  readFileSync('node_modules/@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2').toString('base64')))
  .replace('/*SCRIPT*/',()=>bundle.outputFiles[0].text.replaceAll('</script','<\\/script'));
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1152,height:648}});
const errors=[]; page.on('pageerror',e=>errors.push(e.message)); page.setDefaultTimeout(8000);
const shot=name=>page.screenshot({path:'artifacts/growth-'+name+'.png',animations:'disabled'});
const pick=()=>page.textContent('#fighterName');
const next=async()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
try {
  await page.evaluate(()=>{Object.defineProperty(navigator,'getGamepads',{value:()=>window.pad?[window.pad]:[]});});
  await page.setContent(html);
  await page.waitForSelector('#phil');
  assert.equal(await page.locator('.tile:visible').count(),PAGE);
  await page.keyboard.press('KeyQ');
  const last=aliases.at(-1);
  assert.equal(await pick(),last);
  assert.equal(await page.locator('.tile:visible').count(),1);
  await shot('last');
  await page.keyboard.press('ArrowDown');
  assert.equal(await pick(),'John');
  await page.click('#nextFaces');
  await page.locator('.tile:visible').nth(4).click(); await shot('middle');
  assert.equal(await page.textContent('#pageNo'),'2/'+Math.ceil(count/PAGE));
  await page.click('#how');
  assert.equal(await page.textContent('#moveNo'),'2/'+Math.ceil(count/PAGE));
  await page.click('#prevMoves'); await page.click('#prevMoves'); assert.match(await page.textContent('#moves'),new RegExp(last));
  await shot('controls');
  await page.click('#nextMoves');assert.match(await page.textContent('#moves'),/Phil/);
  await page.keyboard.press('Escape');
  await page.evaluate(()=>window.pad={index:0,connected:true,axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false}))});
  await next();
  await page.evaluate(()=>window.pad.axes[1]=-1); await next();
  await page.evaluate(()=>window.pad.axes[1]=0); await next();
  assert.equal(await pick(),last);
  await page.click('#fight');
  await page.waitForSelector('body[data-state=fight]',{state:'attached'});
  assert.equal(await page.evaluate(()=>brawl.match.fighters[1].kind),last);
  await next(); await shot('match');
  assert.deepEqual(errors,[]);
  console.log(count+' fighters, partial page, moves, pointer, keyboard, simulated pad and match passed.');
} finally {await browser.close();}
