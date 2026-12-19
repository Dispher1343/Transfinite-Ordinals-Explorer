// Inverse of the two EBO printers. Their ψ symbols encode different tuples.
export function parseOCF(id,text){
  const madore=id==='mocf-ebo';
  const src=text.replace(/\s+/g,'').replace(/psi/gi,'ψ').replace(/Omega/g,'Ω').replace(/omega/g,'ω');
  let i=0;
  const one=()=>[2,[0]];
  function accept(c){if(src[i]!==c)return false;i++;return true}
  function number(){
    const m=/^[1-9]\d*/.exec(src.slice(i));
    if(!m||Number(m[0])>1024)throw Error('系数应为 1–1024 的整数');
    i+=m[0].length;return Number(m[0]);
  }
  function group(close,depth){
    const arg=sum(depth+1);
    if(!accept(close))throw Error(`位置 ${i+1} 缺少 ${close}`);
    return arg;
  }
  function atom(depth){
    if(accept('ψ')){
      const index=accept('[')?group(']',depth):[0];
      if(!accept('('))throw Error('ψ 后需要括号');
      return [madore?4:1,index,group(')',depth)];
    }
    if(madore&&accept('Ω'))return [3,accept('[')?group(']',depth):one()];
    if(madore&&accept('ω'))return [2,accept('{')?group('}',depth):one()];
    throw Error(`位置 ${i+1} 需要 ${madore?'ψ、Ω、ω 或自然数':'ψ 或 0'}`);
  }
  function sum(depth){
    if(depth>128)throw Error('嵌套过深');
    if(accept('0'))return [0];
    const terms=[];
    do {
      let count=1,term;
      if(madore && /[1-9]/.test(src[i])){count=number();term=one()}
      else {term=atom(depth);if(madore&&(accept('·')||accept('*')))count=number()}
      if(terms.length+count>1024)throw Error('和式过长');
      for(let k=0;k<count;k++)terms.push(term);
    }while(madore&&accept('+'));
    return terms.length===1?terms[0]:[1,terms];
  }
  const expr=sum(0);
  if(i!==src.length)throw Error(`位置 ${i+1} 有多余内容`);
  return expr;
}
