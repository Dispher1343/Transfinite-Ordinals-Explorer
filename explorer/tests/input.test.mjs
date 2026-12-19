import {test} from 'node:test';
import assert from 'node:assert/strict';
import {line} from '../domain/workspace.js';
import {format,readExpr} from '../domain/notations.js';
import {translate} from '../domain/translate.js';
import {decode,encode} from '../domain/codec.js';
import {locate} from '../domain/session.js';
const expr=s=>line(s).root.children[0].expr;

test('BMS parenthesized, positional and extended digits',()=>{
  const expected=[[],[1,1,1],[2,1]];
  for(const s of ['BMS (0,0)(1,1,1)(2,1)','0 111 21','BMS 0 111 21','(0,0)(1,1,1)(2,1)'])assert.deepEqual(expr(s),expected);
  assert.deepEqual(expr('BMS 0 aF (10)1 2(16)'),[[],[10,15],[10,1],[2,16]]);
  assert.throws(()=>expr('BMS 0 a(10'));
  assert.deepEqual(locate(line('BMS',3),'0 111').node.expr,[[],[1,1,1]]);
});
test('short OCF and raw forms preserve tree values',()=>{
  for(const name of ['BOCF','MOCF','NOCF']){
    const row=line(name,4);
    for(const n of row.root.children[0].children){
      for(const mode of ['', 'raw'])assert.deepEqual(readExpr(row.id,format(row.id,n.expr,mode)),n.expr);
    }
    row.view='raw';assert.equal(decode(encode([row]))[0].view,'raw');
  }
  for(const name of ['BOCF','MOCF']){
    assert.deepEqual(expr(name+' p(W2)'),expr(name+' ψ(Ω·2)'));
    assert.notDeepEqual(expr(name+' p(W2)'),expr(name+' p(W_2)'));
    assert.equal(format(line(name).id,expr(name+' p(W^W)'),'',true),'ψ(Ω<sup>Ω</sup>)');
  }
  assert.deepEqual(expr('BOCF p1(0)'),expr('BOCF ψ_1(0)'));
  assert.deepEqual(expr('NOCF p(W2)'),expr('NOCF ψ(Ω·2)'));
  assert.notDeepEqual(expr('NOCF p(W2)'),expr('NOCF p(W_2)'));
  assert.equal(format('nocf-ebo',expr('NOCF p(W2)')),'ψ(Ω·2)');
  for(const name of ['BOCF','MOCF','NOCF','BHOφ']){
    assert.deepEqual(expr(name+' f(1,0)'),expr(name+' v(1,0)'));
    assert.deepEqual(expr(name+' e0'),expr(name+' v(1,0)'));
    assert.deepEqual(expr(name+' z0'),expr(name+' v(2,0)'));
  }
});
test('matrix translation reproduces the worked example and persists as a cell',()=>{
  const input='0 11 21 3 21 11';
  const rows=Object.fromEntries(translate(input,['MOCF','HPrSS']).results.map(r=>[r.label,r.value]));
  assert.equal(rows.BOCF,'ψ(Ω<sup>ω+1</sup>+Ω)');
  assert.equal(rows.MOCF,'ψ(Ω<sup>ω+1</sup>+1)');
  assert.equal(rows.Veblen,'ε<sub>𝜑(ω+1,0)+1</sub>');
  assert.equal(rows['0-Y'],'1,3,5,6,5,3');
  assert.equal(rows.HPrSS,'1,3,5,6,5,3');
  assert.equal(rows.BMS,'(0)(1,1)(2,1)(3)(2,1)(1,1)');
  assert.equal(decode(encode([line('互译 '+input)]))[0].id,'translate');
});
