// Run after the site build. Use a real browser and bundled client with local fixtures.
// Nothing leaves this test. Model quality is checked separately against the Worker.
import {readFileSync, readdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const {chromium}=await import(process.env.PLAYWRIGHT_CORE||'playwright-core');
const assets=new URL('../dist/client/_astro/',import.meta.url);
const home=readdirSync(assets).find(f=>f.startsWith('HomePage.astro_')&&f.endsWith('.js')&&readFileSync(new URL(f,assets),'utf8').includes('data-freight-options'));
assert(home,'Build the website first');
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
 for(const [lang,width] of [['zh',390],['en',1280],['ru',320]]){
  const page=await browser.newPage({viewport:{width,height:780}});
  page.setDefaultTimeout(5500);
  const errors=[],calls=[],host='https://hpf.test';
  const questions=[{key:'pieces',text:'How many?'},{key:'window',text:'When?'}];
  const fields={from:'Shanghai',to:'Almaty',cargo:'<img src=x onerror=alert(1)>',weight:'15 kg',pieces:'',volume:'',dimensions:'',ready:'',window:'',service:'',notes:''};
  let response={fields,conflicts:[{key:'weight',values:['12 kg','15 kg']}],questions};
  let status=200,stall=false,release;
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
    const r=route.request(),u=new URL(r.url());
    if(u.origin===host&&u.pathname==='/_hpf/intake'&&r.method()==='POST'){
      calls.push(r.postDataJSON());
      if(stall){await new Promise(resolve=>{release=resolve});return route.abort().catch(()=>{})}
      return route.fulfill({status,json:response});
    }
    if(u.origin!==host||r.method()!=='GET'){errors.push(r.url());return route.abort()}
    if(/^\/_astro\/[a-zA-Z0-9._-]+$/.test(u.pathname))return route.fulfill({body:readFileSync(new URL(u.pathname.slice(8),assets)),contentType:u.pathname.endsWith('.css')?'text/css':'application/javascript'});
    if(u.pathname==='/freight/packing.js') return route.fulfill({contentType:'application/javascript',body:'window.HPFreadPacking = async f=>({text:"PRIVATE DOCUMENT",fields:f.name==="summary.txt"?{weight:"15 kg"}:{}})'});
    if(u.pathname==='/')return route.fulfill({contentType:'text/html;charset=utf-8',body:'<!doctype html><html lang="'+lang+'"><body><a class="hero-primary" href="/about/#contact" data-freight="text">Quote</a><div data-freight-options hidden data-lang="'+lang+'"><button data-freight="file">File</button></div><script type="module" src="/_astro/'+home+'"></script></body></html>'});
    return route.abort();
  });
  await page.goto(host+'/');
  const btn=k=>page.locator('#freightEditor [data-freight="'+k+'"]');
  const ai=k=>page.locator('#freightAssistant [data-ai="'+k+'"]');
  const file=name=>page.locator('#freightFile').setInputFiles({name,mimeType:'text/plain',buffer:Buffer.from('test')});
  const checkWidth=async()=>assert(await page.locator('#freightEditor').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Dialog overflow '+lang);
  await page.click('.hero-primary');
  await btn('ai').waitFor();
  await checkWidth();
  assert.match(await page.textContent('#fe-ai-notice'),/Cloudflare/);
  await file('private.txt');
  await page.waitForSelector('[name=file]:visible');
  await btn('ai').click();
  await page.waitForSelector('#fe-ai-error:not(:empty)');
  assert.equal(calls.length,0);
  await page.fill('#freightText','Shanghai to Almaty, 12 kg');
  await btn('ai').click();
  await ai('choice').last().waitFor();
  await checkWidth();
  assert.deepEqual(calls,[{lang,text:'Shanghai to Almaty, 12 kg',sheet:'',voice:'',turns:[]}]);
  assert.equal(await page.locator('#freightAssistant img').count(),0);
  await ai('review').click();
  assert.equal(await page.inputValue('.inq [name=weight]'),'');
  await page.click('.inq [data-act=edit]');
  await btn('ai').click();
  await ai('choice').last().click();
  assert.equal(await page.inputValue('#intakeAnswer'),'15 kg');
  assert.equal(calls.length,1);
  response={fields,conflicts:[],questions};
  await ai('send').click();
  await page.waitForSelector('label.ai-question:text("How many?")');
  assert.deepEqual(calls[1].turns,[{key:'weight',answer:'15 kg'}]);
  await ai('skip').click();
  assert.equal(calls.length,2);
  assert.equal(await page.textContent('label.ai-question'),'When?');
  await page.fill('#intakeAnswer','Tomorrow');
  status=429;response={error:'rate'};
  await ai('send').click();
  await ai('retry').waitFor();
  assert.equal(await page.textContent('.ai-pending'),'Tomorrow');
  response={fields:{...fields,window:'Tomorrow'},conflicts:[],questions};status=200;
  await ai('retry').click();
  await ai('send').waitFor();
  assert.equal(await ai('skip').count(),0);
  assert.deepEqual(calls[2],calls[3]);
  assert.deepEqual(calls[3].turns,[{key:'weight',answer:'15 kg'},{key:'window',answer:'Tomorrow'}]);
  await ai('review').click();
  assert.equal(await page.inputValue('.inq [name=window]'),'Tomorrow');
  await page.click('.inq [data-act=edit]');
  await file('summary.txt');
  await page.waitForFunction(()=>document.querySelector('[name=file]').value.includes('15 kg'));
  const visible=await page.inputValue('[name=file]');
  await btn('ai').click();
  await ai('reuse').waitFor();
  assert.equal(calls.length,4);
  stall=true;
  const pending=page.waitForRequest('**/_hpf/intake');
  await ai('reuse').click();
  await pending;
  await ai('cancel').click();
  release();stall=false;
  assert.equal(calls[4].sheet,visible);
  assert.deepEqual(calls[4].turns,calls[3].turns);
  assert.equal(await page.inputValue('#freightText'),'Shanghai to Almaty, 12 kg');
  await btn('clear').click();
  await page.fill('#freightText','Separate shipment');
  await btn('ai').click();
  await ai('send').waitFor();
  assert.deepEqual(calls[5],{lang,text:'Separate shipment',voice:'',sheet:'',turns:[]});
  await ai('back').click();
  await btn('review').click();
  await page.waitForSelector('.inq [name=from]');
  assert.equal(calls.length,6);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(lang,width,'px: privacy, conflicts, skip, retry, answers, cancellation, reset and manual review OK');
 }
} finally {await browser.close()}
