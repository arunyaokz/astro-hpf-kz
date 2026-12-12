// Run from the site root with PLAYWRIGHT_CORE pointing to playwright-core/index.mjs.
// Use Chrome with the real enquiry and contact scripts and fictional AI responses.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const {chromium}=await import(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const {outputFiles}=await build({
  entryPoints:{home:'src/freight-ui/entry.ts',site:'src/styles/site.css',contact:'src/farsail-inquiry-form.ts'},
  bundle:true,format:'esm',outdir:'virtual',write:false,splitting:true,
});
const files=new Map(outputFiles.map(file=>['/'+file.path.split('/').pop(),file.text]));
const host='https://hpf.test';
const shipment=fields=>({
  fields:{
    from:'',to:'',cargo:'',weight:'',pieces:'',volume:'',dimensions:'',
    ready:'',window:'',service:'',notes:'',...fields,
  },
  conflicts:[],questions:[],
});
const examples={
  zh:shipment({from:'苏州',to:'阿拉木图',cargo:'机械设备',weight:'1800 kg',window:'2027-01-25',notes:'到货先联系仓库'}),
  en:{
    ...shipment({from:'Suzhou',to:'Almaty',cargo:'Warehouse racking and shelving',weight:'1.5 t',window:'2027-01-25'}),
    conflicts:[{key:'weight',values:['1.5 t','1.8 t']}],
  },
  ru:shipment({from:'Шанхай',to:'Алматы',cargo:'Одежда',window:'2027-01-25'}),
};

async function setup(browser,lang,width) {
  const page=await browser.newPage({viewport:{width,height:780},acceptDownloads:true});
  page.setDefaultTimeout(5500);
  const calls=[],errors=[];
  let reply=examples[lang];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',async route=>{
    const request=route.request();
    const {origin,pathname}=new URL(request.url());
    if(origin===host && pathname==='/_hpf/intake' && request.method()==='POST') {
      calls.push(request.postDataJSON());
      return route.fulfill({json:reply});
    }
    if(origin!==host || request.method()!=='GET') {
      errors.push(request.method()+' '+request.url());
      return route.abort();
    }
    if(files.has(pathname)) return route.fulfill({
      body:files.get(pathname),
      contentType:pathname.endsWith('.css')?'text/css':'text/javascript',
    });
    if(pathname==='/freight/packing.js') return route.fulfill({
      contentType:'text/javascript',
      body:'window.HPFreadPacking = async () => ({text:"Private original document",fields:{weight:"1800 kg"}})',
    });
    const contactForm='<form id="contact" data-enquiry-form data-inquiry-lang="'+lang+'">'+
      ['origin','destination','cargo','window','name','email'].map(key=>'<input name="'+key+'">').join('')+
      '<textarea name="message"></textarea><input type="checkbox" name="consent"><div data-form-status></div></form>';
    const content=pathname==='/' ?
      '<a class="hero-primary" href="/about/#contact" data-freight="text">Quote</a>'+
      '<div data-freight-options hidden data-lang="'+lang+'"><button data-freight="file">File</button></div>'+
      '<link rel="stylesheet" href="/home.css"><script type="module" src="/home.js"></script>' :
      pathname==='/about/' ? contactForm+'<script type="module" src="/contact.js"></script>' : '';
    if(content) return route.fulfill({contentType:'text/html;charset=utf-8',body:
      '<!doctype html><html lang="'+lang+'"><meta name="viewport" content="width=device-width,initial-scale=1">'+
      '<link rel="stylesheet" href="/site.css"><body>'+content+'</body></html>'});
    return route.abort();
  });
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text;}}});
  });
  await page.goto(host+'/');
  await page.locator('.hero-primary[aria-haspopup=dialog]').click();
  return {
    page,calls,errors,setReply:result=>{reply=result;},
    entry:key=>page.locator('#freightEditor [data-freight="'+key+'"]'),
    ai:key=>page.locator('#freightAssistant [data-ai="'+key+'"]'),
    assistant:page.locator('#freightAssistant'),
    guide:key=>page.locator('#freightAssistant [data-guide="'+key+'"]'),
    control:key=>page.locator('#freightAssistant [name="'+key+'"]'),
    reviewKey:key=>page.locator('.inq [name="'+key+'"]'),
    reviewAction:key=>page.locator('.inq [data-act="'+key+'"]'),
  };
}

async function noOverflow(dialog){
  const sizes=await dialog.evaluate(el=>({
    scrollWidth:el.scrollWidth,clientWidth:el.clientWidth,
    width:el.getBoundingClientRect().width,viewport:innerWidth,
  }));
  assert.ok(sizes.scrollWidth<=sizes.clientWidth+1 && sizes.width<=sizes.viewport,JSON.stringify(sizes));
}
async function readDownload(page,button) {
  const download=page.waitForEvent('download');
  await button.click();
  return JSON.parse(readFileSync(await (await download).path(),'utf8'));
}

