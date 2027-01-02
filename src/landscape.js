import { sheets } from './atlas.js';
import { grainTrain, rockfall, wagon, orbitAt, FLOOD, STAGE, kingSteps, STEPS } from './arenas.js';

// A small pixel layer at the exact collision coordinates sits in front of
// the painted landscape. Bake its masonry, planks and snow once per arena.
const ink = '#17132d', white = '#fffaff', ice = '#c1dcff', blue = '#8094d0';
const gold = '#ffbc38', light = '#fff1a3', red = '#dc3e3e', teal = '#208578';

function foundation(arena, width) {
  const c = document.createElement('canvas');
  c.width = width; c.height = 148;
  const g = c.getContext('2d');
  const r = (x,y,w,h,col) => { g.fillStyle = col; g.fillRect(x,y,w,h); };
  let n = 119;
  const rand = max => ((n = (1664525*n + 1013904223) >>> 0) / 4294967296 * max) | 0;
  r(0, 4, width, 144, ink);
  if (['market','dome','luray'].includes(arena)) {
    const space=arena==='dome', cave=arena==='luray';
    const colors=space?['#241941','#463166','#7467ad','#5effff']:
      cave?['#3a2142','#693258','#a25242','#ffe287']:['#54283b','#934036','#c46a3a','#ffe097'];
    const [deep,mid,hi,edge]=colors;
    for(let j=0;j<8;j++) for(let x=-j%2*26;x<width;x+=55) {
      const y=8+18*j;
      r(x+1,y,53,16,deep);r(x+2,y,51,12,mid);r(x+1,y,52,2,hi);
      for(let q=0;q<5;q++) r(x+4+rand(33),y+3+rand(10),rand(13),2,deep);
    }
    for(let x=4;x<width-5;x+=43) {
      r(x,10,10,138,ink); r(x+2,10,6,138,deep); r(x+2,12,2,132,hi);
      r(x+2,15,5,4,edge);
      if(space) r(x+17,15,20,2,edge);
    }
    r(0,0,width,10,ink);r(1,1,width-2,6,hi);r(1,1,width-2,3,edge);
    r(3,1,width-6,1,white);
    return c;
  }
  if (arena === 'king') {
    // Limestone cap, brick piers and recessed purple panels along the terrace.
    r(2,9,width-4,139,'#393051');
    for (let x=3;x<width-4;x+=44) {
      const w=Math.min(40,width-x-3);
      r(x,11,w,137,'#5c437b'); r(x+1,16,w-2,126,'#36275a');
      for (let j=0;j<4;j++) {
        r(x+3+j*10,17,4,123,'#46346c');
        r(x+3+j*10,17,1,123,'#5f4883');
      }
    }
    // Look through the bays on either side to see the stairs continuing
    // down the hill. Keep solid end piers at both grabbable ledges.
    for (const x of [12,width-102]) {
      g.clearRect(x,17,90,131);
      for (let j=0;j<9;j++) for (const q of [x+2*j, x+88-2*j]) {
        r(q,17,2,19-2*j,ink); r(q,17,2,16-2*j,'#725270');
      }
    }
    for (const x of [2,98,width/2-11,width-120,width-24]) {
      for (let y=14;y<146;y+=9) {
        r(x,y,22,8,'#a87977'); r(x,y,22,1,'#edb689');
        r(x+(y%2 ? 6 : 15),y,1,8,'#704a60');
      }
      r(x+19,14,3,130,'#6f495c');
    }
    r(1,9,width-2,6,'#80545d'); r(1,9,width-2,3,'#f6cf9e');
    r(1,15,width-2,2,ink);
    for (let x=12;x<width-1;x+=26) r(x,9,1,5,'#ae796e');
  } else if (arena === 'western' || arena === 'court' || arena === 'oldtown') {
    const cliff = arena === 'western', brick = arena === 'oldtown';
    const colors = cliff ? ['#312344','#493256','#564166','#794b73','#ae6780'] :
      brick ? ['#3e2039','#592740','#733449','#904054','#b64a54'] :
      ['#333251','#494362','#575273','#696383','#9085a1'];
    for (let y=12; y<c.height;) {
      const h = cliff ? 12+rand(19) : brick ? 8 : 13;
      for (let x=2; x<width-2;) {
        const w = Math.min(width-2-x, cliff ? 11+rand(38) : (x===2 ? rand(15)+5 : brick ? 22 : 36));
        const k = 1+rand(3);
        r(x,y,w-1,h-1,colors[k]);
        r(x,y,w-1,1,colors[k+1]); r(x,y+1,1,h-2,colors[k-1]);
        r(x,y+h-2,w-1,1,colors[0]);
        if (cliff) {
          for (let a=0; a<7; a++) {
            const u=rand(w-1);
            r(x+u,y+rand(h-2),Math.min(w-u,rand(8)+1),1+rand(3),colors[Math.max(0,k-1)]);
          }
          for (let a=0; a<4; a++) r(x,y+a,4-a,1,ink);
        }
        x+=w;
      }
      y+=h;
    }
    if (cliff) {
      for (let x=0; x<width; x++) {
        const h = Math.max(0, Math.floor((60-Math.min(x,width-x-1)) * (0.97+0.16*Math.sin(x*0.32))));
        if (h>0) g.clearRect(x,Math.max(19,78-h),1,148);
      }
    } else {
      r(0,9,width,5,ink); r(1,9,width-2,2,brick ? '#ffb7a2' : '#c7b3c6');
      r(1,11,width-2,2,brick ? '#be5452' : '#766d91');
    }
  } else {
    const castle = arena === 'castle';
    const board = castle ? ['#63384d','#9d5340','#bf763f','#e3a555','#ffd989'] :
      ['#45283c','#663640','#86443f','#b26043','#d8865c'];
    for(let x=2; x<width-2; x+=16) {
      const k = 1+rand(3);
      r(x,6,15,142,board[k]); r(x,6,2,142,board[k+1]); r(x+13,6,2,142,board[k-1]);
      for (let b=0;b<7;b++) r(x+2+rand(11),12+rand(132),1,rand(12)+1,board[k-1]);
    }
    for(const y of [8,38,82]) {
      r(0,y,width,11,ink); r(2,y+1,width-4,8,board[1]); r(2,y+1,width-4,2,board[3]);
      for(let x=7;x<width;x+=16) { r(x,y+4,3,3,ink); r(x,y+4,2,1,board[4]); }
    }
    for(const x of [2, width-18]) {
      r(x,7,16,141,ink); r(x+1,8,14,140,castle ? '#23599e' : '#ae3030');
      r(x+3,8,3,140,castle ? '#579bcd' : '#ef5843');
    }
  }
  // The dark lower lip and continuous snow line identify the playable edge.
  r(0,0,width,9,ink); r(1,1,width-2,6,blue); r(1,1,width-2,4,ice);
  r(1,1,width-2,2,white);
  for (let x=1; x<width-12; x+=3+rand(7)) {
    const w=2+rand(9), h=rand(3);
    r(x,2,w,1+h,white); r(x,4+h,w,1,ice);
    if(rand(7)===0) for(let j=0; j<5; j++) {
      r(x+(j>>1),6+j*2,5-j,2,blue); r(x+(j>>1),6+j*2,1,2,ice);
    }
  }
  for (const x of [0,width-7]) {
    r(x,0,7,10,ink); r(x+1,1,5,8,gold); r(x+1,1,5,3,light);
  }
  return c;
}

