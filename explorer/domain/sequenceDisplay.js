import {normalizePrSS} from './prssNormal.js';

// A stack of strictly increasing heights is the path to the current Hydra node.
export function columns(values){
  const path=[];
  return values.map(x=>{
    while(path.length && path.at(-1)>=x)path.pop();
    path.push(x);
    return [path.length-1,x-1];
  });
}
export function primitiveView(native){
  function plain(expr){
    if(!expr.length)return '∅';
    if(expr[0]===Infinity)return 'Limit';
    return expr.map(t=>t+1).join(',');
  }
  function from_display(text){
    if(text.trim().startsWith('('))throw Error('矩阵列请使用 LPrSS-Hydra，数列请用逗号分隔');
    const parts=text.trim().split(/\s*,\s*|\s+/);
    if(!parts.every(p=>/^\d+$/.test(p)))throw Error('请输入以逗号分隔的数列');
    const values=parts.map(Number);
    if(!values.every(Number.isSafeInteger))throw Error('序列中有过大的整数');
    if(values[0]===0)return values;
    if(values[0]!==1||values.includes(0))throw Error('请输入从 1 开始的正整数列');
    return values.map(x=>x-1);
  }
  return {plain,from_display};
}

// Each node is ω raised to the sum of its children. Equal consecutive
// subtrees give coefficients, including runs of finite units.
export function prssCNF(expr,html){
  if(expr[0]===Infinity)return html?'ε<sub>0</sub>':'ε₀';
  if(!expr.length)return '0';
  const seq=normalizePrSS(expr),base=seq[0];
  let i=0;
  function sum(d){
    if(d-base>160)throw Error('指数嵌套过深');
    const terms=[];
    while(i<seq.length&&seq[i]===d){
      i++;
      const exponent=sum(d+1);
      if(terms.length && terms.at(-1).exp===exponent)terms.at(-1).n++;
      else terms.push({exp:exponent,n:1});
    }
    return terms.map(({exp,n})=>{
      if(!exp)return String(n);
      const head=exp==='1'?'ω':html?'ω<sup>'+exp+'</sup>':'ω^'+(/^(ω|\d+)$/.test(exp)?exp:'('+exp+')');
      return head+(n>1?'·'+n:'');
    }).join('+');
  }
  return sum(base);
}
