import test from 'node:test';
import assert from 'node:assert/strict';
import '../../notation/ne/categories.js';
import {PrSS} from '../../notation/ne/PrSS.js';
import {normalizePrSS} from '../domain/prssNormal.js';

test('PrSS preserves zero, Limit, coefficients and both depth conventions', () => {
  for (const expr of [[], PrSS.init()[0], [0], [1], [0,1,0,1,0], [1,2,3,2,1,2]]) {
    const result = normalizePrSS(Object.freeze(expr));
    assert.deepEqual(result, expr);
    assert.notEqual(result, expr);
  }
});

test('PrSS absorbs smaller terms recursively, never sorts the summands', () => {
  // 1 + ω = ω; ω^(1 + ω) = ω^ω
  assert.deepEqual(normalizePrSS([0,0,1]), [0,1]);
  assert.deepEqual(normalizePrSS([0,1,1,2]), [0,1,2]);
  assert.deepEqual(normalizePrSS([1,2,2,3]), [1,2,3]);
  // ω^ω + ω^(1 + ω) = ω^ω · 2: normalize the exponents before comparing.
  const expr = Object.freeze([0,1,2,0,1,1,2]);
  assert.deepEqual(normalizePrSS(expr), [0,1,2,0,1,2]);
  // ω² + 1 + ω + 1 + ω² + 1 = ω² · 2 + 1
  assert.deepEqual(normalizePrSS([0,1,1,0,0,1,0,0,1,1,0]), [0,1,1,0,1,1,0]);
});

test('PrSS rejects undefined sequences, including malformed subtrees before absorption', () => {
  for (const expr of [null, 'Limit', [2], [0,2], [1,0], [0,1,0,2], [0,2,0,1,2],
    [0,-1], [0,0.5], [1,NaN], [0,'1'], [0,,1], [0,Infinity], [Infinity,0]]) {
    assert.throws(() => normalizePrSS(expr), /PrSS/);
  }
});

test('PrSS uses numeric depth order beyond 9 and handles deep towers iteratively', () => {
  const prefix = Array.from({length: 8}, (_, i) => i);
  assert.deepEqual(normalizePrSS([...prefix,8,9,9,8,9,10]), [...prefix,8,9,10]);
  const tower = Array.from({length: 12000}, (_, i) => i);
  assert.deepEqual(normalizePrSS(tower), tower);
});

test('PrSS normal forms are fixed points and closed under the repository FS', () => {
  function check(expr) {
    const normal = normalizePrSS(expr);
    assert.deepEqual(normalizePrSS(normal), normal);
    for (const n of [0, 2]) {
      const child = PrSS.FS(normal, n);
      assert.deepEqual(normalizePrSS(child), child);
      assert.ok(PrSS.compare(child, normal) < 0);
    }
    if (expr.length < 8) {
      for (let d = 0; d <= expr.at(-1) + 1; d++) check([...expr, d]);
    }
  }
  check([0]);
});
