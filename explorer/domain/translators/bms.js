// Adapted from 两行BMS标准化程序(1).html — user-supplied offline calculator.
function validate(cols){
 const path=[];
 for(let c=0;c<cols.length;c++){
  const [d,k]=cols[c],prefix="第 "+(c+1)+" 列 ("+d+","+k+") ";
  if(c===0&&(d!==0||k!==0))throw Error("首列必须为 (0,0)。");
  if(d>path.length)throw Error(prefix+"的深度跳级，最多为 "+path.length+"。");
  if(!d&&k!==0)throw Error(prefix+"是根，第二行须为 0。");
  if(d&&k>path[d-1][1]+1)throw Error(prefix+"的第二行过大。第一行父项在第 "+path[d-1][0]+" 列，故标号最多为 "+(path[d-1][1]+1)+"。");
  path.length=d;path.push([c+1,k]);
 }
}
function normalize(cols){
 validate(cols);
 const nodes=[],dict=new Map(),path=[],history=[{roots:[],events:[],size:0n}];
 let roots=[];
 function intern(k,a){
  const key=k+'|'+a.join(',');
  if(dict.has(key))return dict.get(key);
  const id=nodes.length;dict.set(key,id);
  nodes.push({k,a,size:a.reduce((s,x)=>s+nodes[x].size,1n)});
  return id;
 }
 // All complete subtrees are interned. Skip equal subtrees in one operation.
 function cmp(a,b){
  while(a!==b){
   let r=0;
   while(r<a.length&&r<b.length&&a[r]===b[r])r++;
   if(r===a.length||r===b.length)return Math.sign(a.length-b.length);
   const x=nodes[a[r]],y=nodes[b[r]];
   if(x.k!==y.k)return Math.sign(x.k-y.k);
   a=x.a;b=y.a;
  }
  return 0;
 }
 function plus(a,q){
  let lo=0,hi=a.length;
  while(lo<hi){
   const m=Math.floor((lo+hi)/2);
   if(cmp([a[m]],[q])<0)hi=m;else lo=m+1;
  }
  const b=a.slice(0,lo);b.push(q);return b;
 }
 for(let c=0;c<cols.length;c++){
  const [d,k]=cols[c],events=[];
  path.length=d;
  let q=intern(k,[]);path.push(q);
  // visible.get(i) records the nearest i on this path, with no lower label in between.
  const visible=new Map([[k,{a:[],d}]]);
  const labels=[k];
  for(let r=d-1;r>=0;r--){
   const old=nodes[path[r]],i=old.k;
   let a=plus(old.a,q);
   const v=visible.get(i);
   if(v&&cmp(a,v.a)<0){
    a=v.a;events.push([r,v.d,i]);
   }
   q=intern(i,a);path[r]=q;
   while(labels.length&&labels[labels.length-1]>i)visible.delete(labels.pop());
   if(!visible.has(i))labels.push(i);
   visible.set(i,{a,d:r});
  }
  roots=plus(roots,q);
  history.push({roots,events,size:roots.reduce((s,x)=>s+nodes[x].size,0n)});

 }
 return {nodes,history,cols};
}
function expandResult(job,idx,limit=Infinity){
 const {nodes,history}=job,res=[],stack=history[idx].roots.slice().reverse().map(id=>[id,0]);
 while(stack.length&&res.length<limit){
  const [id,d]=stack.pop(),t=nodes[id];res.push([d,t.k]);
  for(let c=t.a.length-1;c>=0;c--)stack.push([t.a[c],d+1]);
 }
 return res;
}

export function standardBms(cols){
  if(cols.length>200)throw Error('矩阵过长');
  const input=cols.map(c=>{
    if(c.length>2||!c.every(x=>Number.isSafeInteger(x)&&x>=0))throw Error('仅支持两行 BMS');
    return [c[0]??0,c[1]??0];
  });
  const job=normalize(input);
  if(job.history[input.length].size>4096n)throw Error('输出过长');
  return expandResult(job,input.length);
}
