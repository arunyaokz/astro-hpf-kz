// Run from the site root with PLAYWRIGHT_CORE pointing at a local playwright-core/index.mjs.
// Compile only review and handoff in memory. No remote requests or form submissions.
import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const {chromium}=await import(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const {outputFiles}=await build({
  entryPoints:{review:'src/freight-ui/review.js',form:'src/farsail-inquiry-form.ts'},
  bundle:true, format:'esm', outdir:'virtual', write:false,
});
const files=Object.fromEntries(outputFiles.map(f=>['/'+f.path.split('/').pop(), f.text]));
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
  for(const [lang,width] of [['zh',390],['en',1366],['ru',320]]) {
    const page=await browser.newPage({viewport:{width,height:740},acceptDownloads:true});
    const errors=[],blocked=[],host='https://hpf.test';
    page.setDefaultTimeout(5000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
      const request=route.request(),url=new URL(request.url());
      if(url.origin!==host || request.method()!=='GET') {
        blocked.push(request.method()+' '+url.pathname); return route.abort();
      }
      if(files[url.pathname]) return route.fulfill({
        body:files[url.pathname],contentType:url.pathname.endsWith('css')?'text/css':'text/javascript',
      });
      if(url.pathname==='/' || url.pathname==='/about/') {
        const form='<form data-enquiry-form data-inquiry-lang="'+lang+'">'+
          ['origin','destination','cargo','window','message','name','email'].map(k=>'<input name="'+k+'">').join('')+
          '<input type="checkbox" name="consent"><div data-form-status></div></form><script type="module" src="/form.js"></script>';
        const start='<script type="module">import {startInquiry, resetInquiry} from "/review.js";Object.assign(window,{startInquiry,resetInquiry});</script>';
        return route.fulfill({contentType:'text/html;charset=utf-8',body:'<!doctype html><html lang="'+lang+'"><head><link rel="stylesheet" href="/review.css"></head><body>'+(url.pathname==='/'?start:form.replace('<input name="message">','<textarea name="message"></textarea>'))+'</body></html>'});
      }
      return route.abort();
    });
    await page.addInitScript(()=>{
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>{window.copied=value;}}});
    });
    await page.goto(host);
    const fields={from:'Suzhou',to:'Almaty',cargo:'Machinery',weight:'WRONG',pieces:'8 crates',volume:'77 m³',
      dimensions:'3 × 2 × 1 m',ready:'17 Dec',window:'19 Dec',service:'Truck <img src=x onerror=alert(1)>',
      notes:'</textarea><script>alert(1)</script> "quoted" & safe'};
    const ctx={text:'Private text Guangzhou 60 kg',voice:'private audio',sheet:'secret packing sheet',
      values:{from:'old-place',weight:'99 kg'},voiceFields:{weight:'100 kg'},language:lang,contact:'/about/#contact',
      ai:{fields,conflicts:[{key:'weight',values:['15000 kg','unresolved 19 t']}],turns:[]}};
    const open=async data=>page.evaluate(c=>window.startInquiry('same raw',{...c,back:()=>{window.backCount=(window.backCount||0)+1;}}),data);
    const action=key=>page.locator('.inq [data-act="'+key+'"]').first();
    const input=k=>page.locator('.inq [name="'+k+'"]');
    const noOverflow=async()=>assert.ok(await page.locator('.inq').evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.getBoundingClientRect().width<=innerWidth));
    await open(ctx);
    assert.equal(await page.locator('.inq [name]').count(),11);
    assert.equal(await input('weight').inputValue(),'');
    assert.equal(await input('notes').inputValue(),fields.notes);
    assert.equal(await page.locator('.inq script, .inq img').count(),0);
    await noOverflow();
    await action('next').click();
    assert.doesNotMatch(await page.innerText('.inq'),/WRONG|unresolved|15000|Private|secret|99 kg/);
    await action('back').click();
    await action('choose').click();
    await input('window').fill('25 Dec');
    await input('volume').fill('');
    await action('edit').click();
    assert.equal(await page.evaluate(()=>window.backCount),1);
    await open(ctx);
    assert.equal(await input('weight').inputValue(),'15000 kg');
    assert.equal(await input('volume').inputValue(),'');
    await action('next').click();
    await noOverflow();
    assert.equal(await page.locator('.inq-record dd').count(),11);
    assert.equal(await page.locator('.inq script, .inq img').count(),0);
    await action('copy').click();
    const expected={...fields,volume:'',window:'25 Dec',weight:'15000 kg'};
    const text=await page.evaluate(()=>window.copied);
    for (const value of Object.values(expected)) if(value) assert.ok(text.includes(value),value);
    assert.doesNotMatch(text,/unresolved|WRONG|Private|secret|77 m³|19 Dec/);
    const download=page.waitForEvent('download');
    await action('download').click();
    const json=JSON.parse(readFileSync(await (await download).path(),'utf8'));
    assert.deepEqual(json,expected);
    await action('contact').click();
    await page.waitForURL(host+'/about/#contact');
    const saved=await page.evaluate(()=>Object.fromEntries(new FormData(document.querySelector('form'))));
    assert.equal(saved.window,expected.window);
    assert.equal(saved.origin,expected.from);
    assert.equal(saved.destination,expected.to);
    assert.equal(saved.cargo,expected.cargo);
    for (const k of ['weight','pieces','dimensions','ready','service','notes']) assert.ok(saved.message.includes(expected[k]),k);
    assert.doesNotMatch(saved.message,/unresolved|WRONG|Private|secret|77 m³|19 Dec|99 kg/);
    assert.equal(saved.consent,undefined);
    assert.equal(await page.evaluate(()=>sessionStorage.length),0);
    await page.reload();
    assert.equal(await page.inputValue('[name=origin]'),'');
    await page.goto(host+'/');
    await open(ctx); await input('cargo').fill('Manual change');
    await action('edit').click();
    await open({...ctx,ai:{fields:{...fields,cargo:'Corrected'},conflicts:[],turns:[{key:'cargo',answer:'Corrected'}]}});
    assert.equal(await input('cargo').inputValue(),'Corrected');
    for (const k of ['weight','pieces','dimensions','ready','service','notes']) await input(k).fill('z'.repeat(500));
    await action('next').click(); await action('contact').click();
    assert.equal(page.url(),host+'/');
    assert.match(await page.innerText('.inq [role=status]'),/2,?500/);
    await action('back').click(); await action('edit').click();
    await open({...ctx,ai:null});
    assert.equal(await page.locator('.inq .inq-progress span').count(),3);
    await action('next').click();await action('next').click();
    await input('draft').fill('Manual note');
    await action('contact').click();
    await page.waitForURL(host+'/about/#contact');
    assert.equal(await page.inputValue('[name=message]'),'Manual note');
    assert.equal(await page.inputValue('[name=window]'),'');
    assert.deepEqual(errors,[]); assert.deepEqual(blocked,[]);
    console.log(lang,width,'OK: 11 fields, conflict and correction, download, copy, form handoff, limits, manual route');
    await page.close();
  }
} finally {await browser.close();}
