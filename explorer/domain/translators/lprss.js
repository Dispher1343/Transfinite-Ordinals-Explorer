// Adapted from LPrSS标准化程序(1).html — user-supplied offline calculator.
// Finite-index Veblen ordinal terms: sorted sums of runs (principal, coefficient).
const ZERO = Object.freeze([]);
function principal(index,arg) {
  const p={index,arg};
  p.unit=[{p,coef:1n}];
  return p;
}
const ONE=principal(0n,ZERO).unit;
function sign(a,b){return a<b?-1:a>b?1:0}
// Iterative comparison, including equality between extensionally equal Veblen terms.
function compare(a,b){
  const frames=[{a,b,k:0,after:false}];
  while(frames.length){
    const f=frames[frames.length-1];
    if(f.a===f.b){frames.pop();continue}
    if(f.k===Math.min(f.a.length,f.b.length)){
      const c=sign(f.a.length,f.b.length);
      if(c)return c;
      frames.pop();continue;
    }
    const x=f.a[f.k],y=f.b[f.k];
    if(f.after||x.p===y.p){
      const c=sign(x.coef,y.coef);if(c)return c;
      f.k++;f.after=false;continue;
    }
    f.after=true;
    const p=x.p,q=y.p;
    if(p.index===q.index)frames.push({a:p.arg,b:q.arg,k:0,after:false});
    else if(p.index<q.index)frames.push({a:p.arg,b:q.unit,k:0,after:false});
    else frames.push({a:p.unit,b:q.arg,k:0,after:false});
  }
  return 0;
}
function addInto(a,b){
  if(!b.length)return a;
  const head=b[0];
  while(a.length){
    const tail=a[a.length-1],c=compare(tail.p.unit,head.p.unit);
    if(c<0){a.pop();continue}
    if(c===0){a.pop();a.push({p:tail.p,coef:tail.coef+head.coef});for(let i=1;i<b.length;i++)a.push(b[i]);return a}
    break;
  }
  for(const r of b)a.push(r);
  return a;
}
function add(a,b){return addInto(a.slice(),b)}
function isFiniteOrdinal(a){return a.length===0||(a.length===1&&a[0].p.index===0n&&a[0].p.arg.length===0)}
function h(a){
  if(!a.length)throw Error('内部错误：h(0) 未定义');
  if(!isFiniteOrdinal(a))return a;
  return a[0].coef===1n?ZERO:[{p:a[0].p,coef:a[0].coef-1n}];
}
function phi(index,arg){
  if(index===0n&&!arg.length)return ONE;
  // A higher-index Veblen value is fixed by each lower-index function.
  if(arg.length===1&&arg[0].coef===1n&&arg[0].p.index>index)return arg;
  return principal(index,arg).unit;
}
function val(seq){
  const n=seq.length;if(!n)return ZERO;
  const kids=Array.from({length:n},()=>[]),roots=[],stack=[],values=new Array(n);
  for(let i=0;i<n;i++){
    while(stack.length&&seq[stack.at(-1)]>=seq[i])stack.pop();
    if(stack.length)kids[stack.at(-1)].push(i);else roots.push(i);
    stack.push(i);
  }
  for(let i=n-1;i>=0;i--){
    if(!kids[i].length){values[i]=ONE;continue}
    let A=ZERO,j=0;
    while(j<kids[i].length){
      const g=seq[kids[i][j]]-seq[i],u=[];
      while(j<kids[i].length&&seq[kids[i][j]]-seq[i]===g)addInto(u,values[kids[i][j++]]);
      const arg=(!A.length&&g>=2n)?h(u):add(A,u);
      A=phi(g-1n,arg);
    }
    values[i]=A;
  }
  const result=[];for(const i of roots)addInto(result,values[i]);
  return result;
}
function expansionInfo(s){
  if(!s.length)throw Error('零序列没有下一步。');
  if(s.at(-1)===1n)return null;
  let k=s.length-2;
  while(s[k]>=s.at(-1))k--;
  return {k,block:s.slice(k,-1),d:s.at(-1)-s[k]-1n};
}
function expand(s,t,maxLen,info=expansionInfo(s)){
  if(info===null)return s.slice(0,-1);
  if(!Number.isSafeInteger(t)||t<1)throw Error('基本列下标必须是正整数。');
  const {k,block,d}=info;
  if(t>Math.floor((maxLen-k)/block.length))throw Error('本次展开超过序列长度上限。请提高上限后重试。');
  const out=new Array(k+t*block.length);
  for(let i=0;i<k;i++)out[i]=s[i];
  let pos=k;
  for(let j=0;j<t;j++){
    const delta=BigInt(j)*d;
    for(const x of block)out[pos++]=x+delta;
  }
  return out;
}
function seqText(s){return s.length?'('+s.join(',')+')':'()'}
export function fmt(term,limit=8000){
  let out='',clipped=false;
  const todo=[term];
  while(todo.length){
    const item=todo.pop();
    if(typeof item==='string'){out+=item;if(out.length>limit){out=out.slice(0,limit);clipped=true;break}continue}
    if(Array.isArray(item)){
      if(!item.length){todo.push('0');continue}
      for(let j=item.length-1;j>=0;j--){
        if(j<item.length-1)todo.push(' + ');
        todo.push(item[j]);
      }
      continue;
    }
    const {p,coef}=item;
    if(p.index===0n&&!p.arg.length){todo.push(coef.toString());continue}
    if(coef!==1n)todo.push(' · '+coef);
    if(p.index===0n&&isFiniteOrdinal(p.arg)&&p.arg[0]?.coef===1n)todo.push('ω');
    else if(p.index===1n&&!p.arg.length)todo.push('ε₀');
    else if(p.index===2n&&!p.arg.length)todo.push('ζ₀');
    else {todo.push(')');todo.push(p.arg);todo.push('φ_'+p.index+'(')}
  }
  return {text:out+(clipped?' … [显示已截断]':''),clipped};
}
// The search starts at U_(M+1). The smallest adequate t is found by
// exponential search capped by the length budget, then binary search.
export function normalize(seq,maxLen=2048){
  if(!seq.length)return {seq:[],alpha:ZERO,beta:ZERO,steps:0,checks:0,trace:[]};
  const alpha=val(seq);
  let M=1n;for(const n of seq)if(n>M)M=n;
  let T=[1n,M+1n],beta=val(T),steps=0,checks=0;
  const trace=[];
  if(compare(beta,alpha)<=0)throw Error('内部校验失败：初始上界不满足严格不等式。');
  while(compare(beta,alpha)>0){
    const parent=T,info=expansionInfo(T);let chosen=0;
    if(info===null){T=T.slice(0,-1);beta=val(T);checks++}
    else {
      const cap=Math.floor((maxLen-info.k)/info.block.length);
      let lo=0,hi=1,child,childVal;
      const test=t=>{const x=expand(parent,t,maxLen,info),v=val(x);checks++;return {x,v,ok:compare(v,alpha)>=0}};
      for(;;){
        const result=test(hi);
        if(result.ok){child=result.x;childVal=result.v;break}
        lo=hi;
        if(hi>=cap)throw Error('达到序列长度上限，尚未找到足够大的基本列项。可提高上限或缩小输入。');
        hi=Math.min(cap,hi*2);
      }
      while(hi-lo>1){
        const mid=lo+Math.floor((hi-lo)/2),result=test(mid);
        if(result.ok){hi=mid;child=result.x;childVal=result.v}else lo=mid;
      }
      T=child;beta=childVal;chosen=hi;
    }
    steps++;
    if(trace.length<100)trace.push({op:info===null?'前驱':'['+chosen+']',seq:T.length<=100?seqText(T):'（'+T.length+' 项，省略）'});
    if(compare(beta,alpha)<0)throw Error('内部校验失败：搜索下降越过目标。');
    if(steps>512||checks>2048)throw Error('搜索步数过多');
  }
  if(compare(beta,alpha)!==0)throw Error('内部校验失败：输出与输入序型不同。');
  return {seq:T,alpha,beta,steps,checks,trace};
}
