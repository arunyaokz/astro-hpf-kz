// Use an existing playwright-core installation and Chrome, no Astro build or external network.
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const {chromium} = await import(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const fixture = readFileSync(process.argv[2]).toString('base64');
const base = fileURLToPath(new URL('../public/', import.meta.url));
const server = createServer((req,res)=>{
  if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'});res.end('<!DOCTYPE html><body></body>');return;}
  const mime = /\.m?js$/.test(req.url)?'text/javascript':req.url.endsWith('.wasm')?'application/wasm':'application/octet-stream';
  if(!/^\/freight\/[a-zA-Z0-9_./-]+$/.test(req.url)||req.url.includes('..')) return res.writeHead(404).end();
  try { const bytes=readFileSync(base+req.url); res.writeHead(200,{'Content-Type':mime});res.end(bytes); }
  catch { console.error('not found:',req.url); res.writeHead(404).end(); }
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const host='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
 const page=await browser.newPage(), blocked=[];
 page.on('pageerror',err=>console.error(err.message));
 page.on('console',msg=>{if(msg.type()==='error') console.error('browser:',msg.text());});
 await page.context().route('**/*', route=>{
   const r=route.request();
   if(!r.url().startsWith(host+'/')||r.method()!=='GET') {
     blocked.push(r.url().split('?')[0]);return route.abort();
   }
   return route.continue();
 });
 await page.goto(host);
 await page.evaluate(async()=>{await import('/freight/packing.js');});
 const run=async(name,content,lang='zh')=>{
   const result=await page.evaluate(async ([name,content,lang])=>{
     const bytes=Uint8Array.from(atob(content),c=>c.charCodeAt(0));
     return window.HPFreadPacking(new File([bytes],name),lang);
   },[name,content,lang]);
   console.log(name,lang,result.fields,result.text.slice(0,160));
   return result;
 };
 const xlsx=await run('sample.xlsx',fixture);
 assert.deepEqual(xlsx.fields,{from:'苏州',to:'阿拉木图',cargo:'机械设备',pieces:'8件',weight:'15000kg'});
 const csv=await run('goods.csv',Buffer.from('From,Guangzhou,To,Almaty\nDescription of Goods,Packages,Gross Weight (kg)\n"Equipment",2,1200\nParts,6,300\nTotal,8,1500').toString('base64'),'en');
 assert.equal(csv.fields.weight,'1500kg');
 assert.equal(csv.fields.pieces,'8 pcs');
 assert.equal(csv.fields.from,'Guangzhou');
 const txt=await run('list.txt',Buffer.from('Откуда: Сучжоу\nКуда: Алматы\nНаименование: Станок\nВес брутто: 15 кг').toString('base64'),'ru');
 assert.equal(txt.fields.weight,'15kg');
 assert.equal(txt.fields.to,'Алматы');
 const pdf = async()=> (await page.pdf({format:'A4'})).toString('base64');
 await page.evaluate(()=>{document.body.innerHTML='<div style="font:24px sans-serif">From: Suzhou<br>To: Almaty<br>Gross weight: 12500 kg</div>';});
 assert.equal((await run('list.pdf',await pdf(),'en')).fields.weight,'12500kg');
 const image = await page.evaluate(()=>{
  const cv=document.createElement('canvas'); cv.width=1080;cv.height=350;
  const g=cv.getContext('2d');g.fillStyle='white';g.fillRect(0,0,1080,350);
  g.fillStyle='black';g.font='46px Arial';['From: Suzhou','To: Almaty','Gross weight: 12500 kg','Packages: 8'].forEach((t,i)=>g.fillText(t,40,70+75*i));
  const img=new Image();img.src=cv.toDataURL();img.width=640;document.body.replaceChildren(img);
  return img.src.split(',')[1];
 });
 assert.match((await run('photo.png',image,'en')).text,/12500/);
 assert.match((await run('scan.pdf',await pdf(),'zh')).text,/12500/);
 assert.match((await run('photo.png',image,'ru')).text,/12500/);
 for(const [lang,type,labels] of [
   ['zh','jpeg',['起运地：苏州','目的地：阿拉木图','品名：机械设备','总毛重：15000 kg','件数：8件']],
   ['ru','webp',['Откуда: Сучжоу','Куда: Алматы','Наименование: Станок','Вес брутто: 15000 кг','Мест: 8']],
 ]) {
   const photo=await page.evaluate(([lines,format])=>{
     const cv=document.createElement('canvas');cv.width=900;cv.height=450;
     const pen=cv.getContext('2d');pen.fillStyle='#fff';pen.fillRect(0,0,cv.width,cv.height);
     pen.fillStyle='#111';pen.font='48px Arial, "PingFang SC", sans-serif';
     lines.forEach((line,i)=>pen.fillText(line,30,68+83*i));
     return cv.toDataURL('image/'+format,0.95).split(',')[1];
   },[labels,type]);
   const result=await run('multilingual.'+type,photo,lang);
   assert.match(result.text,/15000/);
 }
 const checks=await page.evaluate(async()=>{
   const calls=[['test.xls','x','ru'],['empty.txt','','en'],['large.csv',new Uint8Array(10*1024*1024+1),'zh'],['bad.pdf','invalid','en']];
   return Promise.all(calls.map(async ([name,body,lang])=>{
     try { await window.HPFreadPacking(new File([body],name),lang); return false; }
     catch(e) { return !!e.message; }
   }));
 });
 assert.ok(checks.every(Boolean)); assert.deepEqual(blocked,[]);
 console.log('Local packing browser checks passed. No outbound request or POST.');
} finally { await browser.close();server.close(); }
