// Local-only. All parsers, OCR languages and workers resolve to this site's static files.
const vendor = new URL('/freight/vendor/', location.origin).href;
const MB = 1024 * 1024;
const messages = {
  size: ['请选择非空且不超过 10 MB 的单据。','Choose a non-empty file of up to 10 MB.','Выберите непустой файл размером до 10 МБ.'],
  format: ['请选择 XLSX、CSV、TXT、PDF、PNG、JPEG 或 WebP。','Choose an XLSX, CSV, TXT, PDF, PNG, JPEG or WebP file.','Поддерживаются XLSX, CSV, TXT, PDF, PNG, JPEG и WebP.'],
  limit: ['内容太多，请另存为较小的装箱明细或截图。','Please use a shorter packing list or a cropped image.','Сократите упаковочный лист или выберите фрагмент изображения.'],
  pages: ['请截取需要核对的页面，每份 PDF 最多 3 页。','Select up to 3 relevant PDF pages.','Выберите до 3 нужных страниц PDF.'],
  empty: ['未读到文字，请换一份清晰的单据或手动填写。','No text found. Try a clearer copy or type the details.','Текст не распознан. Выберите более чёткий снимок или введите данные вручную.'],
  timeout: ['识别超时，请用较小的文件重试或直接填写。','Reading timed out. Try a smaller file or enter the details.','Время ожидания истекло. Выберите файл поменьше или введите данные вручную.'],
  cancel: ['已取消识别。','Reading cancelled.','Распознавание отменено.'],
  failed: ['无法读取，请检查格式、移除密码或改用文字填写。','Cannot read this file. Check the format, remove password protection or enter the details.','Не удалось прочитать файл. Проверьте формат, снимите пароль или введите данные вручную.'],
  sheet: ['仅读取第一张工作表。','Only the first worksheet was read.','Обработан только первый лист.'],
  check: ['请对照原件确认品名、件数和总毛重。','Check the goods, package count and gross weight against the original.','Сверьте наименование, число мест и вес брутто с оригиналом.'],
  ocr: ['图片识别可能有误，请逐项核对。','Scanned text may contain errors. Check each entry.','В распознанном тексте возможны ошибки. Проверьте все поля.'],
  cut: ['仅显示前 5,000 个字符。','Only the first 5,000 characters are shown.','Показаны первые 5 000 символов.'],
};
class LocalError extends Error {}
function stop(code) { throw new LocalError(code); }
const tidy = s => String(s ?? '').normalize('NFKC').replace(/[\u0000-\u001f]/g, ' ').trim();

async function spreadsheet(bytes) {
  const {unzipSync} = await import('./vendor/fflate.js');
  let budget = 0, count = 0;
  const parts = unzipSync(bytes, {filter({name, originalSize}) {
    if (++count > 1200) stop('limit');
    if (!/^xl\/(?:workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/sheet\d+\.xml)$/.test(name)) return false;
    budget += originalSize;
    if (originalSize > 5*MB || budget > 12*MB) stop('limit');
    return true;
  }});
  function xml(file) {
    if (!parts[file]) stop('failed');
    const raw = new TextDecoder('utf-8', {fatal:true}).decode(parts[file]);
    if (/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(raw)) stop('failed');
    const doc = new DOMParser().parseFromString(raw, 'application/xml');
    if (doc.querySelector('parsererror')) stop('failed');
    return doc;
  }
  const shared = parts['xl/sharedStrings.xml'] ? Array.from(xml('xl/sharedStrings.xml').querySelectorAll('si'), x => x.textContent) : [];
  let name = Object.keys(parts).find(k => k.startsWith('xl/worksheets/'));
  if (parts['xl/workbook.xml'] && parts['xl/_rels/workbook.xml.rels']) {
    const first = xml('xl/workbook.xml').querySelector('sheets sheet');
    const id = first?.getAttribute('r:id');
    const target = Array.from(xml('xl/_rels/workbook.xml.rels').querySelectorAll('Relationship')).find(r=>r.getAttribute('Id')===id)?.getAttribute('Target');
    if (target) name = target.startsWith('/') ? target.slice(1) : 'xl/'+target;
  }
  if (!/^xl\/worksheets\/sheet\d+\.xml$/.test(name)) stop('failed');
  const rows = [];
  for (const row of xml(name).querySelectorAll('sheetData row')) {
    const cells = [];
    for (const c of row.querySelectorAll('c')) {
      const ref = c.getAttribute('r')?.match(/^[A-Z]+/)?.[0] || '';
      const col = [...ref].reduce((n, ch)=>26*n+ch.charCodeAt(0)-64, 0) || cells.length+1;
      if (col > 100) stop('limit');
      const t = c.getAttribute('t'), value = c.querySelector('v')?.textContent;
      cells[col-1] = tidy(t==='s' ? shared[value] : t==='inlineStr' ? c.querySelector('is')?.textContent : value);
    }
    if (cells.some(Boolean)) rows.push(Array.from(cells, s=>s||''));
    if (rows.length>500) stop('limit');
  }
  return rows;
}

