import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { DatabaseSync } from 'node:sqlite';
import { handle, reserve } from './voice.mjs';

const origin='https://hpf.kz';
const api='/_hpf/voice?lang=zh';
const client=readFileSync(new URL('../public/freight/voice.js',import.meta.url),'utf8');

function adapter(fetch, frames = 16000) {
  const window = {
    OfflineAudioContext: class {
      constructor(channels,length,rate) { assert.equal(rate,16000); }
      async decodeAudioData() {
        return {sampleRate:16000, length:frames, numberOfChannels:2,
          getChannelData: n=>Float32Array.of(n ? .5 : 1, -1, 0)};
      }
    }
  };
  runInNewContext(client,{window,fetch,DOMException,setTimeout,clearTimeout,AbortController});
  return window.HPFtranscribe;
}

const headers={'Origin':origin, 'Content-Type':'audio/wav','CF-Connecting-IP':'192.0.2.10','Sec-Fetch-Site':'same-origin'};
function request(body,opts={}) {
  return new Request(origin+(opts.path || api),{method:'POST',body,
    headers:{...headers,'Content-Length':String(body.byteLength),...opts.headers}});
}
function bindings() {
  return {VOICE_IP:{limit:async()=>({success:true})},VOICE_BUDGET:{getByName:()=>({take:async()=>true})},
    AI:{run:async()=>({text:'  example  '})}};
}
async function generate(n) {
  let audio;
  await adapter(async(_, init)=>{ audio=init.body;return Response.json({text:'a'});},n)(new Blob(['audio']),'zh');
  return audio;
}

test('browser adapter produces canonical mono PCM for the model in three languages',async()=>{
  for(const lang of ['zh','en','ru']) {
    const transcribe=adapter(async(path,init)=>{
      assert.equal(path,'/_hpf/voice?lang='+lang);
      assert.equal(init.mode,'same-origin');
      assert.equal(init.redirect,'error');
      assert.equal(init.headers['Content-Type'],'audio/wav');
      const env=bindings();
      env.AI.run=async(model,params)=>{
        assert.equal(model,'@cf/openai/whisper-large-v3-turbo');
        assert.equal(params.language,lang);
        assert.equal(params.task,'transcribe');
        const bytes=Buffer.from(params.audio,'base64');
        assert.equal(bytes.byteLength,32044);
        assert.equal(bytes.readInt16LE(44),24575);
        assert.equal(bytes.readInt16LE(46),-32768);
        return {text:'  转写内容  ',secret:true};
      };
      const response=await handle(request(init.body,{path}),env);
      assert.equal(response.status,200);
      assert.match(response.headers.get('Cache-Control'),/no-store/);
      return response;
    });
    const result=await transcribe(new Blob(['audio']),lang);
    assert.equal(result.text,'转写内容');
    assert.ok(result.warning);
  }
});

test('invalid requests, headers or WAV data never use the global budget or model',async()=>{
  const wave=await generate();
  let hits=0;
  const env=bindings();
  env.VOICE_BUDGET.getByName=()=>{hits++;throw new Error();};
  const cases=[
    [new Request(origin+api),405],
    [request(wave,{path:'/_hpf/voices?lang=zh'}),404],
    [request(wave,{path:api+'&key=fake'}),400],
    [request(wave,{path:'/_hpf/voice?lang=xx'}),400],
    [request(wave,{headers:{Origin:'https://example.org'}}),403],
    [request(wave,{headers:{'Sec-Fetch-Site':'cross-site'}}),403],
    [request(wave,{headers:{'Content-Type':'audio/mp3'}}),415],
    [request(wave,{headers:{'Content-Encoding':'gzip'}}),415],
    [request(new ArrayBuffer(1920046)),413],
    [request(wave,{headers:{'Content-Length':'110'}}),400],
    [request(wave.slice(0,10)),413],
  ];
  for(const pos of [0,4,8,12,16,20,22,24,28,32,34,36,40]){
    const bad=wave.slice(0);
    new Uint8Array(bad)[pos]^=1;
    cases.push([request(bad),400]);
  }
  for (const [req,code] of cases) assert.equal((await handle(req,env)).status,code);
  assert.equal(hits,0);
});

test('both limits fail closed and provider errors do not leak sensitive data',async()=>{
  const env=bindings(), audio=await generate(960000);
  let hits=0;
  env.AI.run=async()=>{hits++;throw new Error('secret-provider-payload');};
  env.VOICE_IP.limit=async()=>({success:false});
  assert.equal((await handle(request(audio),env)).status,429);
  env.VOICE_IP=bindings().VOICE_IP;
  env.VOICE_BUDGET.getByName=()=>({take:async()=>false});
  assert.equal((await handle(request(audio),env)).status,429);
  assert.equal(hits,0);
  env.VOICE_BUDGET=bindings().VOICE_BUDGET;
  const res=await handle(request(audio),env);
  assert.equal(res.status,503);
  assert.deepEqual(await res.json(),{error:'unavailable'});
  assert.equal(hits,1);
  env.AI.run=async()=>({text:' '});
  assert.equal((await handle(request(audio),env)).status,422);
});

test('site-wide SQLite counter resets on UTC boundaries and retains one row',()=>{
  const db=new DatabaseSync(':memory:');
  const entry=readFileSync(new URL('./index.mjs',import.meta.url),'utf8');
  db.exec(entry.match(/'(CREATE TABLE [^']+)'/)[1]);
  const sql={exec:(stmt,...args)=>({toArray:()=>db.prepare(stmt).all(...args)})};
  for(let m=0;m<10;m++){
    for(let i=0;i<20;i++) assert.equal(reserve(sql,m*60000+i),true);
    assert.equal(reserve(sql,m*60000+59999),false);
  }
  assert.equal(reserve(sql,86400000-1),false);
  assert.equal(reserve(sql,86400000),true);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM budget').get().n,1);
  db.close();
});

test('user cancellation, oversize files and overlong clips cause no transmission',async()=>{
  let hits=0;
  const fn=adapter(()=>hits++,960001);
  await assert.rejects(fn(new Blob(['a']),'zh'),/60 秒/);
  await assert.rejects(fn({size:11*1024*1024},'ru'),/10 МБ/);
  await assert.rejects(fn(new Blob(['a']),'en',AbortSignal.abort()),{name:'AbortError'});
  assert.equal(hits,0);
});
