import './inputs.css';
import { createAssistant } from './assistant.js';
import { say, labels, title, closeLabel, fileTitle, privateNote, unsupported } from './copy.js';
import { startInquiry, resetInquiry } from './review.js';

const editor = document.createElement('dialog');
editor.id = 'freightEditor';
editor.setAttribute('aria-labelledby','freightHeading');
const icon = path => '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
const mic = icon('<rect x="9" y="2.5" width="6" height="12.5" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3"/>');
const file = icon('<path d="M13 3H5v18h14V9l-6-6ZM13 3v6h6M8 13h8M8 17h5"/>');
const btn = (key,label,css='') => '<button type="button" data-freight="'+key+'" class="'+css+'">'+label+'</button>';
function attachment(kind,label) {
  return '<div data-panel="'+kind+'" class="fe-panel" hidden><div class="fe-row"><strong></strong>'+btn('remove-'+kind,say('移除','Remove','Удалить'),'fe-link')+'</div><div role="status"></div><label hidden>'+label+'<textarea rows="3" name="'+kind+'"></textarea></label></div>';
}
const recordLabel = say('开始录音','Record a voice note','Начать запись');
const transcribe = say('停止并转写','Stop and transcribe','Остановить и расшифровать');
const voiceNotice = say('限 60 秒。点击「停止并转写」或选择已有录音时，音频将交由 Cloudflare 转成文字。请勿提供敏感信息。','Up to 60 seconds. When you stop and transcribe or choose an audio file, Cloudflare processes the audio to produce a transcript. Leave out sensitive information.','До 60 секунд. При нажатии «Остановить и расшифровать» или выборе аудиофайла запись передаётся в Cloudflare для расшифровки. Не сообщайте конфиденциальные данные.');
editor.innerHTML = `
  <div class="fe-row fe-header"><span><b>HPF<i>.</i></b>${title}</span>${btn('close',icon('<path d="m6 6 12 12M18 6 6 18"/>'),'fe-close')}</div>
  <div class="fe-entry">
  <h2 id="freightHeading" tabindex="-1">${say('这票货，您想怎么运？','What are you shipping?','Что и куда отправляем?')}</h2>
  <textarea id="freightText" aria-label="${title}" rows="3" maxlength="2000" placeholder="${say('从哪里发、送到哪里、什么货？也可以补充重量、件数和交期。','Where is it going from and to? Include the goods, weight and delivery date if known.','Укажите пункты отправления и доставки, вид груза, вес и желаемый срок.')}" ></textarea>
  <p id="fe-ai-notice">${say('选择 AI 整理后，Cloudflare AI 将处理您输入的文字、录音转写、装箱单摘要和后续回答。请先删去敏感信息。','If you use AI, Cloudflare will process your text, transcript, packing list summary and follow-up answers. Remove sensitive information first.','По вашему запросу ИИ Cloudflare обработает текст, расшифровку, сводку из упаковочного листа и ответы. Заранее удалите конфиденциальные данные.')}</p>
  <div class="fe-row fe-actions fe-intake">${btn('ai',say('AI 整理询价单','Prepare enquiry with AI','Составить заявку с ИИ')+icon('<path d="M4 12h16m-7-7 7 7-7 7"/>'),'fe-primary')}${btn('review',say('手动核对','Review manually','Проверить вручную'),'fe-link')}</div>
  <div role="alert" id="fe-ai-error"></div>
  <div class="fe-channel">${btn('file',file+fileTitle)}
  <p>${say('在浏览器内识别，原文件不会上传。可拖入 XLSX、CSV、PDF、图片或 TXT，限 10 MB。','Drop an XLSX, CSV, PDF, image or TXT file here (up to 10 MB). Your browser reads it locally. The file stays on your device.','Перетащите XLSX, CSV, PDF, фото или TXT до 10 МБ. Браузер распознает документ на устройстве, без отправки файла на сервер.')}</p>
  ${attachment('file',say('核对装箱单摘要','Check the packing list details','Проверьте данные из документа'))}
  </div>
  <div class="fe-channel">
  <p id="fe-privacy">${voiceNotice}</p>
  <div class="fe-row">${btn('record',mic+recordLabel)}${btn('audio',say('选择已有录音','Choose audio file','Выбрать аудиофайл'),'fe-link')}</div>
  <div class="fe-rec" hidden><span></span>${btn('cancel',say('取消录音','Discard','Отменить'),'fe-link')}${btn('stop',transcribe,'fe-done')}</div>
  <div role="alert" id="freightError"></div>
  <audio controls hidden aria-label="${say('回听录音','Play recording','Прослушать запись')}"></audio>
  ${attachment('voice',say('核对语音转写','Check the transcript','Проверьте расшифровку'))}
  </div>
  <input type="file" hidden id="freightFile" accept=".xlsx,.csv,.txt,.pdf,.jpg,.jpeg,.png,.webp">
  <input type="file" hidden id="freightAudio" accept="audio/*,.m4a,.mp4,.webm,.wav,.mp3,.ogg">
  <div class="fe-row fe-end">${btn('clear',say('清空','Clear','Очистить'),'fe-link')}<div class="fe-privacy" role="status">${privateNote}</div></div>
  </div><div id="freightAssistant" hidden></div>`;
