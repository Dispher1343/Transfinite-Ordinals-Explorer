import React,{useState} from 'react';
import {line} from '../domain/workspace.js';
import {catalogEntries,matchesEntry,normalizeName,typesetPhi} from '../domain/catalog.js';

function ProofOrdinal({entry}){
  return <small className="proofOrdinal">证明论对应 <span>{entry.proofOrdinal.split(/([_^].)/u).map((part,i)=>{
    if(part.startsWith('_'))return <sub key={i}>{part.slice(1)}</sub>;
    if(part.startsWith('^'))return <sup key={i}>{part.slice(1)}</sup>;
    return part;
  })}</span>（{entry.parameter}）</small>;
}

function Group({items,depth,openTree}){
  const groups=new Map(),leaves=[];
  for(const entry of items){
    const title=entry.path[depth];
    if(!title){leaves.push(entry);continue}
    if(!groups.has(title))groups.set(title,[]);
    groups.get(title).push(entry);
  }
  return <div className="branches">
    {[...groups].map(([name,children])=><details open key={name}>
      <summary><svg width="18" height="16" viewBox="0 0 20 16" aria-hidden="true"><path fill="#dea338" d="M1 3Q1 1 3 1H8L10 3H17Q19 3 19 5V14H1Z"/><path fill="#f7c75d" d="M1 5H19V13Q19 15 17 15H3Q1 15 1 13Z"/></svg>{name} <small>({children.length})</small></summary>
      <Group items={children} depth={depth+1} openTree={openTree}/>
    </details>)}
    {leaves.map(entry=><div key={entry.id} className="notationEntry">
      <div className="notationTitle">
        <b>{typesetPhi(entry.input)}</b> {entry.title!==entry.input&&<span>{typesetPhi(entry.title)}</span>}
        <small>可输入：{typesetPhi([entry.input,...entry.aliases].join('、'))}</small>
      </div>
      {entry.limit&&<div className="limitValue">极限 {typesetPhi(entry.limit)}
        {entry.proofOrdinal&&<ProofOrdinal entry={entry}/>}
      </div>}
      {entry.status&&<span className="orderInfo" data-kind={entry.order.kind}>{entry.status}</span>}
      <button aria-label={'用 '+entry.input+' 建树'} onClick={()=>openTree(entry)}>建树</button>
    </div>)}
  </div>;
}

export default function Catalog({insert,notice}){
  const [query,search]=useState('');
  const all=catalogEntries().filter(entry=>!entry.hidden);
  const key=normalizeName(query);
  const matches=all.filter(e=>matchesEntry(e,key));
  function openTree(entry){
    let row;
    try{row=line(typesetPhi(entry.input))}catch(err){notice(err.message);return}
    insert(row);
    requestAnimationFrame(()=>{
      const cell=document.getElementById(row.key);
      cell?.scrollIntoView({block:'nearest'});
      cell?.querySelector('.expression')?.focus({preventScroll:true});
    });
  }
  return <div className="catalogBody">
    <div className="catalogTop"><strong aria-live="polite">{key?`找到 ${matches.length} / ${all.length} 个记号`:`支持 ${all.length} 个记号`}</strong>
      <input type="search" aria-label="搜索记号" placeholder="名称、别名、分类或极限" value={query} onChange={e=>search(e.target.value)} onKeyDown={e=>{
        if(e.nativeEvent.isComposing || e.keyCode===229)return;
        if(e.key==='Enter' && matches.length===1)openTree(matches[0]);
        if(e.key==='Escape')search('');
      }}/>
    </div>
    {matches.length?<Group key={key} items={matches} depth={0} openTree={openTree}/>:<p>没有匹配的记号。<button onClick={()=>search('')}>清空搜索</button></p>}
  </div>;
}