function csv(text) {
  const first = text.split(/\r?\n/, 10);
  const score = delim=>Math.max(...first.map(row=>row.split(delim).length));
  const sep = [',',';','\t'].sort((a,b)=>score(b)-score(a))[0];
  const rows = [];
  let row = [], value = '', quoted = false;
  for (let i=0;i<=text.length;i++) {
    const ch = text[i] ?? '\n';
    if (ch==='"') {
      if (quoted && text[i+1]==='"') { value+='"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && (ch===sep || ch==='\n' || ch==='\r')) {
      row.push(tidy(value)); value='';
      if(row.length > 100 || rows.length>1000) stop('limit');
      if(ch!==sep) { if(row.some(Boolean)) rows.push(row); row=[]; }
    } else value+=ch;
  }
  if (quoted) stop('failed');
  return rows;
}
function textRows(text) {
  return text.split(/\r?\n/).filter(s=>s.trim()).map(line=>line.trim().split(/\t| {2,}|[;；]|[，,](?!\d)/).map(tidy));
}

const labels = {
  from:/^(起运地|起运城市|发货地|装货地|出发地|始发地|起点|发货城市|origin|from|portofloading|placeofreceipt|loadingcity|откуда|городотправления|пунктотправления)$/,
  to:/^(目的地|目的城市|到达地|送货地|收货地|卸货地|终点|收货城市|destination|to|portofdischarge|deliverycity|куда|городназначения|пунктназначения)$/,
  cargo:/^(货物名称|货品名称|中文品名|物品名称|品名|货物描述|货名|货物|产品名称|descriptionofgoods|goodsdescription|commodity|itemname|productname|goods|description|cargo|product|груз|наименование(?:товара|груза)?)$/,
  weight:/^(?:总计?|合计|total|итого)?(?:毛重|重量|grossweight|grosswt|gw|weight|весбрутто|массабрутто)(?:合计)?(?:公斤|千克|吨|公吨|kgs?|tonnes?|tons?|mt|t|кг|т)?$/,
  pieces:/^(?:总计?|合计|total|итого)?(?:包装件数|包装数量|件数|箱数|包装数|numberofpackages|packages?|pkgs?|packagesqty|cartons?|ctns?|pcs|quantity|qty|数量|места?|колвомест|количествомест|числомест)(?:箱|件|pcs|ctns|шт)?$/,
};
function key(s) {
  const title = s.toLowerCase().replace(/[\s_.:：/()[\],-]/g,'');
  return Object.keys(labels).find(k=>labels[k].test(title));
}
function amount(k, value, header, lang) {
  const m = value.match(/^([\d\s,.]+)\s*(.*)$/);
  if(!m) return;
  let number = m[1].replace(/\s/g,'');
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(number) && lang!=='ru') number=number.replaceAll(',','');
  else number=number.replace(',','.');
  if(!/^\d{1,10}(?:\.\d{1,5})?$/.test(number) || Number(number)<=0) return;
  const n = Number(number), suffix = m[2].toLowerCase();
  if(k==='pieces') {
    if(!Number.isInteger(n) || !/^(?:箱|件|包|托盘|托|木箱|cartons?|ctns?|pcs|pkgs?|шт\.?|мест[ао]?)?$/.test(suffix)) return;
    return [n,suffix || ((/箱|ctn|carton/i.test(header) ? ['箱',' cartons',' кор.'] : ['件',' pcs',' мест'])[lang==='zh'?0:lang==='ru'?2:1])];
  }
  const unit = suffix || header.toLowerCase().match(/公斤|千克|公吨|吨|kgs?|tonnes?|tons?|mt|\bt\b|кг|\bт\b/)?.[0];
  if (/^(公斤|千克|kgs?|кг)$/.test(unit)) return [n,'kg'];
  if (/^(公吨|吨|tonnes?|tons?|mt|t|т)$/.test(unit)) return [n,lang==='zh'?'吨':' t'];
}
function parseFields(rows, lang) {
  const fields = {from:'', to:'', cargo:'', pieces:'', weight:''};
  const cargo = new Set(), totals = {weight:[], pieces:[]}, uncertain = new Set();
  let header;
  function save(k, v, label, item=false) {
    if (!v || key(v) || /^(?:合计|总计|小计|total|subtotal|итого)$/i.test(v)) return;
    if (k==='cargo') { cargo.add(v.slice(0,100)); return; }
    if (!(k in totals)) { fields[k] ||= v.slice(0,90); return; }
    const a = amount(k,v,label,lang);
    if(!a) { uncertain.add(k); return; }
    if(item) totals[k].push(a);
    else fields[k] = a[0]+a[1];
  }
  for (const row of rows) {
    const headers = row.map(key);
    if (headers.filter(Boolean).length>=2 && headers.some((h,i)=>h && headers[i+1])) {
      header = row.map((title,i)=>({title,k:headers[i]})); continue;
    }
    let named = false;
    row.forEach((cell,i)=>{
      const [label,...rest] = cell.split(':');
      const k = key(label);
      if(!k) return;
      named = true;
      save(k, rest.join(':').trim() || row.slice(i+1).find(Boolean), label);
    });
    if(named) continue;
    if(row.some(s=>/^(备注|说明|remarks?|notes?|примечани)/i.test(s))) header = undefined;
    if (!header || row.some(s=>/^(小计|subtotal)$/i.test(s))) continue;
    const total = row.some(s=>/^(合计|总计|grand total|total|итого)[:\s]*$/i.test(s));
    header.forEach(({k,title},i)=>{
      if (!k || (total && !(k in totals))) return;
      if (k in totals && !row[i]) uncertain.add(k);
      save(k,row[i],title,!total);
    });
    if (total) header = undefined;
  }
  fields.cargo = [...cargo].slice(0,5).join(lang==='zh'?'、':', ');
  for(const [k,items] of Object.entries(totals)) {
    if (!fields[k] && !uncertain.has(k) && items.length && items.every(a=>a[1]===items[0][1])) {
      fields[k] = Number(items.reduce((total,a)=>total+a[0],0).toFixed(5))+items[0][1];
    }
  }
  return fields;
}

