import test from 'node:test';
import assert from 'node:assert/strict';
import {hss,sss} from '../domain/sudden.js';
import {BHM} from '../../notation/ne/BHM.js';
import {BSM} from '../../notation/ne/BSM.js';
import {get_notation} from '../../core/ne/registry.js';
import {init_dataset,get_bound} from '../../core/ne/tree.js';
import {expand_item,preview_expand} from '../../core/ne/expander.js';
import {default_FS_variant} from '../../core/ne/fsVariants.js';

for(const [d,matrix] of [[hss,BHM],[sss,BSM]]) {
  test(d.id+': sequence syntax, zero and successor',()=>{
    assert.equal(get_notation(d.id),d);
    assert.deepEqual(d.display.from_display('(0, 1,2)'),[0,1,2]);
    for(const x of ['1','0,3','0,-1','0,,1','[0,1)'])assert.throws(()=>d.display.from_display(x));
    assert.deepEqual(d.FS([0,1,0],0),[0,1]);
    assert.equal(d.is_limit([0,1,0]),false);
    assert.deepEqual(d.FS([0],0),[]);
    assert.deepEqual(d.FS([],0),[]);
    assert.equal(d.compare([Infinity],[Infinity]),0);
  });
  test(d.id+': Limit agrees with the two-row boundary and is cofinal in ascending ramps',()=>{
    const boundary=matrix.display.from_display('(0)(1,1)');
    const [limit]=d.init();
    for(let i=0;i<6;i++) {
      const actual=d.FS(limit,i);
      const expected=(matrix.FS_short??matrix.FS)(boundary,i).map(col=>col[0]??0);
      assert.deepEqual(actual,expected);
      assert.deepEqual(d.display.from_display(d.display.plain(actual)),actual);
    }
  });
  test(d.id+': repeated NE insertion preserves strict bounds and input round trips',()=>{
    const root=init_dataset(d),variant=default_FS_variant(d);
    let count=0;
    function explore(node,depth){
      if(!depth)return;
      for(let i=0;i<3 && preview_expand(node,d,variant)!==false;i++){
        const before=get_bound(node);
        const added=expand_item(node,d,variant,0);
        if(!added)break;
        count++;
        assert.equal(d.compare(node.expr,added.expr),1);
        if(before!==undefined)assert.equal(d.compare(added.expr,before),1);
        assert.deepEqual(d.display.from_display(d.display.plain(added.expr)),added.expr);
        explore(added,depth-1);
      }
    }
    explore(root.children[0],5);
    assert.ok(count>=6);
  });
}
test('the HSS and SSS expansions diverge at 0,1,2',()=>{
  const expr=[0,1,2];
  assert.deepEqual(hss.FS(expr,1),[0,1,1]);
  assert.deepEqual(sss.FS(expr,1),[0,1,1,2]);
  assert.deepEqual(sss.FS(expr,2),[0,1,1,2,2,3]);
  assert.deepEqual(expr,[0,1,2]);
});
