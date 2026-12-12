// Run with a disposable node_modules path, never installing into this Astro workspace.
import { mkdirSync, readFileSync, copyFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const target = fileURLToPath(new URL('../public/freight/vendor/', import.meta.url));
const base = resolve(process.argv[2]);
const versions = {'fflate':'0.8.4','pdfjs-dist':'6.5.438','tesseract.js':'7.0.0','tesseract.js-core':'7.0.0'};
const langs = ['chi_sim','eng','rus'];
for(const id of langs) versions['@tesseract.js-data/'+id]='1.0.0';
for(const [pkg, version] of Object.entries(versions)) {
  if (JSON.parse(readFileSync(join(base,pkg,'package.json'))).version !== version) throw Error('Unexpected version: '+pkg);
}
function copy(from,to) {
  mkdirSync(dirname(join(target,to)),{recursive:true});
  copyFileSync(join(base,from),join(target,to));
}
copy('fflate/esm/browser.js','fflate.js');
copy('fflate/LICENSE','fflate-LICENSE.txt');
copy('pdfjs-dist/LICENSE','pdf-LICENSE.txt');
for(const name of ['pdf.min.mjs','pdf.worker.min.mjs']) copy('pdfjs-dist/legacy/build/'+name,name);
for(const folder of ['cmaps','standard_fonts','wasm']) {
  for(const name of readdirSync(join(base,'pdfjs-dist',folder))) {
    if(!/quickjs/i.test(name)) copy('pdfjs-dist/'+folder+'/'+name,folder+'/'+name);
  }
}
copy('tesseract.js/LICENSE.md','tesseract-LICENSE.txt');
copy('tesseract.js-core/LICENSE','tesseract-core-LICENSE.txt');
for(const name of ['tesseract.esm.min.js','worker.min.js','tesseract.min.js.LICENSE.txt','worker.min.js.LICENSE.txt']) copy('tesseract.js/dist/'+name,name);
copy('tesseract.js-core/tesseract-core-lstm.wasm.js','tesseract-core-lstm.wasm.js');
for(const id of langs) copy('@tesseract.js-data/'+id+'/4.0.0_best_int/'+id+'.traineddata.gz',id+'.traineddata.gz');
writeFileSync(join(target,'NOTICE.txt'),Object.entries(versions).map(([k,v])=>k+' '+v).join('\n')+
  '\n\nTesseract language data: compressed 4.0.0_best_int files distributed by Balearica and contributors (MIT packages).\n' +
  'https://github.com/naptha/tessdata\nUnderlying data: https://github.com/tesseract-ocr/tessdata_fast (Apache-2.0, see tesseract-LICENSE.txt)\n\n'+
  'Copyright (c) Balearica and contributors\n'+readFileSync(join(base,'fflate/LICENSE'),'utf8').split('Permission is hereby').map((s,i)=>i?'Permission is hereby'+s:'').join(''));