async function ocr(canvas, ctx) {
  ctx.scanned = true;
  const {default: api} = await import('./vendor/tesseract.esm.min.js');
  if(ctx.closed) stop('cancel');
  if(!ctx.worker) {
    ctx.worker = await api.createWorker(({zh:'chi_sim+eng', en:'eng', ru:'rus+eng'})[ctx.lang], 1, {
      workerPath: vendor+'worker.min.js', workerBlobURL: false,
      corePath: vendor+'tesseract-core-lstm.wasm.js', langPath: vendor,
      cacheMethod: 'none', errorHandler: ()=>{},
    });
    if(ctx.closed) { ctx.worker.terminate(); stop('cancel'); }
    await ctx.worker.setParameters({tessedit_pageseg_mode:'6', preserve_interword_spaces:'1'});
  }
  const {data} = await ctx.worker.recognize(canvas);
  return textRows(data.text);
}
async function imageRows(bytes, ctx) {
  const starts = (...b)=>b.every((v,i)=>v===bytes[i]);
  const type = starts(137,80,78,71,13,10,26,10) ? 'png' : starts(255,216,255) ? 'jpeg' :
    starts(82,73,70,70) && String.fromCharCode(...bytes.slice(8,12))==='WEBP' ? 'webp' : '';
  if(!type) stop('format');
  const image = await createImageBitmap(new Blob([bytes], {type:'image/'+type}));
  const canvas = document.createElement('canvas');
  try {
    if (image.width*image.height > 24e6) stop('limit');
    const scale = Math.min(1, 2200/Math.max(image.width,image.height));
    canvas.width=Math.ceil(image.width*scale);
    canvas.height=Math.ceil(image.height*scale);
    const pen = canvas.getContext('2d');
    pen.fillStyle = 'white'; pen.fillRect(0,0,canvas.width,canvas.height);
    pen.drawImage(image,0,0,canvas.width,canvas.height);
    return await ocr(canvas,ctx);
  } finally { image.close(); canvas.width=canvas.height=0; }
}
function pdfRows(items) {
  const lines=[];
  for (const part of items) {
    if (!part.str?.trim()) continue;
    const [, , , ,x,y]=part.transform;
    const prev=lines.at(-1);
    if(!prev || Math.abs(y-prev.y)>3) lines.push({y,cells:[]});
    const line=lines.at(-1);
    const gap=x-line.end;
    if(gap>=0 && gap<Math.max(2,part.height*0.7)) {
      line.cells[line.cells.length-1]+=(gap>1?' ':'')+part.str;
    } else line.cells.push(part.str);
    line.end=x+part.width;
  }
  return lines.map(l=>l.cells.map(tidy));
}
async function pdf(bytes,ctx) {
  const pdfjs=await import('./vendor/pdf.min.mjs');
  if(ctx.closed) stop('cancel');
  pdfjs.GlobalWorkerOptions.workerSrc=vendor+'pdf.worker.min.mjs';
  ctx.pdf = pdfjs.getDocument({
    data:bytes, isEvalSupported:false, enableXfa:false, verbosity:0,
    maxImageSize:24e6, canvasMaxAreaInBytes:24e6,
    standardFontDataUrl:vendor+'standard_fonts/', cMapUrl:vendor+'cmaps/', wasmUrl:vendor+'wasm/',
  });
  const doc=await ctx.pdf.promise;
  if(doc.numPages>3) stop('pages');
  const rows=[];
  for(let pageNum=1;pageNum<=doc.numPages;pageNum++) {
    const page=await doc.getPage(pageNum);
    const {items}=await page.getTextContent();
    if(items.length>15000) stop('limit');
    const lines=pdfRows(items);
    if(lines.flat().join('').trim().length>=8) rows.push(...lines);
    else {
      const canvas=document.createElement('canvas');
      const view=page.getViewport({scale:1});
      const viewport=page.getViewport({scale:Math.min(3,2000/Math.max(view.width,view.height))});
      canvas.width=Math.ceil(viewport.width); canvas.height=Math.ceil(viewport.height);
      try {
        await page.render({canvas,viewport}).promise;
        rows.push(...await ocr(canvas,ctx));
      } finally { canvas.width=canvas.height=0; }
    }
    page.cleanup();
  }
  return rows;
}

