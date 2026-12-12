// Node 24 · node scripts/guided-preview.mjs --html /tmp/hpf-guide-1212/html
// Serve snapshots from the same Astro build as dist/client. This server never makes network requests.
import {createServer} from 'node:http';
import {access, readFile} from 'node:fs/promises';
import {extname, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';

const origin = 'http://127.0.0.1:43916';
const {values:{html:htmlDirectory}} = parseArgs({
  options:{html:{type:'string', default:'/tmp/hpf-guide-1212/html'}},
});
const build = fileURLToPath(new URL('../dist/client/', import.meta.url));
const publicFiles = fileURLToPath(new URL('../public/', import.meta.url));
const presets = {
  zh:{
    notice:'本地演示 · 示例数据 · 不会发送询价',
    fixture:'下方使用固定样例。输入和文件不会发往线上。',
    voice:'本地演示中已停用语音转写。',
    failed:'示例没有打开。请重新选择一个示例。',
    scenarios:{
      equipment:{label:'机械设备', text:'苏州有一批机械设备，要送阿拉木图。不可堆叠。', fields:{from:'苏州', to:'阿拉木图', cargo:'机械设备', notes:'不可堆叠'}},
      racks:{label:'仓储货架', text:'宁波到阿斯塔纳，仓储货架共 6 捆。', fields:{from:'宁波', to:'阿斯塔纳', cargo:'仓储货架', pieces:'6 捆'}},
      general:{label:'普通货物', text:'上海到阿拉木图，服装总重 850 kg，2027-01-30 前到货，需要进口清关。', fields:{from:'上海', to:'阿拉木图', cargo:'服装', weight:'850 kg', window:'2027-01-30', service:'进口清关'}},
    },
  },
  en:{
    notice:'Local demo · Sample data · No enquiry will be sent',
    fixture:'This demo uses fixed examples. Text and files stay off the live site.',
    voice:'Voice transcription is disabled in this demo.',
    failed:'The example did not open. Please select it again.',
    scenarios:{
      equipment:{label:'Machinery', text:'Ship industrial machinery from Suzhou to Almaty. Do not stack.', fields:{from:'Suzhou', to:'Almaty', cargo:'Industrial machinery', notes:'Do not stack'}},
      racks:{label:'Warehouse racks', text:'Six bundles of warehouse racks from Ningbo to Astana.', fields:{from:'Ningbo', to:'Astana', cargo:'Warehouse racks', pieces:'6 bundles'}},
      general:{label:'General cargo', text:'850 kg of clothing from Shanghai to Almaty. Delivery by 30 January 2027 and import customs clearance needed.', fields:{from:'Shanghai', to:'Almaty', cargo:'Clothing', weight:'850 kg', window:'2027-01-30', service:'Import customs clearance'}},
    },
  },
  ru:{
    notice:'Локальная демоверсия · Пример данных · Без отправки заявки',
    fixture:'Здесь используются готовые примеры. Текст и файлы не попадают на рабочий сайт.',
    voice:'В демоверсии расшифровка записей отключена.',
    failed:'Пример не открылся. Выберите его ещё раз.',
    scenarios:{
      equipment:{label:'Оборудование', text:'Промышленное оборудование из Сучжоу в Алматы. Не штабелировать.', fields:{from:'Сучжоу', to:'Алматы', cargo:'Промышленное оборудование', notes:'Не штабелировать'}},
      racks:{label:'Складские стеллажи', text:'Складские стеллажи из Нинбо в Астану, 6 связок.', fields:{from:'Нинбо', to:'Астана', cargo:'Складские стеллажи', pieces:'6 связок'}},
      general:{label:'Обычный груз', text:'Одежда из Шанхая в Алматы, 850 кг. Нужны доставка к 30 января 2027 и импортное оформление.', fields:{from:'Шанхай', to:'Алматы', cargo:'Одежда', weight:'850 кг', window:'2027-01-30', service:'Импортное оформление'}},
    },
  },
};
const fieldKeys = ['from', 'to', 'cargo', 'weight', 'pieces', 'volume', 'dimensions', 'ready', 'window', 'service', 'notes'];
const documents = new Map();
const headers = {
  'Cache-Control':'no-store',
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'same-origin',
  'Content-Security-Policy':[
    "default-src 'self'", "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
    "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "media-src 'self' blob:",
    "font-src 'self' data:", "worker-src 'self' blob:", "connect-src 'self'",
    "form-action 'none'", "base-uri 'none'", "object-src 'none'", "frame-ancestors 'none'",
  ].join('; '),
};
const types = {
  '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css', '.json':'application/json',
  '.svg':'image/svg+xml', '.webp':'image/webp', '.png':'image/png', '.jpg':'image/jpeg',
  '.woff':'font/woff', '.woff2':'font/woff2', '.ttf':'font/ttf', '.wasm':'application/wasm', '.txt':'text/plain',
};
const language = path => path.startsWith('/zh/') ? 'zh' : path.startsWith('/ru/') ? 'ru' : 'en';
const home = lang => lang === 'en' ? '/' : '/' + lang + '/';

function bootstrap(copy, isHome) {
  document.addEventListener('submit', event => {
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    const target = new URL(link.href, location.href);
    if (target.origin === location.origin || (target.protocol === 'blob:' && link.hasAttribute('download'))) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  document.addEventListener('DOMContentLoaded', () => {
    for (const link of document.querySelectorAll('a[href]')) {
      if (new URL(link.href, location.href).origin === location.origin) continue;
      link.removeAttribute('href');
      link.removeAttribute('target');
      link.setAttribute('aria-disabled', 'true');
    }
    for (const form of document.querySelectorAll('[data-enquiry-form]')) {
      form.querySelector('button[type=submit]').disabled = true;
      form.querySelector('[data-form-status]').textContent = copy.notice;
      form.removeAttribute('data-contact-email');
    }
    document.querySelector('[data-freight-options] [data-freight=voice]')?.setAttribute('disabled', '');
    const status = document.createElement('span');
    status.setAttribute('role', 'status');
    let running = false;

    function toolbar(inEditor = false) {
      const bar = document.createElement('aside');
      bar.className = 'hpf-demo-tools' + (inEditor ? ' hpf-demo-editor-tools' : '');
      const notice = document.createElement('strong');
      notice.textContent = copy.notice;
      bar.append(notice);
      if (isHome) {
        const choices = document.createElement('div');
        for (const [key, example] of Object.entries(copy.scenarios)) {
          const button = document.createElement('button');
          button.type = 'button';
          button.dataset.previewCase = key;
          button.textContent = example.label;
          button.addEventListener('click', () => showExample(key));
          choices.append(button);
        }
        bar.append(choices);
      }
      if (!inEditor) bar.append(status);
      return bar;
    }

    function describeLocalAI(editor) {
      for (const el of editor.querySelectorAll('#fe-ai-notice, #ai-processing')) {
        if (el.textContent !== copy.fixture) el.textContent = copy.fixture;
      }
    }

    function markEditor(editor) {
      if (editor.querySelector('.hpf-demo-editor-tools')) return;
      editor.querySelector('.fe-header').after(toolbar(true));
      editor.querySelector('#fe-privacy').textContent = copy.voice;
      for (const button of editor.querySelectorAll('[data-freight=record], [data-freight=audio]')) button.disabled = true;
      describeLocalAI(editor);
      new MutationObserver(() => describeLocalAI(editor)).observe(editor, {subtree:true, childList:true});
    }

    async function waitFor(find) {
      const timeout = Date.now() + 8000;
      let value;
      while (!(value = find()) && Date.now() < timeout) await new Promise(next => setTimeout(next, 35));
      if (!value) throw Error('preview-timeout');
      return value;
    }

    async function showExample(key) {
      if (running || !Object.hasOwn(copy.scenarios, key)) return;
      running = true;
      status.textContent = '';
      const url = new URL(location.href);
      url.searchParams.set('case', key);
      history.replaceState(null, '', url);
      try {
        document.querySelector('.inq[open] [data-act=close]')?.click();
        const trigger = await waitFor(() => document.querySelector('.hero-primary[data-freight][aria-haspopup=dialog]'));
        if (!document.querySelector('#freightEditor[open]')) trigger.click();
        const editor = await waitFor(() => document.querySelector('#freightEditor[open]'));
        markEditor(editor);
        editor.querySelector('[data-freight=clear]').click();
        editor.querySelector('[data-ai=back]')?.click();
        const text = editor.querySelector('#freightText');
        text.value = copy.scenarios[key].text;
        text.dispatchEvent(new Event('input', {bubbles:true}));
        editor.querySelector('[data-freight=ai]').click();
        const guide = await waitFor(() => editor.querySelector('[data-ai=guide]'));
        guide.click();
      } catch {
        status.textContent = copy.failed;
      } finally {
        running = false;
      }
    }

    document.body.append(toolbar());
    if (!isHome) return;
    const observeEditor = () => {
      const editor = document.querySelector('#freightEditor');
      if (editor) {
        markEditor(editor);
        observer.disconnect();
      }
    };
    const observer = new MutationObserver(observeEditor);
    observer.observe(document.body, {childList:true});
    observeEditor();
    const chosen = new URL(location.href).searchParams.get('case');
    if (chosen) void showExample(chosen);
  }, {once:true});
}

const styles = `
  .hpf-demo-tools{position:fixed;z-index:9999;inset:auto 8px 8px;background:#fff;color:#172448;
    border:1px solid #ced8e7;border-radius:10px;padding:7px 10px;max-width:max-content;box-shadow:0 2px 10px #17244828;
    display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;font:600 12px/1.2 system-ui,sans-serif}
  .hpf-demo-editor-tools{position:static;box-shadow:none;margin:0 0 14px;min-width:0}
  .hpf-demo-tools>div{display:flex;flex-wrap:wrap;gap:4px}
  .hpf-demo-tools button{border:1px solid #ced8e7;border-radius:6px;background:#edf3fb;color:#172448;
    cursor:pointer;min-height:27px;padding:2px 7px;font:inherit}
  .hpf-demo-tools button:focus-visible{outline:2px solid #2b5596;outline-offset:1px}
  .hpf-demo-tools>span:empty{display:none}
`;

for (const [lang, copy] of Object.entries(presets)) {
  for (const isHome of [true, false]) {
    const filename = resolve(htmlDirectory, lang + (isHome ? '.html' : '-about.html'));
    let html = await readFile(filename, 'utf8');
    const name = isHome ? 'HomePage' : 'ContactPanel';
    const entry = html.match(new RegExp('src="(/_astro/' + name + '[^"]+\\.js)"'))?.[1];
    if (!entry) throw Error(filename + ' does not reference the built ' + name + ' entry.');
    await access(resolve(build, '.' + entry)).catch(() => {
      throw Error(filename + ' references a missing asset. Capture the page from the current build. ' + entry);
    });
    // The prerendered map fallback remains visible without loading external tiles.
    html = html.replace(/<script\b[^>]*\bsrc="(?:\/hpf-contact-analytics\.js|\/green-index\.js|\/_astro\/RouteMap[^"]+)"[^>]*>\s*<\/script>/g, '');
    const payload = JSON.stringify(copy).replace(/</g, '\\u003c');
    html = html.replace('</head>', () => '<style>' + styles + '</style><script>(' +
      bootstrap.toString() + ')(' + payload + ',' + isHome + ');</script></head>');
    documents.set(home(lang) + (isHome ? '' : 'about/'), html);
    if (lang === 'en') documents.set(isHome ? '/en/' : '/en/about/', html);
  }
}

function send(request, response, status, type, body) {
  response.writeHead(status, {...headers, 'Content-Type':type});
  response.end(request.method === 'HEAD' ? undefined : body);
}

function demoIntake(request, response) {
  request.resume(); // Ignore original text, attachments and answers. Use only a fixed sample.
  let page;
  try { page = new URL(request.headers.referer || '/', origin); }
  catch { page = new URL(origin); }
  const copy = presets[language(page.pathname)];
  const key = page.searchParams.get('case');
  const example = Object.hasOwn(copy.scenarios, key) ? copy.scenarios[key] : copy.scenarios.general;
  const fields = Object.fromEntries(fieldKeys.map(field => [field, example.fields[field] || '']));
  send(request, response, 200, types['.json'], JSON.stringify({fields, conflicts:[], questions:[]}));
}

const server = createServer(async (request, response) => {
  if (request.headers.host !== '127.0.0.1:43916') {
    return send(request, response, 403, types['.txt'], 'Local preview only');
  }
  const url = new URL(request.url, origin);
  if (url.pathname === '/_hpf/intake' && request.method === 'POST' && request.headers.origin === origin) {
    return demoIntake(request, response);
  }
  if (!['GET', 'HEAD'].includes(request.method)) {
    request.resume();
    return send(request, response, 405, types['.txt'], 'Outbound actions are disabled in the local demo.');
  }
  if (documents.has(url.pathname)) {
    return send(request, response, 200, 'text/html; charset=utf-8', documents.get(url.pathname));
  }
  const path = url.pathname;
  if (/^\/(?:_astro|freight|brand|images|fonts)\/|^\/favicon\.svg$/.test(path)) {
    let decoded;
    try { decoded = decodeURIComponent(path); } catch { decoded = ''; }
    for (const root of (path.startsWith('/_astro/') ? [build] : [build, publicFiles])) {
      const target = resolve(root, '.' + decoded);
      if (!target.startsWith(resolve(root) + sep)) continue;
      try {
        const body = await readFile(target);
        return send(request, response, 200, types[extname(target)] || 'application/octet-stream', body);
      } catch { /* Only files under dist/client and public can be served. */ }
    }
  }
  send(request, response, 404, types['.txt'], 'Unavailable in the local demo.');
});

server.listen(43916, '127.0.0.1', () => {
  console.log(origin + '/zh/?case=equipment');
  console.log(origin + '/zh/?case=racks');
  console.log(origin + '/zh/?case=general');
  console.log(origin + '/?case=equipment');
  console.log(origin + '/ru/?case=equipment');
});
