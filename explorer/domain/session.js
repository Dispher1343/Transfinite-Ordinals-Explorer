import {def,format,readExpr,custom} from './notations.js';
import {init_dataset,create_node,get_bound} from '../../core/ne/tree.js';
import {expand_item,preview_expand,set_expand_deadline,clear_expand_deadline,set_max_find_fs} from '../../core/ne/expander.js';
import {resolve_FS,default_FS_variant} from '../../core/ne/fsVariants.js';
set_max_find_fs(150);

export function createSession(id,tail=''){
  const root=init_dataset(def(id));
  if(tail)root.children=[create_node(readExpr(id,tail),root,0)];
  return root;
}
export function flatten(root,visible=false){
  const out=[],stack=[{parent:root,i:0}];
  while(stack.length){
    const level=stack.at(-1);
    const n=level.parent.children[level.i++];
    if(!n){stack.pop();continue}
    out.push({n,depth:stack.length-1});
    if(!visible||!n.fold)stack.push({parent:n,i:0});
  }
  return out;
}
function snapshot(row,n){
  const copy=structuredClone(row);
  const node=flatten(copy.root).find(item=>item.n.path===n.path)?.n;
  if(!node)throw Error('当前节点已不存在');
  return {copy,node};
}
export function can(row,n) {
  const d=def(row.id);
  try {return preview_expand(n,d,default_FS_variant(d))!==false} catch {return true}
}
export function step(row,n) {
  const d=def(row.id), bound=get_bound(n);
  set_expand_deadline(650);
  try {
    const added=expand_item(n,d,default_FS_variant(d),0);
    if (!added) return null;
    if (!(d.compare(added.expr,n.expr)<0) || (bound!==undefined && !(d.compare(added.expr,bound)>0))) throw Error('候选项未通过顺序检查');
    n.fold=false;
    return added;
  } finally {clear_expand_deadline()}
}
// A failed operation never replaces the live tree. Use stable positions only within the snapshot.
export function expand(row,n) {
  const {copy,node:parent}=snapshot(row,n);
  if (!step(copy,parent)) throw Error('没有可插入的下一项');
  return {copy,node:parent};
}
export function locate(row,text) {
  const copy=structuredClone(row), d=def(row.id), started=performance.now();
  const clean=s=>s.replace(/\s/g,'').replace(/，/g,',');
  const hit=flatten(copy.root).find(({n})=>clean(format(row.id,n.expr,row.view))===clean(text));
  const goal=hit?hit.n.expr:readExpr(row.id,text.trim().replace(/，/g,','));
  for(let i=0; i<=120 && performance.now()-started<950; i++) {
    const rows=flatten(copy.root);
    let previous;
    for (const {n} of rows) {
      const c=d.compare(n.expr,goal);
      if(c===0 && d.compare(goal,n.expr)===0) {
        for(let p=n.parent;p;p=p.parent) p.fold=false;
        return {copy,node:n};
      }
      if(c<0) break;
      previous=n;
    }
    if(!previous || !step(copy,previous)) break;
  }
  throw Error('未能在本次范围内定位，原树已保留');
}
export function inspectNode(row,node) {
  const d=def(row.id), fs=resolve_FS(d,default_FS_variant(d)), limit=d.is_limit(node.expr);
  const values=[];
  if(d.can_expand?.(node.expr)===false)return {limit,values,next:undefined};
  if(limit || custom.has(row.id) || node.expr?.length || typeof node.expr==='number'&&node.expr>0) for(let i=0;i<(limit?5:1);i++) {
    const x=fs(structuredClone(node.expr),i);
    if(x==null || d.compare(x,node.expr)>=0) break;
    values.push(x);
  }
  const copy=structuredClone(row), k=flatten(row.root).findIndex(x=>x.n===node);
  const next=step(copy,flatten(copy.root)[k].n);
  return {limit,values,next:next?.expr,exprForDiagram:node.expr};
}
