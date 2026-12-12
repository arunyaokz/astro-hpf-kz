import './flow.css';
import { say, labels, title, closeLabel, privateNote } from './copy.js';
import { draftLimits, stageDraft } from './handoff';
  const dlg = document.createElement('dialog');
  dlg.className = 'inq';
  dlg.setAttribute('aria-labelledby', 'inq-title');
  document.body.append(dlg);

  const cities = 'Suzhou|Ningbo|Qingdao|Duisburg|Xi.an|Hong Kong|Urumqi|Beijing|Chengdu|Kazakhstan|Germany|Europe|China|Шанха[йя]|Гуанчжоу|Шэньчжэн[ья]?|Сучжоу|Урумчи|Пекин[а]?|Сиань|Гамбург[а]?|Дуйсбург[а]?|Казахстан[а]?|Кита[йя]|Астан[ыу]|Европ[ау]|Германи[яюи]|阿拉木图州|阿拉木图|阿斯塔纳|努尔苏丹|奇姆肯特|卡拉干达|阿克套|阿特劳|阿克托别|阿拉套|霍尔果斯|阿拉山口|乌鲁木齐|连云港|鹿特丹|汉堡|杜伊斯堡|华沙|法兰克福|布达佩斯|布拉格|巴黎|米兰|柏林|马德里|伦敦|第比利斯|巴库|伊斯坦布尔|塔什干|比什凯克|莫斯科|明斯克|喀什|伊宁|郑州|苏州|广州|深圳|东莞|佛山|上海|北京|天津|西安|重庆|成都|宁波|青岛|义乌|金华|杭州|南京|无锡|武汉|长沙|合肥|昆山|南通|常州|济南|厦门|大连|石家庄|太原|徐州|潍坊|临沂|泉州|温州|兰州|西宁|哈尔滨|长春|沈阳|福州|绍兴|南宁|昆明|珠海|中山|洛阳|南昌|淄博|长沙|贵阳|新疆|浙江|山东|广东|江苏|哈萨克斯坦|格鲁吉亚|阿塞拜疆|土耳其|乌兹别克斯坦|吉尔吉斯斯坦|中国|德国|西班牙|波兰|意大利|法国|欧洲|荷兰|英国|俄罗斯|Almaty|Astana|Hamburg|Shanghai|Shenzhen|Guangzhou|Алматы|Астана';
  const eu = /欧洲|德国|法国|意大利|荷兰|西班牙|波兰|英国|汉堡|鹿特丹|华沙|柏林|巴黎|米兰|马德里|伦敦|布达佩斯|法兰克福|布拉格|杜伊斯堡|Hamburg|Duisburg|Europe|Germany|Дуйсбург|Германи|Европ|Гамбург/i;
  const cn = /中国|深圳|西安|广州|苏州|上海|宁波|义乌|成都|重庆|天津|北京|杭州|南京|东莞|乌鲁木齐|青岛|武汉|郑州|无锡|佛山|昆山|南通|常州|Shenzhen|Guangzhou|Shanghai|Suzhou|China|Ningbo|Qingdao|Xi.an|Beijing|Chengdu|Urumqi|Шанха|Гуанчжоу|Шэньчжэн|Сучжоу|Урумчи|Пекин|Сиань|Кита/i;
  const kz = /哈萨克|阿拉木图|阿斯塔纳|奇姆肯特|卡拉干达|阿克套|阿克托别|阿拉套|阿特劳|Almaty|Astana|Алматы|Астан|Kazakhstan|Казахстан/i;
  const esc = value => String(value).replace(/[&<>"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
  const arrow = '<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
  const copyIcon = '<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16a2 2 0 0 1-1-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2"/></svg>';
  function extract(raw) {
    const places = [...raw.matchAll(new RegExp(cities, 'gi'))];
    // Classify the words immediately before each known place. An earlier “to ship”
    // or “в начале недели” is not a route delimiter. Never promote a via point.
    const stops=[];
    let end=0;
    for (const hit of places) {
      const prefix=raw.slice(end,hit.index).trimEnd();
      const prev=stops.at(-1);
      end=hit.index+hit[0].length;
      if (prev && !prefix && /^(中国|欧洲|哈萨克斯坦|德国|意大利|法国|荷兰|英国|波兰|西班牙|江苏|浙江|广东|山东|新疆)$/.test(prev.name)) {
        prev.name=hit[0];
        continue;
      }
      const role=/(?:经由|经过|途经|经|中转|(?:^|\s)(?:via|through|через))$/i.test(prefix) ? 'via'
        : /(?:从|由|(?:^|\s)(?:from|из|от))$/i.test(prefix) ? 'from'
        : /(?:运往|发往|送往|到达|发到|运到|送到|送至|发至|运至|到|至|→|—>|->|(?:^|\s)(?:to|into|в|до))$/i.test(prefix) ? 'to' : '';
      stops.push({name:hit[0],role});
    }
    const endpoints=stops.filter(stop=>stop.role!=='via');
    const origin=endpoints.find(stop=>stop.role==='from');
    const destination=endpoints.find(stop=>stop.role==='to');
    let from=origin?.name || '';
    let to=destination?.name || '';
    if (!from && destination && endpoints.indexOf(destination)===1 && !endpoints[0].role) from=endpoints[0].name;
    if (!from && !to && endpoints.length===2 && endpoints[0].name!==endpoints[1].name) {
      [from,to]=endpoints.map(stop=>stop.name);
    }
    // Preserve short, unlisted Chinese endpoints only when explicitly marked.
    const generic = /(?:月|周|年底|天内|下旬|上旬|之前|前$|今天|明天|后天|希望|尽快|货物|设备|货架|木箱|工厂|厂区|仓库|库房|现场|门店|客户|园区|公司|目的地|起运地|发货地|办公室|收货人|项目|分批|交付|交期|批次|港口|地址|未定|待定|经|到|至)/;
    const namedFrom=raw.match(/(?:从|由)([\u4e00-\u9fa5]{2,6}?)(?:出发|发货|发车|发往|运往|运到|到|至)/)?.[1];
    const namedTo=raw.match(/(?:送往|运往|发往|到|至)([\u4e00-\u9fa5]{2,8}?)(?:[，。\s,]|$)/)?.[1];
    if(!from && namedFrom && !generic.test(namedFrom)) from=namedFrom;
    if(!to && namedTo && !generic.test(namedTo)) to=namedTo;
    const cargo = raw.match(/(?:仓库|仓储|重型)?货架|(?:大型|工程|机械|工业|生产|医疗|机电|矿山|光伏|电力|成套|自动化|二手)?设备|工程机械|机械配件|机械|机床|备件|汽车零部件|汽车配件|零配件|配件|瓷砖|汽车|钢材|管材|电子产品|日用品|服装|纺织品|面料|五金|水果|蔬菜|冷冻食品|冻肉|食品|家电|家具|建材|灯具|门窗|电缆|电池|叉车|挖掘机|轮胎|普货|木箱|machinery|equipment|machines?|spare parts|auto parts|tyres?|racks?|shelving|textiles?|electronics|furniture|оборудование|станки|техника|стеллажи|запчасти|автозапчасти|мебель|текстиль|электроника/i);
    return {raw, from: from || '', to: to || '', cargo: cargo?.[0] || '', weight: raw.match(/(?:总重(?:约)?\s*)?\d+(?:[.,]\d+)?\s*(?:吨|公斤|千克|kg\b|kgs\b|tonnes?\b|tons?\b|t\b|кг|тонн[ыа]?|т(?=\s|$|[.,]))/i)?.[0].replace(/^总重\s*/, '') || '', pieces: raw.match(/\d+\s*(?:个?木箱|个?托盘|件|箱|卷|包|pallets?|boxes|cartons?|crates?|мест[ао]?|ящик(?:ов|а)?|паллет[ыа]?)/i)?.[0] || '', more: ''};
  }

let state, context, page, previousOverflow;
const keys = ['from','to','cargo','weight','pieces','more'];
const limits = {from:500,to:500,cargo:120,weight:100,pieces:100,more:500};
const steps = say(['确认需求','初步方案','询价预览'],['Details','Plan','Preview'],['Груз','План','Заявка']);
const titles = say(['核对这票货的信息','发运前的准备清单','预览询价单'],['Check your shipment details','Before dispatch','Review your enquiry'],['Проверьте сведения о грузе','Что уточнить перед отправкой','Проверьте заявку']);
function plan() {
  const {from,to,cargo} = state;
  const machines = /设备|机械|机床|叉车|挖掘|machin|equipment|оборудован|станк|техник/i.test(cargo);
  const rack = /货架|стеллаж|rack|shelving/i.test(cargo);
  const west = (eu.test(to) && (cn.test(from)||kz.test(from))) || (eu.test(from) && (cn.test(to)||kz.test(to))) || /里海|巴库|第比利斯|Caspian|Каспи/i.test(from+to);
  const cross = (cn.test(from) && kz.test(to)) || (cn.test(to) && kz.test(from));
  const route = !from || !to
    ? say('请先补充起运地和目的地，再核对可用线路。','Add both locations to narrow down the route.','Уточните пункты отправления и доставки, чтобы подобрать маршрут.')
    : west ? say('可比较跨里海联运与其他可行线路，重点核对船期、换装和末段衔接。','Compare the Trans-Caspian route with alternatives. Check sailings, transfers and the final delivery slot.','Сравните маршрут через Каспий с другими вариантами. Уточните расписание паромов, перегрузки и доставку до склада.')
    : kz.test(from) && kz.test(to) ? say('可先核对哈萨克斯坦境内公路配送的提送地址、收货时段和装卸条件。','For delivery within Kazakhstan, check pickup and delivery addresses, time slots and unloading equipment.','Для рейса по Казахстану уточните адреса, время приёмки и условия погрузки и разгрузки.')
    : cross ? say('可先询中哈公路运输。若交期有弹性，可同步比较铁路与两端短驳。','Start with a road quote between China and Kazakhstan. If dates are flexible, compare rail including local haulage.','Сначала запросите ставку на автоперевозку между Китаем и Казахстаном. Если сроки позволяют, сравните с железной дорогой с учётом подвоза и вывоза.')
    : say('先核对两地是否在可服务范围内，再确认提货与交付条件。','Confirm coverage for both locations before arranging pickup and delivery.','Уточните возможность перевозки между этими пунктами, затем согласуйте забор и доставку.');
  const ask = rack ? say('最长一捆货架，包装后有多长？','How long is the longest packed bundle?','Какова длина самой длинной связки в упаковке?')
    : machines ? say('最重的一件设备，连包装有多重？','What does the heaviest packed unit weigh?','Сколько весит самое тяжёлое место с упаковкой?')
    : west ? say('最晚哪一天要送到？','What is the latest acceptable delivery date?','К какому числу нужно доставить груз?')
    : say('包装后单件有多大？','What are the packed dimensions per unit?','Каковы габариты одного места в упаковке?');
  const checklist = [
    [say('请发货方确认','At pickup','У отправителя'),rack ? say('列出每捆尺寸、毛重和对应安装区，确认首批立柱、横梁及配件能否配套。','Group uprights, beams and fittings by installation area and list the size and weight of each bundle.','Распределите стойки, балки и крепёж по зонам монтажа. Укажите габариты и вес брутто каждой связки.')
      : machines ? say('准备每件设备的包装尺寸、毛重、吊点照片和装车条件，供核对车型。','Provide packed dimensions, gross weights, lifting point photos and loading arrangements for each machine.','Укажите габариты в упаковке, вес брутто, приложите фото точек строповки и опишите условия погрузки.')
      : say('准备品名、包装件数、长宽高和毛重，注明能否堆叠及温控需求。','List the goods, package count, dimensions and gross weight. Specify stacking and temperature restrictions.','Укажите наименование, число мест, габариты и вес брутто. Уточните возможность штабелирования и температурный режим.')],
    [say('请收货方确认','At delivery','У получателя'),machines ? say('核对厂门净高、车辆进出限制、卸货设备和预约要求。','Check gate clearance, vehicle restrictions, lifting equipment and booking requirements.','Проверьте высоту ворот, ограничения на въезд, технику для разгрузки и порядок бронирования.')
      : say('核实收货地址、入场时段、卸货设备及临时存放空间。','Confirm the address, delivery slot, unloading equipment and temporary storage space.','Уточните адрес, время приёмки, наличие разгрузочной техники и места для временного хранения.')],
    [say('请 HPF 核对','Ask HPF to verify','Что уточнить у HPF'),west ? say('逐段核对运力、换装与报价有效期，列清港杂费和等待费。','Check capacity and transfers on each leg, quote validity, port charges and waiting fees.','Уточните наличие транспорта, перегрузки, срок действия ставки, портовые сборы и оплату простоя.')
      : say('确认可用运力与单证要求，分列提货、干线、送达和等待费用。','Check capacity and documents. Request separate pickup, line-haul, delivery and waiting costs.','Уточните наличие транспорта и документы. Попросите отдельно указать стоимость забора, основного рейса, доставки и простоя.')]
  ];
  return {ask,route,checklist};
}
const btn = (action, content, primary=false) => '<button type="button" data-act="'+action+'" class="'+(primary?'inq-primary':'inq-secondary')+'">'+content+'</button>';
const pending = say('待确认','To confirm','Уточняется');
const optional = say('选填','Optional','Необязательно');
function confirmedInfo(fields=keys) {
  return fields.map(key => labels[key]+' — '+(state[key] || pending)).join('\n');
}
function summary(){
  return [title,confirmedInfo(['from','to','cargo']),state.draft].filter(Boolean).join('\n');
}
const aiLabels = {
  from:labels.from, to:labels.to, cargo:labels.cargo,
  weight:labels.weight, pieces:labels.pieces,
  volume:say('总体积','Total volume','Общий объём'),
  dimensions:say('包装尺寸','Packed dimensions','Габариты в упаковке'),
  ready:say('可提货时间','Ready for collection','Когда груз готов'),
  window:say('期望到达时间','Requested delivery','Желаемый срок доставки'),
  service:say('所需服务','Services needed','Какие услуги нужны'),
  notes:labels.more,
};
const aiKeys = Object.keys(aiLabels);
const noteKeys = ['weight','pieces','volume','dimensions','ready','service','notes'];
const aiTitle = say('运输询价单','Freight enquiry','Заявка на перевозку');
const aiSteps = say(['核对信息','询价单'],['Check details','Enquiry'],['Проверка данных','Заявка']);
const aiLimit = key => key==='cargo' ? draftLimits.cargo : 500;
const fieldText = (key,value) => typeof value==='string'
  ? (key==='notes' ? value.replace(/\r\n?/g,'\n') : value.replace(/[\r\n]+/g,' ')).trim() : '';
function aiData() {
  return Object.fromEntries(aiKeys.map(k=>[k,state[k]]));
}
function aiLines(keys) {
  return keys.filter(k=>state[k]).map(k=>aiLabels[k]+' — '+state[k]).join('\n');
}
function aiSummary(){
  return [aiTitle,...aiKeys.map(k=>aiLabels[k]+' — '+(state[k]||pending))].join('\n');
}
function saveJson() {
  const data=new Blob([JSON.stringify(aiData(),null,2)+'\n'],{type:'application/json;charset=utf-8'});
  const url=URL.createObjectURL(data);
  const link=document.createElement('a');
  link.download='HPF-freight-enquiry.json';
  link.href=url;
  dlg.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function aiReview() {
  const instructions = say('请核对 AI 整理的内容。不确定的项目可留空。','Check the AI draft. Leave anything you’re unsure about blank.','Проверьте данные, которые собрал ИИ. Если чего-то не знаете, оставьте поле пустым.');
  const conflictHint=say('说法不一致，请选一项或直接修改。','These values differ. Choose one or type a correction.','Данные расходятся. Выберите вариант или укажите верное значение.');
  const guidedHint=say('已保留您手改的内容，也可选择下方的表单结果。','Your edit is still in the field. Select the value below to use the latest form details.','В поле сохранена ваша правка. Чтобы взять новые данные из формы, выберите вариант ниже.');
  const fields=aiKeys.map(k=>{
    const id='inq-'+k;
    const options=state.choices[k];
    const controls='id="'+id+'" name="'+k+'" maxlength="'+aiLimit(k)+'" autocomplete="off" placeholder="'+pending+'"'+(options?' aria-describedby="'+id+'-hint"':'');
    const field=k==='notes'?'<textarea '+controls+' rows="2">'+esc(state[k])+'</textarea>':'<input '+controls+' value="'+esc(state[k])+'">';
    const choices=options?'<div class="inq-diff"><p id="'+id+'-hint">'+(context.ai.alternatives?.[k]?guidedHint:conflictHint)+'</p>'+options.map((s,i)=>
      '<button type="button" data-act="choose" data-key="'+k+'" data-index="'+i+'" aria-pressed="'+(s===state[k])+'">'+esc(s)+'</button>').join('')+'</div>':'';
    return '<div class="inq-field'+(k==='notes'||options?' inq-wide':'')+'"><label for="'+id+'">'+aiLabels[k]+'</label>'+field+choices+'</div>';
  }).join('');
  return '<p class="inq-sub">'+instructions+'</p><div class="inq-fields">'+fields+'</div>';
}
function aiPreview() {
  return '<dl class="inq-record">'+aiKeys.map(k=>'<div><dt>'+aiLabels[k]+'</dt><dd'+(state[k]?'':' class="inq-missing"')+'>'+esc(state[k]||pending)+'</dd></div>').join('')+'</dl>';
}
function render(){
  const ai=!!context.ai;
  const p=ai?null:plan();
  const inputs=keys.slice(0,5).map(key=>'<label>'+labels[key]+'<input autocomplete="off" name="'+key+'" maxlength="'+limits[key]+'" placeholder="'+pending+'" value="'+esc(state[key])+'"></label>').join('');
  const progress = '<div class="inq-progress">'+(ai?aiSteps:steps).map((label,i)=>'<span '+(i===page?'aria-current="step"':'')+'><b>'+(i+1)+'</b>'+label+'</span>').join('<i></i>')+'</div>';
  const headline = '<header><div><span>HPF<span class="inq-dot">.</span></span>'+title+'</div>'+btn('close','<svg width="18" height="18" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>')+'</header>';
  let content,buttons;
  dlg.classList.toggle('inq-structured',ai);
  if(ai && page===0) {
    content=aiReview();
    buttons=btn('edit',say('返回编辑','Back','Назад'))+btn('next',say('预览询价单','Preview enquiry','Проверить заявку')+arrow,true);
  } else if(ai) {
    content=aiPreview();
    buttons=btn('back',say('修改信息','Edit','Изменить'))+btn('copy',copyIcon+say('复制询价单','Copy','Копировать'))+
      btn('download',say('下载 JSON','Download JSON','Скачать JSON'))+btn('contact',say('填写联系方式','Contact details','К контактам')+arrow,true);
  } else if(page===0) {
    content='<div class="inq-raw">'+esc(state.raw)+'</div><div class="inq-fields">'+inputs+'</div><label class="inq-ask"><span>'+p.ask+'</span><small>'+optional+'</small><input name="more" maxlength="500" value="'+esc(state.more)+'"></label>';
    buttons=btn('edit',say('返回编辑','Back','Назад'))+btn('next',say('查看初步方案','See the plan','Посмотреть план')+arrow,true);
  } else if(page===1){
    content='<div class="inq-route"><strong>'+esc(state.from||labels.from)+' '+arrow+' '+esc(state.to||labels.to)+'</strong><p>'+p.route+'</p></div><ol>'+p.checklist.map(([name,desc])=>'<li><strong>'+name+'</strong><p>'+desc+'</p></li>').join('')+'</ol><p class="inq-disclaim">'+say('实际路线、运价和交付时间由业务团队核实。','Our team will confirm the route, price and delivery date.','Маршрут, ставку и сроки подтвердит менеджер.')+'</p>';
    buttons=btn('back',say('修改需求','Edit','Изменить'))+btn('copy-list',say('复制清单','Copy list','Скопировать список'))+btn('next',say('预览询价单','Preview','К заявке')+arrow,true);
  } else {
    state.draft ??= [confirmedInfo(['weight','pieces','more'].filter(key=>state[key])),state.notes].filter(Boolean).join('\n');
    content='<div class="inq-raw">'+esc(confirmedInfo(['from','to','cargo']))+'</div><p class="inq-sub">'+say('可编辑补充说明。请核对内容，删去不需要发送的个人或单据信息。','Edit the notes below. Remove any personal or document details you don’t want to share.','Проверьте примечания и удалите лишние сведения из документов и личные данные.')+'</p><label>'+labels.more+'<textarea name="draft" rows="6">'+esc(state.draft)+'</textarea></label>';
    buttons=btn('back',say('返回方案','Back','Назад'))+btn('copy',copyIcon+say('复制询价单','Copy','Копировать'))+btn('contact',say('填写联系方式','Contact details','К контактам')+arrow,true);
  }
  const heading=ai ? (page===0?titles[0]:aiTitle):titles[page];
  dlg.innerHTML=headline+'<section class="inq-body">'+progress+'<h2 id="inq-title" tabindex="-1">'+heading+'</h2>'+content+'</section><footer><div class="inq-acts">'+buttons+'</div><div role="status">'+privateNote+'</div></footer>';
  dlg.querySelector('header button').setAttribute('aria-label',closeLabel);
  if(!dlg.open) dlg.showModal();
  dlg.querySelector('h2').focus({preventScroll:true});
  dlg.scrollTop=0;
}
function status(text) {
  const line=dlg.querySelector('[role=status]');
  line.textContent=text;
  line.classList.add('inq-notice');
}
async function copy(text){
  try { await navigator.clipboard.writeText(text); }
  catch {
    const box=document.createElement('textarea');
    box.value=text;
    box.setAttribute('aria-label',title);
    box.className='inq-clip';
    dlg.append(box);
    box.select();
    let ok=false;
    try{ok=document.execCommand('copy')}catch{}
    if(!ok) {
      box.className='';
      box.rows=5;
      dlg.querySelector('footer').prepend(box);
      box.select();
      return status(say('请手动复制选中的内容。','Copy the selected text.','Скопируйте выделенный текст.'));
    }
    box.remove();
  }
  status(say('已复制到剪贴板。','Copied to clipboard.','Текст скопирован.'));
}
function handoff(){
  const draft = {
    origin:state.from, destination:state.to, cargo:state.cargo,
    window:context.ai?state.window:'',
    message:context.ai?aiLines(noteKeys):state.draft.trim()
  };
  if(draft.message.length>draftLimits.message) return status(say('补充信息含字段名最多 2500 字，请返回精简后再继续。','Go back and shorten the additional details to 2,500 characters including labels.','Сократите дополнительные сведения до 2500 знаков вместе с названиями полей.'));
  try {
    stageDraft(context.language,draft);
    location.assign(context.contact);
  } catch {
    status(say('浏览器无法暂存，请先复制询价单。','Browser storage is unavailable. Copy your enquiry first.','Скопируйте заявку. Браузер не разрешил сохранить данные.'));
    const link=document.createElement('a');
    link.href=context.contact;
    link.textContent=say('打开空白表单','Open a blank form','Открыть пустую форму');
    dlg.querySelector('[role=status]').append(' ',link);
  }
}
dlg.addEventListener('input',e=>{
  const {name,value}=e.target;
  if(context.ai) {
    if(!aiKeys.includes(name)) return;
    state[name]=fieldText(name,value);
    context.onReviewEdit?.(name,state[name]);
    for(const choice of e.target.parentElement.querySelectorAll('[data-act=choose]')) {
      choice.setAttribute('aria-pressed',String(state[name]===choice.textContent));
    }
    return;
  }
  if(name==='draft') state.draft=value;
  if(keys.includes(name)){
    state[name]=value.trim();
    if(name==='weight'||name==='pieces'||name==='more') state.draft=undefined;
    dlg.querySelector('.inq-ask span').textContent=plan().ask;
  }
});
dlg.addEventListener('click', e=>{
  const act=e.target.closest('[data-act]')?.dataset.act;
  if(act==='close') dlg.close();
  if(act==='edit') {dlg.close();document.documentElement.style.overflow=previousOverflow;context.back();}
  if(act==='choose' && context.ai) {
    const {key,index}=e.target.closest('button').dataset;
    const input=dlg.querySelector('#inq-'+key);
    input.value=state.choices[key][index];
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.focus();
  }
  if(act==='next'||act==='back') {
    if(context.ai && page===0) {
      const long=aiKeys.find(k=>state[k].length>aiLimit(k));
      if(long) {
        dlg.querySelector('#inq-'+long).focus();
        return status(aiLabels[long]+say('超出长度限制，请精简。',' is too long. Shorten this field.',' — сократите значение.'));
      }
    }
    page+=act==='next'?1:-1;render();
  }
  if(act==='copy') copy(context.ai?aiSummary():summary());
  if(act==='download' && context.ai) saveJson();
  if(act==='contact') handoff();
  if(act==='copy-list') copy([titles[1],confirmedInfo(),plan().route,...plan().checklist.map(([a,b])=>a+' — '+b)].join('\n\n'));
  if(e.target===dlg) {
    const {left,right,top,bottom}=dlg.getBoundingClientRect();
    if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom) dlg.close();
  }
});
dlg.addEventListener('close',()=>{if(!document.querySelector('dialog[open]'))document.documentElement.style.overflow=previousOverflow;});
export function resetInquiry(){state=undefined;}
export function startInquiry(raw,ctx) {
  context=ctx;
  if(ctx.ai) {
    // A fresh answer can change the result even when the original description did not change.
    const signature=JSON.stringify([raw,ctx.ai.revision,ctx.ai.fields,ctx.ai.conflicts,ctx.ai.edits,ctx.ai.alternatives,ctx.ai.turns]);
    if(state?.signature!==signature) {
      state={signature,choices:{}};
      for(const k of aiKeys) {
        const conflict=ctx.ai.conflicts?.find(c=>c.key===k);
        state[k]=fieldText(k,ctx.ai.edits?.[k] ?? (conflict?'':ctx.ai.fields?.[k]));
        if(conflict) {
          state.choices[k]=[...new Set((conflict.values||[]).map(value=>fieldText(k,value)).filter(Boolean))];
        } else if(ctx.ai.alternatives?.[k]) {
          state.choices[k]=[fieldText(k,ctx.ai.alternatives[k])];
        }
      }
    }
  } else if(!state || state.signature || state.raw!==raw){
    const manual=extract(ctx.text);
    const voice=extract(ctx.voice);
    const sheet=extract(ctx.sheet);
    state=extract(raw);
    for(const key of keys.slice(0,5)) {
      state[key]=String(manual[key]||ctx.values[key]||ctx.voiceFields[key]||voice[key]||sheet[key]||'').slice(0,limits[key]);
    }
    // Carry only editable customer notes, never the original sheet, into the enquiry.
    state.notes=[ctx.text,ctx.voice].filter(Boolean).join('\n');
  }
  page=0;
  if(!dlg.open)previousOverflow=document.documentElement.style.overflow;
  document.documentElement.style.overflow='hidden';
  render();
}
