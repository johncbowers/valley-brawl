// Contact sheets use the same PNGs, pose IDs and pixel copies as the game.
import './load.mjs';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { Sheet } from '../src/pixels.js';
import { sheets, guards, guardKey } from '../src/atlas.js';
import { drawFrame, allPoses, FRAME, MOVES, LOOPS, drawPortrait, drawRider,
  drawDyno, drawCap, drawSloth } from '../src/sprites.js';
import { savePng } from './png.mjs';
mkdirSync('artifacts', {recursive:true});
const {w,h,x,y} = FRAME;
function grid(file, frames, columns, width=w, height=h, scale=1) {
  const s = new Sheet(width*columns, height*Math.ceil(frames.length/columns));
  frames.forEach((frame,i)=>s.stamp(frame, i%columns*width, Math.floor(i/columns)*height));
  savePng('artifacts/'+file+'.png', s, scale);
}
const hands=[], toss=[];
let total=0;
for(const kind of Object.keys(guards)) {
  for(const dir of [1,-1]) {
    const poses=allPoses(kind);
    const label=kind+(dir>0?'-right':'-left');
    const guard=sheets.get(guardKey(kind,dir));
    const rendered=drawFrame(kind,poses[0],0,dir);
    const bottom=kind==='john'?123:125;
    for(let j=0;j<guard.h;j++) for(let i=0;i<guard.w;i++) {
      assert.equal(rendered.get(x-64+i,y-bottom+j),guard.get(i,j),label+' guard '+i+','+j);
    }
    for(const bare of kind==='thomas'?[false,true]:[false]) {
      const name=label+(bare?'-bare':'');
      const frames=poses.map((p,i)=>{
        assert.equal(p.cell,i);
        const s=drawFrame(kind,bare?{...p,bare}:p,0,dir);
        let count=0;
        s.px.forEach((v,j)=>{
          if(v<0) return;
          count++;
          assert.ok(j>=w && j<w*(h-1) && j%w>0 && j%w<w-1, name+' clipped cell '+i);
        });
        assert.ok(count>1200,name+' missing cell '+i);
        total++;
        return s;
      });
      grid(name,frames,8);
    }
    if(kind==='john'||kind==='thomas') {
      for(const key of ['rise','fall','helpless','crouch']) hands.push(drawFrame(kind,LOOPS[key][1][0],0,dir));
    }
    if(kind==='thomas') {
      const idle=poses[0], a=MOVES.thomas.sspecial;
      const bare=drawFrame(kind,{...idle,bare:true},0,dir);
      for(let v=y-bottom+23;v<h;v++) for(let u=0;u<w;u++) assert.equal(rendered.get(u,v),bare.get(u,v),'cap changed face or body');
      toss.push(rendered,...[...a.w,...a.h,...a.r].map(p=>drawFrame(kind,p,0,dir)),bare,rendered);
    }
  }
}
grid('hands',hands,4,w,h,2);
grid('cap-sequence',toss,6,w,h,2);
grid('props',Object.keys(guards).flatMap(k=>[0,1,2,3].map(l=>drawPortrait(k,l))).concat(
  [drawCap(0),drawCap(1),drawCap(2),drawSloth(0),drawSloth(1),drawSloth(2)]),8,62,62,2);
let dogCells=0;
for (const coat of ['tricolor','red']) {
  const dog=sheets.get('actions/'+coat);
  assert.deepEqual([dog.w,dog.h],[4*80,6*80]);
  for(let id=0;id<24;id++){
    let count=0;
    for(let y=0;y<80;y++)for(let x=0;x<80;x++){
      if(dog.get(id%4*80+x,Math.floor(id/4)*80+y)<0)continue;
      assert.ok(x>0 && y>0 && x<79 && y<79,coat+' clipped cell '+id);
      count++;
    }
    assert.ok(count>300,coat+' missing cell '+id);
    dogCells++;
  }
}
console.log(total+' fighter cells across both directions and '+dogCells+' dog cells checked. All guards match, no clipping.');

const cycle = Array.from({length:6}, (_,i)=>drawRider(i));
for (const frame of cycle) assert.ok(frame.px.filter(c=>c>=0).length>3000);
grid('cyclocross',cycle,3,144,144,2);

const dyno = [false,true].flatMap(bare=>Array.from({length:6},(_,i)=>drawDyno(i,bare)));
for(const frame of dyno) {
  assert.ok(frame.px.filter(c=>c>=0).length>1600);
  assert.ok(frame.px.slice(-frame.w).every(c=>c<0));
}
grid('dyno',dyno,3,144,160,2);
