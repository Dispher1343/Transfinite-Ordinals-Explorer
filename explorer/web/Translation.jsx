import React,{useMemo} from 'react';
import {translate,moreTargets} from '../domain/translate.js';
import {MathText} from './settings.jsx';

function plain(value){
  return value.replaceAll('<sup>','^(').replaceAll('</sup>',')').replaceAll('<sub>','_(').replaceAll('</sub>',')');
}
async function copy(value,notice){
  try{await navigator.clipboard.writeText(plain(value));notice('已复制表达式')}
  catch{notice('请选中表达式，手动复制')}
}
export function Translation({input,notice}){
  const [extra,setExtra]=React.useState(()=>{
    try{const saved=JSON.parse(localStorage.getItem('toe.translation.extra'));return moreTargets.filter(k=>saved?.includes(k))}catch{return []}
  });
  function toggle(label){
    const next=extra.includes(label)?extra.filter(k=>k!==label):[...extra,label];
    setExtra(next);try{localStorage.setItem('toe.translation.extra',JSON.stringify(next))}catch{}
  }
  const result=useMemo(()=>{
    try{return translate(input,extra)}catch(e){return {error:e.message}}
  },[input,extra]);
  return <div className="translation" aria-label="互译结果">
    {!result?<small>示例：互译 0 11 21 3 21 11</small>:result.error?<div className="error">{result.error}</div>:
    <dl>{result.results.map(({label,value})=><div className="equivalent" key={label}>
        <dt>{label}</dt><dd><MathText text={value}/></dd>
        <button type="button" title={'复制 '+label} aria-label={'复制 '+label} onClick={()=>copy(value,notice)}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V3H4v13h2"/></svg>
        </button>
      </div>)}</dl>}
    <details className="targets"><summary>更多目标 {extra.length?'· '+extra.length:''}</summary><div>
      {moreTargets.map(label=><label key={label}><input type="checkbox" checked={extra.includes(label)} onChange={()=>toggle(label)}/>{label}</label>)}
    </div></details>
  </div>;
}
