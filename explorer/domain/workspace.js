import {parse,isList,translationInput} from './catalog.js';
import {CNF_COMPARE_VIEW} from '../../core/cnfCompare.js';
import {createSession,step} from './session.js';
import {drawSequence} from './mountains.js';
export const uid = () => crypto.randomUUID();

export function diagram(text) {
  const src=text.trim().replace(/^draw\s+/i,'');
  if(!/^\d/.test(src)||/^0-?y\s/i.test(src)){
    const {id,tail}=parse(src);
    return drawSequence(id,tail);
  }
  const {id,tail} = parse(text);
  if (id !== 'draw' || !/^\d+(?:\s*,\s*\d+)*$/.test(tail)) throw Error('例如 draw 1,3,4,3');
  const seq = tail.split(',').map(Number);
  if (seq[0]!==1 || !seq.every(x=>Number.isSafeInteger(x)&&x>0)) throw Error('请用 1 开头，各项需为可精确表示的正整数');
  // Vertical coordinates store coefficients starting at ω^0. Include ω^64 itself.
  // Rendering costs are bounded separately from the ordinal height.
  const data = drawSequence('omega-y',seq);
  if (!data) throw Error('无法绘制这个序列');
  return {...data,seq};
}

export function line(text='',steps=0) {
  const row={key:uid(),text,draft:text,id:'empty',compare:'',view:'',fold:false};
  if (!text) return row;
  if(translationInput(text)!==undefined)return {...row,id:'translate'};
  if (isList(text)) return {...row,id:'catalog'};
  const {id,tail}=parse(text);
  row.id=id;
  if(id==='cnf')row.compare=CNF_COMPARE_VIEW;
  if (id==='draw') {diagram(text);return row}
  const root=row.root=createSession(id,tail);
  for (let i=0;i<steps;i++) step(row,root.children[0]);
  return row;
}

export function examples() {
  const a=line('BMS',3);
  step(a,a.root.children[0].children[0]);
  a.compare='bocf';
  const p=line('PrSS',3),y=line('-1-Y',3);
  y.fold=true;
  return [a,line('draw 1,3,4,3'),p,y];
}


export function insertAfter(rows,key,row){
  const pos=rows.findIndex(r=>r.key===key);
  if(pos<0)return [...rows,row];
  return [...rows.slice(0,pos+1),row,...rows.slice(pos+1)];
}
