// Adapted from the five user-supplied offline HTML calculators named in each module.
// Both primitive sequence algorithms use flat zero-based words internally.
// The user's two normalizers and EBO translator take one-based words.
import {get_notation} from '../../../core/ne/registry.js';
import {primitiveView} from '../sequenceDisplay.js';
import {pssHydra} from '../pssHydra.js';
import {convert} from './ebo.js';
import {standardBms} from './bms.js';
import {normalize as normalizeH} from './hprss.js';
import {normalize as normalizeL,fmt} from './lprss.js';
import {std} from './t1y.js';

const modes={bm4:'bms','pss-hydra':'hyd','y-seq':'y1','0y':'yy','bocf-ebo':'b','mocf-ebo':'m','nocf-ebo':'n','veblen-phi':'ph',HPrSS:'hp',LPrSS:'lp',hss:'hs',sss:'ss','t--1y':'t'};
const labels={bms:'BMS',hyd:'PSS-Hydra',y1:'Y',yy:'0-Y',b:'BOCF',m:'MOCF',n:'NOCF',ph:'BHO𝜑',hp:'HPrSS',lp:'LPrSS',hs:'HSS',ss:'SSS',t:'T-1Y'};
const sequence=a=>a.join(',')||'∅';
function lpValues(expr){return expr.map(x=>BigInt(x)+1n)}
function textFor(id,expr){
  switch(modes[id]){
    case 'hp':case 'lp':return sequence(expr.map(x=>x+1));
    case 'hs':case 'ss':return sequence(expr.map(x=>Array.isArray(x)?x[0]??0:x));
    case 'hyd':return pssHydra.display.plain(expr);
    default:return get_notation(id).display.plain(expr)||'∅';
  }
}
export function print(mode,value,typeset){
  if(value==='∅')return value;
  if(mode==='hp'||mode==='lp')return value;

  if(!typeset)return value;
  if(mode==='ph')return value.replaceAll('φ','𝜑');
  if(mode==='hyd')return value.replace(/p(\d+)/g,'ψ<sup>H</sup><sub>$1</sub>');
  const stack=[];
  return value.replace(/_(\d+)|_\{|\^\{|ω\{|\[|\]|\}/g,(symbol,digits)=>{
    if(digits)return '<sub>'+digits+'</sub>';
    if(symbol==='}'||symbol===']')return '</'+stack.pop()+'>';
    const tag=symbol==='^{'||symbol==='ω{'?'sup':'sub';
    stack.push(tag);return (symbol==='ω{'?'ω':'')+'<'+tag+'>';
  });
}
function checkSize(expr){
  const stack=[expr];let count=0;
  while(stack.length){
    const x=stack.pop();if(++count>6000)throw Error('输入过长');
    if(Array.isArray(x)){
      if(x.length>600)throw Error('序列过长');
      stack.push(...x);
    }else if(x===Infinity)throw Error('超出转换范围');
  }
}
function option(label,render){
  // Cache one encoding per source object. Notes and hover do not change expr.
  const cache=new WeakMap();
  return {label,render(expr,typeset=false){
    if(!Array.isArray(expr))return '超出转换范围';
    let values=cache.get(expr);
    if(!values){values={};cache.set(expr,values)}
    if(values[typeset]!==undefined)return values[typeset];
    try{checkSize(expr);return values[typeset]=render(expr,typeset)}
    catch(e){return values[typeset]=/超过|过长|上限|范围|有限层|仅支持|超出|嵌套/i.test(e.message)?'超出转换范围':'无法转换'}
  }};
}
function normalized(id,expr){
  if(id==='bm4'||id==='pss-hydra')return standardBms(expr);
  if(id==='LPrSS')return normalizeL(lpValues(expr)).seq;
  if(id==='HPrSS')return normalizeH(expr.map(x=>BigInt(x)+1n)).ans.map(x=>Number(x-1n));
  if(id==='t--1y')return std(structuredClone(expr));
  return expr;
}
const options=new Map();
export function translationOptions(id){
  if(!Object.hasOwn(modes,id))return {};
  if(options.has(id))return options.get(id);
  const result={},source=modes[id];
  if(['bm4','pss-hydra','LPrSS','HPrSS','t--1y'].includes(id)){
    result.standard=option(id==='bm4'?'两行 BMS 标准式':'标准式',expr=>{
      const normalizedExpr=normalized(id,expr);
      if(id==='LPrSS')return sequence(normalizedExpr);
      const d=id==='pss-hydra'?pssHydra:get_notation(id);
      const display=id==='HPrSS'?primitiveView(d.display):d.display;
      return display.plain(normalizedExpr)||'∅';
    });
  }
  if(id==='LPrSS')result.rank=option('有限指标 Veblen 赋值',(expr,typeset)=>{
    const value=fmt(normalizeL(lpValues(expr)).alpha).text;
    return typeset?print('b',value.replaceAll('φ','𝜑'),true):value;
  });
  for(const [target,label] of Object.entries(labels)){
    if(target===source||id==='bm4'&&target==='b'||id==='pss-hydra'&&target==='bms')continue;
    result['ebo-'+target]=option(label,(expr,typeset)=>{
      const value=convert(source,textFor(id,expr),target,typeset);
      return print(target,value,typeset);
    });
  }
  options.set(id,result);return result;
}
