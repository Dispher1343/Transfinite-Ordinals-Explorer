// IDs are stable workspace keys. Display names and accepted spellings are independent.
const builtins = [
  {
    id:'bm4', input:'BMS', title:'Bashicu matrix system', aliases:['BM4','BM'],
    path:['矩阵类','BMS 系列'],limit:'SHO，PTO(Z₂)'
  },
  {id:'prss', input:'PrSS', title:'Primitive sequence system', aliases:['原始数列系统'],
    path:['序列类','Primitive 序列'],limit:'ε₀'},
  {id:'-1y', input:'-1-Y', title:'-1Y sequence', aliases:['-1Y','(-1)Y','(-1)-Y'],
    path:['序列类','Y 序列'],limit:'ε₀'},
  {id:'0y',input:'0-Y',title:'0-Y sequence',aliases:['0Y'],path:['序列类','Y 序列'],limit:'SHO'},
  {id:'y-seq',input:'Y',title:'Y sequence',aliases:['1-Y','1Y'],path:['序列类','Y 序列'],
    limit:'SYO',proofOrdinal:'sup_n a·n',parameter:'a 为 gap 序数'},
  {id:'omega-y',input:'ω-Y',title:'ω-Y sequence',aliases:['ωY','w-y','wy','omegaY'],path:['序列类','Y 序列'],
    limit:'MHO',proofOrdinal:'a^ω',parameter:'a 为 gap 序数'},
  {id:'LPrSS',input:'LPrSS',title:'LPrSS',aliases:['w3z-LPrSS'],path:['序列类','Primitive 序列'],limit:'φ(ω,0)'},
  {id:'HPrSS',input:'HPrSS',title:'HPrSS',aliases:[],path:['序列类','Primitive 序列'],limit:'BO'},
  {id:'bocf-ebo',input:'BOCF(EBO)',title:"Buchholz's OCF",aliases:['BOCF','BOCF (EBO)'],path:['函数类'],limit:'EBO'},
  {id:'pss-hydra',input:'PSS-Hydra',title:'Pair Sequence System Hydra',aliases:['PSS Hydra','psshydra'],path:['序列类','Hydra'],limit:'BO'},
  {id:'veblen-phi',input:'BHOφ',title:'Extended Veblen φ',aliases:['Veblen','phi','φ','BHO φ','BHOphi','BHO-phi','BHOϕ'],path:['函数类'],limit:'BHO = ψ(Ω₂)'},
  {id:'cnf',input:'康托范式',title:'Cantor normal form',aliases:['CNF','康托式','康托标准形','康托标准式'],path:['函数类'],hidden:true},
  {id:'mocf-ebo',input:'MOCF(EBO)',title:"Madore's OCF",aliases:['MOCF','MOCF (EBO)'],path:['函数类'],limit:'EBO'},
  {id:'nocf-ebo',input:'NOCF(EBO)',title:'Nothing OCF',aliases:['NOCF','NOCF (EBO)'],path:['函数类'],limit:'EBO'},
  {id:'t--1y',input:'T-1Y',title:'Transfinite -1Y',aliases:['T(-1)Y','T-1-Y','T(-1)-Y'],path:['序列类','Y 序列'],limit:'Γ₀'},
  {id:'hss',input:'HSS',title:'HSS',aliases:[],path:['序列类'],limit:'Γ₀'},
  {id:'sss',input:'SSS',title:'SSS',aliases:[],path:['序列类'],limit:'EBO'},
  {id:'btbm',input:'BTBMS',title:"Bubby3's Transfinite BMS",aliases:[],path:['矩阵类'],limit:'< 强 Π²₀-TR₀'}
];

const labels={wellOrdered:'良序',descending:'无穷降链',unknown:''};
export const names=Object.freeze(Object.fromEntries(builtins.map(d=>[d.id,d.input])));
// Mathematical italic small phi (U+1D711) is the open, curled TeX varphi.
// Normalize only phi in formula input: compatibility folding other math symbols
// would also flatten superscripts and subscripts.
export const canonicalPhi=s=>String(s).replace(/\\(?:var)?phi(?![a-zA-Z])|[ϕ𝜑𝜙]/gu,'φ');
export const typesetPhi=s=>canonicalPhi(s).replaceAll('φ','𝜑');
export const normalizeName=s=>canonicalPhi(s).normalize('NFKC').replace(/[−‐‑–]/g,'-').trim().replace(/\s+/g,' ').toLowerCase();
const records=new Map(), lookup=new Map(), prefixes=new Set();
const reserved=new Set(['list','/list','tree','draw','empty','catalog','translate','convert','互译','/convert','/translate','lprss-hydra']);
export const translationInput=text=>/^\s*(?:\/?(?:translate|convert)|互译)(?:\s+|$)(.*)$/i.exec(text)?.[1];
export const isList=text=>['list','/list'].includes(normalizeName(text));

