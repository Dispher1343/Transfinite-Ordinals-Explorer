import {def,custom,comparisonsFor} from './notations.js';
import {line} from './workspace.js';
import {create_node} from '../../core/ne/tree.js';
import {default_FS_variant} from '../../core/ne/fsVariants.js';
// Save the NE tree including progress and indices, reconstruct parent links on import.
const prototypeKey='Transfinite-Ordinals-Explorer/v3.0.0';
export const storageKey='Transfinite-Ordinals-Explorer/workspace/1';
export const encode=rows=>JSON.stringify({version:storageKey,rows},(k,v)=>k==='parent'?undefined:v===Infinity?'@limit':v);
export function decode(src) {
  const data=JSON.parse(src);
  if(![storageKey,prototypeKey].includes(data.version) || !Array.isArray(data.rows)) throw Error('需要序数探索器 V3 工作区 JSON');
  return data.rows.map(raw=>{
    if(!raw || typeof raw.text!=='string')throw Error('工作区缺少输入');
    // Historical LPrSS rows stored Hydra columns. Never reinterpret these as
    // sequence terms: the node order and next basic-sequence item can differ.
    const oldHydra=raw.id==='LPrSS' && raw.root?.children?.some(n=>Array.isArray(n.expr?.[0]));
    const row=line(oldHydra?'LPrSS-Hydra':raw.text);
    if(oldHydra){
      const label='LPrSS-Hydra '+(def('LPrSS-Hydra').display.plain(raw.root.children[0].expr)||'∅');
      raw={...raw,id:'LPrSS-Hydra',draft:raw.draft===raw.text?label:raw.draft};
      row.text=label;
    }
    if(row.id!==raw.id || typeof raw.draft!=='string') throw Error('工作区行格式错误');
    row.draft=raw.draft;row.fold=!!raw.fold;
    if(!row.root) return row;
    if(Object.hasOwn(def(row.id).display_equiv||{},raw.view)) row.view=raw.view;
    const options=comparisonsFor(row.id);
    if(raw.compare==='' || Object.hasOwn(options,raw.compare)) row.compare=raw.compare;
    // Older previews stored an alternate display in the comparison slot.
    else if(raw.compare && row.id==='bm4' && Object.hasOwn(def(row.id).display_equiv,raw.compare)) row.compare='bocf';
    let prev;
    function build(saved,parent,depth) {
      if(depth>500 || !Array.isArray(saved.children)) throw Error('树结构不合法');
      parent.children=saved.children.map((item,i)=>{
        const value=x=>Array.isArray(x)?x.map(value):x==='@limit'?Infinity:x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,value(v)])):x;
        const expr=value(item.expr), scalar=x=>x===Infinity || (Number.isSafeInteger(x)&&x>=0);
        const nested=x=>Array.isArray(x)?x.every(nested):scalar(x);
        const bt=x=>Array.isArray(x)?x.every(bt):x&&typeof x==='object'&&scalar(x.value)&&Array.isArray(x.height)&&bt(x.height);
        const valid=row.id==='cnf'?def(row.id).compare(expr,expr)===0:
          row.id==='btbm'?expr===Infinity||Array.isArray(expr)&&bt(expr):
          row.id==='veblen-phi'?nested(expr):
          ['bm4','0y','pss-hydra','LPrSS-Hydra'].includes(row.id)?Array.isArray(expr)&&expr.every(x=>Array.isArray(x)&&x.every(scalar)):
          ['bocf-ebo','mocf-ebo','nocf-ebo','t--1y'].includes(row.id)?Array.isArray(expr)&&nested(expr):Array.isArray(expr)&&expr.every(scalar);
        if(!custom.has(row.id) && !valid)throw Error('节点数据不合法');
        if(prev!==undefined && !(def(row.id).compare(prev,expr)>0)) throw Error('树中存在逆序或重复项');
        prev=expr;
        const index=item.index??i;
        if(!Number.isSafeInteger(index) || (i && index!==(saved.children[i-1].index??(i-1))+1))throw Error('节点索引损坏');
        const n=create_node(expr,parent,index);
        if(item.fs_state){
          const {variant,index:progress}=item.fs_state;
          if(variant!==default_FS_variant(def(row.id))||!Number.isSafeInteger(progress)||progress<0)throw Error('基本列变体或进度不匹配');
          n.fs_state={variant,index:progress};
        }
        n.note=String(item.note??'');n.fold=!!item.fold;
        build(item,n,depth+1);return n;
      });
    }
    build(raw.root,row.root,0);
    if(!row.root.children.length) throw Error('展开树为空');
    return row;
  });
}
