import './assistant.css';
import './guided-view.css';
import {say, labels} from './copy.js';
import {planGuide} from './guided-model.js';
import {mountGuide} from './guided-view.js';

const names={
  from:labels.from,to:labels.to,cargo:labels.cargo,weight:labels.weight,pieces:labels.pieces,
  volume:say('体积','Volume','Объём'),dimensions:say('包装尺寸','Dimensions','Габариты'),
  ready:say('备货时间','Ready date','Готовность'),window:say('期望到达','Delivery date','Срок доставки'),
  service:say('服务需求','Services','Услуги'),notes:labels.more,
};
const required = {
  from:say('从哪里提货？','Where should we collect the goods?','Где забрать груз?'),
  to:say('要送到哪里？','Where should we deliver?','Куда доставить груз?'),
  cargo:say('要运的是什么货物？','What goods are you shipping?','Что везём?'),
  weight:say('包装后总重是多少？请注明单位。','What is the gross weight, including units?','Какой вес брутто? Укажите единицы измерения.'),
  pieces:say('包装后一共多少件？','How many packages are there?','Сколько грузовых мест?'),
  window:say('希望什么时候送到？','When do you need delivery?','Когда нужно доставить груз?')
};
const editLabel=say('修改原始信息','Edit request','К исходным данным');
const manualLabel=say('手动核对','Review manually','Проверить вручную');
const retryLabel=say('重试','Try again','Повторить');
const guideLabels={
  equipment:say('补充设备信息','Add equipment details','Уточнить данные об оборудовании'),
  racks:say('补充货架信息','Add racking details','Уточнить данные о стеллажах'),
  general:say('补充货物信息','Add shipment details','Дополнить данные о грузе'),
};
const genericFailure=say('AI 暂时无法整理，原内容已保留。可重试或手动核对。','AI is unavailable. Your text is still here. Try again or review it manually.','ИИ пока недоступен. Введённый текст сохранён. Повторите попытку или проверьте данные вручную.');
const conflictLabel=key=>say(names[key]+'有不同说法，请确认采用哪一个。','We found different values for '+names[key].toLowerCase()+'. Which should we use?',names[key]+' — данные расходятся. Какой вариант верный?');
const validKey=k=>Object.hasOwn(names,k);
const keys=Object.keys(names);

function parseResult(data) {
  if(!data?.fields || !Array.isArray(data.conflicts) || !Array.isArray(data.questions)) throw new Error('format');
  const fields={};
  for (const key of keys) {
    const value=data.fields[key];
    if(typeof value!=='string' || value.length>(key==='cargo'?120:500)) throw new Error('format');
    fields[key]=value.trim();
  }
  const conflicts=data.conflicts.map(({key,values})=>{
    if(!validKey(key)||!Array.isArray(values)||!values.every(v=>typeof v==='string'&&v.length<=500)) throw new Error('format');
    fields[key]='';
    return {key,values:[...new Set(values.filter(v=>v.trim()))]};
  });
  const questions=data.questions.filter(q=>q && (validKey(q.key)||q.key==='general') && typeof q.text==='string' && q.text.trim());
  return {fields,conflicts,questions};
}

function node(tag,text,css='') {
  const el=document.createElement(tag);
  if(text!==undefined) el.textContent=text;
  if(css) el.className=css;
  return el;
}
function action(name,text,fn,css='') {
  const b=node('button',text,css);
  b.type='button';
  b.dataset.ai=name;
  b.addEventListener('click',fn);
  return b;
}
function questionFor(data,skipped,turns) {
  // Skipped questions cost no request. Never keep asking about the same unknown value.
  const answered = new Set(turns.map(turn=>turn.key));
  const conflict=data.conflicts.find(c=>!skipped.has(c.key) && !answered.has(c.key));
  if(conflict) return {...conflict,text:conflictLabel(conflict.key)};
  const open=key=>!skipped.has(key) && !answered.has(key) && !data.fields[key];
  const suggested=data.questions.find(q=>open(q.key));
  if(suggested) return suggested;
  const key=Object.keys(required).find(open);
  return key ? {key,text:required[key]} : null;
}

