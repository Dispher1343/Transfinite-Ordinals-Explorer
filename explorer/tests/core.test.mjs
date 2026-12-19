import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalogEntries,parse} from '../domain/catalog.js';
import {def,format,comparisonText} from '../domain/notations.js';
import {line,examples,insertAfter} from '../domain/workspace.js';
import {flatten,expand,inspectNode,locate,can} from '../domain/session.js';
import {encode,decode} from '../domain/codec.js';
import {treeCSV,fromCSV} from '../domain/csv.js';

const treeState=row=>flatten(row.root).map(({n,depth})=>[
  n.path,depth,format(row.id,n.expr),n.fs_state?.index,n.note||'',!!n.fold
]);
const root=row=>row.root.children[0];
const advance=row=>expand(row,root(row)).copy;

test('bare CNF retains the original syntax and a separately switchable normal form',()=>{
  const row=line('2^w^2');
  assert.equal(row.id,'cnf');
  assert.equal(format(row.id,root(row).expr,'',true),'2<sup>ω<sup>2</sup></sup>');
  assert.equal(comparisonText(row,root(row).expr,true),'ω<sup>ω</sup>');
  const term=line('2^(ω·3)');
  assert.equal(comparisonText(term,root(term).expr,true),'ω<sup>3</sup>');
  root(term).note='保留原式';
  term.compare='';
  const [again]=decode(encode([term]));
  assert.equal(again.compare,'');
  assert.equal(root(again).note,'保留原式');
  assert.deepEqual(root(again).expr,root(term).expr);
  assert.equal(line('ω-Y 1,2').id,'omega-y');
  assert.throws(()=>line('unknown 0'));
});

test('only the selected systems are public and each can resume after four steps',()=>{
  const selected=['BMS','-1-Y','Y','ω-Y','PrSS','LPrSS','HPrSS','BOCF(EBO)','PSS-Hydra','BHOφ','康托范式','BTBMS'];
  selected.push('0-Y','HSS','SSS','MOCF(EBO)','NOCF(EBO)','T-1Y');
  assert.deepEqual(catalogEntries().map(e=>e.input).sort(),selected.sort());
  for(const name of selected){
    const row=line(name,4);
    const preview=inspectNode(row,root(row));
    const [restored]=decode(encode([row]));
    const next=advance(restored);
    assert.deepEqual(root(next).children[0].expr,preview.next,name);
    assert.deepEqual(treeState(next),treeState(advance(row)),name);
    assert.deepEqual(flatten(fromCSV(row.id,treeCSV(row)).root).map(x=>x.n.expr),flatten(row.root).map(x=>x.n.expr),name);
  }
});

test('BOCF sums, repeated terms and subscripts retain their internal order',()=>{
  const unit=[[0],[0]];
  const two=[1,unit,[1,unit,[0]]];
  const text='ψ[ψ(0)·2](ψ(0)·2)+ψ(0)·2';
  const row=line('BOCF '+text);
  assert.deepEqual(root(row).expr,[1,[two,two],two]);
  assert.deepEqual(root(line('BOCF psi(0)*2')).expr,two);
  assert.equal(format('bocf-ebo',root(row).expr,'raw'),text);
  const simple=format('bocf-ebo',root(row).expr);
  assert.deepEqual(root(line('BOCF '+simple)).expr,root(row).expr);
  for(const bad of ['ψ(0)·0','ψ(0)·','ψ(0)+','ψ(0)*-1','ψ(ψ(0)·100)·100']){
    assert.throws(()=>line('BOCF '+bad),undefined,bad);
  }
});

for(const {id,input} of catalogEntries()){
  test(`${input}: locate every generated term from a fresh tree and preserve annotated rows`,()=>{
    let row=line(input,4);
    const paths=flatten(row.root).slice(1,5).map(({n})=>n.path);
    for(const path of paths){
      for(let i=0;i<3;i++){
        const n=flatten(row.root).find(x=>x.n.path===path).n;
        if(!can(row,n))break;
        row=expand(row,n).copy;
      }
    }
    const items=flatten(row.root);
    assert.ok(items.length>=10);
    for(const {n} of items){
      n.note='注释 '+n.path;
      const text=format(id,n.expr);
      const {node}=locate(line(input),text);
      assert.equal(def(id).compare(node.expr,n.expr),0,text);
    }
    const annotated=r=>flatten(r.root).map(({n})=>[n.expr,n.note]);
    assert.deepEqual(annotated(fromCSV(id,treeCSV(row))),annotated(row));
    const [restored]=decode(encode([row]));
    assert.deepEqual(treeState(restored),treeState(row));
    assert.deepEqual(treeState(advance(restored)),treeState(advance(row)));
  });
}

