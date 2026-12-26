/**
 * Linh & Lam Vocab Studio — Core pure helpers (zero dependencies, ES Module).
 * Imported directly by index.html and Node unit tests (tests/core.test.mjs).
 */

export const DAY = 86400000;
export const INTERVALS = [0, 1, 3, 7, 14, 30];
export const REVIEW_GAPS = [1, 3, 7, 14];
export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export const CLAUDE_DEFAULT = 'claude-haiku-4-5';
export const AI_MODELS = [
  ['claude-haiku-4-5', 'Haiku 4.5 — nhanh, rẻ (khuyên dùng)'],
  ['claude-sonnet-4-5', 'Sonnet 4.5 — chính xác hơn, chậm hơn']
];
export const AI_DOMAINS = ['dictionary.cambridge.org', 'oxfordlearnersdictionaries.com'];

export const FIRESTORE_WARN_BYTES = 800000;
export const FIRESTORE_MAX_BYTES = 950000;

export const POS_LABEL = {
  n: 'Danh từ', v: 'Động từ', adj: 'Tính từ', adv: 'Trạng từ',
  prep: 'Giới từ', conj: 'Liên từ', pron: 'Đại từ', det: 'Hạn định từ',
  interj: 'Thán từ', phr: 'Cụm từ', abbr: 'Viết tắt'
};

export const POS_MAP = {
  noun: 'n', verb: 'v', adjective: 'adj', adverb: 'adv', preposition: 'prep',
  conjunction: 'conj', pronoun: 'pron', determiner: 'det', article: 'det',
  interjection: 'interj', exclamation: 'interj', abbreviation: 'abbr', phrase: 'phr',
  'danh từ': 'n', 'động từ': 'v', 'tính từ': 'adj', 'trạng từ': 'adv',
  'giới từ': 'prep', 'liên từ': 'conj', 'đại từ': 'pron', 'thán từ': 'interj'
};

export const POS_NORM = {
  noun: 'n', 'n.': 'n', verb: 'v', 'v.': 'v', adjective: 'adj', 'adj.': 'adj',
  adverb: 'adv', 'adv.': 'adv', preposition: 'prep', pronoun: 'pron', conjunction: 'conj',
  'danh từ': 'n', 'động từ': 'v', 'tính từ': 'adj', 'trạng từ': 'adv'
};

