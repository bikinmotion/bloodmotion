// The page's side of `check` and `snapshot`: which moments to look at, what HyperFrames' own page scripts find there, and the report as JSON.
// It runs after prelude.js and before the page's scripts. `JUDGE` is hf/judge.js, `AUDIT` hf/audit.js as text (only `check` runs it). The caller seeks and draws, and calls the functions of `__look` in between.
(G, AUDIT) => {
'use strict';
const H = G.__kilat.host, LOG = 33, LETTERS = 91, give = v => H(LOG, 'give', typeof v === 'string' ? v : JSON.stringify(v));
const ms = v => Math.round(v * 1000) / 1000, two = n => String(n).padStart(2, '0'), stamp = t => `${Number(t.toFixed(3))}s`;
const attr = (e, n) => e.getAttribute(n), tagOf = e => e.tagName.toLowerCase();
const rootOf = () => document.querySelector('[data-composition-id][data-root="true"]') || document.querySelector('[data-composition-id]') || document.body;
const usage = m => { throw 'usage: ' + m; };

// Moments of a snapshot: the same words, limits and rules as HyperFrames.
const numbers = (s, by) => s.split(by).map(x => x.trim() === '' ? NaN : Number(x));
const rangeOf = (s, name) => { const r = numbers(s, /[,:]/); if (r.length !== 2 || !r.every(Number.isFinite) || r[0] < 0 || r[1] <= r[0]) usage(name + ' must be START,END in seconds, with 0 <= START < END'); return r; };
const atOf = (s, D) => { const t = numbers(s, ','); if (!t.every(x => Number.isFinite(x) && x >= 0)) usage('--at must be comma-separated times in seconds, each 0 or more'); return t; };
const evenly = ([a, b], n, D) => { if (b > D) usage(`Snapshot range must satisfy 0 <= START < END <= ${D}s`); if (n === 1) return [(a + b) / 2]; const last = b === D ? b - Math.min(1e-3, (b - a) / (n * 2)) : b; return Array.from({ length: n }, (_, i) => a + (last - a) * i / (n - 1)); };
const tailOf = D => D - Math.min(0.25, Math.max(0.05, D * 0.03));

// The review plan: every scene settled and in its middle, every beat, and five pictures around every cut.
const SKIP = /^(script|style|link|meta|template|noscript)$/, SOUND = /\.(?:aac|flac|m4a|mp3|ogg|opus|wav)(?:[?#]|$)/i;
const hosts = e => e.hasAttribute('data-composition-src') || e.hasAttribute('data-composition-id') || e.hasAttribute('data-composition-file');
const timed = e => e.hasAttribute('data-start') || (e.hasAttribute('data-track-index') && e.hasAttribute('data-duration')) || /^(video|audio|img)$/.test(tagOf(e));
const topRows = root => { const out = []; const go = e => { if (SKIP.test(tagOf(e))) return; if (hosts(e) || timed(e)) out.push(e); else [...e.children].forEach(go); }; [...root.children].forEach(go); return out; };
const scenic = e => { const k = (attr(e, 'data-track-kind') || '').trim().toLowerCase(); if (/^(video|audio|captions|graphics)$/.test(k)) return k === 'video' || k === 'graphics'; if (/^(audio|music|sfx|sound|narration)$/.test(tagOf(e)) || SOUND.test(attr(e, 'src') || '')) return false; return !(hosts(e) && (attr(e, 'data-composition-id') === 'captions' || /(?:^|\s)caption[-_]/.test(attr(e, 'class') || ''))); };
const nameOf = (e, i) => e.id || attr(e, 'data-composition-id') || attr(e, 'data-layout-name') || `${tagOf(e)}-${i + 1}`;
const settled = (a, b) => ms(Math.min(a + 0.3, (a + b) / 2));
const review = (D, win) => {
  const bounds = win || [0, D], root = rootOf(), notes = [], K = G.__kilat;
  if (!root.hasAttribute('data-composition-id')) return { window: bounds, scenes: [], beats: [], seams: [], notes: ['No composition root found.'] };
  const span = e => { const s = Math.max(0, (K.timeOf(e, 'data-start') || 0) + K.hostStart(e)), d = K.durationOf(e), a = Math.max(bounds[0], s), b = Math.min(bounds[1], d != null ? s + d : bounds[1]); return b > a ? [ms(a), ms(b)] : null; };
  const scenes = topRows(root).filter(scenic).flatMap((e, i) => { const s = span(e); return s ? [{ id: nameOf(e, i), start: s[0], end: s[1] }] : []; });
  const extra = [];
  for (const e of root.querySelectorAll('[data-beat]')) { const n = (attr(e, 'data-beat') || '').trim() || nameOf(e, extra.length), s = e.hasAttribute('data-start') || e.hasAttribute('data-composition-id') ? span(e) : null; if (s) extra.push({ time: settled(s[0], s[1]), label: 'beat:' + n }); else notes.push(`data-beat="${n}" was skipped: give it a data-start so the beat has a time.`); }
  scenes.sort((a, b) => a.start - b.start || a.end - b.end);
  const near = (a, b) => Math.abs(a - b) < 0.05, last = tailOf(D), clamp = t => ms(Math.min(Math.max(t, bounds[0]), last));
  const merge = list => { const out = []; for (const b of [...list].sort((x, y) => x.time - y.time)) { const same = out.find(o => near(o.time, b.time)); if (same) same.label += ' + ' + b.label; else out.push({ ...b }); } return out; };
  const sceneBeats = s => { const a = settled(s.start, s.end), m = ms((s.start + s.end) / 2); return m - a >= 0.5 ? [{ time: a, label: s.id }, { time: m, label: s.id + ' mid' }] : [{ time: a, label: s.id }]; };
  let base;
  if (merge(scenes.map(s => ({ time: s.start, label: s.id }))).length >= 2) base = scenes.flatMap(sceneBeats);
  else { notes.push('Fewer than two scene starts; 5 beats are spread evenly instead. Time scenes as sub-composition hosts or clips to review each one.'); base = Array.from({ length: 5 }, (_, i) => { const t = ms(bounds[0] + (i + 0.5) / 5 * (bounds[1] - bounds[0])); return { time: t, label: 't=' + t }; }); }
  const beats = merge([...base, ...extra]).map(b => ({ ...b, time: clamp(b.time) }));
  const inside = t => t > bounds[0] + 0.05 && t < bounds[1] - 0.05, starts = scenes.map(s => s.start).filter(inside), ends = scenes.map(s => s.end).filter(inside).filter(e => !starts.some(s => near(s, e))), cuts = [];
  for (const t of [...starts, ...ends].sort((a, b) => a - b)) if (!cuts.some(c => near(c, t))) cuts.push(t);
  const seams = cuts.map(t => {
    const before = scenes.filter(s => s.start < t - 0.05 && s.end >= t - 0.05).sort((a, b) => b.start - a.start)[0], after = scenes.filter(s => near(s.start, t)).sort((a, b) => a.end - b.end)[0] ?? scenes.find(s => s.start > t);
    return { time: t, from: before?.id ?? null, to: after?.id ?? null, times: [-0.2, -0.1, 0, 0.1, 0.2].map(o => clamp(t + o)) };
  });
  return { window: bounds, scenes, beats, seams, notes };
};
let shots = [], plan = null, outDir = '';
// What to take: one line per picture, `time<TAB>file`.
const snapshot = o => {
  const D = o.duration; outDir = o.dir;
  if (o.review) {
    plan = review(D, o.range ? rangeOf(o.range, '--range') : null); const slot = ['cut -0.2', '-0.1', 'cut', '+0.1', '+0.2'];
    shots = [...plan.beats.map((b, i) => ({ role: 'beat', index: i + 1, time: b.time, label: b.label, file: `beat-${two(i + 1)}-at-${stamp(b.time)}.png` })),
      ...plan.seams.flatMap((s, i) => s.times.map((t, k) => ({ role: 'seam', index: i + 1, time: t, label: k === 2 ? `cut ${s.from ?? 'start'} -> ${s.to ?? 'end'}` : slot[k], file: `seam-${two(i + 1)}-${k + 1}-at-${stamp(t)}.png` })))];
  } else {
    const n = o.frames === '' ? 5 : Number(o.frames); if (!Number.isInteger(n) || n < 1) usage('--frames must be a positive integer');
    let t, tail = !o.noEnd;
    if (o.at) t = atOf(o.at, D); else if (o.range) { t = evenly(rangeOf(o.range, '--range'), n, D); tail = false; } else { t = n === 1 ? [D / 2] : Array.from({ length: n }, (_, i) => i / (n - 1) * D); if (tail && n > 1) t[n - 1] = tailOf(D); tail = false; }
    if (tail && !t.some(x => Math.abs(x - tailOf(D)) < 0.05)) t.push(tailOf(D));
    const seen = new Set();
    shots = t.map((x, i) => ({ role: 'still', index: i + 1, time: x, file: o.keep ? `at-${stamp(x)}.png` : `frame-${two(i)}-at-${x.toFixed(1)}s.png` })).filter(s => !seen.has(s.file) && seen.add(s.file));
  }
  give(shots.map(s => s.time + '\t' + s.file).join('\n'));
};
// Contact sheets as small pages: one line per sheet, `file<TAB>width<TAB>height<TAB>html`.
const text = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let made = { beats: [], seams: [], phone: [] };
const sheets = (w, h) => {
  const out = [], sheet = (file, list, cols, cell) => {
    const ch = Math.round(h * cell / w), rows = Math.ceil(list.length / cols), W = cols * cell + (cols + 1) * 4, H2 = rows * (ch + 26) + (rows + 1) * 4;
    const cells = list.map((s, i) => { const x = 4 + i % cols * (cell + 4), y = 4 + Math.floor(i / cols) * (ch + 30); let l = `${i + 1}. ${stamp(s.time)} ${s.label ?? ''}`.trim(); if (l.length > 60) l = l.slice(0, 57) + '...'; return `<p style="left:${x}px;top:${y}px;width:${cell - 8}px">${text(l)}</p><img style="left:${x}px;top:${y + 26}px;width:${cell}px;height:${ch}px" src="${text(s.file)}">`; });
    out.push([file, W, H2, `<style>*{margin:0;padding:0}body{background:#1a1a1a}p,img{position:absolute}p{padding-left:8px;font:bold 13px/26px Arial,Helvetica,sans-serif;color:#fff;white-space:nowrap;overflow:hidden}</style>${cells.join('')}`].join('\t')); return outDir + '/' + file;
  };
  if (plan) {
    const beats = shots.filter(s => s.role === 'beat'), paged = (name, cell, cols) => { const r = []; for (let i = 0; i < beats.length; i += 16) { const page = beats.slice(i, i + 16); r.push(sheet(`${name}${beats.length > 16 ? '-' + (i / 16 + 1) : ''}.jpg`, page, cols(page.length), cell)); } return r; };
    made.beats = paged('review-beats', 480, n => n <= 3 ? n : n <= 9 ? 3 : 4);
    made.seams = plan.seams.map((_, i) => { const strip = shots.filter(s => s.role === 'seam' && s.index === i + 1); return sheet(`review-seam-${two(i + 1)}.jpg`, strip, strip.length, 384); });
    made.phone = paged('review-phone', 360, n => Math.min(4, n));
  } else if (shots.length > 1) { const all = []; for (let i = 0; i < shots.length; i += 9) all.push(sheet(shots.length > 9 ? `contact-sheet-${i / 9 + 1}.jpg` : 'contact-sheet.jpg', shots.slice(i, i + 9), 3, 600)); made.stills = all; }
  give(out.join('\n'));
};
const envelope = o => {
  const path = s => outDir + '/' + s.file, all = plan ? [...made.beats, ...made.seams, ...made.phone] : made.stills || [];
  const e = { ok: true, outputDir: outDir, frames: shots.map(s => ({ time: s.time, path: path(s), ...(s.role === 'still' ? {} : { role: s.role, index: s.index, label: s.label }) })), ...(o.cleared ? { cleared: { count: o.cleared, note: `${o.cleared} earlier snapshot(s) in ${outDir} were replaced.` } } : {}), contactSheets: all, ...(o.warnings.length ? { warnings: o.warnings } : {}) };
  if (plan) e.review = { window: plan.window, scenes: plan.scenes, beats: plan.beats.map((b, i) => ({ ...b, path: path(shots.find(s => s.role === 'beat' && s.index === i + 1)) })), seams: plan.seams.map((s, i) => ({ ...s, paths: shots.filter(x => x.role === 'seam' && x.index === i + 1).map(path), sheet: made.seams[i] })), sheets: made, notes: plan.notes };
  give(JSON.stringify(e, null, 2));
};

G.__look = { snapshot, sheets, envelope };
if (!AUDIT) return;

// From here on: `check`.
const said = [];
{ const c = G.console, line = a => a.map(x => { if (x instanceof Error) return x.message; if (typeof x === 'object') { try { return JSON.stringify(x); } catch {} } return String(x); }).join(' '); Object.assign(c, { log() {}, info() {}, debug() {}, warn: (...a) => { said.push({ code: 'console_warning', severity: 'warning', message: line(a) }); }, error: (...a) => { said.push({ code: 'console_error', severity: 'error', message: line(a) }); } }); }
// Where letters stand, line by line. The audits measure text with ranges.
const lettersOf = n => { const r = H(LETTERS, n._id), out = []; for (let i = 0; i + 3 < r.length; i += 4) out.push(new DOMRect(r[i], r[i + 1], r[i + 2], r[i + 3])); return out; };
const under = n => { if (n.nodeType === 3) return lettersOf(n); if (n._svg && n.nodeType === 1) return n.getClientRects(); const out = []; for (const c of n.childNodes) if (c.nodeType === 3) out.push(...lettersOf(c)); else if (c.nodeType === 1) out.push(...under(c)); return out; };
const around = list => { if (!list.length) return new DOMRect(0, 0, 0, 0); const l = Math.min(...list.map(r => r.left)), t = Math.min(...list.map(r => r.top)); return new DOMRect(l, t, Math.max(...list.map(r => r.right)) - l, Math.max(...list.map(r => r.bottom)) - t); };
const range = () => { let n = null, a = 0, b = 0; const rects = () => { if (!n) return []; const all = under(n); if (n.nodeType !== 3 || all.length !== 1 || (a === 0 && b >= n.data.length)) return all; const w = all[0].width / Math.max(1, n.data.length); return [new DOMRect(all[0].left + a * w, all[0].top, (b - a) * w, all[0].height)]; };
  return { get startContainer() { return n; }, get endContainer() { return n; }, get startOffset() { return a; }, get endOffset() { return b; }, selectNodeContents(x) { n = x; a = 0; b = x.nodeType === 3 ? x.data.length : x.childNodes.length; }, selectNode(x) { this.selectNodeContents(x); }, setStart(x, k) { n = x; a = k; }, setEnd(x, k) { n = x; b = k; }, getClientRects: rects, getBoundingClientRect: () => around(rects()), cloneRange() { return this; }, detach() {} }; };

// What lies under a point. Elements are put in painting order: a stacking context as a whole, inside it negative layers, the flow, then positioned things by z-index. Boxes count, not shapes, and rounded corners are not cut away. Of `clip-path` only `inset()` cuts.
let order = null;
const inset = (e, s, box) => {
  const m = e._svg ? null : /^inset\(([^()]*)\)$/.exec(s.clipPath); if (!m) return null;
  const v = m[1].split('round')[0].trim().split(/\s+/); if (!v.every(x => /^-?[\d.]+(px|%)?$/.test(x))) return null;
  const [t, r = t, b = t, l = r] = v, part = (x, size) => x.endsWith('%') ? parseFloat(x) / 100 : parseFloat(x) / (size || 1), w = e.offsetWidth, h = e.offsetHeight;
  return new DOMRect(box.left + part(l, w) * box.width, box.top + part(t, h) * box.height, Math.max(0, 1 - part(l, w) - part(r, w)) * box.width, Math.max(0, 1 - part(t, h) - part(b, h)) * box.height);
};
const layers = () => {
  const out = []; let seq = 0;
  const context = (el, clip) => {
    const later = [], flow = [];
    const go = (e, clip2, mine) => {
      for (const c of e.children) {
        if (/^(script|style|template|head|link|meta|defs|clippath|mask|filter|lineargradient|radialgradient|symbol|title|desc)$/i.test(c.tagName)) continue;
        const s = getComputedStyle(c); if (s.display === 'none') continue;
        const pos = s.position !== 'static', z = parseInt(s.zIndex, 10), box = c.getBoundingClientRect(), part = inset(c, s, box), clip = part ? meet(clip2, part) : clip2, cut = s.overflowX !== 'visible' || s.overflowY !== 'visible' ? meet(clip, box) : clip;
        const ctx = (Number.isFinite(z) && pos) || +s.opacity < 1 || s.transform !== 'none' || s.filter !== 'none' || s.position === 'fixed' || s.isolation === 'isolate' || (s.mixBlendMode && s.mixBlendMode !== 'normal');
        const item = { e: c, s, box, clip, hit: s.visibility !== 'hidden' && box.width > 0 && box.height > 0 };
        if (ctx && !c._svg) later.push({ z: Number.isFinite(z) ? z : 0, n: seq++, item, el: c, cut, ctx: true });
        else if (pos && !c._svg) { const own = []; later.push({ z: 0, n: seq++, item, own }); go(c, cut, own); }
        else { mine.push(item); go(c, cut, mine); }
      }
    };
    go(el, clip, flow); later.sort((a, b) => a.z - b.z || a.n - b.n);
    const put = l => { out.push(l.item); if (l.ctx) context(l.el, l.cut); else out.push(...l.own); };
    later.filter(l => l.z < 0).forEach(put); out.push(...flow); later.filter(l => l.z >= 0).forEach(put);
  };
  const b = document.body, all = new DOMRect(0, 0, G.innerWidth, G.innerHeight); for (const e of [document.documentElement, b]) out.push({ e, box: all, clip: all, hit: true }); context(b, all); return out.reverse();
};
const meet = (a, b) => { const l = Math.max(a.left, b.left), t = Math.max(a.top, b.top); return new DOMRect(l, t, Math.max(0, Math.min(a.right, b.right) - l), Math.max(0, Math.min(a.bottom, b.bottom) - t)); };
// Only what can be hit is kept, as plain numbers: some pages are asked about a hundred thousand points. `pointer-events` is read at each question, because the audits turn it on and off while they look.
const stack = () => { if (!order) { order = []; for (const i of layers()) if (i.hit) { const l = Math.max(i.box.left, i.clip.left), t = Math.max(i.box.top, i.clip.top), r = Math.min(i.box.right, i.clip.right), b = Math.min(i.box.bottom, i.clip.bottom); if (l < r && t < b) order.push({ e: i.e, s: i.s, l, t, r, b }); } } return order; };
const touch = (i, x, y) => x >= i.l && x < i.r && y >= i.t && y < i.b && i.s?.pointerEvents !== 'none';
const under2 = (x, y) => { const s = stack(), out = []; for (let k = 0; k < s.length; k++) if (touch(s[k], x, y)) out.push(s[k].e); return out; };
const first = (x, y) => { const s = stack(); for (let k = 0; k < s.length; k++) if (touch(s[k], x, y)) return s[k].e; return null; };
const proto = Object.getPrototypeOf(document);
// Kinds of nodes are sorted out before the filter is asked.
const walker = (root, what = -1, filter) => { const out = []; const go = n => { for (const c of n.childNodes) { const bit = c.nodeType === 1 ? 1 : c.nodeType === 3 ? 4 : 128; let f = 1; if (what & bit) { f = filter ? (filter.acceptNode ? filter.acceptNode(c) : filter(c)) : 1; if (f === 1) out.push(c); } if (f !== 2) go(c); } }; go(root); let i = -1; return { root, currentNode: root, nextNode() { return ++i < out.length ? (this.currentNode = out[i]) : null; } }; };
let ready = false;
// Nothing moves while one moment is looked at. The box of a part of a drawing costs a walk through all of it, and the audits ask for the same ancestors again and again, so each answer is kept until the look is over. The page itself never gets a kept one.
let looking = false; const kept = new Map(), some = new Map(), measure = () => { kept.clear(); some.clear(); order = null; measure.also?.(); };
const keep = (P, name, only) => { const f = P[name]; if (!f) return; Object.defineProperty(P, name, { value: function (a) { if (!looking || (only && !only(this))) return f.apply(this, arguments); const k = name + (a === undefined ? '' : typeof a === 'string' ? a : JSON.stringify(a)); let m = kept.get(this); if (!m) kept.set(this, m = new Map()); let r = m.get(k); if (r === undefined) m.set(k, r = f.apply(this, arguments)); return r; }, configurable: true, writable: true }); };
// Most of the marks that the audits look for on every element are nowhere on the page. One question to the whole page answers that for all of them.
const rare = (P, name, no) => { const f = P[name]; Object.defineProperty(P, name, { value: function (s) { if (looking) { let has = some.get(s); if (has === undefined) some.set(s, has = !!document.querySelector(s)); if (!has) return no; } return f.call(this, s); }, configurable: true, writable: true }); };
const install = () => { measure(); if (ready) return; ready = true; keep(G.Element.prototype, 'getBoundingClientRect', e => e._svg); keep(G.Element.prototype, 'closest'); rare(G.Element.prototype, 'closest', null); rare(G.Element.prototype, 'matches', false); keep(G.Element.prototype, 'checkVisibility');
  const real = G.getComputedStyle, sheets = new Map(); measure.also = () => sheets.clear();
  G.getComputedStyle = (e, p) => { if (!looking || p) return real(e, p); let c = sheets.get(e); if (!c) { const st = real(e), had = new Map(); sheets.set(e, c = new Proxy(st, { get(t, k) { if (typeof k !== 'string' || k === 'pointerEvents') return Reflect.get(t, k, t); let v = had.get(k); if (v === undefined) { v = Reflect.get(t, k, t); if (typeof v === 'function') v = v.bind(t); had.set(k, v); } return v; } })); } return c; };
  for (const o of [proto, document]) { Object.defineProperty(o, 'createRange', { value: range, configurable: true, writable: true }); Object.defineProperty(o, 'createTreeWalker', { value: walker, configurable: true, writable: true }); Object.defineProperty(o, 'elementsFromPoint', { value: under2, configurable: true, writable: true }); Object.defineProperty(o, 'elementFromPoint', { value: first, configurable: true, writable: true }); } (0, eval)(AUDIT); };

const J = JUDGE;
const got = { layout: [], contrast: [], signs: [], grid: null, failed: [] }; let opt = null;
const attempt = (name, f, or) => { try { return f(); } catch (e) { got.failed.push(name + ': ' + (e?.message || e)); return or; } };
const anchor = i => { let e = null; try { e = document.querySelector(i.selector); } catch {} e ??= rootOf(); const d = {}; for (const a of e.attributes || []) if (a.name.startsWith('data-')) d[a.name] = a.value; return { dataAttributes: d, sourceFile: e.closest?.('[data-composition-file]')?.getAttribute('data-composition-file') || 'index.html', bbox: i.rect ? { x: i.rect.left, y: i.rect.top, width: i.rect.width, height: i.rect.height } : i.bbox }; };
// The moments to look at: `time<TAB>what`, where what holds l (layout), c (contrast), o (overlap only) and p (only whether anything is seen).
const moments = o => {
  opt = o; const D = o.duration, bounds = o.range ? rangeOf(o.range, '--range') : [0, D], at = o.at ? atOf(o.at) : null, n = o.samples === '' ? 9 : Number(o.samples); if (!Number.isInteger(n) || n < 1) usage('--samples must be a positive integer');
  const inR = t => t >= bounds[0] && t <= bounds[1], base = (o.range && !at ? J.buildLayoutSampleTimes({ duration: bounds[1] - bounds[0], samples: n }).map(t => J.roundTime(t + bounds[0])) : J.buildLayoutSampleTimes({ duration: D, samples: n, at })).filter(inR);
  const final = !at && !o.range ? J.finalFrameSampleTime(D) : null, layout = J.mergeSampleTimes(base, final === null ? [] : [final]), contrast = o.contrast ? J.selectContrastTimes(base) : [];
  const edges = []; for (const c of G.__kilat.clips() || []) { edges.push(c.start); if (Number.isFinite(c.end)) edges.push(c.end); }
  const some = J.evenlyPicked(J.buildOverlapSampleTimes(D, edges).filter(inR), 48), settle = final === null ? null : J.finalFrameSettleTime(D, final);
  const step = Math.max(0.25, D / 240), look = []; if (!o.range) for (let t = 0; t < D; t += step) look.push(ms(t));
  const all = new Map(), add = (t, k) => all.set(t, (all.get(t) || '') + k);
  layout.forEach(t => add(t, 'l')); contrast.forEach(t => add(t, 'c')); some.forEach(t => { if (!layout.includes(t)) add(t, 'o'); }); if (settle !== null && !layout.includes(settle)) add(settle, 's'); look.forEach(t => add(t, 'p'));
  got.grid = { layout, contrast, final: final ?? undefined, step };
  give([...all].sort((a, b) => a[0] - b[0]).map(([t, k]) => t + '\t' + k).join('\n'));
};
const early = [], wrongs = [];
// Copies of this process may share the moments. `part` is where the work of a copy begins, `mark` ends a moment and says what went wrong in it, `told` is
// what the copy found, and `join` puts that of all copies together in the order of time, as one process would have found it.
const lists = [got.layout, got.contrast, got.signs, got.failed, early, said, wrongs, G.__errors], marks = [];
// The report shows the data attributes that an element has at the very end. GSAP writes there too (`data-svg-origin`), so the copy that ends the last of the
// `n` moments also tells which of them have changed since the split.
const datas = e => { const d = {}; for (const a of e.attributes) if (a.name.startsWith('data-')) d[a.name] = a.value; return d; };
let begun = [], ends = -1, changed = [];
const part = n => { for (const l of lists) l.length = 0; begun = [...document.querySelectorAll('*')].map(e => [e, JSON.stringify(datas(e))]); ends = n - 1; };
const mark = (i, wrong) => { wrongs.push(...wrong); marks.push([i, ...lists.map(l => l.splice(0))]); if (i === ends) changed = begun.map(([e, was], k) => [k, datas(e), was]).filter(([, d, was]) => JSON.stringify(d) !== was); };
const join = parts => {
  for (const m of parts.flatMap(p => p.marks).sort((a, b) => a[0] - b[0])) lists.forEach((l, k) => l.push(...m[k + 1]));
  const all = document.querySelectorAll('*'); for (const [k, d] of parts.flatMap(p => p.changed)) for (const n in d) all[k]?.setAttribute(n, d[n]);
};
// Called after the seek to a moment.
const visit = (t, what) => {
  install(); order = null;
  if (/[ls]/.test(what)) {
    const list = attempt('layout', () => G.__hyperframesLayoutAudit({ time: t, tolerance: opt.tolerance }), []);
    if (what.includes('s')) early.push(...list);
    if (what.includes('l')) {
      got.layout.push(...list);
      if (Math.abs(G.innerWidth / G.innerHeight - 9 / 16) < 0.01) { const zones = ['tiktok', 'reels', 'shorts'], canvas = { width: G.innerWidth, height: G.innerHeight }; for (const c of attempt('safe zones', () => G.__hyperframesGeometryCandidates({ text: false, media: false, blocks: true, tolerance: 2 }), [])) { const f = J.safeZoneFinding(c, zones, canvas, t); if (f) got.layout.push(f); } }
    }
  }
  if (what.includes('o')) { got.layout.push(...attempt('overlap', () => G.__hyperframesOverlapAudit({ time: t }), [])); }
};
// Contrast: letters are hidden, the caller draws, and reads the ground at the points given here.
let asked = [];
const letters = t => {
  asked = []; install(); const list = attempt('contrast', () => G.__contrastAuditPrepare(), []) || [], motion = [];
  const held = G.__contrastAuditRestores || [];
  list.forEach((raw, i) => { const c = J.parseContrastCandidate(raw); if (!c) return; const el = held[i]?.el; asked.push({ c, t, el, m: motion[i], box: c.knownBackdrop ? null : J.computeSampleRect(c.bbox, G.innerWidth, G.innerHeight) }); });
  give(asked.map(a => a.box ? J.sampleGridPoints(a.box).map(p => p[0] + ' ' + p[1]).join(' ') : '').join('\n'));
};
const unique = el => { const esc = v => G.CSS?.escape ? CSS.escape(v) : v; if (el.id) return '#' + esc(el.id); const parts = []; for (let e = el; e && e !== document.body; e = e.parentElement) { if (e.id) { parts.unshift('#' + esc(e.id)); break; } const same = e.parentElement ? [...e.parentElement.children].filter(x => x.tagName === e.tagName) : []; parts.unshift(tagOf(e) + (same.length > 1 ? `:nth-of-type(${same.indexOf(e) + 1})` : '')); } return parts.join(' > '); };
const grounds = lines => {
  const v = lines.split('\n'); attempt('contrast', () => G.__contrastAuditRestoreIfPending());
  asked.forEach((a, i) => {
    const bg = a.c.knownBackdrop && a.c.knownBackdrop !== null ? a.c.knownBackdrop : v[i] ? v[i].split(' ').map(Number) : null; if (!bg) return;
    const over = ([r, g, b, al]) => { const m = (p, u) => Math.round(p * al + u * (1 - al)), color = [m(r, bg[0]), m(g, bg[1]), m(b, bg[2])]; return { color, ratio: +J.contrastRatio(color, bg).toFixed(2) }; };
    const weakest = a.c.fills.map(over).sort((x, y) => x.ratio - y.ratio)[0]; if (!weakest) return; const line = a.c.stroke && over(a.c.stroke), best = line && line.ratio > weakest.ratio ? line : weakest, need = J.requiredContrastRatio(a.c.large);
    if (!Number.isFinite(best.ratio)) return; const selector = a.el ? unique(a.el) : a.c.selector, b = a.c.bbox;
    got.contrast.push({ text: a.c.text, ratio: best.ratio, wcagAA: best.ratio >= need, large: a.c.large, fg: `rgb(${best.color.join(',')})`, bg: `rgb(${bg.slice(0, 3).join(',')})`, selector, ...anchor({ selector, bbox: { x: b.x, y: b.y, width: b.w, height: b.h } }), time: a.t });
  });
};
// `flat` says that the picture has one colour. An empty stage is what HyperFrames calls it: no element on it shows anything.
const frame = (t, what, hash, flat) => { if (/[lp]/.test(what)) got.signs.push({ t, hash, flat, l: what.includes('l'), p: what.includes('p') }); };
const section = f => { const n = s => f.filter(x => x.severity === s).length; return { ok: n('error') === 0, errorCount: n('error'), warningCount: n('warning'), infoCount: n('info'), findings: f }; };
const film = (code, severity, time, message, more) => ({ code, severity, message, selector: '[data-composition-id]', dataAttributes: {}, sourceFile: 'index.html', bbox: { x: 0, y: 0, width: 0, height: 0 }, time, ...more });
let human = '';
const report = o => {
  const g = got.grid, D = opt.duration;
  // Findings of the layout, held together over time as HyperFrames does it.
  const settledKeys = new Set(g.final === undefined ? [] : got.layout.filter(i => i.time === g.final && J.isSettledOnFinalFrame(i, early)).map(J.finalFrameIssueKey));
  let list = J.collapseStaticLayoutIssues(J.dedupeLayoutIssues(got.layout), g.layout.length, g.layout, g.final === undefined ? undefined : { time: g.final, settledKeys }).map(i => ({ ...i, ...(i.sourceFile ? {} : anchor(i)) }));
  list = J.groupSampledFindings(list).map(f => ({ ...f, firstSeen: f.times[0], lastSeen: f.times.at(-1), occurrences: f.times.length, heldMs: J.longestContiguousRunMs(f.times) }));
  const seen = got.signs.filter(s => s.l), still = rootOf().hasAttribute('data-no-timeline');
  if (!still && !opt.range && D >= 0.5 && seen.length > 1 && J.allSame(got.signs.map(s => s.hash))) list.push(film('sweep_static', 'warning', 0, 'Nothing on screen moved under seek.', { fixHint: 'If the composition is meant to be still, add `data-no-timeline` to the element with `data-composition-id`. Otherwise confirm it seeks a paused GSAP/CSS timeline under `data-*` timing attributes rather than only autoplaying.' }));
  const all = J.limitLayoutIssues(list, Infinity).issues, shown = all.slice(0, 80);
  // Only the findings in the report. Several may show in one picture, and one may last for several pictures.
  if (o.snapshots) {
    const times = shown.filter(f => f.severity === 'error' || f.severity === 'warning').flatMap(f => f.times ?? [f.time]);
    const distinct = [...new Set(times.filter(t => Number.isFinite(t) && t >= 0 && t <= D))].sort((a, b) => a - b);
    G.__look.pictureTimes = () => give(distinct.slice(0, 12).join(','));
  }
  // Stretches with nothing on the stage.
  const craft = []; let run = []; const allowed = !!document.querySelector('[data-layout-allow-blank]');
  got.signs.filter(s => s.p).forEach((s, i, a) => { if (s.flat) { run.push(s); return; } if (run.length && run[0] !== a[0]) { const from = run[0].t, to = run.at(-1).t; if (to - from + 0.001 >= 0.5 && !allowed) craft.push(film('blank_span', 'warning', from, `Nothing is visible from ${from.toFixed(2)} s to ${to.toFixed(2)} s: the picture has one colour. Check the data-start and data-duration of what should show here and its entrance and exit tweens, or mark a deliberate blank with data-layout-allow-blank.`, { start: from, end: to })); } run = []; });
  if (got.signs.length && got.signs.every(s => s.flat)) craft.push(film('blank_film', 'error', 0, 'Every picture that was looked at has one colour: the film shows nothing.'));
  const held = J.contrastFailureHeld(got.contrast, J.findingElementKey), weak = got.contrast.filter(e => !e.wcagAA).map(({ wcagAA, ...e }) => { const need = J.requiredContrastRatio(e.large); return { code: 'contrast_aa_failure', severity: held(e) ? 'error' : 'warning', message: `Contrast is ${e.ratio}:1; WCAG AA requires ${need}:1.`, ...e, requiredRatio: need, suggestedColor: J.suggestedColor(e.fg, e.bg, need) }; });
  const contrast = J.groupSampledFindings(weak, (a, b) => b.ratio / b.requiredRatio - a.ratio / a.requiredRatio);
  const unsupported = o.unsupported, wrong = [...new Set([...o.wrong, ...wrongs, ...G.__errors])].map(m => film('page_error', 'error', 0, m)), talk = []; for (const s of said) if (!talk.some(x => x.message === s.message)) talk.push(film(s.code, s.severity, 0, s.message));
  const runtime = section([...wrong, ...talk]), layout = section(shown), motion = section([]), con = section(contrast), cr = section(craft);
  const parts = [runtime, layout, motion, con, cr], count = k => parts.reduce((n, p) => n + p[k], 0), bad = unsupported.filter(u => u.effect !== 'harmless');
  const tell = f => `${f.code}${f.selector && f.selector !== '[data-composition-id]' ? ' ' + f.selector : ''}${f.times ? ` at ${f.times.slice(0, 5).join(', ')}s` : f.time ? ` at ${f.time}s` : ''}: ${f.message}`;
  const guidance = layout.findings.filter(f => f.severity === 'warning' && J.isGuidanceIssue(f)).length, warn = count('warningCount');
  const ok = count('errorCount') === 0 && bad.length === 0 && (!opt.strict || warn - cr.warningCount - guidance === 0);
  human = [...parts.flatMap(p => p.findings.filter(f => f.severity === 'error')).map(f => 'error: ' + tell(f)), ...parts.flatMap(p => p.findings.filter(f => f.severity === 'warning')).map(f => 'warning: ' + tell(f))].join('\n');
  give(JSON.stringify({
    ok, supported: bad.length === 0, engine: 'bloodmotion', strict: opt.strict, unsupported,
    errors: parts.flatMap(p => p.findings.filter(f => f.severity === 'error')).map(tell), warnings: [...parts.flatMap(p => p.findings.filter(f => f.severity === 'warning')).map(tell), ...[...new Set(got.failed)].map(f => 'part of the check did not run: ' + f)],
    runtime, layout: { ...layout, duration: D, samples: g.layout, tolerance: opt.tolerance, totalIssueCount: all.length, truncated: all.length > shown.length }, motion: { ...motion, enabled: false, samples: 0 }, contrast: { ...con, enabled: opt.contrast, samples: g.contrast, checked: got.contrast.length, passed: got.contrast.filter(e => e.wcagAA).length }, craft: { ...cr, enabled: !opt.range, step: g.step, samples: got.signs.length },
    // Marks that this engine sets on elements are nobody else's business.
  }, (k, v) => k.startsWith('data-kilat-') ? undefined : v, 2));
};
const quiet = f => (...a) => { G.__kilat.mute(true); looking = true; measure(); try { return f(...a); } finally { looking = false; measure(); G.__kilat.mute(false); } };
Object.assign(G.__look, { moments: quiet(moments), visit: quiet(visit), letters: quiet(letters), grounds: quiet(grounds), frame, report: quiet(report), lines: () => give(human), part, mark, join, told: () => give({ marks, changed }) });
}
