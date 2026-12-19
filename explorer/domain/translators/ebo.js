// Adapted from EBO-Translator(1) (1).html — user-supplied offline calculator.
// Finite ordered forests. A B-node is [subscript, argument]. 0 is [].
"use strict";
const Z=[], B=(v=Z,x=Z)=>[[v,x]], O=B(), W=B(Z,O), U=B(O), E=B(Z,U), BH=B(Z,B([...O,...O])), BO=B(Z,B(W)), G0=B(Z,B(O,B(O,U))), PHIW=B(Z,B(O,B(O,O)));
let ticks=0, bound=500000;
function step(n=1){if((ticks+=n)>bound)throw Error("超过单项运算预算，未给出未经核验的结果。")}
function need(c,m="表达式不符合所选体系的标准式规则。"){if(!c)throw Error(m)}
const last=x=>x[x.length-1],is0=x=>!x.length;
function cmp(x,y){
 if(x===y)return 0;
 if(typeof x==="number")return x-y;
 step(); for(let i=0;i<Math.min(x.length,y.length);i++){let d=cmp(x[i],y[i]);if(d)return d}
 return x.length-y.length
}
const eq=(x,y)=>cmp(x,y)===0, lt=(x,y)=>cmp(x,y)<0, one=x=>eq(x,O), finite=x=>!x.length||eq(x[0],O[0]), scc=x=>x.length&&eq(last(x),O[0]), next=x=>x.concat(O);
function nat(n){need(Number.isSafeInteger(n)&&n>=0&&n<=12000,"自然数超出展开上限 12000。");step(n);return Array(n).fill(O[0])}
function plus(x,y){if(!y.length)return x;let i=x.length;while(i&&lt(x[i-1],y[0]))i--;step(i+y.length);return x.slice(0,i).concat(y)}
function sub(x,y){let i=0;while(i<x.length&&i<y.length&&eq(x[i],y[i]))i++;need(i===y.length||i<x.length&&lt(y[i],x[i]),"左减法没有定义。");return x.slice(i)}
function part(x,p){let i=0;while(i<x.length&&p(x[i]))i++;return [x.slice(0,i),x.slice(i)]}
const hi=(x,v)=>part(x,p=>lt(v,p[0])), drop1=x=>finite(x)?x.slice(1):x;
function logp([v,y]){let [h,q]=hi(y,v);return !v.length&&!h.length?q:plus(B(v,h),q)}
function powW(x){if(lt(x,E))return B(Z,x);
 let [v,y]=x[0], h=hi(y,v)[0];return B(v,h.concat(sub(x,B(v,h))))}
function mul(x,y){if(!x.length||!y.length)return Z;
 let a=logp(x[0]),out=[];for(let p of y){if(eq(p,O[0]))out=plus(out,x);else out.push(powW(plus(a,logp(p)))[0]);need(out.length<=16000,"乘法展开过长。")}return out}
function power(x,y){if(!y.length)return O;if(!x.length||one(x))return x;
 if(x.length===1)return powW(mul(logp(x[0]),y));
 let [lim,f]=part(y,p=>!eq(p,O[0])),q=O;
 if(lim.length){
   if(finite(x)){let div=lim.map(p=>powW(drop1(logp(p)))[0]);q=powW(div)}
   else q=powW(mul(logp(x[0]),lim))
 }
 for(let i=0;i<f.length;i++)q=mul(q,x);return q}