test('normalization is a comparison view, not a change to the expansion source',()=>{
  for(const [input,want] of [['PrSS 0,0,1','0, 1'],['BHO𝜑 𝜑(𝜑(1,0))','𝜑(1,0)'],['BHO𝜑 𝜑(1,𝜑(1,0))','𝜑(1,𝜑(1,0))']]){
    const row=line(input);
    row.compare='normal';root(row).note='原始位置';
    const before=encode([row]);
    assert.equal(comparisonText(row,root(row).expr,true),want);
    assert.equal(encode([row]),before);
    const [again]=decode(before);
    assert.equal(again.compare,'normal');
    assert.equal(root(again).note,'原始位置');
    assert.deepEqual(root(again).expr,root(row).expr);
  }
});

test('HSS and SSS retain their own spellings for the same BMS term',()=>{
  for(const [name,text,mode] of [['HSS','0,1,2','ebo-hs'],['SSS','0,1,1,2','ebo-ss']]){
    const row=line(`${name} ${text}`);
    row.compare='ebo-bms';
    assert.equal(comparisonText(row,root(row).expr),'(0)(1,1)');
    const matrix=line('BMS (0)(1,1)');
    matrix.compare=mode;
    assert.equal(comparisonText(matrix,root(matrix).expr),text);
  }
});

test('every advertised alias resolves to the intended implementation',()=>{
  for(const entry of catalogEntries()){
    for(const alias of [entry.input,...entry.aliases])assert.equal(line(alias).id,entry.id);
  }
  assert.equal(parse('tree ＢＭ (0)(1,1)').id,'bm4');
  assert.equal(parse('（−1）Y 1，2').tail,'1,2');
});

for(const sample of examples().filter(r=>r.root)){
  test(`${sample.id}: preview, stable paths, order, restore and next step`,()=>{
    const row=structuredClone(sample);
    const child=root(row).children[0];
    child.note='保留这条注释'; child.fold=true;
    row.draft='尚未应用';
    const before=encode([row]);
    const peek=inspectNode(row,root(row));
    assert.equal(encode([row]),before);
    const restored=decode(before)[0];
    assert.equal(restored.draft,row.draft);
    assert.deepEqual(treeState(restored),treeState(row));
    const next=advance(restored);
    assert.deepEqual(treeState(next),treeState(advance(row)));
    assert.deepEqual(root(next).children[0].expr,peek.next);
    const nodes=flatten(next.root).map(x=>x.n);
    assert.equal(nodes.find(n=>n.path===child.path).note,child.note);
    assert.equal(new Set(nodes.map(n=>n.path)).size,nodes.length);
    for(let i=1;i<nodes.length;i++)assert.ok(def(row.id).compare(nodes[i-1].expr,nodes[i].expr)>0);
    assert.equal(encode([row]),before);
  });
  test(`${sample.id}: CSV preserves order, quotes, commas and embedded newlines`,()=>{
    const row=structuredClone(sample);
    root(row).note='中文, "引号"\n第二行';
    const data=r=>treeState(r).map(x=>[x[2],x[4]]);
    assert.deepEqual(data(fromCSV(row.id,treeCSV(row))),data(row));
  });
}

test('BMS default variant preserves NE nesting including an intervening sibling',()=>{
  const row=examples()[0];
  assert.deepEqual(treeState(row).map(x=>x.slice(1,3)),[
    [0,'Limit'],[1,'(0)(1,1,1)'],[2,'(0)(1,1)(2,2)'],[1,'(0)(1,1)'],[1,'(0)(1)'],[0,'∅']
  ]);
});

test('PrSS navigation hits the expression from different starting positions and reveals ancestors',()=>{
  for(const count of [0,1,3]){
    const row=line('PrSS',count);
    root(row).note='root';root(row).fold=true;
    const before=encode([row]);
    const {node,copy}=locate(row,'0,1,2');
    assert.deepEqual(node.expr,[0,1,2]);
    assert.equal(root(copy).note,'root');
    assert.ok(flatten(copy.root,true).some(x=>x.n===node));
    assert.equal(encode([row]),before);
  }
  const row=line('PrSS 0');
  const before=encode([row]);
  assert.throws(()=>locate(row,'0,1,2'));
  assert.equal(encode([row]),before);
});

test('prototype import and rejection of corrupt progress or position',()=>{
  const data=JSON.parse(encode([line('PrSS',3)]));
  data.version='Transfinite-Ordinals-Explorer/v3.0.0';
  const read=()=>decode(JSON.stringify(data));
  assert.equal(root(read()[0]).fs_state.index,2);
  root(data.rows[0]).fs_state.index=-1;
  assert.throws(read,/进度/);
  root(data.rows[0]).fs_state.index=2;
  root(data.rows[0]).children[1].index=-2;
  assert.throws(read,/索引/);
});

test('insertion uses workspace identity after rows move',()=>{
  const [a,b,c]=examples();
  assert.deepEqual(insertAfter([b,a],b.key,c),[b,c,a]);
});
