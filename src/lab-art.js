// All people, equipment and effect sprites come from the pixel art atlases.
// Only the changing cord, laser trail and room projection are drawn here.
import { PX } from './arenas.js';
import { contactBoxes } from './fighters.js';

export function labArt({g,atlas,X,Y,rect,body}) {
  function stamp(i,x,y,dir=1,turn=0,scale=1) {
    g.save();
    g.translate(Math.round(x),Math.round(y));
    g.scale(dir*scale,scale);
    if(turn) g.rotate(turn);
    g.drawImage(atlas,(i%4)*80,(i>>2)*80,80,80,-40,-40,80,80);
    g.restore();
  }
  function room(f,x,y,t) {
    const v=f.move;
    const width=Math.round(contactBoxes(v,f.t)[1][0]*PX);
    const height=Math.round(128*Math.min(1,(t+8)/10));
    g.save();
    g.beginPath(); g.rect(x-width,y-height,2*width,height); g.clip();
    g.globalAlpha=.55;
    rect(x-width,y-height,width*2,height,'#221051');
    for(let k=-3;k<=3;k++) stamp(10,x+51*k,y-26,1,0,k%2?1:1.45);
    g.globalAlpha=.7;
    for(let k=-5;k<=5;k++) rect(x+25*k,y-height,1,height,'#5d65b6');
    for(let k=0;k<height;k+=24) rect(x-width,y-k,2*width,1,'#696dbd');
    rect(x-width,y-height,2*width,2,'#69faff');
    rect(x-width,y-2,2*width,2,'#f575ff');
    g.restore();
    for(const side of [-1,1]) {
      const edge=x+width*side;
      rect(edge-1,y-height,2,height,'#856aeb');
      rect(edge-2,y-53,4,49,'#43e3fa');
      stamp(11,edge,y-28,side,0,1.3);
      stamp(11,edge,y-height,side,0,.6);
    }
  }
  function behind(f,x,y,img) {
    const v=f.move;
    if(!v?.prop) return;
    const t=f.t-v.startup;
    if(t>v.active) return;
    if(v.prop==='room' && t>-8) room(f,x,y,t);
    if(t<=0) return;
    const d=f.face;
    if(v.prop==='ghost') {
      g.save();
      for(let j=3;j>0;j--) {
        g.globalAlpha=.44-.09*j;
        body(img,x-d*22*j,y);
        stamp(11,x-d*(j*26+t%4),y-22-j*11,d,0,.6);
      }
      g.restore();
    }
    if(v.prop==='flame') {
      stamp(2,x,y+10,d*(t%6<3?1:-1),0,1.1);
      stamp(2,x-17*d,y+32,d,0,.56);
    }
    if(v.prop==='spring' && t<=12) stamp(6,x,y+Math.min(40,t*6));
    if(v.prop==='portal') {
      stamp(9,x,y+Math.min(41,t*5),d,0,1.2);
      stamp(9,x,y-123,d,0,1.35);
      stamp(11,x+d*29,y-11-t*4);
    }
  }
  function front(f,m,x,y) {
    const v=f.move,d=f.face;
    if(f.kind==='kevin' && !m.shots.some(s=>s.owner===f.slot && s.type==='bot')) {
      const firing=v?.shoot==='laser' && f.t>v.startup && f.t<=v.startup+6;
      if(v?.prop!=='plane' || f.t<=v.startup)
        stamp(firing?13:12,x+39*d,y-15,d);
    }
    if(!v) return;
    const t=f.t-v.startup;
    if(t<1 || t>v.active) return;
    switch(v.prop) {
      case 'pan': stamp(3,x+d*63,y-16,d,0,.82); break;
      case 'land':
        if(f.ground) for(const side of [-1,1]) stamp(3,x+side*42,y-9,side,0,.95);
        break;
      case 'plane':
        stamp(14,x+4*d,y-16,d,-.28,1.36);
        stamp(15,x+50*d,y-28,d,t*1.32,.98);
        break;
      case 'parry': stamp(7,x+d*22,y-84,d,.12*t,.83); break;
      case 'bonus': stamp(7,x+d*74,y-63,d,.1*t,1.4); break;
    }
  }
  function projectile(s,o,x,y) {
    const {t,dir:d}=s;
    switch(s.type) {
      case 'egg':
        stamp(0,x,y,d,s.passed?-.08:Math.sin(t*.22)*.23);
        if(s.passed) stamp(1,x-d*14,y+14,-d,0,.75);
        break;
      case 'cursor': stamp(1,x,y,-d); break;
      case 'token': stamp(4,x,y,d,t*.31); break;
      case 'gamepad': {
        const gripX=X(o.x)+d*54, gripY=Y(o.y)-82;
        const n=Math.max(24,Math.ceil(Math.abs(x-gripX)));
        const slack=Math.max(4,30-n/7);
        for(let j=0;j<=n;j++) {
          const k=j/n, u=gripX+k*(x-gripX), v=gripY+k*(y-gripY)+4*k*(1-k)*slack;
          rect(u-1,v-1,3,4,'#130f20');
          rect(u,v,1,1,'#9e96af');
        }
        stamp(5,x,y,1,t*.27);
        if(s.vx*d<0) stamp(7,x+14*d,y-7,d,0,.45);
        break;
      }
      case 'voxel':
        stamp(8,x,y,d,.13*Math.sin(t*.15));
        stamp(11,x-d*21,y-9*Math.cos(.2*t),d,0,.54);
        break;
      case 'bot':
        stamp(s.fired && t<s.fired+6?13:12,x,y,d);
        if(!s.fired && t>37) rect(x+3*d-2,y-11,4,4,t%6<3?'#ff2020':'#ffff80');
        break;
      case 'laser': {
        const start=x-(d>0?31:4);
        rect(start,y-3,35,7,'#ac1244');
        rect(start,y-2,35,5,'#ff4630');
        rect(start,y-1,35,2,'#fff5c4');
        stamp(3,x,y,d,0,.33);
        break;
      }
    }
  }
  return {behind,front,projectile};
}
