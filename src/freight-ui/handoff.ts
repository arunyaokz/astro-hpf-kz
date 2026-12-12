// Only the customer-approved values cross pages. Do not include source documents or AI turns.
const key = 'hpf.quote.v1';
const ttl = 5 * 60 * 1000;
export const draftLimits = { origin: 500, destination: 500, cargo: 120, window: 500, message: 2500 };
type Draft = Record<keyof typeof draftLimits, string>;

function checked(value: unknown): Draft | undefined {
  if (!value || typeof value !== 'object') return;
  const source = value as Partial<Draft>;
  const draft = {} as Draft;
  for (const field of Object.keys(draftLimits) as (keyof Draft)[]) {
    // Old, not-yet-consumed manual drafts lack a delivery window.
    const value = field === 'window' && source[field] === undefined ? '' : source[field];
    if (typeof value !== 'string' || value.length > draftLimits[field]) return;
    draft[field] = value;
  }
  return draft;
}

export function stageDraft(lang:string, draft:Draft) {
  const clean = checked(draft);
  sessionStorage.removeItem(key);
  if (!clean) throw new Error('invalid-draft');
  sessionStorage.setItem(key, JSON.stringify({draft:clean, lang, created:Date.now()}));
}
export function takeDraft(lang:string): Draft | undefined {
  try {
    const stored = sessionStorage.getItem(key);
    if (!stored) return;
    sessionStorage.removeItem(key);
    const data = JSON.parse(stored);
    const age = Date.now() - data.created;
    if (data.lang !== lang || !Number.isFinite(age) || age < 0 || age > ttl) return;
    return checked(data.draft);
  } catch { /* Storage disabled or stale. The original form remains available. */ }
}
