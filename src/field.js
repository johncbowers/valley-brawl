// Kellie's lash is a flexible prop. Each curve starts on the handle in the
// corresponding drawing. The tip unrolls, goes taut, then loses tension.
import { PX } from './arenas.js';
import { MOVES } from './sprites.js';

export function whipCurve(f) {
  const v = f.move, t = f.t - v.startup;
  // Four points for the braided leather, three more for its tapered end.
  if (t <= -4) {
    const wind = Math.min(1, f.t / (v.startup - 4));
    return [-35,-85, -63,-72, -75,-55-70*wind, -57,-50-79*wind,
      -39,-46-90*wind, -28,-22-118*wind, -66+76*wind,-26-111*wind];
  }
  if (t <= 0) {
    const u = (t+3)/4;
    return [70,-68, 101,-72, 100+45*u,-123+43*u, 85+66*u,-125+44*u,
      66+91*u,-132+47*u, 54+105*u,-139+42*u, 7+153*u,-137+50*u];
  }
  if (t <= v.active) {
    const [end, up] = v.boxes.at(-1), bend = (t-3)*2;
    return [70,-68, 83,-69, 101,-78+bend, 118,-77,
      134,-76-bend, 149,-81, end*PX,-up*PX];
  }
  const k = t-v.active;
  const hold = Math.ceil(v.recovery * 0.35)-1;
  if (k <= hold) return [70,-68, 100,-69, 117,-78+k*4, 134-k*3,-76+k*5,
    148-k*4,-75+k*6, 159-k*6,-82+k*4, 166-k*5,-78+k*3];
  if (k <= 19) {
    const r = (k-hold)/(19-hold);
    return [30,-37, 53,-25, 45,-8, 62-16*r,-8-15*r,
      80-37*r,-7-20*r, 92-64*r,-16, 120-86*r,-54+27*r];
  }
}

function cubic(a,b,c,d,t) {
  const s = 1-t;
  return Math.round(s*s*s*a + 3*s*t*(s*b+t*c) + t*t*t*d);
}

export function fieldKit({g, rect, star, tools, soil}) {
  function braid(path) {
    // Dark outline under alternating warm and cool pixels. Work in native
    // pixels, so neither the edges nor the braid blur on a scaled canvas.
    for (const border of [true,false]) for (const offset of [0,6]) {
      const [x0,y0,x1,y1,x2,y2,x3,y3] = path.slice(offset,offset+8);
      let lastX, lastY;
      for (let i=0;i<=110;i++) {
        const u=i/110;
        const x=cubic(x0,x1,x2,x3,u), y=cubic(y0,y1,y2,y3,u);
        if (x===lastX && y===lastY) continue;
        lastX=x; lastY=y;
        const w=offset===0 ? 2 : 1;
        if (border) rect(x-1,y-1,w+2,w+2,'#24131a');
        else rect(x,y,w,w,(x-y)&2 ? '#c7733b' : '#f5be6a');
      }
    }
  }
  function effect(f, pose, x, y) {
    const v=f.move, t=f.t-v.startup;
    g.save(); g.translate(x,y); g.scale(f.face,1);
    if (v.prop==='whip') {
      const path=whipCurve(f);
      if (path) braid(path);
      if (t>0 && t<=v.active) {
        const [tx,ty]=path.slice(-2);
        star(tx,ty,12-t,'#ffb431',5,0.28*t);
        star(tx,ty,8-t,'#fffbd9',5,0.28*t);
      }
    } else if (v.prop==='rope' && t>0 && t<=v.active) {
      const height=pose===MOVES.kellie.uspecial.h[0] ? 102 : 126;
      const wave=Math.round(6*Math.sin(t*0.4));
      const top=-height-Math.min(220,t*60,(v.active+1-t)*44);
      braid([26,-height, 27,-height-22, 28+wave,-height-30, 30+wave,(top-height)/2,
        31+wave,top+15, 34,top+8, 36,top]);
    } else if (v.prop==='dig' && t>=-2 && t<16) {
      const frame=t<=1 ? 0 : t<=7 ? 1 : 2;
      g.drawImage(soil,frame*96,0,96,96,-1,-96,96,96);
    }
    g.restore();
  }
  function toss(s,x,y) {
    g.save(); g.translate(x,y); g.scale(s.dir,1);
    g.drawImage(tools,(s.t%12)*40,0,40,40,-20,-20,40,40);
    g.restore();
  }
  return { effect, toss };
}
