import '../../notation/ne/categories.js';
import '../../notation/ne/BM.js';
import '../../notation/ne/PrSS.js';
import '../../notation/ne/minus1_Y.js';
import '../../notation/ne/Y.js';
import '../../notation/ne/omegaY.js';
import '../../notation/ne/classic_Primitive.js';
import '../../notation/ne/BOCF_EBO.js';
import '../../notation/ne/Veblen.js';
import '../../notation/ne/CNF.js';
import '../../notation/ne/BTBM.js';
import '../../notation/ne/T_minus1_Y.js';
import './sudden.js';
import '../../notation/ne/MOCF_EBO.js';
import '../../notation/ne/NOCF_EBO.js';
import {primitiveView,prssCNF} from './sequenceDisplay.js';
import {catalogEntries} from './catalog.js';
import {normalizePrSS} from './prssNormal.js';
import {normalizeVeblen} from './veblenNormal.js';
import {translationOptions,print} from './translators/index.js';
import {ocfSpelling,asVeblen} from './translators/ebo.js';
import {matrixInput,symbols} from './shortcuts.js';
import {parseOCF} from './ocfInput.js';
import {pssHydra} from './pssHydra.js';
import {CNF_COMPARE_VIEW,formatCnfComparison} from '../../core/cnfCompare.js';
import {Translator_BM_BOCF,LIMIT as bocfLimit} from '../../notation/ne/BM-BOCF.js';
import {get_notation} from '../../core/ne/registry.js';
import {add_user_notation,normalize_source} from '../../core/ne/userNotations.js';
import {checkCustomId,addCustomEntry,canonicalPhi,typesetPhi} from './catalog.js';
const bt=get_notation('btbm');
// BTBMS uses a scalar Limit and finite matrices. Explicitly order the sentinel on both sides.
const btbms={...bt,compare(a,b){
  if(a===Infinity||b===Infinity)return Number(a===Infinity)-Number(b===Infinity);
  return bt.compare(a,b);
}};
const ty=get_notation('t--1y');
const transfiniteY={...ty,compare(a,b){
  if(a[0]===Infinity||b[0]===Infinity)return Number(a[0]===Infinity)-Number(b[0]===Infinity);
  return ty.compare(a,b);
}};
const adapters=new Map([['pss-hydra',pssHydra],['btbm',btbms],['t--1y',transfiniteY]]);
// In the classic registry the entry named LPrSS is the two-column Hydra.
// Keep it accessible for archived trees but never use its order or FS for sequences.
const hydra=get_notation('LPrSS');
adapters.set('LPrSS-Hydra',{...hydra,id:'LPrSS-Hydra'});
const lprss=get_notation('w3z-LPrSS');
const hprss=get_notation('HPrSS');
adapters.set('HPrSS',{...hprss,display:primitiveView(hprss.display),display_equiv:{legacy:hprss.display}});
adapters.set('LPrSS',{
  ...lprss,id:'LPrSS',name:'LPrSS',simple_name:'LPrSS',
  display:primitiveView(lprss.display),display_equiv:{legacy:lprss.display},
  // The classic adapter uses a finite example as its root and cannot infer
  // the predecessor of a sequence. Use the w3z limit family and remove a
  // single terminal zero for successors (a terminal 1 in the user's notation).
  init:()=>[[Infinity],[]],
  is_limit:a=>a.length>0 && a.at(-1)!==0,
  compare(a,b){
    if(a[0]===Infinity||b[0]===Infinity)return Number(a[0]===Infinity)-Number(b[0]===Infinity);
    return lprss.compare(a,b);
  },
  FS(a,i){
    if(a[0]===Infinity)return [0,i+1];
    if(!a.length||a.at(-1)===0)return a.slice(0,-1);
    const next=lprss.FS(a,i);
    if(!next?.every(Number.isSafeInteger))throw Error('LPrSS 展开结果超出整数范围');
    return next;
  }
});
const ocfModes={'bocf-ebo':'b','mocf-ebo':'m','nocf-ebo':'n'};
for(const [id,mode] of Object.entries(ocfModes)){
  const d=get_notation(id),cache=new WeakMap();
  function compact(expr,html){
    if(expr[0]===Infinity)return 'Limit';
    if(!cache.has(expr)){
      const raw=d.display.plain(expr);
      let text;
      try{text=ocfSpelling(mode,raw,true)}catch{text=null}
      cache.set(expr,text);
    }
    const value=cache.get(expr);
    return value==null?(html?d.display.html(expr):d.display.plain(expr)):print(mode,value,html);
  }
  adapters.set(id,{...d,display:{...d.display,plain:e=>compact(e,false),html:e=>compact(e,true)},display_equiv:{raw:d.display}});
}
export const def=id=>adapters.get(id)??get_notation(id);
export const custom=new Map();
export function registerCustom(text){
  const src=normalize_source(text);
  if(!src.ok)throw Error(src.error);
  const id=src.id;
  checkCustomId(id);
  const result=add_user_notation(src.source,{id},false);
  if(!result.ok)throw Error(result.error);
  addCustomEntry(id,def(id));custom.set(id,text);
  return id;
}

