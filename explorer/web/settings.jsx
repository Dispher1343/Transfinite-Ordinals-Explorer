import React,{useEffect,useRef,useState} from 'react';
import {comparisonText,custom} from '../domain/notations.js';
import {registerCustom} from './storage.js';
import {names} from '../domain/catalog.js';
import {storageKey} from '../domain/codec.js';
import {treeCSV,fromCSV} from '../domain/csv.js';

// Only recognize math scripts, never insert raw HTML into a workspace.
export function Comparison({row,expr}){
  return <code><MathText text={comparisonText(row,expr,true)}/></code>;
}
export function MathText({text}){
  const tokens=String(text).split(/(<\/?(?:sub|sup)>)/g);
  let i=0;
  function group(){
    const children=[];
    while(i<tokens.length){
      const text=tokens[i++];
      if(text==='</sub>'||text==='</sup>')break;
      if(text==='<sub>'||text==='<sup>')children.push(React.createElement(text.slice(1,-1),{key:i},group()));
      else children.push(text);
    }
    return children;
  }
  return <>{group()}</>;
}

export function Panel({title,close,children}){
  const dialog=useRef();
  useEffect(()=>{const el=dialog.current;el.showModal();return ()=>el.close()},[]);
  return <dialog ref={dialog} aria-label={title} onCancel={close} onClick={e=>{if(e.target===dialog.current)close()}}>
    <div className="panel"><h2>{title}<button aria-label="关闭设置" onClick={close}>×</button></h2>{children}
    <div className="panelBottom"><button className="primary" onClick={close}>完成</button></div></div>
  </dialog>;
}

export function CSVTools({row,insert,close}){
  const input=useRef();const [error,setError]=useState('');
  function download(){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([treeCSV(row)],{type:'text/csv;charset=utf-8'}));
    a.download=(names[row.id]??row.id)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
  async function upload(e){
    const f=e.target.files[0];if(!f)return;e.target.value='';
    try{const next=fromCSV(row.id,await f.text());insert(next);close()}catch(err){setError(err.message)}
  }
  return <div className="setting"><strong>导入与导出</strong>
    <div className="choices"><button onClick={download}>导出 CSV</button><button onClick={()=>input.current.click()}>导入 CSV 到新树…</button></div>
    <input hidden type="file" accept=".csv,text/csv" onChange={upload} ref={input}/>
    <small>CSV 保存原式和注释，导入后按降序排列。保留树层级和展开进度请用顶部的工作区导出。</small>
    {error&&<div className="error">{error}</div>}</div>;
}

const key=storageKey+'/appearance';
export function useAppearance(){
  const [prefs,set]=useState(()=>{
    const defaults={theme:'dark',size:16,wrap:false};
    try{
      const saved=JSON.parse(localStorage.getItem(key));
      // Old previews automatically persisted wrap:true before the user chose a mode.
      return {...defaults,...saved,wrap:saved?.lineMode==='wrap'};
    }catch{return defaults}
  });
  useEffect(()=>{
    document.body.dataset.theme=prefs.theme;
    document.body.dataset.wrap=String(prefs.wrap);
    document.body.style.setProperty('--size',prefs.size+'px');
    try{localStorage.setItem(key,JSON.stringify({...prefs,lineMode:prefs.wrap?'wrap':'scroll'}))}catch{}
  },[prefs]);
  return [prefs,p=>set(old=>({...old,...p}))];
}

export function MainSettings({prefs,change,close,create}){
  const [text,edit]=useState(''),[message,say]=useState('');
  const file=useRef();
  function add(){
    try{const id=registerCustom(text);edit('');say('已注册 '+id)}catch(e){say(e.message)}
  }
  return <Panel title="主设置" close={close}>
    <div className="setting"><strong>主题</strong><div className="choices">{[['dark','Dark'],['light','Light'],['paper','Paper'],['sol-light','Sol. Light'],['sol-dark','Sol. Dark']].map(([id,label])=><button key={id} aria-pressed={prefs.theme===id} onClick={()=>change({theme:id})}>{label}</button>)}</div></div>
    <div className="setting"><strong>树内字号</strong><div className="choices"><button aria-label="减小字号" disabled={prefs.size<=12} onClick={()=>change({size:prefs.size-1})}>−</button>{prefs.size} px<button aria-label="增大字号" disabled={prefs.size>=28} onClick={()=>change({size:prefs.size+1})}>+</button></div>
    <strong>长表达式</strong><div className="choices"><button aria-pressed={prefs.wrap} onClick={()=>change({wrap:true})}>换行</button><button aria-pressed={!prefs.wrap} onClick={()=>change({wrap:false})}>整树横向滚动</button></div></div>
    <div className="setting"><strong>自定义记号</strong>
      {custom.size>0&&<div className="choices">{[...custom.keys()].map(id=><button key={id} onClick={()=>{create(id);close()}}>新建 {id} 树</button>)}</div>}
      <small>仅注册你信任的自包含 JS。注册会在当前页面运行代码，保存到本机并在下次打开时重新加载。</small>
      <textarea aria-label="自定义记号源码" placeholder="粘贴 NE 记号定义，含 id、display、FS、init 等" value={text} onChange={e=>edit(e.target.value)}/>
      <input type="file" hidden accept=".js,.mjs" ref={file} onChange={async e=>{const f=e.target.files[0];e.target.value='';if(f)edit(await f.text())}}/>
      <div className="choices"><button onClick={()=>file.current.click()}>读取 .js…</button><button disabled={!text.trim()} onClick={add}>运行并注册</button></div>
      {message&&<span role="status">{message}</span>}
    </div>
  </Panel>;
}
