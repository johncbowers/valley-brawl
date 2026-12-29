// Apollonian packing in a unit circle. Each entry is the signed curvature
// and the two curvature-weighted coordinates of a circle. Reflect one of
// four tangent circles across the other three to fill the next gap.
export function packing() {
  const minRadius=0.064;
  const initial=[[-1,0,0],[2,-1,0],[2,1,0],[3,0,2]];
  const result=[];
  function add([k,x,y]) { result.push({r:1/k, x:x/k, y:y/k}); }
  initial.slice(1).forEach(add);
  function fill(ring,skip) {
    for(let i=0;i<4;i++) {
      if(i===skip) continue;
      const reflected=ring[i].map((val,j)=>2*ring.reduce((sum,c)=>sum+c[j],0)-3*val);
      if (reflected[0]>1/minRadius) continue;
      add(reflected);
      const next=ring.slice(); next[i]=reflected;
      fill(next,i);
    }
  }
  fill(initial,-1);
  return result;
}

// Draw Phil's mathematical diagrams in the game's integer pixel grid.
// The figure, cup, espresso splash and steam are separate painted artwork.
export function mathEffects({disc,rect}) {
  const circles=packing(), ink='#24152f', ivory='#fff2c5', gold='#ffc050';
  const rims=['#fdd55b','#6df5ef','#ff91b1'];
  function diagram(x,y,t,r) {
    const a=t*0.043, cs=Math.cos(a), sn=Math.sin(a);
    disc(x,y,r+2,ink);
    disc(x,y,r+1,ivory,r-0.5);
    for(const [i,c] of circles.entries()) {
      const px=x+(cs*c.x-sn*c.y)*r, py=y+(sn*c.x+cs*c.y)*r;
      const cr=Math.max(1,Math.round(c.r*r));
      if(cr>=4)disc(px,py,cr-1,['#874233','#135967','#72315c'][i%3]);
      disc(px,py,cr,rims[i%3],Math.max(0,cr-1.5));
      if(cr>=4)disc(px,py,cr-2,ivory,cr-2.5);
    }
  }
  // A rhombille tiling. The three orientations of congruent rhombi
  // meet in alternating groups of three and six.
  function tile(x,y,s,lit) {
    const cols=lit ? ['#ffab40','#ffe491',ivory] : ['#386aab','#24bcbc','#9df9df'];
    for(let u=-s;u<s;u++) {
      const d=Math.floor(Math.abs(u)/2);
      rect(x+u,y-s+d,1,2*(s-d)+1,ink);
      rect(x+u,y-s+d+1,1,Math.max(1,s-2*d-1),cols[2]);
      if(u!==0 && u!==-s)rect(x+u,y-d+1,1,s-1,cols[u<0?0:1]);
    }
  }
  function wave(x,y,t) {
    const extent=Math.min(4,1+Math.floor(t*1.5));
    for(let i=-extent;i<=extent;i++) {
      const h= Math.abs(i)===extent ? 5 : 0;
      tile(x+i*16,y-10-h,8,(i+t)%3===0);
      if(t>1 && t<9 && i<extent) tile(x+i*16+8,y-22,8,(i+t)%3===1);
    }
  }
  function flight(x,y,s) {
    const len=Math.max(0,Math.min(5,Math.floor((s.t-2)/2)));
    for(let j=len;j>=1;j--) {
      const cx=x-s.dir*(16+j*12);
      tile(cx,y,6,j%3===0);
      if(j<len) {
        tile(cx-s.dir*6,y-9,6,true); tile(cx-s.dir*6,y+9,6,false);
      }
    }
    diagram(x,y,s.t*s.dir,Math.min(21,8+3*s.t));
  }
  return {flight,wave,diagram};
}
