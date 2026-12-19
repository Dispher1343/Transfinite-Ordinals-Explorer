import {def,format,readExpr} from './notations.js';
import {names} from './catalog.js';
import {line} from './workspace.js';
import {flatten} from './session.js';
import {create_node} from '../../core/ne/tree.js';
export function treeCSV(row){
  const quote=s=>'"'+String(s).replaceAll('"','""')+'"';
  return '\uFEFF表达式,注释\r\n'+flatten(row.root).map(({n})=>[format(row.id,n.expr),n.note||''].map(quote).join(',')).join('\r\n');
}

// V2 tables describe an ordered list of expressions, not a serialized NE tree.
export function fromCSV(id,text){
  const data=[];
  let fields=[],quoted=false,cell='';
  const source=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')+'\n';
  for(let i=0;i<source.length;i++){
    const ch=source[i];
    if(ch==='"'){
      if(quoted && source[i+1]==='"'){cell+='"';i++}
      else quoted=!quoted;
    }else if(!quoted && (ch===','||ch==='\n')){
      fields.push(cell);cell='';
      if(ch==='\n'){if(fields.some(x=>x.trim()))data.push(fields);fields=[]}
    }else cell+=ch;
  }
  if(quoted)throw Error('CSV 引号未闭合');
  if(/^(表达式|序数|expression|ordinal)$/i.test(data[0]?.[0]?.trim()))data.shift();
  if(!data.length)throw Error('没有可导入的表达式');
  const row=line(names[id]??id), d=def(id);
  const entries=data.map(([expr,note='',...other],i)=>{
    try{
      if(other.length)throw Error('需要两列：表达式、注释。含逗号的表达式请加双引号');
      return {expr:readExpr(id,expr.trim()),note};
    }catch(e){throw Error(`第 ${i+1} 条：${e.message}`)}
  }).sort((a,b)=>d.compare(b.expr,a.expr));
  row.root.children=entries.map(({expr,note},i)=>{
    if(i && !(d.compare(entries[i-1].expr,expr)>0))throw Error('有重复表达式，请先合并对应注释');
    return Object.assign(create_node(expr,row.root,i),{note});
  });
  return row;
}
