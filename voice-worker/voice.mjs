import { Buffer } from 'node:buffer';

const origin = 'https://hpf.kz';
const maxBytes = 44 + 60 * 16000 * 2;
const model = '@cf/openai/whisper-large-v3-turbo';

// Fixed UTC windows. A single SQLite statement tests and increments both counters atomically.
// No reservation for rejected requests; failed and cancelled model calls still count.
export function reserve(sql, now) {
  const cursor = sql.exec(`
    INSERT INTO budget (id, day, daily, minute, calls) VALUES (1, ?, 1, ?, 1)
    ON CONFLICT(id) DO UPDATE SET
      day = excluded.day,
      daily = CASE WHEN day = excluded.day THEN daily + 1 ELSE 1 END,
      minute = excluded.minute,
      calls = CASE WHEN minute = excluded.minute THEN calls + 1 ELSE 1 END
    WHERE (day <> excluded.day OR daily < 200)
      AND (minute <> excluded.minute OR calls < 20)
    RETURNING id
  `, Math.floor(now / 86400000), Math.floor(now / 60000));
  return cursor.toArray().length === 1;
}

function reply(status, code, extra = {}) {
  return Response.json(status === 200 ? { text: code } : { error: code }, {
    status,
    headers: {
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'same-origin',
      ...extra
    }
  });
}

function isVoice(buffer) {
  if (buffer.byteLength < 46 || buffer.byteLength > maxBytes || buffer.byteLength % 2) return false;
  const data = new DataView(buffer);
  const u32 = off => data.getUint32(off, true);
  const u16 = off => data.getUint16(off, true);
  // Accept only the canonical 44-byte WAV header emitted by the browser adapter.
  return data.getUint32(0) === 0x52494646 && u32(4) === buffer.byteLength - 8
    && data.getUint32(8) === 0x57415645 && data.getUint32(12) === 0x666d7420
    && u32(16) === 16 && u16(20) === 1 && u16(22) === 1
    && u32(24) === 16000 && u32(28) === 32000 && u16(32) === 2 && u16(34) === 16
    && data.getUint32(36) === 0x64617461 && u32(40) === buffer.byteLength - 44;
}

export async function handle(request, env) {
  const url = new URL(request.url);
  const h = request.headers;
  if (url.origin !== origin || url.pathname !== '/_hpf/voice') return reply(404, 'route');
  if (request.method !== 'POST') return reply(405, 'method', { Allow: 'POST' });
  if (h.get('Origin') !== origin || (h.has('Sec-Fetch-Site') && h.get('Sec-Fetch-Site') !== 'same-origin')
      || !h.get('CF-Connecting-IP')) return reply(403, 'origin');
  if (!/^\?lang=(zh|en|ru)$/.test(url.search)) return reply(400, 'language');
  if (h.get('Content-Type') !== 'audio/wav' || h.has('Content-Encoding')) return reply(415, 'audio');
  const size = Number(h.get('Content-Length'));
  if (!Number.isSafeInteger(size) || size < 46 || size > maxBytes) return reply(413, 'size');
  try {
    const ipLimit = await env.VOICE_IP.limit({ key: h.get('CF-Connecting-IP') });
    if (!ipLimit.success) return reply(429, 'rate', { 'Retry-After': '60' });
    const bytes = await request.arrayBuffer();
    if (bytes.byteLength !== size || !isVoice(bytes)) return reply(400, 'audio');
    if (request.signal.aborted) return reply(400, 'cancel');
    const budget = env.VOICE_BUDGET.getByName('site');
    if (!(await budget.take())) return reply(429, 'budget');
    const result = await env.AI.run(model, {
      audio: Buffer.from(bytes).toString('base64'),
      language: url.searchParams.get('lang'),
      task: 'transcribe',
      vad_filter: true,
      condition_on_previous_text: false
    });
    const text = typeof result?.text === 'string' ? result.text.trim() : '';
    if (!text) return reply(422, 'empty');
    return reply(200, text);
  } catch {
    // Neither runtime errors from the provider nor request bytes belong in responses or logs.
    return reply(503, 'unavailable');
  }
}
