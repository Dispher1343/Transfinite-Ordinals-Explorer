// Adapted from HPrSS全域标准化程序(2).html — user-supplied offline calculator.
function meta(s){
 let p=[],d=[],k=[],stack=[],bad=-1;
 for(let i=0;i<s.length;i++){
  while(stack.length&&s[stack.at(-1)]>=s[i])stack.pop();
  let h=stack.at(-1)??-1;p.push(h);d.push(s[i]-(h<0?0n:s[h]));k.push(d[i]-1n);
  if(h>=0&&k[i]>k[h]+1n&&bad===-1)bad=i;stack.push(i)
 }
 return {p,d,k,bad}
}
// Forest order on principal terms is recursive lexicographic order.
function pt(x,y){return x.l===y.l?fc(x.a,y.a):x.l<y.l?-1:1}
function fc(x,y){if(x===y)return 0;for(let i=0;i<Math.min(x.length,y.length);i++){let c=pt(x[i],y[i]);if(c)return c}return Math.sign(x.length-y.length)}
function plus(x,t){let n=x.length;while(n&&pt(x[n-1],t)<0)n--;return [...x.slice(0,n),t]}
function tree(s){
 const m=meta(s),r=[],all=[];
 for(let i=0;i<s.length;i++){const t={l:m.k[i],a:[]};all.push(t);(m.p[i]<0?r:all[m.p[i]].a).push(t)}
 return r
}
function word(f){let s=[];function scan(a,b){for(let t of a){let u=b+t.l+1n;if(s.length>=4096)throw Error("输出超过 4096 项，已停止。");s.push(u);scan(t.a,u)}}scan(f,0n);return s}
function isNF(f){
 const visit=(level,a,b)=>{for(let x of a)if(x.l>=level&&(fc(x.a,b)>=0||!visit(level,x.a,b)))return false;return true};
 const rec=a=>a.every((t,i)=>(!i||pt(a[i-1],t)>=0)&&rec(t.a)&&visit(t.l,t.a,t.a));
 return rec(f)
}
function standard(s){return isNF(tree(s))}

// A frame holds Q_r of the children already scanned. Its actual level is k[i].
// A missing level r gives Q_r = Q_(r+1), so the map stores only input labels.
// A virtual edge still uses the exact label r+1 (not the next stored label).
export function normalize(s) {
 const {p,k}=meta(s),levels=[...new Set(k)].sort((a,b)=>a<b?-1:a>b?1:0);

 const index=new Map(levels.map((v,i)=>[v,i])),path=[];
 let out=[],count=0,virtual=0;
 const top=(a,b)=>fc(a,b)<0?b:a;
 for(let i=0;i<s.length;i++){
  while(path.length && path.at(-1).i!==p[i])path.pop();
  const cur={i,l:k[i],states:new Map(),a:[]};path.push(cur);
  let jumps=0,shifts=0;
  for(let f=path.length-2;f>=0;--f){
   const frame=path[f],son=path[f+1],c=son.l,lo=index.get(frame.l);
   let next=null;
   const states=new Map();
   for(let j=Math.max(lo,index.get(c));j>=lo;--j){
    if(++count>100000)throw Error('本次计算超过 10 万次状态更新，已停止。');
    const r=levels[j],a=frame.states.get(r)??[];
    let v=[];
    for(let h=f+1;h<path.length&&path[h].l>=r;h++)v=top(v,path[h].a);
    const cross=c>r+1n;
    let t=cross?{l:r+1n,a:next}: {l:c,a:son.a};
    let b=plus(a,t);
    if(cross){v=top(v,next);virtual++;if(j===lo)jumps++}
    if(fc(b,v)<0){b=v;if(j===lo)shifts++}
    states.set(r,b);next=b;
   }
   frame.states=states;frame.a=next;
  }
  out=plus(out,{l:path[0].l,a:path[0].a});

 }
 const ans=word(out);
 if(!isNF(out)||!standard(ans))throw Error('正规性复核失败，已阻止显示结果。');
  return {ans,count,virtual};
}
