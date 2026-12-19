import React,{useState,useRef,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {line,insertAfter} from '../domain/workspace.js';
import {encode,decode} from '../domain/codec.js';
import {boot,persist} from './storage.js';
import {Btn,Icon} from './controls.jsx';
import {Cell} from './Cell.jsx';
import {Help} from './Help.jsx';
import {MainSettings,useAppearance} from './settings.jsx';
function App(){
  const [prefs,change]=useAppearance(),[settings,configure]=useState(false);
  const [initial]=useState(boot);
  const [rows,set]=useState(initial.rows),[msg,say]=useState(''),[help,toggle]=useState(false),[saved,status]=useState(false);
  const file=useRef(),last=useRef(),clock=useRef();
  useEffect(()=>{if(initial.locked)return;try{persist(rows);status(true)}catch{status(false)}},[rows]);
  function notice(s){say(s);clearTimeout(clock.current);clock.current=setTimeout(()=>say(''),4000)}
  function add(){const r=line();set(a=>[...a,r]);requestAnimationFrame(()=>document.querySelector('section:last-of-type .command')?.focus())}
  function browse(){
    const r=rows.find(x=>x.id==='catalog' && x.draft===x.text)??line('list');
    set(a=>a.includes(r)?a.map(x=>x===r?{...r,fold:false}:x):[...a,r]);
    requestAnimationFrame(()=>document.getElementById(r.key)?.querySelector('input[type=search]')?.focus());
  }
  function download(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([encode(rows)],{type:'application/json'}));a.download='序数探索器-v3-alpha1.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
  async function load(e){const f=e.target.files[0];e.target.value='';if(!f)return;try{const imported=decode(await f.text());set(a=>[...a,...imported]);notice('已追加 '+imported.length+' 行')}catch(err){notice(err.message)}}
  return <><header><nav><div className="brand"><span>ω</span>序数探索器<em>3.0 α1</em></div><div className="actions">
    <Btn i="open" label="导入工作区 JSON" onClick={()=>file.current.click()}><span>导入</span></Btn><input hidden type="file" accept=".json" ref={file} onChange={load}/>
    <Btn i="save" label="导出工作区 JSON" onClick={download}><span>导出</span></Btn>
    <button aria-label="主设置" onClick={()=>configure(true)}>⚙ 设置</button><Btn i="help" label="操作说明" onClick={()=>toggle(!help)}/></div></nav></header>
    {settings&&<MainSettings prefs={prefs} change={change} close={()=>configure(false)} create={id=>{try{const r=line(id);set(a=>[...a,r])}catch(e){notice(e.message)}}}/>}
    <main><div className="bar"><h1>探索工作区</h1><small>{saved?'已在本机保存':'请导出备份'}</small><div className="actions">{last.current&&<Btn i="undo" label="恢复上次删除的行" onClick={()=>{const r=last.current;last.current=null;set(a=>[...a,r])}}>恢复删除</Btn>}<Btn i="catalog" label="记号列表" onClick={browse}>记号列表</Btn><Btn i="add" label="新建一行" className="primary" onClick={add}>新建行</Btn></div></div>
    {initial.issues.length>0&&<article role="alert">{initial.issues.join("；")}</article>}
    {help&&<Help close={()=>toggle(false)} run={text=>{
      try{
        const r=line(text);set(a=>[...a,r]);toggle(false);
        requestAnimationFrame(()=>document.getElementById(r.key)?.querySelector('.command')?.focus());
      }catch(err){notice(err.message)}
    }}/>}
    <div className="sheet">{rows.map((row,i)=><Cell openHelp={()=>toggle(true)} key={row.key} row={row} index={i} notice={notice} update={r=>set(a=>a.map(x=>x.key===row.key?r:x))} insert={r=>set(a=>insertAfter(a,row.key,r))} remove={()=>{last.current=row;set(a=>a.filter(x=>x.key!==row.key))}}/>)}<button className="append" onClick={add}><Icon i="add"/>添加一行</button></div>
    {msg&&<output>{msg}</output>}</main></>
}
createRoot(document.getElementById('app')).render(<App/>);
