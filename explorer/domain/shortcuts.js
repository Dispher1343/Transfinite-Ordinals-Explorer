import {normalize,from_display} from '../../notation/ne/BM.js';
import {canonicalPhi} from './catalog.js';

export function matrixInput(text){
  const s=text.trim().replace(/（/g,'(').replace(/）/g,')').replace(/，/g,',');
  if(/^(?:\(\s*(?:\d+(?:\s*,\s*\d+)*)?\s*\)\s*)+$/.test(s)){
    if((s.match(/\d+/g)||[]).some(x=>+x>12000))throw Error('矩阵单项最大 12000');
    return from_display(s.replace(/\s/g,''));
  }
  const cols=s.split(/\s+/).map((field,i)=>{
    const col=[];
    for(let j=0;j<field.length;){
      const match=/^(?:\((\d+)\)|([\da-f]))/i.exec(field.slice(j));
      if(!match)throw Error('第 '+(i+1)+' 列：请使用 0–9、a–f 或 (10) 形式');
      const value=match[1]?Number(match[1]):parseInt(match[2],16);
      if(value>12000 || col.length>=600)throw Error('矩阵项或列高超出范围');
      col.push(value);j+=match[0].length;
    }
    return col;
  });
  if(!cols.length||cols.length>1800)throw Error('矩阵列数超出范围');
  return normalize(cols);
}

export function symbols(text){
  return canonicalPhi(text).replace(/（/g,'(').replace(/）/g,')').replace(/，/g,',')
    .replace(/\\?Omega/g,'Ω').replace(/\\?omega/g,'ω').replace(/\\?psi/gi,'ψ')
    .replace(/\\?epsilon/g,'ε').replace(/\\?zeta/g,'ζ').replace(/\\cdot/g,'·')
    .replace(/[wezfvpW]/g,c=>({w:'ω',W:'Ω',e:'ε',z:'ζ',f:'φ',v:'φ',p:'ψ'})[c])
    .replace(/ψ(\d+)/g,'ψ_$1').replace(/Ω(\d+)/g,'Ω·$1');
}
