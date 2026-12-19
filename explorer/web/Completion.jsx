import React,{useLayoutEffect,useRef,useState} from 'react';
import {catalogEntries,normalizeName,typesetPhi} from '../domain/catalog.js';

const commands=[
  ['draw','山脉图','draw '],['互译','多记号互译','互译 '],['list','记号列表','list'],
  ['help','操作说明','help'],['tree','展开树','tree ']
];
const drawingIds=new Set(['bm4','0y','-1y','y-seq','omega-y','t--1y']);

function suggest(text){
  const prefix=text.match(/^\s*(tree|draw|互译|\/?convert|\/?translate)\s+/i);
  const lead=prefix?.[0]??'';
  const query=normalizeName(text.slice(lead.length));
  if(/\s$/.test(text.slice(lead.length)) || query.length>96)return [];
  const found=[];
  for(const item of catalogEntries()){
    if(item.hidden && !query)continue;
    if(prefix?.[1].toLowerCase()==='draw'&&!drawingIds.has(item.id))continue;
    const forms=[...new Set([item.input,...item.aliases,item.title])];
    const match=forms.find(s=>normalizeName(s)===query)??forms.find(s=>normalizeName(s).startsWith(query));
    if(!match)continue;
    const label=typesetPhi(item.input);
    const hint=match===item.input?item.path.at(-1):typesetPhi(match);
    found.push({label,hint,insert:lead+label+' ',rank:normalizeName(match)===query?0:match===item.input?1:2});
  }
  if(!prefix && query){
    for(const [label,hint,insert] of commands){
      const keys=label==='互译'?['互译','convert','translate']:[label];
      if(keys.some(k=>k.startsWith(query.replace(/^\//,''))))found.push({label,hint,insert,rank:keys.includes(query)?0:2});
    }
  }
  return found.sort((a,b)=>a.rank-b.rank);
}

export function useCompletion(row,patch){
  const input=useRef(null),panel=useRef(null);
  const [open,setOpen]=useState(false),[index,setIndex]=useState(-1);
  const id='choices-'+row.key;
  const items=open && !row.fold && (!row.text||row.draft!==row.text)?suggest(row.draft):[];
  const visible=items.length>0;
  function show(){setIndex(-1);setOpen(true)}
  function hide(){setOpen(false);setIndex(-1)}
  function accept(i){
    const item=items[i];if(!item)return;
    patch({draft:item.insert,fold:false});
    input.current?.focus({preventScroll:true});hide();
    requestAnimationFrame(()=>{const el=input.current;if(el)el.setSelectionRange(el.value.length,el.value.length)});
  }
  useLayoutEffect(()=>{
    if(!visible)return;
    const list=panel.current;
    if(index<0)list.scrollTop=0;
    else list.children[index]?.scrollIntoView({block:'nearest'});
    if(index<0 && list.getBoundingClientRect().bottom>innerHeight)list.scrollIntoView({block:'nearest'});
  },[visible,index,row.draft]);
  function consume(e){
    if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return false;
    if(visible && ['ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();
      const delta=e.key==='ArrowDown'?1:-1;
      setIndex(index<0?(delta===1?0:items.length-1):(index+delta+items.length)%items.length);
      return true;
    }
    if(visible && (e.key==='Tab'||(e.key==='Enter'&&index>=0))){
      e.preventDefault();accept(Math.max(0,index));return true;
    }
    if(visible && e.key==='Escape'){e.preventDefault();hide();return true}
    if(e.key==='Enter'||e.key==='Escape')hide();
    return false;
  }
  return {consume,props:{ref:input,role:'combobox',autoComplete:'off','aria-autocomplete':'list',
    'aria-expanded':visible,'aria-controls':visible?id:undefined,
    'aria-activedescendant':visible&&index>=0?id+'-'+index:undefined,
    onFocus:show,onClick:show,onBlur:hide,onCompositionStart:hide,onCompositionEnd:show,
    onChange:e=>{patch({draft:e.target.value,fold:false});if(!e.nativeEvent.isComposing)show()}
  },menu:visible&&<div className="suggestions">
    <div className="suggestTitle">候选 · {items.length}<small>↑↓ 选择　Tab 补全　Esc 收起</small></div>
    <div ref={panel} id={id} role="listbox" aria-label="输入候选">
      {items.map(({label,hint},i)=><div key={label+i} id={id+'-'+i} role="option" aria-selected={index===i}
        onMouseDown={e=>e.preventDefault()} onClick={()=>accept(i)}>
        <b>{label}</b><small>{hint}</small>
      </div>)}
    </div>
  </div>};
}