// Embedded lower labels shield their descendants from the closure test.
function closed(x,v,lim){
 for(const [u,y] of x){step();if(!lt(u,v)&&(!lt(y,lim)||!closed(u,v,lim)||!closed(y,v,lim)))return false}
 return true
}
function stdB(x,seen=new Set()){
 if(seen.has(x))return true;seen.add(x);
 for(let i=0;i<x.length;i++){step();let [v,y]=x[i];if(i&&lt(x[i-1],x[i])||!stdB(v,seen)||!stdB(y,seen)||!closed(y,v,y))return false}
 return true
}
function validB(x){need(!x.length||!x[0][0].length,"顶层必须是可数项，Ω 及更高基数只可在式内出现。");need(stdB(x),"未通过 BOCF 标准式检查。请核对加数顺序和 ψ 的闭包条件。");return x}
// Contract artificial layers, retaining all lower-order summands.
function contract(v,x){
 let out=[];
 for(const p of x){let [u,y]=p;step();
   if(!lt(u,v)&&lt(out,y)){
     const [h,q]=hi(y,u);
     if(h.length&&lt(out,h)){out=h.slice();if(!q.length)continue}
   }
   out=plus(out,[p])
 }
 return B(v,out)
}
function collapse(x){let a=[];for(let [v,y] of x)a=plus(a,contract(v,collapse(y)));return a}
function expandLayers(x,top=0){
 let a=0;while(a<x.length&&lt(nat(top),x[a][0]))a++;
 if(a){need(top>0&&top<520,"超出有限层展开范围。");
 let h=x.slice(0,a), r=x.slice(a);
 if(!r.length||!eq(r[0][0],nat(top))||!lt(h,r[0][1]))x=B(nat(top),h).concat(r);
 else {need(lt(h,r[0][1]));x=r}}
 return x.map(([v,y])=>{need(finite(v),"出现非有限下标。");return [v,expandLayers(y,v.length+1)]})
}
function groups(s,start=0,end=s.length,visit){let i=start;while(i<end){let j=i+1;while(j<end&&s[j]>s[i]){step();j++}visit(i,j);i=j}}
function deltaRead(s,l=0,r=s.length,k=0){
 let t=[];groups(s,l,r,(i,j)=>{need(s[i]>k);t.push([nat(s[i]-k-1),deltaRead(s,i+1,j,s[i])])});return t
}
function deltaWrite(x,k=0,out=[]){for(let [v,y] of x){need(finite(v),"下标超出有限层。");let h=k+v.length+1;out.push(h);deltaWrite(y,h,out)}return out}
// LPrSS canonical encoding. An initial epsilon base can be absorbed by the remaining exponent.
function lpRead(s){
 function read(l,r,k,arg){
  let out=[];
  groups(s,l,r,(i,j)=>{let h=s[i]-k;need(h>=2);
    if(h===2)out.push([Z,read(i+1,j,k+1,false)[0]]);
    else out.push([O,Array(h-3).fill(U[0]).concat(read(i+1,j,s[i]-1,true)[0])])
  });
  if(arg&&out.length&&out[0][0].length){
   let [h,q]=hi(out,Z);out=plus(B(Z,h),q)
  }
  return [out]
 }
 let t=[];groups(s,0,s.length,(i,j)=>{need(s[i]===1);t.push([Z,read(i+1,j,0,false)[0]])});return t
}
function lpWrite(x){
 let out=[];
 function tail(x,k,arg){
  if(arg&&x.length){
   let [h,q]=hi(x[0][1],Z);if(h.length){tail(h,k,false);if(!q.length)x=x.slice(1)}
  }
  for(let [v,y] of x){
   if(!v.length){out.push(k+2);tail(y,k+1,false)}
   else{let [c,r]=part(y,p=>eq(p,U[0]));need(one(v)&&(!r.length||!r[0][0].length));let h=k+3+c.length;out.push(h);tail(r,h-1,true)}
  }
 }
 for(let [v,y] of x){need(!v.length);out.push(1);tail(y,0,false)}return out
}
// A finite prefix is legal iff no letter exceeds the current copy template.
function prefixOK(s,mode,ret=false){
 const first=mode==="ss"||mode==="hs"?0:1;
 if(!s.length)return ret?first:true;
 if(s[0]!==first)return false;
 let roof=Infinity, template=()=>Infinity;
 for(let i=1;i<=s.length;i++){
  roof=template(i);
  if(i===s.length)break;
  if(s[i]<first||s[i]>roof)return false;
  if(s[i]===roof)continue;
  if(mode==="yy"){template=yTemplate(s.slice(0,i).concat(s[i]+1));continue}
  const end=i,h=s[i],len=i+1;
  let p=i-1;while(p>=0&&s[p]>h)p--;if(p<0)return false;
  let root=p;
  if(mode==="hp"&&h>s[p]){
   const d=h+1-s[p];
   while(true){
    let j=root-1;while(j>=0&&s[j]>=s[root]){step();j--}
    if(s[root]-(s[j]||0)<d)break;
    if(j<0)return false;root=j
   }
  }
  if(mode==="hs"||mode==="ss"){
   let floor=s[p],j=p;
   // Compare the normalized suffixes up to and including the cut.
   for(let a=p-1;a>=0;a--){
    if(s[a]>floor)continue;
    if(mode==="hs"&&s[a]<floor)break;
    floor=s[a];let d=0;
    for(let b=0;b<=end-p&&!d;b++){step();d=s[a+b]-s[a]-(p+b===end?h+1:s[p+b])+s[p]}
    if(d<0){break}
    root=a
   }
  }
  const w=i-root,delta=h-s[root];
  template=j=>s[root+(j-root)%w]+Math.floor((j-root)/w)*delta
 }
 return ret?roof:true
}
function mountain(s){
 let n=s.length,c=s.slice(),p=s.map((_,i)=>i-1),A=[],M=s.map(()=>[]);
 for(let row=0;row<=4;row++){
  let vals=[],parents=[],active=false;
  for(let i=0;i<n;i++){let j=p[i];while(j>=0&&c[j]>=c[i]){step();j=p[j]}
   p[i]=j;parents.push(j);M[i].push(j>=0?M[j][row]+1:0);vals.push(j<0?1:c[i]-c[j]);if(j>=0)active=true}
  A.push({val:c,p:parents});if(!active)return {M,A};c=vals
 }
 throw Error("山脉高度超过 EBO 范围。")
}
function yTemplate(src){
 let {A}=mountain(src),end=src.length-1,h=0;
 while(A[h].p[end]>=0)h++;need(h>0);
 let r=A[h-1].p[end],len=end-r,built=end,D=A.map(row=>row.val.slice(0,end));
 return j=>{
  while(built<=j){
   let i=r+(built-r)%len;
   for(let k=A.length-1;k>=0;k--){let row=A[k],p=row.p[i],b=built;
    if(i===r&&k<h-1)p=b-end+row.p[end];else if(p>=r)p+=b-i;
    D[k][b]=p<0?row.val[i]:D[k+1][b]+D[k][p]
   }built++;step(A.length)
  }
  return D[0][j]
 }
}
// A word [v0,...,vk] represents N_v0(...N_vk(0)...). Each vi is again a word.
function flatTree(x,hs=false){
 const out=[];
 function emit(a,d){
  let start=(d===0||hs)&&a.length>1&&a[1].length?1:0;
  for(let i=start;i<a.length;i++){step();out.push(d);emit(a[i],d+1)}
 }
 emit(x,0);return out
}
function wordTree(s,hs=false){
 function build(l,r,d){
  let a=[];groups(s,l,r,(i,j)=>{need(s[i]===d,"单行矩阵深度不合法。");a.push(build(i+1,j,d+1))});
  if((hs||d===0)&&a.length&&a[0].length)a.unshift([]);return a
 }
 return build(0,s.length,0)
}
function normalN(a){
 function low(t,k,x,i){
  for(let j=i;j<t.length&&!lt(t[j],k);j++){step();if(cmp(t.slice(j+1),x)>=0||!low(t[j],k,x,0))return false}
  return true
 }
 for(let i=0;i<a.length;i++){step();if(!normalN(a[i])||!low(a,a[i],a.slice(i+1),i+1))return false}return true
}
const cap=(x,b)=>part(x,p=>!lt([p],b))[0],isCard=x=>x.length===1&&x[0][0].length&&!x[0][1].length;
function weigh(v,x){return x.map(p=>[v,logp(p)])}
function adj(v,la,x){
 let z=weigh(v,la);
 return x.map(p=>powW(plus(z,p[1]))[0])
}
function lowerStep(x){
 let a=[];
 for(let [v,y] of x){
  let c=B(v);
  if(lt(y,c))a=plus(a,powW(y));
  else if(!lt(y,B(v,next(c))))a.push([v,y]);
  else a.push([v,plus(B(v,c),lt(y,B(v,O))?y.slice(1):y)])
 }
 return a
}
function lowerLimit(la,x){
 const [v,s]=la[0],q=x[0][1],u=next(v);
 let h=cap(s,B(u,B(u,B(u)))),r=eq(h,s)&&h.length&&la.length===1?x.slice(1):x;
 if(q.length){
  let [j,t]=q[0];let d=cmp(j,v);
  if(d>0){
   let b=next(j),z=cap(t,powW(weigh(b,next(la))));
   return B(j,plus(z,adj(b,la,q.length===1&&eq(z,t)?x.slice(1):x)))
  }
  if(d===0){
   let z=cap(t,powW(weigh(u,next(la))));
   if(lt(h,z))return B(v,plus(z,adj(u,la,eq(z,t)&&q.length===1?x.slice(1):x)))
  }
  r=x
 }
 return B(v,plus(h,adj(u,la,r)))
}
function lowerN(v,x){
 step(8);
 let [u,q]=x[0];need(lt(v,u));
 const through=w=>{need(lt(v,w)&&lt(w,u));return lowerN(v,lowerN(w,x))};
 if(lt(v,u[0][0]))return through(u[0][0]);
 let z=last(u),rem=u.slice(0,-1);
 if(lt(v,rem))return through(rem);
 const a=B(u),h=hi(q,u)[0],r=x.slice(1);
 if(eq(z,O[0])){
  let i=x.findIndex(p=>lt(p[1],a));
  let y=B(v,plus(h,lowerStep(h.length&&eq(h,q)?r:x)));
  if(i<0||lt(x[i][1],y))return y;
  let b=x[i][1],p=cap(b[0][1],a);
  return B(v,plus(p,lowerStep(x.slice(i+Number(b.length===1&&eq(p,b[0][1]))))))
 }
 let k=cmp(q,a),la=logp(z);
 if(k>0)return B(v,plus(h,eq(h,q)?r:x));
 if(!k)return B(v,lt(r,B(u,O))?a.concat(r):r);
 if(q.length&&lt(v,q[0][0]))return through(q[0][0]);
 let m;
 if(isCard(la)&&!q.length){if(!r.length)return B(v,la);let b=la[0][0];m=B(b,adj(next(b),la,r))}
 else m=lowerLimit(la,x);
 return eq(m[0][0],v)?m:B(v,m)
}
function wordB(a){
 let stack=[];
 function reduce(j){
  while(stack.length>1){
   let i=stack.length-1,v=last(stack)[0];
   if(j&&!lt(j,v))break;
   while(i>0&&eq(stack[i-1][0],v))i--;
   if(i===0||lt(v,stack[i-1][0]))break;
   let tail=stack.splice(i),u=last(stack)[0];
   if(j&&lt(u,j))u=j;else stack.pop();
   stack.push(lowerN(u,tail)[0])
  }
 }
 for(let w of a){let u=wordB(w);reduce(u);stack.push([u,Z])}
 reduce(null);
 return stack
}
function invSS(x){
 if(!x.length)return [];
 let s=[],u=Z;
 for(let i=0;i<750;i++){
  let h=Math.min((last(s)??-1)+1,prefixOK(s,'ss',true));
  let l=0,r=h,ok=null;
  while(l<=r){let m=(l+r)>>1,t=s.concat(m),w=wordTree(t),q=wordB(w);
   if(!stdB(q)||!normalN(w)||!lt(u,q))throw Error('候选串未通过标准性或递增检查。');
   let d=cmp(q,x);if(!d)return t;
   if(d<0){l=m+1;ok=[t,q]}else r=m-1;
  }
  need(ok,"本项没有找到通过检查的 SSS 逆像。");[s,u]=ok;
 }
 throw Error("SSS 逆向搜索超过 750 项。")
}
// Below Gamma_0, decompose normal binary Veblen terms into shifted words.
// Recheck the constructed word before use. Prefix inversion covers larger terms.
function fastN(x,depth=0){
 step();need(depth<140,"嵌套层数过深。");
 if(finite(x)){need(x.length<=1500);return Array(x.length).fill(Z)}
 if(x.length>1){
  let a=[];
  for(let p of x){a.push(...fastN([p],depth+1));need(a.length<=1800)}
  return a
 }
 let [b,t]=phiPair(x[0][1]),base=powW(b);
 need(lt(base,x)&&lt(t,x));
 if(finite(t))return [Z,...Array(t.length+Number(!!b.length)).fill(fastN(base,depth+1))];
 let w=fastN(t,depth+1),result=[Z];
 for(let v of w.slice(1)){
  let l=plus(base,wordB(v));need(lt(l,x));
  result.push(fastN(l,depth+1))
 }
 return result
}
function inverseWord(x){
 if(lt(x,G0)){
  let spent=ticks;
  try{let n=fastN(x);if(eq(wordB(n),x))return checkN(n)}catch{}
  ticks=spent
 }
 if(x.length>1){
  let n=[];
  for(let p of x){n.push(...inverseWord([p]));need(n.length<=1800,"NOCF 展开过长。")}
  return checkN(n)
 }
 return checkN(wordTree(invSS(x)))
}
// Decode the part of the 0-Y mountain below the EBO cut.
const yCut=[1,4,7,9,5];
function highY(s){
 let M=mountain(s).M,n=M.length;
 let f=[],g=[],up=[],used=new Set(),children=Array.from({length:n},()=>[]),roots=[];
 for(let i=0;i<n;i++){
  let [a,b,c]=M[i],j=i-1;while(j>=0&&M[j][0]>=a)j=f[j];f.push(j);
  if(j<0)roots.push(i);else children[j].push(i);
  while(j>=0&&M[j][1]>=b)j=f[j];g.push(j)
 }
 for(let i=0;i<n;i++){
  let [a,b,c]=M[i],p=g[i];if(!b||c||i===n-1||p<0)continue;
  function match(j){return g[j]===p&&M[j][0]===M[p][0]+1&&M[j][1]===b&&M[j][2]===M[p][2]+1}
  if(match(i+1))up[i]=i+1;
  else for(let j=f[i];j>=0;j=f[j])if(match(j)&&M[i+1][0]>M[j][0]){up[i]=j;break}
  if(up[i]!=null)used.add(up[i])
 }
 function flag(i,j){return M[i][1]===M[j][1]&&M[j][2]===1}
 let ind=[],val=[];
 function label(i){
  step();if(ind[i])return ind[i];
  if(!M[i][1])return Z;
  let k=label(g[i]),d=O;
  if(!M[i][2]){if(up[i]!=null)d=[last(label(up[i]))]}
  else{
   for(let j of children[i])if(flag(i,j)){
    let h=[];for(let a of children[j])h=plus(h,node(a));d=plus(d,powW(h))
   }
   d=powW(d)
  }
  return ind[i]=plus(k,d)
 }
 function node(i){
  step();if(val[i])return val[i];
  let x=[];
  for(let j of children[i]){
   if(flag(i,j)||used.has(j)&&(!children[j].length||flag(j,last(children[j]))))continue;
   x=plus(x,node(j))
  }
  return val[i]=contract(label(i),x)
 }
 let a=Z;for(let j of roots)a=plus(a,node(j));return a
}
function yRead(s){return s.length>=2&&s[1]===4?highY(s):collapse(deltaRead(s))}
function yWrite(x){
 if(lt(x,BO))return deltaWrite(expandLayers(x));
 let s=[1,4],a=BO;
 while(!eq(a,x)){
  need(s.length<650,"0-Y 逆向搜索超过 650 项。");
  let l=1,r=prefixOK(s,'yy',true),best=null;
  if(eq(s,yCut.slice(0,s.length)))r=Math.min(r,yCut[s.length]-(s.length===4?1:0));
  while(l<=r){
   let m=Math.floor((l+r)/2),t=s.concat(m),y=yRead(t);
   need(stdB(y)&&lt(a,y),"0-Y 候选未通过标准性或递增检查。");
   let d=cmp(y,x);if(!d)return t;
   if(d<0){best=[t,y];l=m+1}else r=m-1
  }
  need(best,"未找到通过验证的 0-Y 逆像。");[s,a]=best
 }
 return s
}
// BMS (Bashicu matrix system) shares one encoding with 0-Y: a column matrix is read as a
// mountain, and the sequence of its first-row heights is the 0-Y sequence.
// The two directions below are the conversions used by NER for BMS and 0-Y.
function bmsTrim(a){
 let k=a.length;while(k>0&&a[k-1]===0)k--;return a.slice(0,k)
}
function bmsSame(A,B){
 let a=A.map(bmsTrim),b=B.map(bmsTrim),n=Math.max(0,...a.map(c=>c.length),...b.map(c=>c.length));
 if(a.length!==b.length)return false;
 for(let i=0;i<a.length;i++)for(let j=0;j<n;j++)if((a[i][j]??0)!==(b[i][j]??0))return false;
 return true
}
// Parent columns of each column, row by row. A missing parent ends the column.
function bmsParents(M){
 let P=[];
 for(let n=0;n<M.length;n++){
  P.push([]);
  for(let r=0;r<M[n].length;r++){
   let i=r>0?P[n][r-1]:n-1;
   while(i>=0){step();if((M[i]?.[r]??0)<M[n][r])break;i=r>0?P[i][r-1]:i-1}
   if(!(i>=0))break;P[n].push(i)
  }
 }
 return P
}
// Heights of the mountain; row 0 is the 0-Y sequence.
function bmsHeight(M){
 let P=bmsParents(M),rows=Math.max(0,...M.map(c=>c.length))+1,H=[];
 for(let i=0;i<M.length;i++){
  H.push([]);
  for(let r=rows-1;r>=0;r--){
   if(r>=P[i].length||P[i][r]<0)H[i][r]=1;
   else{step();H[i][r]=(H[i][r+1]??1)+(H[P[i][r]][r]??1)}
  }
 }
 return H
}
function bmsToY(M){return bmsHeight(M).map(c=>c[0])}
// 0-Y sequence back to the matrix whose mountain has these heights.
function yToBms(s){
 let P=s.map(()=>[]),V=s.map(v=>[v]),M=s.map(()=>[]);
 for(let i=0;i<2000;i++){
  let grown=false;
  for(let o=0;o<s.length;o++){
   step();
   if(V[o][i]===1){V[o].push(1);continue}
   let p=i===0?o-1:P[o][i-1];
   while(p>=0&&!(V[o][i]>V[p][i])){step();p=i===0?p-1:P[p][i-1]}
   need(p>=0,"该 0-Y 序列不构成合法的 BMS 山脉。");
   P[o].push(p);V[o].push(V[o][i]-V[p][i]);M[o].push((M[p][i]??0)+1);grown=true
  }
  if(!grown)return M
 }
 throw Error("BMS 山脉的深度超过 2000。")
}
function bmsParse(s){
 if(!s||s==='∅')return [];
 let i=0,A=[];
 while(i<s.length){
  if(s[i]===','||s[i]===';'||s[i]==='·'){i++;continue}
  if(s[i]!=='(')throw Error("BMS 只接受形如 (0)(1,1)(2,2) 的列，0 写作 ∅。");
  let j=s.indexOf(')',i);need(j>=0,"BMS 缺少右括号。");
  let body=s.slice(i+1,j).trim(),col=[];
  if(body){
   for(let t of body.split(',')){
    let q=t.trim();need(/^\d+$/.test(q),"BMS 的列内只能是非负整数。");
    let v=+q;need(v<=12000,"BMS 的单项超过 12000。");col.push(v)
   }
  }
  need(col.length<=600,"BMS 的行数超过 600。");
  A.push(bmsTrim(col));i=j+1
 }
 need(A.length<=1800,"BMS 最多 1800 列。");
 return A
}
function bmsPrint(M){
 if(!M.length)return '∅';
 return M.map(c=>'('+(bmsTrim(c).join(',')||'0')+')').join('')
}
// Reading a BMS expression: the matrix must be the one its own mountain encodes.
function bmsRead(s){
 let M=bmsParse(s);
 if(!M.length)return Z;
 need(M[0].every(v=>!v),"BMS 的标准式应从 (0,…,0) 一列开始。");
 let a=bmsToY(M);
 need(a[0]===1,"BMS 的第一列应为全 0。");
 need(lt(a,yCut),"该 BMS 已达到或超过 EBO。");
 need(prefixOK(a,'yy'),"该 BMS 未通过 0-Y 山脉的标准式检查。");
 need(bmsSame(yToBms(a),M),"该 BMS 不在 BMS↔0-Y 的对应范围内：按山脉读回来不是同一矩阵。");
 return yRead(a)
}
// Same 0-Y sequence is used by the 0-Y row and the BMS row; reuse it inside one translate call.
let ySeqIn=null,ySeqOut=null;
function ySeq(x){
 if(ySeqIn===x)return ySeqOut;
 let a=yWrite(x);ySeqIn=x;ySeqOut=a;return a
}
function bmsWrite(x){
 return bmsPrint(yToBms(ySeq(x)))
}
// Y sequence (1-Y) and 0-Y describe the same countable ordinals. NER linearises a mountain
// into a 1-Y sequence by triangularising it: the first row of that triangular matrix is the
// 1-Y text. The routines below are the pair NER uses for these two views, BM_to_triangular
// and triangular_to_BM, kept in their own scope so that their short names stay private.
// 1-Y text <-> 0-Y sequence. VY builds the mountain of a 0-Y sequence, CY and wY convert
// between that mountain and its triangular normal form, and Ohe reads the first row back.
function y1ToY0(a){return bmsToY(triangular_to_BM(yToBms(a)))}
function y0ToY1(a){need(a.length<=100,"Y 序列过长");return bmsToY(BM_to_triangular(yToBms(a), 512))}
// Reading a 1-Y expression: triangularise it back into a standard 0-Y sequence, then read that.
function y1Read(a){
 if(!a.length)return Z;
 need(a.length<=100,"Y 序列过长");let b;
 try{b=y1ToY0(a)}catch(e){throw Error("该 1-Y 序列无法写成 0-Y："+(e.message||String(e)))}
 need(b.length&&b[0]===1,"该 1-Y 序列转写成 0-Y 后不是从 1 开始。");
 need(lt(b,yCut),"该 1-Y 序列已达到或超过 EBO。");
 need(prefixOK(b,"yy"),"该 1-Y 序列转写成 0-Y 后没有通过山脉展开检查。");
 return yRead(b)
}
// Writing a 1-Y expression: take the standard 0-Y sequence and triangularise it.
function y1Write(x){return y0ToY1(ySeq(x))}
// Change the generating operations: M uses epsilon heads and explicit omega powers.
// Lower successive cardinal multiples in B arguments, without lowering a limit index.
function unMad(v,h){
 let out=[];
 for(let i=0;i<h.length;){
  let [u,y]=h[i],c=B(u);step();
  if(!scc(u)){out=plus(out,[h[i++]]);continue}
  if(!lt(y,c)){out=plus(out,B(u,sub(y,c)));i++;continue}
  let tail=[];while(i<h.length&&eq(h[i][0],u)&&lt(h[i][1],c))tail.push(powW(h[i++][1])[0]);
  let w=u.slice(0,-1);
  if(eq(w,v))return out.length?plus(out,tail):drop1(tail);
  out=plus(out,B(w,h.slice(0,i)))
 }
 return out
}
function mad(v,a){
 let h=[],u=next(v),z=plus(O,a);
 for(let p of z){
  step();let [k,y]=p;
  if(lt(k,u)){h.push([u,logp(p)]);continue}
  let [high,low]=hi(y,k);
  if(lt(h,high)){h=high.slice();if(!low.length)continue}
  h.push([k,scc(k)?plus(B(k),y):y])
 }
 return B(v,h)
}
function mString(a,compact=false){
 let cache=new Map;
 function show(x){step();if(cache.has(x))return cache.get(x);
  let s=compress(x,p=>{let [v,y]=p,[h,r]=hi(y,v);
   if(!r.length&&(v.length||h.length)){
    let ix=v.length?'['+show(v)+']':'';
    if(!h.length)return one(v)?'Ω':'Ω'+ix;
     return 'ψ'+ix+'('+show(unMad(v,h))+')'
   }
   let e=logp(p);
    if(compact && !lt(e,U)){
      // ω^(Ω·q + r) = Ω^q · ω^r. Keep the shorter spelling only when it round-trips.
      const [large,rem]=part(e,p=>!lt([p],U));
      if(large.length){
        const q=large.map(term=>powW(sub(logp(term),U))[0]);
        const powerText=one(q)?'Ω':'Ω^{'+show(q)+'}';
        return powerText+(rem.length?'·'+show(powW(rem)):'');
      }
    }
    return !e.length?'1':one(e)?'ω':'ω{'+show(e)+'}'
  });cache.set(x,s);return s
 }
 return show(a)
}
function compress(x,fn){
 if(!x.length)return '0';let parts=[],len=0;
 for(let i=0;i<x.length;){let j=i+1;while(j<x.length&&eq(x[i],x[j]))j++;
  let s=fn(x[i]);if(j-i>1)s=s==='1'?String(j-i):s+'·'+(j-i);
  len+=s.length;need(len<=100000,"输出超过 100000 字符。");parts.push(s);i=j
 }
 return parts.join('+')
}
// Restricted to the two Buchholz labels 0,1. Addresses and coefficients are stored as B terms.
function omegaCNF(x){
 let a=[];
 for(let i=0;i<x.length;i++){
  let [v,y]=x[i];
  if(!v.length){a.push([Z,x.slice(i)]);break}
  need(one(v),"φ 的参数超出 BHO。");
  let [h,r]=hi(y,Z),b=O;
  for(let [u,t] of h){step();b=plus(b,powW(t))}
  let c=powW(r);
  if(a.length&&eq(last(a)[0],b))last(a)[1].push(c[0]);else a.push([b,c])
 }
 return a
}
function omegaTerm(b,c){
 if(!b.length)return c;
 let head=mul(U,drop1(b));
 return c.map(p=>[O,head.concat(logp(p))])
}
function params(b,f){
 for(let [p,c] of omegaCNF(b)){step();f(c);params(p,f)}
}
function under(b,x){let ok=true;params(b,c=>{if(!lt(c,x))ok=false});return ok}
function kind(b,x){
 if(lt(b,U))return cmp(b,x);
 if(under(b,x))return -1;
 let parts=omegaCNF(b),[p,c]=parts.pop(),d=kind(p,x);
 if((one(c)&&!d||d<0&&eq(c,x))&&parts.every(([q,r])=>lt(r,x)&&under(q,x)))return 0;
 return 1
}
function phiPair(a){
 if(!a.length)return [Z,Z];
 let [b,c]=last(omegaCNF(a));
 const pre=a.slice(0,a.length-c.length),lambda=pre.length?B(Z,pre):Z;
 let d=kind(b,lambda);
 return [b,drop1(plus(d<0?lambda:d===0?O:Z,c))]
}
function phi(b,t){
 let pre=Z;
 function visit(x){
  for(let [u,y] of x){
   need(!u.length);let p=[];
   for(let [j,c] of omegaCNF(y)){if(!lt(b,j))break;p.push(...omegaTerm(j,c))}
   if(lt(pre,p))pre=p
  }
 }
 visit(t);params(b,visit);
 let lambda=pre.length?B(Z,pre):Z,d=kind(b,lambda),c=d<0?sub(t,lambda):d===0?t:plus(O,t);
 let a=pre.concat(omegaTerm(b,c));need(eq(phiPair(a),[b,t]),"φ 的参数不是标准式，可能写出了不动点的重复表示。");
 return B(Z,a)
}
function phiString(x){
 let memo=new Map;
 function list(ps){
  if(!ps.length)return '';
  if(finite(ps[0][0])&&ps[0][0].length<180){
   let v=Array(ps[0][0].length+1).fill('0');
   for(let [p,c] of ps)v[p.length]=show(c);return v.reverse().join(',')
  }
  return ps.map(([p,c])=>show(c)+'@'+(lt(p,U)?show(p):'('+list(omegaCNF(p))+')')).join(',')
 }
 function show(x){
  step();if(memo.has(x))return memo.get(x);
  let z=compress(x,([v,y])=>{
   if(!y.length)return '1';if(one(y))return 'ω';
   let [b,t]=phiPair(y);
   let ps=omegaCNF(b).map(([p,c])=>[plus(O,p),c]);
   if(t.length||!ps.length)ps.push([Z,t]);
   return 'φ('+list(ps)+')'
  });
  memo.set(x,z);return z
 }
 return show(x).replace(/·/g,'')
}
const WORDS=["ss","hs","n","t"],SERIES=['hp','lp','yy','y1','hs','ss'];
function standardText(s){
 return s.trim().replace(/[，、]/g,",").replace(/（/g,'(').replace(/）/g,')').replace(/；/g,';').replace(/＋/g,'+')
  .replace(/\\(?:left|right|,|!|;|quad|,)/g,'').replace(/\\(?:cdot|times)|[×⋅·]/g,'*')
  .replace(/\\?Omega/g,'Ω').replace(/\\?omega/g,'ω').replace(/\\?psi/gi,'ψ').replace(/\\?(?:var)?phi/gi,'φ')
  .replace(/([₀-₉]+)/g,s=>'_'+Array.from(s,x=>x.charCodeAt(0)-8320).join('')).replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g,s=>'^'+Array.from(s,x=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(x)).join(''))
  .replace(/\*\*/g,'^').replace(/ϕ/g,'φ').replace(/₍/g,'(').replace(/₎/g,')').replace(/\s+/g,'').replace(/[pP]/g,'ψ').replace(/w/g,'ω').replace(/W/g,'Ω').replace(/f/g,'φ')
  .replace(/Ω\^(\d+|\{[^{}]*\})_(\d+|[ωΩ]|\{[^{}]*\})/g,'Ω_{$2}^{$1}')
}
function simpleSeq(s){
 s=s.trim().replace(/[，、]/g,',').replace(/（/g,'(').replace(/）/g,')');
 if(/^(∅|empty|\(\s*\)|\[\s*\])$/i.test(s))return [];
 if(/^(?:\(\s*\d+\s*\)\s*){2,}$/.test(s))s=s.replace(/\)\s*\(/g,',');
 if(s.startsWith('(')&&s.endsWith(')')||s.startsWith('[')&&s.endsWith(']'))s=s.slice(1,-1).trim();
 need(/^\d+(?:(?:\s*,\s*|\s+)\d+)*$/.test(s),"请输入以逗号或空格分隔的整数，空序列写作 ∅。");
 let a=s.split(/[\s,]+/).map(Number);
 need(a.length<=1800&&a.every(k=>Number.isSafeInteger(k)&&k<=12000),"最多输入 1800 项，单项不超过 12000。");
 return a
}
const nCount=x=>!x.length||!x[0].length;
function checkN(w){
 need(nCount(w),"NOCF 的可数项应以 ψ₀ 为最外层。");
 need(normalN(w),"NOCF 下标或参数没有通过闭包检查。");
 let s=flatTree(w);
 need(eq(wordTree(s),w)&&prefixOK(s,'ss'),"此项未通过单行 BSM 的标准式检查。");
 return w
}
function tAllowed(w){return nCount(w)&&w.every(tAllowed)}
function parseT(s){
 if(['∅','[]'].includes(s))return Z;
 let p=0;function list(){
  let a=[];
  while(p<s.length&&s[p]!==')'){
   if(s[p]==='('){p++;a.push(list());need(s[p++]===')',"T-1-Y 括号未闭合。")}
   else{let m=/^\d+/.exec(s.slice(p));need(m,"T-1-Y 的每一项应为非负整数或子序列。");p+=m[0].length;let n=+m[0];need(n<=1500,"整数在此会展开为多个 0，最大为 1500。");step(n*50);a.push(Array(n).fill(Z))}
   if(s[p]!==',')break;p++;need(p<s.length&&s[p]!==')',"逗号后缺项。")
  }return a
 }
 let a=list();need(p===s.length,"T-1-Y 在第 "+(p+1)+" 个字符处多出了内容。");return a
}
function parseExpr(s,mode){
 const hy=mode==="hyd",no=mode==="n",ph=mode==="ph",ma=mode==="m";
 const bra={"(":")","[":"]","{":"}"};let i=0;
 let text=s;
 if(hy)text=text.replace(/ψ(?:\^\{?H\}?|ᴴ)_?/gi,'ψ').replace(/(ψ_?\d+)(\^\{?H\}?|ᴴ)/gi,'$1').replace(/ψ_?\{(\d+)\}/g,'ψ$1');
 let c=()=>text[i],eat=z=>c()===z&&(i++,true),ok=(v,m)=>need(v,"第 "+(i+1)+" 个字符附近"+m);
 function num(){
  let m=/^\d+/.exec(text.slice(i));ok(m,'需要自然数。');i+=m[0].length;let v=+m[0];ok(v<=12000,'的整数超出 12000。');return v
 }
 function group(){let end=bra[c()];ok(end,"需要左括号。");i++;let a=sum();ok(eat(end),"缺少 "+end+"。");return a}
 function index(){if(bra[c()])return group();return atom(true)}
 function body(nested=false){
  let a=[],t=null;
  if(!eat(')')){
   for(;;){let y=sum(),p=null;
    if(eat('@'))p=eat('(')?body(true):sum();
    a.push([p,y]);if(!eat(','))break
   }
   if(!nested&&eat(';'))t=sum();
   ok(eat(')'),"缺少 φ 参数的右括号。")
  }
  let norm=t===null&&!nested;
  if(norm&&a.length&&(last(a)[0]===null||!last(a)[0].length))t=a.pop()[1];
  let b=[],prev=null;
  for(let k=0;k<a.length;k++){
   let [p,y]=a[k];if(p===null)p=nat(a.length-1-k);
   else if(norm){ok(p.length,"的地址 0 只能用于尾参数。");p=drop1(p)}
   ok(prev===null||lt(p,prev),"的 φ 地址需要严格递减。");prev=p;
   if(y.length)b.push(...omegaTerm(p,y))
  }
  return nested?b:phi(b,t||Z)
 }
 function atom(subscript=false){
  step(5);
  if(bra[c()])return group();
  if(/\d/.test(c()||'')){
   let n=num();if(hy&&!subscript)ok(n<=1,"仅允许 0 或 1，其他自然数请写为 p1 之和。");
   if(no){ok(n<=1200,"需要展开的数字太长。");step(50*n);return Array(n).fill(Z)}
   return nat(n)
  }
  if(!hy&&eat('ω')){
   if(no)return [Z,[Z]];
   if(c()==='{')return powW(group());
   return W
  }
  if(ph&&eat('φ')){ok(eat('('),"需要 φ 的参数。");return body()}
  if(!ph&&!hy&&eat('Ω')){
   let v=no?[Z]:O;
   if(eat('_'))v=index();else if(c()==='[')v=group();
   if(no)return [v];
   ok(v.length||!ma,"的 MOCF 基数下标应大于 0。");return B(v)
  }
  if(!hy && (c()==='ε'||c()==='ζ')){
    const level=text[i++]==='ε'?1:2;
    eat('_');
    const arg=bra[c()]||/[0-9ω]/.test(c()||'')?index():Z;
    const result=phi(nat(level),no?wordB(arg):arg);
    return no?inverseWord(result):result
   }
   if(!hy&&!ph&&eat('φ')){
    ok(eat('('),'需要 φ 参数');
    let first=sum(),t=Z;
    if(eat(','))t=sum();else {t=first;first=Z}
    ok(eat(')'),'缺少 φ 右括号');
    const res=phi(no?wordB(first):first,no?wordB(t):t);
    return no?inverseWord(res):res
   }
   if(!ph&&eat('ψ')){
   let v=Z,have=false,y;
   if(eat('_')){v=index();have=true}
   else if(c()==='['||hy&&c()==='{'){v=group();have=true}
   else if(/\d/.test(c()||'')||c()==='ω'){v=atom(true);have=true}
   if(hy){ok(have&&v.length&&finite(v),"需要从 1 开始的 Hydra 层号。");v=v.slice(1);y=bra[c()]?group():Z;return B(v,y)}
   y=group();
   if(!have&&bra[c()]&&!subscript){v=y;y=group()}
   if(no)return [v].concat(y);
   if(ma){
    let e=mad(v,y);
    ok(stdB(e)&&eq(unMad(v,e[0][1]),y),"的 MOCF 参数未通过标准性检验。");return e
   }
   let x=B(v,y);ok(closed(y,v,y),"的 ψ 参数违反 BOCF 闭包条件。");return x
  }
  ok(false,"出现了无法识别的字符或缺少参数。")
 }
  function nMath(a,b,op){
   // Repeated capital terms in a word are a product by a finite coefficient.
   // Check the B-image before accepting this shorthand for an uncountable subterm.
   if(op===mul && a.length===1 && a[0].length && b.every(is0)){
     const word=Array(b.length).fill(a[0]);
     ok(normalN(word)&&eq(wordB(word),mul(wordB(a),nat(b.length))),'的基数系数不合法。');
     return word;
   }
  ok(nCount(a)&&nCount(b)&&normalN(a)&&normalN(b),"的算术简写仅限于可数标准项。");
  let x=wordB(a),y=wordB(b);
  if(op===plus)ok(!x.length||!y.length||!lt(last(x),y[0]),"的加数次序不正确。");
  return inverseWord(validB(op(x,y)))
 }
 function factor(exponent=false){
  let isOmega=c()==='ω'||c()==='Ω',x=atom();
  if((!exponent||isOmega)&&!hy&&!no&&/\d/.test(c()||''))x=mul(x,nat(num()));
  if(!hy&&eat('^'))return no?nMath(x,factor(true),power):power(x,factor(true));
  return x
 }
 function product(){
  let x=factor();if(no){while(eat('*'))x=nMath(x,factor(),mul);return x}while(!hy&&!no&&(eat('*')||/[ψΩωφ0-9]/.test(c()||'')))x=mul(x,factor());return x
 }
 function sum(){
  let x=product();
  while(eat('+')){let y=product();if(no){x=nMath(x,y,plus);continue}
   ok(!x.length||!y.length||!lt(last(x),y[0]),"加数没有按非增顺序排列。");x=x.concat(y);step(x.length);ok(x.length<=16000,"的加法展开过长。")
  }
  return x
 }
 let x=sum();ok(i===text.length,"出现了未读取的符号 “"+text.slice(i,i+8)+"”。");return x
}
function printB(x,pure=false){
 let memo=new Map;
 function show(x){
  if(memo.has(x))return memo.get(x);step();
  let s=compress(x,([v,y])=>{
   if(!y.length&&!v.length)return '1';
   let ix=v.length?'_'+(finite(v)?v.length:'{'+show(v)+'}'):'';
   if(!pure){
    if(!y.length)return one(v)?'Ω':'Ω'+ix;
    if(!v.length&&one(y))return 'ω'
   }
   return 'ψ'+ix+'('+show(y)+')'
  });memo.set(x,s);return s
 }
 return show(x)
}
function printH(x){return x.length?x.map(([v,y])=>'p'+(v.length+1)+'('+printH(y)+')').join('+'):'0'}
function printN(w){
 let parts=[];for(let v of w){step();parts.push('ψ'+(v.length?'['+printN(v)+']':'')+'(')}
 return parts.join('')+'0'+')'.repeat(w.length)
}
function printT(w){return w.map(v=>v.every(is0)?String(v.length):'('+printT(v)+')').join(',')||'∅'}
function seqText(x){return x.join(',')||'∅'}
function readSource(m,input){
 ticks=0;need(input.length<=100000,"输入超过 100000 字符。");
 let s=standardText(input);need(s,"请先输入表达式。");
 need(!/^(?:EBO|Limit|ψ\(I\))$/i.test(s),"EBO 或体系上限不在此处的有限项范围内。");
 let x,n;
 if(SERIES.includes(m)){
  let a=simpleSeq(input);
  if(m==="ss"||m==="hs"){
   need(!a.length||a[0]===0,"单行矩阵从 0 开始，空矩阵写作 ∅。");
   n=wordTree(a,m==="hs");need(eq(a,flatTree(n,m==="hs"))&&prefixOK(a,m),"该序列未通过单行矩阵的前缀展开检查。")
  }else{
   need(!a.length||a[0]===1&&a.every(h=>h>0),"该体系的非空序列从 1 开始，并且所有项均为正。");
   if(m==='yy'){need(lt(a,yCut),"该序列已达到或超过 EBO。");need(prefixOK(a,m),"0-Y 出现了超过山脉复制上界的项。");x=yRead(a)}
   if(m==='y1')x=y1Read(a)
   if(m==='lp'){need(prefixOK(a,m),"LPrSS 的后接项超过了复制模板上界。");x=lpRead(a);need(lt(x,PHIW)&&eq(a,lpWrite(x)),"LPrSS 未能还原成同一标准序列。")}
   if(m==='hp'){need(prefixOK(a,m),"HPrSS 的后接项超过坏根复制上界。");x=deltaRead(a);need(lt(x,BO)&&eq(deltaWrite(x),a),"HPrSS 序列不能按阶差还原。")}
  }
 }else if(m==='bms')x=bmsRead(s);
 else if(m==='t')n=parseT(s);
 else if(m==='n')n=parseExpr(s,m);
 else if(m==='ph'&&s==="BHO")x=BH;
 else{
  let a=parseExpr(s,m);
  if(m==='hyd'){
    let z=deltaWrite(a);need(!z.length||z[0]===1,"Hydra 顶层必须从 p1 开始。");
    need(lt(z,yCut)&&prefixOK(z,"yy"),"Hydra 层级或子树顺序不合法。");x=collapse(a);
    need(lt(x,BO)&&eq(expandLayers(x),a),"Hydra 未按标准层级补齐，或属于重复表示。")
  }else x=a
 }
 if(n){
  if(m==='t'||m==='hs')need(tAllowed(n),"该式使用了非可数子下标，超出 T-1-Y 和 HSS 的范围。");
  checkN(n);x=wordB(n);if(m==='t'||m==='hs')need(lt(x,G0),"已达到 Γ₀。")
 }
 validB(x);
 if(m==='ph')need(lt(x,BH),"BHO φ 的有限项必须严格小于 BHO。");
 return {x,n}
}
// Optional display abbreviations. Show them only after parsing them back.
function prettyB(x){
 let memo=new Map;
 function show(x){
  if(memo.has(x))return memo.get(x);step();
  let r=compress(x,([v,y])=>{
   if(!v.length){
    if(!y.length)return '1';
    if(one(y))return 'ω';
    if(lt(y,E))return 'ω^{'+show(y)+'}';
    return 'ψ('+show(y)+')'
   }
   const ix='_{'+show(v)+'}',a=one(v)?'Ω':'Ω'+ix;
   if(!y.length)return a;
   if(lt(v,y[0][0]))return 'ψ'+ix+'('+show(y)+')';
   let [h,r]=part(y,t=>eq(t[0],v)),b=O;
   for(let [u,q] of h){step();b=plus(b,powW(q))}
   return a+(one(b)?'':'^{'+show(b)+'}')+(r.length?'·'+show(powW(r)):'')
  });
  memo.set(x,r);return r
 }
 return show(x)
}
function prettyN(w){
  if(!w.length)return '0';
  if(w.every(is0))return String(w.length);
  if(w.length>1&&w.every(v=>v.length===1&&is0(v[0])))return 'Ω·'+w.length;
 if(w.length===2&&!w[0].length&&w[1].length===1&&!w[1][0].length)return 'ω';
 let s='',tail=0;
  for(let i=0;i<w.length;i++){
   step();let v=w[i];
   if(v.length===1&&is0(v[0])&&i<w.length-1&&w.slice(i).every(k=>k.length===1&&is0(k[0]))){
     s+='Ω·'+(w.length-i);break;
   }
  if(i===w.length-1){
   s+=!v.length?'1':v.length===1&&!v[0].length?'Ω':'Ω['+prettyN(v)+']';
  }else{
   s+=v.length?'ψ['+prettyN(v)+'](':'ψ(';tail++
  }
 }
 return s+')'.repeat(tail)
}
const modes=['b','m','ph','n','hyd','yy','y1','hp','lp','hs','ss','t','bms'];
const caps={ph:[BH,'BHO'],hyd:[BO,'BO'],hp:[BO,'BO'],lp:[PHIW,'φ(ω,0)'],hs:[G0,'Γ₀'],t:[G0,'Γ₀']};
function express(m,x,n){
 switch(m){
  case 'b':return printB(x).replace(/·/g,'×');
  case 'm':return mString(x);
  case 'ph':return phiString(x);
  case 'hyd':return printH(expandLayers(x));
  case 'yy':return seqText(ySeq(x));
  case 'y1':return seqText(y1Write(x));
  case 'bms':return bmsWrite(x);
  case 'hp':return seqText(deltaWrite(x));
  case 'lp':return seqText(lpWrite(x));
  case 'n':return printN(n);
  case 'ss':return seqText(flatTree(n));
  case 'hs':need(tAllowed(n));return seqText(flatTree(n,true));
  case 't':need(tAllowed(n));return printT(n)
 }
 throw Error("未知记号。")
}

