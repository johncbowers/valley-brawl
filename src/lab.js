// Extra projectile rules for the four CS fighters. The ordinary shot resolver
// still owns hurt boxes, shields, invulnerability, credit and knockback.
import { STAGE } from './arenas.js';

const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const sent=(m,f,type)=>m.shots.find(s=>s.owner===f.slot && s.type===type);
const home=f=>({x:f.x+0.76*f.face,y:f.y+0.29});

function laser(m,owner,origin,dir) {
  m.shots.push({owner,type:'laser',lab:true,x:origin.x+dir*0.32,y:origin.y+0.15,
    vx:dir*17.5,vy:0,dir,t:0,life:25,struck:new Map(),dmg:7,angle:44,
    base:5.2,growth:5.1,r:0.18});
}

export function sendTool(m,f,base) {
  const {type,dir}=base;
  function send(options) {
    m.shots.push({...base,lab:true,vy:0,...options});
  }
  switch(type) {
    case 'egg':
      send({x:f.x+dir*0.98,y:f.y+1.64,vx:dir*4.45,vy:1.25,life:68,r:0.31,
        dmg:7,angle:66,base:5,growth:4.5});
      break;
    case 'cursor': {
      const plate=sent(m,f,'egg');
      if(plate && !plate.passed) {
        // Direction at the second press determines whether the dish doubles back.
        Object.assign(plate,{passed:true,dir,life:plate.t+28,vx:dir*14,vy:0.4,
          dmg:12,base:6.6,growth:7.2,angle:36});
      } else send({vx:dir*11.6,life:23,r:0.26,dmg:5,angle:142,base:6.9,growth:1.2});
      break;
    }
    case 'token':
      send({vx:dir*8.7,vy:0.25,life:65,r:0.22,dmg:6,angle:63,base:4.6,growth:4.5});
      break;
    case 'gamepad':
      send({vx:dir,life:f.move.active+1,r:0.34,dmg:7,angle:58,base:5.45,growth:5.4});
      break;
    case 'voxel':
      send({x:f.x+dir*1.12,y:f.y+1.4,vx:dir*6.5,life:63,r:0.34,dmg:9,angle:43,base:5.5,growth:6.2});
      break;
    case 'bot':
      send({...home(f),vx:dir*6,life:100,r:0.38,dmg:6,angle:75,base:5.7,growth:3.4,
        floor:f.floor,ground:f.ground});
      break;
    case 'laser': {
      const bot=sent(m,f,'bot');
      if(bot) { bot.fired=bot.t; bot.dir=dir; }
      laser(m,f.slot,bot || home(f),dir);
      break;
    }
  }
}

// A patrol can ride a moving balcony, roll off its edge, or fly back on
// recall. The bot has only one position and never attacks during recall.
function stepBot(m,o,s,dt) {
  if(s.t>=76) {
    const target=home(o), k=1/(s.life-s.t+1);
    s.x+=(target.x-s.x)*k;
    s.y+=(target.y-s.y)*k;
    s.y+=0.06*(1-2*(s.t-76)/24)*(1-k);
    s.passive=true;
    return;
  }
  if(s.floor) {
    s.x+=s.floor.x-s.floor.wasX;
    s.y=s.floor.y+0.29;
  }
  s.passive=s.t>28;
  if(!s.passive) s.x+=s.vx*dt;
  s.x=clamp(s.x,-STAGE.half+0.25,STAGE.half-0.25);
  if(s.floor && Math.abs(s.x-s.floor.x)>s.floor.half) {
    s.floor=null;
    s.ground=false;
  }
  if(!s.ground) {
    const y=s.y-0.29;
    s.vy-=24*dt;
    s.y+=s.vy*dt;
    const floor=m.platforms.find(p=>Math.abs(s.x-p.x)<=p.half && y>=p.y && s.y<=p.y+0.29);
    if(floor || (y>=0 && s.y<=0.29)) {
      s.floor=floor || null; s.ground=true; s.vy=0; s.y=(floor?.y || 0)+0.29;
    }
  }
  if(s.t===53 && !s.fired) {
    s.fired=s.t;
    laser(m,s.owner,s,s.dir);
    m.events.push({type:'throw',projectile:'laser',slot:s.owner,x:s.x,y:s.y});
  }
}

export function stepTool(m,o,s,dt) {
  if(o.state==='gone' || o.state==='respawn') { s.life=0; return; }
  if(s.type==='bot') { stepBot(m,o,s,dt); return; }
  if(s.type==='gamepad') {
    if(o.move?.shoot!=='gamepad' || o.t>o.move.startup+o.move.active) { s.life=0; return; }
    const u=(o.t-o.move.startup-1)/(o.move.active-1);
    s.t=o.t-o.move.startup;
    s.x=o.x+s.dir*(1+3.15*Math.sin(Math.PI*u));
    s.y=o.y+1.45+0.62*Math.sin(2*Math.PI*u)-0.3*u;
    if(u>=0.5) Object.assign(s,{vx:-s.dir,dmg:11,angle:52,base:6.4,growth:7.3});
    return;
  }
  if(s.type==='voxel') {
    s.vy=2.4*Math.cos(s.t*0.18);
    if(s.t===25) s.vx=11.5*s.dir;
  }
  if(s.type==='egg' && !s.passed) s.vy-=8*dt;
  if(s.type==='token') s.vy-=21*dt;
  const oldY=s.y;
  s.x+=s.vx*dt; s.y+=s.vy*dt;
  if(s.type==='egg' || s.type==='token') {
    const deck=m.platforms.find(p=>Math.abs(s.x-p.x)<=p.half && oldY>=p.y+s.r && s.y<=p.y+s.r);
    if(deck || (oldY>=s.r && s.y<=s.r && Math.abs(s.x)<=STAGE.half)) {
      if(s.type==='token' && !s.bounced) {
        s.bounced=true; s.y=(deck?.y || 0)+s.r; s.vy=8.5; s.dmg=9; s.angle=72;
      } else s.life=0;
    }
  }
}
