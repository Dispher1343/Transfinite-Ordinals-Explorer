import {test} from 'node:test';
import assert from 'node:assert/strict';
import {line} from '../domain/workspace.js';
import {def,format,comparisonText} from '../domain/notations.js';
import {expand,inspectNode,locate} from '../domain/session.js';
import {encode,decode} from '../domain/codec.js';
import {treeCSV,fromCSV} from '../domain/csv.js';
const head=r=>r.root.children[0];
const label=(r,n)=>format(r.id,n.expr);
const next=r=>expand(r,head(r)).copy;

test('LPrSS uses a flat word, including repeated heights and a terminal predecessor',()=>{
  const r=line('LPrSS 1,4,3,5,7,8');
  assert.deepEqual(head(r).expr,[0,3,2,4,6,7]);
  const preview=inspectNode(r,head(r));
  assert.deepEqual(preview.next,[0,3,2,4,6,6]);
  head(r).note='起点';
  const first=next(r);
  assert.equal(label(first,head(first).children[0]),'1,4,3,5,7,7');
  const [again]=decode(encode([first]));
  const after=next(again);
  assert.equal(label(after,head(after).children[0]),'1,4,3,5,7,7,7');
  assert.equal(head(after).note,'起点');
  assert.deepEqual(locate(r,'1,4,3,5,7,7').node.expr,preview.next);
  const csv=fromCSV(r.id,treeCSV(after));
  assert.equal(head(csv).note,'起点');
  assert.deepEqual(csv.root.children[1].expr,head(after).children[0].expr);
  const d=def(r.id);
  assert.deepEqual(d.FS([0,3,2,0],0),[0,3,2]);
  assert.deepEqual(d.FS([0],0),[]);
  assert.deepEqual(d.FS([0,3,2],0),[0,3,1,4]);
  assert.equal(comparisonText({...r,compare:'standard'},[0,2]),'1,3');
  assert.equal(comparisonText({...r,compare:'ebo-b'},[0,2]),'ψ(Ω)');
  assert.throws(()=>line('LPrSS ()(1,2)'),/Hydra/);
});

test('an old LPrSS matrix snapshot reopens as Hydra without changing the next term',()=>{
  const r=line('LPrSS-Hydra ()(1,3)(1,2)(2,4)(3,6)(4,7)',1);
  head(r).fold=true;head(r).note='旧笔记';
  const old=JSON.parse(encode([r]));
  Object.assign(old.rows[0],{id:'LPrSS',text:'LPrSS 1,4,3,5,7,8',draft:'LPrSS 1,4,3,5,7,8'});
  const [loaded]=decode(JSON.stringify(old));
  assert.equal(loaded.id,'LPrSS-Hydra');
  assert.equal(head(loaded).fold,true);
  assert.equal(head(loaded).note,'旧笔记');
  assert.deepEqual(head(loaded).children[0].expr,[[0,0],[1,3],[1,2],[2,4],[3,6]]);
  const [again]=decode(encode([loaded]));
  assert.deepEqual(head(next(again)).children[0].expr,head(next(r)).children[0].expr);
});
