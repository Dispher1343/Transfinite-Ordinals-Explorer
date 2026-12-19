import {def,readExpr,format} from './notations.js';
import {omegaY_diagram,draw_mountain_diagram} from '../../core/mountainDiagram.js';

const limits={maxVertical:[...Array(64).fill(0),1],maxNodes:18000,maxCells:1000000};
const supported=new Set(['0y','bm4','-1y','t--1y','y-seq','omega-y']);

// Remap label centres and both endpoints of every leg together. The V2
// generator uses a 50px header and 30px column pitch before this layout pass.
function layout(data,seq,title){
  const widths=seq.map(()=>30);
  let header=50;
  for(const t of data.extra_text){
    const width=16+10*String(t.text).replace(/<[^>]+>/g,'').length;
    if(t.display_html)header=Math.max(header,width);
    else {const i=(t.x-65)/30;widths[i]=Math.max(widths[i],width)}
  }
  let width=header;
  const positions=new Map([[0,0],[25,header/2]]);
  widths.forEach((w,i)=>{positions.set(65+i*30,width+w/2);width+=w});
  positions.set(data.width,width);
  for(const t of data.extra_text)t.x=positions.get(t.x);
  for(const line of data.elements){line.x1=positions.get(line.x1);line.x2=positions.get(line.x2)}
  return {...data,width,seq,title};
}

function drawRows(cols,seq,title){
  let h=0;
  for(const col of cols)h=Math.max(h,col.length);
  if(h*seq.length>limits.maxCells)throw Error('图面过大，请分段绘制');
  const heights=Array.from({length:h},(_,i)=>40*i);
  const data=draw_mountain_diagram({
    sorted_verticals:heights.map((_,i)=>String(i)),heights,
    line_heights:heights.slice(1).map(y=>y-20),
    entries:cols.map(col=>col.map(entry=>String(entry.text))),
    left_legs:cols.map(col=>col.map(entry=>entry.leg_target??undefined))
  },{display_html_vertical:true});
  return layout(data,seq,title);
}

// For Y, a difference term may only look up the ancestor chain of the
// preceding layer. For -1-Y, keep the one parent step used by its FS.
function differences(seq,parentsOnly=false){
  const cols=seq.map(text=>[{text}]);
  let count=seq.length;
  for(let row=0;;row++){
    let grown=false;
    for(let i=1;i<cols.length;i++){
      const current=cols[i][row];if(!current)continue;
      let j=row===0?i-1:current.leg_target[0];
      while(j>=0){
        const other=cols[j][row];
        if(other && other.text<current.text){
          if(++count>limits.maxNodes)throw Error('节点过多，请分段绘制');
          cols[i].push({text:current.text-other.text,leg_target:[j,row]});
          grown=true;break;
        }
        if(row && !other)break;
        j=row===0?j-1:other.leg_target[0];
      }
    }
    if(!grown||parentsOnly)return cols;
  }
}

export function drawSequence(id,input){
  if(!supported.has(id))throw Error('可绘制 -1-Y、0-Y、Y、ω-Y、T-1Y 或 BMS');
  const expr=typeof input==='string'?readExpr(id,input):input;
  if(!expr?.length || expr[0]===Infinity || expr[0]?.[0]===Infinity)throw Error('请指定有限非空表达式');
  if(expr.length>limits.maxNodes)throw Error('图面过大，请分段绘制');
  if(id==='0y'||id==='bm4'){
    const {shape}=def(id).mountain_view(expr);
    return drawRows(shape,expr,id==='0y'?'0-Y 山脉图':'BMS 山脉图');
  }
  if(id==='t--1y'){
    const cols=expr.map(t=>[{text:format(id,[t])}]);
    for(let i=1;i<expr.length;i++){
      let j=i-1;
      while(j>=0&&def(id).compare(expr[j],expr[i])>=0)j--;
      if(j>=0)cols[i].push({text:'↑',leg_target:[j,0]});
    }
    return drawRows(cols,expr,'T-1Y 父项图');
  }
  if(expr[0]!==1||!expr.every(x=>Number.isSafeInteger(x)&&x>0))throw Error('请输入从 1 开始的正整数列');
  if(id==='omega-y')return layout(omegaY_diagram(expr,{limits}),expr,'ω-Y 山脉图');
  return drawRows(differences(expr,id==='-1y'),expr,id==='-1y'?'-1-Y 父项差分图':'Y 山脉图');
}

export function previewDiagram(id,expr){
  if(!supported.has(id)||!expr?.length||expr[0]===Infinity||expr[0]?.[0]===Infinity)return null;
  try{return drawSequence(id,expr)}catch{return null}
}