export const STATE_META = {
  new: { label: 'Mới', cls: 'bg-slate-500/10 text-slate-500', color: '#ccc5b7' },
  learning: { label: 'Đang học', cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-300', color: '#f59e0b' },
  familiar: { label: 'Đang nhớ', cls: 'bg-sky-500/15 text-sky-600 dark:text-sky-300', color: '#0ea5e9' },
  mastered: { label: 'Thành thạo', cls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300', color: '#10b981' }
};

/* =====================================================================
 * ESCAPING, SANITIZATION & SECURITY
 * ===================================================================== */

export const esc = s => String(s ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

export const escJs = s => String(s ?? '')
  .replace(/\\/g, '\\\\')
  .replace(/'/g, "\\'")
  .replace(/"/g, '&quot;')
  .replace(/</g, '\\u003c')
  .replace(/>/g, '\\u003e')
  .replace(/[\r\n\u2028\u2029]+/g, ' ');

export const escRe = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const uid = p => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** Strictly allow only http:// or https:// URLs. Returns normalized href or ''. */
export function safeHttpUrl(u) {
  const raw = String(u ?? '').trim();
  if (!/^https?:\/\//i.test(raw)) return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.href;
  } catch {
    return '';
  }
}

/** Validate URL belongs to an allowlisted dictionary domain (strict hostname check). */
export function isAllowedDictUrl(u, domains = AI_DOMAINS) {
  const safe = safeHttpUrl(u);
  if (!safe) return false;
  try {
    const host = new URL(safe).hostname.toLowerCase();
    return domains.some(d => host === d || host.endsWith('.' + d));
  } catch {
    return false;
  }
}

/** Validate Firebase web config shape before saving from user input or links. */
export function validateFbConfig(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
  const req = ['apiKey', 'authDomain', 'projectId', 'appId'];
  const clean = {};
  for (const k of req) {
    const v = typeof obj[k] === 'string' ? obj[k].trim() : '';
    if (!v || v.length > 200) return null;
    clean[k] = v;
  }
  if (!/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/i.test(clean.authDomain)) return null;
  if (!/^[a-z0-9-]+$/i.test(clean.projectId)) return null;
  for (const opt of ['storageBucket', 'messagingSenderId', 'measurementId']) {
    if (typeof obj[opt] === 'string' && obj[opt].trim() && obj[opt].trim().length <= 200) {
      clean[opt] = obj[opt].trim();
    }
  }
  return clean;
}

export const cleanKey = k => String(k || '').replace(/[^A-Za-z0-9_\-.]/g, '');

export const safeName = s => String(s || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/đ/g, 'd')
  .replace(/Đ/g, 'D')
  .replace(/[^\w\- ]+/g, '')
  .trim()
  .replace(/\s+/g, '-')
  .slice(0, 50) || 'tu-vung';

export function mdLite(t) {
  return esc(t)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/^#{1,4}\s*(.+)$/gm, '<b>$1</b>')
    .replace(/^\s*[-•]\s+(.+)$/gm, '<div class="flex gap-2"><span class="text-brand-500">•</span><span>$1</span></div>')
    .replace(/\n{2,}/g, '<div class="h-2"></div>')
    .replace(/\n/g, '<br>');
}

export function migrateAiModel(model) {
  if (model === 'claude-haiku-5-5') return 'claude-haiku-4-5';
  if (model === 'claude-sonnet-5-5') return 'claude-sonnet-4-5';
  return model || CLAUDE_DEFAULT;
}

/* =====================================================================
 * TEXT, DICTIONARY & VOCAB HELPERS
 * ===================================================================== */

export const shuffle = arr => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const normEn = s => String(s || '')
  .toLowerCase()
  .replace(/[’`]/g, "'")
  .replace(/[^a-z' ]+/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

export const normVi = s => String(s || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/đ/gi, 'd')
  .toLowerCase()
  .replace(/\s+/g, ' ')
  .trim();

export function lev(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

export const sim = (a, b) => (!a && !b) ? 1 : 1 - lev(a, b) / Math.max(a.length, b.length);

export function famOf(s) {
  const f = { n: '', v: '', adj: '', adv: '' };
  (s || '').split(';').forEach(p => {
    const [k, v] = p.split('=');
    if (k && v && (k.trim() in f)) f[k.trim()] = v.trim();
  });
  return f;
}

export const normPos = p => String(p || '')
  .split(/[,/;]/)
  .map(x => {
    x = x.trim().toLowerCase();
    return POS_NORM[x] || x;
  })
  .filter(Boolean)
  .join(', ');

export function splitTermCell(s) {
  s = String(s || '').trim();
  const ipa = [];
  s = s.replace(/\/[^/]{1,60}\//g, m => { ipa.push(m); return ' '; });
  let pos = '';
  s = s.replace(/\(\s*((?:n|v|adj|adv|phr|prep|pron|conj|det|interj|noun|verb|adjective|adverb|phrase|phrasal verb)\.?(?:\s*[,/]\s*(?:n|v|adj|adv|phr|noun|verb|adjective|adverb)\.?)*)\s*\)/i, (_m, p) => {
    pos = p;
    return ' ';
  });
  return { term: s.replace(/[·•]/g, ' ').replace(/\s+/g, ' ').trim(), pos: pos ? normPos(pos) : '', ipa };
}

export function parseSenses(def) {
  const out = [];
  const s = String(def || '');
  const re = /\[([^\]]+)\]\s*([^[]*)/g;
  let m;
  while ((m = re.exec(s))) {
    const t = m[2].replace(/[\s;|]+$/, '').trim();
    if (t) out.push({ pos: m[1].trim(), text: t });
  }
  if (!out.length && s.trim()) out.push({ pos: '', text: s.trim() });
  return out;
}

export const plainDef = d => parseSenses(d).map(x => x.text).join('; ');

export function syllables(ipa) {
  const s = String(ipa || '').replace(/[/[\]]/g, '').trim();
  if (!s) return [];
  return s.split(/\.|(?=[ˈˌ])/).filter(Boolean).map(p => ({
    t: p.replace(/[ˈˌ]/g, ''),
    st: p.startsWith('ˈ') ? 1 : p.startsWith('ˌ') ? 2 : 0
  })).filter(x => x.t);
}

export function inflections(term) {
  const t = String(term || '').toLowerCase().trim();
  if (!t) return [];
  const f = new Set([t, t + 's', t + 'es', t + 'd', t + 'ed', t + 'ing']);
  if (t.endsWith('e')) f.add(t.slice(0, -1) + 'ing');
  if (/[^aeiou]y$/.test(t)) {
    f.add(t.slice(0, -1) + 'ies');
    f.add(t.slice(0, -1) + 'ied');
  }
  if (/[^aeiou][aeiou][bdgmnprt]$/.test(t)) {
    const l = t.slice(-1);
    f.add(t + l + 'ed');
    f.add(t + l + 'ing');
  }
  if (t === 'lead') f.add('led');
  return [...f].sort((a, b) => b.length - a.length);
}

export const formsRe = (term, flags = 'i') => {
  const list = inflections(term);
  return new RegExp(`\\b(${(list.length ? list : ['']).map(escRe).join('|')})\\b`, flags);
};

export const highlightTerm = (note, term) =>
  esc(note).replace(formsRe(term, 'gi'), '<b class="not-italic text-brand-600 dark:text-brand-300">$1</b>');

export const blankTerm = (note, term) => String(note || '').replace(formsRe(term, 'gi'), '_____');

export const cambridgeUrl = w =>
  `https://dictionary.cambridge.org/dictionary/english-vietnamese/${encodeURIComponent(String(w).toLowerCase().trim().replace(/\s+/g, '-'))}`;

export const oxfordUrl = w =>
  `https://www.oxfordlearnersdictionaries.com/definition/english/${encodeURIComponent(String(w).toLowerCase().trim().replace(/\s+/g, '-'))}`;

export const fixUS = s => !s ? s : s.replace(/[^/ ]+/g, w => {
  const syl = w.split(/(?=[.ˈˌ])/);
  const mono = syl.length === 1;
  return syl.map(x => (mono || /^[ˈˌ]/.test(x)) ? x.replace(/i(?!ː)(?=r)/g, 'ɪ').replace(/i(?!ː)/g, 'iː') : x).join('');
});

export const isFormula = t => /[+]|\.\.\.|…|\b(S|O|V|N)\b/.test(String(t || ''));

export const jsonRepair = t => String(t || '')
  .replace(/^\s*```(?:json)?/i, '')
  .replace(/```\s*$/, '')
  .replace(/[“”]/g, '"')
  .replace(/,\s*([}\]])/g, '$1')
  .trim();

export function fixUrl(u) {
  return u && u.startsWith('//') ? 'https:' + u : (u || '');
}

export function parseDictApi(js) {
  const out = { uk: '', us: '', gen: '', audio: { uk: '', us: '', any: '' }, groups: [] };
  (Array.isArray(js) ? js : []).forEach(en => {
    (en.phonetics || []).forEach(p => {
      const a = fixUrl(p.audio || ''), t = p.text || '';
      if (/-uk\.mp3/i.test(a)) {
        if (!out.audio.uk) out.audio.uk = a;
        if (t && !out.uk) out.uk = t;
      } else if (/-us\.mp3/i.test(a)) {
        if (!out.audio.us) out.audio.us = a;
        if (t && !out.us) out.us = t;
      } else {
        if (a && !out.audio.any) out.audio.any = a;
        if (t && !out.gen) out.gen = t;
      }
    });
    if (en.phonetic && !out.gen) out.gen = en.phonetic;
    (en.meanings || []).forEach(m => {
      const raw = (m.partOfSpeech || '').toLowerCase();
      const pos = POS_MAP[raw] || raw;
      let g = out.groups.find(x => x.pos === pos);
      if (!g) { g = { pos, en: [], vi: [] }; out.groups.push(g); }
      (m.definitions || []).forEach(d => {
        if (g.en.length < 3) g.en.push({ def: d.definition, ex: d.example || '' });
      });
    });
  });
  const wrap = s => s ? ('/' + String(s).replace(/^[/[]+|[/\]]+$/g, '') + '/') : '';
  const uk = out.uk || out.gen || out.us, us = out.us || out.gen || out.uk;
  out.uk = wrap(uk);
  out.us = wrap(us);
  return out;
}

export function parseGoogle(js) {
  const primary = (js?.[0] || []).map(x => x?.[0] || '').join('').trim();
  const groups = [];
  (js?.[1] || []).forEach(e => {
    const raw = String(e?.[0] || '').toLowerCase();
    const pos = POS_MAP[raw] || raw;
    const words = (e?.[1] || []).filter(Boolean);
    if (words.length) groups.push({ pos, vi: words.slice(0, 6) });
  });
  return { primary, groups };
}

export function defFromLookup(res, chosen) {
  const parts = [];
  (res.groups || []).forEach(g => {
    const vis = chosen ? g.vi.filter(v => chosen[g.pos] && chosen[g.pos].has(v)) : g.vi.slice(0, 3);
    if (vis.length) parts.push(g.pos ? `[${g.pos}] ${vis.join(', ')}` : vis.join(', '));
  });
  if (!parts.length && res.primary && normEn(res.primary) !== normEn(res.term)) parts.push(res.primary);
  if (!parts.length) (res.groups || []).forEach(g => { if (g.en[0]) parts.push(`[${g.pos}] (EN) ${g.en[0].def}`); });
  return parts.join('; ');
}

export const enFromLookup = res =>
  (res.groups || []).filter(g => g.en.length).map(g => `[${g.pos}] ${g.en[0].def}`).join('; ');

export const posFromLookup = res =>
  [...new Set((res.groups || []).filter(g => g.pos && (g.vi.length || g.en.length)).map(g => g.pos))].join(', ');

/* =====================================================================
 * CARDS & SRS
 * ===================================================================== */

export function statusToSrs(st, now = Date.now()) {
  if (st === 'mastered') return { box: 5, seen: 1, right: 1, due: now + 15 * DAY };
  if (st === 'learning') return { box: 2, seen: 1, due: now };
  return {};
}

export function normalizeCard(c) {
  c = c || {};
  return {
    id: c.id || uid('c'),
    term: String(c.term || '').trim(),
    pos: c.pos || '',
    ipaUK: c.ipaUK || c.phonetic || '',
    ipaUS: c.ipaUS || c.ipaUK || c.phonetic || '',
    variants: Array.isArray(c.variants) ? c.variants : [],
    definition: c.definition || '',
    en: c.en || '',
    note: c.note || '',
    family: Object.assign({ n: '', v: '', adj: '', adv: '' }, c.family || {}),
    audio: c.audio || {},
    srs: Object.assign({ box: 0, due: 0, seen: 0, right: 0, wrong: 0, last: 0 }, c.srs || statusToSrs(c.status)),
    pron: Object.assign({ best: 0, last: 0, tries: 0 }, c.pron || {})
  };
}

export function cardState(c) {
  if (!c.srs.seen) return 'new';
  if (c.srs.box >= 5) return 'mastered';
  if (c.srs.box >= 3) return 'familiar';
  return 'learning';
}

export const isDue = (c, now = Date.now()) => c.srs.seen > 0 && c.srs.due <= now;
export const strength = c => c.srs.seen ? c.srs.box / 5 : 0;

/** Pure SRS update; mutates card.srs and returns { wasNew, box, due }. */
export function gradeCard(c, ok, now = Date.now()) {
  const s = c.srs;
  const wasNew = !s.seen;
  s.seen++;
  s.last = now;
  if (ok) {
    s.right++;
    s.box = Math.min(5, (s.box || 0) + 1);
    s.due = now + INTERVALS[s.box] * DAY;
  } else {
    s.wrong++;
    s.box = 1;
    s.due = now + 10 * 60 * 1000;
  }
  return { wasNew, box: s.box, due: s.due };
}

/* =====================================================================
 * SYNC MERGE & FIRESTORE STORAGE BUDGET
 * ===================================================================== */

export function packProgress(c) {
  const s = c.srs || {}, p = c.pron || {};
  return [s.box || 0, s.due || 0, s.seen || 0, s.right || 0, s.wrong || 0, s.last || 0, p.best || 0, p.last || 0, p.tries || 0, p.t || 0];
}

export function unpackProgress(c, a) {
  c.srs = { box: a[0] || 0, due: a[1] || 0, seen: a[2] || 0, right: a[3] || 0, wrong: a[4] || 0, last: a[5] || 0 };
  c.pron = { best: a[6] || 0, last: a[7] || 0, tries: a[8] || 0, t: a[9] || 0 };
}

export function mergeP(x, y) {
  if (!x) return y;
  if (!y) return x;
  const s = (x[5] || 0) >= (y[5] || 0) ? x : y;
  const p = (x[9] || 0) >= (y[9] || 0) ? x : y;
  return [...s.slice(0, 6), ...p.slice(6, 10)];
}

export function mergeCardLists(base, other) {
  const om = new Map((other || []).map(c => [c.id, c]));
  return (base || []).map(c => {
    const o = om.get(c.id);
    if (!o) return c;
    const cs = c.srs || {}, os = o.srs || {}, cp = c.pron || {}, op = o.pron || {};
    return {
      ...c,
      srs: (os.last || 0) > (cs.last || 0) ? os : cs,
      pron: (op.t || 0) > (cp.t || 0) ? op : cp
    };
  });
}

export function mergeCounters(a, b) {
  const out = {};
  [a || {}, b || {}].forEach(D => Object.entries(D).forEach(([k, v]) => {
    const o = out[k] || (out[k] = {});
    Object.entries(v || {}).forEach(([f, n]) => { o[f] = Math.max(o[f] || 0, n || 0); });
  }));
  return out;
}

export function mergeSnaps(a, b) {
  if (!a) return b;
  if (!b) return a;
  const A = (a.updatedAt || 0) >= (b.updatedAt || 0) ? a : b;
  const B = A === a ? b : a;
  const mergedPrefs = { ...(B.prefs || {}), ...(A.prefs || {}) };
  // Merge nested learning state maps/lists instead of dropping older device's progress
  if (A.prefs?.weakPhonemes || B.prefs?.weakPhonemes) {
    const wp = {};
    const keys = new Set([...Object.keys(B.prefs?.weakPhonemes || {}), ...Object.keys(A.prefs?.weakPhonemes || {})]);
    keys.forEach(k => {
      const x = A.prefs?.weakPhonemes?.[k];
      const y = B.prefs?.weakPhonemes?.[k];
      if (!x) wp[k] = { count: y.count || 0, last: y.last || 0, words: Array.isArray(y.words) ? [...y.words] : [] };
      else if (!y) wp[k] = { count: x.count || 0, last: x.last || 0, words: Array.isArray(x.words) ? [...x.words] : [] };
      else {
        wp[k] = {
          count: Math.max(x.count || 0, y.count || 0),
          last: Math.max(x.last || 0, y.last || 0),
          words: [...new Set([...(Array.isArray(x.words) ? x.words : []), ...(Array.isArray(y.words) ? y.words : [])])].slice(0, 8)
        };
      }
    });
    mergedPrefs.weakPhonemes = wp;
  }
  if (A.prefs?.lessonSteps || B.prefs?.lessonSteps) {
    const ls = {};
    const days = new Set([...Object.keys(B.prefs?.lessonSteps || {}), ...Object.keys(A.prefs?.lessonSteps || {})]);
    days.forEach(day => {
      const m = {};
      const x = A.prefs?.lessonSteps?.[day] || {};
      const y = B.prefs?.lessonSteps?.[day] || {};
      new Set([...Object.keys(y), ...Object.keys(x)]).forEach(sk => { m[sk] = Boolean(x[sk] || y[sk]); });
      ls[day] = m;
    });
    mergedPrefs.lessonSteps = ls;
  }
  if (Array.isArray(A.prefs?.readMissed) || Array.isArray(B.prefs?.readMissed)) {
    mergedPrefs.readMissed = [...new Set([
      ...(Array.isArray(A.prefs?.readMissed) ? A.prefs.readMissed : []),
      ...(Array.isArray(B.prefs?.readMissed) ? B.prefs.readMissed : [])
    ])].slice(0, 24);
  }
  const out = {
    v: 5,
    updatedAt: Math.max(a.updatedAt || 0, b.updatedAt || 0),
    owner: A.owner || B.owner || null,
    prefs: mergedPrefs,
    presetResetAt: Math.max(a.presetResetAt || 0, b.presetResetAt || 0)
  };
  out.deleted = { ...(B.deleted || {}) };
  Object.entries(A.deleted || {}).forEach(([k, v]) => { out.deleted[k] = Math.max(out.deleted[k] || 0, v); });
  out.progress = {};
  new Set([...Object.keys(a.progress || {}), ...Object.keys(b.progress || {})]).forEach(k => {
    out.progress[k] = mergeP((a.progress || {})[k], (b.progress || {})[k]);
  });
  out.dailyDev = {};
  new Set([...Object.keys(a.dailyDev || {}), ...Object.keys(b.dailyDev || {})]).forEach(dev => {
    out.dailyDev[dev] = mergeCounters((a.dailyDev || {})[dev], (b.dailyDev || {})[dev]);
  });
  out.presetMeta = {};
  new Set([...Object.keys(a.presetMeta || {}), ...Object.keys(b.presetMeta || {})]).forEach(k => {
    const x = (a.presetMeta || {})[k] || {}, y = (b.presetMeta || {})[k] || {};
    const m = {};
    const bms = [x.bm, y.bm].filter(Boolean);
    if (bms.length) m.bm = Math.min(...bms);
    const c = (x.t || 0) >= (y.t || 0) ? x : y;
    if (c.cards) { m.cards = mergeCardLists(c.cards, (c === x ? y : x).cards); m.t = c.t || 0; }
    if (Object.keys(m).length) out.presetMeta[k] = m;
  });
  const ma = new Map((a.mine || []).map(s => [s.id, s]));
  const mb = new Map((b.mine || []).map(s => [s.id, s]));
  const order = [...(A.mine || []).map(s => s.id), ...(B.mine || []).map(s => s.id)];
  out.mine = [];
  [...new Set(order)].forEach(id => {
    const x = ma.get(id), y = mb.get(id);
    let s;
    if (x && y) {
      const base = (x.updatedAt || 0) >= (y.updatedAt || 0) ? x : y;
      const o = base === x ? y : x;
      s = {
        ...base,
        cards: mergeCardLists(base.cards, o.cards),
        bestMatchTime: [base.bestMatchTime, o.bestMatchTime].filter(Boolean).sort((p, q) => p - q)[0] || null
      };
    } else {
      s = x || y;
    }
    const del = out.deleted[id];
    if (del && del >= (s.updatedAt || 0)) return;
    out.mine.push(s);
  });
  return out;
}

/** Convert a legacy pre-v5 backup payload ({ sets: [...] }) into a v5 snapshot purely in memory (no localStorage temp writes). */
export function normalizeLegacyBackup(obj, deviceId = 'dev-legacy') {
  const sets = Array.isArray(obj?.sets) ? obj.sets : [];
  const progress = {};
  const presetMeta = {};
  const mine = [];
  for (const rawSet of sets) {
    if (!rawSet || typeof rawSet !== 'object') continue;
    const cards = Array.isArray(rawSet.cards) ? rawSet.cards.map(normalizeCard) : [];
    if (rawSet.preset) {
      const m = {};
      if (rawSet.bestMatchTime) m.bm = rawSet.bestMatchTime;
      if (rawSet.edited) {
        m.cards = cards;
        m.t = Number(rawSet.updatedAt) || 0;
      }
      if (Object.keys(m).length) presetMeta[rawSet.id] = m;
      for (const c of cards) {
        if (c.srs.seen || c.pron.tries || c.srs.last) progress[c.id] = packProgress(c);
      }
    } else {
      mine.push({ ...rawSet, preset: false, cards });
    }
  }
  const hasDailyDev = obj?.dailyDev && typeof obj.dailyDev === 'object' && Object.keys(obj.dailyDev).length > 0;
  const dailyDev = hasDailyDev
    ? obj.dailyDev
    : (obj?.daily && typeof obj.daily === 'object' ? { [deviceId]: obj.daily } : {});
  return {
    v: 5,
    updatedAt: Number(obj?.updatedAt) || 0,
    owner: obj?.owner || null,
    mine,
    progress,
    presetMeta,
    dailyDev,
    prefs: obj?.prefs && typeof obj.prefs === 'object' ? obj.prefs : {},
    deleted: obj?.deleted && typeof obj.deleted === 'object' ? obj.deleted : {},
    presetResetAt: Number(obj?.presetResetAt) || 0
  };
}

/** Parse and merge a STORE5 or legacy backup JSON string with the active snapshot without mutating inputs on error. */
export function parseAndMergeBackup(rawText, currentSnap, legacyDeviceId = 'dev-legacy') {
  const isPlainObj = v => Boolean(v && typeof v === 'object' && !Array.isArray(v));
  let obj;
  try {
    obj = JSON.parse(String(rawText ?? ''));
  } catch {
    return { ok: false, error: 'File không hợp lệ' };
  }
  if (!isPlainObj(obj)) {
    return { ok: false, error: 'File không phải bản sao lưu Linh&Lâm' };
  }
  const isSnap = obj.v === 5 && (Array.isArray(obj.mine) || isPlainObj(obj.progress) || isPlainObj(obj.prefs));
  const isLegacy = Array.isArray(obj.sets);
  if (!isSnap && !isLegacy) {
    return { ok: false, error: 'File không phải bản sao lưu Linh&Lâm' };
  }
  if (isSnap) {
    if (obj.mine !== undefined && (!Array.isArray(obj.mine) || obj.mine.some(s => !isPlainObj(s) || typeof s.id !== 'string'))) {
      return { ok: false, error: 'File sao lưu bị hỏng (danh sách học phần không hợp lệ)' };
    }
    if (obj.progress !== undefined && !isPlainObj(obj.progress)) {
      return { ok: false, error: 'File sao lưu bị hỏng (tiến độ không hợp lệ)' };
    }
    if (obj.prefs !== undefined && !isPlainObj(obj.prefs)) {
      return { ok: false, error: 'File sao lưu bị hỏng (cài đặt không hợp lệ)' };
    }
    if (obj.dailyDev !== undefined && !isPlainObj(obj.dailyDev)) {
      return { ok: false, error: 'File sao lưu bị hỏng (thống kê ngày không hợp lệ)' };
    }
    if (obj.deleted !== undefined && !isPlainObj(obj.deleted)) {
      return { ok: false, error: 'File sao lưu bị hỏng (danh sách xóa không hợp lệ)' };
    }
    if (obj.presetMeta !== undefined && !isPlainObj(obj.presetMeta)) {
      return { ok: false, error: 'File sao lưu bị hỏng (dữ liệu bộ có sẵn không hợp lệ)' };
    }
  }
  try {
    const safeCurrent = currentSnap ? JSON.parse(JSON.stringify(currentSnap)) : null;
    const incoming = isSnap
      ? {
          v: 5,
          updatedAt: Number(obj.updatedAt) || 0,
          owner: obj.owner || null,
          mine: (obj.mine || []).map(s => ({ ...s, preset: false, cards: Array.isArray(s.cards) ? s.cards.map(normalizeCard) : [] })),
          progress: obj.progress || {},
          presetMeta: obj.presetMeta || {},
          dailyDev: obj.dailyDev || {},
          prefs: obj.prefs || {},
          deleted: obj.deleted || {},
          presetResetAt: Number(obj.presetResetAt) || 0
        }
      : normalizeLegacyBackup(obj, legacyDeviceId);
    const merged = mergeSnaps(safeCurrent, incoming);
    merged.owner = safeCurrent?.owner || null;
    const incomingSets = (incoming.mine || []).length;
    const incomingProgress = Object.keys(incoming.progress || {}).length;
    return { ok: true, kind: isSnap ? 'v5' : 'legacy', merged, summary: { incomingSets, incomingProgress } };
  } catch {
    return { ok: false, error: 'File sao lưu bị hỏng hoặc không tương thích' };
  }
}

export function estimateDocBytes(strOrObj) {
  const s = typeof strOrObj === 'string' ? strOrObj : JSON.stringify(strOrObj || {});
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s).length;
  return s.length;
}

export function checkFirestoreBudget(blobOrSnap) {
  const bytes = estimateDocBytes(blobOrSnap);
  return {
    bytes,
    kb: Math.round(bytes / 1024),
    pct: Math.min(100, Math.round(bytes / FIRESTORE_MAX_BYTES * 100)),
    warn: bytes >= FIRESTORE_WARN_BYTES,
    overLimit: bytes > FIRESTORE_MAX_BYTES
  };
}

/** Prune old AI chat, AI lookup history, and Reading history to keep doc under Firestore ceiling. */
export function pruneSnapshotHistory(prefs, opts = {}) {
  const p = prefs || {};
  const maxChat = opts.maxChat ?? 10;
  const maxAiHist = opts.maxAiHist ?? 5;
  const maxReadHist = opts.maxReadHist ?? 15;
  const maxReadSeen = opts.maxReadSeen ?? 120;
  let removed = 0;
  if (Array.isArray(p.chat) && p.chat.length > maxChat) {
    removed += p.chat.length - maxChat;
    p.chat = p.chat.slice(-maxChat);
  }
  if (Array.isArray(p.aiHistory) && p.aiHistory.length > maxAiHist) {
    removed += p.aiHistory.length - maxAiHist;
    p.aiHistory = p.aiHistory.slice(0, maxAiHist);
  }
  if (Array.isArray(p.readHist) && p.readHist.length > maxReadHist) {
    removed += p.readHist.length - maxReadHist;
    p.readHist = p.readHist.slice(0, maxReadHist);
  }
  if (Array.isArray(p.readSeen) && p.readSeen.length > maxReadSeen) {
    removed += p.readSeen.length - maxReadSeen;
    p.readSeen = p.readSeen.slice(0, maxReadSeen);
  }
  return { removed, prefs: p };
}

/* =====================================================================
 * ROLLING 7-DAY LESSON SCHEDULE (VIETNAM TIMEZONE)
 * ===================================================================== */

export const pad2 = n => String(n).padStart(2, '0');

export const vnDayKey = (ms = Date.now()) =>
  new Date(Number(ms) + 7 * 3600000).toISOString().slice(0, 10);

export const parseDayUtc = k => {
  const [y, m, d] = String(k).split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

export const parseDay = k => {
  const [y, m, d] = String(k).split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (k, n) => {
  const d = parseDay(k);
  d.setDate(d.getDate() + n);
  return dayKey(d);
};

export const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export const fmtDay = k => {
  const d = parseDay(k);
  return `${WD[d.getDay()]} ${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}`;
};

export function vnToday(now = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(now);
  } catch {
    return dayKey(now);
  }
}

export function isValidDayKey(k) {
  return typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k) && !Number.isNaN(parseDay(k).getTime());
}

/** Return the Monday (YYYY-MM-DD) of the ISO week containing dayStr. */
export function mondayOfWeek(dayStr) {
  const d = parseDay(dayStr);
  const offset = (d.getDay() + 6) % 7; // Mon=0..Sun=6
  return addDays(dayStr, -offset);
}

/**
 * Resolve active rolling 7-day cycle start date anchored to prefs.lessonStart.
 * If unset, invalid, in the future, or expired (>= cycleLen days old), defaults to
 * the current Vietnam-timezone Monday so "Buổi hôm nay" & 7-day strip ALWAYS stay active.
 */
export function resolveLessonCycle(today, storedStart, cycleLen = 7) {
  const defaultStart = mondayOfWeek(today);
  if (!isValidDayKey(storedStart)) {
    return { start: defaultStart, dayIndex: Math.round((parseDay(today) - parseDay(defaultStart)) / DAY), resetSuggested: false, autoRolled: true };
  }
  const diff = Math.round((parseDay(today) - parseDay(storedStart)) / DAY);
  if (diff < 0 || diff >= cycleLen) {
    return { start: defaultStart, dayIndex: Math.round((parseDay(today) - parseDay(defaultStart)) / DAY), resetSuggested: true, autoRolled: true };
  }
  return { start: storedStart, dayIndex: diff, resetSuggested: false, autoRolled: false };
}

/** Map lesson templates onto concrete rolling dates starting at cycleStart. */
export function buildRollingSchedule(lessons, cycleStart) {
  return (lessons || []).map((L, idx) => ({
    ...L,
    dayOffset: typeof L.dayOffset === 'number' ? L.dayOffset : idx,
    date: addDays(cycleStart, typeof L.dayOffset === 'number' ? L.dayOffset : idx)
  }));
}

/**
 * Compute [1, 3, 7, 14]-day review targets for a rolling 7-day notebook.
 * On review days (Day 7), pulls all earlier days of the cycle + standard gaps.
 */
export function computeCycleReviews(today, scheduledLessons, allCards = [], now = Date.now()) {
  const todayLesson = scheduledLessons.find(x => x.date === today) || null;
  const gaps = todayLesson && todayLesson.review
    ? [...new Set([1, 2, 3, 4, 5, 6, ...REVIEW_GAPS])].sort((a, b) => a - b)
    : [...REVIEW_GAPS];

  const lessonReviews = [];
  const usedLessonNums = new Set();
  for (const g of gaps) {
    const targetDate = addDays(today, -g);
    const match = scheduledLessons.find(x => x.date === targetDate);
    if (match && !usedLessonNums.has(match.so)) {
      usedLessonNums.add(match.so);
      lessonReviews.push({ g, lesson: match });
    }
  }

  // Also pull SRS cards studied 1/3/7/14 days ago or currently due
  const dueCards = (allCards || []).filter(c => {
    if (!c || !c.srs || !c.srs.seen) return false;
    if (isDue(c, now)) return true;
    if (c.srs.last) {
      const daysAgo = Math.round((parseDayUtc(today) - parseDayUtc(vnDayKey(c.srs.last))) / DAY);
      if (REVIEW_GAPS.includes(daysAgo) && c.srs.box < 5) return true;
    }
    return false;
  });

  return { todayLesson, gaps, lessonReviews, dueCards };
}

/* =====================================================================
 * PRONUNCIATION, PHONEME WEAKNESS NOTEBOOK & IELTS TASK 2 SHADOWING
 * ===================================================================== */

export function scorePron(target, alts) {
  const tn = normEn(target), T = tn.replace(/ /g, ''), tw = tn.split(' ').length;
  let best = { score: 0, heard: '', raw: '' };
  (alts || []).forEach((a, i) => {
    const txt = normEn(a.t);
    if (!txt) return;
    const words = txt.split(' ');
    const cands = new Set([txt]);
    for (let k = 0; k + tw <= words.length; k++) cands.add(words.slice(k, k + tw).join(' '));
    const conf = (a.c && a.c > 0) ? a.c : 0.75;
    cands.forEach(cd => {
      const s = sim(T, cd.replace(/ /g, ''));
      let sc = s === 1 ? 0.8 + 0.2 * conf : s * 0.75 * (0.7 + 0.3 * conf);
      sc *= (1 - 0.05 * i);
      if (cd !== txt && words.length > tw + 1) sc *= 0.95;
      if (sc > best.score) best = { score: sc, heard: cd, raw: a.t };
    });
  });
  return { score: Math.max(0, Math.min(100, Math.round(best.score * 100))), heard: best.heard, raw: best.raw };
}

export function diffChars(a, b) {
  a = String(a).toLowerCase();
  b = String(b || '').toLowerCase();
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const ok = new Array(m).fill(false);
  let i = 0, j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) { ok[i] = true; i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return ok;
}

export const PHONEME_TIPS = {
  'θ': 'Đặt đầu lưỡi giữa hai hàm răng rồi thổi hơi nhẹ (không rung cổ).',
  'ð': 'Đặt đầu lưỡi giữa hai hàm răng và rung thanh quản (như "this", "mother").',
  'ʃ': 'Chu môi nhẹ và đẩy hơi mạnh (như "sh" trong "she", "pollution").',
  'ʒ': 'Giống /ʃ/ nhưng có rung cổ họng (như "decision", "leisure").',
  'tʃ': 'Bật hơi gọn "ch" tròn môi (như "achieve", "future").',
  'dʒ': 'Rung cổ và bật hơi rõ (như "advantage", "congestion").',
  'æ': 'Mở miệng rộng hơn "e", hạ cằm xuống (như "habit", "balance").',
  'ɜː': 'Cong nhẹ lưỡi, kéo dài hơi âm "ơ" (như "concern", "prefer").',
  'iː': 'Căng khóe miệng và kéo dài hơi, phân biệt với /ɪ/ ngắn.',
  'uː': 'Tròn môi và kéo dài hơi, phân biệt với /ʊ/ ngắn.',
  'ŋ': 'Âm mũi cuối lưỡi chạm ngạc mềm, không bật /g/ thừa ở cuối.',
  'r': 'Cuộn nhẹ đầu lưỡi về sau, không rung như tiếng Việt.',
  'l': 'Chạm đầu lưỡi vào chân răng trên (đặc biệt ở cuối từ như "skill").',
  's': 'Bật âm gió /s/ rõ ở cuối từ hoặc cụm phụ âm.',
  'z': 'Rung cổ họng nhẹ khi kéo âm /z/ cuối từ.',
  't': 'Bật nhẹ đầu lưỡi cho âm cuối /t/, tránh nuốt mất âm đuôi.',
  'd': 'Chạm đầu lưỡi và nhả nhẹ âm cuối /d/ có rung nhẹ.',
  'k': 'Bật nhẹ gốc lưỡi cho âm cuối /k/ (như "drawback").',
  'p': 'Khép hai môi rồi bật nhẹ hơi ở âm cuối /p/.'
};

const TRACKED_PHONEMES = ['tʃ', 'dʒ', 'ɜː', 'iː', 'uː', 'θ', 'ð', 'ʃ', 'ʒ', 'æ', 'ŋ', 'r', 'l', 's', 'z', 't', 'd', 'k', 'p'];

export function normalizePhoneme(raw) {
  return String(raw || '').replace(/[/[\]ˈˌ.\s]/g, '').trim();
}

/** Extract missed phonemes from Gemini AI sound breakdown OR browser SR diff + IPA. */
export function extractWeakPhonemes(card, result, accent = 'uk') {
  const found = [];
  if (!card || !result || result.error || result.manual) return found;

  if (result.ai && result.data && Array.isArray(result.data.sounds)) {
    for (const s of result.data.sounds) {
      if (!s || !s.ipa || s.status === 'good') continue;
      const clean = normalizePhoneme(s.ipa);
      if (!clean) continue;
      const matched = TRACKED_PHONEMES.filter(p => clean.includes(p));
      const weight = s.status === 'bad' ? 2 : 1;
      if (matched.length) {
        matched.forEach(p => found.push({ phoneme: p, weight }));
      } else if (clean.length <= 4) {
        found.push({ phoneme: clean, weight });
      }
    }
    return found;
  }

  // Browser SpeechRecognition fallback: infer likely weak phonemes from IPA when score < 85
  if (typeof result.score === 'number' && result.score < 85) {
    const ipa = (accent === 'us' ? card.ipaUS : card.ipaUK) || card.ipaUK || '';
    const core = normalizePhoneme(ipa);
    if (!core) return found;
    const ok = diffChars(card.term || '', result.heard || '');
    const missedTail = ok.length >= 2 && !ok[ok.length - 1];
    const weight = result.score < 60 ? 2 : 1;

    for (const p of ['tʃ', 'dʒ', 'θ', 'ð', 'ʃ', 'ʒ', 'æ', 'ɜː']) {
      if (core.includes(p)) found.push({ phoneme: p, weight });
    }
    if (missedTail) {
      const fin = (core.match(/(tʃ|dʒ|[tdskplz])$/) || [])[0];
      if (fin && !found.some(x => x.phoneme === fin)) found.push({ phoneme: fin, weight });
    }
    return found.slice(0, 3);
  }
  return found;
}

/** Merge newly detected weak phonemes into prefs.weakPhonemes map. */
export function mergePhonemeStats(existing, items, wordTerm, now = Date.now()) {
  const map = {};
  Object.entries(existing || {}).forEach(([k, v]) => {
    map[k] = { count: v.count || 0, last: v.last || 0, words: Array.isArray(v.words) ? [...v.words] : [] };
  });
  (items || []).forEach(({ phoneme, weight = 1 }) => {
    if (!phoneme) return;
    const cur = map[phoneme] || (map[phoneme] = { count: 0, last: 0, words: [] });
    cur.count += weight;
    cur.last = now;
    if (wordTerm && !cur.words.includes(wordTerm)) {
      cur.words = [wordTerm, ...cur.words].slice(0, 8);
    }
  });
  return map;
}

export function topWeakPhonemes(stats, limit = 6) {
  return Object.entries(stats || {})
    .filter(([, v]) => v && v.count > 0)
    .map(([phoneme, v]) => ({
      phoneme,
      count: v.count,
      last: v.last || 0,
      words: v.words || [],
      tip: PHONEME_TIPS[phoneme] || `Chú ý khẩu hình và bật rõ âm /${phoneme}/.`
    }))
    .sort((a, b) => b.count - a.count || b.last - a.last)
    .slice(0, limit);
}

/** Find vocabulary cards whose UK/US IPA contains any of the target weak phonemes. */
export function cardsMatchingPhoneme(cards, phonemes, limit = 20) {
  const list = Array.isArray(phonemes) ? phonemes : [phonemes];
  const clean = list.map(normalizePhoneme).filter(Boolean);
  if (!clean.length) return [];
  const scored = [];
  (cards || []).forEach(c => {
    if (!c || isFormula(c.term)) return;
    const ipa = normalizePhoneme((c.ipaUK || '') + ' ' + (c.ipaUS || ''));
    if (!ipa) return;
    const hits = clean.filter(p => ipa.includes(p)).length;
    if (hits > 0) scored.push({ c, hits, best: (c.pron && c.pron.best) || 0 });
  });
  return scored
    .sort((a, b) => b.hits - a.hits || a.best - b.best)
    .slice(0, limit)
    .map(x => x.c);
}

/** Generate practical shadowing tips (linking & rhythm) for an example sentence. */
export function shadowingTips(sentence, term) {
  const s = String(sentence || '').trim();
  if (!s) return [];
  const tips = [];
  const words = s.replace(/[^A-Za-z' -]/g, ' ').split(/\s+/).filter(Boolean);
  const links = [];
  for (let i = 0; i < words.length - 1; i++) {
    const a = words[i], b = words[i + 1];
    if (/[bcdfghjklmnpqrstvwxyz]$/i.test(a) && /^[aeiou]/i.test(b)) {
      links.push(`${a}‿${b}`);
    }
  }
  if (links.length) {
    tips.push(`Nối phụ âm sang nguyên âm (linking): ${links.slice(0, 3).join(', ')}.`);
  }
  if (term) {
    tips.push(`Nhấn rõ từ mục tiêu "${term}" và đọc lướt các từ chức năng (a, the, to, of, in).`);
  }
  if (words.length >= 9) {
    tips.push('Ngắt nhịp tự nhiên theo cụm nghĩa (chunking), giữ hơi đều ở cuối câu.');
  }
  return tips;
}

const ACADEMIC_LINKERS = [
  'however', 'therefore', 'moreover', 'furthermore', 'consequently', 'nevertheless',
  'although', 'whereas', 'while', 'because', 'since', 'unless', 'despite',
  'in addition', 'as a result', 'on the other hand', 'for example', 'for instance',
  'significantly', 'substantially', 'increasingly', 'ultimately'
];

/** Offline IELTS Writing Task 2 single-sentence self-check. */
export function evaluateTask2Sentence(sentence, card) {
  const text = String(sentence || '').trim();
  const term = card && card.term ? card.term : '';
  const words = text ? text.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const checks = [];
  let score = 0;

  // 1. Target word / inflection / word family check
  const famTerms = card && card.family
    ? Object.values(card.family).filter(Boolean)
    : [];
  const usesTerm = term ? formsRe(term, 'i').test(text) : false;
  const usesFamily = !usesTerm && famTerms.some(ft => formsRe(ft, 'i').test(text));
  if (usesTerm) {
    score += 35;
    checks.push({ ok: true, label: `Đã dùng đúng từ mục tiêu "${term}".` });
  } else if (usesFamily) {
    score += 30;
    checks.push({ ok: true, label: `Đã dùng dạng từ cùng gia đình với "${term}".` });
  } else {
    checks.push({ ok: false, label: `Chưa thấy từ "${term}" (hoặc dạng chia của từ) trong câu.` });
  }

  // 2. Academic sentence length (ideal IELTS Task 2 sentence: 12-32 words)
  if (wordCount >= 12 && wordCount <= 35) {
    score += 25;
    checks.push({ ok: true, label: `Độ dài chuẩn IELTS Task 2 (${wordCount} từ — mục tiêu 12–35 từ).` });
  } else if (wordCount >= 8 && wordCount < 12) {
    score += 15;
    checks.push({ ok: false, label: `Câu hơi ngắn (${wordCount} từ) — thử mở rộng thêm lý do hoặc kết quả (12+ từ).` });
  } else if (wordCount > 35) {
    score += 15;
    checks.push({ ok: false, label: `Câu hơi dài (${wordCount} từ) — cân nhắc tách gọn để tránh lỗi ngữ pháp.` });
  } else {
    checks.push({ ok: false, label: `Câu quá ngắn (${wordCount} từ) — hãy viết câu hoàn chỉnh dài hơn 12 từ.` });
  }

  // 3. Cohesion / academic register
  const lower = text.toLowerCase();
  const foundLinkers = ACADEMIC_LINKERS.filter(l => new RegExp(`\\b${escRe(l)}\\b`, 'i').test(lower));
  const informal = /\b(wanna|gonna|kinda|lots of|stuff|things|don't|can't|won't|isn't|aren't)\b/i.test(text);
  if (foundLinkers.length && !informal) {
    score += 25;
    checks.push({ ok: true, label: `Văn phong học thuật tốt, có từ nối/trạng từ (${foundLinkers.slice(0, 2).join(', ')}).` });
  } else if (informal) {
    score += 5;
    checks.push({ ok: false, label: 'Tránh viết tắt/khẩu ngữ (don\'t, lots of, stuff…) trong IELTS Task 2.' });
  } else {
    score += 12;
    checks.push({ ok: false, label: 'Gợi ý: thêm từ nối học thuật (however, although, therefore, whereas…) để tăng điểm Coherence.' });
  }

  // 4. Capitalization & punctuation
  const punctOk = /^[A-Z]/.test(text) && /[.!?]$/.test(text);
  if (punctOk) {
    score += 15;
    checks.push({ ok: true, label: 'Đúng viết hoa đầu câu và dấu chấm kết câu.' });
  } else {
    checks.push({ ok: false, label: 'Nhớ viết hoa chữ cái đầu câu và kết thúc bằng dấu chấm (.).' });
  }

  return { score: Math.min(100, score), wordCount, checks, usesTerm: usesTerm || usesFamily };
}

/* =====================================================================
 * READING HELPERS
 * ===================================================================== */

export const rdNorm = s => String(s || '')
  .toLowerCase()
  .replace(/[‘’`]/g, "'")
  .replace(/[.,;:!?"“”()]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()
  .replace(/^(the|a|an) /, '');

export function ieltsBand(ok, n) {
  if (!n) return 2;
  const r = Math.round(ok / n * 40);
  const T = [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [0, 2]];
  return (T.find(x => r >= x[0]) || [0, 2])[1];
}

export const stripLetter = o => String(o || '').replace(/^\s*(?:[A-La-l]|[ivxIVX]{1,4})\s*[.):\-–]\s+/, '').trim();

export function stripSeq(arr, labels) {
  arr = (arr || []).map(x => String(x || '').trim()).filter(Boolean);
  const seq = arr.length > 1 && arr.every((x, i) => new RegExp('^' + labels[i] + '(?:\\s*[.):\\-–]\\s*|\\s+)', 'i').test(x));
  return arr.map((x, i) => seq ? x.replace(new RegExp('^' + labels[i] + '(?:\\s*[.):\\-–]\\s*|\\s+)', 'i'), '').trim() : stripLetter(x));
}

export function rdCheckAnswer(group, q, userAnswer) {
  const u = String(userAnswer || '').trim();
  if (!u) return 0;
  const t = group.type;
  if (t === 'multi') {
    const want = new Set(String(q.answer || '').split(',').map(x => x.trim().toUpperCase()).filter(Boolean));
    const span = q.span || want.size || 1;
    const picked = new Set(u.split(',').map(x => x.trim().toUpperCase()).filter(Boolean));
    let hit = 0;
    picked.forEach(x => { if (want.has(x)) hit++; });
    return Math.min(span, hit);
  }
  if (['gap', 'notes', 'short'].includes(t) || (t === 'summary' && !(group.list && group.list.length))) {
    const cands = [q.answer, ...(q.accept || [])]
      .flatMap(a => String(a).split('/'))
      .map(rdNorm)
      .filter(Boolean);
    return cands.includes(rdNorm(u)) ? 1 : 0;
  }
  return u.toUpperCase() === String(q.answer).toUpperCase() ? 1 : 0;
}

export function rdLemmas(w) {
  w = String(w || '').toLowerCase().replace(/’/g, "'");
  const sp = [], gen = [];
  if (w.endsWith("'s")) sp.push(w.slice(0, -2));
  if (/ies$/.test(w)) sp.push(w.slice(0, -3) + 'y');
  else if (/ied$/.test(w)) sp.push(w.slice(0, -3) + 'y');
  else if (/(ses|xes|zes|ches|shes|oes)$/.test(w)) sp.push(w.slice(0, -2));
  else if (/s$/.test(w) && !/(ss|us|is)$/.test(w)) sp.push(w.slice(0, -1));
  if (/ed$/.test(w) && !/ied$/.test(w)) {
    if (w.length > 4 && w[w.length - 3] === w[w.length - 4] && /[b-df-hj-np-tv-z]/.test(w[w.length - 3])) sp.push(w.slice(0, -3));
    gen.push(w.slice(0, -1), w.slice(0, -2));
  }
  if (/ing$/.test(w)) {
    if (w.length > 5 && w[w.length - 4] === w[w.length - 5] && /[b-df-hj-np-tv-z]/.test(w[w.length - 4])) sp.push(w.slice(0, -4));
    gen.push(w.slice(0, -3) + 'e', w.slice(0, -3));
  }
  if (/ier$/.test(w)) sp.push(w.slice(0, -3) + 'y');
  else if (/iest$/.test(w)) sp.push(w.slice(0, -4) + 'y');
  else if (/er$/.test(w)) gen.push(w.slice(0, -2), w.slice(0, -1));
  else if (/est$/.test(w)) gen.push(w.slice(0, -3), w.slice(0, -2));
  if (/ly$/.test(w) && w.length > 5) gen.push(w.replace(/ily$/, 'y').replace(/ly$/, ''));
  return [w, ...sp, ...gen].filter((x, i, a) => x && x.length > 1 && a.indexOf(x) === i);
}
