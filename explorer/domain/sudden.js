// Single-row restrictions: HSS = BHM, SSS = BSM. Both have the matrix
// boundary (0)(1,1). See https://www.luogu.com.cn/article/z7u8vh89 .
// The article's sample sequences are 1-based; we use 0-based terms like PrSS.
import '../../notation/ne/categories.js';
import {BHM} from '../../notation/ne/BHM.js';
import {BSM} from '../../notation/ne/BSM.js';
import {register_notation} from '../../core/ne/registry.js';

const isLimitSymbol = sequence => sequence.length === 1 && sequence[0] === Infinity;
function compare(a,b) {
  const common = Math.min(a.length,b.length);
  for(let k=0;k<common;k++) {
    if(a[k]!==b[k])return a[k]<b[k] ? -1 : 1;
  }
  return Math.sign(a.length-b.length);
}
function from_display(text) {
  const raw=text.trim().replaceAll('，',',');
  if(/^limit$/i.test(raw))return [Infinity];
  if(raw==='∅' || raw==='')return [];
  const body=/^\(.*\)$|^\[.*\]$/.test(raw)?raw.slice(1,-1).trim():raw;
  if(!body)return [];
  if(!/^\d+(?:\s*,\s*\d+)*$/.test(body))throw Error('请输入从 0 开始的序列，例如 0,1,2');
  const expr=body.split(',').map(Number);
  if(expr[0]!==0 || expr.some((x,i)=>!Number.isSafeInteger(x) || (i && x>expr[i-1]+1))) {
    throw Error('序列从 0 开始，相邻项向上至多增加 1');
  }
  return expr;
}
const display={plain:expr=>isLimitSymbol(expr)?'Limit':expr.join(',')||'∅',from_display};

function singleRow(id, matrix) {
  // BHM normalizes zero columns to [], whereas BSM expects a rectangular [0].
  const column = x=>matrix===BHM && x===0 ? [] : [x];
  const expand=matrix.FS_short??matrix.FS;
  return {
    id, name:id.toUpperCase(), simple_name:id.toUpperCase(),
    category_id:'category-seq-sss', display, compare,
    init:()=>[[Infinity],[]],
    is_limit:expr=>expr.length>0 && expr.at(-1)>0,
    FS(expr,index) {
      if(!Number.isSafeInteger(index) || index<0)throw RangeError('基本列下标须为非负整数');
      if(isLimitSymbol(expr))return Array.from({length:index+1},(_,i)=>i);
      if(!expr.length || expr.at(-1)===0)return expr.slice(0,-1);
      return expand(expr.map(column),index).map(c=>c[0]??0);
    }
  };
}

export const hss=singleRow('hss',BHM);
export const sss=singleRow('sss',BSM);
register_notation(hss);
register_notation(sss);
