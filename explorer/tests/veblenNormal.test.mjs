import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeVeblen as normalize} from '../domain/veblenNormal.js';
import {VeblenPhi as V} from '../../notation/ne/Veblen.js';

const parse=V.display.from_display;
function check(input,expected){
  const actual=normalize(parse(input));
  assert.deepEqual(actual,parse(expected),input);
  assert.deepEqual(normalize(actual),actual,`idempotence: ${input}`);
}

test('ordinal sums absorb smaller suffixes, never reorder or erase equal primes',()=>{
  check('0+0','0');
  check('1+ω+1+ω+0+1','ω2+1');
  check('ω+1+φ(1,0)+ω+1','φ(1,0)+ω+1');
  check('φ(φ(1,0))+φ(1,0)','φ(1,0)2');
  assert.deepEqual(normalize([1,[parse('ω+1'),parse('ω+1')]]),parse('ω2+1'));
  assert.deepEqual(normalize([1,[]]),[0]);
});

test('fixed points reduce bottom-up in tails and slot values',()=>{
  check('φ(φ(φ(1,0)))','φ(1,0)'); // ω^ε₀ = ε₀
  check('φ(1,φ(2,0))','φ(2,0)');
  check('φ(φ(1,0,0),0)','φ(1,0,0)'); // φ_Γ₀(0) = Γ₀
  check('φ(φ(φ(1,0,0)),0+0)','φ(1,0,0)');
  check('φ(0,0,1+ω)','φ(ω)');
  check('φ(1+ω,0)','φ(ω,0)');
});

test('a fixed-point rule cannot ignore the index, boundedness or a nonzero tail',()=>{
  for(const s of [
    'φ(1,φ(1,0))','φ(φ(1,0),0)','φ(φ(1,0,0),1)',
    'φ(φ(1,0,0),φ(1,0,0))','φ(φ(1,0)+1)',
  ])check(s,s);
});

test('compound positions normalize recursively, retaining the position/value distinction',()=>{
  check('φ(1@(1,1+ω);0)','φ(1@(1,ω);0)');
  check('φ(1@(0,0,1);0)','φ(1@1;0)');
  const delta='φ(1@(1,0);0)';
  check(`φ(1@${delta};0)`,delta);
  check(`φ(2@${delta};0)`,`φ(2@${delta};0)`);
  check(`φ(1@${delta},${delta}@0;0)`,`φ(1@${delta},${delta}@0;0)`);
});

test('Limit is a top-level sentinel; normalization does not modify shared input',()=>{
  assert.equal(normalize(Infinity),Infinity);
  const input=parse('φ(φ(1,0))2+0');
  const before=structuredClone(input);
  const output=normalize(input);
  assert.deepEqual(output,parse('φ(1,0)2'));
  output[1][0][1].pop();
  assert.deepEqual(input,before);
});

test('ambiguous positions and invalid nodes fail explicitly',()=>{
  for(const s of ['φ(1@1,2@1,0)','φ(1@1,1@2,0)','φ(1@(1@0,1@1);0)',
    'φ(1@(1+ω),2@ω;0)'])assert.throws(()=>normalize(parse(s)),/槽位/,s);
  for(const bad of [null,[],[0,0],[3],[1,null],[1,[Infinity]],[2,[],Infinity],
    [2,[[[],[0],1]],[0]],[2,[[[0],[0]]],[0]]])assert.throws(()=>normalize(bad),TypeError);
  const cycle=[2,[]];
  cycle.push(cycle);
  assert.throws(()=>normalize(cycle),/过深/);
});
