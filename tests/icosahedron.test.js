import test from 'node:test';
import assert from 'node:assert/strict';
import { vertices, faces } from '../src/icosahedron.js';

test('Icosa Toss has twenty equilateral faces sharing thirty edges', () => {
  assert.equal(vertices.length, 12);
  assert.equal(faces.length, 20);
  const edges = new Map();
  for (const [a,b,c] of faces) {
    for (const [i,j] of [[a,b],[b,c],[c,a]]) {
      const key = [i,j].sort().join(',');
      assert.ok(Math.abs(Math.hypot(...vertices[i].map((x,k)=>x-vertices[j][k])) - 2) < 1e-10);
      edges.set(key, (edges.get(key) || 0) + 1);
    }
  }
  assert.equal(edges.size, 30);
  for (const count of edges.values()) assert.equal(count, 2);
});

import { platonic, solidFrame } from '../src/icosahedron.js';
test('Ascension renders all five regular solids with cyclic faces', () => {
  assert.deepEqual(platonic.map(m=>m.faces.length),[4,6,8,12,20]);
  platonic.forEach(({vertices,faces},i)=>{
    const edges=new Set(), lengths=new Set();
    for(const face of faces) face.forEach((a,k)=>{
      const b=face[(k+1)%face.length];
      edges.add([a,b].sort().join(','));
      lengths.add(Math.hypot(...vertices[a].map((x,j)=>x-vertices[b][j])).toFixed(6));
    });
    assert.equal(lengths.size,1);
    assert.equal(vertices.length-edges.size+faces.length,2);
    for(let j=0;j<36;j++) assert.ok(solidFrame(j*Math.PI/18,i).get(18,18)>=0);
  });
});
