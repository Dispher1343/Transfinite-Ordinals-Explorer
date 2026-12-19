// Pair Sequence System Hydra, one-based p labels. See 大数理论, §6.2 (6.268):
// https://github.com/ZhiqiuCao/Googology/blob/main/大数理论20260830.pdf#70
// Each preorder column is [depth, label-1]. Omitted trailing zeroes follow BM4.
import {BM4,normalize,is_infinity} from '../../notation/ne/BM.js';

function from_display(text){
  const src=text.replace(/\s+/g,'').replace(/ψ/g,'p');
  if(/^limit$/i.test(src))return BM4.init()[0];
  if(src==='0')return [];
  const cols=[];
  let pos=0;
  function sum(depth){
    if(depth>128)throw Error('Hydra 嵌套过深');
    for(;;){
      const m=/^p([1-9]\d*)/i.exec(src.slice(pos));
      if(!m || +m[1]>256)throw Error('PSS-Hydra 示例：p1(p2+p1)，下标从 1 开始');
      pos+=m[0].length;
      cols.push([depth,+m[1]-1]);
      if(src[pos]==='('){
        pos++;
        if(src[pos]==='0')pos++;else sum(depth+1);
        if(src[pos++]!==')')throw Error('Hydra 缺少右括号');
      }
      if(src[pos]!=='+')break;
      pos++;
    }
  }
  sum(0);
  if(pos!==src.length)throw Error('Hydra 表达式末尾多出字符');
  return normalize(cols);
}

function plain(matrix){
  if(is_infinity(matrix))return 'Limit';
  if(!matrix.length)return '0';
  let out='',last=0;
  for(const [i,col] of matrix.entries()){
    const [depth=0,value=0]=col;
    if(depth>(i?last+1:0)||col.length>2)throw Error('不是双行 PSS 树');
    if(i)out+=depth>last?'(':')'.repeat(last-depth)+'+';
    out+='p'+(value+1);last=depth;
  }
  return out+')'.repeat(last);
}

export const pssHydra={
  id:'pss-hydra',name:'Pair Sequence System Hydra',display:{plain,from_display},
  compare:BM4.compare,is_limit:BM4.is_limit,init:()=>BM4.init(),
  FS(expr,i){
    if(is_infinity(expr))return Array.from({length:i+1},(_,k)=>k?[k,k]:[]);
    return BM4.FS_short(expr,i);
  }
};