async function equipment({page,calls,entry,ai,assistant,guide,control,reviewKey,reviewAction}) {
  await page.locator('#freightFile').setInputFiles({name:'sample.txt',mimeType:'text/plain',buffer:Buffer.from('1800 kg')});
  await page.locator('[name=file]:visible').waitFor();
  await page.fill('#freightText','苏州有批机械设备，要送阿拉木图');
  await entry('ai').click();
  await ai('guide').waitFor();
  assert.equal(await ai('guide').textContent(),'补充设备信息');
  assert.match(await assistant.locator('.ai-facts').innerText(),/苏州[\s\S]*阿拉木图[\s\S]*1800 kg/);
  assert.match(calls[0].sheet,/1800 kg/);
  assert.doesNotMatch(calls[0].sheet,/Private original/);
  await ai('guide').focus();
  await ai('guide').press('Enter');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'intakeHeading');
  await noOverflow(page.locator('#freightEditor'));
  assert.equal(await control('weight').count(),0);
  assert.equal(await control('window').count(),0);
  assert.equal(await control('longest').count(),0);
  await control('maxWeight').fill('2000');
  await guide('apply').click();
  assert.equal(await control('maxWeight').getAttribute('aria-invalid'),'true');
  assert.match(await assistant.locator('[role=alert]').innerText(),/不能超过整票毛重/);
  await control('maxWeight').fill('1250.5');
  await control('pieces').fill('3');
  await assistant.locator('[name=packaging][value=wood]').check();
  await control('lifting').selectOption('yes');
  await assistant.locator('[name=services][value=pickup]').check();
  const specs=assistant.locator('details');
  if(!(await specs.evaluate(el=>el.open))) await specs.locator('summary').click();
  await guide('add').click();
  await guide('add').click();
  await guide('remove').last().click();
  const rows=assistant.locator('[data-guide-row]');
  assert.equal(await rows.count(),2);
  for(const [index,values] of [[0,['240','112','93','1']],[1,['140','92','69','2']]]) {
    for(const [column,name] of ['length','width','height','count'].entries()) {
      await rows.nth(index).locator('[name="'+name+'"]').fill(values[column]);
    }
  }
  await guide('apply').evaluate(button=>{button.click();button.click();});
  assert.equal(await page.locator('dialog[open]').count(),1);
  assert.equal(await page.locator('.inq [name]').count(),11);
  assert.match(await reviewKey('dimensions').inputValue(),/240 × 112 × 93 cm[\s\S]*140 × 92 × 69 cm/);
  assert.equal(await reviewKey('weight').inputValue(),'1800 kg');
  await reviewKey('from').fill('苏州园区');
  await reviewKey('notes').fill('柜台人工核对');
  await reviewAction('edit').click();
  assert.equal(await rows.nth(1).locator('[name=length]').inputValue(),'140');
  assert.equal(await control('maxWeight').inputValue(),'1250.5');
  await rows.nth(1).locator('[name=length]').fill('141.5');
  await control('maxWeight').fill('1251.5');
  await guide('apply').click();
  assert.equal(await reviewKey('from').inputValue(),'苏州园区');
  assert.equal(await reviewKey('notes').inputValue(),'柜台人工核对');
  const alternative=page.locator('.inq [data-act=choose][data-key=notes]');
  assert.match(await alternative.textContent(),/1251\.5 kg/);
  await alternative.click();
  const expected=Object.fromEntries(await page.locator('.inq [name]').evaluateAll(inputs=>inputs.map(input=>[input.name,input.value])));
  assert.match(expected.notes,/到货先联系仓库[\s\S]*1251\.5 kg/);
  assert.equal(expected.notes.match(/1251\.5 kg/g).length,1);
  assert.match(expected.dimensions,/141\.5 × 92 × 69 cm/);
  await reviewAction('next').click();
  await reviewAction('copy').click();
  assert.match(await page.evaluate(()=>window.copied),/苏州园区[\s\S]*141\.5 × 92 × 69 cm[\s\S]*1251\.5 kg/);
  assert.deepEqual(await readDownload(page,reviewAction('download')),expected);
  await reviewAction('contact').click();
  await page.waitForURL(host+'/about/#contact');
  await page.waitForFunction(()=>document.querySelector('[name=origin]').value==='苏州园区');
  for(const [field,key] of [['destination','to'],['cargo','cargo'],['window','window']]) {
    assert.equal(await page.inputValue('[name='+field+']'),expected[key]);
  }
  const message=await page.inputValue('[name=message]');
  for(const key of ['dimensions','notes','weight','pieces','service']) assert.ok(message.includes(expected[key]),key);
  assert.equal(await page.locator('[name=consent]').isChecked(),false);
  assert.equal(calls.length,1);
}

