import React,{useState,useRef,useEffect} from 'react';
import {names,typesetPhi} from '../domain/catalog.js';
import {def,format,comparisonsFor} from '../domain/notations.js';
import {flatten,can,expand,inspectNode,locate} from '../domain/session.js';
import {Icon} from './controls.jsx';
import {previewDiagram} from '../domain/mountains.js';
import {Mountain} from './Drawing.jsx';
import {Panel,CSVTools,Comparison,MathText} from './settings.jsx';
// NE prepends children and may use negative indices. Determine branches from
// sibling identity, never an absolute index or the next visible row.
function branchPrefix(node){
  const last=n=>n.parent.children.at(-1)===n;
  const parts=[last(node)?'└─':'├─'];
  for(let p=node.parent;p?.parent;p=p.parent){
    parts.push(last(p)?'  ':'│ ');
  }
  return parts.reverse().join('');
}

export function Tree({row,patch,notice,insert}){
  const [settings,configure]=useState(false);
  const [target,seek]=useState(''),[sel,select]=useState(null),[tip,show]=useState(null);
  const timer=useRef(),box=useRef(),gesture=useRef(null);
  function startTouch(e,n){
    gesture.current=null;
    if(e.pointerType!=='touch')return;
    const pos={x:e.clientX,y:e.clientY,held:false};
    gesture.current=pos;
    hide();
    const el=e.currentTarget;
    timer.current=setTimeout(()=>{pos.held=true;hover(el,n,0)},470);
  }
  function moveTouch(e){
    const pos=gesture.current;
    if(pos && Math.hypot(e.clientX-pos.x,e.clientY-pos.y)>10)hide();
  }
  function hide(){clearTimeout(timer.current);show(null)}
  useEffect(()=>{hide();return ()=>clearTimeout(timer.current)},[row.root,row.view]);
  function hover(el,n,delay=340){
    hide();const rect=el.getBoundingClientRect();
    timer.current=setTimeout(()=>{try{show({...inspectNode(row,n),x:Math.max(8,Math.min(rect.right+14,innerWidth-304)),y:Math.max(8,Math.min(rect.top,innerHeight-280))})}catch(e){notice(e.message)}},delay);
  }
  const pendingFocus=useRef(null);
  React.useLayoutEffect(()=>{
    const pending=pendingFocus.current;
    if(!pending)return;
    pendingFocus.current=null;
    const item=box.current.querySelector('.selected');
    const field=item?.querySelector(pending.selector);
    field?.focus({preventScroll:true});
    if(field && pending.range)field.setSelectionRange(...pending.range);
    item?.scrollIntoView({block:'nearest',inline:'nearest'});
  },[row.root]);
  function act(run,focus={selector:'.note'}){
    hide();
    try{
      const {copy,node}=run();
      pendingFocus.current=focus;
      patch(copy);select(node);
    }catch(e){notice(e.message)}
  }
  function onTreeKey(e,n,able){
    if(e.nativeEvent.isComposing || e.keyCode===229 || e.altKey || e.metaKey || e.shiftKey)return;
    if(e.ctrlKey){
      if(e.key.toLowerCase()==='h' && n.children.length){
        e.preventDefault();hide();n.fold=!n.fold;patch({});
      }
      return;
    }
    const field=e.currentTarget;
    const note=field.classList.contains('note');
    const selector=note?'.note':'.expression';
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      e.preventDefault();hide();
      const fields=Array.from(document.querySelectorAll('.sheet .node '+selector));
      const next=fields[fields.indexOf(field)+(e.key==='ArrowUp'?-1:1)];
      if(next){next.focus({preventScroll:true});next.closest('.node').scrollIntoView({block:'nearest',inline:'nearest'})}
    }else if(e.key==='Enter'){
      e.preventDefault();
      if(!able){notice('当前没有可插入的项');return}
      act(()=>expand(row,n),{selector,range:note?[field.selectionStart,field.selectionEnd]:null});
    }else if(e.key==='Escape'){
      e.preventDefault();hide();box.current.closest('section').querySelector('.command').focus();
    }
  }
  const views=Object.keys(def(row.id).display_equiv||{});
  const preview=React.useMemo(()=>tip?previewDiagram(row.id,tip.exprForDiagram):null,[tip,row.id]);
  const comparisons=comparisonsFor(row.id);
  const print=x=>format(row.id,x,row.view);
  const math=x=><MathText text={format(row.id,x,row.view,true)}/>;
  return <div ref={box} onPointerDownCapture={()=>{if(tip)hide()}} onKeyDown={e=>{if(e.key==='Escape')hide()}}>
    <div className="tools treeTools">
    {views.length>0&&<label>显示<select value={row.view} onChange={e=>patch({view:e.target.value})}>
      <option value="">{views.includes('raw')?'简式':views.includes('legacy')?'序列（1 基）':'原式'}</option>
      {views.map(k=><option key={k} value={k}>{k==='legacy'?'零基序列':k==='raw'?'原始 ψ 式':k==='simple'?'简写':k}</option>)}
    </select></label>}
    {Object.keys(comparisons).length>0&&<label>对比<select aria-label="对比" value={row.compare} onChange={e=>patch({compare:e.target.value})}>
      <option value="">关闭</option>
      {Object.entries(comparisons).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
    </select></label>}
    <button className="treeSettings" onClick={()=>configure(true)}>⚙ 树设置</button>
    <form onSubmit={e=>{e.preventDefault();if(target.trim()) act(()=>locate(row,target))}}><Icon i="jump" size={15}/><input aria-label="跳转目标" placeholder="跳转到表达式" value={target} onChange={e=>seek(e.target.value)}/><button>跳转</button></form></div>
    {settings&&<Panel close={()=>configure(false)} title={'树设置 · '+(typesetPhi(names[row.id]??row.id))}>
      <CSVTools row={row} insert={insert} close={()=>configure(false)}/>
    </Panel>}
    <div className="grid" onScroll={hide}>
      {flatten(row.root,true).map(({n})=>{
        const able=can(row,n);
        return <div key={n.path} className={'node '+(sel?.path===n.path?'selected':'')} onClick={()=>select(n)}>
          <span aria-hidden="true" className="treeBranch">{branchPrefix(n)}</span>
            <button className="expression" onFocus={()=>select(n)} onKeyDown={e=>onTreeKey(e,n,able)} onPointerDown={e=>startTouch(e,n)} onPointerMove={moveTouch} onPointerCancel={hide} onPointerUp={()=>{if(!gesture.current?.held)clearTimeout(timer.current)}} onPointerEnter={e=>{if(e.pointerType==='mouse')hover(e.currentTarget,n)}} onPointerLeave={e=>{if(e.pointerType==='mouse')hide()}} onContextMenu={e=>{if(gesture.current?.held)e.preventDefault()}} onClick={e=>{if(gesture.current?.held){gesture.current=null;e.stopPropagation();return}if(able){e.stopPropagation();act(()=>expand(row,n),{selector:'.expression'})}}}>{math(n.expr)}</button>
          {row.compare&&<Comparison row={row} expr={n.expr}/>}
          <span className="nodeButtons">
            {able&&<button title="单步展开" aria-label={'展开 '+print(n.expr)} onClick={e=>{e.stopPropagation();act(()=>expand(row,n))}}>[+]</button>}
            {!!n.children.length&&<button aria-label={n.fold?'显示子项':'折叠子项'} title={n.fold?'显示子项':'折叠子项'} onClick={()=>{n.fold=!n.fold;patch({})}}>{n.fold?'[▸]':'[−]'}</button>}
            <button title="写注释" aria-label="编辑注释" onClick={e=>e.currentTarget.closest('.node').querySelector('.note').focus()}>[✎]</button>
          </span>
          <input aria-label={'注释 '+print(n.expr)} className="note" placeholder="写注释…" value={n.note||''} onFocus={()=>select(n)} onKeyDown={e=>onTreeKey(e,n,able)} onChange={e=>{n.note=e.target.value;patch({})}}/>
        </div>})}
    </div>
    {tip&&<aside className="nodePreview" style={{left:Math.min(tip.x,Math.max(4,innerWidth-404)),top:Math.min(tip.y,Math.max(4,innerHeight-(preview?490:280)))}}>
      <strong>{tip.limit?'基本列 · 前 5 项':tip.values.length?'前驱':'无前驱'}</strong>
      {tip.values.map((x,i)=><div key={i}><small>[{i}]</small>{math(x)}</div>)}
      <footer>下次展开　{tip.next!==undefined?math(tip.next):'无可插入项'}</footer>
      {preview&&<figure><figcaption>{preview.title}</figcaption><Mountain data={preview} zoom={Math.min(1.25,(Math.min(innerWidth-56,350))/preview.width,190/preview.height)}/></figure>}
    </aside>}
  </div>
}