// Only explicitly supported translations and normal forms belong here.
const comparisons = {
  prss:{cnf:{label:'康托式',render:prssCNF},normal:{label:'PrSS 标准式',render:expr=>format('prss',normalizePrSS(expr))}},
  'veblen-phi':{normal:{label:'BHO𝜑 标准式',render:(expr,typeset)=>format('veblen-phi',normalizeVeblen(expr),'',typeset)}},
  cnf:{[CNF_COMPARE_VIEW]:{label:'康托标准式',render(expr,typeset){
    const d=def('cnf');
    if(d.keepFormula?.(expr))return '保留大数公式';
    const html=formatCnfComparison(d,expr);
    return typeset?html:plainMath(html);
  }}},
  'pss-hydra':{bms:{label:'双行 BMS',render:expr=>expr[0]?.[0]===Infinity?'超出转换范围':format('bm4',expr)}},
  bm4: {
    bocf: {
      label: 'BOCF 标准式',
      render(expr,typeset) {
        if (def('bm4').compare(expr,bocfLimit)>0) return '超出转换范围';
        const display=Translator_BM_BOCF.display_equiv.OCF;
        return typeset?display.html(expr):display.plain(expr);
      }
    }
  }
};
const comparisonMenu=new Map();
export function comparisonsFor(id){
  if(!comparisonMenu.has(id)){
    const local=Object.hasOwn(comparisons,id)?comparisons[id]:{};
    comparisonMenu.set(id,Object.freeze({...local,...translationOptions(id)}));
  }
  return comparisonMenu.get(id);
}
export function comparisonText(row,expr,typeset=false) {
  const options=comparisonsFor(row.id);
  if(row.compare && (expr===Infinity || expr?.[0]===Infinity || expr?.[0]?.[0]===Infinity)){
    const value=catalogEntries().find(e=>e.id===row.id)?.limit;
    if(value)return '极限：'+value;
  }
  if (!Object.hasOwn(options,row.compare)) return '';
  try { return options[row.compare].render(expr,typeset); }
  catch { return '无法转换'; }
}

