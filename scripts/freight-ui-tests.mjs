// Run after the site build with PLAYWRIGHT_CORE pointing to playwright-core's index.mjs.
// Only local artefacts and synthetic text. Block all real network calls and submissions.
import {readFileSync, readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_CORE||'playwright-core');
const assets=new URL('../dist/client/_astro/',import.meta.url);
const find=(component,signature)=>readdirSync(assets).find(f=>f.startsWith(component+'.astro_')&&f.endsWith('.js')&&readFileSync(new URL(f,assets),'utf8').includes(signature));
const home=find('HomePage','data-freight-options'), form=find('ContactPanel','data-enquiry-form');
assert(home && form,'Build the site first');
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
 for(const [lang,width,text,from,to] of [
   ['zh',390,'苏州发 12 吨货架到阿拉木图','苏州','阿拉木图'],
   ['en',1280,'Ship 8 crates of machinery from Guangzhou to Almaty, 15 tonnes','Guangzhou','Almaty'],
   ['ru',320,'Из Сучжоу в Алматы, стеллажи, 12 тонн','Сучжоу','Алматы']
 ]){
  const page=await browser.newPage({viewport:{width,height:800}});
  page.setDefaultTimeout(5000);
  const errors=[],blocked=[],host='https://hpf.test';
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const r=route.request(),u=new URL(r.url());
    if(u.origin!==host||r.method()!=='GET'){blocked.push(r.url());return route.abort()}
    if(/^\/_astro\/[a-zA-Z0-9._-]+$/.test(u.pathname))return route.fulfill({body:readFileSync(new URL(u.pathname.slice(8),assets)),contentType:u.pathname.endsWith('.css')?'text/css':'application/javascript'});
    if(u.pathname==='/freight/packing.js') return route.fulfill({contentType:'application/javascript',body:'window.HPFreadPacking = async file => { if (file.name==="second.txt") throw new Error("invalid"); return {fields:{cargo:"TEST",weight:"15 kg"}} }'});
    if(u.pathname==='/freight/voice.js') return route.fulfill({contentType:'application/javascript',body:'window.HPFtranscribe=async()=>{window.transcriptions++;return {text:"Audio note"}}'});
    if(u.pathname==='/'||u.pathname==='/about/') {
      const first=u.pathname==='/';
      const body=first ? '<a class="hero-primary" href="/about/#contact" data-freight="text">Quote</a><div data-freight-options hidden data-lang="'+lang+'"><button data-freight="file">File</button><button data-freight="voice">Voice</button></div>' : '<form data-enquiry-form data-inquiry-lang="'+lang+'"><input name="origin"><input name="destination"><textarea name="cargo"></textarea><textarea name="message"></textarea><input type="checkbox" name="consent"></form>';
      return route.fulfill({contentType:'text/html;charset=utf-8',body:'<!doctype html><html lang="'+lang+'"><body>'+body+'<script type="module" src="/_astro/'+(first?home:form)+'"></script></body></html>'});
    }
    return route.abort();
  });
  await page.addInitScript(()=>{
    window.transcriptions=0;
    Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>({getTracks:()=>[{stop(){}}]})}});
    window.MediaRecorder=class {
      start(){this.state='recording'}
      stop(){this.state='inactive';this.ondataavailable({data:new Blob(['demo'])});queueMicrotask(()=>this.onstop())}
    };
  });
  await page.goto(host+'/');
  const btn=k=>page.locator('#freightEditor [data-freight="'+k+'"]');
  const step=k=>page.locator('.inq [data-act="'+k+'"]');
  await page.click('.hero-primary');
  const sheet=page.locator('#freightFile');
  for(const name of ['first','second']){
    await sheet.setInputFiles({name:name+'.txt',mimeType:'text/plain',buffer:Buffer.from('packing')});
    await page.waitForSelector(name==='first'?'[name=file]:visible':'.fe-error:visible');
  }
  assert.equal(await page.inputValue('[name=file]'),'');
  await btn('remove-file').click();
  await btn('record').click();
  await btn('cancel').click();
  assert.equal(await page.evaluate(()=>window.transcriptions),0);
  await btn('record').click();
  await btn('stop').click();
  await page.waitForSelector('[name=voice]:visible');
  assert.equal(await page.evaluate(()=>window.transcriptions),1);
  await page.fill('[name=voice]','Corrected note');
  const routes={
    en:[
      ['We need to ship machinery from Shanghai to Almaty. 8 crates weighing 15 tons.','Shanghai','Almaty'],
      ['We need to ship machinery to Almaty.','','Almaty'],
      ['From Shanghai via Almaty to Hamburg','Shanghai','Hamburg'],
      ['From Shanghai via Almaty','Shanghai',''],
      ['Via Almaty','','']
    ],
    ru:[
      ['В начале недели нужно отправить оборудование из Шанхая в Алматы.','Шанхая','Алматы'],
      ['Нужно в Алматы через Урумчи.','','Алматы'],
      ['Из Сучжоу через Урумчи в Алматы','Сучжоу','Алматы']
    ],
    zh:[['从西安经哈萨克斯坦到德国杜伊斯堡','西安','杜伊斯堡'],['到阿拉木图','','阿拉木图']]
  };
  for(const [speech,origin,destination] of routes[lang]){
    await page.fill('[name=voice]',speech);
    await btn('review').click();
    assert.equal(await page.inputValue('[name=from]'),origin,speech);
    assert.equal(await page.inputValue('[name=to]'),destination,speech);
    await step('edit').click();
  }
  await page.fill('[name=voice]','Corrected note');
  await page.fill('#freightText',text);
  await btn('review').click();
  assert.equal(await page.inputValue('[name=from]'),from);
  assert.equal(await page.inputValue('[name=to]'),to);
  await page.fill('[name=cargo]','Adjusted');
  await step('next').click();
  await step('next').click();
  assert.match(await page.inputValue('[name=draft]'),/Corrected note/);
  await page.fill('[name=draft]','OK');
  await step('contact').click();
  await page.waitForURL(host+'/about/#contact');
  assert.equal(await page.inputValue('[name=origin]'),from);
  assert.equal(await page.inputValue('[name=destination]'),to);
  assert.equal(await page.inputValue('[name=cargo]'),'Adjusted');
  assert.equal(await page.inputValue('[name=message]'),'OK');
  assert.equal(await page.isChecked('[name=consent]'),false);
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('hpf.quote.v1')),null);
  assert.deepEqual(blocked,[]);assert.deepEqual(errors,[]);
  console.log(lang,width,'OK');
  await page.close();
 }
} finally {await browser.close()}
