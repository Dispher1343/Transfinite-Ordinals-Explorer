import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({channel:'chrome',headless:true});
try {
  const page=await browser.newPage();
  page.setDefaultTimeout(4000);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto(new URL('../index.html',import.meta.url).href);
  const notes=page.locator('.bm4 .note');
  const command=page.locator('.bm4 .command');
  const press=key=>page.keyboard.press(key);
  const focused=async field=>assert.ok(await field.evaluate(e=>e===document.activeElement));
  await command.focus();
  assert.equal(await page.locator('.bm4 code sub').filter({hasText:'2'}).count(),1);
  const toolbar=page.locator('.bm4 .treeTools');
  const display=toolbar.getByLabel('显示'),compare=toolbar.getByLabel('对比');
  assert.equal(await compare.inputValue(),'bocf');
  await display.selectOption('simple');
  assert.equal(await page.locator('.bm4 .expression').nth(1).textContent(),'0 111');
  assert.equal(await page.locator('.bm4 code').nth(4).textContent(),'ω');
  await compare.selectOption('');
  assert.equal(await page.locator('.bm4 code').count(),0);
  await compare.selectOption('bocf');await display.selectOption('');await command.focus();
  assert.equal(await page.locator('.bm4 code').nth(4).textContent(),'ω');
  await press('ArrowDown');await focused(notes.first());
  await press('ArrowDown');await focused(notes.nth(1));
  await press('ArrowUp');await focused(notes.first());
  await notes.first().fill('注释');await press('ArrowLeft');
  await notes.first().dispatchEvent('keydown',{key:'Enter',isComposing:true});
  assert.equal(await notes.count(),6);
  await press('Enter');await press('Enter');
  assert.equal(await notes.count(),8);await focused(notes.first());
  assert.equal(await notes.first().evaluate(e=>e.selectionStart),1);
  await page.keyboard.insertText('入');assert.equal(await notes.first().inputValue(),'注入释');
  await press('Control+h');assert.equal(await notes.count(),2);
  await press('ArrowDown');await focused(notes.nth(1));
  await press('ArrowDown');await focused(page.locator('.prss .note').first());
  await press('Escape');await focused(page.locator('.prss .command'));
  const settings=page.getByRole('button',{name:'主设置'});
  await settings.click();
  await page.getByRole('button',{name:'Dark',exact:true}).click();
  await page.getByRole('button',{name:'增大字号'}).click();
  await press('Escape');
  await page.reload();
  assert.equal(await page.locator('.expression').first().evaluate(e=>getComputedStyle(e).fontSize),'17px');
  assert.equal(await page.locator('body').getAttribute('data-theme'),'dark');
  await page.locator('.bm4 .treeSettings').click();
  const original='(0)'+'(1)'.repeat(54);
  await page.locator('dialog input[type=file]').setInputFiles({name:'long.csv',mimeType:'text/csv',buffer:Buffer.from('表达式,注释\r\n"'+original+'","含逗号,笔记"')});
  const last=page.locator('.bm4').last();
  assert.equal(await last.locator('.note').first().inputValue(),'含逗号,笔记');
  await page.setViewportSize({width:440,height:790});
  assert.ok(await last.locator('.grid').evaluate(el=>el.scrollWidth>el.clientWidth));
  assert.ok(await last.locator('.treeTools').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await settings.click();await page.getByText('换行',{exact:true}).click();await press('Escape');
  await page.reload();
  assert.ok(await last.locator('.grid').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await settings.click();
  await page.locator('textarea').fill('({id:"demo",display:String,init:()=>[3],is_limit:()=>false,compare:(x,y)=>Math.sign(x-y),FS:x=>Math.max(0,x-1)})');
  await page.getByText('运行并注册').click();await page.getByText('新建 demo 树').click();
  await page.locator('.demo .note').focus();await press('Enter');
  await page.reload();assert.deepEqual(await page.locator('.demo .expression').allTextContents(),['3','2']);
  console.log('PASS: typesetting, settings persistence, CSV import, long rows, custom registration and reload');
  console.log('PASS: offline preview, comparison, visible movement, repeated expansion, caret, IME event, collapse, cross-tree navigation and Escape');
  assert.deepEqual(errors,[]);
  const phone=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:360,height:780}});
  phone.setDefaultTimeout(4000);
  phone.on('pageerror',err=>errors.push(err.message));
  await phone.goto(new URL('../index.html',import.meta.url).href);
  const tree=phone.locator('section.bm4').first();
  const term=tree.locator('.expression').first();
  await term.waitFor();
  for(const width of [320,360,390,430]){
    await phone.setViewportSize({width,height:780});
    assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  const count=await tree.locator('.expression').count();
  const point=await term.boundingBox();
  const client=await phone.context().newCDPSession(phone);
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:point.x+5,y:point.y+10}]});
  await tree.locator('aside').waitFor();
  await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.equal(await tree.locator('.expression').count(),count);
  await term.tap();
  assert.equal(await tree.locator('.expression').count(),count+1);
  await phone.getByRole('button',{name:'记号列表',exact:true}).tap();
  await phone.getByRole('searchbox').fill('原始数列系统');
  await phone.getByRole('button',{name:'用 PrSS 建树'}).tap();
  await phone.locator('.catalog + .prss').waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS: mobile viewport, long press without mutation, tap and catalog');
  await page.getByRole('button',{name:'新建一行',exact:true}).click();
  const input=page.locator('section.empty .command').last();
  await input.fill('2^w^2');await input.press('Enter');
  const cnf=page.locator('section.cnf').last();
  const first=cnf.locator('.node').first();
  assert.equal(await first.locator('.expression sup sup').textContent(),'2');
  assert.equal(await first.locator('code sup').textContent(),'ω');
  await first.locator('.note').fill('保留原式');
  await cnf.locator('select').selectOption('');
  await page.reload();
  assert.equal(await first.locator('.note').inputValue(),'保留原式');
  assert.equal(await first.locator('code').count(),0);
  await cnf.locator('select').selectOption({label:'康托标准式'});
  assert.equal(await first.locator('code sup').textContent(),'ω');
  assert.deepEqual(errors,[]);
  console.log('PASS: raw CNF input, nested exponents, comparison toggle and notes');
  await page.getByRole('button',{name:'新建一行',exact:true}).click();
  await input.fill('BOCF(EBO)');await input.press('Enter');
  const bocf=page.locator('section.bocf-ebo');
  await bocf.getByLabel('跳转目标').fill('ψ(0)·4');
  await bocf.getByLabel('跳转目标').press('Enter');
  const found=bocf.locator('.selected .note');
  assert.equal(await found.getAttribute('aria-label'),'注释 4');
  await found.fill('四项');
  await page.reload();
  assert.equal(await bocf.getByLabel('注释 4',{exact:true}).inputValue(),'四项');
  assert.deepEqual(errors,[]);
  console.log('PASS: BOCF coefficient jump and note restore');
  for(const [text,mode,expected] of [
    ['PrSS 0,0,1','normal','0, 1'],
    ['BHOφ φ(φ(1,0))','normal','𝜑(1,0)'],
    ['BHOφ φ(1,φ(1,0))','normal','𝜑(1,𝜑(1,0))'],
    ['T-1Y 0,1','standard','0,1'],
    ['HSS 0,1,2','ebo-bms','(0)(1,1)'],
    ['SSS 0,1,1,2','ebo-bms','(0)(1,1)'],
    ['HPrSS 1,4,7','standard','1,4,7'],
    ['LPrSS 1,3','standard','1,3'],
    ['BMS (0)(1,1)','standard','(0)(1,1)'],
    ['MOCF(EBO) ψ(0)','ebo-bms','(0)(1,1)'],
    ['NOCF(EBO) ψ(0)','ebo-b','1']
  ]){
    await page.getByRole('button',{name:'新建一行',exact:true}).click();
    await input.fill(text);await input.press('Enter');
    const cell=page.locator('section').last();
    const top=cell.locator('.node').first();
    const original=await top.locator('.expression').innerText();
    await cell.getByRole('combobox',{name:'对比',exact:true}).selectOption(mode);
    assert.equal(await top.locator('code').innerText(),expected,text);
    await top.locator('.note').fill('原式 '+text);
    await page.reload();
    assert.equal(await top.locator('.note').inputValue(),'原式 '+text);
    assert.equal(await top.locator('.expression').innerText(),original);
    assert.equal(await top.locator('code').innerText(),expected);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: standard forms and EBO translations with notes after reload');
  await page.getByRole('button',{name:'新建一行',exact:true}).click();
  const cell=page.locator('section').last();
  const entry=cell.locator('.command');
  const result=label=>cell.locator('dt').getByText(label,{exact:true}).locator('xpath=following-sibling::dd[1]');
  await cell.getByRole('button',{name:'互译',exact:true}).click();
  const translated=cell.locator('.translation');
  await translated.waitFor();
  assert.equal(await translated.locator('dd').nth(1).locator('sup').innerText(),'ω+1');
  assert.equal(await translated.locator('dd').first().locator('sub').innerText(),'𝜑(ω+1,0)+1');
  await entry.fill('互译 0 11');
  assert.equal(await translated.locator('dd').nth(1).innerText(),'ψ(Ω)');
  await page.reload();
  assert.equal(await translated.locator('dd').nth(1).innerText(),'ψ(Ω)');
  await entry.fill('互译 BOCF p(W^W)');
  await translated.waitFor();
  assert.ok(await translated.locator('dd').count()>1);
  await page.getByRole('button',{name:'新建一行',exact:true}).click();
  await input.fill('BOCF p(W^W)');await input.press('Enter');
  const value=cell.locator('.expression').first();
  assert.equal(await value.locator('sup').innerText(),'Ω');
  await cell.locator('select').first().selectOption('raw');
  assert.ok(await value.locator('sub').count()>0);
  await cell.locator('select').first().selectOption('');
  assert.equal(await value.locator('sup').innerText(),'Ω');
  assert.deepEqual(errors,[]);
  console.log('PASS: dynamic translation, restored input and raw/compact OCF switching');
} finally {await browser.close()}