function publish(item,custom=false){
  const forms=new Map();
  for(const text of [item.input,item.id,...item.aliases,item.title]){
    if(typeof text!=='string'||!text.trim())continue;
    const key=normalizeName(text);
    if(forms.has(key))continue;
    if(reserved.has(key.split(' ')[0])||lookup.has(key)){
      // Custom titles may overlap existing names, but cannot override a working input.
      if(custom && text!==item.id)continue;
      throw Error(`名称「${text}」已被 ${lookup.get(key)??'工作区命令'} 使用`);
    }
    forms.set(key,text.trim());
  }
  const order=item.order??{kind:'unknown'};
  records.set(item.id,{...item,order,aliases:[...forms.values()].slice(1),status:labels[order.kind]});
  for(const key of forms.keys()){
    lookup.set(key,item.id);
    for(let i=key.indexOf(' ');i>=0;i=key.indexOf(' ',i+1))prefixes.add(key.slice(0,i));
  }
}
for(const item of builtins)publish({order:{kind:'wellOrdered'},...item});
export const catalogEntries=()=>[...records.values()];

export function checkCustomId(id){
  const key=normalizeName(id??'');
  if(!key || /\s/.test(key) || key.startsWith('/') || Object.hasOwn(Object.prototype,id))throw Error('请提供不含空格的 id，例如 id: "myseq"');
  if(reserved.has(key)||lookup.has(key))throw Error(`名称「${id}」已被 ${lookup.get(key)??'工作区命令'} 使用`);
}
export function addCustomEntry(id,definition){
  publish({id,input:id,title:String(definition.name||id),aliases:[definition.simple_name],path:['自定义记号']},true);
}

// Match the longest registered name. Do not normalize the custom expression following it.
export function parse(input){
  const src=input.trim().replace(/^tree\s+/i,'');
  const hydra=/^lprss(?:-\s*|\s+)hydra(?:\s+|$)(.*)$/i.exec(src);
  if(hydra)return {id:'LPrSS-Hydra',tail:hydra[1].trim()};
  let match;
  for(const token of src.matchAll(/\S+/g)){
    const end=token.index+token[0].length;
    const key=normalizeName(src.slice(0,end));
    if(key==='draw')return {id:'draw',tail:src.slice(end).trim().replace(/，/g,',')};
    if(lookup.has(key))match={id:lookup.get(key),end};
    if(!prefixes.has(key))break;
  }
  if(!match){
    if(/^\(\s*\d+\s*(?:,\s*\d+\s*)*\)\s*\(/.test(src)||/^0\s+(?:[\da-fA-F()]|\s)+$/.test(src))return {id:'bm4',tail:src};
    if(/^(?:[fvφϕ𝜑]|\\varphi)\s*\(/u.test(src))return {id:'veblen-phi',tail:src};
    if(/^[pψ](?:\d+|_\d+)?\(/.test(src))return {id:'bocf-ebo',tail:src};
    // Resolve named systems first, especially ω-Y and -1-Y. A bare ordinal is CNF.
    if(/^(?:[0-9ωεζη(]|[wezh](?![a-z]))/i.test(src))return {id:'cnf',tail:src};
    throw Error('无法识别记号。输入 list 查看名称和别名。');
  }
  const tail=src.slice(match.end).trim();
  return {id:match.id,tail:Object.hasOwn(names,match.id)?tail.replace(/，/g,','):tail};
}

export function matchesEntry(entry,key){
  if(entry.proofOrdinal){
    const compact=s=>normalizeName(s).replace(/\s/g,'').replaceAll('*','·');
    if(compact(entry.proofOrdinal).includes(compact(key)) || normalizeName(entry.parameter).includes(key))return true;
  }
  return [entry.input,entry.title,entry.id,...entry.aliases,...entry.path,entry.status,entry.limit??''].some(s=>normalizeName(s).includes(key));
}