export function readExpr(id,text) {
  if(custom.has(id)){
    const d=def(id),parse=d.display.from_display??d.parse;
    if(!parse)throw Error('此记号只支持用初始值建树');
    return parse(text);
  }
  if(id==='0y' && /^1,\s*[ωw]$/.test(text))return def(id).init()[0];
  if (/^limit$/i.test(text)) return def(id).init()[0];
  if (/^∅$/.test(text)) return [];
  if(text.length>8192)throw Error('表达式过长');
  if(!['bm4','prss','-1y'].includes(id)){
    const d=def(id);
    if(id==='cnf')text=symbols(text).replace(/ε₀/g,'ε_0');
    if(id==='veblen-phi'){
      text=symbols(text);
      if(/[εζ^]/.test(text))text=asVeblen(text);
    }
    if(Object.hasOwn(ocfModes,id)){
      const native=s=>id==='bocf-ebo'?parseBocf(s):parseOCF(id,s);
      const s=symbols(text);
      try{return native(s)}catch(error){
        if(id==='bocf-ebo' && /^[ψ\[\]()0+·*\d\s]+$/.test(s) && s.includes('ψ') && !/[(\[]\s*[1-9]/.test(s))throw error;
        return native(ocfSpelling(ocfModes[id],s));
      }
    }
    if(id==='t--1y' && (text.match(/\d+/g)||[]).reduce((total,x)=>total+Number(x),0)>4096)throw Error('T-1Y 数字展开后过长');
    const expr=d.display.from_display(text);
    if(expr==null || d.compare(expr,expr)!==0)throw Error('表达式无效');
    return expr;
  }
  if(id==='bm4')return matrixInput(text);
  if (!text || text.length>512 || !/^[\d,\s()[\]]+$/.test(text) || (text.match(/\d+/g)||[]).some(x=>Number(x)>256)) throw Error('请检查表达式（预览版单项上限 256）');
  const expr = def(id).display.from_display(text);
  if (!Array.isArray(expr) || (id!=='bm4' && !expr.every(Number.isSafeInteger))) throw Error('无法解析表达式');
  if (id==='-1y' && expr.length && (expr[0]!==1 || expr.includes(0))) throw Error('-1-Y 需要以 1 开始的正整数列');
  return expr;
}
function plainMath(html){
  return html.replaceAll('<sup>','^(').replaceAll('</sup>',')').replaceAll('<sub>','_(').replaceAll('</sub>',')');
}
export function format(id,expr,view='',typeset=false) {
  const d=def(id);
  try {
    const spec=view?d.display_equiv[view]:d.display;
    const output=String(typeset&&spec.html?spec.html(expr):spec.plain(expr)) || '∅';
    if(typeset && id==='veblen-phi')return typesetPhi(output);
    if(!typeset && id==='cnf')return plainMath(output);
    return output;
  } catch {return '—'}
}

// Invert the OCN printer's sum compression. Each item in a sum is a
// [subscript,argument] pair, followed by the rest of the sum in a linked list.
function parseBocf(text){
  const src=text.replace(/\s/g,'').replace(/psi/gi,'ψ');
  let i=0;
  function sum(depth){
    if(depth>128)throw Error('嵌套过深');
    if(src[i]==='0'){i++;return {expr:[0],size:0}}
    const parts=[];
    let size=0;
    for(;;){
      if(src[i++]!=='ψ')throw Error('请使用 ψ(0) 或 ψ[ψ(0)](0) 形式');
      let index={expr:[0],size:0};
      if(src[i]==='['){
        i++;index=sum(depth+1);
        if(src[i++]!==']')throw Error('下标缺少 ]');
      }
      if(src[i++]!=='(')throw Error('缺少 (');
      const arg=sum(depth+1);
      if(src[i++]!==')')throw Error('缺少 )');
      let count=1;
      if(src[i]==='·'||src[i]==='*'){
        i++;
        const digits=/^[1-9]\d*/.exec(src.slice(i))?.[0];
        if(!digits)throw Error('BOCF 系数必须是正整数');
        count=Number(digits);i+=digits.length;
      }
      // Bound the *expanded* expression, including repeated nested subterms.
      size+=count*(1+index.size+arg.size);
      if(size>4096 || parts.length+count>1024)throw Error('BOCF 系数展开后过长');
      const pair=[index.expr,arg.expr];
      for(let j=0;j<count;j++)parts.push(pair);
      if(src[i]!=='+')break;
      i++;
    }
    let expr=[0];
    for(let j=parts.length-1;j>=0;j--)expr=[1,parts[j],expr];
    return {expr,size};
  }
  const {expr}=sum(0);
  if(i!==src.length)throw Error('尚不支持该 BOCF 文本');
  return expr;
}
