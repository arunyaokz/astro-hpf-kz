// Loaded only when a customer chooses to transcribe a recording.
(() => {
  const messages = {
    zh: {
      audio: '无法读取录音。请换一段录音，或直接输入货运需求。',
      size: '请选择不超过 10 MB、时长不超过 60 秒的录音。',
      rate: '录音转写次数较多，请稍等一分钟再试。',
      budget: '本站的语音转写额度暂时用完，请先输入文字。',
      empty: '没有听清，请靠近麦克风重录或输入文字。',
      unavailable: '暂时无法转写，请稍后重试或输入文字。',
      cancel: '已取消转写。',
      warning: '请核对转写中的地名、品名、数字和单位。'
    },
    en: {
      audio: 'We couldn’t read that recording. Try another file or type your shipment details.',
      size: 'Choose a recording of up to 60 seconds and 10 MB.',
      rate: 'Please wait a minute before transcribing another recording.',
      budget: 'Voice transcription has reached its limit. Please type your request for now.',
      empty: 'We couldn’t detect speech. Try recording closer to the microphone or type your request.',
      unavailable: 'Transcription is unavailable. Try again later or type your shipment details.',
      cancel: 'Transcription cancelled.',
      warning: 'Check the place names, cargo description, quantities and units in the transcript.'
    },
    ru: {
      audio: 'Не удалось прочитать аудиофайл. Выберите другую запись или опишите груз в сообщении.',
      size: 'Выберите запись длительностью до 60 секунд и размером до 10 МБ.',
      rate: 'Попробуйте расшифровать следующую запись через минуту.',
      budget: 'Лимит расшифровок на сайте исчерпан. Пока можно отправить запрос текстом.',
      empty: 'Не удалось разобрать речь. Поднесите микрофон ближе или введите текст.',
      unavailable: 'Расшифровка временно недоступна. Попробуйте позже или введите текст.',
      cancel: 'Расшифровка отменена.',
      warning: 'Проверьте в тексте названия городов, наименование груза, числа и единицы измерения.'
    }
  };

  function encode(buffer) {
    const count = buffer.length;
    const wav = new DataView(new ArrayBuffer(44 + count * 2));
    const u16 = (offset, value) => wav.setUint16(offset, value, true);
    const u32 = (offset, value) => wav.setUint32(offset, value, true);
    wav.setUint32(0, 0x52494646); // RIFF
    u32(4, 36 + count * 2);
    wav.setUint32(8, 0x57415645); // WAVE
    wav.setUint32(12, 0x666d7420); // fmt
    u32(16, 16);
    u16(20, 1);
    u16(22, 1);
    u32(24, 16000);
    u32(28, 32000);
    u16(32, 2);
    u16(34, 16);
    wav.setUint32(36, 0x64617461); // data
    u32(40, count * 2);
    const channels = Array.from({ length: buffer.numberOfChannels }, (_, n) => buffer.getChannelData(n));
    for (let i = 0; i < count; i++) {
      let sample = 0;
      for (const channel of channels) sample += channel[i];
      sample = Math.max(-1, Math.min(1, sample / channels.length));
      wav.setInt16(44 + i * 2, Math.round(sample * (sample < 0 ? 32768 : 32767)), true);
    }
    return wav.buffer;
  }

  window.HPFtranscribe = async (blob, lang, signal) => {
    const language = ['zh', 'ru', 'en'].includes(lang) ? lang : 'en';
    const copy = messages[language];
    const check = () => { if (signal?.aborted) throw new DOMException(copy.cancel, 'AbortError'); };
    check();
    if (!blob?.size || blob.size > 10 * 1024 * 1024) throw new Error(copy.size);
    let decoded;
    try {
      // decodeAudioData resamples the input to the context rate without starting playback.
      const Audio = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      decoded = await new Audio(1, 1, 16000).decodeAudioData(await blob.arrayBuffer());
    } catch {
      check();
      throw new Error(copy.audio);
    }
    check();
    if (decoded.sampleRate !== 16000 || !decoded.length || !decoded.numberOfChannels) throw new Error(copy.audio);
    if (decoded.length > 960000) throw new Error(copy.size);

    const controller = new AbortController();
    const cancel = () => controller.abort();
    const timer = setTimeout(cancel, 45000);
    signal?.addEventListener('abort', cancel, { once: true });
    let response, data;
    try {
      response = await fetch('/_hpf/voice?lang=' + language, {
        method: 'POST',
        headers: { 'Content-Type': 'audio/wav' },
        body: encode(decoded),
        mode: 'same-origin', credentials: 'omit', cache: 'no-store', redirect: 'error',
        referrerPolicy: 'same-origin', signal: controller.signal
      });
      data = await response.json();
    } catch {
      check();
      throw new Error(copy.unavailable);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
    }
    check();
    if (!response.ok) {
      const code = ['size', 'rate', 'budget', 'audio', 'empty'].includes(data?.error) ? data.error : 'unavailable';
      throw new Error(copy[code]);
    }
    const text = typeof data?.text === 'string' ? data.text.trim() : '';
    if (!text) throw new Error(copy.empty);
    return { text, warning: copy.warning };
  };
})();
