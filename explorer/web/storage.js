import {custom,registerCustom as install} from '../domain/notations.js';
import {decode,encode,storageKey} from '../domain/codec.js';
import {examples} from '../domain/workspace.js';
const customKey=storageKey+'/approved-definitions';
export function registerCustom(text){
  const id=install(text);
  localStorage.setItem(customKey,JSON.stringify([...custom.values()]));
  return id;
}
export function boot(){
  const issues=[];
  try{
    for(const source of JSON.parse(localStorage.getItem(customKey)||'[]')){
      try{install(source)}catch(e){issues.push(e.message)}
    }
    const raw=localStorage.getItem(storageKey);
    return {rows:raw?decode(raw):examples(),issues};
  }catch(e){return {rows:[],issues:[...issues,'恢复失败，原存档已保留：'+e.message],locked:true}}
}
export function persist(rows){localStorage.setItem(storageKey,encode(rows))}