export function createAssistant(editor) {
  const original=editor.querySelector('.fe-entry');
  const panel=editor.querySelector('#freightAssistant');
  const primary=editor.querySelector('[data-freight=ai]');
  const initialLabel=primary.firstChild.textContent;
  const resumeLabel=say('继续 AI 询价','Resume AI enquiry','Продолжить с ИИ');
  const progress=say('正在整理运输信息…','Preparing your enquiry…','Разбираем данные о грузе…');
  let draft,proceed,request,revision=0;
  function hide() {
    request?.abort();
    request=null;
    panel.hidden=true;
    panel.replaceChildren();
    original.hidden=false;
    editor.setAttribute('aria-labelledby','freightHeading');
    editor.classList.remove('fe-drag');
    primary.firstChild.textContent=draft?.data?resumeLabel:initialLabel;
  }
  function back(){
    hide();
    editor.scrollTop=0;
    editor.querySelector('#freightText').focus({preventScroll:true});
  }
  function clear() {
    draft=null;
    hide();
  }
  function open({language:lang,text,voice,sheet},done){
    proceed=done;
    const source={lang,text,voice,sheet};
    const same=draft && JSON.stringify(source)===JSON.stringify(draft.source);
    show();
    // Editing the original input must not silently attach a previous shipment's answers.
    if(!same && draft && (draft.turns.length || draft.answer)) {
      begin(say('原始信息已修改','Your request changed','Исходные данные изменились'));
      panel.append(node('p',say('哪些补充信息还适用？重新整理前，请确认是否保留以下已提交的回答。','Review previous answers before reusing them with the updated request.','Проверьте, относятся ли предыдущие ответы к обновлённому запросу.')));
      history(true);
      const row=node('div',undefined,'fe-row fe-actions');
      if(draft.turns.length) row.append(action('reuse',say('保留回答并整理','Use answers','Сохранить ответы'),()=>start(source,draft.turns),'fe-primary'));
      row.append(action('restart',say('重新开始','Start fresh','Начать заново'),()=>start(source,[])),action('back',editLabel,back,'fe-link'));
      panel.append(row);
      return;
    }
    if(!same) start(source,[]);
    else if(draft.data) render();
    else run(draft.turns);
  }
  function show(){
    original.hidden=true;
    panel.hidden=false;
    editor.setAttribute('aria-labelledby','intakeHeading');
  }
  function start(source,turns) {
    draft={source,turns,skipped:new Set(),answer:'',data:null};
    run(turns);
  }
  function begin(title){
    const h=node('h2',title);
    h.id='intakeHeading';h.tabIndex=-1;
    panel.replaceChildren(h);
    editor.scrollTop=0;
    h.focus({preventScroll:true});
  }
  function history(expanded=false){
    if(!draft.turns.length && !expanded) return;
    const details=node('details',undefined,'ai-history');
    details.open=expanded;
    details.append(node('summary',say('已补充的信息','Your answers','Ваши ответы')));
    for(const {key,answer} of draft.turns) details.append(node('p',(names[key]||labels.more)+' — '+answer));
    if(expanded && draft.answer) details.append(node('p',say('尚未提交','Not sent','Не отправлено')+' — '+draft.answer));
    panel.append(details);
  }
  function review(returnToGuide=false) {
    if(!draft.data) return proceed();
    const current=draft;
    const fields=current.guideFields || current.data.fields;
    const result=structuredClone({
      ...current.data,fields,turns:current.turns,revision,
      edits:current.reviewEdits,alternatives:current.reviewAlternatives,
    });
    proceed(result,{
      back:returnToGuide ? ()=>{
        if(current!==draft) return;
        show();
        renderGuide();
      } : undefined,
      edit:(key,value)=>{
        if(value===fields[key]) {
          delete current.reviewEdits[key];
          delete current.reviewAlternatives[key];
        } else current.reviewEdits[key]=value;
      },
    });
  }
  function controls() {
    const row=node('div',undefined,'fe-row ai-footer');
    row.append(action('back',editLabel,back,'fe-link'),action('review',draft.data?say('核对询价单','Review enquiry','К заявке'):manualLabel,()=>review(),draft.data?'':'fe-link'));
    panel.append(row);
  }
  function failure(message,turns){
    begin(say('暂未更新询价单','Enquiry not updated','Заявка не обновлена'));
    const status=node('p',message);
    status.setAttribute('role','alert');
    panel.append(status);
    if(draft.answer) panel.append(node('p',draft.answer,'ai-pending'));
    const row=node('div',undefined,'fe-row fe-actions');
    row.append(action('retry',retryLabel,()=>run(turns),'fe-primary'));
    if(draft.data) row.append(action('resume',say('返回修改回答','Edit answer','Изменить ответ'),render));
    panel.append(row);
    controls();
  }
  async function run(turns) {
    if(request) return;
    const job=request=new AbortController();
    const timeout=setTimeout(()=>job.abort(),55000);
    begin(progress);
    const note=node('p',say('请核对识别结果。整理草稿不会向销售团队发送询价。','You can check the draft before sharing anything with our sales team.','После обработки вы сможете проверить черновик. Менеджеру он не отправляется.'));
    note.setAttribute('role','status');
    panel.append(note,action('cancel',say('取消处理','Cancel','Отменить'),()=>{
      if(request!==job) return;
      job.abort();request=null;
      if(draft.data) render();else back();
    }));
    try {
      const response=await fetch('/_hpf/intake',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...draft.source,turns}),signal:job.signal,cache:'no-store',redirect:'error'});
      const data=await response.json();
      if(request!==job) return;
      if(!response.ok) {
        const message=data.error==='rate'?say('请求较多，请稍后再试，或先手动核对。','Too many requests. Wait a moment or review manually.','Слишком много запросов. Подождите или проверьте данные вручную.')
          :data.error==='input'?say('请检查输入长度，缩短内容后重试。','Check the input length and try a shorter request.','Проверьте объём текста и сократите запрос.'):genericFailure;
        failure(message,turns);
        return;
      }
      const result=parseResult(data);
      draft.data=result;
      draft.turns=turns;
      draft.answer='';
      // Reanalysis may change the goods or establish a previously unknown value.
      draft.guideValues={};
      draft.guideFields=null;
      draft.reviewEdits={};
      draft.reviewAlternatives={};
      revision++;
      render();
    } catch {
      if(request===job) failure(job.signal.aborted?say('整理超时。内容已保留，请重试或手动核对。','Timed out. Try again or review manually.','Время ожидания истекло. Повторите попытку или проверьте вручную.'):genericFailure,turns);
    } finally {
      clearTimeout(timeout);
      if(request===job) request=null;
    }
  }
  function showFacts(data) {
    const facts=node('dl',undefined,'ai-facts');
    for(const key of keys){
      const value=data.fields[key];
      const unresolved=data.conflicts.some(c=>c.key===key);
      if(!value&&!unresolved)continue;
      facts.append(node('dt',names[key]),node('dd',unresolved?say('待确认','To confirm','Уточнить'):value,unresolved?'ai-conflict':''));
    }
    if(facts.childElementCount) panel.append(facts);
  }
  function renderGuide() {
    const {data,source,guideValues}=draft;
    const plan=planGuide(data,source.lang);
    begin(guideLabels[plan.kind]);
    showFacts(data);
    const container=node('div');
    panel.append(container);
    mountGuide(container,{
      data,lang:source.lang,values:guideValues,
      onApply:fields=>{
        if(!container.isConnected) return;
        const previous=draft.guideFields || data.fields;
        // When both editors change the same field, keep the customer's review
        // edit and let them explicitly choose the newly generated value.
        for(const key of keys) {
          if(fields[key]===previous[key] || !Object.hasOwn(draft.reviewEdits,key)) continue;
          if(fields[key] && draft.reviewEdits[key]!==fields[key]) draft.reviewAlternatives[key]=fields[key];
          else delete draft.reviewAlternatives[key];
        }
        draft.guideFields=fields;
        review(true);
      },
      onCancel:()=>render(true),
    });
  }
  function render(focusGuide=false) {
    const data=draft.data;
    const limit=draft.turns.length>=10;
    const q=limit?null:questionFor(data,draft.skipped,draft.turns);
    const plan=planGuide(data,draft.source.lang);
    const canGuide=plan.missing.length && !data.conflicts.some(c=>c.key===q?.key);
    begin(q?say('再确认一个细节','One more detail','Уточним детали'):say('核对运输信息','Check your shipment','Проверьте данные'));
    showFacts(data);
    if(canGuide) {
      const guide=action('guide',guideLabels[plan.kind],renderGuide,'fe-primary');
      const row=node('div',undefined,'fe-row fe-actions ai-guide');
      row.append(guide);
      panel.append(row);
      if(focusGuide===true) guide.focus({preventScroll:true});
    }
    history();
    if(!limit) {
      const label=node('label',q?.text || say('还要补充或更正什么？','Anything to add or correct?','Что добавить или исправить?'));
      label.htmlFor='intakeAnswer';
      label.className='ai-question';
      panel.append(label);
      const answer=node('textarea');
      answer.id='intakeAnswer';answer.maxLength=500;answer.rows=2;answer.value=draft.answer;
      answer.placeholder=say('可一次补充多项，也可更正上面的内容。','Add several details or correct anything above.','Укажите сразу несколько деталей или внесите исправления.');
      const send=action('send',say('提交给 AI 整理','Update with AI','Уточнить с ИИ'),()=>{
        const value=answer.value.trim();
        if(value) run([...draft.turns,{key:q?.key||'general',answer:value}]);
      },canGuide?'':'fe-primary');
      const sync=()=>{draft.answer=answer.value;send.disabled=!answer.value.trim();};
      answer.addEventListener('input',sync);
      sync();
      if(q?.values?.length){
        const choices=node('div',undefined,'ai-options');
        for(const v of q.values) choices.append(action('choice',v,()=>{answer.value=v;sync();answer.focus()}));
        panel.append(choices);
      }
      panel.append(answer);
      const note=node('p',say('回答将与本票信息一起交由 Cloudflare AI 整理。','Cloudflare AI will process this answer with your shipment details.','ИИ Cloudflare обработает ответ вместе с данными о грузе.'));
      note.id='ai-processing';
      send.setAttribute('aria-describedby',note.id);
      panel.append(note);
      const row=node('div',undefined,'fe-row fe-actions');
      row.append(send);
      if(q) row.append(action('skip',say('暂不确定，跳过','Not sure, skip','Пока не знаю'),()=>{
        draft.skipped.add(q.key);draft.answer='';render();
      },'fe-link'));
      panel.append(row);
    } else {
      panel.append(node('p',say('已完成十轮补充。其他调整可在询价单中直接修改。','You’ve reached ten replies. Make further changes directly in the enquiry.','Вы ответили десять раз. Остальные данные можно изменить в заявке.')));
    }
    controls();
  }
  return {open,hide,clear};
}
