// Orthographic, flat-shaded icosahedron. Cache one revolution at native resolution.
import { Sheet, hex, inside } from './pixels.js';

const phi = (1 + Math.sqrt(5)) / 2;
export const vertices = [];
for (const a of [-1,1]) for (const b of [-phi,phi])
  vertices.push([0,a,b], [a,b,0], [b,0,a]);

const edge = (a,b) => Math.hypot(...a.map((x,i)=>x-b[i])) < 2.01;
export const faces = [];
for (const [i,a] of vertices.entries()) for (let j=i+1;j<12;j++) {
  const b=vertices[j];
  if (!edge(a,b)) continue;
  for (let k=j+1;k<12;k++) if(edge(a,vertices[k]) && edge(b,vertices[k])) faces.push([i,j,k]);
}
const palette=['#391668','#6726bc','#4251ef','#138edc','#13deec','#a4ffff'].map(hex);
const ink=hex('#210e39'), gold=hex('#ffb422'), shine=hex('#fff596');

// Dual vertices are face centers. Sort each ring in the tangent plane
// around its original vertex so every polygon has cyclic winding.
function dual(mesh) {
  const vertices = mesh.faces.map(face => [0,1,2].map(k =>
    face.reduce((sum,j)=>sum+mesh.vertices[j][k],0)/face.length));
  const faces = mesh.vertices.map(([x,y,z],i)=>{
    const ring = mesh.faces.flatMap((face,j)=>face.includes(i)?[j]:[]);
    const [a,b,c] = vertices[ring[0]];
    const angle = j => {
      const [u,v,w] = vertices[j];
      return Math.atan2((y*c-z*b)*u+(z*a-x*c)*v+(x*b-y*a)*w,
        Math.hypot(x,y,z)*(a*u+b*v+c*w-(x*u+y*v+z*w)*(x*a+y*b+z*c)/(x*x+y*y+z*z)));
    };
    return ring.sort((a,b)=>angle(a)-angle(b));
  });
  return {vertices,faces};
}
const tetra = {vertices:[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]],
  faces:[[0,1,2],[1,2,3],[0,2,3],[0,1,3]]};
const octa = {vertices:[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],
  faces:Array.from({length:8},(_,i)=>[i&1,2+((i>>1)&1),4+(i>>2)])};
const icosa = {vertices,faces};
export const platonic = [tetra,dual(octa),octa,dual(icosa),icosa];
const colors = [
  ['#871440','#c71a32','#ff4130','#ff7030','#ffad51','#fff491'],
  ['#014153','#006b6a','#009886','#02c880','#45fca5','#baffd2'],
  ['#813004','#c65a00','#f88202','#ffb309','#ffda37','#ffff80'],
  ['#53148d','#8311af','#b629c6','#e03be5','#ff74ef','#ffc9ff'],
].map(row=>row.map(hex));
export function solidFrame(angle, index=4) {
  const {vertices,faces} = platonic[index];
  const paletteForFace = colors[index] || palette;
  const scale = Math.hypot(...vertices[0])/Math.hypot(1,phi);
  const s=new Sheet(36,36), c=Math.cos(angle), d=Math.sin(angle);
  const points=vertices.map(([x,y,z])=>{
    const a=(x*c-z*d)/scale, b=(x*d+z*c)/scale;
    return [a,.8*y/scale-.6*b,.6*y/scale+.8*b];
  });
  const project=([x,y])=>[Math.round(18+x*7.6),Math.round(18+y*7.6)];
  for (const face of faces) {
    // The centroid is parallel to the outward normal for every face.
    const [x,y,z]=[0,1,2].map(i=>face.reduce((sum,j)=>sum+points[j][i],0)/face.length);
    if (z<=0) continue;
    const poly=face.map(j=>project(points[j]));
    const tone=paletteForFace[Math.max(0,Math.min(5,Math.round(2-x-1.35*y+z*.45)))];
    s.shape([2,2,34,34],(u,v)=>inside(poly,u,v)?tone:-1);
    poly.forEach(([u,v],i)=>{
      const [a,b]=poly[(i+1)%face.length], n=Math.max(Math.abs(a-u),Math.abs(b-v),1);
      for(let t=0;t<=n;t++) s.set(Math.round(u+(a-u)*t/n),Math.round(v+(b-v)*t/n),v+b<34?shine:gold);
    });
  }
  const out=new Sheet(36,36);
  for(let j=1;j<35;j++) for(let i=1;i<35;i++) if(s.get(i,j)>=0)
    for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++)out.set(i+x,j+y,ink);
  out.stamp(s,0,0);
  return out;
}

// One shard per face. The expanding shell is visual only.
export function shatter(g,x,y,k,radius) {
  g.save();
  g.globalAlpha=Math.min(1,(1-k)*2);
  for(let i=0;i<faces.length;i++){
    const a=i*2.4, r=radius*(1-(1-k)**4)*(1-.09*(i%4));
    const u=x+r*Math.cos(a), v=y+r*Math.sin(a)+24*k*k;
    g.beginPath();
    for(let j=0;j<3;j++){
      const b=a+j*Math.PI*2/3+5*k*(i%2?1:-1);
      g.lineTo(Math.round(u+Math.cos(b)*8*(1-k)),Math.round(v+Math.sin(b)*8*(1-k)));
    }
    g.closePath();g.strokeStyle='#281342';g.lineWidth=2;g.stroke();
    g.fillStyle=['#55ffff','#ffbd20','#aa76ff','#fff898'][i%4];g.fill();
  }
  g.restore();
}