async function racks({page,calls,entry,ai,guide,control,reviewKey,reviewAction,setReply}) {
  await page.fill('#freightText','Send warehouse racks to Almaty. The total weight needs checking.');
  await entry('ai').click();
  await ai('choice').last().waitFor();
  assert.equal(await ai('guide').count(),0);
  await ai('choice').last().click();
  assert.equal(await page.inputValue('#intakeAnswer'),'1.8 t');
  assert.equal(calls.length,1);
  await ai('skip').click();
  assert.equal(await ai('guide').innerText(),'Add racking details');
  await ai('guide').click();
  assert.equal(await control('weight').count(),0);
  assert.equal(await control('window').count(),0);
  assert.equal(await control('lifting').count(),0);
  assert.equal(await control('maxWeight').count(),0);
  await control('longest').fill('275');
  await control('split').selectOption('yes');
  await guide('apply').click();
  assert.equal(await reviewKey('weight').inputValue(),'');
  assert.match(await reviewKey('notes').inputValue(),/Longest packed bundle — 275 cm/);
  await page.locator('.inq [data-act=choose][data-key=weight]').last().click();
  await reviewAction('edit').click();
  assert.equal(await control('longest').inputValue(),'275');
  await guide('apply').click();
  assert.equal(await reviewKey('weight').inputValue(),'1.8 t');
  await reviewAction('edit').click();
  await guide('cancel').click();
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.ai),'guide');
  setReply(shipment({from:'Suzhou',to:'Almaty',cargo:'Warehouse racks',weight:'2 t',notes:'Longest packed bundle: 300 cm'}));
  await page.fill('#intakeAnswer','Correction: the total is 2 t and the longest packed bundle is 300 cm');
  await ai('send').click();
  await ai('guide').click();
  assert.equal(await control('longest').count(),0);
  await guide('apply').click();
  assert.equal(await reviewKey('weight').inputValue(),'2 t');
  assert.equal(await reviewKey('notes').inputValue(),'Longest packed bundle: 300 cm');
  assert.equal(calls.length,2);
  assert.equal(calls[1].turns.length,1);
}

async function general({page,calls,entry,ai,assistant,guide,control,reviewKey,reviewAction,setReply}) {
  await page.fill('#freightText','Одежда из Шанхая в Алматы');
  await entry('ai').click();
  await ai('guide').click();
  assert.equal(await page.locator('#intakeHeading').innerText(),'Дополнить данные о грузе');
  assert.equal(await control('lifting').count(),0);
  assert.equal(await control('longest').count(),0);
  const specs=assistant.locator('details');
  assert.equal(await specs.getAttribute('open'),null);
  await specs.locator('summary').focus();
  await specs.locator('summary').press('Space');
  assert.equal(await specs.evaluate(el=>el.open),true);
  await guide('add').click();
  await noOverflow(page.locator('#freightEditor'));
  await control('weight').fill('0');
  await guide('apply').click();
  assert.equal(await control('weight').getAttribute('aria-invalid'),'true');
  assert.match(await assistant.locator('[role=alert]').innerText(),/больше нуля/);
  await control('weight').fill('1,25');
  await control('unit').selectOption('t');
  await guide('cancel').click();
  await ai('guide').click();
  assert.equal(await control('weight').inputValue(),'1,25');
  await guide('apply').click();
  assert.equal(await reviewKey('weight').inputValue(),'1,25 t');
  assert.equal(await reviewKey('pieces').inputValue(),'');
  assert.equal(await reviewKey('dimensions').inputValue(),'');
  await reviewAction('edit').click();
  await guide('cancel').click();
  await ai('back').click();
  await entry('clear').click();
  await page.fill('#freightText','Новый груз');
  setReply(shipment({from:'Алматы',to:'Астана',cargo:'Бумага'}));
  await entry('ai').click();
  await ai('guide').click();
  assert.equal(await control('weight').inputValue(),'');
  await guide('apply').click();
  assert.equal(await reviewKey('weight').inputValue(),'');
  assert.equal(calls.length,2);
  await reviewAction('edit').click();
  await guide('cancel').click();
  await ai('back').click();
  await entry('review').click();
  assert.equal(await page.locator('.inq .inq-progress span').count(),3);
  assert.equal(calls.length,2);
}

const browser=await chromium.launch({channel:'chrome',headless:true});
try {
  for(const [lang,width,verify] of [['zh',390,equipment],['en',1280,racks],['ru',320,general]]) {
    const app=await setup(browser,lang,width);
    try {
      await verify(app);
      assert.deepEqual(app.errors,[]);
      console.log(lang,width,'px: guided enquiries passed');
    } finally {
      await app.page.close();
    }
  }
} finally {
  await browser.close();
}
