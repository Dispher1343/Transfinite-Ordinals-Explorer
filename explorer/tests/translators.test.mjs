import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../../notation/ne/categories.js';
import '../../notation/ne/BM.js';
import '../../notation/ne/classic_Primitive.js';
import '../../notation/ne/T_minus1_Y.js';
import '../../notation/ne/MOCF_EBO.js';
import '../../notation/ne/NOCF_EBO.js';
import '../../notation/ne/BOCF_EBO.js';
import '../../notation/ne/Veblen.js';
import '../../notation/ne/Y.js';
import {translationOptions} from '../domain/translators/index.js';
import {convert} from '../domain/translators/ebo.js';
import {cases} from '../domain/translators/fixtures.js';

test('EBO Translator original examples and invalid expressions',()=>{
  for(const [mode,input,targets] of cases){
    if(!targets){assert.throws(()=>convert(mode,input,mode),undefined,input);continue}
    convert(mode,input,mode);
    for(const [target,value] of Object.entries(targets)){
      if(value===null)assert.throws(()=>convert(mode,input,target),/范围/,input);
      else assert.equal(convert(mode,input,target),value,`${mode} ${input} → ${target}`);
    }
  }
});

test('native representations and upper limits',()=>{
  const bm=translationOptions('bm4');
  assert.equal(bm['ebo-m'].render([[],[1,1]]),'ψ(0)');
  assert.equal(bm['ebo-hp'].render([[],[1,1]]),'1,3');
  assert.equal(bm['ebo-ss'].render([[],[1,1]]),'0,1,1,2');
  assert.equal(bm.standard.render([[Infinity]]),'超出转换范围');
  assert.equal(bm.standard.render([[],[1,1,1]]),'超出转换范围');
  assert.equal(translationOptions('HPrSS')['ebo-b'].render([0,3],true),'ψ(Ω<sub>2</sub>)');
  assert.equal(translationOptions('LPrSS')['ebo-b'].render([0,2]),'ψ(Ω)');
  assert.equal(translationOptions('t--1y')['ebo-b'].render([[],[[]]]),'ω');
  assert.equal(translationOptions('pss-hydra')['ebo-ph'].render([[],[1,1]],true),'𝜑(1,0)');
});