import {triangular_to_BM,BM_to_triangular} from '../../../notation/ne/BM_converter.js';

// Tree input also accepts subterms, without the translator's top-level countability cut.
export function ocfSpelling(mode,text,compact=false){
  ticks=0;
  const normalized=standardText(text);
  if(!normalized || normalized.length>8192)throw Error('表达式长度超出范围');
  const expr=parseExpr(normalized,mode);
  if(compact || mode==='m'){
    const simple=mode==='b'?prettyB(expr):mode==='m'?mString(expr,compact):prettyN(expr);
    need(eq(expr,parseExpr(standardText(simple),mode)),'简式无法还原');
    return simple;
  }
  if(mode==='n')return printN(expr);
  function raw(a){return compress(a,([v,y])=>'ψ'+(v.length?'['+raw(v)+']':'')+'('+raw(y)+')')}
  return raw(expr);
}
export function asVeblen(text){return phiString(readSource('ph',text).x)}

// Resolve only the visible destination. Verify the returned representation by
// parsing it back, including the input spelling constraints of the original.
export function convert(source,input,target,pretty=false){
  need(modes.includes(source)&&modes.includes(target),'未知记号');
  const {x,n:origin}=readSource(source,input);
  const cap=caps[target];
  if(cap&&!lt(x,cap[0]))throw Error('超出转换范围');
  let n=origin;
  if(WORDS.includes(target)&&!n)n=inverseWord(x);
  if(origin&&!WORDS.includes(target))need(eq(inverseWord(x),origin),'逆向构造不一致');
  if(source==='bms')need(bmsSame(bmsParse(standardText(input)),bmsParse(express(source,x,n))));
  if(source==='yy'||source==='y1')need(eq(simpleSeq(input),simpleSeq(express(source,x,n))));
  const value=express(target,x,n);
  need(value.length<=100000,'输出过长');
  const back=readSource(target,value);
  need(eq(x,back.x)&&(!back.n||eq(back.n,n)),'回译不一致');
  if(pretty && value.length<1800 && (target==='b'||target==='n'||target==='m')){
    try{
      const short=target==='b'?prettyB(x):target==='m'?mString(x,true):prettyN(n);
      if(short.length<=3000){
        const again=readSource(target,short);
        if(eq(x,again.x)&&(!again.n||eq(again.n,n)))return short;
      }
    }catch{} // Keep the already checked exact spelling.
  }
  return value;
}