document.body.append(editor);
const $ = s => editor.querySelector(s);
const button = key => $('[data-freight="'+key+'"]');
const field = $('#freightText'), audio = $('audio'), error = $('#freightError'), rec = $('.fe-rec');
const gate = $('.fe-privacy');
const intakeError = $('#fe-ai-error');
const assistant = createAssistant(editor);
button('ai').setAttribute('aria-describedby', 'fe-ai-notice');
const input = {file:$('#freightFile'),voice:$('#freightAudio')};
const parts = {};
let language, contact, session = null, priorOverflow, audioUrl = '';
button('close').setAttribute('aria-label',closeLabel);
for(const action of ['record','audio','stop']) button(action).setAttribute('aria-describedby','fe-privacy');
for (const kind of ['file','voice']) {
  const slot = $('[data-panel="'+kind+'"]');
  parts[kind] = {slot, name:slot.querySelector('strong'), note:slot.querySelector('[role=status]'), label:slot.querySelector('label'), text:slot.querySelector('textarea'), job:null, fields:{}};
  input[kind].addEventListener('change',e => {
    const selected = e.target.files[0];
    e.target.value = '';
    if (selected) processFile(kind,selected,selected.name);
  });
}
function sync() {
  button('ai').disabled = button('review').disabled = !!(session || parts.file.job || parts.voice.job);
  button('record').hidden = button('audio').hidden = !!session;
  rec.hidden = !session;
  button('record').innerHTML = mic + (parts.voice.text.value ? say('重新录音','Record again','Записать заново') : recordLabel);
}
function clearAudio() {
  audio.pause();
  audio.removeAttribute('src');
  audio.hidden = true;
  if(audioUrl) URL.revokeObjectURL(audioUrl);
  audioUrl='';
}
function remove(kind) {
  const p = parts[kind];
  p.job?.abort();
  p.job = null;
  p.slot.hidden = p.label.hidden = true;
  p.text.value = p.note.textContent = p.name.textContent = p.transcript = '';
  p.fields = {};
  p.localOnly = false;
  intakeError.textContent = '';
  if (kind === 'voice') {clearAudio();error.textContent = '';}
  sync();
}
async function processFile(kind,blob,name) {
  if (!editor.open || (kind === 'voice' && session)) return;
  const p = parts[kind], isVoice = kind === 'voice';
  remove(kind);
  if (blob.size > 10*1024*1024 || !blob.size) {
    gate.textContent = say('请选择不超过 10 MB 的非空文件。','Choose a non-empty file up to 10 MB.','Выберите непустой файл до 10 МБ.');
    return;
  }
  const job = p.job = new AbortController();
  p.name.textContent = name;
  p.slot.hidden = false;
  p.note.className = '';
  p.note.textContent = isVoice ? say('正在转写录音…','Transcribing…','Расшифровываем…') : say('正在本机识别装箱单…','Reading on this device…','Читаем документ на устройстве…');
  p.text.disabled = true;
  gate.textContent = privateNote;
  error.textContent='';
  sync();
  const timer = setTimeout(()=>job.abort(),120000);
  const abort = new Promise((_,reject)=>job.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true}));
  try {
    if (isVoice) {
      clearAudio();
      audio.src = audioUrl = URL.createObjectURL(blob);
      audio.hidden = false;
    }
    const script = isVoice ? '/freight/voice.js' : '/freight/packing.js';
    await Promise.race([import(/* @vite-ignore */ script),abort]);
    if (p.job !== job) return;
    const data = await Promise.race([isVoice ? window.HPFtranscribe(blob,language,job.signal) : window.HPFreadPacking(blob,language,job.signal), abort]);
    if (p.job !== job) return;
    const fields = data.fields || {};
    const facts = ['from','to','cargo','pieces','weight'].filter(k=>fields[k]).map(k=>labels[k]+' — '+fields[k]);
    const text = !isVoice && facts.length ? facts.join('\n') : String(data.text || '').trim();
    if (!text) throw new Error(unsupported);
    p.localOnly=!isVoice && !facts.length;
    p.fields=fields;
    p.transcript=p.text.value=text;
    p.label.hidden = false;
    p.note.textContent = p.localOnly ? say('尚未提取摘要。下面的全文仅用于本机手动核对。要使用 AI，请在上方自行填写要点。','No summary found. The text below stays on this device for manual review. Enter key facts above to use AI.','Сводку составить не удалось. Текст ниже остаётся на устройстве для ручной проверки. Для ИИ введите основные данные в поле выше.') : data.warning || '';
    p.note.className = p.localOnly || data.warning ? 'fe-caution' : '';
  } catch(err) {
    if (p.job===job) {
      p.note.textContent=(err.name==='AbortError' ? say('处理超时，请换用较短的内容。','Timed out. Try a shorter file.','Время истекло. Попробуйте файл поменьше.') : err instanceof TypeError || err instanceof SyntaxError ? unsupported : err.message || unsupported);
      p.note.className='fe-error';
    }
  } finally {
    clearTimeout(timer);
    if (p.job===job) {p.job=null; p.text.disabled=false; sync();}
  }
}

