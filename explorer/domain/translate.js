import {parse,names} from './catalog.js';
import {format,readExpr,comparisonsFor,comparisonText} from './notations.js';
import {convert} from './translators/ebo.js';
import {print} from './translators/index.js';

function veblenLabel(value){
  const match=/^𝜑\(([12]),(.+)\)$/u.exec(value);
  if(!match)return value;
  let depth=0;
  for(const ch of match[2]){
    if(ch==='(')depth++;
    if(ch===')')depth--;
    if(depth<0||(!depth&&ch===','))return value;
  }
  return (match[1]==='1'?'ε':'ζ')+'<sub>'+match[2]+'</sub>';
}

export const defaultTargets=['Veblen','BOCF','BMS','0-Y'];
export const moreTargets=['MOCF','NOCF','Tri BMS','PSS-Hydra','HPrSS','LPrSS','Y','HSS','SSS','T-1Y'];
export function translate(input,extras=[]){
  const targets=[...defaultTargets,...moreTargets.filter(label=>extras.includes(label))];
  if(!input.trim())return null;
  const {id,tail}=parse(input);
  if(!tail||id==='draw')throw Error('请输入要转换的表达式');
  const expr=readExpr(id,tail);
  const results=[];
  const seen=new Set();
  function put(label,value){
    if(!value||value==='—'||/^(无法转换|超出转换范围)$/.test(value)||seen.has(label))return;
    if(label==='Veblen')value=veblenLabel(value);
    if(label==='PSS-Hydra')value=value.replace(/ψ<sup>H<\/sup><sub>(\d+)<\/sub>/g,'p$1').replace(/(p\d+)\(0\)/g,'$1');
    if(label==='BMS'||label==='Tri BMS')value=value.replace(/\(([0-9,]+)\)/g,(_,col)=>'('+col.replace(/(?:,0)+$/,'')+')');
    seen.add(label);results.push({label,value});
  }
  if(id==='bm4'){
    for(const [mode,label] of [['b','BOCF'],['m','MOCF'],['ph','Veblen'],['yy','0-Y']]){
      if(!targets.includes(label))continue;
      try{
        const out=convert('bms',format(id,expr),mode,true);
        put(label,print(mode,out,true));
      }catch{/* No representation in this system. */}
    }
    if(targets.includes('Tri BMS'))put('Tri BMS',format(id,expr,'tri BMS',true));
  }
  for(const [compare,op] of Object.entries(comparisonsFor(id))){
    if(['standard','normal','rank','cnf-normalized'].includes(compare))continue;
    const label=compare==='bocf'?'BOCF':compare==='ebo-ph'?'Veblen':op.label;
    if(targets.includes(label)&&!seen.has(label))put(label,comparisonText({id,compare},expr,true));
  }
  const source=names[id]||id;
  const label=({'veblen-phi':'Veblen','bocf-ebo':'BOCF','mocf-ebo':'MOCF','nocf-ebo':'NOCF'})[id]??source;
  if(targets.includes(label))put(label,format(id,expr,'',true));
  const ordered=targets.map(key=>results.find(r=>r.label===key)).filter(Boolean);
  if(!ordered.length)throw Error('所选记号无可用结果，请更换目标或检查表达式');
  return {source,results:ordered};
}
