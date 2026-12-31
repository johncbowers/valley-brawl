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