export function landscape({ g, W, H, PX, X, Y, rect:r, disc, picture }) {
  const images = new Map(), foundations = new Map();
  const half = Math.round(STAGE.half * PX);
  const image = key => {
    if (!images.has(key)) images.set(key,picture(sheets.get('arenas/' + key)));
    return images.get(key);
  };
  function railYard(x,y,frame) {
    const a=grainTrain(frame);
    if(a.warning) {
      const glow=g.createRadialGradient(x+343,y+94,2,x+343,y+94,51);
      glow.addColorStop(0,'#ffffb9'); glow.addColorStop(.36,'#ff7a00aa'); glow.addColorStop(1,'#ff361000');
      g.save(); g.globalCompositeOperation='lighter';
      g.globalAlpha=.48-.4*Math.cos(a.tick*Math.PI/15);
      g.fillStyle=glow; g.fillRect(x+290,y+42,106,106);g.restore();
    }
    // The switcher noses out of the left bay and backs into the mill.
    if(a.tick<180 || a.tick>=450) return;
    const depth=Math.sin(Math.PI*(a.tick-180)/270)**2;
    const u=x+320-Math.round(30*depth), v=y+236+Math.round(37*depth);
    const w=14+2*Math.round(22*depth), h=Math.round(w*1.24);
    g.save(); g.globalAlpha=Math.min(1,(a.tick-180)/23,(450-a.tick)/23);
    g.drawImage(image('engine'),u-w/2,v-h,w,h);
    disc(u,v-Math.round(h*.65),Math.max(1,Math.round(w*.055)),light);
    g.restore();
  }
  function back(key, cam, ox, oy, empty, frame=0, tourAge=-1) {
    // Clamp to available bleed even during a powerful launch.
    const x = Math.max(-64, Math.min(0, Math.round(-32 - cam.x * 0.21 + ox)));
    const art = image(key);
    const y = Math.max(H-art.height, Math.min(0, Math.round((key === 'court' || key === 'king' ? -1 : -17) + cam.y * 0.18 + oy)));
    g.drawImage(art,x,y);
    if(key==='court' && tourAge>=0) {
      g.save();
      g.globalAlpha=Math.min(1,(tourAge+1)/15,(360-tourAge)/30);
      g.drawImage(image('vatican'),x,y);
      g.restore();
    }
    if(key==='mordor') railYard(x,y,frame);
    if(key==='king' && empty) g.drawImage(image('plinth'),x+350,y+128);
    r(0,0,W,H, key === 'castle' ? '#b6d5fc42' : key === 'massanutten' ? '#c9b9f028' : '#241a4830');
  }
  function line(x0,y0,x1,y1,w,col) {
    const steps = Math.max(1,Math.abs(x1-x0),Math.abs(y1-y0));
    for(let i=0;i<=steps;i++) r(x0+(x1-x0)*i/steps,y0+(y1-y0)*i/steps,w,w,col);
  }
  function garland(x,y,w,t) {
    const count = Math.max(1,Math.round(w/50));
    for(let i=0;i<=w;i++) {
      const u = i*count/w, v = u-Math.floor(u), cy = y+Math.round(v*(1-v)*21);
      r(x+i,cy,1,3,'#10263c'); r(x+i,cy,1,1,teal);
      if(i%7===3) {
        const k = (i-3)/7, lit = (k + Math.floor(t/34))%4 !== 0;
        r(x+i-1,cy+2,3,4,ink);
        r(x+i-1,cy+2,2,3,lit ? ['#ff6262',light,'#45efce','#ff9b3a'][k%4] : '#815474');
        if(lit) r(x+i-1,cy+2,1,1,white);
      }
    }
  }
  function deck(x,y,h,top,shade) {
    r(x-h,y-1,h*2,12,ink);
    r(x-h+2,y+3,h*2-4,6,shade); r(x-h+1,y+2,h*2-2,5,top);
    r(x-h+1,y,h*2-2,2,white); r(x-h+2,y+2,h*2-4,1,ice);
    for (let i=-h+5;i<h-2;i+=9) { r(x+i,y+4,2,2,shade); r(x+i,y+4,1,1,white); }
  }
  function circuitStep(x,y,h,high,arrow,t) {
    // Keep the white landing stripe at the collision height. Each inlay
    // shows the step's bit between changes, then a pair of direction cues.
    const lit = arrow ? (t%30 < 15 ? light : gold) : high ? '#8bf7fe' : '#c4a3fa';
    r(x-h+5,y+5,2*h-10,10,ink);
    r(x-h+7,y+8,2*h-14,5,'#533577');
    r(x-h+10,y+11,2*h-20,2,'#9265d7');
    deck(x,y,h,arrow ? gold : '#9258ce','#352653');
    r(x-h+6,y+4,2*h-12,5,'#342253');
    for (const side of [-1,1]) {
      const end=x+side*(h-10);
      r(end-4,y+4,9,1,lit); r(end-2,y+5,5,2,lit);
      r(side<0 ? end+4 : x+10,y+6,h-23,1,lit);
    }
    r(x-11,y+2,22,12,ink); r(x-10,y+3,20,10,'#271c44');
    if (arrow) {
      for (const dx of [-4,4]) for(let s=-3;s<=3;s++)
        r(x+dx+s,y+(arrow>0 ? 5 : 9)+arrow*Math.abs(s),1,3,lit);
    } else if (high) {
      r(x-1,y+5,2,7,lit); r(x-2,y+6,1,1,lit); r(x-2,y+11,5,1,lit);
    } else {
      r(x-2,y+5,5,7,lit); r(x-1,y+6,3,5,'#271c44');
    }
  }

  function projection(t) {
    const a=orbitAt(t);
    if(!a) return;
    g.save();
    g.globalAlpha=a;
    r(0,0,W,H,'#06072fbd');
    for(let j=0;j<90;j++) {
      const x=(j*167+Math.floor(t*(1+j%3)*.14))%W, y=j*53%H;
      r(x,y,1+(j%3===0),1,ice);
    }
    g.drawImage(image('saturn'),Math.round(164+40*Math.cos(t/124)),Math.round(2+100*(1-a)));
    g.restore();
  }
  function awning(x,y,h,p,t,i) {
    const dt=t-p.spring;
    const sag=dt<14?Math.round(Math.sin(dt/14*Math.PI)*7):0;
    for(const q of [x-h+6,x+h-10]) {
      r(q-1,y,6,Y(0)-y,ink);r(q,y,3,Y(0)-y,'#d98f47');r(q,y,1,Y(0)-y,light);
    }
    const color=i?'#098375':'#cf2544', shadow=i?'#08505a':'#842041';
    for(let j=0;j<10;j++) {
      const u=x-h+j*13,v=y+Math.round(sag*Math.sin(j*.35));
      r(u,v,14,21,ink);r(u+1,v+1,13,15,j%2?'#fff4ce':color);
      r(u+1,v+13,13,6,j%2?'#deac7c':shadow);
      r(u+3,v+18,9,4,ink);r(u+3,v+17,9,3,j%2?'#fff4ce':color);
      r(u+1,v+1,13,2,white);
    }
  }
  function crossings(m) {
    if(m.arena==='mordor') {
      const a=grainTrain(m.frame);
      if(a.moving) a.birds.forEach((x,i)=>{
        if(Math.abs(x)>STAGE.half+.3) return;
        g.save(); g.translate(X(x),Y(0)); g.scale(a.dir,1);
        const pose=(Math.floor(m.frame/5)+i)%4;
        g.drawImage(image('hens'),pose*32,0,32,25,-16,-25-(pose%2?0:3),32,25);
        g.restore();
      });
    } else if(m.arena==='luray') {
      const a=rockfall(m.frame),x=X(a.x);
      if(a.warning || a.falling) {
        const y=Y(a.tip);
        r(x-26,y,52,Y(0)-y,'#ff903932');
        r(x-26,Y(0)-5,52,4,m.frame%16<8?'#ff5738':light);
        if(a.warning) {
          const v=Y(.53)+Math.round(3*Math.sin(m.frame*.2));
          for(let j=-10;j<=10;j++) {
            r(x+j,v-Math.abs(j),1,7,ink);
            r(x+j,v-Math.abs(j)+1,1,4,'#ffcd43');
          }
          g.save(); g.shadowColor='#fff1ab'; g.shadowBlur=10;
        }
        g.drawImage(image('spike'),x-45+(a.warning?Math.round(3*Math.sin(m.frame)):0),y-105);
        if(a.warning) g.restore();
        if(a.warning) for(let j=0;j<7;j++) r(x-20+j*6,y+(j*43+m.frame*3)%182,3,4,gold);
      }
    } else if(m.arena==='market') {
      const a=wagon(m.frame);
      if(a.warning) for(let i=0;i<3;i++){
        const u=X(a.dir*(-4.94+i*.28)),v=Y(.62);
        for(let j=-9;j<=9;j++) r(u-a.dir*Math.abs(j),v+j,5,1,(i+Math.floor(m.frame/8))%3?'#ff4e25':light);
      }
      if(a.moving) {
        g.save(); g.translate(X(a.x),Y(0)); g.scale(a.dir,1);
        g.drawImage(image('cart'),-34,-56+(m.frame%6<3?0:1)); g.restore();
      }
    }
  }
  function platforms(m) {
    if(m.arena==='dome') projection(m.frame);
    const t = m.frame, base = Y(0);
    const steps = m.arena==='king' && kingSteps(t);
    for (const [i,p] of m.platforms.entries()) {
      const x=X(p.x), y=Y(p.y), h=Math.round(p.half*PX);
      if(m.arena==='mordor') {
        for(const u of [x-h+11,x+h-11]) for(let j=y-5;j>-7;j-=7) {
          r(u-2,j,5,8,ink); r(u-1,j+1,3,6,'#b1765e');
          r(u,j+2,1,4,ink); r(u-1,j+1,1,3,'#ffd599');
          r(u,j+5,1,4,'#ceb1a0');
        }
        g.drawImage(image('gantry'),x-h-1,y-1,2*h+2,23);
      } else if(m.arena==='market') awning(x,y,h,p,t,i);
      else if(m.arena==='luray') {
        g.drawImage(image('slab'),x-h-3,y-2,h*2+6,i===2?57:41);
        if(i===2 && t%540>425 && t%12<6) r(x-h,y,h*2,3,'#ff704c');
      } else if(m.arena==='dome') {
        deck(x,y,h,'#67529d','#3e2463');
        r(x-h+3,y,h*2-6,3,orbitAt(t)>.1?'#5affff':'#ffaf48');
        for(let j=-h+8;j<h;j+=16) r(x+j,y+8,7,2,ice);
      } else if (steps) {
        const arrow = steps.lit && steps.moving === (i >> 1) ? steps.direction : 0;
        circuitStep(x,y,h,p.y===STEPS.high,arrow,t);
      } else if (m.arena==='massanutten') {
        // Red enamel lift seats suspended on parallel steel cables.
        const k = 1.02/1.85, anchor = y-87;
        line(-2,anchor+(x+2)*k,W,anchor-(W-x)*k,2,'#37324d');
        r(x-6,anchor-2,13,6,ink); r(x-4,anchor-1,9,3,'#969dbc');
        r(x-2,anchor+2,5,22,ink); r(x-1,anchor+2,2,21,'#b6c9d5');
        for (const side of [-1,1]) {
          const q=x+side*(h-6);
          line(x-1,anchor+20,q-1,anchor+32,4,ink); line(x,anchor+21,q,anchor+33,2,'#b2c0d7');
          r(q-1,anchor+33,4,55,ink); r(q,anchor+33,2,55,'#92a2bf');
        }
        for(const yy of [y-19,y-11]) {
          r(x-h+4,yy,2*h-8,7,ink); r(x-h+5,yy+1,2*h-10,4,'#b83446'); r(x-h+5,yy+1,2*h-10,1,'#f68360');
        }
        deck(x,y,h,'#fc5241','#a12540');
        for(const q of [x-h+3,x+h-12]) r(q,y+3,9,4,gold);
      } else if (m.arena==='oldtown') {
        for (const q of [x-h+9,x+h-19]) {
          r(q,y+6,11,base-y,ink); r(q+1,y+8,9,base-y-8,'#7876a4');
          r(q+1,y+8,5,base-y-8,'#c9bdda'); r(q-2,base-12,15,12,'#504676');
          r(q-2,base-12,15,3,'#eedad8');
          for(let j=0;j<4;j++) r(q+1,y+22+j*15,8,4,'#ac3d56');
        }
        deck(x,y,h,i ? '#66c6b4' : '#e55f64','#52335d'); garland(x-h+2,y+8,2*h-5,t);
      } else if (m.arena==='court') {
        line(X(0)-2,Y(6.08),x-2,y+12,5,'#35233a');
        line(X(0)-1,Y(6.08),x-1,y+12,2,'#efb953');
        for(let j=-h+8;j<h;j+=12) {
          const len = Math.round((1-Math.abs(j)/h)*11);
          r(x+j-3,y+8,7,len+2,ink); r(x+j-2,y+8,4,len,gold);
        }
        deck(x,y,h,'#2da498','#185667');
        const cy=y+10, a=t*Math.PI/90;
        disc(x,cy,13,ink); disc(x,cy,11,gold); disc(x,cy,9,'#ac5834'); disc(x,cy,8,light);
        for(let j=0;j<12;j++) r(x+7*Math.sin(j*Math.PI/6),cy-7*Math.cos(j*Math.PI/6),1,1,ink);
        line(x,cy,x+6*Math.sin(a),cy-6*Math.cos(a),1,ink);
        line(x,cy,x+4*Math.sin(a/12),cy-4*Math.cos(a/12),1,ink); disc(x,cy,1,red);
      } else if (m.arena==='castle') {
        const bridge=i===2;
        for(const q of [x-h+4,x+h-12]) {
          if (bridge) {
            const end=X(Math.sign(q-X(0))*2.31);
            line(q,y+3,end,Y(2.12)+4,3,ink); line(q+1,y+3,end+1,Y(2.12)+4,1,gold);
          } else {
            r(q-2,y+4,13,base-y,ink); r(q,y+5,9,base-y,'#205497'); r(q,y+5,3,base-y,'#3974b4');
            for(let j=y+15;j<base;j+=19) r(q+2,j,4,3,ice);
          }
        }
        deck(x,y,h,bridge ? '#ce7641' : '#236fce',bridge ? '#763b3f' : '#1e346b');
        if (bridge) for(let j=x-h+7;j<x+h-2;j+=10) r(j,y+3,1,7,'#582736');
        else for(let j=-h+17;j<h-7;j+=16) {
          r(x+j,y+7,12,19,ink); r(x+j+1,y+7,10,18,'#ae573c'); r(x+j+2,y+8,7,16,'#eda554');
          r(x+j+2,y+9,2,13,'#ffcd70');
        }
      }
    }
  }
  function terrain(m) {
    if(m.arena==='mordor') {
      const x=X(0)-half,y=Y(0),width=2*half;
      const a=grainTrain(m.frame);
      r(x,y,width,148,ink);
      for(let j=0;j<6;j++) for(let i=0;i<10;i++) {
        const u=x+53*i,v=y+31+20*j;
        r(u+1,v,51,18,'#36324c');r(u+1,v,51,2,'#56516b');
        r(u+2,v+3,2,2,'#817487');r(u+47,v+3,2,2,'#817487');
      }
      r(x,y,width,3,light);r(x,y+3,width,2,gold);
      const offset=a.dir*Math.round((a.moving?a.tick-270:0)*PX*a.speed/60);
      for(let u=12;u<width;u+=22) {
        disc(x+u,y+11,5,'#777692');disc(x+u,y+11,3,ink);
        r(x+(u+offset+width)%width,y+2,3,3,'#9f552c');
      }
      g.save();g.beginPath();g.rect(x,y+17,width,12);g.clip();
      for(let u=-25;u<width+25;u+=26)
        for(let j=0;j<12;j++) r(x+u-j+offset%26,y+17+j,13,1,j<3?light:gold);
      g.restore();
      for(const u of [x+7,x+width-8]) {
        r(u-6,y-9,13,10,ink);r(u-4,y-8,9,7,a.warning && a.tick%30<15?'#ff3522':gold);
        r(u-3,y-7,4,3,light);
      }
      if(a.warning) for(let i=0;i<3;i++) {
        const u=X(a.dir*(-4.83+i*.29));
        for(let j=-8;j<=8;j++) r(u-a.dir*Math.abs(j),y-30+j,5,1,(i+Math.floor(a.tick/8))%3?gold:white);
      }
      return;
    }
    if(!foundations.has(m.arena)) foundations.set(m.arena,foundation(m.arena,2*half));
    const x=X(0)-half, y=Y(0)-1;
    if(m.arena==='luray') {
      for(let i=0;i<5;i++) {
        const u=x+i*106;
        g.drawImage(image('slab'),u,y-2,106,60+i%2*12);
      }
      r(x,y,2*half,2,light);
      r(x,y+3,2*half,2,'#eb9748');
      return;
    }
    g.drawImage(foundations.get(m.arena),x,y);
    if(m.arena==='dome') {
      const power=orbitAt(m.frame);
      r(x+1,y+8,2*half-2,40,ink);
      for(let i=0;i<32;i++){
        const u=x+10+i*16;
        const v=5+Math.round((3+power*8)*(1+Math.sin(i*.7-m.frame*.08)));
        r(u,y+12,11,v,'#413072');
        r(u,y+10,11,3,power>.3?'#59e6ff':'#ffb954');
        r(u,y+10+v,11,1,'#947bff');
      }
    }
    if(m.arena==='market') {
      for(let i=0;i<10;i++){
        const u=x+5+i*52;
        r(u,y+10,47,26,ink);
        for(let j=0;j<5;j++){
          const a=u+5+9*j,b=y+18+(i+j)%3;
          disc(a,b,5,['#ef4229','#ffbb34','#94cf2b'][i%3]);
          r(a-2,b-2,2,2,light); r(a,b-6,4,2,'#69ad41');
        }
        r(u,y+22,47,6,'#bd6634');r(u,y+22,47,2,'#ffb958');
      }
    }
    if (m.arena==='oldtown' || m.arena==='court') garland(x+5,y+9,2*half-11,m.frame);
    if (m.arena==='castle') {
      for(const q of [x+4,x+2*half-13]) {
        r(q-1,y-14,11,15,ink); r(q+1,y-12,7,10,m.river.warning && m.frame%30<16 ? '#ff472d' : gold);
        r(q+1,y-12,4,3,white);
      }
    }
  }
  function water(m) {
    const {height:h,direction:d}=m.river;
    const surface = Math.round(Y(0)+21-53*h);
    const u = m.frame*d;
    const rush = m.river.speed / FLOOD.peak;
    r(0,surface+3,W,H,'#1b73bda8');
    for (let x=0;x<W;x+=3) {
      const y=surface+Math.round((2+3*rush)*Math.sin((x-u*3.4)/11)+Math.cos((x-u)/5));
      r(x,y,3,6,'#60cfefc0'); r(x,y,3,2,ice);
      if ((x-u+5000)%36<10) r(x,y,3,1,white);
    }
    for(let j=0;j<36;j++) {
      const x=(j*41 + d*(m.frame*(2+j%4))%620+620)%620-22, y=surface+6+j*7%21;
      r(x,y,6+j%11+Math.round(10*rush),1,'#90ecff'); r(x+4,y+1,4,1,'#fff8ff');
    }
    // Whitecaps stream downstream, including in the animated stage preview.
    if (h>0.3) for(let i=0;i<8;i++) {
      const x=(i*83+u*4%660+660)%660-36;
      const y=surface+Math.round(3*Math.sin((x-u*3.4)/11));
      const crest=Math.round(rush*(4+3*Math.sin(i+m.frame*.19)));
      for(let k=0;k<crest;k++) r(x+d*k*2,y-k,4,2,ice);
      r(x+d*crest*2-1,y-crest,5,2,white);
      if(crest>3) r(x+d*(crest*2+5),y-crest-3,2,2,white);
    }
  }
  return { image, back, platforms, terrain, water, crossings };
}
