import React,{useState} from 'react';
import {diagram} from '../domain/workspace.js';
import {MathText} from './settings.jsx';

// V2 diagrams carry shape geometry and a separate, positioned math-label layer.
// Both layers use the same coordinate system; theme changes require no recalculation.
function color(spec){
  if(spec?.color){
    const {r,g,b,a=1}=spec.color;
    return `rgba(${r},${g},${b},${a})`;
  }
  if(spec?.type==='gray')return 'var(--guide)';
  if(spec?.type==='background')return 'var(--panel)';
  if(spec?.type==='red')return 'var(--warning)';
  return 'var(--math)';
}

function Shape({el}){
  const {x,y,width=1}=el;
  const stroke=el.stroke?color(el.stroke_color):'none';
  if(el.type==='line')return <line x1={el.x1} y1={el.y1} x2={el.x2} y2={el.y2}
    stroke={color(el.stroke_color)} strokeWidth={width}/>;
  if(el.type==='circle')return <circle cx={x} cy={y} r={el.r} stroke={stroke}
    strokeWidth={width} fill={el.fill?color(el.fill_color):'none'}/>;
  if(el.type==='text')return <text x={x} y={y} fill={color(el.fill_color)}
    fontSize={el.size??14} textAnchor={{left:'start',center:'middle',right:'end'}[el.align]??'start'}
    dominantBaseline="middle">{el.text}</text>;
  return null;
}

export function Mountain({data,zoom}){
  const {width,height,elements,extra_text=[]}=data;
  return <div className="mountainPlot" role="img" aria-label={'山脉图 '+data.seq.join(',')}
    style={{width:width*zoom,height:height*zoom}}>
    <svg aria-hidden="true" viewBox={`0 0 ${width} ${height}`} width="100%" height="100%">
      {elements.map((el,i)=><Shape key={i} el={el}/>)}
    </svg>
    {extra_text.map((t,i)=>{
      const offset={left:0,center:-50,right:-100}[t.align]??0;
      return <span key={i} style={{left:t.x*zoom,top:t.y*zoom,fontSize:(t.size??12)*zoom,
        color:color(t.color),transform:`translate(${offset}%,-0.3em)`}}>
        {t.display_html?<MathText text={t.text}/>:t.text}
      </span>;
    })}
  </div>;
}

export function Drawing({text}){
  const [zoom,set]=useState(1);
  const result=React.useMemo(()=>{
    try{return {data:diagram(text)}}catch(e){return {error:e.message}}
  },[text]);
  if(result.error)return <div className="error">{result.error}</div>;
  return <div className="mountain">
    <div className="mountainTools">{result.data.title}
      <div className="mountainZoom">
        <button aria-label="缩小山脉图" disabled={zoom<=0.5} onClick={()=>set(zoom-.25)}>−</button>
        <button aria-label="恢复原始缩放" onClick={()=>set(1)}>{zoom*100}%</button>
        <button aria-label="放大山脉图" disabled={zoom>=8} onClick={()=>set(zoom+.25)}>+</button>
      </div>
    </div>
    <div className="mountainViewport"><Mountain data={result.data} zoom={zoom}/></div>
  </div>;
}
