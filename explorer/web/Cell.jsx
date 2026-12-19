import React from 'react';
import {line,uid} from '../domain/workspace.js';
import {flatten} from '../domain/session.js';
import {isList,parse,translationInput} from '../domain/catalog.js';
import {Translation} from './Translation.jsx';
import {readExpr} from '../domain/notations.js';
import {Btn} from './controls.jsx';
import Catalog from './Catalog.jsx';
import {Drawing} from './Drawing.jsx';
import {Tree} from './Tree.jsx';
import {useCompletion} from './Completion.jsx';
export function Cell({row,index,update,insert,remove,notice,openHelp}){
  const patch=p=>update({...row,...p});
  const completion=useCompletion(row,patch);
  const dirty=row.text!==row.draft;
  const translation=translationInput(row.draft);
  const showCnf=React.useMemo(()=>{
    if(!dirty)return row.id==='cnf';
    try{
      const {id,tail}=parse(row.draft);
      if(id!=='cnf')return false;
      if(tail)readExpr(id,tail);
      return true;
    }catch{return false}
  },[dirty,row.id,row.draft]);
  const drawing=!row.root&&/^draw\s/i.test(row.draft);
  function apply(replace=false){
    try{if(!row.draft.trim())return;const r=line(row.draft.trim(),1);
      if(row.root&&!replace){patch({draft:row.text});insert(r)}
      else if(!row.root || confirm('用新内容替换原树及所有注释？'))update({...r,key:row.key});
    }catch(e){notice(e.message)}
  }
  const rows=row.root?flatten(row.root):[];
  return <section id={row.key} className={translation!==undefined&&!row.root?'translate':drawing?'drawing':row.id}>
    <div className="gutter"><span>{index+1}</span><Btn i={drawing?'draw':translation!==undefined&&!row.root?'translate':row.id==='catalog'?'catalog':row.id==='empty'?'add':'tree'} label={row.fold?'展开行':'折叠行'} onClick={()=>patch({fold:!row.fold})}/></div>
    <div className="content"><div className="heading"><Btn label={row.fold?'展开本行':'收起本行'} i={row.fold?'right':'down'} onClick={()=>patch({fold:!row.fold})}/>
      <input className="command" aria-label={'第 '+(index+1)+' 行'} value={row.draft} placeholder="输入记号名或命令…" spellCheck={false} {...completion.props} onKeyDown={e=>{
        if(e.nativeEvent.isComposing||e.keyCode===229)return;
        if(completion.consume(e))return;
        if(e.key==='Enter'&&/^\/?help$/i.test(row.draft.trim())){e.preventDefault();patch({draft:row.text});openHelp();return}
        if(e.key==='Enter'&&dirty){
          if(row.root&&translation!==undefined){patch({draft:row.text});insert(line(row.draft))}
          else if(row.root&&isList(row.draft)){patch({draft:row.text});insert(line('list'))}
          else apply();
        }
        if(e.key==='Escape')patch({draft:row.text});
        if(e.key==='ArrowDown'&&!dirty&&!e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
          const first=e.currentTarget.closest('section').querySelector('.note');
          if(first){e.preventDefault();first.focus()}
        }
      }}/>
      {showCnf&&<span className="cnfLabel">康托式</span>}
      {row.root&&<small>{rows.length} 项{rows.some(x=>x.n.note)?' · '+rows.filter(x=>x.n.note).length+' 条注释':''}</small>}
      <Btn i="copy" label="复制到下一行" onClick={()=>insert({...structuredClone(row),key:uid()})}/><Btn i="close" label="移除此行" onClick={remove}/></div>
      {completion.menu}
      {!row.fold&&<>{dirty&&row.root&&<div className="draft">原树 {row.text} 已保留<button onClick={()=>apply()}>{translation!==undefined?'在新行互译':isList(row.draft)?'在新行查看列表':'在新行建树'}</button><button onClick={()=>patch({draft:row.text})}>恢复</button>{!isList(row.draft)&&translation===undefined&&<button onClick={()=>apply(true)}>替换…</button>}</div>}
      {row.root?<Tree row={row} patch={patch} notice={notice} insert={insert}/>:translation!==undefined?<Translation input={translation} notice={notice}/>:drawing?<Drawing text={row.draft}/>:row.id==='catalog'?<Catalog insert={insert} notice={notice}/>:<div className="tools">{['BMS','PrSS','-1-Y','draw 1,3,4,3','list','互译 0 11 21 3 21 11'].map(x=><button key={x} onClick={()=>update({...line(x,2),key:row.key})}>{x.startsWith('互译')?'互译':x}</button>)}<button onClick={openHelp}>帮助</button><span>按 Enter 建树</span></div>}</>}
    </div>
  </section>
}
