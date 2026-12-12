// This one-tab draft contains no original documents, audio or contact details.
const key = 'hpf.quote.v1';
const ttl = 5 * 60 * 1000;
type Draft = {origin:string; destination:string; cargo:string; message:string};
export function stageDraft(lang:string, draft:Draft) {
  sessionStorage.setItem(key, JSON.stringify({draft, lang, created:Date.now()}));
}
export function takeDraft(lang:string): Draft | undefined {
  try {
    const stored = sessionStorage.getItem(key);
    if (!stored) return;
    sessionStorage.removeItem(key);
    const data = JSON.parse(stored);
    const age = Date.now() - data.created;
    if (data.lang !== lang || !Number.isFinite(age) || age < 0 || age > ttl) return;
    const fields = {origin:500, destination:500, cargo:120, message:2500};
    if (Object.entries(fields).every(([k,n]) => typeof data.draft?.[k] === 'string' && data.draft[k].length <= n)) return data.draft;
  } catch { /* Storage disabled or stale. The original form remains available. */ }
}