function release(s) {
  clearInterval(s.tick);
  s.stream?.getTracks().forEach(track=>track.stop());
}
function cancelRecording() {
  const s = session;
  if(!s) return;
  session=null;
  if(s.recorder?.state === 'recording') s.recorder.stop();
  release(s);
  sync();
}
function transcribeRecording(s) {
  if (s !== session || !s.blob) return;
  session = null;
  sync();
  processFile('voice',s.blob,say('我的录音','Voice note','Моя запись'));
}
function stopRecording() {
  const s=session;
  if(!s) return;
  if(s.blob) return transcribeRecording(s);
  if(s.recorder?.state!=='recording') return;
  // Only this explicit action authorizes a network transcription.
  s.send = true;
  clearInterval(s.tick);
  s.recorder.stop();
  button('stop').disabled = true;
}
async function record() {
  if (session) return;
  error.textContent = '';
  audio.pause();
  if(!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    error.textContent = say('当前浏览器不支持录音，可选择已有录音。','Recording is unavailable. Choose an audio file instead.','Браузер не поддерживает запись. Выберите готовый аудиофайл.'); return;
  }
  const s = session = {chunks:[]};
  rec.querySelector('span').textContent = say('等待麦克风授权…','Waiting for microphone access…','Ожидаем доступ к микрофону…');
  button('stop').hidden = true;
  button('stop').textContent=transcribe;
  sync();
  try {
    s.stream = await navigator.mediaDevices.getUserMedia({audio:true});
    if (s !== session || !editor.open) return release(s);
    const r = s.recorder = new MediaRecorder(s.stream);
    r.ondataavailable = e => {if (e.data.size) s.chunks.push(e.data);};
    r.onerror = () => {
      if (s!==session) return;
      cancelRecording();
      error.textContent = say('录音中断，请重试或选择已有录音。','Recording interrupted. Try again or choose an audio file.','Запись прервалась. Повторите попытку или выберите файл.');
    };
    r.onstop = () => {
      if (s !== session) return;
      release(s);
      const mime = r.mimeType || s.chunks[0]?.type || 'audio/webm';
      s.blob = new Blob(s.chunks,{type:mime});
      if (s.send) return transcribeRecording(s);
      rec.querySelector('span').textContent = say('录音已停止','Recording stopped','Запись остановлена');
      button('stop').disabled=false;
      button('stop').textContent=say('确认转写','Transcribe','Расшифровать');
    };
    r.start();
    button('stop').hidden = button('stop').disabled = false;
    const start = performance.now();
    const tick = ()=>{
      const seconds = Math.floor((performance.now()-start)/1000);
      if (performance.now()-start>=59800 && r.state==='recording') {clearInterval(s.tick); r.stop(); return;}
      rec.querySelector('span').textContent = '● 00:'+String(seconds).padStart(2,'0');
    };
    s.tick=setInterval(tick,100);
    tick();
  } catch {
    if (s===session) {
      error.textContent=say('无法使用麦克风，请检查浏览器权限或选择已有录音。','Allow microphone access in browser settings or choose an audio file.','Разрешите доступ к микрофону или выберите готовую запись.');
      cancelRecording();
    } else release(s);
  }
}
function close() {
  assistant.hide();
  cancelRecording();
  audio.pause();
  for (const key of ['voice','file']) {
    const p=parts[key];
    if (p.job) {
      p.job.abort();
      p.job=null;
      p.text.disabled=false;
      p.note.textContent='';
      p.slot.hidden=!p.text.value;
    }
  }
  editor.classList.remove('fe-drag');
  document.documentElement.style.overflow = priorOverflow;
  editor.close();
}
function review(useAI=false) {
  if (session || parts.file.job || parts.voice.job) return;
  intakeError.textContent='';
  const text = field.value.trim(), voice = parts.voice.text.value.trim();
  const sheet = useAI && parts.file.localOnly ? '' : parts.file.text.value.trim();
  if (useAI && (text.length>2000 || voice.length>3000 || sheet.length>2000)) {
    intakeError.textContent=say('请将需求和装箱单摘要分别缩短到 2000 字内，转写缩短到 3000 字内，或选择手动核对。','Limit the request and packing summary to 2,000 characters each and the transcript to 3,000, or review manually.','Сократите запрос и сводку до 2000 знаков каждый, расшифровку до 3000 или проверьте вручную.');
    return;
  }
  if (!text && !voice && !sheet) {
    intakeError.textContent=useAI && parts.file.localOnly ? say('请在上方输入装箱单要点，全文不会交给 AI。','Type the key details above. The full document text will not be sent to AI.','Введите основные данные выше. Полный текст документа не передаётся ИИ.') : say('请描述货物、上传装箱单或添加录音。','Describe the goods or add a packing list or voice note.','Опишите груз, добавьте упаковочный лист или голосовое сообщение.');
    field.focus(); return;
  }
  const raw = [text, voice, sheet].filter(Boolean).join('\n');
  const values = {};
  for(const key of ['from','to','cargo','weight','pieces']) {
    const prefix=labels[key];
    const source = sheet.split('\n').map(v=>v.trim()).find(v=>v.startsWith(prefix));
    if (source) values[key] = source.slice(prefix.length).replace(/^[\s—:：]+/,'');
  }
  const voiceFields = voice && voice===parts.voice.transcript ? parts.voice.fields : {};
  const ctx={text,voice,sheet,values,voiceFields,contact,language,back:()=>openFreight('edit',language,contact)};
  const proceed = (ai,actions) => {
    close();
    startInquiry(raw,{...ctx,ai,onReviewEdit:actions?.edit,back:()=>{
      ctx.back();
      actions?.back?.();
    }});
  };
  if (useAI) {
    audio.pause();
    assistant.open(ctx,proceed);
  } else proceed();

}
function clear() {
  cancelRecording(); remove('file');remove('voice');
  assistant.clear();
  resetInquiry();
  field.value = '';
  gate.textContent = privateNote; field.focus();
}
editor.addEventListener('cancel', e=>{ e.preventDefault();close(); });
editor.addEventListener('input',()=>{intakeError.textContent='';gate.textContent=privateNote;});
editor.addEventListener('click',e=>{
  const action = e.target.closest('[data-freight]')?.dataset.freight;
  if (e.target===editor) {
    const r=editor.getBoundingClientRect();
    if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) close();
  }
  if (!action) return;
  const actions = {close,clear,review,ai:()=>review(true),record,stop:stopRecording,cancel:cancelRecording,
    file:()=>input.file.click(),audio:()=>input.voice.click(),
    'remove-file':()=>remove('file'),'remove-voice':()=>remove('voice')};
  actions[action]?.();
});
editor.addEventListener('dragover', e=>{e.preventDefault();editor.classList.add('fe-drag');});
editor.addEventListener('dragleave', e=>{if (!editor.contains(e.relatedTarget)) editor.classList.remove('fe-drag');});
editor.addEventListener('drop', e=>{
  e.preventDefault(); editor.classList.remove('fe-drag');
  if ($('.fe-entry').hidden) return;
  const files = [...e.dataTransfer.files];
  if (!files.length) return;
  if (files.length>1) {gate.textContent=say('请每次选择一个文件。','Choose one file at a time.','Выберите один файл.');return;}
  const f=files[0];
  if (/^(audio|video)\//.test(f.type) || /\.(webm|wav|mp3|m4a|mp4|ogg|aac|flac)$/i.test(f.name)) {
    gate.textContent=say('请点击「选择已有录音」确认转写。','Use “Choose audio file” to confirm transcription.','Нажмите «Выбрать аудиофайл», чтобы подтвердить расшифровку.');
    button('audio').focus();
    return;
  }
  processFile('file',f,f.name);
});
window.addEventListener('pagehide',()=>{if (editor.open) close();clearAudio();});
export function openFreight(mode='text',lang,href) {
  language=lang;
  contact=href;
  if(!editor.open) {
    priorOverflow=document.documentElement.style.overflow;
    document.documentElement.style.overflow='hidden';
    editor.showModal();
  }
  gate.textContent=privateNote;
  sync();editor.scrollTop=0;
  const focus = mode==='voice' ? button('record') : mode==='file' ? button('file') : field;
  focus.focus({preventScroll:true});
  if(mode==='file' && navigator.userActivation?.isActive) input.file.click();
  if(mode==='voice') {
    $('#fe-privacy').scrollIntoView({block:'nearest'});
    button('record').scrollIntoView({block:'nearest'});
  }
}