async function read(file,ctx) {
  const ext=file.name?.split('.').pop().toLowerCase();
  if (!file.size || file.size>10*MB) stop('size');
  if(!['xlsx','txt','csv','pdf','png','jpg','jpeg','webp'].includes(ext)) stop('format');
  const bytes=new Uint8Array(await file.arrayBuffer());
  let rows;
  if(ext==='xlsx') rows=await spreadsheet(bytes);
  else if(ext==='pdf') rows=await pdf(bytes,ctx);
  else if(ext==='csv'||ext==='txt') {
    if(bytes.length>MB) stop('limit');
    let value;
    try { value=new TextDecoder('utf-8',{fatal:true}).decode(bytes); }
    catch { value=new TextDecoder(ctx.lang==='ru'?'windows-1251':'gb18030',{fatal:true}).decode(bytes); }
    rows=ext==='csv'?csv(value):textRows(value);
  } else rows=await imageRows(bytes,ctx);
  if(rows.length>1000 || rows.some(row=>row.length>100)) stop('limit');
  const fullText = rows.map(r=>r.join('  ').trim()).join('\n').trim();
  if(!fullText) stop('empty');
  const warnings = [ext==='xlsx' && 'sheet', ctx.scanned?'ocr':'check', fullText.length>5000 && 'cut'];
  return {text:fullText.slice(0,5000), fields:parseFields(rows,ctx.lang),
    warning:warnings.filter(Boolean).map(ctx.say).join(ctx.lang==='zh'?'':' ')};
}

window.HPFreadPacking = async (file,lang='zh',signal) => {
  const i = lang==='zh'?0:lang==='ru'?2:1;
  const ctx = {lang:['zh','en','ru'][i],say:k=>messages[k][i]};
  let timer,cancel;
  try {
    if(signal?.aborted) stop('cancel');
    const deadline=new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(new LocalError('timeout')),75000);
      cancel=()=>reject(new LocalError('cancel'));
      signal?.addEventListener('abort',cancel,{once:true});
    });
    return await Promise.race([read(file,ctx),deadline]);
  } catch(err) {
    throw new Error(ctx.say(err instanceof LocalError?err.message:'failed'));
  } finally {
    ctx.closed=true;
    clearTimeout(timer);
    if(cancel) signal?.removeEventListener('abort',cancel);
    ctx.pdf?.destroy().catch(()=>{});
    ctx.worker?.terminate();
  }
};
