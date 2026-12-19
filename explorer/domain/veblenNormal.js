import '../../notation/ne/categories.js';
import {VeblenPhi} from '../../notation/ne/Veblen.js';

// The order on positions is recursive lexicographic order on (position, value)
// pairs. Positions are lists, not φ terms; do not apply φ reductions to them.
function comparePositions(a,b){
  for(let i=0;i<Math.min(a.length,b.length);i++){
    const cmp=comparePositions(a[i][0],b[i][0]) || VeblenPhi.compare(a[i][1],b[i][1]);
    if(cmp)return cmp;
  }
  return a.length-b.length;
}

/** Normalize a BHO φ internal expression, preserving Limit only at the root.
 * All comparisons are on already normal subterms. In particular the native
 * comparator need not report equality between a raw term and its normal form.
 */
export function normalizeVeblen(expr){
  if(expr===Infinity)return Infinity;
  // The parser and FS share repeated subtrees. Bound work by expanded size,
  // not just by the number of distinct objects in that representation.
  let remaining=65536;
  function check(node,depth){
    if(depth>256 || --remaining<0)throw new RangeError('BHO φ 表达式过深或过长');
    if(!Array.isArray(node))throw new TypeError('BHO φ 表达式结构无效');
  }

  function list(entries,depth){
    check(entries,depth);
    const result=[];
    let previous;
    for(const pair of entries){
      if(!Array.isArray(pair) || pair.length!==2)throw new TypeError('BHO φ 槽位结构无效');
      const position=list(pair[0],depth+1);
      if(previous && comparePositions(previous,position)<=0){
        throw new RangeError('BHO φ 槽位必须严格降序且不重复');
      }
      previous=position;
      const value=ordinal(pair[1],depth+1);
      if(value[0]!==0)result.push([position,value]);
    }
    return result;
  }

  function ordinal(e,depth){
    check(e,depth);
    if(e[0]===0 && e.length===1)return [0];
    if(e[0]===1 && e.length===2 && Array.isArray(e[1])){
      // Every φ term is additively principal. Appending β absorbs precisely
      // the smaller final summands; equal terms survive as a coefficient.
      const terms=[];
      function append(prime){
        while(terms.length && VeblenPhi.compare(terms.at(-1),prime)<0)terms.pop();
        terms.push(prime);
      }
      for(const child of e[1]){
        const part=ordinal(child,depth+1);
        if(part[0]===1){for(const prime of part[1])append(prime);}
        else if(part[0]===2)append(part);
      }
      if(!terms.length)return [0];
      return terms.length===1?terms[0]:[1,terms];
    }
    if(e[0]===2 && e.length===3){
      const slots=list(e[1],depth+1);
      const tail=ordinal(e[2],depth+1);
      // Use the same local fixed-point rules as FS (normalized_phi): either
      // the tail is fixed by this lower list with all components bounded,
      // or at zero tail the rightmost chain of unit slots exposes the sole
      // unbounded fixed point. A contraction returns an already normal child.
      return VeblenPhi.debug.normalize([2,slots,tail]);
    }
    throw new TypeError('BHO φ 表达式结构无效');
  }
  return ordinal(expr,0);
}
