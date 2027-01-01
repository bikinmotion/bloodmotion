// The browser as a page sees it. The tree, styles and layout live in the engine, and elements here only hold a node id.
(() => {
'use strict';
const G = globalThis, R = G.__host; delete G.__host;
// What a render sets for the page: its frame rate, its scale, and whether motion blur stays out.
const SET = G.__kilat_set || {}; delete G.__kilat_set;
const MAKE=1, TEXT=2, INSERT=3, DETACH=4, ATTR=5, SETATTR=6, DROPATTR=7, KIND=8, LINK=9, GETTEXT=10, SETTEXT=11, HTML=12, SETHTML=13, OUTER=14, SELECT=15, MATCHES=16,
  SETSTYLE=17, GETSTYLE=18, CSSTEXT=19, COMPUTED=20, RECT=21, SIZES=22, CLONE=23, BYID=24, ATTRS=25, BBOX=26, LENGTH=27, POINT=28, CTM=29, CANVAS=30, DRAW=31, MEASURE=32, LOG=33,
  VIEW=34, PICTURE=35, PARSE=36, READ=37, PIXELS=38, PUTPIXELS=39, STYLES=40, INSIDE=41, TAG=42, SUPPORTS=43, FILM=45, PATHAT=44, WEBGL=46, WEBGL_JS=47, GRADING=48, READBYTES=49, KEEPBYTES=50, MOTION=51, KEYS=52, HIT=53, HITSVG=54, COLOR=55, LETTERS=56, SHADOW=57, SINCE=58, SCROLLAT=59, SCROLLTO=60, AHEAD=61, VEIL=62, PASS=63, MOVERS=64, WEBGPU=70, WEBGPU_JS=71, BARE=72, PRINTS=73, STAND=74, KEEPSAKE=75, FILE=90;
// Chrome writes the money of these countries without hundredths. The tables of this engine's scripts have two digits for them.
{
  const WHOLE = new Set('AFN ALL COP HUF IDR IQD IRR KPW LAK LBP MGA MMK PKR RSD SLL SOS SYP YER'.split(' ')), Own = Intl.NumberFormat;
  const whole = o => {
    if (!o || o.style !== 'currency' || !WHOLE.has(String(o.currency).toUpperCase()) || (o.notation ?? 'standard') !== 'standard' || o.minimumSignificantDigits !== undefined || o.maximumSignificantDigits !== undefined) return o;
    const least = o.minimumFractionDigits, most = o.maximumFractionDigits;
    return Object.assign(Object.create(o), { minimumFractionDigits: least ?? 0, maximumFractionDigits: most ?? least ?? 0 });
  };
  const Format = new Proxy(Own, { construct: (t, [l, o], as) => Reflect.construct(t, [l, whole(o)], as === Format ? t : as), apply: (t, me, [l, o]) => Reflect.apply(t, me, [l, whole(o)]) });
  Object.defineProperty(Own.prototype, 'constructor', { value: Format, writable: true, configurable: true }); Object.defineProperty(Intl, 'NumberFormat', { value: Format, writable: true, configurable: true });
  for (const P of [Number.prototype, BigInt.prototype]) { const own = P.toLocaleString; Object.defineProperty(P, 'toLocaleString', { value: { toLocaleString(l, o) { return own.call(this, l, whole(o)); } }.toLocaleString, writable: true, configurable: true }); }
}
// Many scripts ask the same things over and over. An answer holds until a call that may change it: `world` counts all of those, `shape` the ones that move
// nodes or texts, and `marks` those and changes of attributes that a kept selector names.
const CALM = new Uint8Array(96); for (const k of [MOVERS, MAKE, TEXT, ATTR, KIND, LINK, GETTEXT, HTML, OUTER, SELECT, MATCHES, GETSTYLE, COMPUTED, RECT, SIZES, CLONE, BYID, ATTRS, BBOX, LENGTH, POINT, CTM, DRAW, MEASURE, LOG, VIEW, PARSE, READ, PIXELS, PUTPIXELS, INSIDE, TAG, SUPPORTS, PATHAT, WEBGL_JS, GRADING, READBYTES, HIT, HITSVG, COLOR, LETTERS, SINCE, SCROLLAT, WEBGPU_JS, BARE, PRINTS, KEEPSAKE]) CALM[k] = 1;
for (const k of [SETSTYLE, CSSTEXT, CANVAS, PICTURE, STYLES, FILM, WEBGL, WEBGPU, KEEPBYTES, MOTION, KEYS, SCROLLTO, PASS, STAND]) CALM[k] = 2; CALM[SETATTR] = CALM[DROPATTR] = 3;
let world = 0, shape = 0, marks = 0; const named = new Set(['id', 'data-start', 'data-duration', 'data-end', 'data-playback-start', 'data-media-start', 'data-playback-rate']), seen = new Map();
// Time alone changes what is computed (`world`), but neither the tree (`shape`) nor what selectors find (`marks`).
const anew = () => { world++; shape++; marks++; };
const H = (...a) => {
  const k = CALM[a[0]];
  if (k !== 1) { world++; if (k === 0) { shape++; marks++; } else if (k === 3) { const n = String(a[2]); if (named.has(n)) marks++; if (n === 'data-color-grading') shape++; const e = seen.get(a[1]); if (e) { e._at?.delete(n); e._css = e._text = undefined; } } else if (a[0] === SETSTYLE || a[0] === CSSTEXT) { const e = seen.get(a[1]); if (e) e._text = undefined; } }
  return R(...a);
};
// Sizes hold until the next layout, and what is computed for an element until its style is worked out again. The engine says which ones were.
let cssAt = -1, boxAt = -1, boxes = -1, sheets = 0;
// `el` and `p`: only as far as this value needs it. Says whether the layout was brought up to date.
const since = (deep, el, p) => {
  if (deep ? boxAt === world : cssAt === world) return deep;
  const a = el ? R(SINCE, 2, el._id, p) : R(SINCE, deep ? 1 : 0), laid = deep && a[0] >= 0; cssAt = world; if (laid) boxAt = world; if (a[0] >= 0) boxes = a[0];
  if (a[1]) sheets++; else for (let i = 2; i < a.length; i++) { const e = seen.get(a[i]); if (e) e._css = undefined; }
  return laid;
};
const BOXED = /^(width|height|top|right|bottom|left|transform|transform-origin|perspective-origin|margin.*|padding.*|inset.*|inline-size|block-size|grid-template.*|min-width|min-height)$/, STYLED = /^(color|visibility|letter-spacing|word-spacing|line-height|text-shadow|text-indent|fill|stroke|(fill|stroke)-opacity|stroke-(width|miterlimit|dash.*)|-webkit-text-(fill|stroke).*)$/, sorts = new Map();
// 0: only the engine knows, such as what is handed down and not kept with each element, 1: from the style alone, 2: from the layout too.
const sortOf = p => { let v = sorts.get(p); if (v === undefined) sorts.set(p, v = p.startsWith('--') || (listing()[2].has(p) && !STYLED.test(p)) ? 0 : BOXED.test(p) ? 2 : 1); return v; };
// Which selectors can be kept: only those that look at names, classes and attributes, and not at inline styles.
const kept = new Map();
const keeps = s => { let v = kept.get(s); if (v !== undefined) return v; v = !/[\\|]|style|:(?!scope|not|is|where|nth|first|last|only|root)/i.test(s); if (v) { if (s.includes('.')) named.add('class'); for (const m of s.matchAll(/\[\s*([\w-]+)/g)) { named.add(m[1]); named.add(m[1].toLowerCase()); } } kept.set(s, v); return v; };
const pick = (n, s, how) => {
  if (!keeps(s)) return how === 2 ? R(MATCHES, n._id, s) : R(SELECT, n._id, s, how);
  let c = n._pick; if (!c || c.at !== marks) c = n._pick = { at: marks, m: [new Map(), new Map(), new Map()] };
  let v = c.m[how].get(s); if (v === undefined) c.m[how].set(s, v = how === 2 ? R(MATCHES, n._id, s) : R(SELECT, n._id, s, how)); return v;
};
let ids = new Map(), idsAt = -1;
const byId = s => { if (idsAt !== marks) { ids.clear(); idsAt = marks; } let v = ids.get(s); if (v === undefined) ids.set(s, v = R(BYID, s)); return v; };
const SVGNS = 'http://www.w3.org/2000/svg', XHTML = 'http://www.w3.org/1999/xhtml';
const def = (o, m) => { for (const k of Object.keys(m)) Object.defineProperty(o, k, { value: m[k], writable: true, configurable: true }); };
const defineAll = def;
const camel = s => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const dashed = s => { if (s.startsWith('--')) return s; s = s.replace(/[A-Z]/g, c => '-' + c.toLowerCase()); return /^(webkit|moz|ms)-/.test(s) ? '-' + s : s === 'css-float' ? 'float' : s; };
const dashes = new Map(), kebab = s => { let v = dashes.get(s); if (v === undefined) dashes.set(s, v = dashed(s)); return v; };
const show = a => a.map(x => { try { return typeof x === 'string' ? x : x instanceof Error ? x + '\n' + (x.stack || '') : typeof x === 'object' ? JSON.stringify(x) : String(x); } catch { return String(x); } }).join(' ');

// Events
const heard = new WeakMap(); let gate = null;
class Event { constructor(type, o = {}) { this.type = type; this.bubbles = !!o.bubbles; this.cancelable = !!o.cancelable; this.defaultPrevented = false; this.timeStamp = clock; this.target = this.currentTarget = null; }
  preventDefault() { this.defaultPrevented = true; } stopPropagation() { this._stop = true; } stopImmediatePropagation() { this._stop = this._now = true; } composedPath() { return this.target ? [this.target] : []; } }
class CustomEvent extends Event { constructor(t, o = {}) { super(t, o); this.detail = o.detail ?? null; } }
class EventTarget {
  addEventListener(t, f, o) { if (gate && f && (t === 'DOMContentLoaded' ? this === document || this === G : t === 'load' && this === G)) { gate.push([this, t, f]); return; } let m = heard.get(this); if (!m) heard.set(this, m = new Map()); if (!m.has(t)) m.set(t, []); if (!m.get(t).some(x => x.f === f)) m.get(t).push({ f, once: !!(o && o.once) }); }
  removeEventListener(t, f) { const l = heard.get(this)?.get(t); if (l) { const i = l.findIndex(x => x.f === f); if (i >= 0) l.splice(i, 1); } }
  dispatchEvent(e) {
    if (!e.target) Object.defineProperty(e, 'target', { value: this, configurable: true, writable: true });
    let at = this;
    while (at) {
      e.currentTarget = at;
      const on = at['on' + e.type], f = typeof on === 'function' ? on : on === undefined ? written(at, e.type) : null;
      if (f && run(() => f.call(at, e)) === false && e.cancelable) e.preventDefault();
      for (const x of [...(heard.get(at)?.get(e.type) || [])]) { if (x.once) at.removeEventListener(e.type, x.f); run(() => typeof x.f === 'function' ? x.f.call(at, e) : x.f.handleEvent(e)); if (e._now) break; }
      if (!e.bubbles || e._stop) break;
      at = at.parentNode || (at === document ? G : null);
    }
    return !e.defaultPrevented;
  }
}
// A handler that stands in the page, like onclick="…". Names in it mean what the element has, then what the document has. What <body> says about loading and about the window belongs to the window.
const writings = new Map(), OF_WINDOW = /^(load|unload|beforeunload|pagehide|pageshow|resize|scroll|error|blur|focus|message|hashchange|popstate|online|offline)$/;
const written = (at, type) => {
  const e = at === G ? document.body : at; if (e?.nodeType !== 1 || (at === G ? !OF_WINDOW.test(type) : e._tag === 'body' && OF_WINDOW.test(type))) return null;
  const code = e.getAttribute('on' + type); if (!code) return null;
  const arg = e._svg ? 'evt' : 'event', key = arg + code; if (!writings.has(key)) writings.set(key, run(() => new Function(arg, `with (document) with (this) {${code}\n}`)) || null);
  return writings.get(key);
};
const run = f => { try { return f(); } catch (e) { G.__errors.push(String(e)); H(LOG, 'script error: ' + show([e])); } };
G.__errors = [];

// The clocks of the HyperFrames renderer. While the page loads, timers run on a clock of their own and every other clock stands at 0. From the first frame on, all of them show the time of the film: a frame fires the timers that are due, then every animation frame callback once.
let clock = 0, filmNow = 0, rendering = false, firing = 0, nextTimer = 1, timers = [], frames = [];
const later = (f, ms, every, a) => { const id = nextTimer++; ms = Math.max(firing ? 1 : 0, +ms || 0); timers.push({ id, f, at: (rendering ? filmNow : clock) + ms, every: every ? Math.max(1, ms) : 0, a }); return id; };
const stopTimer = id => { timers = timers.filter(t => t.id !== id); };
const settle = until => {
  for (let n = 0; n < 20000; n++) {
    let best = null;
    for (const t of timers) if (t.at <= until && (!best || t.at < best.at || (t.at === best.at && t.id < best.id))) best = t;
    if (!best) break;
    // The end of the hiding is no work of the page, so nobody waits for it.
    if (best.f !== unveil && paintEarly(best.at)) return true;
    clock = Math.max(clock, best.at);
    if (best.every) best.at += best.every; else stopTimer(best.id);
    run(() => typeof best.f === 'function' ? best.f(...best.a) : (0, eval)(String(best.f)));
    return true;
  }
  return false;
};
def(G, {
  setTimeout: (f, ms, ...a) => later(f, ms, false, a), setInterval: (f, ms, ...a) => later(f, ms, true, a), clearTimeout: stopTimer, clearInterval: stopTimer,
  requestAnimationFrame: f => { const id = nextTimer++; frames.push({ id, f }); return id; }, cancelAnimationFrame: id => { frames = frames.filter(x => x.id !== id); },
  requestIdleCallback: f => later(() => f({ didTimeout: false, timeRemaining: () => 10 }), 0, false, []), cancelIdleCallback: stopTimer,
  queueMicrotask: f => { Promise.resolve().then(f); },
});
// Random numbers are the renderer's too: Mulberry32, seeded again from the time of every frame.
let seed = 0;
const reseed = ms => { seed = (Math.imul(Math.floor(ms) | 0, -1640531527) + 0x9E3779B9) | 0; };
reseed(0);
Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// With a comparison that does not hold together, like GSAP's shuffle by a random one, the order that comes out depends on which entries were compared and when. So a sort with a comparison goes the way Chrome 158 goes, entry by entry:
// a short list by insertion, a longer one in sorted stretches that are merged in the order of powersort. JavaScriptCore does it differently, and so did V8 before.
const timSort = (a, n, ask) => {
  const cmp = (x, y) => { const v = +ask(x, y); return v === v ? v : 0; }, runs = [];
  let gallop = 7;
  const move = (from, i, to, j, k) => { if (from === to && i < j) while (k-- > 0) to[j + k] = from[i + k]; else for (let m = 0; m < k; m++) to[j + m] = from[i + m]; };
  // Where a key belongs in a sorted stretch, looked for from a hint on in growing steps: before its equals or, with `right`, after them.
  const find = (l, key, base, len, hint, right) => {
    const under = i => right ? cmp(key, l[base + i]) >= 0 : cmp(l[base + i], key) < 0;
    let last = 0, ofs = 1;
    if (under(hint)) { const max = len - hint; while (ofs < max && under(hint + ofs)) { last = ofs; ofs = ofs * 2 + 1; } if (ofs > max) ofs = max; last += hint; ofs += hint; }
    else { const max = hint + 1; while (ofs < max && !under(hint - ofs)) { last = ofs; ofs = ofs * 2 + 1; } if (ofs > max) ofs = max; [last, ofs] = [hint - ofs, hint - last]; }
    for (last++; last < ofs;) { const m = last + ((ofs - last) >> 1); if (under(m)) last = m + 1; else ofs = m; }
    return ofs;
  };
  const low = (A, na, B, nb) => {
    const t = a.slice(A, A + na); let to = A, i = 0, j = B; a[to++] = a[j++];
    const left = () => { if (na > 0) move(t, i, a, to, na); }, rest = () => { move(a, j, a, to, nb); a[to + nb] = t[i]; };
    if (--nb === 0) return left(); if (na === 1) return rest();
    for (let g = gallop; ;) {
      let x = 0, y = 0;
      for (;;) {
        if (cmp(a[j], t[i]) < 0) { a[to++] = a[j++]; y++; nb--; x = 0; if (nb === 0) return left(); if (y >= g) break; }
        else { a[to++] = t[i++]; x++; na--; y = 0; if (na === 1) return rest(); if (x >= g) break; }
      }
      g++;
      for (let first = true; x >= 7 || y >= 7 || first; first = false) {
        gallop = g = Math.max(1, g - 1);
        x = find(t, a[j], i, na, 0, true); if (x > 0) { move(t, i, a, to, x); to += x; i += x; na -= x; if (na === 1) return rest(); if (na === 0) return left(); }
        a[to++] = a[j++]; if (--nb === 0) return left();
        y = find(a, t[i], j, nb, 0, false); if (y > 0) { move(a, j, a, to, y); to += y; j += y; nb -= y; if (nb === 0) return left(); }
        a[to++] = t[i++]; if (--na === 1) return rest();
      }
      gallop = ++g;
    }
  };
  const high = (A, na, B, nb) => {
    const t = a.slice(B, B + nb); let to = B + nb - 1, j = nb - 1, i = A + na - 1; a[to--] = a[i--];
    const left = () => { if (nb > 0) move(t, 0, a, to - (nb - 1), nb); }, rest = () => { to -= na; i -= na; move(a, i + 1, a, to + 1, na); a[to] = t[j]; };
    if (--na === 0) return left(); if (nb === 1) return rest();
    for (let g = gallop; ;) {
      let x = 0, y = 0;
      for (;;) {
        if (cmp(t[j], a[i]) < 0) { a[to--] = a[i--]; x++; na--; y = 0; if (na === 0) return left(); if (x >= g) break; }
        else { a[to--] = t[j--]; y++; nb--; x = 0; if (nb === 1) return rest(); if (y >= g) break; }
      }
      g++;
      for (let first = true; x >= 7 || y >= 7 || first; first = false) {
        gallop = g = Math.max(1, g - 1);
        x = na - find(a, t[j], A, na, na - 1, true); if (x > 0) { to -= x; i -= x; move(a, i + 1, a, to + 1, x); na -= x; if (na === 0) return left(); }
        a[to--] = t[j--]; if (--nb === 1) return rest();
        y = nb - find(t, a[i], 0, nb, nb - 1, false); if (y > 0) { to -= y; j -= y; move(t, j + 1, a, to + 1, y); nb -= y; if (nb === 1) return rest(); if (nb === 0) return left(); }
        a[to--] = a[i--]; if (--na === 0) return left();
      }
      gallop = ++g;
    }
  };
  const merge = i => {
    let [A, na] = runs[i], [B, nb] = runs[i + 1]; runs.splice(i, 2, [A, na + nb]);
    const k = find(a, a[B], A, na, 0, true); A += k; na -= k; if (!na) return;
    nb = find(a, a[A + na - 1], B, nb, nb - 1, false); if (!nb) return;
    if (na <= nb) low(A, na, B, nb); else high(A, na, B, nb);
  };
  // Puts the entries from `s` to `e` into the sorted stretch before them, each by halving.
  const insert = (at, s, e) => { for (; s < e; s++) { let l = at, r = s; const x = a[s]; while (l < r) { const m = l + ((r - l) >> 1); if (cmp(x, a[m]) < 0) r = m; else l = m + 1; } for (let p = s; p > l; p--) a[p] = a[p - 1]; a[l] = x; } };
  if (n < 16) return insert(0, 1, n);
  // Stretches of 32 to 64 entries, as even as they get. Which ones are merged first follows from where their middles lie in the whole.
  let by = 0, left = 0; while (n >> by >= 64) by++;
  const power = ([s, m], k) => { let x = 2 * s + m, y = x + m + k, p = 1; for (; ; p++) { if (x >= n) { x -= n; y -= n; } else if (y >= n) return p; x *= 2; y *= 2; } };
  for (let at = 0; at < n;) {
    left += n; const least = left >> by; left &= (1 << by) - 1; let len = 1;
    if (at + 1 < n) {
      const down = cmp(a[at + 1], a[at]) < 0; len = 2;
      while (at + len < n && cmp(a[at + len], a[at + len - 1]) < 0 === down) len++;
      if (down) for (let p = at, q = at + len - 1; p < q; p++, q--) [a[p], a[q]] = [a[q], a[p]];
    }
    const to = Math.min(least, n - at); insert(at, at + len, at + to); if (len < to) len = to;
    if (runs.length) { const p = power(runs.at(-1), len); while (runs.length > 1 && runs.at(-2)[2] > p) merge(runs.length - 2); runs.at(-1)[2] = p; }
    runs.push([at, len]); at += len;
  }
  while (runs.length > 1) { let k = runs.length - 2; if (k > 0 && runs[k - 1][1] < runs[k + 1][1]) k--; merge(k); }
};
const ownSort = Array.prototype.sort;
def(Array.prototype, {
  sort(f) {
    if (typeof f !== 'function' || !Array.isArray(this) || this.length < 2) return ownSort.call(this, f);
    const n = this.length, some = []; let none = 0; for (let i = 0; i < n; i++) { const x = this[i]; if (x !== undefined) some.push(x); else if (i in this) none++; }
    timSort(some, some.length, f); let i = 0; for (; i < some.length; i++) this[i] = some[i]; for (; none--; i++) this[i] = undefined; for (; i < n; i++) delete this[i];
    return this;
  },
  toSorted(f) { return Array.from(this).sort(f); },
});
const randomBytes = a => {
  const v = new DataView(a.buffer, a.byteOffset, a.byteLength); let i = 0;
  for (; i + 4 <= a.byteLength; i += 4) v.setUint32(i, (Math.random() * 4294967296) >>> 0, true);
  for (; i < a.byteLength; i++) v.setUint8(i, (Math.random() * 256) | 0);
  return a;
};
const RealDate = Date;
const FilmDate = function (...a) { return new.target ? Object.setPrototypeOf(a.length ? new RealDate(...a) : new RealDate(filmNow), FilmDate.prototype) : RealDate(); };
FilmDate.prototype = RealDate.prototype; Object.setPrototypeOf(FilmDate, RealDate); FilmDate.now = () => filmNow;
G.Date = FilmDate;
// Fires the timers that are due by a moment of the film, and says whether there were any.
const ring = ms => {
  let any = false;
  for (let n = 0; n < 20000; n++) {
    let best = null; for (const t of timers) if (t.at <= ms + 1e-6 && (!best || t.at < best.at)) best = t;
    if (!best) break;
    any = true; filmNow = best.at; if (best.every) best.at += best.every; else stopTimer(best.id);
    firing++; run(() => typeof best.f === 'function' ? best.f(...best.a) : (0, eval)(String(best.f))); firing--;
  }
  filmNow = ms; return any;
};
// The clock of the film goes on: timers that are due fire, then everything that waits for a frame has its turn, GSAP's own clock among them. That one is known by the frames it counts.
const clocks = new WeakSet(); let beatAt = -1, beats = 0;
const beat = ms => {
  reseed(ms);
  // However often a moment is asked for, a film has it once, and its first one twice.
  if (ms !== beatAt) { beatAt = ms; beats = 0; } if (SET.played && ++beats > (ms > 0 ? 1 : 2)) return;
  ring(ms); const list = frames, count = G.gsap?.ticker; frames = [];
  for (const x of list) { const n = count?.frame; run(() => x.f(filmNow)); if (count && count.frame !== n) clocks.add(x.f); }
};
const filmTo = ms => {
  if (!rendering) { rendering = true; timers = []; if (ms > 0) filmTo(0); }
  reseed(ms); for (const a of [...played]) run(() => a._seek(ms));
  beat(ms);
  if (hosts.size) { slotsOld = true; fillSlots(); }
  if (smilOn ?? (smilOn = !!document.querySelector(SMIL))) run(smil);
  if (lookers.size) look();
};

// Nodes
const wrap = id => {
  if (id === null || id === undefined) return null;
  let n = seen.get(id);
  if (n) return n;
  const kind = R(KIND, id);
  if (kind === 1) n = Object.create(Text.prototype);
  else if (kind === 2) n = Object.create(Comment.prototype);
  else if (kind === 3) n = document;
  else if (kind === 4) n = Object.create(DocumentFragment.prototype);
  else {
    const tag = R(TAG, id), svg = tag[0] === 's', name = tag.slice(1);
    n = Object.create((svg ? (name === 'svg' ? SVGSVGElement : name === 'path' ? SVGPathElement : /^(rect|circle|ellipse|line|polygon|polyline)$/.test(name) ? SVGGeometryElement : /^(text|tspan|textPath)$/.test(name) ? SVGTextContentElement : /^(g|use|image|a|defs|foreignObject|switch)$/.test(name) ? SVGGraphicsElement : /^(animate|set|animateTransform|animateMotion)$/.test(name) ? (smilOn = true, SVGAnimationElement) : SVGElement) : (classes[name] || HTMLElement)).prototype);
    n._svg = svg; n._tag = name;
  }
  n._id = id;
  seen.set(id, n);
  return n;
};
const list = ids => items(ids.map(wrap)), items = a => { Object.defineProperty(a, 'item', { value: i => a[i] ?? null }); return a; };
const NOBODY = items([]), elementsOf = new WeakMap();
const toNode = x => typeof x === 'object' && x !== null ? x : document.createTextNode(String(x));

class Node extends EventTarget {
  get nodeType() { return 1; }
  _link(k) { let l = this._near; if (!l || l.at !== shape) l = this._near = { at: shape, to: [undefined, undefined, undefined, undefined, undefined] }; let n = l.to[k]; if (n === undefined) n = l.to[k] = wrap(R(LINK, this._id, k)); return n; }
  get parentNode() { return this._link(0); }
  get parentElement() { const p = this._link(0); return p && p.nodeType === 1 ? p : null; }
  get firstChild() { return this._link(1); }
  get lastChild() { return this._link(2); }
  get previousSibling() { return this._link(3); }
  get nextSibling() { return this._link(4); }
  // `for (i < e.childNodes.length) e.childNodes[i]` asks twice for each child, so the list is kept until the tree changes.
  get childNodes() { let l = this._kids; if (!l || l.at !== shape) { const a = []; for (let k = this._link(1); k; k = k._link(4)) a.push(k); l = this._kids = { at: shape, all: a.length ? items(a) : NOBODY }; } return l.all; }
  hasChildNodes() { return this._link(1) !== null; }
  get ownerDocument() { return document; }
  get isConnected() { return !!R(INSIDE, 0, this._id); }
  get baseURI() { return document.baseURI; }
  getRootNode() { let n = this; while (n.parentNode) n = n.parentNode; return n; }
  get textContent() { return R(GETTEXT, this._id); }
  set textContent(v) { if (minders.size || made.size) { const was = this.childNodes; H(SETTEXT, this._id, v == null ? '' : String(v)); mutated(this, 'childList', { removedNodes: was, addedNodes: this.childNodes }); for (const x of was) left(x); return; } v = v == null ? '' : String(v); const k = v && this._link(1); if (k && k.nodeType === 3 && !k._link(4)) { world++; R(SETTEXT, this._id, v); } else H(SETTEXT, this._id, v); }
  get nodeValue() { return null; } set nodeValue(v) {}
  contains(o) { return !!o && (o === this || !!R(INSIDE, this._id, o._id)); }
  appendChild(c) { return this.insertBefore(c, null); }
  insertBefore(c, ref) {
    if (!c || c._id === undefined) throw new TypeError("Failed to execute 'insertBefore' on 'Node': parameter 1 is not of type 'Node'.");
    const added = c.nodeType === 11 ? c.childNodes : [c], old = minders.size || made.size ? c.parentNode : null;
    H(INSERT, this._id, c._id, ref ? ref._id : null);
    if (minders.size) { if (old) mutated(old, 'childList', { removedNodes: [c] }); if (added.length) mutated(this, 'childList', { addedNodes: added, previousSibling: added[0].previousSibling, nextSibling: ref || null }); }
    if (made.size) { if (old) left(c); for (const x of added) joined(x); }
    for (const x of added) { grown(x); if (x._tag === 'object' && x.isConnected) run(() => openObject(x)); }
    return c;
  }
  removeChild(c) { c.remove(); return c; }
  replaceChild(n, o) { this.insertBefore(n, o); this.removeChild(o); return o; }
  cloneNode(deep) { const n = wrap(H(CLONE, this._id, deep ? 1 : 0)); return n; }
  normalize() {}
  isSameNode(o) { return o === this; }
  isEqualNode(o) { return !!o && o.outerHTML === this.outerHTML; }
  compareDocumentPosition(o) { if (o === this) return 0; if (this.contains(o)) return 20; if (o.contains(this)) return 10; const all = document.querySelectorAll('*'); return all.indexOf(this) < all.indexOf(o) ? 4 : 2; }
  remove() { if (!minders.size && !made.size) { H(DETACH, this._id); return; } const p = this.parentNode, a = this.previousSibling, b = this.nextSibling; H(DETACH, this._id); if (p) { mutated(p, 'childList', { removedNodes: [this], previousSibling: a, nextSibling: b }); left(this); } }
  before(...a) { for (const x of a) this.parentNode.insertBefore(toNode(x), this); }
  after(...a) { const r = this.nextSibling; for (const x of a) this.parentNode.insertBefore(toNode(x), r); }
  replaceWith(...a) { const p = this.parentNode; if (!p) return; for (const x of a) p.insertBefore(toNode(x), this); this.remove(); }
}
Object.assign(Node, { ELEMENT_NODE: 1, TEXT_NODE: 3, COMMENT_NODE: 8, DOCUMENT_NODE: 9, DOCUMENT_FRAGMENT_NODE: 11 });
Object.assign(Node.prototype, { ELEMENT_NODE: 1, TEXT_NODE: 3, COMMENT_NODE: 8, DOCUMENT_NODE: 9, DOCUMENT_FRAGMENT_NODE: 11 });
const parents = {
  querySelector(s) { const r = pick(this, String(s), 1); if (r === null) throw new DOMException(`'${s}' is not a valid selector.`, 'SyntaxError'); return r.length ? wrap(r[0]) : null; },
  querySelectorAll(s) { const r = pick(this, String(s), 0); if (r === null) throw new DOMException(`'${s}' is not a valid selector.`, 'SyntaxError'); return list(r); },
  append(...a) { for (const x of a) this.appendChild(toNode(x)); },
  prepend(...a) { const f = this.firstChild; for (const x of a) this.insertBefore(toNode(x), f); },
  replaceChildren(...a) { this.textContent = ''; this.append(...a); },
  getElementsByTagName(t) { return this.querySelectorAll(t); },
  getElementsByClassName(c) { return this.querySelectorAll(c.trim().split(/\s+/).map(x => '.' + CSS.escape(x)).join('')); },
};
const kids = {
  children: { get() { const all = this.childNodes; let l = elementsOf.get(all); if (!l) elementsOf.set(all, l = items(all.filter(n => n.nodeType === 1))); return l; }, configurable: true },
  childElementCount: { get() { return this.children.length; }, configurable: true },
  firstElementChild: { get() { let n = this.firstChild; while (n && n.nodeType !== 1) n = n.nextSibling; return n; }, configurable: true },
  lastElementChild: { get() { let n = this.lastChild; while (n && n.nodeType !== 1) n = n.previousSibling; return n; }, configurable: true },
};
class CharacterData extends Node { get data() { return R(GETTEXT, this._id); } set data(v) { if (minders.size) mutated(this, 'characterData', { oldValue: this.data }); world++; R(SETTEXT, this._id, String(v)); } get nodeValue() { return this.data; } set nodeValue(v) { this.data = v; } get length() { return this.data.length; }
  get nextElementSibling() { let n = this.nextSibling; while (n && n.nodeType !== 1) n = n.nextSibling; return n; } }
class Text extends CharacterData { constructor(s = '') { super(); return document.createTextNode(s); } get nodeType() { return 3; } get nodeName() { return '#text'; } get wholeText() { return this.data; }
  splitText(i) { const s = this.data, t = document.createTextNode(s.slice(i)); this.data = s.slice(0, i); this.parentNode?.insertBefore(t, this.nextSibling); return t; } }
class Comment extends CharacterData { get nodeType() { return 8; } get nodeName() { return '#comment'; } }
class DocumentFragment extends Node { constructor() { super(); return document.createDocumentFragment(); } get nodeType() { return 11; } get nodeName() { return '#document-fragment'; } getElementById(id) { return this.querySelector('#' + CSS.escape(id)); } }

// Inline styles are kept here too, so writing a value that is already there costs nothing.
class Styles {}
Object.defineProperty(Styles.prototype, Symbol.iterator, { value: Array.prototype[Symbol.iterator], writable: true, configurable: true }); Object.defineProperty(Styles.prototype, Symbol.toStringTag, { value: 'CSSStyleDeclaration', configurable: true });
// The properties of Chrome: those that a computed style lists, in its order, what scripts call them all, and those that are handed down. A loop over a style meets its numbers and then the names.
let told = null; const listing = () => { if (!told) { const all = R(SUPPORTS).trim().split('\n').map(l => l.split('\t')); told = [all.filter(x => x[2].includes('l')).map(x => x[0]), all.map(x => camel(x[0].replace(/^-/, ''))), new Set(all.filter(x => x[2].includes('p')).map(x => x[0]))]; } return told; };
const counted = p => /^\d+$/.test(p), fields = n => [...Array(n).keys()].map(String).concat(listing()[1]);
const ownField = (t, p, v) => p in t ? Reflect.getOwnPropertyDescriptor(t, p) : v === undefined ? undefined : { value: v, writable: true, enumerable: true, configurable: true };
// Chrome gives `.2em` back as `0.2em` and a length of `0` as `0px`. GSAP takes the unit of a tween from there.
const lengthy = /^(?:(?:min-|max-)?(?:width|height)|top|right|bottom|left|inset|(?:margin|padding)(?:-\w+)*|letter-spacing|word-spacing|(?:row-|column-)?gap|font-size|border(?:-\w+)*-(?:width|radius)|text-indent|flex-basis)$/;
const bareDot = /(^|[^\d])\.\d/, bareDots = /(^|[^\d])(?=\.\d)/g;
const styleOf = el => {
  if (el._style) return el._style;
  const id = el._id, had = new Map(), known = new Map();
  const get = p => { let v = known.get(p); if (v === undefined) { v = R(GETSTYLE, id, p); if (typeof v === 'string' && v.includes('0') && lengthy.test(p)) v = v.replace(/(^|\s)0(?=\s|$)/g, '$10px'); if (typeof v === 'string' && bareDot.test(v) && !/url\(|"|'/.test(v)) v = v.replace(bareDots, '$10'); known.set(p, v); } return v; };
  const set = (p, v, imp) => {
    v = v === null || v === undefined ? '' : String(v).trim();
    if (!imp && known.get(p) === v) return;
    known.clear(); const was = minders.size ? R(CSSTEXT, id) : null;
    if (H(SETSTYLE, id, p, v, imp ? 1 : 0) === 0) return;
    if (el._minded && !RIDES.has(p)) doubt(el, 'style');
    if (!imp && !bareDot.test(v) && !(/(^|\s)0(\s|$)/.test(v) && lengthy.test(p))) known.set(p, v);
    if (was !== null) mutated(el, 'attributes', { attributeName: 'style', oldValue: was });
  };
  const base = Object.create(Styles.prototype), names = () => R(GETSTYLE, id).split(' ').filter(Boolean);
  def(base, {
    setProperty: (p, v, i) => set(kebab(String(p)), v, i === 'important'), getPropertyValue: p => get(kebab(String(p))), removeProperty: p => { p = kebab(String(p)); const o = get(p); set(p, ''); return o; },
    getPropertyPriority: p => { p = kebab(p); let v = known.get('!' + p); if (v === undefined) known.set('!' + p, v = R(GETSTYLE, id, p, 1)); return v; }, item: i => names()[i] ?? '',
  });
  el._known = known;
  return el._style = new Proxy(base, {
    get(t, p) {
      if (typeof p !== 'string' || p in t) return t[p];
      if (p === 'cssText') return R(CSSTEXT, id);
      if (p === 'length') return names().length;
      if (counted(p)) return names()[p];
      if (!known_prop(p)) return undefined;
      return get(kebab(p));
    },
    set(t, p, v) { if (p === 'cssText') { known.clear(); if (el._minded) doubt(el, 'style'); H(CSSTEXT, id, String(v)); } else set(kebab(p), v, false); return true; },
    has(t, p) { return p in t || (typeof p === 'string' && (p === 'cssText' || p === 'length' || (counted(p) ? +p < names().length : !p.startsWith('--') && known_prop(p)))); },
    ownKeys() { return fields(names().length); }, getOwnPropertyDescriptor(t, p) { return ownField(t, p, this.get(t, p)); },
  });
};
const props = new Map();
const known_prop = p => { let v = props.get(p); if (v === undefined) props.set(p, v = p.startsWith('--') || !!H(SUPPORTS, kebab(p))); return v; };

// What it says is always asked anew, so one object per element does.
const computed = (el, pseudo) => pseudo ? looks(el, pseudo) : el._looks ??= looks(el);
const looks = (el, pseudo) => {
  const base = Object.create(Styles.prototype), at = !pseudo ? 0 : /before/.test(pseudo) ? 1 : 2;
  const get = p => { if (at) return R(COMPUTED, el._id, p, at);
    const sort = sortOf(p); if (sort) { const laid = sort === 2 ? since(true, el, p) : since(false); let c = el._css; if (!c || c.at !== sheets) c = el._css = { at: sheets, m: new Map(), boxes: -1, b: null }; let m = c.m; if (laid) { if (c.boxes !== boxes) { c.boxes = boxes; c.b = new Map(); } m = c.b; } let v = m.get(p); if (v === undefined) m.set(p, v = R(COMPUTED, el._id, p, 0)); return v; }
    let c = el._read; if (!c || c.at !== world) c = el._read = { at: world, m: new Map() }; let v = c.m.get(p); if (v === undefined) c.m.set(p, v = R(COMPUTED, el._id, p, 0)); return v; };
  let list, listAt = -1; const names = () => { if (listAt !== world) { listAt = world; const own = R(COMPUTED, el._id, '', at); list = !el.isConnected ? [] : own ? listing()[0].concat(own.split(' ')) : listing()[0]; } return list; };
  def(base, { getPropertyValue: p => get(kebab(String(p))), getPropertyPriority: () => '', item: i => names()[i] ?? '' });
  return new Proxy(base, {
    get(t, p) { if (typeof p !== 'string' || p in t) return t[p]; if (p === 'length') return names().length; if (counted(p)) return names()[p]; if (p === 'cssText') return ''; if (!known_prop(p)) return undefined; return get(kebab(p)); },
    has(t, p) { return p in t || (typeof p === 'string' && (p === 'cssText' || p === 'length' || (counted(p) ? +p < names().length : !p.startsWith('--') && known_prop(p)))); }, set() { return true; },
    ownKeys() { return fields(names().length); }, getOwnPropertyDescriptor(t, p) { return ownField(t, p, this.get(t, p)); },
  });
};

class ClassList {
  constructor(el) { this._el = el; }
  _get() { return (this._el.getAttribute('class') || '').split(/\s+/).filter(Boolean); }
  _set(a) { this._el.setAttribute('class', a.join(' ')); }
  add(...c) { const a = this._get(); let n = 0; for (const x of c) if (!a.includes(x)) { a.push(x); n++; } if (n) this._set(a); }
  remove(...c) { const a = this._get(), b = a.filter(x => !c.includes(x)); if (b.length !== a.length) this._set(b); }
  toggle(c, on) { const has = this.contains(c), want = on === undefined ? !has : !!on; if (want !== has) want ? this.add(c) : this.remove(c); return want; }
  contains(c) { return this._get().includes(c); }
  replace(a, b) { const l = this._get(), i = l.indexOf(a); if (i < 0) return false; l[i] = b; this._set(l); return true; }
  item(i) { return this._get()[i] ?? null; } get length() { return this._get().length; } get value() { return this._get().join(' '); } set value(v) { this._el.setAttribute('class', v); }
  forEach(f) { this._get().forEach(f); } toString() { return this.value; } [Symbol.iterator]() { return this._get()[Symbol.iterator](); }
}
class DOMRect { constructor(x = 0, y = 0, w = 0, h = 0) { this.x = x; this.y = y; this.width = w; this.height = h; } get left() { return Math.min(this.x, this.x + this.width); } get top() { return Math.min(this.y, this.y + this.height); } get right() { return Math.max(this.x, this.x + this.width); } get bottom() { return Math.max(this.y, this.y + this.height); }
  toJSON() { const { x, y, width, height, left, top, right, bottom } = this; return { x, y, width, height, left, top, right, bottom }; } static fromRect(r) { return new DOMRect(r.x, r.y, r.width, r.height); } }

class Element extends Node {
  get tagName() { return this._svg ? this._tag : this._tag.toUpperCase(); }
  get nodeName() { return this.tagName; }
  get localName() { return this._tag; }
  get namespaceURI() { return this._svg ? SVGNS : XHTML; }
  getAttribute(n) { n = this._svg ? String(n) : String(n).toLowerCase(); if (n === 'style') { let v = this._text; if (v === undefined) v = this._text = R(ATTR, this._id, n); return v; } const m = this._at ??= new Map(); let v = m.get(n); if (v === undefined) m.set(n, v = R(ATTR, this._id, n)); return v; }
  setAttribute(n, v) { n = this._svg ? String(n) : String(n).toLowerCase(); if (n === 'style') this._known?.clear(); if (this._minded) doubt(this, n); const heed = minders.size || this._watch, was = heed ? this.getAttribute(n) : null; v = String(v); if (!heed && n !== 'src' && n !== 'href' && this._at?.get(n) === v) return; H(SETATTR, this._id, n, v); if (n !== 'style' && v.length < 60) (this._at ??= new Map()).set(n, v); if (heed) attrChanged(this, n, was, String(v)); if (n === 'src' || n === 'href') loads(this); if (this._tag === 'iframe' && (n === 'src' || n === 'srcdoc')) reframe(this); }
  setAttributeNS(ns, n, v) { this.setAttribute(n, v); } getAttributeNS(ns, n) { return this.getAttribute(n); } hasAttributeNS(ns, n) { return this.hasAttribute(n); } removeAttributeNS(ns, n) { this.removeAttribute(n); }
  removeAttribute(n) { if (n === 'style') this._known?.clear(); n = this._svg ? String(n) : String(n).toLowerCase(); if (this._minded) doubt(this, n); const was = minders.size || this._watch ? this.getAttribute(n) : null; H(DROPATTR, this._id, n); if (was !== null) attrChanged(this, n, was, null); if (this._tag === 'iframe' && (n === 'src' || n === 'srcdoc')) reframe(this); }
  hasAttribute(n) { return this.getAttribute(n) !== null; }
  toggleAttribute(n, on) { const want = on === undefined ? !this.hasAttribute(n) : !!on; want ? this.hasAttribute(n) || this.setAttribute(n, '') : this.removeAttribute(n); return want; }
  getAttributeNames() { const s = H(ATTRS, this._id); return s ? s.split('\u0001') : []; }
  hasAttributes() { return this.getAttributeNames().length > 0; }
  get attributes() { const a = this.getAttributeNames().map(name => ({ name, localName: name, nodeName: name, value: this.getAttribute(name) })); a.getNamedItem = n => a.find(x => x.name === n) || null; return a; }
  get id() { return this.getAttribute('id') || ''; } set id(v) { this.setAttribute('id', v); }
  get className() { return this._svg ? { baseVal: this.getAttribute('class') || '', animVal: this.getAttribute('class') || '' } : this.getAttribute('class') || ''; } set className(v) { this.setAttribute('class', v); }
  get classList() { return this._classes || (this._classes = new ClassList(this)); }
  get style() { return styleOf(this); } set style(v) { styleOf(this).cssText = v; }
  get dataset() {
    const el = this;
    return this._data || (this._data = new Proxy({}, {
      get: (t, p) => typeof p === 'string' ? el.getAttribute('data-' + kebab(p)) ?? undefined : undefined, set: (t, p, v) => { el.setAttribute('data-' + kebab(p), v); return true; }, has: (t, p) => typeof p === 'string' && el.hasAttribute('data-' + kebab(p)),
      deleteProperty: (t, p) => { el.removeAttribute('data-' + kebab(p)); return true; }, ownKeys: () => el.getAttributeNames().filter(n => n.startsWith('data-')).map(n => camel(n.slice(5))), getOwnPropertyDescriptor: (t, p) => ({ value: el.getAttribute('data-' + kebab(p)), enumerable: true, configurable: true, writable: true }),
    }));
  }
  get innerHTML() { return H(HTML, this._id); } set innerHTML(v) { const was = minders.size || made.size ? this.childNodes : null; H(SETHTML, this._id, v = String(v ?? '')); if (/<(animate|set)/.test(v)) smilOn = true; if (was) { mutated(this, 'childList', { removedNodes: was, addedNodes: this.childNodes }); for (const x of was) left(x); for (const x of this.childNodes) joined(x); } for (const c of this.querySelectorAll('img[src],image,iframe')) c._tag === 'iframe' ? reframe(c) : loads(c); }
  get outerHTML() { return H(OUTER, this._id); } set outerHTML(v) { this.insertAdjacentHTML('beforebegin', v); this.remove(); }
  insertAdjacentHTML(where, html) { if (/<(animate|set)/.test(html)) smilOn = true; const f = wrap(H(PARSE, String(html), this._svg ? 1 : 0)); this.insertAdjacentElement(where, f); }
  insertAdjacentElement(where, e) { switch (String(where).toLowerCase()) { case 'beforebegin': this.parentNode.insertBefore(e, this); break; case 'afterbegin': this.insertBefore(e, this.firstChild); break; case 'beforeend': this.appendChild(e); break; default: this.parentNode.insertBefore(e, this.nextSibling); } return e; }
  insertAdjacentText(where, s) { this.insertAdjacentElement(where, document.createTextNode(s)); }
  matches(s) { return !!pick(this, String(s), 2); }
  closest(s) { let e = this; while (e && e.nodeType === 1) { if (e.matches(s)) return e; e = e.parentElement; } return null; }
  get nextElementSibling() { let n = this.nextSibling; while (n && n.nodeType !== 1) n = n.nextSibling; return n; }
  get previousElementSibling() { let n = this.previousSibling; while (n && n.nodeType !== 1) n = n.previousSibling; return n; }
  getBoundingClientRect() { if (stood.size) tellStands(); let k = this._rect; if (!k || k.at !== world) k = this._rect = { at: world, r: R(RECT, this._id) }; const r = k.r; return new DOMRect(r[0], r[1], r[2], r[3]); }
  getClientRects() { const r = this.getBoundingClientRect(); return r.width || r.height ? [r] : []; }
  _size(i) { since(true); let s = this._sizes; if (!s || s.at !== boxes) s = this._sizes = { at: boxes, v: R(SIZES, this._id) }; return s.v[i]; }
  get clientLeft() { return this._size(8); } get clientTop() { return this._size(9); }
  get clientWidth() { return this._size(4); } get clientHeight() { return this._size(5); }
  get scrollWidth() { return this._size(6); } get scrollHeight() { return this._size(7); }
  _scroll(x, y) { if (H(SCROLLTO, this._id, +x || 0, +y || 0)) queueMicrotask(() => this.dispatchEvent(new Event('scroll'))); }
  get scrollLeft() { return H(SCROLLAT, this._id)[0]; } set scrollLeft(v) { this._scroll(v, this.scrollTop); } get scrollTop() { return H(SCROLLAT, this._id)[1]; } set scrollTop(v) { this._scroll(this.scrollLeft, v); }
  scrollTo(x, y) { if (x && typeof x === 'object') this._scroll(x.left ?? this.scrollLeft, x.top ?? this.scrollTop); else if (y !== undefined) this._scroll(x, y); } scroll(x, y) { this.scrollTo(x, y); }
  scrollBy(x, y) { const o = x && typeof x === 'object' ? x : { left: x, top: y }; this._scroll(this.scrollLeft + (o.left || 0), this.scrollTop + (o.top || 0)); }
  scrollIntoView() {} focus() {} blur() {} click() { this.dispatchEvent(new Event('click', { bubbles: true })); }
  getAnimations(o) { return playing(this, o?.subtree); }
  animate(frames, o) { return animate(this, frames, o); }
  attachShadow(o = {}) { if (this._root) throw new DOMException('Shadow root cannot be created on a host which already hosts a shadow tree.', 'NotSupportedError'); return hang(this, o); } get shadowRoot() { return this._root?.mode === 'open' ? this._root : null; } get slot() { return this.getAttribute('slot') || ''; } set slot(v) { this.setAttribute('slot', v); }
  setPointerCapture() {} releasePointerCapture() {}
  get innerText() { return shownText(this); } set innerText(v) { v = v === null ? '' : String(v); if (!/[\r\n]/.test(v)) { this.textContent = v; return; } this.textContent = ''; v.split(/\r\n?|\n/).forEach((t, i) => { if (i) this.appendChild(document.createElement('br')); if (t) this.appendChild(document.createTextNode(t)); }); }
  checkVisibility() { return standing(this); }
}
// Is it in the page, and nothing around it in `display: none`?
const standing = el => { if (!el.isConnected) return false; for (let e = el; e; e = e.parentElement) if (getComputedStyle(e).display === 'none') return false; return true; };
// The text of an element as it stands on the screen: spaces run together, blocks on lines of their own, letters in the case they show, and nothing of what is hidden. One without a box says all it holds.
const BLOCKS = /^(block|flex|grid|table|list-item|flow-root|table-caption|-webkit-box)$/;
const shownText = el => {
  if (!standing(el)) return el.textContent;
  let out = '', gap = false, lines = 0;
  const say = t => { if (!t) return; if (lines) { if (out) out += '\n'.repeat(lines); lines = 0; gap = false; } else if (gap) { if (out && !out.endsWith('\n')) out += ' '; gap = false; } out += t; };
  const part = n => { gap = false; lines = Math.max(lines, n); };
  const walk = (n, s) => {
    for (const k of n.childNodes) {
      if (k.nodeType === 3) {
        if (s.visibility !== 'visible') continue; let t = k.data; const how = s.textTransform, keep = s.whiteSpaceCollapse;
        if (how === 'uppercase') t = t.toUpperCase(); else if (how === 'lowercase') t = t.toLowerCase(); else if (how === 'capitalize') t = t.replace(/(^|[^\p{L}\p{N}'\u2019])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
        if (keep === 'preserve' || keep === 'break-spaces') { say(t); continue; }
        if (keep === 'preserve-breaks') { t.split(/[ \t]*\n[ \t]*/).forEach((x, i) => { if (i) { gap = false; say('\n'); } x.split(/[ \t]+/).forEach((w, j) => { if (j) gap = true; say(w); }); }); continue; }
        t.split(/[ \t\n\r\f]+/).forEach((w, i) => { if (i) gap = true; say(w); });
      } else if (k.nodeType === 1) {
        if (k._tag === 'br') { if (s.visibility === 'visible') { gap = false; say('\n'); } continue; }
        const c = getComputedStyle(k), d = c.display; if (d === 'none') continue; const seen = c.visibility === 'visible', alone = seen && BLOCKS.test(d) ? k._tag === 'p' ? 2 : 1 : 0;
        if (alone) part(alone); walk(k, c); if (alone) part(alone);
        const more = seen && (d === 'table-cell' || d === 'table-row') ? k.nextElementSibling : null; if (more) { gap = false; say(d === 'table-cell' ? '\t' : '\n'); }
      }
    }
  };
  walk(el, getComputedStyle(el)); return out;
};
// Custom elements: classes by name, and the element a constructor is to become.
const made = new Map(), madeOf = new Map(), promised = new Map(); let becoming = null;
const upgrade = el => { const C = made.get(el._tag); if (!C || el._made || el._svg) return; el._made = true; const had = becoming; becoming = el; run(() => { new C(); }); becoming = had; if (el._watch) { for (const n of el.getAttributeNames()) attrChanged(el, n, null, el.getAttribute(n)); } };
const heedful = (el, C) => { const w = C.observedAttributes; if (w && C.prototype.attributeChangedCallback) el._watch = new Set([...w].map(String)); };
const attrChanged = (el, n, was, now) => { mutated(el, 'attributes', { attributeName: n, oldValue: was }); if (el._watch?.has(n)) run(() => el.attributeChangedCallback(n, was, now, null)); };
const each = (n, f) => { if (n.nodeType === 1) f(n); if (n.nodeType === 1 || n.nodeType === 11) for (const x of n.querySelectorAll('*')) f(x); };
const joined = n => { if (made.size && n.isConnected) each(n, x => { if (!made.has(x._tag)) return; upgrade(x); if (!x._in) { x._in = true; if (x.connectedCallback) run(() => x.connectedCallback()); } }); };
const left = n => { if (made.size) each(n, x => { if (x._in && !x.isConnected) { x._in = false; if (x.disconnectedCallback) run(() => x.disconnectedCallback()); } }); };
const customElements = {
  define(name, C) { name = String(name); if (!/^[a-z][^A-Z\s]*-[^A-Z\s]*$/.test(name)) throw new DOMException(`Failed to execute 'define' on 'CustomElementRegistry': "${name}" is not a valid custom element name`, 'SyntaxError'); if (made.has(name)) throw new DOMException(`Failed to execute 'define' on 'CustomElementRegistry': the name "${name}" has already been used with this registry`, 'NotSupportedError'); made.set(name, C); madeOf.set(C, name); for (const el of document.querySelectorAll(name)) joined(el); promised.get(name)?.done(C); },
  get: n => made.get(n), getName: C => madeOf.get(C) ?? null, upgrade: n => each(n, upgrade), whenDefined(n) { if (made.has(n)) return Promise.resolve(made.get(n)); let p = promised.get(n); if (!p) { p = {}; p.wait = new Promise(r => { p.done = r; }); promised.set(n, p); } return p.wait; },
};
class HTMLElement extends Element {
  constructor() { super(); const C = new.target; if (becoming) { const el = becoming; becoming = null; Object.setPrototypeOf(el, C.prototype); heedful(el, C); return el; } const name = madeOf.get(C); if (!name) throw new TypeError('Illegal constructor'); const el = wrap(H(MAKE, name, 0)); el._made = true; Object.setPrototypeOf(el, C.prototype); heedful(el, C); return el; }
  get offsetLeft() { return this._size(0); } get offsetTop() { return this._size(1); } get offsetWidth() { return this._size(2); } get offsetHeight() { return this._size(3); }
  get offsetParent() { const p = H(SIZES, this._id)?.[10]; return p >= 0 ? wrap(p) : null; }
}
class SVGElement extends Element { get ownerSVGElement() { let p = this.parentElement; while (p && p._svg) { if (p._tag === 'svg') return p; p = p.parentElement; } return null; } get viewportElement() { return this.ownerSVGElement; }
  get href() { const v = this.getAttribute('href') ?? this.getAttribute('xlink:href') ?? ''; return { baseVal: v, animVal: v }; } }
const matrix = m => new DOMMatrix(m);
class SVGGraphicsElement extends SVGElement {
  getBBox() { const r = R(BBOX, this._id); return new DOMRect(r[0], r[1], r[2], r[3]); }
  getCTM() { return matrix(H(CTM, this._id, 0)); } getScreenCTM() { return matrix(H(CTM, this._id, 1)); }
  get transform() { const s = this.getAttribute('transform') || '', el = this; return { baseVal: { numberOfItems: s ? 1 : 0, consolidate: () => s ? { matrix: matrix(H(CTM, el._id, 2)) } : null, length: s ? 1 : 0 } }; }
}
const lengths = ['x', 'y', 'width', 'height', 'cx', 'cy', 'r', 'rx', 'ry', 'x1', 'y1', 'x2', 'y2'];
for (const k of lengths) Object.defineProperty(SVGGraphicsElement.prototype, k, { get() { const v = parseFloat(this.getAttribute(k)) || 0; return { baseVal: { value: v, valueAsString: String(v) }, animVal: { value: v } }; }, configurable: true });
class SVGGeometryElement extends SVGGraphicsElement { getTotalLength() { return H(LENGTH, this._id); } getPointAtLength(l) { const p = H(POINT, this._id, +l || 0); return new DOMPoint(p[0], p[1]); } isPointInFill(p) { return !!H(HITSVG, this._id, p.x, p.y, 0); } isPointInStroke(p) { return !!H(HITSVG, this._id, p.x, p.y, 1); } }
class SVGPathElement extends SVGGeometryElement {}
class SVGTextContentElement extends SVGGraphicsElement {
  // For each letter: where its baseline starts, how far it goes, the height over and under it, its turn, the number of its run, and where it starts and ends in that.
  _letters(i) { const v = H(LETTERS, this._id) || [], l = []; for (let k = 0; k + 8 < v.length; k += 9) l.push(v.slice(k, k + 9)); if (i !== undefined && !(i >= 0 && i < l.length)) throw new DOMException('No such letter', 'IndexSizeError'); return i === undefined ? l : l[i]; }
  _long(l) { const m = new Map(); for (const x of l) { const at = m.get(x[6]); if (at) { at[0] = Math.min(at[0], x[7]); at[1] = Math.max(at[1], x[8]); } else m.set(x[6], [x[7], x[8]]); } let s = 0; for (const [a, z] of m.values()) s += z - a; return s; }
  getNumberOfChars() { return this._letters().length; } getComputedTextLength() { return this._long(this._letters()); } getSubStringLength(i, n) { this._letters(i); return this._long(this._letters().slice(i, i + n)); }
  getStartPositionOfChar(i) { const x = this._letters(i); return new DOMPoint(x[0], x[1]); } getEndPositionOfChar(i) { const x = this._letters(i), a = x[5] * Math.PI / 180; return new DOMPoint(x[0] + x[2] * Math.cos(a), x[1] + x[2] * Math.sin(a)); }
  getExtentOfChar(i) { const x = this._letters(i), a = x[5] * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), p = [[0, -x[3]], [x[2], -x[3]], [0, x[4]], [x[2], x[4]]].map(([u, v]) => [x[0] + c * u - s * v, x[1] + s * u + c * v]), l = Math.min(...p.map(q => q[0])), t = Math.min(...p.map(q => q[1])); return new DOMRect(l, t, Math.max(...p.map(q => q[0])) - l, Math.max(...p.map(q => q[1])) - t); } getRotationOfChar(i) { return this._letters(i)[5]; }
  getCharNumAtPosition(p) { return this._letters().findLastIndex(x => { const a = x[5] * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), u = p.x - x[0], v = p.y - x[1], h = c * u + s * v, w = c * v - s * u; return h >= Math.min(0, x[2]) && h < Math.max(0, x[2]) && w >= -x[3] && w < x[4]; }); } get textLength() { return { baseVal: { value: this.getComputedTextLength() } }; }
}
class SVGSVGElement extends SVGGraphicsElement { createSVGPoint() { return new DOMPoint(); } createSVGMatrix() { return new DOMMatrix(); } createSVGRect() { return new DOMRect(); } getElementById(id) { return this.querySelector('#' + CSS.escape(id)); }
  get viewBox() { const v = (this.getAttribute('viewBox') || '0 0 0 0').split(/[\s,]+/).map(Number); return { baseVal: { x: v[0], y: v[1], width: v[2], height: v[3] } }; } }

class DOMPoint { constructor(x = 0, y = 0, z = 0, w = 1) { this.x = x; this.y = y; this.z = z; this.w = w; } matrixTransform(m) { return new DOMPoint(m.a * this.x + m.c * this.y + m.e, m.b * this.x + m.d * this.y + m.f); } }
class DOMMatrix {
  constructor(m) {
    this._m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    if (typeof m === 'string') { const v = m.match(/-?[\d.]+(?:e[-+]?\d+)?/gi)?.map(Number) || []; m = /3d/.test(m) ? v.slice(1) : v; }
    if (m && m.length === 6) { [this.a, this.b, this.c, this.d, this.e, this.f] = m; } else if (m && m.length === 16) this._m = Array.from(m, Number);
  }
  get is2D() { const m = this._m; return !(m[2] || m[3] || m[6] || m[7] || m[8] || m[9] || m[14]) && m[10] === 1 && m[15] === 1; } get isIdentity() { return this._m.every((v, i) => v === (i % 5 ? 0 : 1)); }
  multiply(o) { const a = this._m, b = o._m || new DOMMatrix([o.a, o.b, o.c, o.d, o.e, o.f])._m, r = new DOMMatrix(); for (let c = 0; c < 4; c++) for (let w = 0; w < 4; w++) r._m[c * 4 + w] = a[w] * b[c * 4] + a[4 + w] * b[c * 4 + 1] + a[8 + w] * b[c * 4 + 2] + a[12 + w] * b[c * 4 + 3]; return r; }
  multiplySelf(o) { this._m = this.multiply(o)._m; return this; } preMultiplySelf(o) { this._m = o.multiply(this)._m; return this; }
  translate(x = 0, y = 0, z = 0) { const m = new DOMMatrix(); m._m[12] = x; m._m[13] = y; m._m[14] = z; return this.multiply(m); } translateSelf(x, y, z) { this._m = this.translate(x, y, z)._m; return this; }
  scale(x = 1, y = x, z = 1) { const m = new DOMMatrix(); m._m[0] = x; m._m[5] = y; m._m[10] = z; return this.multiply(m); } scaleSelf(x, y, z) { this._m = this.scale(x, y, z)._m; return this; }
  rotate(d = 0) { const r = d * Math.PI / 180; return this.multiply(new DOMMatrix([Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0])); } rotateSelf(d) { this._m = this.rotate(d)._m; return this; }
  inverse() { const { a, b, c, d, e, f } = this, k = a * d - b * c; if (!k) return new DOMMatrix([NaN, NaN, NaN, NaN, NaN, NaN]); return new DOMMatrix([d / k, -b / k, -c / k, a / k, (c * f - d * e) / k, (b * e - a * f) / k]); } invertSelf() { this._m = this.inverse()._m; return this; }
  transformPoint(p) { const m = this._m, { x = 0, y = 0, z = 0, w = 1 } = p; return new DOMPoint(m[0] * x + m[4] * y + m[8] * z + m[12] * w, m[1] * x + m[5] * y + m[9] * z + m[13] * w, m[2] * x + m[6] * y + m[10] * z + m[14] * w, m[3] * x + m[7] * y + m[11] * z + m[15] * w); }
  toFloat64Array() { return new Float64Array(this._m); } toFloat32Array() { return new Float32Array(this._m); }
  toString() { return this.is2D ? `matrix(${[this.a, this.b, this.c, this.d, this.e, this.f].join(', ')})` : `matrix3d(${this._m.join(', ')})`; }
}
'a b c d e f'.split(' ').forEach((k, i) => Object.defineProperty(DOMMatrix.prototype, k, { get() { return this._m[[0, 1, 4, 5, 12, 13][i]]; }, set(v) { this._m[[0, 1, 4, 5, 12, 13][i]] = v; } }));
for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) Object.defineProperty(DOMMatrix.prototype, `m${c + 1}${r + 1}`, { get() { return this._m[c * 4 + r]; }, set(v) { this._m[c * 4 + r] = v; } });
class DOMException extends Error { constructor(m, n) { super(m); this.name = n || 'Error'; } }

// Pictures, video and scripts
const MEDIA = ['loadstart', 'durationchange', 'loadedmetadata', 'loadeddata', 'progress', 'canplay', 'canplaythrough'];
// Tells an element that its file has arrived, or that there is none.
const arrived = el => {
  const say = t => el.dispatchEvent(new Event(t)), tag = el._tag; el._done = true;
  if (tag === 'img' || tag === 'image') say(H(PICTURE, el._id) ? 'load' : 'error');
  else if (tag === 'link') say(/\bstylesheet\b/i.test(el.rel) && H(READ, el.getAttribute('href') || '') === null ? 'error' : 'load');
  else if (tag === 'video' || tag === 'audio') { if (R(FILE, 'file', el.src || el.querySelector('source')?.getAttribute('src') || '') === 1) MEDIA.forEach(say); else say('error'); }
  else say('load');
};
const listens = el => { const m = heard.get(el); return (el._tag === 'video' || el._tag === 'audio' ? ['error', ...MEDIA] : ['load', 'error']).some(t => el['on' + t] || m?.get(t)?.length || el.hasAttribute('on' + t)); };
const loads = el => {
  if (el._tag === 'img' || el._tag === 'image') { const ok = !!H(PICTURE, el._id); el._done = false; later(() => { el._done = true; el.dispatchEvent(new Event(ok ? 'load' : 'error')); }, 0, false, []); }
  else if (el._tag === 'video' || el._tag === 'audio') { el._done = false; later(() => { if (listens(el)) arrived(el); }, 0, false, []); }
};
const grown = n => { if (n.nodeType !== 1) return; if (n._tag === 'script') launch(n); else if (n._tag === 'iframe') reframe(n); else for (const s of n.querySelectorAll('script,iframe')) s._tag === 'iframe' ? reframe(s) : launch(s); if (n._tag === 'link') later(() => arrived(n), 0, false, []); };
// HyperFrames keeps GSAP from turning a 2D move into a 3D one.
let flattened = null;
const flat = () => { const g = G.gsap; if (g && g !== flattened) { flattened = g; g.config?.({ force3D: false }); G.__seek?.stamp(g); } };
const launch = s => {
  if (s._ran || !s.isConnected) return; const type = s.getAttribute('type') || '';
  if (type && !/javascript|module|^$/.test(type)) return;
  s._ran = true; nameElements(); flat();
  const src = s.getAttribute('src'), inner = s._inner || [];
  const code = src ? H(READ, src) : s.textContent;
  if (code === null) { H(LOG, 'script not found: ' + src); later(() => s.dispatchEvent(new Event('error')), 0, false, []); return; }
  document.currentScript = type === 'module' ? null : s;
  const well = run(() => { if (type === 'module') moduleRun(code, src && modUrl(src)); else classic(code, src || 'inline'); return true; });
  // The scripts of inner compositions are part of this one, so they never start after a mistake in it.
  if (well) for (const h of inner) { nameElements(); innerRun(h); }
  document.currentScript = null;
  if (src) later(() => s.dispatchEvent(new Event('load')), 0, false, []);
};
// ES modules, rewritten to plain functions: exports become getters on one object, imports read from it.
const mods = new Map();
// Bare names like 'three' come from the page's import maps, a name that ends in a slash for everything below it.
const mapped = u => {
  if (/^(\.{0,2}\/|[a-z]+:)/.test(u)) return u;
  for (const s of document.querySelectorAll('script[type="importmap"]')) { const m = JSON.parse(s.textContent).imports || {}, k = Object.keys(m).filter(k => k === u || (k.endsWith('/') && u.startsWith(k))).sort((a, b) => b.length - a.length)[0]; if (k) return new URL(m[k] + u.slice(k.length), document.baseURI).href; }
  return u;
};
const modUrl = (u, from) => { u = mapped(u); return /^(file|data|blob|https?):/.test(u) ? u : new URL(u, from || document.baseURI).href; };
// Walks code outside strings, comments, templates and regular expressions, and calls at(i, depth) at every word start.
const walk = (s, at) => {
  let depth = 0, last = '', i = 0; const n = s.length, ticks = [];
  const tick = () => { while (i < n) { const c = s[i]; if (c === '\\') i += 2; else if (c === '`') { i++; last = '`'; return; } else if (c === '$' && s[i + 1] === '{') { i += 2; ticks.push(depth++); last = '{'; return; } else i++; } };
  while (i < n) {
    const c = s[i];
    if (c === '/' && s[i + 1] === '/') { i = s.indexOf('\n', i); if (i < 0) return; continue; }
    if (c === '/' && s[i + 1] === '*') { i = s.indexOf('*/', i) + 2; if (i < 2) return; continue; }
    if (c === '"' || c === "'") { i++; while (i < n && s[i] !== c) i += s[i] === '\\' ? 2 : 1; i++; last = '"'; continue; }
    if (c === '`') { i++; tick(); continue; }
    if (c === '/' && (last === '' || /[(,=:[!&|?{};+\-*%~^<>]/.test(last) || last === 'kw')) { i++; let set = false; while (i < n && (set || s[i] !== '/')) { if (s[i] === '\\') i++; else if (s[i] === '[') set = true; else if (s[i] === ']') set = false; i++; } i++; while (/[a-z]/.test(s[i] || '')) i++; last = 'r'; continue; }
    if (/[A-Za-z_$]/.test(c)) { let e = i + 1; while (e < n && /[\w$]/.test(s[e])) e++; const w = s.slice(i, e), to = last === '.' ? undefined : at(w, i, depth); last = /^(return|typeof|case|in|of|delete|void|throw|new|else|do|await|yield)$/.test(w) ? 'kw' : 'a'; i = to === undefined ? e : to; continue; }
    if (/\d/.test(c)) { while (i < n && /[\w.]/.test(s[i])) i++; last = '1'; continue; }
    if (c === '{') depth++; else if (c === '}') { depth--; if (ticks.length && ticks[ticks.length - 1] === depth) { ticks.pop(); i++; tick(); continue; } }
    if (!/\s/.test(c)) last = c; i++;
  }
};
const names = t => t.split(',').map(x => x.trim()).filter(Boolean).map(x => { const m = x.split(/\s+as\s+/).map(y => y.trim().replace(/^["']|["']$/g, '')); return [m[0], m[1] || m[0]]; });
const rewrite = s => {
  const cuts = [], deps = [], binds = [], pauses = []; let tail = '', head = '';
  const dep = u => { deps.push(u); return `__d[${deps.length - 1}]`; };
  const match = (re, i) => { re.lastIndex = i; return re.exec(s); };
  walk(s, (w, i, depth) => {
    let m; if (w === 'await') pauses.push([i, i + 5, /\bfor\s*$/.test(s.slice(Math.max(0, i - 9), i)) ? w : 'await 0?0:']);
    if (w === 'import') {
      if (match(/import\s*\(/y, i)) { cuts.push([i, i + 6, '__import']); return; }
      if (match(/import\s*\.\s*meta/y, i)) { m = match(/import\s*\.\s*meta/y, i); cuts.push([i, i + m[0].length, '__meta']); return i + m[0].length; }
      if (depth) return;
      if (m = match(/import\s*["']([^"']+)["'](?:\s*with\s*\{[^}]*\})?\s*;?/y, i)) { dep(m[1]); cuts.push([i, i + m[0].length, '']); return i + m[0].length; }
      if (m = match(/import\s*([\w$]+)?\s*,?\s*(?:\*\s*as\s+([\w$]+)|\{([^}]*)\})?\s*from\s*["']([^"']+)["'](?:\s*with\s*\{[^}]*\})?\s*;?/y, i)) {
        dep(m[4]); const d = deps.length - 1; if (m[1]) binds.push([m[1], d, 'default']); if (m[2]) binds.push([m[2], d, null]); if (m[3]) for (const [a, b] of names(m[3])) binds.push([b, d, a]);
        cuts.push([i, i + m[0].length, '']); return i + m[0].length;
      }
    }
    if (w === 'export' && !depth) {
      if (m = match(/export\s+default\s+(async\s+function\s*\*?|function\s*\*?|class)\s*([\w$]+)/y, i)) { cuts.push([i, i + m[0].length - m[0].replace(/^export\s+default\s+/, '').length, '']); tail += `__e('default',()=>${m[2]});`; return i + m[0].length; }
      if (m = match(/export\s+default\s+/y, i)) { cuts.push([i, i + m[0].length, 'const __default=']); tail += "__e('default',()=>__default);"; return i + m[0].length; }
      if (m = match(/export\s*\*\s*(?:as\s+([\w$]+)\s*)?from\s*["']([^"']+)["']\s*;?/y, i)) { const d = dep(m[2]); head += m[1] ? `__e('${m[1]}',()=>${d});` : `for(const k in ${d})if(k!=='default')__e(k,()=>${d}[k]);`; cuts.push([i, i + m[0].length, '']); return i + m[0].length; }
      if (m = match(/export\s*\{([^}]*)\}\s*(?:from\s*["']([^"']+)["'])?\s*;?/y, i)) { const d = m[2] && dep(m[2]); for (const [a, b] of names(m[1])) head += `__e('${b}',()=>${d ? `${d}[${JSON.stringify(a)}]` : a});`; cuts.push([i, i + m[0].length, '']); return i + m[0].length; }
      if (m = match(/export\s+(async\s+function\s*\*?|function\s*\*?|class)\s*([\w$]+)/y, i)) { cuts.push([i, i + 6, '']); head += `__e('${m[2]}',()=>${m[2]});`; return i + m[0].length; }
      if (m = match(/export\s+(const|let|var)\s+/y, i)) { cuts.push([i, i + 6, '']); const from = i + m[0].length; for (const v of declared(s.slice(from))) head += `__e('${v}',()=>${v});`; return from; }
    }
  });
  const cut = l => { const out = []; let k = 0; for (const [a, b, t] of l) { out.push(s.slice(k, a), t); k = b; } return out.join('') + s.slice(k); };
  // An `await` outside every function makes the whole module wait. Read as a plain function it is a mistake.
  return { code: head + cut(cuts) + '\n;' + tail, deps, binds, wait: pauses.length > 0 && !isCode('"use strict";' + cut([...cuts, ...pauses].sort((a, b) => a[0] - b[0]))) };
};
const isCode = js => { try { __run(`(function(){${js}\n})`, 'look'); return true; } catch { return false; } };
// Names in a `const a = 1, b = 2` list, or in one flat pattern.
const declared = s => {
  const pat = /^\s*[[{]([^\]}]*)[\]}]\s*=/.exec(s); if (pat) return pat[1].split(',').map(x => x.split(':').pop().split('=')[0].replace('...', '').trim()).filter(Boolean);
  const out = [/^[\w$]+/.exec(s)[0]]; let deep = 0, q = '';
  for (let i = out[0].length; i < s.length; i++) { const c = s[i]; if (q) { if (c === '\\') i++; else if (c === q) q = ''; continue; } if (c === '"' || c === "'" || c === '`') { q = c; continue; } if ('([{'.includes(c)) deep++; else if (')]}'.includes(c)) { if (!deep) break; deep--; } else if (deep) continue; else if (c === ';') break; else if (c === ',') { const m = /^,\s*([\w$]+)/.exec(s.slice(i, i + 200)); if (m) out.push(m[1]); } else if (c === '\n' && /^\s*(export|const|let|var|function|class|import|\/\/|if|for|return)\b/.test(s.slice(i, i + 80))) break; }
  return out;
};
// Reads a module and everything it imports. `turn` is its place in the order of discovery, by which circles are found.
const readModule = (url, text) => {
  let m = mods.get(url); if (m) return m;
  const code = text ?? H(READ, url); if (code === null) throw new TypeError(`Failed to fetch dynamically imported module: ${url}`);
  m = { url, out: Object.create(null), deps: [], state: 0 }; mods.set(url, m); Object.defineProperty(m.out, Symbol.toStringTag, { value: 'Module' });
  if (/\.json($|\?)/.test(url)) { m.out.default = JSON.parse(code); m.state = 3; return m; }
  const r = rewrite(code); m.r = r; m.deps = r.deps.map(u => readModule(modUrl(u, url)));
  return m;
};
// Runs a module after its imports, at once when none of them waits for something. In a circle an import may be read before it is made, so there names are looked up at every use.
const runModule = (m, run1 = __run) => {
  if (m.state) { if (m.bad) throw m.bad; return m.state === 1 ? null : m.wait; } m.state = 1;
  const waits = [], circle = m.deps.some(d => d.state === 1); for (const d of m.deps) { const w = runModule(d, run1); if (w) waits.push(w); }
  const { r, url } = m, add = (k, get) => { if (!(k in m.out)) Object.defineProperty(m.out, k, { enumerable: true, configurable: true, get }); }, load = u => importNow(modUrl(String(u), url), run1), d = m.deps.map(x => x.out);
  const live = {}; if (circle) for (const [a, i, b] of r.binds) Object.defineProperty(live, a, { get: () => b === null ? d[i] : d[i][b], enumerable: true });
  const body = `return (${r.wait ? 'async ' : ''}function(){"use strict";${circle ? '' : r.binds.map(([a, i, b]) => `const ${a}=__d[${i}]${b === null ? '' : `[${JSON.stringify(b)}]`};`).join('')}${r.code}\n}).call(undefined)`;
  const f = run1(`(function(__d,__e,__import,__meta,__live){${circle ? `with(__live){${body}}` : body}})`, url);
  const go = () => f(d, add, load, { url, resolve: u => modUrl(String(u), url) }, live);
  delete m.r;
  try { if (waits.length || r.wait) m.wait = Promise.all(waits).then(go).then(() => { m.wait = null; }); else go(); } catch (e) { m.bad = e; throw e; } finally { m.state = 2; }
  return m.wait;
};
const importNow = async (u, run1) => { const m = readModule(u); await runModule(m, run1); return m.out; };
G.__import = u => importNow(modUrl(String(u)));
const moduleRun = (code, url) => { const w = runModule(readModule(url || document.baseURI + '#' + mods.size, code)); w?.catch(e => { G.__errors.push(String(e)); H(LOG, 'script error: ' + show([e])); }); };
// A classic script. Only import() needs rewriting there.
const classic = (code, name) => { if (/\bimport\s*\(/.test(code)) { const c = []; walk(code, (w, i) => { if (w === 'import' && /^import\s*\(/.test(code.slice(i, i + 20))) c.push(i); }); for (const i of c.reverse()) code = code.slice(0, i) + '__import' + code.slice(i + 6); } return __run(code, name); };
class HTMLImageElement extends HTMLElement {
  get currentSrc() { return this.src; }
  get naturalWidth() { return Math.round(H(PICTURE, this._id)?.[0] || 0); } get naturalHeight() { return Math.round(H(PICTURE, this._id)?.[1] || 0); } get complete() { return true; }
  // Where it stands in the page, the room its picture takes there. Else what the page says, or the picture.
  _side(n, natural, a, b) {
    if (!this.isConnected || !this.getClientRects().length) { const v = parseInt(this.getAttribute(n), 10); return v >= 0 ? v : natural; }
    const s = getComputedStyle(this), px = k => parseFloat(s.getPropertyValue(k)) || 0; return Math.round(px(n) - (s.boxSizing === 'border-box' ? px('padding-' + a) + px('padding-' + b) + px(`border-${a}-width`) + px(`border-${b}-width`) : 0));
  }
  get width() { return this._side('width', this.naturalWidth, 'left', 'right'); } get height() { return this._side('height', this.naturalHeight, 'top', 'bottom'); }
  decode() { return Promise.resolve(); }
  // An SVG file has no pixels of its own. WebGL gets it stretched to the size of the element, on a canvas that is kept until one of them changes, and nothing from a file without a size of its own.
  _drawing() {
    const [w, h, open] = sizeOf(this); if (!open) return this; if (open === 3) return null; const { src, width, height } = this, was = this._drawn; if (was && was.src === src && was.width === width && was.height === height) return was.canvas;
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height; if (width && height) canvas.getContext('2d').drawImage(this, 0, 0, Math.round(w), Math.round(h), 0, 0, width, height); this._drawn = { src, width, height, canvas }; return canvas;
  }
}
class HTMLMediaElement extends HTMLElement {
  get currentSrc() { return this.src; } get currentTime() { return this._now || 0; } set currentTime(v) { this._now = +v || 0; } get duration() { return (this._tag === 'video' && H(FILM, this._id, 0, 0, -1)) || +this.getAttribute('data-duration') || 0; } get paused() { return true; } get ended() { return false; }
  get readyState() { return 4; } get networkState() { return 1; } get volume() { return this._volume ?? 1; } set volume(v) { this._volume = v; }
  play() { return Promise.resolve(); } pause() {} load() {} canPlayType() { return 'probably'; }
}
class HTMLVideoElement extends HTMLMediaElement { get videoWidth() { return H(PICTURE, this._id)?.[0] || 0; } get videoHeight() { return H(PICTURE, this._id)?.[1] || 0; }}
class HTMLAudioElement extends HTMLMediaElement {}
class HTMLScriptElement extends HTMLElement { get text() { return this.textContent; } set text(v) { this.textContent = v; } }
class HTMLLinkElement extends HTMLElement { get relList() { const l = this.rel.split(/\s+/).filter(Boolean); l.contains = x => l.includes(x); l.supports = x => /^(stylesheet|preload|modulepreload|icon)$/.test(x); return l; } get href() { const h = this.getAttribute('href'); return h ? new URL(h, document.baseURI).href : ''; } }
// The rules of a sheet, as Chrome 158 gives them to a script. A rule is its text: a head, and in braces declarations of its own and more rules. Once one of these has come, the declarations after it count as a rule too.
const cutRules = t => { const out = []; let deep = 0, from = 0, q = ''; t = String(t).replace(/\/\*[\s\S]*?\*\//g, ''); for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '\\') i++; else if (c === q) q = ''; continue; } if (c === '"' || c === "'") q = c; else if (c === '{') deep++; else if ((c === '}' && --deep <= 0) || (c === ';' && !deep)) { const x = t.slice(from, i + 1).trim(); if (x) out.push(x); from = i + 1; deep = 0; } } const x = t.slice(from).trim(); if (x) out.push(x + '}'.repeat(deep)); return out; };
const isRule = t => t.endsWith('}') || t[0] === '@';
class CSSRuleList extends Array { static get [Symbol.species]() { return Array; } item(i) { return this[i] ?? null; } }
const listed = a => Object.setPrototypeOf(a, CSSRuleList.prototype);
class CSSRule {
  get cssText() { return this._t; } get parentRule() { return this._up || null; } get _head() { return this._t.split(/[{;]/, 1)[0].trim(); } get _said() { return this._head.replace(/^@[\w-]+/, '').trim(); }
  get _inside() { return this._in ??= cutRules(this._t.slice(this._t.indexOf('{') + 1, this._t.lastIndexOf('}'))); }
  // The declarations of its own, and the rules in it.
  get _parts() { const l = this._inside, i = l.findIndex(isRule); return i < 0 ? [l, []] : [l.slice(0, i), l.slice(i)]; }
  _holds(l, kind = ruleKind) { return this._kids ??= listed(l.reduce((o, x) => { if (o.length && !isRule(x) && !isRule(o.at(-1))) o[o.length - 1] += ' ' + x; else o.push(x); return o; }, []).map(x => Object.assign(ruleOf(x, this.parentStyleSheet, null, kind(x)), { _up: this }))); }
  _put(t) { this._t = t; this._in = undefined; this._write?.(t); }
}
class StyledRule extends CSSRule {
  get _own() { return this._parts[0].join(' '); } _say(css) { this._put(`${this._head}{${[css, ...this._parts[1]].join('\n')}}`); }
  get style() {
    if (this._style) return this._style; const e = document.createElement('i'); e.setAttribute('style', this._own);
    const back = () => this._say(e.getAttribute('style') || '');
    return this._style = new Proxy(e.style, { get: (o, k) => { const v = o[k]; return typeof v !== 'function' ? v : k === 'setProperty' || k === 'removeProperty' ? (...a) => { const r = v.apply(o, a); back(); return r; } : v.bind(o); }, set: (o, k, v) => { o[k] = v; back(); return true; } });
  }
}
class CSSNestedDeclarations extends StyledRule { get _own() { return this._t; } _say(css) { this._put(css); } }
class CSSStyleRule extends StyledRule { get selectorText() { return this._head; } set selectorText(v) { this._put(`${v}${this._t.slice(this._t.indexOf('{'))}`); } get cssRules() { return this._holds(this._parts[1]); } }
class CSSGroupingRule extends CSSRule { get cssRules() { return this._holds(this._inside); } }
class CSSConditionRule extends CSSGroupingRule { get conditionText() { return this._said; } }
class CSSMediaRule extends CSSConditionRule { get media() { return { mediaText: this._said, toString: () => this._said }; } } class CSSSupportsRule extends CSSConditionRule {} class CSSContainerRule extends CSSConditionRule {}
class CSSLayerBlockRule extends CSSGroupingRule { get name() { return this._said; } } class CSSScopeRule extends CSSGroupingRule {} class CSSStartingStyleRule extends CSSGroupingRule {}
class CSSLayerStatementRule extends CSSRule { get nameList() { return this._said.split(/\s*,\s*/); } }
class CSSKeyframeRule extends StyledRule { get keyText() { return this._head.replace(/\bfrom\b/gi, '0%').replace(/\bto\b/gi, '100%'); } }
class CSSKeyframesRule extends CSSRule { get name() { return this._said; } get cssRules() { return this._holds(this._inside.filter(isRule), () => [CSSKeyframeRule, 8]); } }
class CSSFontFaceRule extends StyledRule {} class CSSPageRule extends StyledRule {} class CSSPropertyRule extends CSSRule { get name() { return this._said; } } class CSSNamespaceRule extends CSSRule {}
class CSSImportRule extends CSSRule {
  get href() { return /^@import\s+(?:url\(\s*)?["']?([^"')\s;]+)/i.exec(this._t)?.[1] ?? ''; }
  get styleSheet() { if (this._sheet === undefined) { const t = H(READ, this.href); this._sheet = t === null ? null : new CSSStyleSheet(); if (this._sheet) this._sheet._list = cutRules(t); } return this._sheet; }
}
const RULES = { media: [CSSMediaRule, 4], supports: [CSSSupportsRule, 12], layer: [CSSLayerBlockRule, 0], container: [CSSContainerRule, 0], scope: [CSSScopeRule, 0], 'starting-style': [CSSStartingStyleRule, 0], keyframes: [CSSKeyframesRule, 7], '-webkit-keyframes': [CSSKeyframesRule, 7], 'font-face': [CSSFontFaceRule, 5], page: [CSSPageRule, 6], property: [CSSPropertyRule, 0], import: [CSSImportRule, 3], namespace: [CSSNamespaceRule, 10] };
const ruleKind = t => { const at = /^@([\w-]+)/.exec(t); return !at ? isRule(t) ? [CSSStyleRule, 1] : [CSSNestedDeclarations, 0] : at[1] === 'layer' && !t.includes('{') ? [CSSLayerStatementRule, 0] : RULES[at[1].toLowerCase()] || [CSSRule, 0]; };
const ruleOf = (t, sheet, write, [C, type] = ruleKind(t)) => Object.assign(new C(), { _t: t, _write: write, type, parentStyleSheet: sheet });
class StyleSheet { get type() { return 'text/css'; } get href() { return null; } get title() { return null; } get ownerRule() { return null; } }
class StyleSheetList extends CSSRuleList {}
// A sheet is its text, cut into rules. A change is written back to the <style> elements and shadow trees that use it.
class CSSStyleSheet extends StyleSheet {
  constructor() { super(); this._list = []; this._turn = 0; this._users_ = new Set(); }
  get _text() { return this._list.join('\n'); }
  _tell() { this._turn++; for (const u of this._users_) u._sheetIs(this); }
  replaceSync(t) { this._list = cutRules(t); this._tell(); } replace(t) { this.replaceSync(t); return Promise.resolve(this); }
  get cssRules() { if (!this._rules || this._rules._from !== this._turn) { const from = this._turn; this._rules = Object.assign(listed(this._list.map((t, i) => ruleOf(t, this, x => { this._list[i] = x; this._tell(); this._rules._from = this._turn; }))), { _from: from }); } return this._rules; } get rules() { return this.cssRules; }
  get disabled() { return !!this._off; } set disabled(v) { v = !!v; if (v === !!this._off) return; this._off = v; if (this.ownerNode) { if (v) this.ownerNode.setAttribute('kilat-off', ''); else this.ownerNode.removeAttribute('kilat-off'); } else this._tell(); }
  insertRule(t, i = 0) { if (i > this._list.length) throw new DOMException('The index provided is larger than the maximum index.', 'IndexSizeError'); this._list.splice(i, 0, ...cutRules(t)); this._tell(); return i; }
  deleteRule(i) { if (i >= this._list.length) throw new DOMException('The index provided is larger than the maximum index.', 'IndexSizeError'); this._list.splice(i, 1); this._tell(); } addRule(a, b) { this.insertRule(`${a}{${b}}`, this._list.length); return -1; }
}
class HTMLStyleElement extends HTMLElement { get sheet() { if (this._sheet && this._seen === shape) return this._sheet; const t = this.textContent; this._seen = shape; if (this._sheet && this._was === t) return this._sheet; const s = this._sheet = new CSSStyleSheet(); s._list = cutRules(t); s.ownerNode = this; s._users_.add(this); this._was = t; return s; } _sheetIs(s) { this.textContent = s._text; this._was = this.textContent; } }
class HTMLTemplateElement extends HTMLElement { get content() { if (!this._content) { this._content = document.createDocumentFragment(); for (const c of this.childNodes) this._content.appendChild(c); } return this._content; } }
// What a script writes into a control goes to an attribute of its own, where the engine finds it.
class HTMLInputElement extends HTMLElement { get value() { return this.getAttribute('kilat-value') ?? this.getAttribute('value') ?? (this.type === 'checkbox' || this.type === 'radio' ? 'on' : ''); } set value(v) { this.setAttribute('kilat-value', v === null ? '' : String(v)); } get valueAsNumber() { return parseFloat(this.value); } set valueAsNumber(v) { this.value = v; }
  get type() { return (this.getAttribute('type') || 'text').toLowerCase(); } select() {} setSelectionRange() {} }
class HTMLTextAreaElement extends HTMLElement { get value() { return this.getAttribute('kilat-value') ?? this.textContent; } set value(v) { this.setAttribute('kilat-value', v === null ? '' : String(v)); } get type() { return 'textarea'; } select() {} setSelectionRange() {} }
class HTMLOptionElement extends HTMLElement { get value() { return this.getAttribute('value') ?? this.textContent.trim(); } get text() { return this.textContent.trim(); } set text(v) { this.textContent = v; } }
class HTMLSelectElement extends HTMLElement { get options() { return [...this.querySelectorAll('option')]; } get selectedIndex() { const o = this.options, i = o.findLastIndex(x => x.selected); return i < 0 && o.length ? 0 : i; } set selectedIndex(i) { this.options.forEach((x, k) => { x.selected = k === i; }); }
  get value() { return this.options[this.selectedIndex]?.value ?? ''; } set value(v) { this.selectedIndex = this.options.findIndex(x => x.value === String(v)); } get type() { return 'select-one'; } get length() { return this.options.length; } add(o, to = null) { this.insertBefore(o, typeof to === 'number' ? this.options[to] ?? null : to); } }
class HTMLOutputElement extends HTMLElement { get value() { return this.textContent; } set value(v) { this.textContent = v; } }
// The numbers of a bar never leave its ends.
const real = (el, n, none) => { const v = parseFloat(el.getAttribute(n)); return v - v === 0 ? v : none; }, between = (a, v, b) => Math.max(a, Math.min(v, b));
class HTMLProgressElement extends HTMLElement { get max() { const v = real(this, 'max', 1); return v > 0 ? v : 1; } get value() { return between(0, real(this, 'value', 0), this.max); } get position() { return this.hasAttribute('value') ? this.value / this.max : -1; } }
class HTMLMeterElement extends HTMLElement { get min() { return real(this, 'min', 0); } get max() { return Math.max(this.min, real(this, 'max', 1)); } get value() { return between(this.min, real(this, 'value', 0), this.max); } get low() { return between(this.min, real(this, 'low', this.min), this.max); } get high() { return between(this.low, real(this, 'high', this.max), this.max); } get optimum() { return between(this.min, real(this, 'optimum', (this.min + this.max) / 2), this.max); } }
class HTMLAnchorElement extends HTMLElement { get href() { return this.getAttribute('href') || ''; } }
// Rows and cells. The rows of a table go from its heads over its bodies to its feet.
const partsIn = (el, ...tags) => items([...el.children].filter(c => tags.includes(c._tag)));
const putInto = (to, all, tag, at) => { if (at < -1 || at > all.length) throw new DOMException(`The index provided (${at}) is outside the range [-1, ${all.length}].`, 'IndexSizeError'); const el = document.createElement(tag), next = all[at]; if (next) next.before(el); else (all.at(-1)?.parentElement ?? to).append(el); return el; };
const dropFrom = (all, at) => { if (at < -1 || at >= all.length) throw new DOMException(`The index provided (${at}) is outside the range [-1, ${all.length}).`, 'IndexSizeError'); all.at(at)?.remove(); };
class HTMLTableElement extends HTMLElement {
  get caption() { return partsIn(this, 'caption')[0] ?? null; } get tHead() { return partsIn(this, 'thead')[0] ?? null; } get tFoot() { return partsIn(this, 'tfoot')[0] ?? null; } get tBodies() { return partsIn(this, 'tbody'); }
  get rows() { return items([['thead'], ['tbody', 'tr'], ['tfoot']].flatMap(t => partsIn(this, ...t).flatMap(c => c._tag === 'tr' ? [c] : c.rows))); }
  insertRow(at = -1) { const all = this.rows; return putInto(all.length ? this : this.tBodies.at(-1) ?? this.createTBody(), all, 'tr', at); } deleteRow(at) { dropFrom(this.rows, at); }
  _part(tag, before) { let el = partsIn(this, tag)[0]; if (!el) this.insertBefore(el = document.createElement(tag), before()); return el; }
  createCaption() { return this._part('caption', () => this.firstChild); } createTHead() { return this._part('thead', () => [...this.children].find(c => !/^(caption|colgroup)$/.test(c._tag)) ?? null); } createTFoot() { return this._part('tfoot', () => null); }
  createTBody() { const el = document.createElement('tbody'), last = this.tBodies.at(-1); if (last) last.after(el); else this.append(el); return el; }
  deleteCaption() { this.caption?.remove(); } deleteTHead() { this.tHead?.remove(); } deleteTFoot() { this.tFoot?.remove(); }
}
class HTMLTableSectionElement extends HTMLElement { get rows() { return partsIn(this, 'tr'); } insertRow(at = -1) { return putInto(this, this.rows, 'tr', at); } deleteRow(at) { dropFrom(this.rows, at); } }
class HTMLTableRowElement extends HTMLElement { get cells() { return partsIn(this, 'td', 'th'); } insertCell(at = -1) { return putInto(this, this.cells, 'td', at); } deleteCell(at) { dropFrom(this.cells, at); } get rowIndex() { return this.closest('table')?.rows.indexOf(this) ?? -1; } get sectionRowIndex() { return this.parentElement?.rows?.indexOf(this) ?? -1; } }
class HTMLTableCellElement extends HTMLElement { get cellIndex() { return this.parentElement?.cells?.indexOf(this) ?? -1; } }

// Canvas: drawing calls are written into one list of numbers and handed over when something needs the pixels.
const OPS = { save: 1, restore: 2, setTransform: 3, begin: 4, move: 5, line: 6, quad: 7, cubic: 8, arc: 9, ellipse: 10, rect: 11, close: 12, fill: 13, stroke: 14, clip: 15, fillRect: 16, strokeRect: 17, clearRect: 18, fillText: 19, strokeText: 20, image: 21,
  style: 22, width: 23, cap: 24, join: 25, miter: 26, dash: 27, dashAt: 28, alpha: 29, blend: 30, shadow: 31, font: 32, align: 33, baseline: 34, smooth: 35, filter: 36, path: 37, arcTo: 38, roundRect: 39, spacing: 40, svgPath: 41, addPath: 42, words: 43, kerning: 44, wipeBlack: 46, blackBehind: 47, print: 48, deep: 49 };
const BLENDS = 'source-over multiply screen overlay darken lighten color-dodge color-burn hard-light soft-light difference exclusion hue saturation color luminosity lighter copy destination-in destination-out destination-over destination-atop source-in source-out source-atop xor'.split(' ');
class CanvasGradient { constructor(k, a) { this.k = k; this.a = a; this.stops = []; } addColorStop(o, c) { if (!(o >= 0 && o <= 1)) throw new DOMException('The provided value is outside the range (0.0, 1.0).', 'IndexSizeError'); this.stops.push([o, String(c)]); } }
// DOMMatrix2DInit: omitted components take identity values, and the two spellings must agree.
function matrix2DInit(a) {
  if (a != null && typeof a !== 'object' && typeof a !== 'function') throw new TypeError('Expected a 2D matrix.');
  const keys = ['a', 'b', 'c', 'd', 'e', 'f', 'm11', 'm12', 'm21', 'm22', 'm41', 'm42'];
  const v = keys.map(k => { const x = a?.[k]; return x === undefined ? undefined : +x; });
  return [1, 0, 0, 1, 0, 0].map((d, i) => {
    const x = v[i], y = v[i + 6];
    if (x !== undefined && y !== undefined && x !== y && !(Number.isNaN(x) && Number.isNaN(y))) throw new TypeError('Conflicting matrix components.');
    return y ?? x ?? d;
  });
}
class CanvasPattern {
  constructor(i, r) { this.i = i; this.r = r; this.m = [1, 0, 0, 1, 0, 0]; }
  setTransform(m) { const v = matrix2DInit(m); if (v.every(Number.isFinite)) this.m = v; }
}
// A call with a number that is not finite does nothing.
function put(n, a) { const at = n.length; for (let i = 0; i < a.length; i++) { const v = +a[i]; if (v - v !== 0) { n.length = at; return; } n[at + i] = v; } }
const pathCalls = {
  moveTo(x, y) { this._p(5, x, y); }, lineTo(x, y) { this._p(6, x, y); }, quadraticCurveTo(a, b, x, y) { this._p(7, a, b, x, y); }, bezierCurveTo(a, b, c, d, x, y) { this._p(8, a, b, c, d, x, y); },
  arc(x, y, r, a, b, ccw) { if (r < 0) throw new DOMException('The radius provided is negative.', 'IndexSizeError'); this._p(9, x, y, r, a, b, ccw ? 1 : 0); }, ellipse(x, y, rx, ry, t, a, b, ccw) { this._p(10, x, y, rx, ry, t, a, b, ccw ? 1 : 0); }, rect(x, y, w, h) { this._p(11, x, y, w, h); }, closePath() { this._p(12); },
  arcTo(a, b, c, d, r) { this._p(38, a, b, c, d, r); },
  roundRect(x, y, w, h, r = 0) {
    x = +x; y = +y; w = +w; h = +h; if (![x, y, w, h].every(Number.isFinite)) return;
    const v = (Array.isArray(r) || (typeof r === 'object' && r?.[Symbol.iterator]) ? [...r] : [r]).map(q => typeof q === 'object' && q ? [+q.x || 0, +q.y || 0] : [+q, +q]);
    if (!v.length || v.length > 4) throw new RangeError(`${v.length} radii provided. Between one and four radii are necessary.`); if (v.some(q => q[0] < 0 || q[1] < 0)) throw new RangeError('Radius value is negative.'); if (v.some(q => !q.every(Number.isFinite))) return;
    let [a, b, c, d] = v.length === 1 ? [v[0], v[0], v[0], v[0]] : v.length === 2 ? [v[0], v[1], v[0], v[1]] : v.length === 3 ? [v[0], v[1], v[2], v[1]] : v;
    if (w < 0) { x += w; w = -w; [a, b, c, d] = [b, a, d, c]; } if (h < 0) { y += h; h = -h; [a, b, c, d] = [d, c, b, a]; }
    if ([a, b, c, d].every(q => q[0] === q[1])) { this._p(39, x, y, w, h, a[0], b[0], c[0], d[0]); return; }
    const k = Math.min(1, w / (a[0] + b[0]), w / (c[0] + d[0]), h / (a[1] + d[1]), h / (b[1] + c[1])), q = Math.PI / 2; [a, b, c, d] = [a, b, c, d].map(z => [z[0] * k, z[1] * k]);
    this.moveTo(x + a[0], y); this.lineTo(x + w - b[0], y); this.ellipse(x + w - b[0], y + b[1], b[0], b[1], 0, -q, 0); this.lineTo(x + w, y + h - c[1]); this.ellipse(x + w - c[0], y + h - c[1], c[0], c[1], 0, 0, q); this.lineTo(x + d[0], y + h); this.ellipse(x + d[0], y + h - d[1], d[0], d[1], 0, q, 2 * q); this.lineTo(x, y + a[1]); this.ellipse(x + a[0], y + a[1], a[0], a[1], 0, 2 * q, 3 * q); this.closePath(); this.moveTo(x, y);
  },
};
class Path2D { constructor(p) { this.n = []; this.s = []; if (typeof p === 'string') { this.n.push(OPS.svgPath, 0); this.s.push(p); } else if (p) { this.n = p.n.slice(); this.s = p.s.slice(); } } _p() { put(this.n, arguments); } addPath(p, m) { const base = this.s.length; this.n.push(OPS.addPath, m ? m.a : 1, m ? m.b : 0, m ? m.c : 0, m ? m.d : 1, m ? m.e : 0, m ? m.f : 0, p.n.length); let i = 0; for (const v of p.n) this.n.push(v); if (p.s.length) { this.s.push(...p.s); } } }
Object.assign(Path2D.prototype, pathCalls);
const START = () => ({ m: [1, 0, 0, 1, 0, 0], fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', miterLimit: 10, dash: [], lineDashOffset: 0, globalAlpha: 1, globalCompositeOperation: 'source-over', shadowColor: 'rgba(0, 0, 0, 0)', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0, font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic', imageSmoothingEnabled: true, imageSmoothingQuality: 'low', filter: 'none', letterSpacing: '0px', wordSpacing: '0px', direction: 'ltr', fontKerning: 'auto', fontStretch: 'normal', fontVariantCaps: 'normal', textRendering: 'auto' });
const GAP = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(px|r?em|ex|ch|cap|ic|r?lh|[dsl]?v(?:[whib]|min|max)|cq(?:[whib]|min|max)|pt|pc|in|cm|mm|q)$/i;
// Skia turns by a quarter exactly: what is all but nothing in a sine counts as nothing.
const evened = v => Math.abs(v) <= 1 / 65536 ? 0 : v;
class CanvasRenderingContext2D {
  constructor(c, deep) { this.canvas = c; this._deep = deep; this._reset(); }
  _reset() { this._n = []; this._s = []; this._at = new Map(); this._st = START(); this._stack = []; this._n.push(0); if (this._deep) this._n.push(OPS.deep); }
  _p() { put(this._n, arguments); }
  // The same word is handed over once.
  _str(s) { s = String(s); let k = this._at.get(s); if (k === undefined) { this._at.set(s, k = this._s.length); this._s.push(s); } return k; }
  _flush() { if (this._n.length) { this._before(); R(DRAW, this.canvas._id, new Float64Array(this._n), this._s.join('\u0001')); this._n = []; this._s = []; this._at = new Map(); this._prints = false; if (this._from) { for (const c of this._from) c._users?.delete(this); this._from = null; } } }
  _before() { const u = this.canvas._users; if (u) { this.canvas._users = null; for (const c of u) if (c !== this) c._flush(); } }
  // Waiting calls that show another canvas must run before that canvas changes.
  _uses(i) { if (i._ctx) { (i._users ||= new Set()).add(this); (this._from ||= new Set()).add(i); } }
  _ink(v) { if (typeof v === 'object' && v) return v; v = String(v); const c = v.charCodeAt(0); if ((c === 35 && (v.length === 7 || v.length === 4)) || ((c === 114 || c === 104) && v.charCodeAt(v.length - 1) === 41)) return v; if (/currentcolor/i.test(v)) v = v.replace(/currentcolor/gi, this.canvas.isConnected ? getComputedStyle(this.canvas).color : '#000000'); return inkName(v) === null ? null : v; }
  _paint(kind, v) {
    if (v instanceof CanvasGradient) { this._n.push(22, kind, 1 + v.k, ...v.a, v.stops.length); for (const [o, c] of v.stops) this._n.push(o, this._str(c)); }
    else if (v instanceof CanvasPattern) { sync(v.i); this._uses(v.i); this._n.push(22, kind, 4, v.i._id, v.r, ...v.m); this._st[kind ? 'strokePatternMatrix' : 'fillPatternMatrix'] = v.m; }
    else this._n.push(22, kind, 0, this._str(v));
  }
  // A pattern already assigned to a paint can be moved before the next draw, even across save and restore.
  _pattern(kind) {
    const v = this._st[kind ? 'strokeStyle' : 'fillStyle'];
    if (v instanceof CanvasPattern && v.m !== this._st[kind ? 'strokePatternMatrix' : 'fillPatternMatrix']) this._paint(kind, v);
  }
  save() { this._stack.push({ ...this._st, m: this._st.m.slice(), dash: this._st.dash.slice() }); this._p(1); }
  restore() { const s = this._stack.pop(); if (s) { this._st = s; this._p(2); } }
  reset() { this._n = []; this._s = []; this._at = new Map(); this._st = START(); this._stack = []; this._n.push(0); this.clearRect(0, 0, this.canvas.width, this.canvas.height); }
  _m(m) { for (const v of m) if (v - v !== 0) return; this._st.m = m; this._p(3, ...m); }
  getTransform() { return new DOMMatrix(this._st.m); }
  setTransform(a, b, c, d, e, f) {
    if (arguments.length >= 6) { this._m([a, b, c, d, e, f].map(x => +x)); return; }
    if (arguments.length > 1) throw new TypeError('Expected a 2D matrix or six numbers.');
    this._m(matrix2DInit(a));
  }
  resetTransform() { this._m([1, 0, 0, 1, 0, 0]); }
  transform(a, b, c, d, e, f) { const m = this._st.m; this._m([m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]); }
  translate(x, y) { this.transform(1, 0, 0, 1, x, y); } scale(x, y) { this.transform(x, 0, 0, y, 0, 0); } rotate(r) { const c = evened(Math.cos(r)), s = evened(Math.sin(r)); this.transform(c, s, -s, c, 0, 0); }
  beginPath() { this._p(4); }
  _with(op, a, b) { if (op === 13 || op === 14) this._pattern(op === 14 ? 1 : 0); let p = a instanceof Path2D ? a : null, rule = p ? b : a; if (p) { const base = this._s.length; this._n.push(37, p.n.length, base); for (const v of p.n) this._n.push(v); this._s.push(...p.s); } this._n.push(op, rule === 'evenodd' ? 1 : 0, p ? 1 : 0); }
  fill(a, b) { this._with(13, a, b); } stroke(p) { this._with(14, p); } clip(a, b) { this._with(15, a, b); }
  fillRect(x, y, w, h) { this._pattern(0); this._p(16, x, y, w, h); } strokeRect(x, y, w, h) { this._pattern(1); this._p(17, x, y, w, h); } clearRect(x, y, w, h) { this._p(18, x, y, w, h); }
  fillText(s, x, y, w) { this._pattern(0); this._p(19, this._str(String(s).replace(/[\t\n\f\r]/g, ' ')), x, y, w === undefined ? -1 : w); } strokeText(s, x, y, w) { this._pattern(1); this._p(20, this._str(String(s).replace(/[\t\n\f\r]/g, ' ')), x, y, w === undefined ? -1 : w); }
  _al(a) { return this._st.direction !== 'rtl' ? a : a === 'start' ? 'right' : a === 'end' ? 'left' : a; }
  // How wide a gap between letters or words is. The font of the canvas gives all sizes of letters, and what would go by the page counts for nothing.
  _gap(v) {
    const m = GAP.exec(v), em = +(/([\d.]+)px/.exec(this._st.font)?.[1] ?? 10); if (!m) return 0;
    // Letters are measured in whole pixels, so large ones say more.
    const of = (s, k) => R(MEASURE, this._st.font.replace(/[\d.]+px/, '2048px'), s, 0, 'left', 'alphabetic', 0, 1, 1)[k] * em / 2048;
    switch (m[2].toLowerCase()) { case 'px': return +m[1]; case 'em': case 'rem': case 'ic': return m[1] * em; case 'ex': return m[1] * of('x', 3); case 'cap': return m[1] * of('H', 3); case 'ch': return m[1] * of('0', 0);
      case 'pt': return m[1] * 4 / 3; case 'pc': return m[1] * 16; case 'in': return m[1] * 96; case 'cm': return m[1] * 96 / 2.54; case 'mm': return m[1] * 96 / 25.4; case 'q': return m[1] * 96 / 101.6; }
    return 0;
  }
  measureText(s) { const r = R(MEASURE, this._st.font, String(s), this._gap(this._st.letterSpacing), this._al(this._st.textAlign), this._st.textBaseline, this._gap(this._st.wordSpacing), this._st.fontKerning === 'none' ? 0 : 1, this._st.textRendering === 'geometricPrecision' ? 0 : 1); return { width: r[0], actualBoundingBoxLeft: r[1], actualBoundingBoxRight: r[2], actualBoundingBoxAscent: r[3], actualBoundingBoxDescent: r[4], fontBoundingBoxAscent: r[5], fontBoundingBoxDescent: r[6], alphabeticBaseline: 0 - r[7], hangingBaseline: (r[5] + r[7]) * .8 - r[7], ideographicBaseline: 0 - r[6] }; }
  drawImage(i, ...a) { if (i && i._bitmap) i = i._bitmap; if (i._ctx?._bare) return; sync(i); const [w, h] = sizeOf(i, this.canvas); let v; if (a.length === 2) v = [0, 0, w, h, a[0], a[1], w, h]; else if (a.length === 4) v = [0, 0, w, h, ...a]; else { v = a.map(Number); for (const k of [0, 1, 4, 5]) if (v[k + 2] < 0) { v[k] += v[k + 2]; v[k + 2] = -v[k + 2]; } } if (!w || !h) return; if (v.length === 8 && a.length === 4) for (const k of [4, 5]) if (v[k + 2] < 0) { v[k] += v[k + 2]; v[k + 2] = -v[k + 2]; } 
    // What a source rectangle takes from beyond the picture is not there, and the target shrinks by the same share.
    for (const k of [0, 1]) { const n = v[k + 2], all = k ? h : w, a = Math.max(0, v[k]), b = Math.min(all, v[k] + n); if (n === 0 || b <= a) return; if (b - a === n) continue; const by = v[k + 6] / n; v[k + 4] += (a - v[k]) * by; v[k + 6] = (b - a) * by; v[k] = a; v[k + 2] = b - a; }
    if (i._id === this.canvas._id) this._flush(); else this._uses(i); this._p(21, i._id, ...v); }
  createLinearGradient(...a) { return new CanvasGradient(0, a.map(Number)); } createRadialGradient(...a) { return new CanvasGradient(1, a.map(Number)); } createConicGradient(...a) { return new CanvasGradient(2, a.map(Number)); }
  createPattern(i, r) { return new CanvasPattern(i._bitmap || i, ['repeat', 'repeat-x', 'repeat-y', 'no-repeat'].indexOf(r || 'repeat')); }
  setLineDash(a) { let d = Array.from(a, Number); if (d.length % 2) d = d.concat(d); this._st.dash = d; this._p(27, d.length, ...d); } getLineDash() { return this._st.dash.slice(); }
  createImageData(w, h) { if (typeof w === 'object') return new ImageData(w.width, w.height); return new ImageData(w, h); }
  getImageData(x, y, w, h) { this._flush(); return new ImageData(new Uint8ClampedArray(H(PIXELS, this.canvas._id, x, y, w, h)), w, h); }
  putImageData(d, x, y, dx = 0, dy = 0, dw = d.width, dh = d.height) { if (dw < 0) { dx += dw; dw = -dw; } if (dh < 0) { dy += dh; dh = -dh; } this._before(); this._flush(); H(PUTPIXELS, this.canvas._id, new Uint8Array(d.data.buffer, d.data.byteOffset, d.data.byteLength), d.width, d.height, x, y, dx, dy, dw, dh); }
  _hit(a, line) { const p = a[0] instanceof Path2D ? a.shift() : null, x = +a[0], y = +a[1]; if (x - x !== 0 || y - y !== 0) return false; this._flush(); return !!H(HIT, this.canvas._id, new Float64Array(p ? p.n : 0), p ? p.s.join('\u0001') : '', x, y, a[2] === 'evenodd' ? 1 : 0, line); }
  isPointInPath(...a) { return this._hit(a, 0); } isPointInStroke(...a) { return this._hit(a, 1); } getContextAttributes() { return { alpha: true, colorSpace: 'srgb', colorType: this._deep ? 'float16' : 'unorm8', desynchronized: false, toneMapping: { mode: 'standard' }, willReadFrequently: false }; } drawFocusIfNeeded() {} isContextLost() { return false; }
}
// A canvas without see-through places starts black, is wiped to black, and stays solid under all that is drawn. As a picture for another canvas it is nothing until something was drawn.
const THINS = new Set(['copy', 'source-in', 'source-out', 'destination-in', 'destination-out', 'destination-atop', 'xor']);
class SolidContext2D extends CanvasRenderingContext2D {
  _reset() { super._reset(); this._bare = true; this._n.push(OPS.wipeBlack, 0, 0, this.canvas.width, this.canvas.height); } reset() { this._reset(); }
  clearRect(x, y, w, h) { this._bare = false; this._p(OPS.wipeBlack, x, y, w, h); }
  getContextAttributes() { return { ...super.getContextAttributes(), alpha: false }; } getImageData(x, y, w, h) { return this._bare ? new ImageData(w, h) : super.getImageData(x, y, w, h); }
}
for (const k of ['fillRect', 'strokeRect', 'fill', 'stroke', 'fillText', 'strokeText', 'drawImage', 'drawElementImage', 'putImageData']) SolidContext2D.prototype[k] = function (...a) {
  CanvasRenderingContext2D.prototype[k].apply(this, a); this._bare = false;
  if (k === 'putImageData' || THINS.has(this._st.globalCompositeOperation)) this._n.push(OPS.blackBehind);
};
Object.assign(CanvasRenderingContext2D.prototype, pathCalls);
{
  // The gaps between letters and words may be measured by the font, and then they follow it.
  const GAPS = [['letterSpacing', 40], ['wordSpacing', 43]];
  const ALIGNS = ['start', 'left', 'center', 'right', 'end'];
  const caps = ['butt', 'round', 'square'], joins = ['miter', 'round', 'bevel'];
  const num = (k, op) => [k, function (v) { v = +v; if (!Number.isFinite(v)) return false; this._p(op, v); }];
  const shadow = k => [k, function (v) { v = k === 'shadowColor' ? this._ink(String(v)) : +v; if (v === null || (k !== 'shadowColor' && !Number.isFinite(v)) || (k === 'shadowBlur' && v < 0)) return false; const s = { ...this._st, [k]: v }; this._n.push(31, this._str(s.shadowColor), +s.shadowBlur, +s.shadowOffsetX, +s.shadowOffsetY); return v; }];
  const all = [
    ['fillStyle', function (v) { v = this._ink(v); if (v === null) return false; this._paint(0, v); return v; }], ['strokeStyle', function (v) { v = this._ink(v); if (v === null) return false; this._paint(1, v); return v; }],
    ['lineWidth', function (v) { v = +v; if (!(v > 0) || v === Infinity) return false; this._p(23, v); }], ['lineCap', function (v) { if (!caps.includes(v)) return false; this._p(24, caps.indexOf(v)); }], ['lineJoin', function (v) { if (!joins.includes(v)) return false; this._p(25, joins.indexOf(v)); }],
    num('miterLimit', 26), num('lineDashOffset', 28), ['globalAlpha', function (v) { v = +v; if (!(v >= 0 && v <= 1)) return false; this._p(29, v); }], ['globalCompositeOperation', function (v) { const i = BLENDS.indexOf(v); if (i < 0) return false; this._p(30, i); }],
    shadow('shadowColor'), shadow('shadowBlur'), shadow('shadowOffsetX'), shadow('shadowOffsetY'),
    ['font', function (v) { v = String(v); v = fontName(v, /(em|%|ex|ch|er)\b/i.test(v) && this.canvas.isConnected ? parseFloat(getComputedStyle(this.canvas).fontSize) : 16); if (v === null) return false; this._st.font = v; this._p(32, this._str(v)); for (const [k, op] of GAPS) if (!/(px|^\s*-?0[a-z]*)\s*$/i.test(this._st[k])) this._p(op, this._gap(this._st[k])); return false; }], ['textAlign', function (v) { const i = ALIGNS.indexOf(v); if (i < 0) return false; this._p(33, ALIGNS.indexOf(this._al(v))); }], ['textBaseline', function (v) { this._p(34, Math.max(0, ['alphabetic', 'top', 'hanging', 'middle', 'ideographic', 'bottom'].indexOf(v))); }],
    ['imageSmoothingEnabled', function (v) { this._p(35, v ? 1 : 0); }], ['imageSmoothingQuality', () => {}], ['filter', function (v) { if (!/^\s*(none|((blur|brightness|contrast|grayscale|hue-rotate|invert|opacity|saturate|sepia|drop-shadow|url)\(.*\)\s*)+)$/i.test(v)) return false; this._p(36, this._str(v)); }], ...GAPS.map(([k, op]) => [k, function (v) { const m = GAP.exec(v); if (!m) return false; this._st[k] = +m[1] + m[2].toLowerCase(); this._p(op, this._gap(v)); return false; }]), ['direction', function (v) { if (!/^(ltr|rtl|inherit)$/.test(v)) return false; this._st.direction = v; this._p(33, ALIGNS.indexOf(this._al(this._st.textAlign))); return false; }], ['fontKerning', function (v) { if (!/^(auto|normal|none)$/.test(v)) return false; this._p(44, v === 'none' ? 0 : 1); }], ['fontStretch', () => {}], ['fontVariantCaps', () => {}], ['textRendering', function (v) { if (!/^(auto|optimizeSpeed|optimizeLegibility|geometricPrecision)$/.test(v)) return false; this._p(45, v === 'geometricPrecision' ? 0 : 1); }],
  ];
  for (const [k, f] of all) Object.defineProperty(CanvasRenderingContext2D.prototype, k, { get: /Style$|^shadowColor$/.test(k) ? function () { const v = this._st[k]; return typeof v === 'string' ? inkName(v) ?? v : v; } : function () { return this._st[k]; }, set(v) { if (v === this._st[k] && typeof v !== 'object') return; const r = f.call(this, v); if (r !== false) this._st[k] = r ?? v; }, configurable: true, enumerable: true });
}
class ImageData { constructor(a, b, c) { if (typeof a === 'number') { this.width = a; this.height = b; this.data = new Uint8ClampedArray(a * b * 4); } else { this.data = a; this.width = b; this.height = c ?? a.length / 4 / b; } this.colorSpace = 'srgb'; } }
// Colors and fonts as a canvas gives them back. Null for text that is no color or font.
const inkNames = new Map(), fontNames = new Map();
const keep = (m, k, v) => { if (m.size > 4000) m.clear(); m.set(k, v); return v; };
const inkName = s => { let v = inkNames.get(s); if (v !== undefined) return v; v = /^\s*(light-dark|contrast-color)\(/i.test(s) ? null : H(COLOR, s.trim(), 1) ?? null; return keep(inkNames, s, v); };
const fontName = (s, em) => {
  const k = s + '|' + em; let v = fontNames.get(k); if (v !== undefined) return v;
  const m = /^\s*((?:[a-z-]+\s+|[1-9]\d{0,3}(?:\.\d+)?\s+)*?)((?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?(px|pt|pc|in|cm|mm|q|r?em|ex|ch|v[wh]|vmin|vmax|%)|calc\(.+?\)|(?:xx?-)?(?:small|large)|xxx-large|medium|smaller|larger)(?:\s*\/\s*[\w.%]+)?\s+([^\s].*?)\s*$/i.exec(s);
  if (!m) return keep(fontNames, k, null);
  let style = '', caps = '', weight = '', bad = false;
  for (const w of m[1].toLowerCase().split(/\s+/).filter(Boolean)) { if (w === 'normal' || /^(ultra-|extra-|semi-)?(condensed|expanded)$/.test(w)) continue; if (w === 'italic' || w === 'oblique') style = w; else if (w === 'small-caps') caps = w; else if (/^(bold|bolder|lighter|[\d.]+)$/.test(w)) weight = w === '400' ? '' : w === '700' ? 'bold' : w; else bad = true; }
  if (bad) return keep(fontNames, k, null);
  const u = (m[3] || '').toLowerCase(), n = parseFloat(m[2]), named = { 'xx-small': 9, 'x-small': 10, small: 13, medium: 16, large: 18, 'x-large': 24, 'xx-large': 32, 'xxx-large': 48, smaller: em / 1.2, larger: em * 1.2 }[m[2].toLowerCase()];
  const px = named ?? (u ? n * ({ px: 1, pt: 4 / 3, pc: 16, in: 96, cm: 96 / 2.54, mm: 96 / 25.4, q: 96 / 101.6, em, rem: 16, ex: em / 2, ch: em / 2, vw: G.innerWidth / 100, vh: G.innerHeight / 100, '%': em / 100 }[u] ?? 1) : NaN);
  return keep(fontNames, k, [style, caps, weight, px === px ? `${+px.toPrecision(6)}px` : m[2], m[4]].filter(Boolean).join(' '));
};
const sync = el => { el?._ctx?._flush?.(); };
class HTMLCanvasElement extends HTMLElement {
  get width() { const v = parseInt(this.getAttribute('width')); return Number.isFinite(v) ? v : 300; } set width(v) { H(SETATTR, this._id, 'width', String(v | 0)); this._resize(); } get height() { const v = parseInt(this.getAttribute('height')); return Number.isFinite(v) ? v : 150; } set height(v) { H(SETATTR, this._id, 'height', String(v | 0)); this._resize(); }
  _resize() { if (this._ctx?._same?.()) return; if (this._users) { const u = this._users; this._users = null; for (const c of u) c._flush(); } H(CANVAS, this._id, this.width, this.height); if (this._ctx) this._ctx._reset?.(); }
  getContext(k, attrs) {
    if (this._ctx) return this._kind === k || (this._kind === 'webgl' && k === 'experimental-webgl') ? this._ctx : null;
    if (k === '2d') {
      const type = attrs?.colorType;
      if (type !== undefined && type !== 'unorm8' && type !== 'float16') throw new TypeError(`Failed to execute 'getContext' on '${this instanceof OffscreenCanvas ? 'OffscreenCanvas' : 'HTMLCanvasElement'}': Failed to read the 'colorType' property from 'CanvasContextCreationAttributesModule': The provided value '${type}' is not a valid enum value of type CanvasPixelFormat.`);
      H(CANVAS, this._id, this.width, this.height); this._kind = k; canvases.push(this); return this._ctx = new (attrs && attrs.alpha !== undefined && !attrs.alpha ? SolidContext2D : CanvasRenderingContext2D)(this, type === 'float16');
    }
    if (/^(webgl2?|experimental-webgl)$/.test(k)) { H(CANVAS, this._id, this.width, this.height); const x = webgl().make(this, k, attrs); if (x) { this._kind = k === 'webgl2' ? k : 'webgl'; canvases.push(this); this._ctx = x; } return x; }
    if (k === 'webgpu' && G.navigator.gpu) { H(CANVAS, this._id, this.width, this.height); this._kind = k; canvases.push(this); return this._ctx = webgpu().make(this); }
    return null;
  }
  toDataURL(t) { return this.width && this.height ? 'data:image/png;base64,' + btoa(latin(pngOf(this, t))) : 'data:,'; } toBlob(f, t) { const b = new Blob([pngOf(this, t)], { type: t === 'image/jpeg' ? t : 'image/png' }); later(() => f(b), 0, false, []); } transferControlToOffscreen() { Object.setPrototypeOf(this, OffscreenCanvas.prototype); return this; }
}
const canvases = [];
// WebGL is loaded by the first page that names it.
let gl = null;
const webgl = () => { if (!gl) { gl = __run(H(WEBGL_JS), 'webgl.js')((id, ...a) => H(WEBGL, id, ...a), bareOf, elementForGL); for (const n in gl.classes) Object.defineProperty(G, n, { value: gl.classes[n], writable: true, configurable: true }); } return gl; };
for (const n of ['WebGLRenderingContext', 'WebGL2RenderingContext']) Object.defineProperty(G, n, { get: () => webgl().classes[n], set(v) { Object.defineProperty(G, n, { value: v, writable: true, configurable: true }); }, configurable: true });
// So is WebGPU, where this program has it.
let gpu = null; const GPU_NAMES = ' Adapter AdapterInfo BindGroup BindGroupLayout Buffer BufferUsage CanvasContext ColorWrite CommandBuffer CommandEncoder CompilationInfo CompilationMessage ComputePassEncoder ComputePipeline Device DeviceLostInfo Error ExternalTexture InternalError MapMode OutOfMemoryError PipelineError PipelineLayout QuerySet Queue RenderBundle RenderBundleEncoder RenderPassEncoder RenderPipeline Sampler ShaderModule ShaderStage SupportedFeatures SupportedLimits Texture TextureUsage TextureView UncapturedErrorEvent ValidationError';
const webgpu = () => gpu ??= __run(H(WEBGPU_JS), 'webgpu.js')((id, ...a) => H(WEBGPU, id, ...a), { EventTarget, Event, DOMException, ImageData, TextEncoder, bareOf, elementOf: elementForGPU, warn: m => G.console.warn(m), must: () => !!document.querySelector('[data-composition-id][data-requires-webgpu], [data-hf-inner-root][data-requires-webgpu]') });
const offerWebGPU = () => {
  if (!H(WEBGPU, 0, 0)) return;
  for (const n of [...GPU_NAMES.split(' ').map(n => 'GPU' + n), 'WGSLLanguageFeatures']) Object.defineProperty(G, n, { get: () => webgpu().classes[n], set(v) { Object.defineProperty(G, n, { value: v, writable: true, configurable: true }); }, configurable: true });
  Object.defineProperty(G.navigator, 'gpu', { get: () => webgpu().gpu, configurable: true, enumerable: true });
};
class OffscreenCanvas extends HTMLCanvasElement { constructor(w, h) { const c = document.createElement('canvas'); Object.setPrototypeOf(c, OffscreenCanvas.prototype); c.width = w; c.height = h; return c; }
  transferToImageBitmap() { const b = bitmapOf(this, 0, 0, this.width, this.height, this.width, this.height); if (this._kind === '2d') this._ctx.reset(); return b; } convertToBlob(o = {}) { return Promise.resolve(new Blob([pngOf(this, o.type)], { type: o.type === 'image/jpeg' ? o.type : 'image/png' })); } }
// A picture that no longer changes. Inside it is a canvas of its own.
class ImageBitmap { get width() { return this._bitmap ? this._bitmap.width : 0; } get height() { return this._bitmap ? this._bitmap.height : 0; } close() { this._bitmap = null; } }
// How large a source is, on a canvas when one is named. An SVG file without lengths goes by that canvas.
const sizeOf = (i, on) => i._ctx || i._tag === 'canvas' ? [i.width, i.height] : (on ? H(PICTURE, i._id, on.width, on.height) : H(PICTURE, i._id)) || [0, 0];
const bitmapOf = (from, x, y, w, h, tw, th, flip) => { const c = document.createElement('canvas'); c.width = tw; c.height = th; const g = c.getContext('2d'); if (flip) g.setTransform(1, 0, 0, -1, 0, th); if (from) g.drawImage(from, x, y, w, h, 0, 0, tw, th); g._flush(); const b = new ImageBitmap(); b._bitmap = c; return b; };
// The pixels of a picture that is see-through somewhere, with the colors that stand in its file. The engine keeps pictures with their colors multiplied, and by then a pixel that shows nothing has lost its own. A texture gets them all the same. Null for any other picture.
const bareOf = s => {
  if (s instanceof ImageBitmap) return s._bare || null; if (!(s instanceof HTMLImageElement)) return null;
  const src = s.currentSrc; if (s._own?.src !== src) { const b = H(BARE, s._id), width = b ? s.naturalWidth : 0; s._own = { src, picture: width ? { data: new Uint8Array(b), width, height: b.byteLength / 4 / width } : null }; }
  return s._own.picture;
};
const cutOut = (p, x, y, w, h, flip) => {
  if (!flip && !x && !y && w === p.width && h === p.height) return p;
  const data = new Uint8Array(w * h * 4), from = Math.max(0, x), to = Math.min(p.width, x + w);
  for (let r = 0; r < h; r++) { const k = y + (flip ? h - 1 - r : r); if (k >= 0 && k < p.height && to > from) data.set(new Uint8Array(p.data.buffer, p.data.byteOffset + (k * p.width + from) * 4, (to - from) * 4), (r * w + from - x) * 4); }
  return { data, width: w, height: h };
};
const makeBitmap = (s, a) => {
  const o = typeof a[a.length - 1] === 'object' && a[a.length - 1] || {}, at = typeof a[0] === 'number' ? a : null;
  if (s instanceof Blob) { const i = document.createElement('img'); i.src = URL.createObjectURL(s); if (!i.naturalWidth) throw new DOMException('The source image could not be decoded.', 'InvalidStateError'); s = i; }
  const own = o.premultiplyAlpha !== 'none' ? null : s instanceof ImageData ? s : bareOf(s);
  if (s instanceof ImageData) { const c = document.createElement('canvas'); c.width = s.width; c.height = s.height; c.getContext('2d').putImageData(s, 0, 0); s = c; } else if (s instanceof ImageBitmap) s = s._bitmap;
  const [W, H1, open] = sizeOf(s); if (open > 1 && !(o.resizeWidth && o.resizeHeight)) throw new DOMException('The image element contains an SVG image without intrinsic dimensions, and no resize options or crop region are specified.', 'InvalidStateError');
  const [x, y, w, h] = at || [0, 0, W, H1], wide = Math.round(w), tall = Math.round(h), tw = o.resizeWidth ?? (o.resizeHeight ? Math.round(wide * o.resizeHeight / tall) : wide), th = o.resizeHeight ?? (o.resizeWidth ? Math.round(tall * o.resizeWidth / wide) : tall);
  // Chrome leaves the bitmap of a file without lengths empty.
  const flip = o.imageOrientation === 'flipY', b = bitmapOf(open > 1 ? null : s, x, y, w, h, tw, th, flip); if (own && tw === w && th === h) b._bare = cutOut(own, x, y, w, h, flip);
  return b;
};
// The pixels of a canvas as a PNG file without compression.
let crcs = null;
const pngOf = (c, type) => {
  const w = c.width, h = c.height, src = c._ctx && c._kind !== '2d' ? bitmapOf(c, 0, 0, w, h, w, h)._bitmap : c, px = (src._ctx || src.getContext('2d')).getImageData(0, 0, w, h).data, raw = new Uint8Array((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) raw.set(px.subarray(y * w * 4, (y + 1) * w * 4), y * (w * 4 + 1) + 1);
  if (type === 'image/jpeg') for (let y = 0, i = 0; y < h; y++) { i++; for (let x = 0; x < w; x++, i += 4) { const a = raw[i + 3] / 255; raw[i] *= a; raw[i + 1] *= a; raw[i + 2] *= a; raw[i + 3] = 255; } }
  if (!crcs) { crcs = new Uint32Array(256); for (let n = 0; n < 256; n++) { let k = n; for (let i = 0; i < 8; i++) k = k & 1 ? 0xedb88320 ^ k >>> 1 : k >>> 1; crcs[n] = k >>> 0; } }
  const blocks = Math.max(1, Math.ceil(raw.length / 65535)), z = new Uint8Array(2 + raw.length + blocks * 5 + 4); z[0] = 0x78; z[1] = 1; let at = 2, a = 1, b = 0;
  for (let i = 0; i < blocks; i++) { const d = raw.subarray(i * 65535, (i + 1) * 65535), n = d.length; z[at++] = i === blocks - 1 ? 1 : 0; z[at++] = n & 255; z[at++] = n >> 8; z[at++] = ~n & 255; z[at++] = ~n >> 8 & 255; z.set(d, at); at += n; }
  for (let i = 0; i < raw.length;) { const e = Math.min(raw.length, i + 3800); for (; i < e; i++) { a += raw[i]; b += a; } a %= 65521; b %= 65521; } new DataView(z.buffer).setUint32(at, (b << 16 | a) >>> 0);
  const out = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], chunk = (name, d) => { const o = new Uint8Array(d.length + 12), v = new DataView(o.buffer); v.setUint32(0, d.length); for (let i = 0; i < 4; i++) o[4 + i] = name.charCodeAt(i); o.set(d, 8); let k = 0xffffffff; for (let i = 4; i < d.length + 8; i++) k = crcs[(k ^ o[i]) & 255] ^ k >>> 8; v.setUint32(d.length + 8, (k ^ 0xffffffff) >>> 0); out.push(o); };
  const head = new Uint8Array(13), v = new DataView(head.buffer); v.setUint32(0, w); v.setUint32(4, h); head[8] = 8; head[9] = 6; chunk('IHDR', head); chunk('IDAT', z); chunk('IEND', new Uint8Array(0));
  let n = 0; for (const o of out) n += o.length; const all = new Uint8Array(n); n = 0; for (const o of out) { all.set(o, n); n += o.length; } return all;
};
// Elements on a canvas, as Chrome 158 has them: `content="drawable"` on the canvas and `drawable` on the element. What a script draws is the picture that was taken when the page was last painted.
// So there is none before the first time, and what is drawn while the page moves shows an element as the frame before left it. The `paint` event comes after new pictures were taken.
const prints = new Map(), stood = new Set(); let asked = false, painted = false;
const refuse = (how, on, why) => { throw new DOMException(`Failed to execute '${how}' on '${on}': ${why}`, 'InvalidStateError'); };
const element = (e, how) => { if (e instanceof Element) return e; throw new TypeError(`Failed to execute '${how}' on 'HTMLCanvasElement': parameter 1 is not of type 'Element'.`); };
const staged = (c, e, how, on = 'HTMLCanvasElement') => {
  const name = { drawElementImage: 'DrawElementImage', texElementSubImage2D: 'texElementSubImage2D()' }[how] || how;
  if (c.content !== 'drawable') refuse(how, on, `${name} requires the canvas to have the content=drawable attribute.`);
  if (!e.hasAttribute('drawable')) refuse(how, on, `Descendants passed to ${name} must have the 'drawable' attribute.`);
  if (e.parentElement?.closest('canvas') !== c) refuse(how, on, 'The element can only be drawn into its nearest ancestor <canvas>.');
  return prints.get(e._id);
};
// The picture for a call that draws an element or a kept picture of one. The numbers and options of a call are looked at before it, as in a browser.
const drawable = (c, e, how, on) => {
  let q; if (e instanceof Element) q = staged(c, e, how, on); else { const k = images.get(e); if (!k?.key) refuse(how, on, 'The ElementImage has been closed.'); if (k.of !== c) refuse(how, on, 'The source was captured from a different canvas.'); q = k.print; }
  if (!q) refuse(how, on, 'No cached paint record for element.');
  // The canvas may have other pixels by now than when the page was painted. They still cover the same room.
  q.kx = q.W ? Math.fround(c.width / q.W) : 1; q.ky = q.H ? Math.fround(c.height / q.H) : 1; return q;
};
const wrongCall = (how, on, need, n, e, o, kind) => {
  const wrong = why => { throw new TypeError(`Failed to execute '${how}' on '${on}': ${why}`); };
  if (n < need) wrong(`${need} arguments required, but only ${n} present.`); if (!(e instanceof Element) && !(e instanceof ElementImage)) wrong("The provided value is not of type '(Element or ElementImage)'.");
  if (o !== null && o !== undefined && typeof o !== 'object' && typeof o !== 'function') wrong(`The provided value is not of type '${kind}'.`);
};
// Where a script says that an element stands, seen from the corner of its canvas. The engine hears of it when somebody measures.
const standAt = (e, m) => { e._stand = m && m.map(Math.fround); stood.add(e); };
const tellStands = () => { for (const e of stood) H(STAND, e._id, ...(e._stand || [])); stood.clear(); };
const images = new WeakMap(); class ElementImage { close() { const k = images.get(this); if (k?.key) H(KEEPSAKE, k.key, 0); if (k) k.key = 0; } }
class CanvasPaintEvent extends Event { constructor(t, o = {}) { super(t, o); this.changedElements = [...(o.changedElements ?? [])]; } }
def(CanvasRenderingContext2D.prototype, {
  drawElementImage(e, x, y) {
    // Two, four, six or eight numbers, and behind them there may be options.
    const how = 'drawElementImage', off = this.canvas instanceof OffscreenCanvas, on = off ? 'OffscreenCanvasRenderingContext2D' : 'CanvasRenderingContext2D', live = e instanceof Element, n = Math.min(arguments.length - 1, 9), o = n % 2 ? arguments[n] : null;
    wrongCall(how, on, 3, arguments.length, e, o, 'DrawElementImageOptions'); const v = Array.from(arguments).slice(1, n - n % 2 + 1).map(Number);
    if (live && off) refuse(how, on, 'Elements cannot be drawn into an OffscreenCanvas.'); const q = drawable(this.canvas, e, how, on);
    const [sx, sy, sw, sh] = v.length > 4 ? v.splice(0, 4) : [0, 0, q.w, q.h], r = [sx, sy, sw, sh, v[0], v[1], v[2] ?? Math.fround(Math.abs(sw) * q.kx), v[3] ?? Math.fround(Math.abs(sh) * q.ky)];
    if (!this._drawPrint(e, q, r)) return;
    if (live && !o?.preserveElementGeometry && r[2] && r[3] && r[6] && r[7]) { const m = this._st.m, a = r[6] / r[2], d = r[7] / r[3], p = r[4] - r[0] * a, t = r[5] - r[1] * d; standAt(e, [m[0] * a / q.kx, m[1] * a / q.ky, m[2] * d / q.kx, m[3] * d / q.ky, (m[0] * p + m[2] * t + m[4]) / q.kx, (m[1] * p + m[3] * t + m[5]) / q.ky]); }
  },
  // Draws the part `r[0..3]` into `r[4..7]`. Sizes below zero go the other way and turn nothing over.
  _drawPrint(e, q, r) {
    if (!r.every(Number.isFinite)) return false; for (const k of [0, 1, 4, 5]) if (r[k + 2] < 0) { r[k] += r[k + 2]; r[k + 2] = -r[k + 2]; }
    for (const id of q.inner) { const c = wrap(id); sync(c); this._uses(c); }
    const key = images.get(e)?.key; this._p(OPS.print, key || e._id, ...r); this._prints = true; if (key) this._flush(); return true;
  },
});
// The same for a texture, by way of a canvas that nobody sees. The part of the element that is wanted counts as whole pixels, rounded up, and what lies beside the element there shows too.
const onStage = (user, e, q, part, size) => {
  const [x, y, w, h] = part.map(Number), P = Math.ceil(Math.abs(w) * q.kx), Q = Math.ceil(Math.abs(h) * q.ky), [W, H] = size ?? [P, Q]; if (!(W > 0 && H > 0)) return null;
  const c = user._stage ||= document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; return g._drawPrint(e, q, [Math.min(x, x + w), Math.min(y, y + h), P / q.kx, Q / q.ky, 0, 0, W, H]) ? c : null;
};
const elementForGL = (gl, a) => {
  const how = 'texElementSubImage2D', on = gl.constructor.name, e = a[4], o = a[5] ?? {}, none = why => { throw new DOMException(`Failed to execute '${how}' on '${on}': ${why}`, 'OperationError'); }, given = (...k) => k.filter(k => o[k] !== undefined).length;
  wrongCall(how, on, 5, a.length, e, a[5], 'WebGLCopyElementImageConfig'); if (given('sx', 'sy', 'swidth', 'sheight') % 4) none('Must specify all or none of (sx,sy,swidth,sheight).'); if (given('width', 'height') % 2) none('Must specify neither or both of (width,height).');
  const q = drawable(gl.canvas, e, how, on); return onStage(gl, e, q, o.sx === undefined ? [0, 0, q.w, q.h] : [o.sx, o.sy, o.swidth, o.sheight], o.width === undefined ? null : [o.width | 0, o.height | 0]);
};
const elementForGPU = (queue, a) => {
  const how = 'drawElementImageToTexture', on = 'GPUQueue', [from, to] = a, e = from?.source, live = e instanceof Element, no = (why, C = TypeError, name) => { throw new C(`Failed to execute '${how}' on '${on}': ${why}`, name); };
  if (a.length < 2) no(`2 arguments required, but only ${a.length} present.`);
  if (!live && !(e instanceof ElementImage)) no(`Failed to read the 'source' property from 'GPUDrawElementImageSource': ${e === undefined ? 'Required member is undefined.' : "The provided value is not of type '(Element or ElementImage)'."}`);
  const part = ['sourceX', 'sourceY', 'sourceWidth', 'sourceHeight'].map(k => from[k]), given = part.filter(v => v !== undefined).length; if (given % 4) no('Must specify all or none of (sourceX, sourceY, sourceWidth, sourceHeight).', DOMException, 'OperationError');
  const c = live ? e.parentElement?.closest('canvas') : images.get(e).of; if (live && !(c?.content === 'drawable' && e.hasAttribute('drawable'))) no(`Only drawable descendants of the <canvas> element can be passed to ${how}().`);
  if (!c._ctx) no(`${how}(): containing canvas does not have a rendering context.`);
  const q = drawable(c, e, how, on), n = to?.size, [w, h = 1] = !n ? [] : n[Symbol.iterator] ? n : [n.width, n.height]; return onStage(queue, e, q, given ? part : [0, 0, q.w, q.h], n && [w | 0, h | 0]);
};
def(HTMLCanvasElement.prototype, {
  requestPaint() { if (this.content === 'drawable') this._asked = asked = true; },
  captureElementImage(e) { const q = drawable(this, element(e, 'captureElementImage'), 'captureElementImage', 'HTMLCanvasElement'), i = new ElementImage(); images.set(i, { of: this, print: q, key: H(KEEPSAKE, e._id) }); return i; },
  getElementImageDefaultSize(e) { const q = drawable(this, element(e, 'getElementImageDefaultSize'), 'getElementImageDefaultSize', 'HTMLCanvasElement'); return { height: Math.fround(q.h * q.ky), width: Math.fround(q.w * q.kx) }; },
  getElementTransform(e) { staged(this, element(e, 'getElementTransform'), 'getElementTransform'); return new DOMMatrix(e._stand || [1, 0, 0, 1, 0, 0]); },
  updateElementGeometry(e) { staged(this, element(e, 'updateElementGeometry'), 'updateElementGeometry'); const m = arguments[1]?.canvasTransform; if (m) standAt(e, [m.a ?? m.m11 ?? 1, m.b ?? m.m12 ?? 0, m.c ?? m.m21 ?? 0, m.d ?? m.m22 ?? 1, m.e ?? m.m41 ?? 0, m.f ?? m.m42 ?? 0]); },
  clearElementGeometry(e) { if (element(e, 'clearElementGeometry')._stand) standAt(e, null); },
});
for (const k of ['onpaint', 'onelementgeometryupdate']) Object.defineProperty(HTMLCanvasElement.prototype, k, { get() { const f = this['_' + k]; return f === undefined ? written(this, k.slice(2)) : f; }, set(f) { this['_' + k] = typeof f === 'function' ? f : null; }, configurable: true, enumerable: true });
Object.defineProperty(HTMLCanvasElement.prototype, 'content', { get() { return /^drawable$/i.test(this.getAttribute('content') || '') ? 'drawable' : 'fallback'; }, set(v) { this.setAttribute('content', v); }, configurable: true, enumerable: true });
// The page is painted: every element has a new picture, and the canvases with one that looks different hear of it, the last canvas of the page first. Tells whether any did.
const paintPage = () => {
  asked = false; for (const c of canvases) if (c._ctx._prints) c._ctx._flush();
  const v = R(PRINTS), told = []; prints.clear();
  for (let i = 0; i < v.length;) {
    const c = wrap(v[i]), W = v[i + 1], H = v[i + 2], news = []; let n = v[i + 3]; i += 4;
    for (; n > 0; n--) { const to = i + 5 + v[i + 4]; if (v[i + 1]) news.push(wrap(v[i])); prints.set(v[i], { w: v[i + 2], h: v[i + 3], W, H, inner: v.slice(i + 5, to) }); i = to; }
    if (news.length || c._asked) told.push([c, news]); c._asked = false;
  }
  for (const [c, news] of told.reverse()) c.dispatchEvent(new CanvasPaintEvent('paint', { changedElements: news }));
  return told.length > 0;
};
// A browser paints a page once a frame while it gets ready. So whoever waits longer than that finds pictures (`at`: when the next timer is due), and a page without a film yet does. One that has its film at once is not painted before the first frame.
let nextPaint = 16;
const paintEarly = at => { if (at === undefined ? Object.keys(G.__timelines || {}).length : at < nextPaint) return false; nextPaint = (at ?? clock) + 16; return paintPage(); };
const classes = {};
for (const C of [Element, DocumentFragment]) { def(C.prototype, parents); Object.defineProperties(C.prototype, kids); }

// The document
class Document extends Node {
  get nodeType() { return 9; } get nodeName() { return '#document'; } get ownerDocument() { return null; } get isConnected() { return true; }
  get documentElement() { return this.querySelector('html'); } get head() { return this.querySelector('head'); } get body() { return this.querySelector('body'); } get scrollingElement() { return this.documentElement; }
  getElementById(id) { return wrap(byId(String(id))); }
  createElement(t) { t = String(t).toLowerCase(); if (made.has(t)) return new (made.get(t))(); return wrap(H(MAKE, t, 0)); }
  createElementNS(ns, t) { return wrap(H(MAKE, String(t), ns === SVGNS ? 1 : 0)); }
  createTextNode(s) { return wrap(H(TEXT, String(s))); }
  createDocumentFragment() { return wrap(H(MAKE, '', 2)); }
  createComment(s) { return wrap(H(MAKE, String(s), 3)); }
  createEvent() { const e = new CustomEvent(''); e.initEvent = e.initCustomEvent = (t, b, c, d) => { e.type = t; e.bubbles = !!b; e.detail = d; }; return e; }
  createRange() { let n = null; return { selectNodeContents: x => { n = x; }, selectNode: x => { n = x; }, setStart: x => { n = x; }, setEnd() {}, getBoundingClientRect: () => (n.nodeType === 1 ? n : n.parentElement).getBoundingClientRect(), getClientRects: () => [(n.nodeType === 1 ? n : n.parentElement).getBoundingClientRect()], createContextualFragment: s => wrap(H(PARSE, s, 0)), detach() {} }; }
  createTreeWalker(root, what = -1, filter) {
    const out = []; const go = n => { for (const c of n.childNodes) { const bit = c.nodeType === 1 ? 1 : c.nodeType === 3 ? 4 : 128; const f = filter ? (filter.acceptNode || filter)(c) : 1; if ((what & bit) && f === 1) out.push(c); if (f !== 2) go(c); } }; go(root); let i = -1;
    return { root, currentNode: root, nextNode() { return ++i < out.length ? (this.currentNode = out[i]) : null; } };
  }
  createNodeIterator(r, w, f) { return this.createTreeWalker(r, w, f); }
  importNode(n, deep) { return n.cloneNode(deep); } adoptNode(n) { return n; }
  get adoptedStyleSheets() { return this._sheets || []; } set adoptedStyleSheets(l) { this._sheets = [...l]; for (const s of l) s._users_.add(this); this._own ??= document.head.appendChild(document.createElement('style')); this._sheetIs(); }
  _sheetIs() { this._own.textContent = this._sheets.map(s => s._text).join('\n'); }
  get styleSheets() { return Object.setPrototypeOf(Array.from(this.querySelectorAll('style'), s => s.sheet), StyleSheetList.prototype); }
  get scripts() { return this.querySelectorAll('script'); } get images() { return this.querySelectorAll('img'); }
  getAnimations() { return playing(document, true); } hasFocus() { return true; } elementFromPoint() { return null; } elementsFromPoint() { return []; } execCommand() { return false; } write(s) { this.body.insertAdjacentHTML('beforeend', s); } open() {} close() {}
  get title() { return this.querySelector('title')?.textContent || ''; } set title(v) {}
  get defaultView() { return G; }
}
def(Document.prototype, parents); Object.defineProperties(Document.prototype, kids);
const document = Object.create(Document.prototype); document._id = 0; seen.set(0, document);
def(document, { readyState: 'loading', hidden: false, visibilityState: 'visible', currentScript: null, baseURI: 'file:///@page/index.html', URL: 'file:///@page/index.html', cookie: '', compatMode: 'CSS1Compat', characterSet: 'UTF-8', dir: '', activeElement: null, implementation: { createHTMLDocument: () => document, hasFeature: () => true }, timeline: { currentTime: 0 }, referrer: '', contentType: 'text/html' });
// A font that a script brings is a `@font-face` rule for as long as it stands in `document.fonts`. Its settings: their names in the rule, and what they are when the script says nothing.
const FACE = { style: ['font-style', 'normal'], weight: ['font-weight', 'normal'], stretch: ['font-stretch', 'normal'], unicodeRange: ['unicode-range', 'U+0-10FFFF'], featureSettings: ['font-feature-settings', 'normal'], ascentOverride: ['ascent-override', 'normal'], descentOverride: ['descent-override', 'normal'], lineGapOverride: ['line-gap-override', 'normal'], sizeAdjust: ['size-adjust', '100%'], display: ['font-display', 'auto'] };
class FontFace {
  constructor(f, src, d) { const bytes = typeof src !== 'string'; this.family = String(f); for (const k in FACE) this[k] = String(d?.[k] ?? FACE[k][1]); this.status = bytes ? 'loaded' : 'unloaded';
    def(this, { _src: bytes ? `url("data:font/woff2;base64,${btoa(latin(ArrayBuffer.isView(src) ? new Uint8Array(src.buffer, src.byteOffset, src.byteLength) : new Uint8Array(src)))}")` : src }); }
  load() { this.status = 'loaded'; return Promise.resolve(this); } get loaded() { return Promise.resolve(this); }
}
const faces = new Map();
const fonts = { ready: null, status: 'loaded', get size() { return faces.size; }, load: () => Promise.resolve([]), check: () => true, has: f => faces.has(f), delete(f) { faces.get(f)?.remove(); return faces.delete(f); }, clear() { for (const f of [...faces.keys()]) fonts.delete(f); },
  forEach(g, self) { for (const f of [...faces.keys()]) g.call(self, f, f, fonts); }, keys: () => faces.keys(), values: () => faces.keys(), entries: () => new Set(faces.keys()).entries(), [Symbol.iterator]: () => faces.keys(), addEventListener() {}, removeEventListener() {},
  add(f) { if (faces.has(f)) return fonts; const s = document.createElement('style');
    s.textContent = `@font-face{font-family:"${f.family}";src:${f._src};${Object.keys(FACE).filter(k => k === 'weight' || k === 'style' || f[k] !== FACE[k][1]).map(k => `${FACE[k][0]}:${f[k]}`).join(';')}}`;
    document.head.appendChild(s); faces.set(f, s); return fonts; } };
fonts.ready = Promise.resolve(fonts); document.fonts = fonts;

// Web animations. The script keeps the time of each one, and the engine mixes the keyframes at the place it is told.
const played = new Set(); let keyed = 0;
const EASES = { linear: [0, 0, 1, 1], ease: [.25, .1, .25, 1], 'ease-in': [.42, 0, 1, 1], 'ease-out': [0, 0, .58, 1], 'ease-in-out': [.42, 0, .58, 1] };
const easeOf = text => {
  const t = String(text || 'linear').trim(); let m;
  if (t === 'linear') return x => x; if (t === 'step-start') return easeOf('steps(1,start)'); if (t === 'step-end') return easeOf('steps(1,end)');
  if (m = /^steps\(\s*(\d+)\s*(?:,\s*([\w-]+)\s*)?\)$/.exec(t)) { const n = +m[1], k = m[2] || 'end', up = /start|both/.test(k) ? 1 : 0, d = k === 'jump-none' ? n - 1 : k === 'jump-both' ? n + 1 : n; return (x, before) => { let c = Math.floor(x * n + up); if (before && x * n % 1 === 0) c--; if (x >= 0 && c < 0) c = 0; if (x <= 1 && c > d) c = d; return c / d; }; }
  if (m = /^linear\((.*)\)$/.exec(t)) { const p = []; for (const s of m[1].split(',')) { const w = s.trim().split(/\s+/), v = +w.find(x => !x.endsWith('%')), q = w.filter(x => x.endsWith('%')).map(x => parseFloat(x) / 100); if (!q.length) p.push([null, v]); for (const x of q) p.push([x, v]); } if (p[0][0] === null) p[0][0] = 0; if (p[p.length - 1][0] === null) p[p.length - 1][0] = 1; for (let i = 1; i < p.length; i++) if (p[i][0] === null) { let j = i; while (p[j][0] === null) j++; const a = p[i - 1][0], n = j - i + 1; for (let k = i; k < j; k++) p[k][0] = a + (p[j][0] - a) * (k - i + 1) / n; }
    return x => { let i = 0; while (i < p.length - 2 && p[i + 1][0] <= x) i++; const [a, b] = [p[i], p[i + 1] || p[i]], d = b[0] - a[0]; return d ? a[1] + (b[1] - a[1]) * (x - a[0]) / d : b[1]; }; }
  const b = EASES[t] || (m = /^cubic-bezier\(([^)]*)\)$/.exec(t)) && m[1].split(',').map(Number); if (!b) throw new TypeError(`'${t}' is not a valid value for easing`);
  const [x1, y1, x2, y2] = b, at = (a, c, u) => ((1 - 3 * c + 3 * a) * u + 3 * c - 6 * a) * u * u + 3 * a * u;
  return x => { if (x <= 0) return x * (x1 > 0 ? y1 / x1 : y1 === 0 && x2 > 0 ? y2 / x2 : 0); if (x >= 1) return 1 + (x - 1) * (x2 < 1 ? (y2 - 1) / (x2 - 1) : y2 === 1 && x1 < 1 ? (y1 - 1) / (x1 - 1) : 0); let lo = 0, hi = 1, u = x; for (let i = 0; i < 40; i++) { if (at(x1, x2, u) < x) lo = u; else hi = u; u = (lo + hi) / 2; } return at(y1, y2, u); };
};
const readKeys = k => {
  if (k === null || k === undefined) return []; let list; const name = p => p === 'cssOffset' ? 'offset' : p === 'cssFloat' ? 'float' : kebab(p);
  if (typeof k[Symbol.iterator] === 'function') list = [...k].map(f => { const o = { offset: f.offset ?? null, easing: f.easing || 'linear', composite: f.composite || 'auto', css: {} }; for (const p of Object.keys(f)) if (p !== 'offset' && p !== 'easing' && p !== 'composite') o.css[name(p)] = String(f[p]); return o; });
  else {
    const at = new Map(), offs = k.offset === undefined ? [] : [].concat(k.offset), eases = k.easing === undefined ? ['linear'] : [].concat(k.easing), comps = k.composite === undefined ? ['auto'] : [].concat(k.composite);
    for (const p of Object.keys(k)) { if (p === 'offset' || p === 'easing' || p === 'composite') continue; const v = [].concat(k[p]); v.forEach((x, i) => { const q = v.length > 1 ? i / (v.length - 1) : 1; if (!at.has(q)) at.set(q, {}); at.get(q)[name(p)] = String(x); }); }
    list = [...at.keys()].sort((a, b) => a - b).map((q, i) => ({ offset: offs.length ? offs[i] ?? null : q, easing: eases[i % eases.length], composite: comps[i % comps.length], css: at.get(q) }));
  }
  const n = list.length; if (n) { if (list[n - 1].offset === null) list[n - 1].at = 1; if (n > 1 && list[0].offset === null) list[0].at = 0; }
  for (const f of list) if (f.offset !== null) f.at = +f.offset;
  for (let i = 0; i < n; i++) if (list[i].at === undefined) { let j = i; while (list[j].at === undefined) j++; const a = list[i - 1].at, c = j - i + 1; for (let q = i; q < j; q++) list[q].at = a + (list[j].at - a) * (q - i + 1) / c; }
  return list;
};
// So far beside the start or the end of an animation, in milliseconds, Chrome takes a moment for the boundary itself.
const SLACK = 1e-3;
class AnimationEffect {
  getTiming() { return { ...this._t }; }
  updateTiming(o = {}) { const t = this._t; for (const k of ['delay', 'endDelay', 'fill', 'iterationStart', 'iterations', 'duration', 'direction', 'easing']) if (o[k] !== undefined) t[k] = o[k]; if (typeof t.duration === 'object' || +t.duration < 0) throw new TypeError(`duration must be non-negative or auto`); this._ease = easeOf(t.easing); this._a?._show(); }
  // `left`: the value just before a step. Chrome does not look again while the progress stays 0, so with a delay that value still shows at the very start.
  _at(now, back) {
    const t = this._t, d = t.duration === 'auto' ? 0 : +t.duration || 0, n = +t.iterations, all = d && n ? d * n : 0, end = Math.max(0, t.delay + all + t.endDelay), r = { ...t, fill: t.fill === 'auto' ? 'none' : t.fill, duration: d, activeDuration: all, endTime: end, localTime: now, progress: null, currentIteration: null }; r.phase = 'idle'; if (now === null) return r;
    const b = Math.max(Math.min(t.delay, end), 0), c = Math.max(Math.min(t.delay + all, end), 0), past = now - t.delay, begun = /backwards|both/.test(r.fill), before = now < b - SLACK || (back && now < b + SLACK), after = !before && (now > c + SLACK || (!back && now > c - SLACK)); r.phase = before ? 'before' : after ? 'after' : 'active';
    const v = before ? begun ? Math.max(past, 0) : null : after ? /forwards|both/.test(r.fill) ? Math.max(past > all - SLACK ? all : past, 0) : null : Math.max(past, 0); if (v === null) return r;
    const o = (d === 0 ? before ? 0 : n : v / d) + t.iterationStart; let p = o === Infinity ? t.iterationStart % 1 : o % 1; if (p === 0 && !before && v === all && n !== 0) p = 1;
    const k = after && n === Infinity ? Infinity : p === 1 ? Math.floor(o) - 1 : Math.floor(o), odd = k % 2 === 1, rev = t.direction === 'reverse' || (t.direction === 'alternate' && odd) || (t.direction === 'alternate-reverse' && !odd);
    const left = rev ? after : before; if (rev) p = 1 - p; r.currentIteration = k; r.progress = this._ease(p, left); r.left = left || (!rev && begun && t.delay > 0 && Math.abs(past) < SLACK); return r;
  }
  getComputedTiming() { const r = this._at(this._a ? this._a.currentTime : null, (this._a?.playbackRate ?? 1) < 0); delete r.phase; delete r.left; return r; }
}
class KeyframeEffect extends AnimationEffect {
  constructor(el, keys, o) { super(); if (el instanceof KeyframeEffect) { o = { ...el._t, composite: el.composite }; keys = el._raw; el = el.target; } o = typeof o === 'number' ? { duration: o } : o || {}; this._t = { delay: 0, endDelay: 0, fill: 'auto', iterationStart: 0, iterations: 1, duration: 'auto', direction: 'normal', easing: 'linear' }; this.composite = o.composite || 'replace'; this.iterationComposite = o.iterationComposite || 'replace'; this.pseudoElement = o.pseudoElement || null; this._el = el; this.setKeyframes(keys); this.updateTiming(o); }
  get target() { return this._el; } set target(el) { const old = this._el; this._el = el; if (old && old !== el) moveOn(old); this._a?._show(); }
  setKeyframes(k) { this._raw = k; this._keys = readKeys(k); this._names = null; for (const f of this._keys) easeOf(f.easing); this._a?._show(); }
  getKeyframes() { return this._keys.map(f => { const o = { offset: f.offset, computedOffset: f.at, easing: f.easing, composite: f.composite }; for (const p in f.css) o[camel(p)] = f.css[p]; return o; }); }
  // Keys that add to what is there are kept apart from keys that replace it.
  _name() {
    if (this._names) return this._names; const groups = new Map();
    for (const f of this._keys) for (const p in f.css) { const add = (f.composite === 'auto' ? this.composite : f.composite) !== 'replace'; const g = (add ? '+' : '') + p; if (!groups.has(g)) groups.set(g, []); }
    const say = (add) => { const css = this._keys.map(f => { const l = Object.keys(f.css).filter(p => ((f.composite === 'auto' ? this.composite : f.composite) !== 'replace') === add); return l.length ? `${(f.at * 100).toFixed(4)}%{animation-timing-function:${f.easing};${l.map(p => `${p}:${f.css[p]}`).join(';')}}` : ''; }).join(''); if (!css) return null; const name = `__wa${add ? '+' : ''}${keyed++}`; H(KEYS, `@keyframes ${name}{${css}}`); return name; };
    return this._names = [say(false), say(true)].filter(Boolean);
  }
}
// Everything that moves one element, oldest first, as one line for the engine: name, place, and whether it still goes on.
const moveOn = el => { let out = []; for (const a of played) { const e = a.effect; if (e?._el !== el || !e._now || e._now.progress === null) continue; for (const n of e._name()) out.push(`${n} ${e._now.progress.toFixed(17)} ${(e._now.phase === 'after' ? 0 : 1) + (e._now.left ? 2 : 0)} ${e.pseudoElement || '-'}`); } out = out.join('\n'); if (el._moved !== out) { el._moved = out; H(MOTION, el._id, out, null); } };
class Animation extends EventTarget {
  constructor(effect = null, timeline = document.timeline) { super(); this.id = ''; this.timeline = timeline; this._rate = 1; this._hold = null; this._start = null; this._state = 'idle'; this.replaceState = 'active'; this.onfinish = this.oncancel = this.onremove = null; this._promise(); this.effect = effect; }
  _promise() { this._end = {}; this.finished = new Promise((r, x) => { this._end.r = r; this._end.x = x; }); this.finished.catch(() => {}); }
  get effect() { return this._e; } set effect(e) { const o = this._e; if (o) { o._a = null; o._now = null; } this._e = e; if (e) { if (e._a && e._a !== this) e._a.effect = null; e._a = this; } if (o?._el) moveOn(o._el); this._show(); }
  get ready() { return Promise.resolve(this); } get pending() { return false; } get startTime() { return this._start; } set startTime(v) { this._start = v; if (v !== null) { this._hold = null; this._state = 'running'; } this._show(); }
  get currentTime() { return this._hold !== null ? this._hold : this._start === null ? null : (filmNow - this._start) * this._rate; }
  set currentTime(v) { if (v === null) return; v = +v; this._seeked = true; if (this._hold !== null || this._start === null || !this._rate) this._hold = v; else this._start = filmNow - v / this._rate; if (this._state === 'finished') this._state = 'running'; this._show(); }
  get playbackRate() { return this._rate; } set playbackRate(v) { const t = this.currentTime; this._rate = +v; if (t !== null) { const h = this._hold !== null; this._hold = null; if (h || !this._rate) this._hold = t; else this._start = filmNow - t / this._rate; } this._show(); } updatePlaybackRate(v) { this.playbackRate = v; }
  get _long() { return this.effect ? this.effect._at(0).endTime : 0; }
  get playState() { const t = this.currentTime; if (t === null) return 'idle'; if (this._state === 'paused') return 'paused'; return (this._rate > 0 && t >= this._long) || (this._rate < 0 && t <= 0) ? 'finished' : 'running'; }
  play() { let t = this.currentTime; const end = this._long; if (this._rate >= 0 && (t === null || t < 0 || t >= end)) t = 0; else if (this._rate < 0 && (t === null || t <= 0 || t > end)) { if (end === Infinity) throw new DOMException('Cannot play reversed Animation with infinite target effect end.', 'InvalidStateError'); t = end; } if (this._done) { this._done = false; this._promise(); } this._hold = null; this._start = filmNow - (this._rate ? t / this._rate : 0); if (!this._rate) this._hold = t; this._state = 'running'; played.add(this); this._show(); }
  pause() { if (this._state === 'paused') return; const t = this.currentTime ?? (this._rate < 0 ? this._long : 0); this._hold = t; this._start = null; this._state = 'paused'; played.add(this); this._show(); }
  finish() { const end = this._long; if (!this._rate || (this._rate > 0 && end === Infinity)) throw new DOMException('Cannot finish Animation with an infinite target effect end.', 'InvalidStateError'); this._hold = this._rate > 0 ? end : 0; this._state = 'finished'; this._show(); }
  reverse() { const t = this.currentTime; this._rate = -this._rate; if (t !== null) { this._hold = t; } this.play(); }
  cancel() { if (this.currentTime !== null) { this._hold = this._start = null; this._state = 'idle'; this._end.x(new DOMException('The user aborted a request.', 'AbortError')); this._promise(); later(() => this.dispatchEvent(new Event('cancel')), 0, false, []); } this._show(); played.delete(this); }
  persist() { this.replaceState = 'persisted'; } commitStyles() { const el = this.effect?.target; if (!el) return; const s = getComputedStyle(el); for (const f of this.effect._keys) for (const p in f.css) el.style.setProperty(p, s.getPropertyValue(p)); }
  _show() { const e = this._e; if (!e) return; e._now = this.currentTime === null ? null : e._at(this.currentTime, this._rate < 0); if (e._el) moveOn(e._el); const over = this.playState === 'finished'; if (over && !this._done) { this._done = true; this._end.r(this); if (this.onfinish || heard.get(this)?.has('finish')) later(() => this.dispatchEvent(Object.assign(new Event('finish'), { currentTime: this.currentTime })), 0, false, []); } else if (!over) this._done = false; }
  // HyperFrames pauses every animation it finds and sets its time: from 0 for one that simply runs, else from the time the page gave it.
  _seek(ms) { if (this._base === undefined) this._base = this._born > 0 ? [this._born, this.currentTime ?? 0] : [0, this._state === 'running' && this._rate === 1 ? 0 : Math.max(0, this.currentTime ?? 0)]; if (this._state === 'finished' || this.currentTime === null) return; if (this._state !== 'paused') { this._state = 'paused'; this._start = null; } this._hold = this._base[1] + Math.max(0, ms - this._base[0]); this._show(); }
}
class CSSAnimation extends Animation {}
class CSSTransition extends Animation {}
const animate = (el, keys, o) => { const a = new Animation(new KeyframeEffect(el, keys, o), o?.timeline === undefined ? document.timeline : o.timeline); if (o?.id) a.id = String(o.id); a._born = rendering ? filmNow : 0; a.play(); return a; };
// The animations of stylesheets run by themselves. Here they only say what they are.
const sheetPlays = new Map();
const playsOf = el => {
  const s = getComputedStyle(el), n = s.getPropertyValue('animation-name'); if (!n || n === 'none') return []; const get = p => s.getPropertyValue(p).split(/,(?![^(]*\))/).map(x => x.trim()), sec = v => parseFloat(v) * (v.endsWith('ms') ? 1 : 1000) || 0, [d, w, c, f, r, e] = ['duration', 'delay', 'iteration-count', 'fill-mode', 'direction', 'timing-function'].map(p => get('animation-' + p)), pick = (l, i) => l[i % l.length] || '';
  return n.split(',').map((x, i) => { x = x.trim(); let m = sheetPlays.get(el); if (!m) sheetPlays.set(el, m = new Map()); let a = m.get(x); if (!a) { a = new CSSAnimation(new KeyframeEffect(null, [], { duration: sec(pick(d, i)), delay: sec(pick(w, i)), iterations: pick(c, i) === 'infinite' ? Infinity : parseFloat(pick(c, i)) || 1, fill: pick(f, i) || 'none', direction: pick(r, i) || 'normal' })); a.effect._show = null; Object.defineProperty(a.effect, 'target', { value: el }); a.animationName = x; a._start = 0; a._state = 'running'; m.set(x, a); } return a; });
};
const playing = (root, deep) => { const out = []; const all = root === document ? document.querySelectorAll('*') : deep ? [root, ...root.querySelectorAll('*')] : [root]; for (const el of all) out.push(...playsOf(el)); for (const a of played) { const el = a.effect?.target; if (!el || !(root === document || el === root || (deep && root.contains(el)))) continue; const p = a.effect._now; if (p && (p.progress !== null || p.phase !== 'after')) out.push(a); } return out; };

// The rest of the window
// In the words of an address a `%` that begins no code stands for itself.
const unescaped = s => { try { return decodeURIComponent(s); } catch { const b = utf8(s), o = []; for (let i = 0; i < b.length; i++) { const n = b[i] === 37 && /^[0-9a-f]{2}$/i.exec(String.fromCharCode(b[i + 1], b[i + 2])); if (n) i += 2; o.push(n ? parseInt(n[0], 16) : b[i]); } return fromUtf8(new Uint8Array(o)); } };
class URLSearchParams {
  // `_of` is the address that these words belong to: it changes along.
  constructor(s = '') { const own = v => unescaped(v.replace(/\+/g, ' ')); this._l = typeof s === 'string' ? s.replace(/^\?/, '').split('&').filter(Boolean).map(p => { const i = p.indexOf('='); return i < 0 ? [own(p), ''] : [own(p.slice(0, i)), own(p.slice(i + 1))]; }) : [...typeof s[Symbol.iterator] === 'function' ? s : Object.entries(s)].map(p => { const [k, v, ...more] = p; if (v === undefined && p.length < 2 || more.length) throw new TypeError('Each pair has to have a name and a value.'); return [String(k), String(v)]; }); }
  _told() { if (this._of) this._of._search = this._l.length ? '?' + this : ''; }
  get size() { return this._l.length; } get(k) { return this._l.find(x => x[0] === k)?.[1] ?? null; } getAll(k) { return this._l.filter(x => x[0] === k).map(x => x[1]); } has(k) { return this._l.some(x => x[0] === k); } append(k, v) { this._l.push([String(k), String(v)]); this._told(); } delete(k) { this._l = this._l.filter(x => x[0] !== k); this._told(); }
  set(k, v) { const i = this._l.findIndex(x => x[0] === k); if (i < 0) this.append(k, v); else { this._l[i] = [k, String(v)]; this._l = this._l.filter((x, j) => j <= i || x[0] !== k); this._told(); } } sort() { this._l.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0); this._told(); } forEach(f, me) { for (const [k, v] of this._l) f.call(me, v, k, this); }
  entries() { return this._l.map(x => [...x])[Symbol.iterator](); } keys() { return this._l.map(x => x[0])[Symbol.iterator](); } values() { return this._l.map(x => x[1])[Symbol.iterator](); } [Symbol.iterator]() { return this.entries(); } get [Symbol.toStringTag]() { return 'URLSearchParams'; }
  toString() { const out = v => encodeURIComponent(v).replace(/%20/g, '+').replace(/[!'()~]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase()); return this._l.map(x => x.map(out).join('=')).join('&'); }
}
class URL {
  constructor(u, base) {
    u = String(u);
    if (!/^[a-z][\w+.-]*:/i.test(u)) { if (!base) throw new TypeError('Invalid URL'); const b = new URL(base); if (u.startsWith('//')) u = b.protocol + u; else if (u.startsWith('/')) u = b.protocol + '//' + b.host + u; else if (u.startsWith('#')) u = b.href.split('#')[0] + u; else u = b.protocol + '//' + b.host + b.pathname.replace(/[^/]*$/, '') + u; }
    const m = u.match(/^([a-z][\w+.-]*:)(?:\/\/([^/?#]*))?([^?#]*)(\?[^#]*)?(#.*)?$/i) || [];
    this.protocol = m[1] || ''; this.host = m[2] || ''; this.hostname = this.host.split(':')[0]; this.port = this.host.split(':')[1] || ''; const seg = []; for (const s of (m[3] || '').split('/')) { if (s === '..') { if (seg.length > 1) seg.pop(); } else if (s !== '.') seg.push(s); } this.pathname = seg.join('/'); this._search = m[4] || ''; this.hash = m[5] || ''; this.origin = this.protocol + '//' + this.host; this.searchParams = new URLSearchParams(this._search); this.searchParams._of = this;
  }
  get search() { return this._search === '?' ? '' : this._search; } set search(v) { v = String(v); this._search = v && v[0] !== '?' ? '?' + v : v; this.searchParams._l = new URLSearchParams(v)._l; }
  get href() { return this.protocol + (this.protocol === 'data:' || this.protocol === 'blob:' ? '' : '//' + this.host) + this.pathname + this._search + this.hash; } toString() { return this.href; } toJSON() { return this.href; }
  static createObjectURL(b) { const u = 'blob:null/' + (++blobs).toString(16).padStart(8, '0') + '-0000-4000-8000-000000000000'; H(KEEPBYTES, u, new Uint8Array(b?._b ?? new ArrayBuffer(0))); blobTypes.set(u, b?.type || ''); return u; } static revokeObjectURL() {} static canParse(u, b) { try { new URL(u, b); return true; } catch { return false; } }
}
const store = () => { const m = new Map(); return { getItem: k => m.get(String(k)) ?? null, setItem: (k, v) => { m.set(String(k), String(v)); }, removeItem: k => { m.delete(String(k)); }, clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size; } }; };
let blobs = 0; const blobTypes = new Map();
// Bytes, and the things that carry them.
const utf8 = s => { s = String(s); const o = []; for (let i = 0; i < s.length; i++) { let c = s.charCodeAt(i); if (c >= 0xd800 && c < 0xe000) { const d = s.charCodeAt(i + 1); if (c < 0xdc00 && d >= 0xdc00 && d < 0xe000) { c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00); i++; } else c = 0xfffd; }
  if (c < 128) o.push(c); else if (c < 2048) o.push(192 | c >> 6, 128 | c & 63); else if (c < 65536) o.push(224 | c >> 12, 128 | c >> 6 & 63, 128 | c & 63); else o.push(240 | c >> 18, 128 | c >> 12 & 63, 128 | c >> 6 & 63, 128 | c & 63); } return new Uint8Array(o); };
const fromUtf8 = (b, fatal) => {
  let o = '', part = []; const n = b.length, bad = () => { if (fatal) throw new TypeError('The encoded data was not valid.'); return 0xfffd; };
  for (let i = 0; i < n;) {
    let c = b[i++];
    if (c >= 128) {
      const more = c >= 0xc2 && c < 0xe0 ? 1 : c >= 0xe0 && c < 0xf0 ? 2 : c >= 0xf0 && c < 0xf5 ? 3 : 0, lead = c;
      if (!more) c = bad(); else { c &= 0x3f >> more; let k = 0; for (; k < more; k++) { const x = b[i]; if (i >= n || (x & 0xc0) !== 0x80 || (k === 0 && ((lead === 0xe0 && x < 0xa0) || (lead === 0xed && x > 0x9f) || (lead === 0xf0 && x < 0x90) || (lead === 0xf4 && x > 0x8f)))) break; c = c << 6 | x & 63; i++; } if (k < more) c = bad(); }
    }
    if (c > 65535) { c -= 65536; part.push(0xd800 | c >> 10, 0xdc00 | c & 1023); } else part.push(c);
    if (part.length > 8000) { o += String.fromCharCode.apply(null, part); part = []; }
  }
  return o + String.fromCharCode.apply(null, part);
};
const viewOf = b => ArrayBuffer.isView(b) ? new Uint8Array(b.buffer, b.byteOffset, b.byteLength) : new Uint8Array(b);
const isBuffer = b => ArrayBuffer.isView(b) || Object.prototype.toString.call(b) === '[object ArrayBuffer]';
const bytesOf = x => x === null || x === undefined ? new Uint8Array(0) : x instanceof Blob ? new Uint8Array(x._b) : isBuffer(x) ? viewOf(x).slice() : utf8(x);
class TextEncoder { get encoding() { return 'utf-8'; } encode(s = '') { return utf8(s); } encodeInto(s, to) { let read = 0, written = 0; for (const c of s) { const b = utf8(c); if (written + b.length > to.length) break; to.set(b, written); written += b.length; read += c.length; } return { read, written }; } }
class TextDecoder {
  constructor(l = 'utf-8', o = {}) { l = String(l).trim().toLowerCase(); this.encoding = /^utf-?16(le)?$/.test(l) ? 'utf-16le' : l === 'utf-16be' ? l : /^utf-?8$/.test(l) ? 'utf-8' : 'windows-1252'; this.fatal = !!o.fatal; this.ignoreBOM = !!o.ignoreBOM; this._left = []; }
  decode(b, o = {}) {
    let v = b === undefined ? new Uint8Array(0) : viewOf(b); if (this._left.length) { const w = new Uint8Array(this._left.length + v.length); w.set(this._left); w.set(v, this._left.length); v = w; this._left = []; }
    if (this.encoding.startsWith('utf-16')) { let t = ''; const be = this.encoding === 'utf-16be'; if (o.stream && v.length % 2) { this._left = [v[v.length - 1]]; } for (let i = 0; i + 1 < v.length; i += 2) t += String.fromCharCode(be ? v[i] << 8 | v[i + 1] : v[i] | v[i + 1] << 8); return this.ignoreBOM ? t : t.replace(/^\ufeff/, ''); }
    if (this.encoding !== 'utf-8') { const hi = '€\x81‚ƒ„…†‡ˆ‰Š‹Œ\x8dŽ\x8f\x90‘’“”•–—˜™š›œ\x9džŸ'; let t = ''; for (const c of v) t += c >= 128 && c < 160 ? hi[c - 128] : String.fromCharCode(c); return t; }
    if (o.stream) { let k = v.length - 1, n = 0; while (k >= 0 && n < 3 && (v[k] & 0xc0) === 0x80) { k--; n++; } const need = k < 0 ? 0 : v[k] >= 0xf0 ? 3 : v[k] >= 0xe0 ? 2 : v[k] >= 0xc0 ? 1 : 0; if (need > n) { this._left = [...v.subarray(k)]; v = v.subarray(0, k); } }
    const t = fromUtf8(v, this.fatal); return this.ignoreBOM || t.charCodeAt(0) !== 0xfeff ? t : t.slice(1);
  }
}
class Blob {
  constructor(p = [], o = {}) { const l = [...p].map(bytesOf); let n = 0; for (const x of l) n += x.length; const b = new Uint8Array(n); n = 0; for (const x of l) { b.set(x, n); n += x.length; } this._b = b.buffer; this.type = String(o.type || '').toLowerCase(); }
  get size() { return this._b.byteLength; } text() { return Promise.resolve(fromUtf8(new Uint8Array(this._b))); } arrayBuffer() { return Promise.resolve(this._b.slice(0)); } bytes() { return Promise.resolve(new Uint8Array(this._b.slice(0))); }
  slice(a = 0, z = this.size, type = '') { return new Blob([this._b.slice(a, z)], { type }); } get [Symbol.toStringTag]() { return 'Blob'; }
}
class File extends Blob { constructor(p, name, o = {}) { super(p, o); this.name = String(name); this.lastModified = o.lastModified ?? filmNow; } }
class FileReader extends EventTarget {
  constructor() { super(); this.result = null; this.error = null; this.readyState = 0; }
  _read(b, f) { this.readyState = 1; later(() => { this.result = f(); this.readyState = 2; for (const t of ['load', 'loadend']) this.dispatchEvent(new Event(t)); }, 0, false, []); }
  readAsArrayBuffer(b) { this._read(b, () => b._b.slice(0)); } readAsText(b) { this._read(b, () => fromUtf8(new Uint8Array(b._b))); } readAsBinaryString(b) { this._read(b, () => latin(new Uint8Array(b._b))); } readAsDataURL(b) { this._read(b, () => `data:${b.type || 'application/octet-stream'};base64,${btoa(latin(new Uint8Array(b._b)))}`); } abort() {}
}
const latin = b => { let o = ''; for (let i = 0; i < b.length; i += 8192) o += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return o; };
class Headers {
  constructor(h) { this._m = new Map(); if (h) for (const [k, v] of h instanceof Headers ? h : Array.isArray(h) ? h : Object.entries(h)) this.append(k, v); }
  get(k) { return this._m.get(String(k).toLowerCase()) ?? null; } set(k, v) { this._m.set(String(k).toLowerCase(), String(v)); } has(k) { return this._m.has(String(k).toLowerCase()); } delete(k) { this._m.delete(String(k).toLowerCase()); } append(k, v) { const o = this.get(k); this.set(k, o === null ? v : `${o}, ${v}`); }
  forEach(f) { this._m.forEach((v, k) => f(v, k, this)); } entries() { return this._m.entries(); } keys() { return this._m.keys(); } values() { return this._m.values(); } [Symbol.iterator]() { return this._m.entries(); }
}
const KINDS_OF = { json: 'application/json', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', html: 'text/html', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', wasm: 'application/wasm', txt: 'text/plain', csv: 'text/csv', mp4: 'video/mp4', mp3: 'audio/mpeg', wav: 'audio/wav', lottie: 'application/zip', glb: 'model/gltf-binary', gltf: 'model/gltf+json', woff2: 'font/woff2' };
const kindOf = u => blobTypes.get(u) ?? (/^data:([^;,]*)/.exec(u)?.[1] || KINDS_OF[(/\.(\w+)(?:[?#]|$)/.exec(u) || [])[1]?.toLowerCase()] || 'application/octet-stream');
class Body {
  _take() { if (this.bodyUsed) return Promise.reject(new TypeError('body stream already read')); this.bodyUsed = true; return Promise.resolve(this._d()); }
  text() { return this._take().then(b => { const t = fromUtf8(b); return t.charCodeAt(0) === 0xfeff ? t.slice(1) : t; }); } json() { return this.text().then(JSON.parse); } arrayBuffer() { return this._take().then(b => b.slice().buffer); } bytes() { return this._take().then(b => b.slice()); } blob() { return this._take().then(b => new Blob([b], { type: this.headers.get('content-type') || '' })); }
}
class Response extends Body {
  constructor(b = null, o = {}) { super(); let d = null; this._d = () => d ??= bytesOf(typeof b === 'function' ? b() : b); this.bodyUsed = false; this.status = o.status ?? 200; this.statusText = o.statusText ?? ''; this.ok = this.status >= 200 && this.status < 300; this.headers = new Headers(o.headers); this.url = o.url || ''; this.type = 'basic'; this.redirected = false; if (!this.headers.has('content-type')) { if (b instanceof Blob && b.type) this.headers.set('content-type', b.type); else if (typeof b === 'string') this.headers.set('content-type', 'text/plain;charset=UTF-8'); } }
  clone() { return new Response(this._d, this); } static json(o, i) { return new Response(JSON.stringify(o), { ...i, headers: { 'content-type': 'application/json' } }); } static error() { return new Response(null, { status: 0 }); }
}
class Request extends Body { constructor(u, o = {}) { super(); this.url = modUrl(String(u?.url ?? u)); this.method = (o.method || u?.method || 'GET').toUpperCase(); this.headers = new Headers(o.headers || u?.headers); this.signal = o.signal || new AbortSignal(); this.bodyUsed = false; this._d = () => bytesOf(o.body); this.mode = o.mode || 'cors'; this.credentials = o.credentials || 'same-origin'; } clone() { return new Request(this); } }
// A file of the page or from the web, or null.
const readFile = u => H(READBYTES, /^(data|blob):/.test(u) ? u : new URL(u, document.baseURI).href);
const fetch = async (u, o = {}) => {
  u = String(u?.url ?? u); const sig = o.signal; if (sig?.aborted) throw sig.reason;
  const b = readFile(u); if (b === null && (/^(https?:)?\/\//.test(u) || /^blob:/.test(u))) throw new TypeError('Failed to fetch');
  return new Response(b === null ? 'Not Found' : () => b, { status: b === null ? 404 : 200, statusText: b === null ? 'Not Found' : 'OK', url: /^(data|blob):/.test(u) ? u : new URL(u, document.baseURI).href, headers: b === null ? { 'content-type': 'text/plain' } : { 'content-type': kindOf(u), 'content-length': b.byteLength } });
};
class ProgressEvent extends Event { constructor(t, o = {}) { super(t, o); this.lengthComputable = !!o.lengthComputable; this.loaded = o.loaded || 0; this.total = o.total || 0; } }
class XMLHttpRequest extends EventTarget {
  constructor() { super(); this.readyState = 0; this.status = 0; this.statusText = ''; this.responseType = ''; this.response = ''; this.responseURL = ''; this.timeout = 0; this.withCredentials = false; this.upload = new EventTarget(); this._h = new Headers(); }
  open(m, u, wait = true) { this._u = String(u); this._wait = wait !== false; this.readyState = 1; this._tell('readystatechange'); } setRequestHeader() {} overrideMimeType(t) { this._kind = t; } abort() { this._gone = true; }
  _tell(t, n) { this.dispatchEvent(new ProgressEvent(t, { lengthComputable: n !== undefined, loaded: n, total: n })); }
  getResponseHeader(k) { return this._h.get(k); } getAllResponseHeaders() { return [...this._h].map(([k, v]) => `${k}: ${v}\r\n`).join(''); }
  get responseText() { return this._b ? fromUtf8(new Uint8Array(this._b)) : ''; } get responseXML() { return this._b ? new DOMParser().parseFromString(this.responseText, 'text/xml') : null; }
  send() {
    const b = readFile(this._u), go = () => {
      if (this._gone) return; if (b === null && /^(https?:)?\/\//.test(this._u)) { this.readyState = 4; this._tell('readystatechange'); this._tell('error'); this._tell('loadend'); return; }
      this._b = b; this.status = b === null ? 404 : 200; this.statusText = b === null ? 'Not Found' : 'OK'; this.responseURL = this._u; this._h = new Headers(b === null ? {} : { 'content-type': kindOf(this._u), 'content-length': b.byteLength });
      const k = this.responseType; this.response = b === null ? (k ? null : '') : k === 'arraybuffer' ? b : k === 'blob' ? new Blob([b], { type: kindOf(this._u) }) : k === 'json' ? (() => { try { return JSON.parse(this.responseText); } catch { return null; } })() : k === 'document' ? this.responseXML : this.responseText;
      for (const r of [2, 3, 4]) { this.readyState = r; this._tell('readystatechange'); } const n = b ? b.byteLength : 0; this._tell('progress', n); this._tell('load', n); this._tell('loadend', n);
    };
    if (this._wait) { this._tell('loadstart', 0); later(go, 0, false, []); } else go();
  }
}
['UNSENT', 'OPENED', 'HEADERS_RECEIVED', 'LOADING', 'DONE'].forEach((k, i) => { XMLHttpRequest[k] = XMLHttpRequest.prototype[k] = i; });
class AbortSignal extends EventTarget { constructor() { super(); this.aborted = false; this.reason = undefined; } throwIfAborted() { if (this.aborted) throw this.reason; } static abort(r) { const c = new AbortController(); c.abort(r); return c.signal; } static timeout(ms) { const c = new AbortController(); later(() => c.abort(new DOMException('signal timed out', 'TimeoutError')), ms, false, []); return c.signal; } static any(l) { const c = new AbortController(); for (const s of l) if (s.aborted) c.abort(s.reason); else s.addEventListener('abort', () => c.abort(s.reason)); return c.signal; } }
class AbortController { constructor() { this.signal = new AbortSignal(); } abort(r = new DOMException('signal is aborted without reason', 'AbortError')) { const s = this.signal; if (s.aborted) return; s.aborted = true; s.reason = r; s.dispatchEvent(new Event('abort')); } }
// Copies for another place. `W` holds the classes of the world the copy is for.
const cloneTo = (o, W = G, moved = []) => {
  const seen = new Map(), no = v => { throw new DOMException(`${typeof v === 'function' ? String(v).slice(0, 60) : Object.prototype.toString.call(v)} could not be cloned.`, 'DataCloneError'); };
  const go = v => {
    if (typeof v === 'function' || typeof v === 'symbol') no(v);
    if (v === null || typeof v !== 'object') return v; if (seen.has(v)) return seen.get(v);
    const kind = Object.prototype.toString.call(v).slice(8, -1), keep = x => { seen.set(v, x); return x; };
    if (moved.includes(v) && kind !== 'ArrayBuffer') return keep(v);
    if (kind === 'ArrayBuffer') { const c = new W.ArrayBuffer(v.byteLength); new Uint8Array(c).set(new Uint8Array(v)); return keep(c); }
    if (ArrayBuffer.isView(v)) { const b = go(v.buffer); return keep(kind === 'DataView' ? new W.DataView(b, v.byteOffset, v.byteLength) : new W[kind](b, v.byteOffset, v.length)); }
    if (kind === 'Date') return keep(new Date(v.getTime())); if (kind === 'RegExp') return keep(new W.RegExp(v.source, v.flags)); if (kind === 'Boolean' || kind === 'Number' || kind === 'String') return keep(new W[kind](v.valueOf()));
    if (kind === 'Map') { const m = keep(new W.Map()); for (const [a, b] of [...v]) m.set(go(a), go(b)); return m; } if (kind === 'Set') { const m = keep(new W.Set()); for (const a of [...v]) m.add(go(a)); return m; }
    if (kind === 'Error') { const e = keep(new (W[v.name] || W.Error)(v.message)); e.stack = v.stack; return e; }
    if (Array.isArray(v)) { const a = keep(new W.Array(v.length)); for (const k of Object.keys(v)) a[k] = go(v[k]); return a; }
    if (v instanceof ImageData) return keep(new ImageData(new Uint8ClampedArray(v.data), v.width, v.height)); if (v instanceof Blob || v instanceof ImageBitmap || kind.startsWith('WebAssembly') || v instanceof DOMRect || v instanceof DOMMatrix || v instanceof DOMPoint) return keep(v);
    if (v instanceof Node || v instanceof EventTarget || kind === 'WeakMap' || kind === 'Promise') no(v);
    const c = keep(new W.Object()); for (const k of Object.keys(v)) c[k] = go(v[k]); return c;
  };
  return go(o);
};
// Messages arrive as soon as the running script ends, so a frame does not wait for them. A long exchange falls back to the timers.
let posts = 0, postsAt = -1;
const deliver = f => { const at = clock + filmNow; if (at !== postsAt) { postsAt = at; posts = 0; } if (++posts > 5000) later(f, 0, false, []); else Promise.resolve().then(() => run(f)); };
class MessageEvent extends Event { constructor(t, o = {}) { super(t, o); this.data = o.data ?? null; this.origin = o.origin || ''; this.ports = o.ports || []; this.source = o.source || null; } }
const listOf = o => Array.isArray(o) ? o : o?.transfer || [];
class MessagePort extends EventTarget {
  postMessage(d, o) { const to = this._to, c = cloneTo(d, G, listOf(o)); if (to) deliver(() => { const e = new MessageEvent('message', { data: c, ports: listOf(o).filter(x => x instanceof MessagePort) }); if (to._open) to.dispatchEvent(e); else (to._held ||= []).push(e); }); }
  start() { this._open = true; for (const e of this._held || []) this.dispatchEvent(e); this._held = null; } close() { this._to = null; } get onmessage() { return this._on || null; } set onmessage(f) { this._on = f; this.start(); }
}
class MessageChannel { constructor() { const a = this.port1 = new MessagePort(), b = this.port2 = new MessagePort(); a._to = b; b._to = a; } }
// A worker is a second global object that takes turns with the page.
class Worker extends EventTarget {
  constructor(u, o = {}) {
    super(); const url = modUrl(String(u)), [W, run1] = __realm(), me = this, code = H(READ, url); this._w = W; let gone = false; const ears = new EventTarget();
    if (code === null) { later(() => this.dispatchEvent(new Event('error')), 0, false, []); return; }
    const put = m => def(W, m); W.self = W; W.globalThis = W;
    for (const k of ['console', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'queueMicrotask', 'performance', 'crypto', 'atob', 'btoa', 'TextEncoder', 'TextDecoder', 'URL', 'URLSearchParams', 'Blob', 'File', 'FileReader', 'Headers', 'Request', 'Response', 'XMLHttpRequest', 'AbortController', 'AbortSignal', 'Event', 'EventTarget', 'CustomEvent', 'MessageEvent', 'MessageChannel', 'MessagePort', 'OffscreenCanvas', 'OffscreenCanvasRenderingContext2D', 'ImageData', 'ImageBitmap', 'createImageBitmap', 'Path2D', 'DOMMatrix', 'DOMPoint', 'DOMRect', 'DOMException', 'FontFace', 'Worker', 'navigator', 'ProgressEvent', 'reportError']) if (k in G) put({ [k]: G[k] });
    for (const k of ['WebGLRenderingContext', 'WebGL2RenderingContext']) Object.defineProperty(W, k, { get: () => G[k], configurable: true });
    wasmNow(W); W.Math.random = Math.random; W.Date = G.Date;
    const file = v => modUrl(String(v?.url ?? v), url);
    put({ location: new URL(url), WorkerGlobalScope: function () {}, DedicatedWorkerGlobalScope: function () {}, name: o.name || '', structuredClone: (x, t) => cloneTo(x, W, listOf(t)), fetch: (v, q) => fetch(file(v), q).then(r => { const own = r.arrayBuffer; r.arrayBuffer = () => own.call(r).then(b => cloneTo(b, W)); return r; }),
      importScripts: (...l) => { for (const v of l) { const t = H(READ, file(v)); if (t === null) throw new DOMException(`The script at '${v}' failed to load.`, 'NetworkError'); run1(t, file(v)); } },
      postMessage: (d, t) => { const c = cloneTo(d, G, listOf(t)); if (!gone) deliver(() => { if (!gone) me.dispatchEvent(new MessageEvent('message', { data: c })); }); }, close: () => { gone = true; },
      addEventListener: (t, f, q) => ears.addEventListener(t, f, q), removeEventListener: (t, f) => ears.removeEventListener(t, f), dispatchEvent: e => ears.dispatchEvent(e) });
    this._say = (d, t) => { const c = cloneTo(d, W, listOf(t)); if (!gone) deliver(() => { if (gone) return; const e = new MessageEvent('message', { data: c }); if (typeof W.onmessage === 'function') W.onmessage.call(W, e); ears.dispatchEvent(e); }); };
    this._stop = () => { gone = true; };
    deliver(() => { try { if (o.type === 'module') runModule(readModule(url + '#worker' + mods.size, code), run1); else run1(code, url); } catch (e) { H(LOG, 'worker error: ' + show([e])); const x = new Event('error'); x.message = String(e); me.dispatchEvent(x); } });
  }
  postMessage(d, t) { this._say?.(d, t); } terminate() { this._stop?.(); }
}
// WebAssembly answers at once here: the engine's own promises would wait for a loop that nobody turns.
const wasmNow = W => {
  const A = W.WebAssembly; if (!A) return; const { Module, Instance } = A, say = f => { try { return W.Promise.resolve(f()); } catch (e) { return W.Promise.reject(e); } };
  const bytes = b => { const v = viewOf(b), c = new W.Uint8Array(v.length); c.set(v); return c; }, make = (b, i) => { if (b instanceof Module) return new Instance(b, i); const module = new Module(bytes(b)); return { module, instance: new Instance(module, i) }; };
  A.compile = b => say(() => new Module(bytes(b))); A.instantiate = (b, i) => say(() => make(b, i));
  const from = (r, f) => W.Promise.resolve(r).then(r => { if (!r.ok) throw new A.CompileError('HTTP status code is not ok'); return r.arrayBuffer(); }).then(f);
  A.compileStreaming = r => from(r, b => new Module(bytes(b))); A.instantiateStreaming = (r, i) => from(r, b => make(b, i));
};
wasmNow(G);
// Watchers. They look when the page has settled and after every frame, as browsers look before they paint.
const lookers = new Set(); let lookSoon = false;
const look = () => { for (let n = 0; n < 8; n++) { let any = false; for (const o of [...lookers]) any = o._look() || any; if (!any) break; } };
const lookLater = o => { lookers.add(o); if (!lookSoon) { lookSoon = true; later(() => { lookSoon = false; look(); }, 0, false, []); } };
class ResizeObserver {
  constructor(f) { this._f = f; this._m = new Map(); }
  observe(el, o = {}) { this._m.set(el, { box: o.box || 'content-box', w: -1, h: -1 }); lookLater(this); } unobserve(el) { this._m.delete(el); } disconnect() { this._m.clear(); lookers.delete(this); }
  _look() {
    const l = [];
    for (const [el, was] of this._m) {
      let x = 0, y = 0, w = 0, h = 0, bw = 0, bh = 0;
      if (el._svg && el._tag !== 'svg') { const b = el.getBBox?.() || new DOMRect(); w = bw = b.width; h = bh = b.height; }
      else { const s = getComputedStyle(el), n = k => parseFloat(s.getPropertyValue(k)) || 0, there = standing(el), on = there && s.getPropertyValue('display') !== 'inline'; if (on || there && (el._svg || /^(img|canvas|video)$/.test(el._tag))) { x = n('padding-left'); y = n('padding-top'); const ex = x + n('padding-right') + n('border-left-width') + n('border-right-width'), ey = y + n('padding-bottom') + n('border-top-width') + n('border-bottom-width'), edge = s.getPropertyValue('box-sizing') === 'border-box'; bw = n('width') + (edge ? 0 : ex); bh = n('height') + (edge ? 0 : ey); w = Math.max(0, bw - ex); h = Math.max(0, bh - ey); } }
      const [a, b] = was.box === 'border-box' ? [bw, bh] : [w, h]; if (a === was.w && b === was.h) continue; const first = was.w < 0; was.w = a; was.h = b; if (first && !a && !b && !el.isConnected) continue;
      l.push({ target: el, contentRect: new DOMRect(x, y, w, h), contentBoxSize: [{ inlineSize: w, blockSize: h }], borderBoxSize: [{ inlineSize: bw, blockSize: bh }], devicePixelContentBoxSize: [{ inlineSize: Math.round(w), blockSize: Math.round(h) }] });
    }
    if (l.length) run(() => this._f.call(this, l, this)); return l.length > 0;
  }
}
class IntersectionObserver {
  constructor(f, o = {}) { this._f = f; this._m = new Map(); this.root = o.root || null; this.rootMargin = o.rootMargin || '0px 0px 0px 0px'; this.thresholds = [].concat(o.threshold ?? 0).map(Number).sort((a, b) => a - b); const m = this.rootMargin.trim().split(/\s+/); this._g = [m[0], m[1] ?? m[0], m[2] ?? m[0], m[3] ?? m[1] ?? m[0]]; }
  observe(el) { if (!this._m.has(el)) { this._m.set(el, -2); lookLater(this); } } unobserve(el) { this._m.delete(el); } disconnect() { this._m.clear(); lookers.delete(this); } takeRecords() { return []; }
  _look() {
    const l = [], r = this.root?.getBoundingClientRect ? this.root.getBoundingClientRect() : new DOMRect(0, 0, G.innerWidth, G.innerHeight), g = this._g.map((v, i) => parseFloat(v) * (v.endsWith('%') ? (i % 2 ? r.width : r.height) / 100 : 1) || 0), R = [r.left - g[3], r.top - g[0], r.right + g[1], r.bottom + g[2]];
    for (const [el, was] of this._m) {
      const b = el.getBoundingClientRect(); let c = [b.left, b.top, b.right, b.bottom]; const meet = (p, q) => [Math.max(p[0], q[0]), Math.max(p[1], q[1]), Math.min(p[2], q[2]), Math.min(p[3], q[3])];
      for (let p = el.parentElement; p && p !== this.root && p !== document.documentElement && p !== document.body; p = p.parentElement) if (!p._svg && getComputedStyle(p).getPropertyValue('overflow') !== 'visible') { const q = p.getBoundingClientRect(); c = meet(c, [q.left, q.top, q.right, q.bottom]); }
      c = meet(c, R); const on = c[2] >= c[0] && c[3] >= c[1] && standing(el), iw = on ? c[2] - c[0] : 0, ih = on ? c[3] - c[1] : 0, area = b.width * b.height, k = !on ? 0 : area ? iw * ih / area : 1;
      let at = 0; if (on) { while (at < this.thresholds.length && this.thresholds[at] <= k) at++; at = Math.max(at, k > 0 || !area || this.thresholds[0] === 0 ? 1 : 0); } const now = on ? at : -1; if (now === was) continue; this._m.set(el, now);
      l.push({ target: el, isIntersecting: on && at > 0, intersectionRatio: k, boundingClientRect: b, intersectionRect: on ? new DOMRect(c[0], c[1], iw, ih) : new DOMRect(), rootBounds: new DOMRect(R[0], R[1], R[2] - R[0], R[3] - R[1]), time: filmNow });
    }
    if (l.length) run(() => this._f.call(this, l, this)); return l.length > 0;
  }
}
// Changes of the tree are written down only while someone listens.
const minders = new Set();
// SVG animation elements (SMIL). They follow the film's time, each <svg> with a clock that scripts can stop and set.
const SMIL = 'animate,set,animateTransform,animateMotion';
let smilOn = null; const smilDone = new Map(), smilMotion = new Map(), smilClocks = new Map();
const smilTold = /^(fill|stroke|opacity|color|visibility|display|(fill|stroke|stop|flood)-opacity|(stop|flood|lighting)-color|stroke-(width|linecap|linejoin|miterlimit|dasharray|dashoffset)|fill-rule|clip-rule|font-size|font-weight|letter-spacing|word-spacing|text-anchor|filter|clip-path|mask|marker-(start|mid|end)|mix-blend-mode|vector-effect)$/;
const clockOf = s => {
  s = String(s).trim(); const c = /^(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)$/.exec(s); if (c) return (c[1] | 0) * 3600 + c[2] * 60 + +c[3];
  const m = /^([+-]?\s*(?:\d+\.?\d*|\.\d+))\s*(h|min|s|ms)?$/i.exec(s); return m ? parseFloat(m[1].replace(/\s/g, '')) * ({ h: 3600, min: 60, ms: 0.001 }[(m[2] || '').toLowerCase()] ?? 1) : NaN;
};
const smilClock = el => { let r = el; for (let p = el; p && p._svg; p = p.parentElement) if (p._tag === 'svg') r = p; let c = smilClocks.get(r); if (!c) smilClocks.set(r, c = { late: 0, stop: null }); return c; };
const clockNow = c => c.stop ?? filmNow / 1000 - c.late;
const smilTimes = (a, name, spans) => {
  const out = [...(name === 'begin' ? a._begun || [] : a._ended || [])], raw = a.getAttribute(name);
  for (const p of (raw ?? (name === 'begin' ? '0s' : '')).split(';')) {
    const s = p.trim(); if (!s) continue;
    const t = clockOf(s); if (t === t) { out.push(t); continue; }
    const m = /^(.+?)\.(begin|end|repeat\((\d+)\))\s*([+-].+)?$/.exec(s); if (!m) continue;
    const by = m[4] ? clockOf(m[4]) : 0, x = spans.get(document.getElementById(m[1].replace(/\\/g, '')));
    if (x) for (const i of x.list) { const v = m[2] === 'begin' ? i.b : m[2] === 'end' ? i.e : i.b + x.dur * m[3]; if (v < Infinity && (m[2] !== 'end' || i.e <= x.now) && (m[3] === undefined || v <= i.e)) out.push(v + by); }
  }
  return out.sort((x, y) => x - y);
};
const smilLasts = a => {
  const count = a.getAttribute('repeatCount'), whole = a.getAttribute('repeatDur'); let d = clockOf(a.getAttribute('dur') ?? 'x'); if (!(d > 0)) d = Infinity;
  const n = count === null ? NaN : count === 'indefinite' ? Infinity : parseFloat(count), w = whole === null ? NaN : whole === 'indefinite' ? Infinity : clockOf(whole);
  let all = d === Infinity ? (w === w ? w : Infinity) : n !== n && w !== w ? d : Math.min(n === n ? n * d : Infinity, w === w ? w : Infinity);
  const least = clockOf(a.getAttribute('min') ?? 'x'), most = clockOf(a.getAttribute('max') ?? 'x');
  if (most > 0 && !(least > most)) all = Math.min(all, most); if (least > 0 && !(least > most)) all = Math.max(all, least);
  return [d, all];
};
const smilSpans = (a, all, now, spans) => {
  const starts = smilTimes(a, 'begin', spans), ends = smilTimes(a, 'end', spans), again = a.getAttribute('restart'), list = [];
  for (const b of starts) {
    if (b > now) break; const last = list[list.length - 1];
    if (last && (b === last.b || again === 'never' || (again === 'whenNotActive' && b < last.e))) continue;
    if (last && b < last.e) last.e = b;
    const cut = ends.find(x => x >= b); if (a.hasAttribute('end') && cut === undefined && ends.length && !/[a-z]\./i.test(a.getAttribute('end'))) continue;
    list.push({ b, e: Math.min(b + all, cut ?? Infinity) });
  }
  return list;
};
const inkOf = s => { s = String(s).trim(); if (!/^(#|rgb|hsl|[a-z]+$)/i.test(s) || /^(none|inherit|currentcolor|auto)$/i.test(s)) return null; const v = H(COLOR, s); return v ? [v[0] * 255, v[1] * 255, v[2] * 255, v[3]] : null; };
const inkText = v => `rgba(${v.slice(0, 3).map(x => Math.round(Math.min(255, Math.max(0, x)))).join(', ')}, ${Math.min(1, Math.max(0, v[3]))})`;
const cutUp = s => { const n = [], w = String(s).replace(/[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi, x => { n.push(+x); return '\u0001'; }); return [n, w.replace(/[\s,]+/g, ' ').trim()]; };
const joinUp = (n, w) => { let i = 0; return w.replace(/\u0001/g, () => ' ' + +n[i++].toFixed(5)); };
/// Works on the numbers of two values that are written the same way, or on two colors. Null when they have nothing in common.
const both = (a, b, f) => {
  const [n, w] = cutUp(a), [m, x] = cutUp(b); if (n.length && n.length === m.length && w.replace(/ /g, '') === x.replace(/ /g, '') && w[0] !== '#' && !/^(rgb|hsl)/i.test(w)) return joinUp(n.map((v, i) => f(v, m[i])), x);
  if (n.length === 1 && m.length === 1 && (w === '\u0001' || x === '\u0001')) return joinUp([f(n[0], m[0])], w.length > x.length ? w : x);
  const p = inkOf(a), q = p && inkOf(b); return q ? inkText(p.map((v, i) => f(v, q[i]))) : null;
};
const apart = (a, b) => { const p = inkOf(a), q = p && inkOf(b); const [n, m] = q ? [p, q] : [cutUp(a)[0], cutUp(b)[0]]; return Math.hypot(...n.map((v, i) => v - (m[i] ?? 0))); };
const bend = (k, x) => { const [x1, y1, x2, y2] = k, at = (a, b, t) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t; let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (at(x1, x2, m) < x) lo = m; else hi = m; } return at(y1, y2, (lo + hi) / 2); };
const smilList = (a, n) => { const v = a.getAttribute(n); return v === null ? null : v.split(';').map(x => x.trim()).filter((x, i, l) => x || i < l.length - 1); };
/// Which of n values holds at p, and how far it is on the way to the next.
const smilPlace = (a, how, n, p, far) => {
  let t = smilList(a, 'keyTimes')?.map(Number); if (t && (t.length !== n || t[0] !== 0 || how === 'paced')) t = null;
  if (how === 'discrete') { if (t) { let i = 0; while (i + 1 < n && t[i + 1] <= p) i++; return [i, 0]; } return [Math.min(n - 1, Math.floor(p * n)), 0]; }
  if (how === 'paced') { const d = []; let sum = 0; for (let i = 0; i + 1 < n; i++) { sum += far(i); d.push(sum); } if (sum > 0) t = [0, ...d.map(x => x / sum)]; }
  t ??= Array.from({ length: n }, (_, i) => i / (n - 1));
  let i = 0; while (i + 2 < n && t[i + 1] <= p) i++;
  let q = t[i + 1] > t[i] ? Math.min(1, Math.max(0, (p - t[i]) / (t[i + 1] - t[i]))) : 1;
  if (how === 'spline') { const k = smilList(a, 'keySplines')?.[i]?.split(/[\s,]+/).map(Number); if (k?.length === 4) q = bend(k, q); }
  return [i, q];
};
const smilValue = (a, p, turn, under) => {
  const kind = a._tag === 'animateTransform' ? a.getAttribute('type') || 'translate' : '', from = a.getAttribute('from'), to = a.getAttribute('to'), by = a.getAttribute('by');
  let v = smilList(a, 'values'), sum = a.getAttribute('additive') === 'sum', how = a.getAttribute('calcMode') || 'linear', climbs = a.getAttribute('accumulate') === 'sum';
  if (a._tag === 'set') { v = [to ?? '']; sum = climbs = false; }
  else if (!v) { if (to !== null) { v = [from ?? under, to]; if (from === null) sum = climbs = false; } else if (by !== null) { if (from !== null) v = [from, both(from, by, (x, y) => x + y) ?? by]; else { sum = true; v = [both(by, by, () => 0) ?? by, by]; } } else return null; }
  if (kind) v = v.map(s => { const n = cutUp(s)[0]; if (kind === 'scale') n[1] ??= n[0]; if (kind === 'translate') n[1] ??= 0; if (kind === 'rotate') { n[1] ??= 0; n[2] ??= 0; } return n.join(' '); });
  if (!v.length) return null;
  let r = v[0];
  if (v.length > 1) { const [i, q] = smilPlace(a, how, v.length, p, i => kind === 'rotate' ? Math.abs(parseFloat(v[i]) - parseFloat(v[i + 1])) : apart(v[i], v[i + 1])); r = q === 0 && how === 'discrete' ? v[i] : both(v[i], v[i + 1], (x, y) => x + (y - x) * q) ?? v[q < 0.5 ? i : i + 1]; }
  if (climbs && turn) r = both(r, v[v.length - 1], (x, y) => x + y * turn) ?? r;
  if (kind) { r = `${kind}(${r})`; return sum && under ? `${under} ${r}` : r; }
  return sum && under ? both(under, r, (x, y) => x + y) ?? r : r;
};
const smilPath = d => { let p = smilMotion.get(d); if (!p) { p = document.createElementNS(SVGNS, 'path'); H(SETATTR, p._id, 'd', d); p._all = p.getTotalLength(); smilMotion.set(d, p); } return p; };
const smilMove = (a, p) => {
  const m = [...a.children].find(x => x._tag === 'mpath'), way = m && document.getElementById((m.getAttribute('href') ?? m.getAttribute('xlink:href') ?? '').slice(1));
  let d = way?.getAttribute('d') ?? a.getAttribute('path'), how = a.getAttribute('calcMode') || 'paced', at = p; const keys = smilList(a, 'keyPoints')?.map(Number);
  let dots = null; if (!d) { const l = smilList(a, 'values') ?? (a.hasAttribute('to') ? [a.getAttribute('from') ?? '0,0', a.getAttribute('to')] : a.hasAttribute('by') ? ['0,0', a.getAttribute('by')] : null); if (!l) return null; dots = l.map(x => cutUp(x)[0]); if (dots.length < 2) dots.push(dots[0]); d = 'M' + dots.map(x => `${x[0]},${x[1] ?? 0}`).join('L'); }
  const path = smilPath(d);
  if (keys?.length && how !== 'paced') { const [i, q] = keys.length > 1 ? smilPlace(a, how, keys.length, p) : [0, 0]; at = keys[i] + ((keys[i + 1] ?? keys[i]) - keys[i]) * q; }
  else if (dots && how !== 'paced') { const [i, q] = smilPlace(a, how, dots.length, p); let s = 0, n = 0; for (let k = 0; k + 1 < dots.length; k++) { const l = Math.hypot(dots[k + 1][0] - dots[k][0], (dots[k + 1][1] ?? 0) - (dots[k][1] ?? 0)); if (k < i) s += l; else if (k === i) n = l; } at = path._all ? (s + n * q) / path._all : 0; }
  const l = at * path._all, o = path.getPointAtLength(l), turn = a.getAttribute('rotate') || '0'; let deg = parseFloat(turn) || 0;
  if (/^auto/.test(turn)) { const e = Math.min(0.05, path._all / 100), q = path.getPointAtLength(Math.max(0, l - (l + e > path._all ? e : 0))), r = path.getPointAtLength(Math.min(path._all, l + (l + e > path._all ? 0 : e))); deg = Math.atan2(r.y - q.y, r.x - q.x) * 180 / Math.PI + (turn === 'auto-reverse' ? 180 : 0); }
  return `translate(${+o.x.toFixed(5)} ${+o.y.toFixed(5)})${deg ? ` rotate(${+deg.toFixed(5)})` : ''}`;
};
const smil = () => {
  const list = [...document.querySelectorAll(SMIL)]; if (!list.length && !smilDone.size) return;
  const spans = new Map(); for (const a of list) { const [dur, all] = smilLasts(a); spans.set(a, { list: [], dur, all, now: clockNow(smilClock(a)) }); }
  // A start can wait for the end of another, so this goes on until nothing new comes.
  for (let n = 0, more = true; more && n < 400; n++) { more = false; for (const [a, x] of spans) { const l = smilSpans(a, x.all, x.now, spans); if (l.length !== x.list.length || l.some((i, k) => i.b !== x.list[k].b || i.e !== x.list[k].e)) { x.list = l; more = true; } } }
  const live = [];
  list.forEach((a, order) => {
    const x = spans.get(a), i = x.list[x.list.length - 1]; if (!i) return;
    const on = x.now < i.e; if (!on && a.getAttribute('fill') !== 'freeze') return;
    const past = on ? x.now - i.b : i.e - i.b; let turn = x.dur === Infinity ? 0 : Math.floor(past / x.dur + 1e-9), p = x.dur === Infinity ? 0 : Math.max(0, past / x.dur - turn);
    if (!on && turn > 0 && p < 1e-6) { turn--; p = 1; }
    const ref = a.getAttribute('href') ?? a.getAttribute('xlink:href'), el = ref ? document.getElementById(ref.slice(1)) : a.parentElement;
    if (el) live.push({ a, el, b: i.b, order, p, turn });
  });
  live.sort((x, y) => x.b - y.b || x.order - y.order);
  const now = new Map(), put = (el, n) => { let m = now.get(el); if (!m) now.set(el, m = new Map()); let v = m.get(n); if (!v) { const had = smilDone.get(el)?.get(n), told = smilTold.test(n), is = told ? null : el.getAttribute(n), base = had && (told || had.v === is) ? had.base : told ? el.getAttribute(n) ?? getComputedStyle(el).getPropertyValue(n) : is; m.set(n, v = { base, v: base, told, move: '' }); } return v; };
  for (const { a, el, p, turn } of live) {
    if (a._tag === 'animateMotion') { const v = smilMove(a, p); if (v) put(el, 'transform').move = v; continue; }
    const n = a.getAttribute('attributeName') || (a._tag === 'animateTransform' ? 'transform' : ''); if (!n) continue;
    const c = put(el, n), v = smilValue(a, p, turn, c.v ?? ''); if (v !== null) c.v = v;
  }
  for (const [el, m] of smilDone) for (const [n, c] of m) if (!now.get(el)?.has(n)) { if (c.told) { now.has(el) || now.set(el, new Map()); } else if (el.getAttribute(n) === c.v) c.base === null ? H(DROPATTR, el._id, n) : H(SETATTR, el._id, n, c.base); }
  for (const [el, m] of now) {
    let css = '';
    for (const [n, c] of m) { if (c.move) c.v = `${c.move} ${c.v ?? ''}`.trim(); if (c.told) css += `${n}:${c.v};`; else if (el.getAttribute(n) !== c.v) H(SETATTR, el._id, n, c.v ?? ''); }
    if ((el._smil || '') !== css) { el._smil = css; H(MOTION, el._id, null, css); }
    if (m.size) smilDone.set(el, m); else smilDone.delete(el);
  }
  for (const el of [...smilDone.keys()]) if (!now.has(el)) smilDone.delete(el);
};
class SVGAnimationElement extends SVGElement {
  get targetElement() { const h = this.getAttribute('href') ?? this.getAttribute('xlink:href'); return h ? document.getElementById(h.slice(1)) : this.parentElement; }
  beginElement() { this.beginElementAt(0); } beginElementAt(s) { (this._begun ??= []).push(clockNow(smilClock(this)) + (+s || 0)); smilOn = true; }
  endElement() { this.endElementAt(0); } endElementAt(s) { (this._ended ??= []).push(clockNow(smilClock(this)) + (+s || 0)); smilOn = true; }
  getCurrentTime() { return clockNow(smilClock(this)); } getSimpleDuration() { const d = clockOf(this.getAttribute('dur') ?? 'x'); if (!(d > 0)) throw new DOMException('No duration', 'NotSupportedError'); return d; }
}
Object.assign(SVGSVGElement.prototype, {
  pauseAnimations() { const c = smilClock(this); c.stop ??= clockNow(c); }, unpauseAnimations() { const c = smilClock(this); if (c.stop !== null) { c.late = filmNow / 1000 - c.stop; c.stop = null; } },
  animationsPaused() { return smilClock(this).stop !== null; }, getCurrentTime() { return clockNow(smilClock(this)); },
  setCurrentTime(s) { const c = smilClock(this); if (c.stop !== null) c.stop = +s; else c.late = filmNow / 1000 - s; if (smilOn && !firing) smil(); },
});
// Shadow trees. The engine holds one tree, the one that is drawn: a host holds its shadow, and what the host held sits in the slots.
// The getters below show pages the two trees they expect. They are only put in place when the first shadow is made.
const hosts = new Set(); let slotsOld = false;
class ShadowRoot extends DocumentFragment {
  get host() { return this._host_; } get parentNode() { return null; } get parentElement() { return null; } get activeElement() { return null; } get nodeName() { return '#document-fragment'; }
  get innerHTML() { return H(HTML, this._id); } set innerHTML(v) { this.textContent = ''; const f = wrap(H(PARSE, String(v ?? ''), 0)); this.appendChild(f); }
  setHTMLUnsafe(v) { this.innerHTML = v; } getAnimations() { return document.getAnimations().filter(a => a.effect?.target?.getRootNode() === this); }
  get adoptedStyleSheets() { return this._sheets || []; } set adoptedStyleSheets(l) { this._sheets = [...l]; for (const s of l) s._users_.add(this); this._own ??= document.createElement('style'); H(INSERT, this._id, this._own._id, null); this._sheetIs(); }
  _sheetIs() { this._own.textContent = this._sheets.map(s => s._text).join('\n'); }
  get childNodes() { return Reflect.get(Node.prototype, 'childNodes', this).filter(n => n !== this._own); }
}
class HTMLSlotElement extends HTMLElement { assignedNodes() { fillSlots(); return [...(this._held || [])]; } assignedElements() { return this.assignedNodes().filter(n => n.nodeType === 1); } get name() { return this.getAttribute('name') || ''; } set name(v) { this.setAttribute('name', v); } }
const fillSlots = () => {
  if (!slotsOld) return; slotsOld = false;
  for (const h of hosts) {
    const slots = h._root.querySelectorAll('slot'), by = new Map();
    for (const s of slots) { Object.setPrototypeOf(s, HTMLSlotElement.prototype); const n = s.getAttribute('name') || ''; if (!by.has(n)) by.set(n, s); }
    const want = new Map(slots.map(s => [s, []]));
    for (const n of h._light) { const s = n.nodeType === 1 || n.nodeType === 3 ? by.get(n.nodeType === 1 ? n.getAttribute('slot') || '' : '') : null; (want.get(s) || h._over).push(n); }
    for (const [s, l] of want) {
      const had = s._held || []; if (had.length === l.length && had.every((x, i) => x === l[i] && x._physical === s)) continue;
      if (l.length && !had.length) { s._spare = physicalKids(s).filter(x => !x._lightOf); for (const x of s._spare) H(DETACH, x._id); }
      for (const x of l) { H(INSERT, s._id, x._id, null); x._physical = s; if (x.nodeType === 1) H(SETATTR, x._id, 'kilat-in', String(h._root._id)); }
      if (!l.length && had.length) for (const x of s._spare || []) H(INSERT, s._id, x._id, null);
      s._held = l; const e = new Event('slotchange', { bubbles: true }); queueMicrotask(() => s.dispatchEvent(e));
    }
    for (const n of h._over) if (n._physical !== h._rest) { H(INSERT, h._rest._id, n._id, null); n._physical = h._rest; if (n.nodeType === 1) H(DROPATTR, n._id, 'kilat-in'); }
    h._over = [];
  }
};
let physicalKids = null;
const splitTrees = () => {
  H(SHADOW, 0);
  const N = Node.prototype, own = k => { let p = N; const d = Object.getOwnPropertyDescriptor(p, k); return d.get; }, kidsOf = own('childNodes'), up = own('parentNode'), next = own('nextSibling'), prev = own('previousSibling');
  physicalKids = n => kidsOf.call(n);
  const get = (o, k, g, s) => { const d = Object.getOwnPropertyDescriptor(o, k); Object.defineProperty(o, k, { get: g, set: s || d?.set, configurable: true }); };
  const seenKids = n => n._light ? list(n._light.map(x => x._id)) : n._held?.length ? list((n._spare || []).map(x => x._id)) : kidsOf.call(n);
  get(N, 'childNodes', function () { return seenKids(this); });
  get(N, 'firstChild', function () { return seenKids(this)[0] ?? null; }); get(N, 'lastChild', function () { return seenKids(this).at(-1) ?? null; });
  get(N, 'parentNode', function () { return this._lightOf || up.call(this); }); get(N, 'parentElement', function () { const p = this.parentNode; return p && p.nodeType === 1 ? p : null; });
  const beside = (n, d, f) => { const h = n._lightOf; return h ? h._light[h._light.indexOf(n) + d] ?? null : f.call(n); };
  get(N, 'nextSibling', function () { return beside(this, 1, next); }); get(N, 'previousSibling', function () { return beside(this, -1, prev); });
  const put = N.insertBefore, drop = N.remove, part = n => { const h = n._lightOf; if (h) { h._light.splice(h._light.indexOf(n), 1); n._lightOf = n._physical = null; if (n.nodeType === 1) H(DROPATTR, n._id, 'kilat-in'); slotsOld = true; } };
  N.insertBefore = function (c, ref) {
    const some = c.nodeType === 11 ? c.childNodes : [c]; for (const x of some) part(x);
    if (!this._light) { if (hosts.size) slotsOld = true; const r = put.call(this, c, ref); fillSlots(); return r; }
    const at = ref ? this._light.indexOf(ref) : this._light.length; put.call(this._rest, c, null);
    this._light.splice(at < 0 ? this._light.length : at, 0, ...some); for (const x of some) { x._lightOf = this; x._physical = null; } slotsOld = true; fillSlots(); return c;
  };
  N.remove = function () { part(this); drop.call(this); fillSlots(); };
  for (const [k, d] of [['textContent', Object.getOwnPropertyDescriptor(N, 'textContent')], ['innerHTML', Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML')]]) Object.defineProperty(k === 'innerHTML' ? Element.prototype : N, k, { configurable: true,
    get() { return this._light ? this._light.map(x => k === 'innerHTML' && x.nodeType === 1 ? x.outerHTML : x.textContent).join('') : d.get.call(this); },
    set(v) { if (!this._light) { d.set.call(this, v); if (hosts.size) { slotsOld = true; fillSlots(); } return; } for (const x of [...this._light]) x.remove(); if (v != null && v !== '') this.appendChild(k === 'innerHTML' ? wrap(H(PARSE, String(v), 0)) : document.createTextNode(String(v))); } });
  const set = Element.prototype.setAttribute; Element.prototype.setAttribute = function (n, v) { set.call(this, n, v); if (n === 'slot' || (n === 'name' && this._tag === 'slot')) { slotsOld = true; fillSlots(); } };
  N.getRootNode = function (o) { let n = this; for (;;) { const p = n.parentNode; if (p) n = p; else if (o?.composed && n._host_) n = n._host_; else return n; } };
};
const hang = (host, o) => {
  if (!physicalKids) splitTrees();
  const root = wrap(H(MAKE, 'kilat-shadow', 0)), rest = wrap(H(MAKE, 'kilat-rest', 0)), light = physicalKids(host);
  Object.setPrototypeOf(root, ShadowRoot.prototype); Object.assign(root, { _host_: host, mode: o.mode || 'open', delegatesFocus: !!o.delegatesFocus, slotAssignment: 'named' });
  for (const n of light) H(INSERT, rest._id, n._id, null);
  H(INSERT, host._id, root._id, null); H(INSERT, host._id, rest._id, null); H(SETATTR, host._id, 'kilat-host', String(root._id));
  Object.assign(host, { _root: root, _rest: rest, _light: [...light], _over: [] }); for (const n of light) { n._lightOf = host; n._physical = null; }
  hosts.add(host); slotsOld = true; fillSlots(); return root;
};
// A page in a frame is drawn as a shadow tree of the <iframe>, with styles of its own. Its scripts get a document that looks no further.
const openFrame = el => {
  if (el._root && !el._stale) return; el._stale = false; for (const x of [...(el._root?.childNodes ?? [])]) x.remove(); el._doc = el._win = null; let code = el.getAttribute('srcdoc'); const src = el.getAttribute('src') || '';
  if (code === null && (/^data:text\/html/i.test(src) || (/\.html?([?#]|$)/i.test(src) && !/^(\w+:)?\/\//.test(src)))) code = H(READ, src.startsWith('data:') ? src : src.replace(/[?#].*$/, ''));
  if (!code) return;
  const f = wrap(H(PARSE, code, 0)), had = f.querySelector('body'), root = el._root || hang(el, { mode: 'closed' }), html = wrap(H(MAKE, 'html', 0)), body = wrap(H(MAKE, 'body', 0)), was = f.querySelector('html');
  for (const [a, b] of [[was, html], [had, body]]) if (a) for (const n of a.getAttributeNames()) H(SETATTR, b._id, n, a.getAttribute(n));
  for (const s of f.querySelectorAll('script')) s._ran = true; const w = el.clientWidth, h = el.clientHeight, first = [...f.querySelectorAll('style,link,script')].filter(x => !had || !had.contains(x));
  const lengths = t => t.replace(/(-?\d*\.?\d+)(vw|vh|vmin|vmax)\b/g, (_, n, u) => n * (u === 'vw' ? w : u === 'vh' ? h : u === 'vmin' ? Math.min(w, h) : Math.max(w, h)) / 100 + 'px');
  for (const s of f.querySelectorAll('style')) s.textContent = lengths(s.textContent.replace(/:root\b/g, 'html').replace(/@media\b([^{};]*)\{/gi, (_, q) => mediaHolds(q, w, h) ? '@media all{' : '@media print{'));
  for (const x of f.querySelectorAll('[style*="v"]')) x.setAttribute('style', lengths(x.getAttribute('style')));
  if (had) for (const x of first) html.appendChild(x);
  for (const x of [...(had || f).childNodes]) if (!/^(title|meta|head)$/.test(x._tag)) body.appendChild(x);
  html.appendChild(body); root.appendChild(html);
  html.style.cssText = 'font-kilat-framed:1;display:flow-root;min-height:100%;font-family:initial;font-size:16px;font-weight:400;font-style:normal;color:#000;text-align:left;line-height:normal;letter-spacing:normal;white-space:normal;' + (html.getAttribute('style') || '');
  const doc = { body, documentElement: html, readyState: 'complete', defaultView: null, createElement: t => document.createElement(t), createElementNS: (n, t) => document.createElementNS(n, t), createTextNode: t => document.createTextNode(t), getElementById: i => root.querySelector('#' + CSS.escape(i)), querySelector: s => root.querySelector(s), querySelectorAll: s => root.querySelectorAll(s), getElementsByTagName: t => root.querySelectorAll(t), getElementsByClassName: c => root.getElementsByClassName(c), addEventListener: (n, fn) => n === 'DOMContentLoaded' ? later(fn, 0, false, []) : body.addEventListener(n, fn), removeEventListener() {}, head: html };
  const win = new Proxy({ document: doc, innerWidth: w, innerHeight: h, matchMedia: q => new MediaQueryList(String(q), w, h), parent: G, top: G, frameElement: el }, { get: (t, k) => k === 'window' || k === 'self' || k === 'globalThis' ? win : k in t ? t[k] : typeof G[k] === 'function' && !/^[A-Z]/.test(String(k)) ? G[k].bind(G) : G[k], has: () => true }); doc.defaultView = win;
  el._doc = doc; el._win = win;
  for (const s of root.querySelectorAll('script')) { s._ran = true; const u = s.getAttribute('src'), t = u ? H(READ, u) : s.textContent; if (t && !/module|json/.test(s.getAttribute('type') || '')) run(() => new Function('__w', `with (__w) { ${t}\n}`)(win)); }
  // The background of a page's body covers the whole frame.
  const look = getComputedStyle(html), mine = getComputedStyle(body); if (look.backgroundColor === 'rgba(0, 0, 0, 0)' && look.backgroundImage === 'none') { html.style.backgroundColor = mine.backgroundColor; if (mine.backgroundImage !== 'none') { const pic = mine.backgroundImage, size = mine.backgroundSize; html.style.minHeight = '0'; const tall = html.offsetHeight; html.style.minHeight = '100%'; html.style.backgroundImage = pic; html.style.backgroundSize = /^auto( auto)?$/.test(size) && /gradient\(/.test(pic) ? `100% ${tall}px` : size; html.style.backgroundRepeat = mine.backgroundRepeat; html.style.backgroundPosition = mine.backgroundPosition; } body.style.background = 'none'; }
  later(() => el.dispatchEvent(new Event('load')), 0, false, []);
};
// A frame that comes onto the page, or gets another address or text there, opens once the script that did it has ended, as in a browser: then it knows its size. Whoever looks into it before that opens it at once.
const reframe = el => { if (el._stale || !el.isConnected) return; el._stale = true; later(() => { if (el._stale && el.isConnected) openFrame(el); el._stale = false; }, 0, false, []); };
class HTMLIFrameElement extends HTMLElement { get contentDocument() { openFrame(this); return this._doc || null; } get contentWindow() { openFrame(this); return this._win || null; } }
// The elements, each with its fields that are attributes. What a script writes into `cell.colSpan` or `el.ariaPressed` stands in the page afterwards, so selectors and the layout see it. Names, first values and limits are those of Chrome 158.
// First the class and its tags. After a field: ? it is there or not, * null takes it away, ! it says true or false, ~ any number, ' the word it says without one, : a whole number with what it says without one and the lowest and highest. After = the attribute, where that has another name.
const FIELDS = {
  Element: `elementTiming role* ${'Atomic AutoComplete BrailleLabel BrailleRoleDescription Busy Checked ColCount ColIndex ColIndexText ColSpan Current Description Disabled Expanded HasPopup Hidden Invalid KeyShortcuts Label Level Live Modal MultiLine MultiSelectable Orientation Placeholder PosInSet Pressed ReadOnly Relevant Required RoleDescription RowCount RowIndex RowIndexText RowSpan Selected SetSize Sort ValueMax ValueMin ValueNow ValueText'.split(' ').map(w => `aria${w}*=aria-${w.toLowerCase()}`).join(' ')}`,
  HTMLElement: "accessKey autocapitalize autofocus? contentEditable'inherit dir draggable! enterKeyHint hidden? inert? inputMode lang spellcheck! tabIndex:-1 title",
  'Anchor a': 'download href hreflang name ping referrerPolicy rel tabIndex:0 target type', 'Area area': 'alt coords download href rel shape tabIndex:0 target', 'Audio audio': '', 'Base base': 'href target', 'Body body': 'aLink background bgColor link text vLink', 'BR br': 'clear',
  'Button button': "disabled? formNoValidate? name tabIndex:0 type'submit value", 'Canvas canvas': '', 'Data data': 'value', 'DataList datalist': '', 'Details details': 'name open?', 'Dialog dialog': 'open?', 'Div div': 'align', 'DList dl': 'compact?', 'Embed embed': 'height name src type width',
  'FieldSet fieldset': 'disabled? name', 'Form form': "acceptCharset=accept-charset action autocomplete'on enctype method'get name noValidate? target", 'Head head': '', 'Heading h1 h2 h3 h4 h5 h6': 'align', 'HR hr': 'align color noShade? size width', 'Html html': '',
  'IFrame iframe': 'allow allowFullscreen? height loading name referrerPolicy sandbox src srcdoc tabIndex:0 width', 'Image img': "align alt border crossOrigin* decoding'auto fetchPriority'auto height:0:0 hspace:0:0 isMap? loading'auto longDesc name referrerPolicy sizes src srcset useMap vspace:0:0 width:0:0",
  'Input input': 'accept align alt autocomplete checked? defaultChecked?=checked defaultValue=value disabled? height:0:0 max maxLength:-1:0 min minLength:-1:0 multiple? name pattern placeholder readOnly? required? size:20:1 src step tabIndex:0 type width:0:0',
  'Label label': 'htmlFor=for', 'Legend legend': 'align', 'LI li': 'type value:0', 'Link link': 'as crossOrigin* disabled? href hreflang imageSizes imageSrcset integrity media referrerPolicy rel sizes type', 'Map map': 'name', 'Media': "autoplay? controls? crossOrigin* defaultMuted?=muted loop? muted? preload'metadata src", 'Menu menu': 'compact?',
  'Meta meta': 'content httpEquiv=http-equiv media name', 'Meter meter': 'high~ low~ max~ min~ optimum~ value~', 'Mod del ins': 'cite dateTime', 'Object object': 'data height name type useMap width', 'OList ol': 'compact? reversed? start:1 type', 'OptGroup optgroup': 'disabled? label', 'Option option': 'defaultSelected?=selected disabled? label selected? value',
  'Output output': 'htmlFor=for name', 'Paragraph p': 'align', 'Picture picture': '', 'Pre pre': 'width:0', 'Progress progress': 'max~ value~', 'Quote blockquote q': 'cite', 'Script script': 'charset crossOrigin* integrity src type', 'Select select': 'autocomplete disabled? multiple? name required? size:0:0 tabIndex:0', 'Slot slot': 'name',
  'Source source': 'height:0:0 media sizes src srcset type width:0:0', 'Span span': '', 'Style style': 'media type', 'Table table': 'align bgColor border cellPadding cellSpacing frame rules summary width', 'TableCaption caption': 'align', 'TableCell td th': 'abbr align bgColor colSpan:1:1:1000 headers height noWrap? rowSpan:1:0:65534 scope vAlign width',
  'TableCol col colgroup': 'align span:1:1:1000 vAlign width', 'TableRow tr': 'align bgColor vAlign', 'TableSection tbody tfoot thead': 'align vAlign', 'Template template': '', 'TextArea textarea': 'autocomplete cols:20:1 disabled? maxLength:-1:0 minLength:-1:0 name placeholder readOnly? required? rows:2:1 tabIndex:0 wrap', 'Time time': 'dateTime', 'Title title': '',
  'Track track': "default? kind'subtitles label src srclang", 'UList ul': 'compact? type', 'Unknown': '', 'Video video': 'height:0:0 playsInline? poster width:0:0',
};
const CLASSES = { Element, HTMLElement, HTMLAnchorElement, HTMLAudioElement, HTMLCanvasElement, HTMLIFrameElement, HTMLImageElement, HTMLInputElement, HTMLLinkElement, HTMLMediaElement, HTMLMeterElement, HTMLOptionElement, HTMLOutputElement, HTMLProgressElement, HTMLScriptElement, HTMLSelectElement, HTMLSlotElement, HTMLStyleElement, HTMLTableElement, HTMLTableCellElement, HTMLTableRowElement, HTMLTableSectionElement, HTMLTemplateElement, HTMLTextAreaElement, HTMLVideoElement };
const field = (to, said) => {
  const [, name, kind, none, attr = name.toLowerCase()] = /^(\w+)([^\w=]?)([^=]*)=?(.+)?$/.exec(said), [first, low = -Infinity, high = Infinity] = none.split(':').map(Number);
  const flag = { get() { return this.hasAttribute(attr); }, set(v) { this.toggleAttribute(attr, !!v); } }, text = { get() { return this.getAttribute(attr) ?? none; }, set(v) { this.setAttribute(attr, v); } };
  const { get, set } = { '?': flag, '*': { get() { return this.getAttribute(attr); }, set(v) { if (v === null || v === undefined) this.removeAttribute(attr); else this.setAttribute(attr, v); } }, '!': { get() { return this.getAttribute(attr) === 'true'; }, set(v) { this.setAttribute(attr, !!v); } },
    '~': { set(v) { v = +v; if (v - v !== 0) throw new TypeError('The provided double value is non-finite.'); this.setAttribute(attr, v); } }, ':': { get() { const v = parseInt(this.getAttribute(attr), 10); return v >= low ? Math.min(v, high) : first; }, set(v) { v = Math.trunc(v) || 0; this.setAttribute(attr, v < low ? first : v); } } }[kind] ?? text;
  // A class that works its answer out itself keeps it.
  Object.defineProperty(to, name, { get: Object.getOwnPropertyDescriptor(to, name)?.get ?? get, set, enumerable: true, configurable: true });
};
for (const [who, fields] of Object.entries(FIELDS)) {
  const [name, ...tags] = who.split(' '), n = name in CLASSES ? name : `HTML${name}Element`, C = CLASSES[n] ??= { [n]: class extends HTMLElement {} }[n];
  for (const f of fields.split(' ').filter(Boolean)) field(C.prototype, f); for (const t of tags) classes[t] = C;
}
/// A drawing in an <object> or <embed> is a picture. When it cannot be read, what stands inside the <object> shows.
const openObject = el => {
  const src = el.getAttribute(el._tag === 'object' ? 'data' : 'src') || ''; if (el._root || !(/\.(svg|png|jpe?g|webp|gif|avif)([?#]|$)/i.test(src) || /^(data:)?image\//i.test(src) || /^image\//.test(el.getAttribute('type') || ''))) return;
  const i = document.createElement('img'); i.setAttribute('src', src); if (!i.naturalWidth) return;
  const s = getComputedStyle(el), set = n => el.hasAttribute(n) || el.style[n]; const root = hang(el, { mode: 'closed' }); i.style.cssText = `display:block;object-fit:contain;width:${set('width') ? '100%' : 'auto'};height:${set('height') ? '100%' : 'auto'}`; root.appendChild(i);
};
const openInside = from => { for (const x of from.querySelectorAll('iframe,object,embed')) run(() => x._tag === 'iframe' ? openFrame(x) : openObject(x)); };
/// `<template shadowrootmode>` in the page's own markup.
const hangTemplates = from => { for (const t of from.querySelectorAll('template[shadowrootmode]')) { const h = t.parentElement, f = t.content; if (!h || h._root) continue; t.remove(); hang(h, { mode: t.getAttribute('shadowrootmode') }).appendChild(f); } };
class MutationObserver {
  constructor(f) { this._f = f; this._on = new Map(); this._l = []; }
  observe(n, o = {}) { o = { ...o }; if ((o.attributeOldValue || o.attributeFilter) && o.attributes === undefined) o.attributes = true; if (o.characterDataOldValue && o.characterData === undefined) o.characterData = true; if (!o.childList && !o.attributes && !o.characterData) throw new TypeError("Failed to execute 'observe' on 'MutationObserver': The options object must set at least one of 'attributes', 'characterData', or 'childList' to true."); this._on.set(n, o); minders.add(this); }
  disconnect() { this._on.clear(); this._l = []; minders.delete(this); } takeRecords() { const l = this._l; this._l = []; return l; }
  _hear(r) { if (!this._l.length) Promise.resolve().then(() => { const l = this.takeRecords(); if (l.length) run(() => this._f.call(this, l, this)); }); this._l.push(r); }
}
const mutated = (n, type, more) => {
  for (const m of minders) for (const [at, o] of m._on) {
    if (!o[type] || (at !== n && !(o.subtree && at.contains(n))) || (type === 'attributes' && o.attributeFilter && !o.attributeFilter.includes(more.attributeName))) continue;
    m._hear({ type, target: n, addedNodes: [], removedNodes: [], previousSibling: null, nextSibling: null, attributeName: null, attributeNamespace: null, ...more, oldValue: (type === 'attributes' ? o.attributeOldValue : o.characterDataOldValue) ? more.oldValue ?? null : null }); break;
  }
};
const nothing = class { constructor() {} observe() {} disconnect() {} takeRecords() { return []; } };
// Media queries, for a screen the size of the page without a preference of any kind.
const mediaHolds = (q, W = G.innerWidth, H1 = G.innerHeight) => parts(q, ',').some(one => {
  let t = one.trim().toLowerCase(); let no = false; const m = /^(only|not)\s+(?!\()/.exec(t); if (m) { no = m[1] === 'not'; t = t.slice(m[0].length); }
  const px = v => { const k = /^(-?[\d.]+)\s*([a-z]*)$/.exec(v.trim()); if (!k) { const r = /^([\d.]+)\s*\/\s*([\d.]+)$/.exec(v.trim()); return r ? r[1] / r[2] : NaN; } return k[1] * ({ em: 16, rem: 16, in: 96, cm: 96 / 2.54, mm: 96 / 25.4, pt: 96 / 72, dpi: 1 / 96, dpcm: 2.54 / 96 }[k[2]] || 1); };
  const size = { width: W, height: H1, 'device-width': W, 'device-height': H1, 'aspect-ratio': W / H1, 'device-aspect-ratio': W / H1, resolution: 1, color: 8, 'color-index': 0, monochrome: 0, 'device-pixel-ratio': 1 };
  const word = { orientation: H1 >= W ? 'portrait' : 'landscape', 'prefers-reduced-motion': 'no-preference', 'prefers-color-scheme': 'light', 'prefers-contrast': 'no-preference', 'prefers-reduced-transparency': 'no-preference', 'prefers-reduced-data': 'no-preference', 'forced-colors': 'none', 'inverted-colors': 'none', hover: 'hover', 'any-hover': 'hover', pointer: 'fine', 'any-pointer': 'fine', update: 'fast', scripting: 'enabled', 'color-gamut': 'srgb', 'dynamic-range': 'standard', 'display-mode': 'browser', grid: '0', 'overflow-block': 'scroll', 'overflow-inline': 'scroll' };
  const near = (a, b) => Math.abs(a - b) < 1e-6, cmp = (a, o, b) => o === '<' ? a < b : o === '<=' ? a <= b : o === '>' ? a > b : o === '>=' ? a >= b : near(a, b);
  const test = x => {
    x = x.trim(); let k;
    if (k = /^([\w-]+)\s*:\s*(.+)$/.exec(x)) { let [, n, v] = k; n = n.replace(/^-webkit-/, ''); const r = /^(min|max)-(.+)$/.exec(n); if (r && r[2] in size) return r[1] === 'min' ? size[r[2]] >= px(v) - 1e-9 : size[r[2]] <= px(v) + 1e-9; return n in size ? near(size[n], px(v)) : word[n] === v; }
    if (k = /^(.+?)\s*(<=|>=|<|>|=)\s*(.+?)(?:\s*(<=|>=|<|>|=)\s*(.+))?$/.exec(x)) { const val = v => v.trim() in size ? size[v.trim()] : px(v); return cmp(val(k[1]), k[2], val(k[3])) && (!k[4] || cmp(val(k[3]), k[4], val(k[5]))); }
    return x in size ? size[x] !== 0 : x in word && word[x] !== 'none' && word[x] !== 'no-preference' && word[x] !== '0';
  };
  const whole = x => {
    x = x.trim(); const bits = []; let deep = 0, from = 0;
    for (let i = 0; i <= x.length; i++) { const c = x[i]; if (c === '(') { if (!deep++) { const w = x.slice(from, i).trim(); if (w) bits.push(w); from = i + 1; } } else if (c === ')') { if (!--deep) { bits.push([x.slice(from, i)]); from = i + 1; } } else if (i === x.length) { const w = x.slice(from).trim(); if (w) bits.push(w); } }
    let v = null, op = '', not = false;
    for (const b of bits) {
      if (typeof b === 'string') { for (const w of b.split(/\s+/)) { if (w === 'and' || w === 'or') op = w; else if (w === 'not') not = true; else v = w === 'all' || w === 'screen'; } continue; }
      let r = /^\s*(\(|not\s)/.test(b[0]) ? whole(b[0]) : test(b[0]); if (not) { r = !r; not = false; } v = v === null ? r : op === 'or' ? v || r : v && r;
    }
    return v ?? true;
  };
  return whole(t) !== no;
});
class MediaQueryList extends EventTarget { constructor(q, w, h) { super(); this.media = q; this.onchange = null; this._size = [w, h]; } get matches() { return mediaHolds(this.media, ...this._size); } addListener(f) { this.addEventListener('change', f); } removeListener(f) { this.removeEventListener('change', f); } }
// A piece of the page as XML: an element names its kind of document where that changes, and what has nothing inside ends by itself.
const XLINK = 'http://www.w3.org/1999/xlink', LONE = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const xmlText = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), xmlValue = t => xmlText(t).replace(/"/g, '&quot;').replace(/\t/g, '&#9;').replace(/\n/g, '&#xA;').replace(/\r/g, '&#xD;');
const asXml = (n, inside, far = false) => {
  if (n.nodeType === 3) return xmlText(n.data); if (n.nodeType === 8) return `<!--${n.data}-->`; const kids = n.nodeType === 1 && n._tag === 'template' && n.content ? n.content.childNodes : n.childNodes;
  if (n.nodeType !== 1) return [...kids].map(c => asXml(c, inside, far)).join('');
  const space = n.namespaceURI, name = n.localName, l = [...n.attributes], own = l.find(a => a.name === 'xmlns')?.value; let t = '<' + name;
  if (space !== inside && own !== space) t += ` xmlns="${xmlValue(space)}"`;
  if (!far && l.some(a => a.name.startsWith('xlink:')) && !l.some(a => a.name === 'xmlns:xlink')) t += ` xmlns:xlink="${XLINK}"`;
  for (const a of l) t += ` ${a.name}="${xmlValue(a.value)}"`;
  if (!kids.length) return t + (space === XHTML ? LONE.has(name) ? ' />' : `></${name}>` : '/>');
  return t + '>' + [...kids].map(c => asXml(c, space, far || l.some(a => a.name === 'xmlns:xlink'))).join('') + `</${name}>`;
};
const view = H(VIEW);
const b64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
def(G, {
  window: G, self: G, top: G, parent: G, document, Event, CustomEvent, EventTarget, MouseEvent: Event, PointerEvent: Event, KeyboardEvent: Event, UIEvent: Event, InputEvent: Event, WheelEvent: Event, FocusEvent: Event, TouchEvent: Event, AnimationEvent: Event, TransitionEvent: Event, ErrorEvent: Event, PopStateEvent: Event, StorageEvent: Event, MessageEvent, ProgressEvent, Headers, Request, XMLHttpRequest, AbortController, AbortSignal, MessageChannel, MessagePort, Worker, Blob, File, FileReader, TextEncoder, TextDecoder, MediaQueryList, ResizeObserver, IntersectionObserver, MutationObserver, PerformanceObserver: nothing, ImageBitmap, fetch, Node, SVGElement, SVGGraphicsElement, SVGGeometryElement, SVGPathElement, SVGSVGElement, SVGTextContentElement, Text, Comment, CharacterData, DocumentFragment, Document, HTMLDocument: Document,
  ...CLASSES, Option: class { constructor(text = '', value, first = false, on = false) { const o = document.createElement('option'); o.text = text; if (value !== undefined) o.value = value; o.selected = first || on; return o; } }, CSSStyleDeclaration: Styles, DOMTokenList: ClassList, NodeList: Array, HTMLCollection: Array,
  DOMRect, DOMRectReadOnly: DOMRect, DOMPoint, DOMPointReadOnly: DOMPoint, DOMMatrix, DOMMatrixReadOnly: DOMMatrix, WebKitCSSMatrix: DOMMatrix, SVGMatrix: DOMMatrix, DOMException, Path2D, ElementImage, CanvasPaintEvent, CanvasRenderingContext2D, CanvasGradient, CanvasPattern, ImageData, OffscreenCanvas, SVGAnimationElement, ShadowRoot, StyleSheet, StyleSheetList, CSSStyleSheet, CSSRule, CSSRuleList, CSSStyleRule, CSSNestedDeclarations, CSSGroupingRule, CSSConditionRule, CSSMediaRule, CSSSupportsRule, CSSContainerRule, CSSLayerBlockRule, CSSLayerStatementRule, CSSScopeRule, CSSStartingStyleRule, CSSKeyframesRule, CSSKeyframeRule, CSSFontFaceRule, CSSPageRule, CSSPropertyRule, CSSImportRule, CSSNamespaceRule, Animation, AnimationEffect, KeyframeEffect, CSSAnimation, CSSTransition, FontFace, URL, URLSearchParams, Response,
  Image: class { constructor(w, h) { const i = document.createElement('img'); if (w !== undefined) i.width = w; if (h !== undefined) i.height = h; return i; } }, Audio: class { constructor(s) { const a = document.createElement('audio'); if (s) a.src = s; return a; } },
  getComputedStyle: (el, p) => computed(el, p), matchMedia: q => new MediaQueryList(String(q)),
  NodeFilter: { SHOW_ALL: -1, SHOW_ELEMENT: 1, SHOW_TEXT: 4, FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3 },
  innerWidth: view[0], innerHeight: view[1], outerWidth: view[0], outerHeight: view[1], devicePixelRatio: SET.density || 1, scrollX: 0, scrollY: 0, pageXOffset: 0, pageYOffset: 0, screen: { width: view[0], height: view[1], availWidth: view[0], availHeight: view[1], orientation: { type: 'landscape-primary' } },
  navigator: { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', language: 'en-US', languages: ['en-US'], hardwareConcurrency: 1, platform: 'Linux x86_64', maxTouchPoints: 0, onLine: true, vendor: 'Google Inc.' },
  location: { href: 'file:///@page/index.html', protocol: 'file:', host: '', hostname: '', pathname: '/@page/index.html', search: '', hash: '', origin: 'null', reload() {}, assign() {}, replace() {}, toString() { return this.href; } }, history: { pushState() {}, replaceState() {} },
  localStorage: store(), sessionStorage: store(), scrollTo() {}, scrollBy() {}, scroll() {}, alert() {}, confirm: () => true, prompt: () => null, open: () => null, close() {}, focus() {}, blur() {}, print() {}, postMessage() {}, getSelection: () => ({ removeAllRanges() {}, addRange() {}, toString: () => '' }), stop() {},
  createImageBitmap: async (s, ...a) => makeBitmap(s, a),
  structuredClone: (o, t) => cloneTo(o, G, listOf(t)),
  atob: s => { let o = '', b = 0, n = 0; for (const c of String(s).replace(/[=\s]/g, '')) { b = b << 6 | b64.indexOf(c); n += 6; if (n >= 8) { n -= 8; o += String.fromCharCode(b >> n & 255); } } return o; },
  btoa: s => { let o = ''; for (let i = 0; i < s.length; i += 3) { const a = s.charCodeAt(i), b = s.charCodeAt(i + 1), c = s.charCodeAt(i + 2), n = a << 16 | (b || 0) << 8 | (c || 0); o += b64[n >> 18] + b64[n >> 12 & 63] + (isNaN(b) ? '=' : b64[n >> 6 & 63]) + (isNaN(c) ? '=' : b64[n & 63]); } return o; },
  crypto: { getRandomValues: randomBytes, randomUUID: () => 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16)) },
  CSS: { escape: s => String(s).replace(/^(-?)(\d)/, (_, a, d) => a + '\\3' + d + ' ').replace(/[^\w\u0080-\uffff\\ -]/g, '\\$&'), supports: (p, v) => !!H(SUPPORTS, v === undefined ? `(${p})` : `(${p}:${v})`, 1), px: v => v + 'px', registerProperty() {} },
  customElements, reportError: e => H(LOG, String(e)),
  DOMParser: class { parseFromString(s) { const f = wrap(H(PARSE, s, /svg/.test(s.slice(0, 200)) ? 0 : 0)); return Object.assign(f, { get documentElement() { return f.firstElementChild; }, get body() { return f; } }); } }, XMLSerializer: class { serializeToString(n) { return asXml(n, null); } },
});
def(G, { performance: {} });
offerWebGPU();
def(G.performance, { now: () => filmNow, mark() {}, measure() {}, getEntriesByType: () => [], getEntriesByName: () => [], timeOrigin: 0 });
def(G, { console: { log: (...a) => H(LOG, show(a)), info: (...a) => H(LOG, show(a)), warn: (...a) => H(LOG, show(a)), error: (...a) => H(LOG, 'error: ' + show(a)), debug() {}, trace() {}, table() {}, group() {}, groupEnd() {}, groupCollapsed() {}, time() {}, timeEnd() {}, count() {}, assert(ok, ...a) { if (!ok) H(LOG, 'assert: ' + show(a)); }, dir() {} } });
for (const k of ['addEventListener', 'removeEventListener', 'dispatchEvent']) def(G, { [k]: EventTarget.prototype[k].bind(G) });
// Elements with an id are names in the window, as in every browser.
const nameElements = () => {
  for (const el of document.querySelectorAll('[id]')) {
    const id = el.id; if (!id || id in G) continue;
    Object.defineProperty(G, id, { configurable: true, enumerable: false, get() { const n = byId(id); return n === null ? undefined : wrap(n); }, set(v) { Object.defineProperty(G, id, { value: v, writable: true, configurable: true, enumerable: true }); } });
  }
};


// How HyperFrames plays a page: timelines are sought to the frame time, and clips show only inside their own time.
G.__timelines = G.__timelines || {};
def(G, { __hyperframes: { getVariables: () => ({ ...variables() }), assetUrl: p => p, fitTextFontSize: (text, o = {}) => fitText(text, o), getDeclaredVariableSources: () => [], registerRuntimeDataHandler() {}, setRuntimeData() {}, clearRuntimeData() {}, registerFrameSource: s => registerFrameSource(s) } });
const variables = () => {
  const out = {};
  for (const el of document.querySelectorAll('[data-composition-variables]')) { try { const v = JSON.parse(el.getAttribute('data-composition-variables')); for (const x of Array.isArray(v) ? v : []) out[x.id ?? x.name] = x.default; if (!Array.isArray(v)) Object.assign(out, v); } catch {} }
  return Object.assign(out, G.__hfVariables || {});
};
const fitText = (text, o) => { const { maxWidth = 1600, baseFontSize = 78, minFontSize = 42, fontWeight = 900, fontFamily = 'Outfit', step = 2 } = o; let s = baseFontSize; for (; s > minFontSize; s -= step) if (R(MEASURE, `${fontWeight} ${s}px ${fontFamily}`, text, 0, 'start', 'alphabetic')[0] <= maxWidth) break; return { fontSize: s, fits: true }; };
let clips = null;
const timeOf = (el, name, depth = 0) => {
  const raw = (el.getAttribute(name) || '').trim();
  if (raw === '') return null;
  const n = Number(raw); if (Number.isFinite(n)) return n;
  const m = raw.match(/^([\w-]+)\s*(?:([+-])\s*([\d.]+))?$/); if (!m || depth > 20) return 0;
  const ref = document.getElementById(m[1]); if (!ref) return 0;
  return (timeOf(ref, 'data-start', depth + 1) || 0) + (durationOf(ref) || 0) + (m[2] ? (m[2] === '-' ? -1 : 1) * +m[3] : 0);
};
const durationOf = el => { const d = Number(el.getAttribute('data-duration')); if (el.hasAttribute('data-duration') && Number.isFinite(d) && d > 0) return d; const e = Number(el.getAttribute('data-end')); if (el.hasAttribute('data-end') && Number.isFinite(e)) return e - (timeOf(el, 'data-start') || 0); const id = el.getAttribute('data-composition-id'); const tl = id && G.__timelines[id]; if (tl?.duration) return tl.duration(); return null; };
const hostStart = el => { let p = el.parentElement, sum = 0; while (p && p.nodeType === 1) { if (p.hasAttribute('data-composition-id') && p.hasAttribute('data-start')) sum += timeOf(p, 'data-start') || 0; p = p.parentElement; } return sum; };
// When an element begins in the film, as HyperFrames works it out. A start is a number, or the id of an element to follow and maybe an offset. It counts from where the composition around it begins, and a composition that names no start begins with what it stands in.
const whenOf = el => {
  const t = (el.getAttribute('data-start') || '').trim(); if (!t) return null; if (Number.isFinite(+t)) return { n: Math.max(0, +t) };
  const m = /^[\w.:-]+$/.test(t) ? [t, t, '+', 0] : /^([\w.:-]+)\s*([+-])\s*(\d+(?:\.\d+)?|\.\d+)$/.exec(t); return m && { ref: m[1], by: m[2] === '-' ? -m[3] : +m[3] };
};
const compOf = el => (el.hasAttribute('data-composition-id') ? el.parentElement : el)?.closest('[data-composition-id]') ?? null;
const bearer = el => el.hasAttribute('data-composition-id') && !whenOf(el) ? el.parentElement?.closest('[data-start], [data-composition-src], [data-composition-id], [data-composition-file]') ?? null : null;
// How far into itself a clip begins.
const headOf = el => { for (const n of ['data-playback-start', 'data-media-start']) { const v = el.getAttribute(n); if (v?.trim() && Number.isFinite(+v)) return Math.max(0, +v); } return 0; };
const startOf = (el, deep = 0) => {
  const w = whenOf(el); if (deep > 30) return 0;
  if (!w) { const up = bearer(el); return up ? startOf(up, deep + 1) : 0; }
  const host = compOf(el), from = host ? startOf(host, deep + 1) - headOf(bearer(host) ?? host) : 0; if (!w.ref) return from + w.n;
  const id = CSS.escape(w.ref), to = (host && [...host.querySelectorAll(`[id="${id}"]`)].find(e => compOf(e) === host)) || document.getElementById(w.ref) || document.querySelector(`[data-composition-id="${id}"]`);
  return to ? Math.max(Math.min(0, from), startOf(to, deep + 1) + (durationOf(to) || 0) + w.by) : 0;
};
let ends = new Map();
const findClips = () => {
  clips = []; const of = new Map(), root = main.root;
  for (const el of document.querySelectorAll('[data-start], [data-hidden]')) {
    const tag = el._tag; if (tag === 'audio' || tag === 'script' || tag === 'style' || el === root) continue;
    let up = el.parentElement; while (up && !of.has(up)) up = up.parentElement;
    const c = { el, up: up ? of.get(up) : null, own: el.style.visibility, was: null, media: tag === 'video', gone: el.hasAttribute('data-hidden') }; clips.push(c);
    if (c.gone) { c.start = 1; c.end = 0; if (!el.hasAttribute('data-start')) continue; } else { const d = durationOf(el); c.start = startOf(el); c.end = d === null ? Infinity : c.start + d; }
    of.set(el, c);
  }
  ends = new Map(); for (const c of clips) if (c.end < main.d - .01) ends.set(c.el, c.end + 2 / FPS);
};
// How long one run of a timeline is. A child that is paused counts with all its runs.
const reach = tl => { const d = +(tl?.duration?.() ?? 0), kids = tl?.getChildren?.(false, false, true) ?? []; return Math.max(d, ...kids.map(c => c.paused?.() === true ? (c.startTime?.() ?? 0) + (c.totalDuration?.() ?? 0) / Math.abs(c.timeScale?.() || 1) : 0)) || 0; };
// The timelines of the compositions inside the film. HyperFrames moves each by itself before that of the film, by the clock of its host, no further than the host shows and than one run of it. It moves none that has no host.
let lined = [], linedAt = '';
const linesOf = () => {
  const film = G.__timelines, names = Object.keys(film), at = marks + ' ' + names.length + ' ' + main?.id; if (at === linedAt && lined.every(l => film[l.name] === l.tl)) return lined;
  linedAt = at; lined = [];
  for (const name of names) {
    const tl = film[name], host = name === main?.id || !tl || typeof tl !== 'object' ? null : document.querySelector(`[data-composition-id="${CSS.escape(name)}"]`); if (!host) continue;
    const start = startOf(host), long = host.hasAttribute('data-start') ? durationOf(host) : null, rate = +host.getAttribute('data-playback-rate');
    lined.push({ name, tl, host, start, end: long === null ? Infinity : start + long, head: headOf(host), rate: rate > 0 ? Math.min(10, Math.max(.1, rate)) : 1 });
  }
  return lined;
};
const lineAt = (l, t) => Math.max(0, Math.min(reach(l.tl) || Infinity, l.head + l.rate * Math.max(0, Math.min(t, l.end) - l.start)));
// The element of the film: the one that says so, or the first composition that is not a file mounted into the page.
const mounted = el => el.hasAttribute('data-composition-src') || el.hasAttribute('data-composition-file');
const rootOf = () => {
  const all = [...document.querySelectorAll('[data-composition-id]')], from = el => { if (mounted(el)) return true; if (el.getAttribute('data-root') === 'true') return false; const id = el.getAttribute('data-hf-original-composition-id') ?? el.getAttribute('data-composition-id'), t = id && document.getElementById(id + '-template'); return t?._tag === 'template'; };
  const inside = el => { for (let p = el.parentElement; p; p = p.parentElement) if (mounted(p) || p.hasAttribute('data-hf-inner-root') || p.hasAttribute('data-composition-id') && from(p)) return true; return false; };
  const said = all.find(el => el.getAttribute('data-root') === 'true'); if (said && !inside(said)) return said;
  if (!all.length || !inside(all[0]) && !from(all[0])) return all[0] ?? null;
  const own = all.filter(el => !inside(el)); return own.find(el => !from(el)) ?? own.find(mounted) ?? own[0] ?? null;
};
const info = () => {
  const root = rootOf() || document.body, id = root.getAttribute('data-composition-id'), tl = filmLine(root, id);
  // HyperFrames reads the length off the first composition in the file, which may be the <html> itself, before it opens the page. Only when nothing stands there does it ask the page.
  const num = v => { const n = v?.trim() ? Number(v) : NaN; return Number.isFinite(n) ? n : null; }, first = document.querySelector('[data-composition-id]');
  let d = first ? num(first.getAttribute('data-duration')) ?? num(first.getAttribute('data-composition-duration')) ?? 0 : 0;
  if (!(d > 0)) d = durationOf(root); if (!d && G.__hf?.duration) d = +G.__hf.duration; if (!d) d = tl?.duration ? tl.duration() : 0;
  if (!d) for (const el of document.querySelectorAll('[data-start]')) d = Math.max(d, startOf(el) + (durationOf(el) || 0));
  return { root, tl, id, d };
};
// What the HyperFrames runtime does with the timelines when it finds them. Those of the compositions inside join that of the film, which so lasts as long as they do. If it still ends half a second or more before the film, an empty tween at the end
// of the film makes it as long: `onUpdate` goes on, `progress()` is that of the film, it is complete only there, and one that repeats does so only after that. Without a timeline of its own the film gets one for those inside, or takes the only one there is.
// Each is let go once: a timeline that is let go before its time shows the state from before its first tween, and this may be asked again in the middle of a film.
const FILLER = 'hf-runtime-filler', LEAST = 1 / 60, freed = new WeakSet(); let stand = null;
const eager = (tl, seen = new Set()) => { if (seen.has(tl)) return; seen.add(tl); for (const x of tl.getChildren?.(true, true, false) ?? []) { if (x.vars) x.vars.lazy ??= false; if (x.timeline) eager(x.timeline, seen); } };
const filmLine = (root, id) => {
  if (Array.isArray(G.__timelines)) { const l = G.__timelines, o = {}; l.forEach((tl, i) => { o[l.length === 1 ? id ?? 'root' : 'tl-' + i] = tl; }); G.__timelines = o; }
  const all = G.__timelines, own = id && all[id] || null, kids = [], had = new Set(), plays = tl => typeof tl?.play === 'function' && typeof tl.pause === 'function';
  if (id) for (const el of root.querySelectorAll('[data-composition-id]')) { const k = el.getAttribute('data-composition-id'); if (k && k !== id && !had.has(k)) { had.add(k); if (plays(all[k])) kids.push([all[k], startOf(el)]); } }
  if (!own && !kids.length) { const l = Object.values(all).filter(plays); return l.length === 1 ? l[0] : null; }
  if (!G.gsap?.timeline || (own && !own.getChildren)) return own;
  for (const k in all) if (all[k]) eager(all[k]);
  const join = tl => { const inside = new Set(tl.getChildren(true, true, true)); let more = false; for (const [k, at] of kids) { if (!inside.has(bare(k))) { tl.add(k, at); more = true; } if (!freed.has(bare(k)) && tl.getChildren(true, true, true).includes(bare(k))) { freed.add(bare(k)); k.paused?.(false); } } return more; };
  const alone = () => { const tl = stand ??= G.gsap.timeline({ paused: true }); join(tl); return tl; };
  if (!own) return alone();
  if (join(own)) run(() => __seek.to(own, own.time(), false));
  for (const x of own.getChildren(false, true, false)) if (x.data === FILLER) own.remove(x);
  const long = reach(own), to = Math.max(durationOf(root) || 0, ...[...root.querySelectorAll('[data-composition-id][data-start]')].filter(e => compOf(e) === root).map(e => startOf(e) + (durationOf(e) || 0)));
  if (!(long > LEAST)) { if (kids.length) { const tl = alone(); if (reach(tl) > LEAST) return tl; } stand = G.gsap.timeline({ paused: true }); stand.add(own, 0); own.paused(false); if (to > LEAST) stand.to({}, { duration: to, data: FILLER }); return to > LEAST ? stand : own; }
  if (to >= long + .5) own.to({}, { duration: 0, data: FILLER }, to);
  return own;
};
let main = null;
// When a clip shows. As HyperFrames does it: ends within a thousandth of a frame are on the frame, and what ends with the film stays on.
const same = (a, b) => !Number.isFinite(a) || !Number.isFinite(b) ? a === b : Math.abs(a - b) <= 4 * Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b));
const snap = v => { if (!(v > 0) || !Number.isFinite(v)) return v > 0 ? v : 0; const at = v * FPS, k = Math.round(at); return Math.abs(at - k) <= 1e-3 ? k / FPS : v; };
const begun = (t, s) => t >= s || same(t, s), within = (t, s, e) => begun(t, s) && t < e && !same(t, e);
const shows = (c, t) => {
  const s = snap(c.start), e = snap(c.end), d = main.d, all = d * FPS, k = Math.round(all), n = Math.abs(all - k) <= 1e-3 ? k : Math.ceil(all);
  const held = d > 0 && c.end >= d - .002 / FPS || t >= Math.min(d, snap(d)) && within((n - 1) / FPS, s, e), last = held ? e : d;
  return within(t, s, e) || begun(t, s) && last > 0 && e >= last - 1e-6;
};
// HyperFrames cuts a video into pictures on a grid that begins at the first frame the clip shows in, then takes the picture a hair past the moment.
const entry = c => {
  const el = c.el, from = +el.getAttribute('data-media-start') || 0, rate = +el.getAttribute('data-playback-rate') || 1;
  const at0 = snap(c.start) * FPS, first = el.hasAttribute('loop') ? c.start : (Math.abs(at0 - Math.round(at0)) < 1e-6 ? Math.round(at0) : Math.ceil(at0)) / FPS;
  return { from, rate, first, begin: from + (first - c.start) * rate };
};
const film = (c, t) => {
  const el = c.el, { from, rate, first, begin } = entry(c);
  if (c.len === undefined) c.len = H(FILM, el._id, 0, 0, -1) || 0;
  let at = Math.max(0, t - first) * rate;
  const len = c.len - from; if (el.hasAttribute('loop') && len > 0 && begin + at - from >= len) at = (begin + at - from) % len - (begin - from);
  el._now = begin + at; H(FILM, el._id, begin, FPS, Math.floor((at + 1e-5) * FPS));
};
let FPS = 30, now = 0, graded = false, gradeAt = -1, blurred;
// Which videos there are, when each begins and ends in the film, where in its file it begins, and how fast it goes. One that goes round is left out. Only tells what a frame may cost, so nothing here may change the page.
const reels = () => {
  const was = FPS; if (!main) FPS = SET.fps || +info().root.getAttribute('data-fps') || 30;
  try {
    return [...document.querySelectorAll('video[data-start]')].filter(el => !el.hasAttribute('loop')).flatMap(el => {
      const start = startOf(el), d = durationOf(el), { first, begin, rate } = entry({ el, start });
      return [el._id, first, d === null ? 1e9 : start + d, begin, rate];
    });
  } finally { FPS = was; }
};
// HyperFrames' own scripts watch the page for changes in an editor. Here every frame asks them anew, and a watcher would only undo what a frame has drawn.
class Asleep { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }
const quietly = f => { const had = [G.MutationObserver, G.ResizeObserver, G.IntersectionObserver]; G.MutationObserver = G.ResizeObserver = G.IntersectionObserver = Asleep; try { return f(); } finally { [G.MutationObserver, G.ResizeObserver, G.IntersectionObserver] = had; } };
const hfRuntime = () => { if (G.__grading) return; G.__player ??= {}; G.__player.getTime ??= () => now; quietly(() => __run(H(GRADING), 'grading.js')); };
// A callback on a tween without length: HyperFrames then leaves out the second pass, or it would fire again.
const HOOKS = ['onStart', 'onUpdate', 'onComplete', 'onReverseComplete', 'onRepeat'];
const instant = tl => __still(tl, 'short', () => (tl.getChildren?.(true, true, true) ?? []).filter(x => x?.vars && +(x.totalDuration?.() ?? x.duration?.() ?? 1) <= 1e-6)).some(x => HOOKS.some(k => typeof x.vars[k] === 'function'));
const span = tl => { const d = +(tl.totalDuration?.() ?? 0); return Number.isFinite(d) && d > 0 ? d : Infinity; };
// The order of HyperFrames: the timelines of the inner compositions, then the one of the root. Where tweens of one target overlap it replays the frames before, and a film goes through `stops` instead.
// A timeline that already stands at its moment. HyperFrames' seek then goes through all its tweens and changes nothing, since GSAP does not render a time twice.
// Most compositions of a film have not begun or are over, and a film can hold tens of thousands of tweens.
const bare = tl => tl.__hfReal ?? tl, sought = new WeakMap();
const stands = (tl, to) => { const x = bare(tl); return sought.get(tl) === to && x._tTime === to && x._dur > 0 && x._initted === 1 && !(x._zTime < 0) && x._zTime !== 1e-8 && x._first?.parent === x; };
// HyperFrames ends every seek of the root with a second pass: a thousandth of a second back and forth again, without callbacks. It renders whatever begins or ends right there once more, and whatever goes on.
// Where a tween has ended since the last frame, that one spoke last in the first pass, and now the ones that go on have the last word again. A frame looks the same without all this when nothing began or ended
// since the one before, and most are like that. These are the moments of a timeline in order, or nothing when that cannot be told.
const AGAIN = ['modifiers', 'scrambleText', 'physics2D', 'physicsProps', 'inertia'];
const momentsOf = tl => {
  let room = 2e5; const unsure = {};
  // The shares of its length at which an ease comes past `p`.
  const past = (f, p) => {
    const out = [], n = 256; let a = f(0) - p;
    for (let i = 1; i <= n; i++) {
      const b = f(i / n) - p; if (a === 0 && b === 0) throw unsure;
      if (a === 0) out.push((i - 1) / n); else if (b !== 0 && a < 0 !== b < 0) { let l = (i - 1) / n, r = i / n; for (let k = 0; k < 24; k++) { const c = (l + r) / 2; if (f(c) - p < 0 === a < 0) l = c; else r = c; } out.push(r); }
      a = b;
    }
    if (a === 0) out.push(1); return out;
  };
  const plain = (e, vars) => { if (!e || typeof e !== 'object' || e.nodeType === 1) return !!e; for (const k in vars) { let o = e, d; while (o && !(d = Object.getOwnPropertyDescriptor(o, k))) o = Object.getPrototypeOf(o); if (d && (d.set || d.get || typeof d.value === 'function')) return false; } return true; };
  const tween = c => {
    const v = c.vars ?? {}; if (AGAIN.some(k => k in v) || (c._targets ?? []).some(e => !plain(e, v))) throw unsure;
    const l = c.timeline; if (!l) return [];
    const f = l._ease, own = inside(l, l._dur), len = l._dur; if (!(len > 0)) throw unsure;
    return !f || [.3, .7].every(q => Math.abs(f(q) - q) < 1e-9) ? own.map(m => m / len * c._dur) : [...new Set(own)].flatMap(m => past(f, m / len).map(q => q * c._dur));
  };
  // What a timeline holds, on its own clock and up to `end`.
  const inside = (line, end) => {
    const out = [];
    for (let c = line._first; c; c = c._next) {
      if (!c._ts) continue; if (c._ts < 0) throw unsure;
      const own = c._first !== undefined ? inside(c, Math.min(c._dur, (end - c._start) * c._ts)) : tween(c), turn = c._dur + (c._rDelay || 0), n = c._repeat < 0 ? Infinity : c._repeat || 0;
      for (let k = 0; k <= n; k++) {
        const from = k * turn; if (c._start + from / c._ts > end) break;
        if ((room -= own.length + 2) < 0) throw unsure;
        out.push(c._start + from / c._ts, c._start + (from + c._dur) / c._ts); for (const m of own) out.push(c._start + (from + (c._yoyo && k & 1 ? c._dur - m : m)) / c._ts);
        if (!(turn > 0)) break;
      }
    }
    return out;
  };
  const x = bare(tl); if (x._first === undefined || x._repeat || x._ts < 0) return null;
  try { return Float64Array.from(inside(x, main.d + 1)).sort(); } catch (e) { if (e === unsure) return null; throw e; }
};
let lately = 0;
const quiet = (tl, from, t) => {
  if (!(from <= t) || t < .002 || lately > 40) return false;
  const m = __still(tl, 'moments', () => { lately++; return momentsOf(tl); }); if (!m) return false;
  const low = Math.min(from, t - .001) - .0002; let a = 0, b = m.length; while (a < b) { const c = (a + b) >> 1; if (m[c] < low) a = c + 1; else b = c; }
  return a === m.length || m[a] > t + .0002;
};
const seekLines = (t, mute) => {
  mute = mute === true; const replay = SET.played ? undefined : FPS;
  for (const l of linesOf()) { l.tl.pause?.(); const to = lineAt(l, t); if (stands(l.tl, to)) continue; run(() => __seek.to(l.tl, to, mute, undefined, replay)); sought.set(l.tl, to); }
  const tl = main.tl; if (!tl) return;
  tl.pause?.();
  if (!tl.totalTime) { tl.seek?.(t, mute); return; }
  const to = Math.min(t, span(tl)), from = bare(tl)._tTime;
  run(() => { if (!__seek.to(tl, to, mute, undefined, replay) && !mute && !quiet(tl, from, to) && !instant(tl)) __seek.settle(tl, to); });
};
// The root asks for motion blur: the HyperFrames runtime finds what moves and gives it a filter of shifted copies.
const blur = t => {
  if (blurred === undefined) {
    blurred = main.root.getAttribute('data-motion-blur') === 'on' && !SET.still && !!main.tl; if (!blurred) return;
    run(() => { hfRuntime(); const tls = () => Object.values(G.__timelines).filter(Boolean); __blur.install({ root: main.root, fps: FPS, durationSeconds: () => main.d, timeline: () => main.tl, now: () => now, seek: seekLines, measure: seekLines, muteCallbacks: () => __blur.mute(tls()) }); });
  }
  if (blurred) run(() => __blur.paint(t, { engineMode: true }));
};
// The tweens of a timeline by the time they begin, and the stretches of timelines that hold one which repeats or runs at another speed.
const birthsOf = tl => {
  const births = [], odd = [];
  const go = (x, at, from, to) => {
    for (const y of x.getChildren?.(false, false, true) ?? []) { const s = at + (y.startTime?.() ?? 0); if ((y.timeScale?.() ?? 1) === 1 && (y.repeat?.() ?? 0) === 0) go(y, s, s, s + (y.totalDuration?.() ?? Infinity)); else odd.push([from, to]); }
    for (const y of x.getChildren?.(false, true, false) ?? []) births.push([at + (y.startTime?.() ?? 0), y]);
  };
  go(tl, 0, -Infinity, Infinity); births.sort((p, q) => p[0] - q[0]); return { births, odd };
};
// The hidden clips with tweens that begin between two moments. HyperFrames shows them while it seeks, since a tween reads its first values when it begins; without a sure answer it shows all of them.
let reached = -Infinity;
const waking = (from, to) => {
  const off = clips.filter(c => c.was === false); if (!off.length) return off;
  const found = new Set(), near = x => Math.round(x * 1e7) / 1e7;
  const look = (tl, a, b) => {
    const { births, odd } = __still(tl, 'births', () => birthsOf(tl)); if (odd.some(([s, e]) => e > a && s <= b)) return false;
    let i = 0, n = births.length; while (i < n) { const c = (i + n) >> 1; if (births[c][0] > a) n = c; else i = c + 1; }
    for (; i < births.length && births[i][0] <= b; i++) for (let e of births[i][1].targets?.() ?? []) for (e = e?.nodeType === 1 ? e : null; e; e = e.parentElement) found.add(e);
    return true;
  };
  const root = main.tl, all = Number.isFinite(from);
  let sure = !root || look(root, from, to);
  if (sure) for (const l of linesOf()) { const a = all ? near(lineAt(l, from)) : from, b = near(lineAt(l, to)); if (a !== b && !look(l.tl, a, b)) { sure = false; break; } }
  return sure ? off.filter(c => found.has(c.el)) : off;
};
// A film comes out as if it were played from its first frame, whichever process draws a frame and wherever that one begins. Where tweens of one target overlap, the values a tween
// starts from and which one has the last word depend on the frames shown before. HyperFrames replays the frames in which two of them run, but a film from its parallel workers still
// differs there from one that is played. Here a jump stops at every frame in which a tween of such a target begins or ends. All others only depend on the time.
const near7 = x => Math.round(x * 1e7) / 1e7; // as GSAP rounds a time
// Up to when an element can show: until the first clip around it is over. What a tween left on it after that never shows again.
const lifeOf = e => { let end = Infinity; if (e?.nodeType === 1) for (let p = e; p; p = p.parentElement) { const c = ends.get(p); if (c < end) end = c; } return end; };
const stopsOf = (tl, at, more, rate = 1) => {
  const by = new Map(), found = new Map(), end = main.d * FPS; let life = 0;
  for (const x of tl.getChildren?.(true, true, false) ?? []) {
    const s = __seek.span(x, tl); if (!s) continue;
    // A staggered tween holds one for each target, keyframes are tweens one after the other.
    const inner = x.timeline?.getChildren?.(false, true, false), all = inner && x.timeline.totalDuration(), len = x._dur; s.at = [s.start, s.end]; s.first = [s.start];
    if (all) for (const y of inner) { const a = s.start + y._start / all * len; s.first.push(a); s.at.push(a, s.start + (y._start + y.totalDuration()) / all * len); }
    const vars = [x, ...(inner ?? [])].flatMap(y => [y.vars, y.vars?.startAt]); s.shape = vars.some(v => v?.attr || v?.morphSVG); s.turns = vars.some(v => v && ('transformOrigin' in v || 'svgOrigin' in v));
    for (const e of x.targets?.() ?? []) { const l = by.get(e); if (l) l.push(s); else by.set(e, [s]); }
  }
  // The first frame that is not before a moment, and the next one when rounding could make it that.
  const own = k => near7((k / FPS - at) * rate);
  const stop = v => { let k = Math.max(0, Math.floor((v / rate + at) * FPS) - 1); if (k > end) return; while (own(k) < near7(v)) k++; for (const to = k + Math.max(more, own(k) - v < 5e-7 ? 1 : 0); k <= to; k++) if (!(found.get(k) >= life)) found.set(k, life); };
  // GSAP measures an element of an SVG when a tween of it first runs. The pivot of one whose content moves depends on the frame in which that was.
  const grown = new Set();
  for (const [e, l] of by) for (let p = l.some(s => s.shape) ? e : e.parentElement; p?.ownerSVGElement && e.ownerSVGElement; p = p.parentElement) grown.add(p);
  for (const e of grown) { life = lifeOf(e); for (const s of by.get(e) ?? []) s.first.forEach(stop); }
  // Where a tween moves the pivot of one that others move too, GSAP makes up for it by the map of the frame before.
  for (const [e, l] of by) if (l.length > 1 && e.ownerSVGElement) { life = lifeOf(e); for (const s of l) if (s.turns) for (const v of s.first) { stop(v - 1 / FPS); stop(v); } }
  for (const [e, l] of by) {
    if (l.length < 2) continue; life = lifeOf(e);
    l.sort((a, b) => a.start - b.start); let from = Infinity;
    for (let i = 0; i < l.length && l[i].start < from; i++) for (let j = i + 1; j < l.length && l[j].start < Math.min(l[i].end, from); j++) if (__seek.share(l[i], l[j])) from = l[j].start;
    for (const s of l) if (s.end >= from) s.at.forEach(stop);
  }
  // What a function starts that GSAP calls, a tween or a timer, begins in the frame that gets there.
  life = Infinity;
  for (const x of tl.getChildren?.(true, true, true) ?? []) {
    const v = x.vars, begins = typeof v?.onStart === 'function', ends = typeof v?.onComplete === 'function', s = (begins || ends) && __seek.span(x, tl); if (!s) continue;
    if (begins) stop(s.start); if (ends) stop(s.end);
  }
  return [...found];
};
// The stops on the way to a moment, those that still matter there. With `every` all of them.
const stops = (from, to, every) => {
  const all = new Set(), seen = new Set(), add = (tl, at, more = 0, rate = 1) => { seen.add(bare(tl)); for (const [k, life] of __still(tl, 'stops', () => stopsOf(tl, at, more, rate))) if (k / FPS > from + 1e-6 && k / FPS < to - 1e-6 && (every || life > to)) all.add(k); };
  for (const l of linesOf()) if (l.tl.getChildren) add(l.tl, l.start - l.head / l.rate, 0, l.rate);
  if (main.tl?.getChildren) add(main.tl, 0);
  // The page moves the others by itself, some of them in steps of a twelfth of a second. The frame that gets past a moment then comes a little later.
  for (const tl of G.gsap?.globalTimeline.getChildren(false, false, true) ?? []) if (!seen.has(tl) && tl.paused()) add(tl, 0, Math.ceil(FPS / 8));
  return [...all].sort((a, b) => a - b);
};
// Moves the timelines. HyperFrames shows hidden clips while it does.
let last = 0;
const move = t => {
  now = t;
  const shut = t > reached ? waking(reached, t) : []; reached = Math.max(reached, t);
  for (const c of shut) { c.el.style.setProperty('visibility', 'visible'); c.el.removeAttribute('data-kilat-off'); }
  seekLines(t, false);
  for (const c of shut) { if (c.el.style.getPropertyValue('visibility') !== 'hidden') c.el.style.setProperty('visibility', 'hidden', 'important'); c.el.setAttribute('data-kilat-off', ''); }
  last = t;
};
// GSAP calls `onUpdate` in the turn of its tween, before tweens that begin later have moved. What such a function draws shows them as the frame before left them, so a jump goes there first.
const calls = () => [main.tl, ...linesOf().map(l => l.tl)].some(tl => tl && __still(tl, 'calls', () => [tl, ...(tl.getChildren?.(true, true, true) ?? [])].some(x => typeof x?.vars?.onUpdate === 'function')));
// Does something move beside the timelines of the film: a loop of the page's own, a timer that is due, a tween that GSAP's clock drives?
const lives = t => timers.some(x => x.at <= t * 1000 + 1e-6) || frames.some(x => !clocks.has(x.f)) || !!G.gsap?.globalTimeline?.getChildren(false, true, true).some(x => !x.paused());
// Chrome fills the layer of what will change its place as large as it is when it first shows, and keeps to that. So of such an element all frames count since the clip around it began. The first of them, or never.
const looksFrom = t => {
  let first = Infinity;
  for (const id of H(MOVERS)) {
    let from = 0; const own = clips.filter(c => c.el.contains(wrap(id)));
    for (const c of own) if (!shows(c, t)) from = Infinity; else if (c.start > from) from = c.start;
    first = Math.min(first, from);
  }
  return first * FPS - 1;
};
// The frames between the last one and `t`, for a process that jumps. HyperFrames plays them all, so GSAP's clock beats in each. Where something lives they are played as a whole, only without a picture. Else the
// timelines go only to those that matter later.
const skip = t => {
  const to = Math.round(t * FPS), on = new Set(stops(last, t)), seen = looksFrom(t); if (calls()) on.add(to - 1);
  for (let k = Math.round(last * FPS) + 1; k < to; k++) {
    const s = k / FPS, all = k >= seen || lives(s); if (all || on.has(k)) move(s);
    if (all) { others(s); dress(s); filmTo(s * 1000); if (late()) tellSeek(s); } else beat(s * 1000);
    rebake(); if (k >= seen) H(PASS, k, s);
  }
};
// The other ways to animate, moved as the adapters of HyperFrames move them: anime.js and Lottie by their own seek, a frame source by its render, and whatever draws by itself hears "hf-seek" once everything else stands.
let waits = 0;
const hold = p => { waits++; Promise.resolve(p).catch(e => run(() => { throw e; })).then(() => { waits--; }); };
const lap = (x, n) => { const r = x % n; return n - r < 1e-6 ? 0 : r; };
const adopt = (name, found) => { if (!Array.isArray(found) || !found.length) return; const own = G[name] ??= []; for (const x of found) if (!own.includes(x)) own.push(x); };
const hostTime = el => { const host = el?.closest?.('[data-composition-id]'); return host ? startOf(host) : 0; };
const lottieTo = (a, t) => {
  const plain = typeof a.goToAndStop === 'function', at = Math.max(0, t - hostTime(plain ? a.wrapper : a.canvas)), loop = a.loop === true, n = a.totalFrames ?? 0;
  if (plain) { const f = at * a.frameRate; if (n > 0 && loop) a.goToAndStop(lap(f, n), true); else if (n > 0 && f >= n) a.goToAndStop(n - 1, true); else a.goToAndStop(at * 1000, false); }
  else if (typeof a.setFrame === 'function') { if (n > 0 && a.duration > 0) { const f = at * n / a.duration; a.setFrame(Math.min(loop ? lap(f, n) : f, n - 1)); } }
  else if (typeof a.setCurrentRawFrameValue === 'function') { const f = at * (a.frameRate ?? 30); if (n > 0) a.setCurrentRawFrameValue(Math.min(loop ? lap(f, n) : f, n - 1)); }
  else if (typeof a.seek === 'function' && a.duration > 0) a.seek(Math.min(100, (loop ? at % a.duration : at) / a.duration * 100));
};
const sources = new Map();
const registerFrameSource = s => { if (sources.has(s.element)) throw new Error('This element already has a frame source'); const stop = new AbortController(), me = { ...s, stop }; sources.set(s.element, me); return () => { if (sources.get(s.element) === me) { stop.abort(); sources.delete(s.element); s.dispose?.(); } }; };
const seekOthers = t => {
  for (const [el, s] of sources) {
    const start = startOf(el), d = durationOf(el); if (!el.isConnected || !shows({ start, end: d === null ? Infinity : start + d }, t)) continue;
    const r = s.sourceRange, u = (+el.getAttribute('data-media-start') || 0) + Math.max(0, t - start) * (+el.getAttribute('data-playback-rate') || 1);
    hold(Promise.resolve(s.ready).then(() => s.render(r ? r.start + Math.min(Math.max(0, u), Math.max(0, r.duration - 1 / r.fps)) : u, s.stop.signal)));
  }
  adopt('__hfAnime', G.anime?.running);
  if (typeof G.lottie?.getRegisteredAnimations === 'function') adopt('__hfLottie', G.lottie.getRegisteredAnimations());
  for (const a of G.__hfAnime || []) run(() => a.seek?.(t * 1000));
  for (const a of G.__hfLottie || []) run(() => lottieTo(a, t));
};
const tellSeek = t => {
  let open = true; G.__hfThreeTime = G.__hfTypegpuTime = t;
  run(() => G.dispatchEvent(new CustomEvent('hf-seek', { detail: { time: t, waitUntil: p => { if (!open) throw new Error('hf-seek waitUntil() must be called synchronously from the event listener'); hold(p); } } })));
  open = false;
};
// With a video in the page the event waits until its pictures are there. Without one it comes before timers and loops have their turn.
let filmsAt = -1, hasFilm = false; const late = () => { if (filmsAt !== shape) { filmsAt = shape; hasFilm = !!document.querySelector('video'); } return hasFilm; };
const others = t => {
  seekOthers(t);
  if (!given && typeof G.__hf?.seek === 'function') run(() => G.__hf.seek(t));
  for (const f of [G.__hfOnFrame, G.__onFrame]) if (typeof f === 'function') run(() => f(t));
  if (!late()) tellSeek(t);
};
// The functions HyperFrames seeks with. They are there once the scripts of the page are done. A page may put its own around them, to do something before or after all that moves has moved (`turns`).
let given = false, turns = null;
const turn = () => { const f = turns; turns = null; f?.(); };
const giveSeeks = () => { const h = G.__hf ??= {}, p = G.__player ??= {}; p.renderSeek ??= turn; p.seek ??= () => {}; if (typeof h.seek === 'function') return; h.seek = t => G.__player.renderSeek(t); given = true; };
// A page that says so puts its picture together by itself after everything has been painted. It gets ready before (1) and does it after that (2).
let composes = 0;
const compose = k => { const f = G['__hf_page_composite_' + (k === 1 ? 'prepare' : 'resolve')]; let r; if (typeof f === 'function') run(() => { r = f(); }); return r; };
// Only a canvas that shows needs its pixels; the others keep their calls until someone looks. This comes in a call of its own, when promises have had their turn, and again while something is waited for.
// Whoever still waits by then waits for a timer: a page that works through a jump in small steps, with a `setTimeout(f, 0)` after each. HyperFrames never jumps, so there this does not happen. 0: done, 1: still waiting, 2: still waiting, but something went on.
const present = () => {
  world++;
  if (waits) return asked ? (paintPage(), 2) : ring(filmNow) ? 2 : 1;
  if (composes === 1) { composes = 2; const r = compose(1); if (r) { hold(r); return 2; } }
  if (!painted || asked && blurred && __blur.busy()) { painted = true; if (paintPage()) return 2; }
  if (composes) { composes = 0; compose(2); }
  for (const c of canvases) { const x = c._ctx; if (x._present) { x._present(c.isConnected && !c.closest('[data-kilat-off]')); continue; } if (!x._flush) continue; if (x._n === undefined || x._n.length > 2e6 || (c.isConnected && !c.closest('[data-kilat-off]'))) x._flush(); }
  return 0;
};
// Shows the clips of a moment and hides the others.
// One that takes up room in the flow of the page leaves it while it is hidden, unless it holds clips itself. So the others close up, and make room again when it comes.
const veiled = c => { const st = c.el.style; return st.getPropertyValue('visibility') === 'hidden' && st.getPropertyPriority('visibility') !== 'important' && c.own !== 'hidden'; };
const flows = c => c.flow ??= /^(static|relative|sticky)$/.test(getComputedStyle(c.el).position) && !c.el.querySelector('[data-start]');
const takeOut = (c, own) => { const st = c.el.style; if (!c.out) { const v = st.getPropertyValue('display'), p = st.getPropertyPriority('display'); c.out = own && v === 'none' && !p ? ['', ''] : [v, p]; } if (st.getPropertyValue('display') !== 'none') st.setProperty('display', 'none'); };
const putBack = c => { const [v, p] = c.out; c.out = null; if (v) c.el.style.setProperty('display', v, p); else c.el.style.removeProperty('display'); };
// Pictures of a video stand beside it with a visibility of their own: they show in a scene that is over too, but not in an inner composition that is hidden.
const hostOff = c => { for (let h = c.el; h = h.parentElement?.closest('[data-composition-file], [data-composition-src]');) if (getComputedStyle(h).visibility === 'hidden') return true; return false; };
const dress = t => {
  for (const c of clips) {
    if (c.gone) { if (c.was !== false) { takeOut(c, false); c.el.setAttribute('data-kilat-off', ''); c.in = c.was = false; } continue; }
    const up = c.up; c.in = shows(c, t) && (c.media ? !up || !hostOff(c) : !up || up.in); c.under = !c.media && !!up && (up.under || !up.gone && veiled(up));
    const on = c.in && !c.under, st = c.el.style, v = st.getPropertyValue('visibility'), hard = st.getPropertyPriority('visibility') === 'important';
    if (on) {
      // A clip that its own page hides while it plays stays hidden.
      if (c.media || !(v === 'hidden' && !hard && c.own !== 'hidden')) { const to = hard && c.kept || 'visible'; if (v !== to || hard) st.setProperty('visibility', to); }
      if (c.was !== true) c.el.removeAttribute('data-kilat-off');
      if (c.out) putBack(c);
    } else {
      if (!hard && c.own !== 'hidden') c.kept = v;
      if (v !== 'hidden' || !hard) st.setProperty('visibility', 'hidden', 'important');
      if (c.was !== false) c.el.setAttribute('data-kilat-off', '');
      if (flows(c)) takeOut(c, true);
    }
    c.was = on;
  }
};
// HyperFrames does not blur a large box anew for every frame. Before it films it looks for empty boxes with a blur of 24 px or more that nothing is going to change, draws each once on a canvas of half or a quarter of the
// size and hangs that into the box. A canvas is a layer of its own, and so is all that lies over it, which rounds otherwise than a page that is one piece. As soon as somebody changes such a box, one around it or one
// before it in another way than by moving or fading it, the blur comes back. A clip that comes or goes counts as changed: HyperFrames marks it. `RIDES` and `TWEENED` name what counts as moving or fading.
const RIDES = new Set('transform opacity visibility z-index transform-origin will-change translate scale rotate'.split(' '));
const TWEENED = new Set('x y z xPercent yPercent scale scaleX scaleY rotation rotationX rotationY rotationZ skewX skewY transform transformOrigin opacity autoAlpha visibility zIndex duration delay ease stagger paused repeat yoyo repeatDelay immediateRender overwrite onStart onUpdate onComplete onReverseComplete id lazy runBackwards data parent callbackScope inherit reversed force3D transformPerspective smoothChildTiming autoRemoveChildren defaults'.split(' '));
const NEVER_BAKED = new Set('img video canvas iframe object embed input textarea select hr br script style link meta'.split(' '));
const COVERED = { filter: 'none', 'background-color': 'transparent', 'background-image': 'none', 'border-radius': '0px', 'box-shadow': 'none', overflow: 'visible', isolation: 'isolate' };
let bakes = null; const doubts = new Map(), doubt = (el, n) => { if (doubts.get(el) !== true) doubts.set(el, n !== 'style'); };
const stiff = el => { const st = el.style, out = []; for (let i = 0; i < st.length; i++) { const p = st.item(i); if (!RIDES.has(p)) out.push(`${p}:${st.getPropertyValue(p)}!${st.getPropertyPriority(p)}`); } return out.sort().join(';'); };
const reshaped = () => {
  const out = new Set(), todo = [G.gsap?.globalTimeline, ...Object.values(G.__timelines || {})], thing = x => !!x && typeof x === 'object';
  const odd = v => Object.entries(v).some(([k, x]) => k === 'css' || k === 'startAt' ? thing(x) && odd(x) : k === 'keyframes' ? oddKeys(x) : !TWEENED.has(k));
  const oddKeys = x => Array.isArray(x) ? x.some(y => !thing(y) || odd(y)) : !thing(x) || Object.entries(x).some(([k, y]) => k !== 'ease' && k !== 'easeEach' && (/^\d+(\.\d+)?%$/.test(k) ? !thing(y) || odd(y) : !TWEENED.has(k)));
  while (todo.length) { const x = todo.pop(); if (!thing(x)) continue; if (typeof x.getChildren === 'function') todo.push(...x.getChildren(true, true, false)); else if (typeof x.targets === 'function' && x.vars && odd(x.vars)) for (const e of x.targets()) if (e instanceof Element) out.add(e); }
  return out;
};
const bake = () => {
  bakes = []; let odd = null; const zero = v => v === '0px', bare = v => v === 'none' || v === '' || v === 'initial', plain = v => v === 'none' || v === 'normal' || v === '';
  const around = el => { const l = []; for (let p = el; p; p = p.parentElement) l.push(p); return l; };
  for (const el of [...document.querySelectorAll('*')]) {
    if (bakes.length === 8) break;
    if (el._svg || NEVER_BAKED.has(el._tag) || el.firstChild) continue;
    const s = getComputedStyle(el), r = +(/^blur\(([0-9.]+)px\)$/.exec(s.filter.trim())?.[1] ?? 0); if (!(r >= 24)) continue;
    const w = el.offsetWidth, h = el.offsetHeight; if (w * h * r < 15e6 || s.display === 'none' || s.position === 'static') continue;
    if (!plain(getComputedStyle(el, '::before').content) || !plain(getComputedStyle(el, '::after').content)) continue;
    if (s.backgroundImage.includes('url(') || s.backgroundAttachment !== 'scroll' || s.backgroundClip !== 'border-box' || s.backgroundBlendMode !== 'normal') continue;
    if (!bare(s.backdropFilter) || !bare(s.clipPath) || !bare(s.maskImage) || ![s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth].every(zero)) continue;
    odd ??= reshaped(); const up = around(el); if (up.some(e => odd.has(e) || getComputedStyle(e).animationName !== 'none' || e.getAnimations().length)) continue;
    // A clip in the flow of the page takes its boxes away with it, so it has to stay for the whole film. HyperFrames looks at six moments.
    if (clips.some(c => flows(c) && c.el.contains(el) && [0, .2, .4, .6, .8, 1].some(k => !shows(c, main.d * k)))) continue;
    const k = r >= 40 ? .25 : .5, pad = Math.ceil(r * 3), W = w + pad * 2, T = h + pad * 2, cw = Math.max(1, Math.round(W * k)), ch = Math.max(1, Math.round(T * k)); if (cw > 4096 || ch > 4096 || cw * ch > 4194304) continue;
    const look = `position:absolute;left:${pad}px;top:${pad}px;width:${w}px;height:${h}px;box-sizing:border-box;background-color:${s.backgroundColor};background-image:${s.backgroundImage};background-size:${s.backgroundSize};background-position:${s.backgroundPosition};background-repeat:${s.backgroundRepeat};border-radius:${s.borderRadius};box-shadow:${s.boxShadow};filter:blur(${r}px)`.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const img = new Image(); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="${ch}" viewBox="0 0 ${W} ${T}"><foreignObject width="${W}" height="${T}"><div xmlns="http://www.w3.org/1999/xhtml" style="position:relative;width:${W}px;height:${T}px;overflow:visible;"><div style="${look}"></div></div></foreignObject></svg>`)}`;
    if (!img.naturalWidth) continue;
    const canvas = document.createElement('canvas'); canvas.width = cw; canvas.height = ch; canvas.getContext('2d').drawImage(img, 0, 0, cw, ch);
    canvas.setAttribute('data-hf-static-blur-canvas', '1'); canvas.style.cssText = `position:absolute;left:${-pad}px;top:${-pad}px;width:${W}px;height:${T}px;pointer-events:none`;
    const had = {}; for (const p in COVERED) { had[p] = el.style.getPropertyValue(p); el.style.setProperty(p, COVERED[p]); }
    el.setAttribute('data-hf-static-blur-baked', '1'); el.appendChild(canvas);
    const minded = up; for (let e = el; e = e.previousElementSibling;) if (!e._svg) minded.push(e);
    bakes.push({ el, canvas, had, w, h, was: new Map(minded.map(e => [e, stiff(e)])) }); for (const e of minded) e._minded = true;
  }
};
// Whoever puts one blur back changes that box, which those after it see.
const rebake = () => {
  if (!bakes?.length) return;
  for (let more = true; more;) {
    more = false; const seen = [...doubts]; doubts.clear();
    for (const b of [...bakes]) {
      if (!seen.some(([el, hard]) => b.was.has(el) && (hard || stiff(el) !== b.was.get(el))) && b.el.offsetWidth === b.w && b.el.offsetHeight === b.h) continue;
      bakes.splice(bakes.indexOf(b), 1); more = true; b.canvas.remove(); b.el.removeAttribute('data-hf-static-blur-baked');
      for (const p in COVERED) if (b.el.style.getPropertyValue(p) === COVERED[p]) b.el.style.setProperty(p, b.had[p]);
    }
  }
};
// What HyperFrames does with the timeline of the film when it finds it: a ten-thousandth of its length ahead and back. With a tween that goes on for ever that is past the end of the film,
// and a tween that has been over shows its own first values again, not those of the last one that was written down.
let bound = null;
const bind = tl => {
  if (tl === bound) return; bound = tl; if (!tl?.progress || !tl.totalTime) return; tl.timeScale?.(1); const all = +tl.totalDuration?.() > 0;
  run(() => { tl.progress(all ? 1e-4 : 1, true); if (all) tl.totalTime(0, false); else tl.progress(0, false); tl.pause?.(); });
};
// The moment of the frame before `t`, where the page is not there yet.
const before = t => { const fps = main ? FPS : SET.fps || +rootOf()?.getAttribute('data-fps') || 30; if ((!main || Math.abs(t - last - 1 / fps) > .5 / fps) && t > .5 / fps) H(LOG, 'tell', Math.max(0, t - 1 / fps)); };
const frame = t => {
  world++; painted = false;
  now = t; const first = !main;
  if (!main) { run(() => G.__hfFlushSync?.()); main = info(); FPS = SET.fps || +main.root.getAttribute('data-fps') || 30; findClips(); } else if (!main.tl) main = info();
  // A process whose first picture is a later one plays the frame at 0 as well.
  if (first) { last = -1 / FPS; unveil(); dress(0); }
  if (first && !rendering) { document.timeline.currentTime = 0; filmTo(0); }
  document.timeline.currentTime = t * 1000;
  // All files are looked into before the first one is waited for.
  const films = clips.filter(c => c.media && shows(c, t)); if (films.length > 1) for (const c of films) if (c.len === undefined) H(FILM, c.el._id, 1, 0, -1); for (const c of films) film(c, t);
  if (first) {
    // Before GSAP's clock has beaten for the first time it holds back what a new tween sets, and one that begins in the same step measures the old state. In a film that is so in the first two frames.
    // `check` and `snapshot` look at a page that has been open for a while.
    if (!SET.played) run(() => G.gsap?.updateRoot?.(G.gsap.ticker?.time ?? 0));
    bind(main.tl); seekLines(0, false);
    if (SET.played) run(bake);
  }
  if (SET.played) {
    if (t < last && H(MOVERS).length) move(0);
    // Motion blur goes through the whole film once, when the first frame is drawn. The tweens it meets there read their first values.
    if (first && t > 0 && G.gsap && main.root.getAttribute('data-motion-blur') === 'on') { now = document.timeline.currentTime = 0; dress(0); blur(0); now = t; document.timeline.currentTime = t * 1000; }
    if (t < last && stops(-1, last, true).length) move(0);
    if (t - last > 1.5 / FPS) skip(t); else if (Math.abs(t - last - 1 / FPS) > .5 / FPS && t > .5 / FPS && calls()) move(t - 1 / FPS);
  }
  if (SET.played) H(PASS, Math.round(t * FPS), -1);
  turns = () => {
    move(t);
    others(t);
    dress(t);
    if (!graded && gradeAt !== shape && (gradeAt = shape, document.querySelector('[data-color-grading]'))) { graded = true; run(() => { hfRuntime(); G.__looks = true; try { (G.__hf ??= {}).colorGrading ??= quietly(__grading); } finally { delete G.__looks; } }); }
    if (typeof G.__hf?.colorGrading?.redraw === 'function') run(() => quietly(() => { G.__looks = true; try { G.__hf.colorGrading.refresh(); } finally { delete G.__looks; } G.__hf.colorGrading.redraw(); }));
    blur(t);
    filmTo(t * 1000);
    if (late()) tellSeek(t);
    if (blurred) run(() => __blur.arm());
  };
  if (given) run(() => G.__hf.seek?.(t));
  turn();
  rebake();
  composes = G.__hf_page_composite_pending ? 1 : 0;
  if (waits || canvases.length || composes) H(LOG, 'tell', 1);
};
// Fonts, as HyperFrames settles them before it opens a page: a first family that is only a kind of font becomes Inter,
// and a family the page names without bringing its files gets the faces of the font pack, most of them by an alias.
const KINDS = new Set(['sans-serif', 'serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-sans-serif', 'ui-serif', 'ui-monospace', 'emoji', 'math', 'fangsong', '-apple-system', 'blinkmacsystemfont']);
const WIDE = new Set(['inherit', 'initial', 'unset', 'revert', 'revert-layer']);
const families = v => parts(v.replace(/!\s*important\s*$/i, ''), ',').map(x => x.trim().replace(/^['"]|['"]$/g, '').trim()).filter(Boolean);
const firstVar = v => { const t = v.trim(); if (!/^var\(/i.test(t)) return null; let deep = 0; for (let i = 0; i < t.length; i++) { if (t[i] === '(') deep++; else if (t[i] === ')' && !--deep) { const inner = t.slice(4, i).trim(), c = inner.indexOf(','), name = (c < 0 ? inner : inner.slice(0, c)).trim(); return /^--[\w-]+$/.test(name) ? { name, back: c < 0 ? null : inner.slice(c + 1), rest: t.slice(i + 1) } : null; } } return null; };
const fontDecls = /(^|[;{\s])(--[\w-]+|font-family|font)(\s*:\s*)((?:"[^"]*"|'[^']*'|\([^()]*(?:\([^()]*\)[^()]*)*\)|[^;{}"'()])+)/gi;
// The families of a `font` shorthand, as HyperFrames finds them: what comes after the size and the line height, over any number of lines.
const SIZES_OF_FONTS = /^(?:(?:x{1,3}-)?(?:small|large)|medium|smaller|larger|\d*\.?\d+(?!(?:deg|grad|rad|turn)$)[a-z%]+|(?:calc|min|max|clamp)\(.*\))$/i;
const shortFamilies = v => {
  let deep = 0, quote = null; const isVar = t => /^var\(.*\)$/i.test(t);
  const hidden = v.replace(/[\s\S]/g, c => { if (quote) { if (c === quote) quote = null; return '_'; } if (c === '"' || c === "'") { quote = c; return '_'; } if (c === '(') deep++; const inside = deep > 0; if (c === ')') deep--; return inside ? '_' : c; });
  const list = [...hidden.matchAll(/\S+/g)].map(({ 0: m, index: i }) => ({ text: v.slice(i, i + m.length), m, i })), line = i => list[i].m.includes('/') || !!list[i + 1]?.m.startsWith('/');
  let at = list.findIndex((x, i) => { const k = x.m.indexOf('/'), head = k < 0 ? x.text : x.text.slice(0, k); return SIZES_OF_FONTS.test(head) || isVar(head) && line(i); });
  if (at >= 0) { const m = list[at].m, k = m.indexOf('/'), next = list[at + 1]?.m; at += k >= 0 ? k === m.length - 1 ? 2 : 1 : next === '/' ? 3 : next?.startsWith('/') ? 2 : 1; }
  else { for (let i = 0; i < list.length - 1; i++) if (isVar(list[i].text)) at = i; if (at < 0) return ''; at++; }
  return list[at] ? v.slice(list[at].i).trim() : '';
};
// A family that the pack does not hold comes from Google, for the letters of the page. What to ask for is what HyperFrames asks for.
const GOOGLE = 'https://fonts.googleapis.com/css2?family=', TITLES = { ibm: 'IBM', jetbrains: 'JetBrains', eb: 'EB', jp: 'JP', kr: 'KR', sc: 'SC', tc: 'TC' };
const titled = slug => slug.split('-').map(w => TITLES[w] || w[0].toUpperCase() + w.slice(1)).join(' ');
const onScreen = m => !m?.trim() || m.split(',').some(q => /^(all|screen)$/i.test(q.trim()));
// The font sheets of Google that the page itself links to, by family.
const googleSheets = () => {
  const out = new Map(), add = u => {
    if (!/^https:\/\/fonts\.googleapis\.com\//.test(u)) return;
    for (const [, q] of u.split('#')[0].matchAll(/[?&]family=([^&]*)/g)) for (const f of q.split('|')) { let n = f; try { n = decodeURIComponent(f.replace(/\+/g, ' ')); } catch {} n = n.split(':')[0].trim().toLowerCase(); if (n) out.set(n, [...(out.get(n) || []).filter(x => x !== u), u]); }
  };
  for (const e of document.querySelectorAll('link, style')) {
    if (e.hasAttribute('disabled') || !onScreen(e.getAttribute('media')) || !/^(text\/css)?$/i.test((e.getAttribute('type') || '').trim())) continue;
    if (e.localName === 'link') { const rel = (e.getAttribute('rel') || '').toLowerCase().split(/\s+/); if (rel.includes('stylesheet') && !rel.includes('alternate')) add(e.getAttribute('href') || ''); }
    else for (const m of (e.textContent.includes('@import') ? e.textContent : '').matchAll(/@import\s+(?:url\(\s*['"]?([^'")\s]+)['"]?\s*\)|['"]([^'"]+)['"])\s*([^;]*)/gi)) if (onScreen(m[3])) add(m[1] || m[2]);
  }
  return out;
};
// All letters of the page in both cases, cut to what fits into an address. Nothing when that cannot be done: then whole fonts come.
const pageLetters = all => {
  const long = t => encodeURIComponent(t).length, MOST = 1700, set = new Set(), langs = new Set();
  for (const e of document.querySelectorAll('[lang]')) { const l = e.getAttribute('lang').split('-')[0].toLowerCase(); if (/^[a-z]{2,3}$/.test(l)) langs.add(l); }
  const both = (to, c) => { to.add(c); for (const v of c.toUpperCase() + c.toLowerCase()) to.add(v); for (const l of langs) try { for (const v of c.toLocaleUpperCase(l) + c.toLocaleLowerCase(l)) to.add(v); } catch {} };
  for (const c of new Set(all)) both(set, c);
  const wide = /text-transform\s*:[^;{}]*\bfull-width\b/i.test(all), kana = /text-transform\s*:[^;{}]*\bfull-size-kana\b/i.test(all);
  if (wide) for (const c of [...set]) { const k = c.codePointAt(0); if (k >= 33 && k <= 126) set.add(String.fromCodePoint(k + 65248)); }
  if (kana) for (const c of [...set]) { const i = '\u3041\u3043\u3045\u3047\u3049\u3063\u3083\u3085\u3087\u308e\u30a1\u30a3\u30a5\u30a7\u30a9\u30c3\u30e3\u30e5\u30e7\u30ee\u30f5\u30f6'.indexOf(c); if (i >= 0) set.add('\u3042\u3044\u3046\u3048\u304a\u3064\u3084\u3086\u3088\u308f\u30a2\u30a4\u30a6\u30a8\u30aa\u30c4\u30e4\u30e6\u30e8\u30ef\u30ab\u30b1'[i]); }
  // In order, so that the same letters make the same address after every change of the page.
  const list = [...set].filter(c => !/[\ud800-\udfff]/.test(c) || c.length === 2).sort((a, b) => a.codePointAt(0) - b.codePointAt(0)); if (!list.length) return null;
  if (long(list.join('')) <= MOST) return [list.join('')];
  if (wide || kana) return null;
  const alone = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\uAC00-\uD7A3]$/u, tied = new Set();
  for (const m of all.matchAll(/[^\p{M}]\p{M}+/gu)) for (const c of m[0] + m[0].normalize('NFC') + m[0].normalize('NFD')) both(tied, c);
  let run = [...new Set([...list.filter(c => !alone.test(c) || tied.has(c)), ...tied])].join(''), size = long(run); if (size > MOST) return null;
  const runs = []; for (const c of list) if (alone.test(c) && !tied.has(c)) { const n = long(c); if (run && size + n > MOST) { runs.push(run); run = ''; size = 0; } run += c; size += n; }
  runs.push(run); return runs;
};
const rangeOf = t => { const p = [...new Set([...t].map(c => c.codePointAt(0)))].sort((a, b) => a - b), x = n => n.toString(16).toUpperCase().padStart(4, '0'), out = []; for (let i = 0; i < p.length;) { let j = i; while (j + 1 < p.length && p[j + 1] === p[j] + 1) j++; out.push(i === j ? 'U+' + x(p[i]) : `U+${x(p[i])}-${x(p[j])}`); i = j + 1; } return out.join(', '); };
// The `@font-face` rules for families from Google: `list` holds how the page spells one, and its name there.
const googleFaces = (list, all) => {
  const runs = pageLetters(all) || [''], mine = googleSheets(), withText = (u, t) => !t || /[?&]text=/.test(u) ? u : `${u.split('#')[0]}${u.includes('?') ? '&' : '?'}text=${encodeURIComponent(t)}`;
  const plain = name => t => `${GOOGLE}${encodeURIComponent(name)}:ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,400;1,700${t ? `&text=${encodeURIComponent(t)}` : ''}`;
  const ways = list.map(({ name, known }) => { const own = known ? null : mine.get(name.toLowerCase()); return own ? own.map(u => t => withText(u, t)) : [plain(name)]; });
  const read = (as, name, way) => {
    const urls = [...new Set(runs.map(way))]; let out = '';
    urls.forEach((u, i) => {
      for (const [, body] of (H(READ, u) || '').matchAll(/@font-face\s*\{([^}]*)\}/g)) {
        const of = body.match(/font-family:\s*['"]([^'"]+)['"]/i), src = body.match(/src:\s*url\(([^)]+)\)\s*format\(['"]woff2['"]\)/); if (!src || (of && of[1].toLowerCase() !== name.toLowerCase())) continue;
        const has = (p, d) => (body.match(new RegExp(p + ':\\s*([^;]*)')) || [0, d])[1].trim(), range = urls.length > 1 ? rangeOf(runs[i]) : has('unicode-range', '');
        out += `@font-face {font-family: "${as.replace(/["\\]/g, '')}"; src: url("${src[1].replace(/['"]/g, '')}") format("woff2"); font-style: ${has('font-style', 'normal')}; font-weight: ${has('font-weight', '400')}; font-display: block;${range ? ` unicode-range: ${range};` : ''}}\n`;
      }
    });
    return out;
  };
  H(AHEAD, ways.flat().flatMap(w => runs.map(w)).join('\n'));
  return list.map(({ as, name }, i) => ways[i].map(w => read(as, name, w)).join('') || (mine.has(name.toLowerCase()) ? read(as, name, plain(name)) : ''));
};
// HyperFrames makes links of the sheets that a <style> imports from the web, at the end of <head>.
const liftImports = () => {
  const had = new Set();
  for (const s of document.querySelectorAll('style')) {
    const css = s.textContent; if (!css.includes('@import')) continue;
    const kept = css.replace(/@import\s+url\(\s*['"]?([^'")\s]+)['"]?\s*\)\s*;?/gi, (all, url) => {
      if (!/^https?:\/\//.test(url)) return all;
      if (!had.has(url)) { had.add(url); const l = document.createElement('link'); l.setAttribute('rel', 'stylesheet'); l.setAttribute('href', url); document.head.appendChild(l); }
      return '';
    });
    if (kept !== css) s.textContent = kept;
  }
};
const dressFonts = () => {
  const styles = [...document.querySelectorAll('style')], inline = [...document.querySelectorAll('[style]')], named = [...document.querySelectorAll('[data-font-family]')];
  const css = styles.map(s => s.textContent.replace(/\/\*[\s\S]*?\*\//g, '')), held = new Set(), own = new Map(), wanted = new Map();
  if (!styles.length && !inline.length) return;
  const each = (t, f) => t.replace(/@font-face\s*\{[^}]*\}|[^@]+|@/g, b => b.startsWith('@font-face') ? b : b.replace(fontDecls, f));
  const brought = t => { for (const b of t.matchAll(/@font-face\s*\{([^}]*)\}/gi)) { const m = b[1].match(/font-family\s*:\s*([^;]+)/i); if (m) held.add(m[1].trim().replace(/^['"]|['"]$/g, '').trim().toLowerCase()); } };
  css.forEach(brought);
  for (const l of document.querySelectorAll('link[rel~="stylesheet"]')) { const h = l.getAttribute('href') || ''; if (h && !/^(https?:)?\/\/fonts\.googleapis\.com\//i.test(h)) brought(H(READ, h) || ''); }
  const seeVars = t => each(t, (all, a, prop, c, v) => { if (prop.startsWith('--')) own.set(prop, v); return all; });
  css.forEach(seeVars); for (const e of inline) if (e.getAttribute('style').includes('--')) seeVars(e.getAttribute('style'));
  const swap = v => {
    const x = firstVar(v);
    if (x) { if (own.get(x.name) || x.back === null) return null; const b = swap(x.back); return b ? `var(${x.name}, ${b})${x.rest}` : null; }
    const l = families(v); return l.length && KINDS.has(l[0].toLowerCase()) ? `Inter, ${v.trim()}` : null;
  };
  const swapped = t => each(t, (all, a, prop, c, v) => { if (prop.toLowerCase() === 'font') return all; const n = swap(v); return n ? a + prop + c + n : all; });
  styles.forEach((s, i) => { const n = swapped(css[i]); if (n !== css[i]) { s.textContent = css[i] = n; } });
  for (const e of inline) { const t = e.getAttribute('style'); if (!/font-family|--/i.test(t)) continue; const n = swapped(t); if (n !== t) e.setAttribute('style', n); }
  for (const e of named) { const n = swap(e.getAttribute('data-font-family')); if (n) e.setAttribute('data-font-family', n); }
  own.clear(); css.forEach(seeVars); for (const e of inline) if (e.getAttribute('style').includes('--')) seeVars(e.getAttribute('style'));
  const names = JSON.parse(H(READ, 'kilat-fonts:names.json') || '{}');
  const segments = (v, deep = 0) => {
    const l = families(v), x = deep < 8 ? firstVar(v) : null; if (!x) return [l];
    const from = own.get(x.name) || x.back; if (from === null) return [l];
    const first = segments(from, deep + 1); if (!first.some(s => s.length)) return [];
    return l.length > 1 ? [...first, l.slice(1)] : first;
  };
  const want = v => {
    for (const l of segments(v)) {
      const covered = new Set();
      for (const f of l) {
        const k = f.toLowerCase(); if (k.startsWith('var(') || KINDS.has(k) || WIDE.has(k)) continue;
        if (!held.has(k) && names[k]) { if (covered.has(names[k])) continue; covered.add(names[k]); }
        if (!held.has(k)) wanted.has(k) || wanted.set(k, f);
      }
    }
  };
  const look = t => each(t, (all, a, prop, c, v) => { prop = prop.toLowerCase(); if (prop === 'font-family') want(v); else if (prop === 'font') want(shortFamilies(v)); return all; });
  css.forEach(look); for (const e of inline) if (/font/i.test(e.getAttribute('style'))) look(e.getAttribute('style'));
  for (const e of named) want(e.getAttribute('data-font-family'));
  if (!wanted.size) return;
  const seen = new Set(), all = document.documentElement.outerHTML + document.documentElement.textContent;
  for (const c of new Set(all)) for (const x of c + c.toLowerCase() + c.toUpperCase()) seen.add(x.codePointAt(0));
  for (const m of all.matchAll(/[\ud800-\udbff][\udc00-\udfff]/g)) seen.add(m[0].codePointAt(0));
  const LATIN = /^U\+0000-00FF, U\+0131/i, linked = googleSheets(), far = []; let out = '';
  for (const [k, name] of wanted) {
    const slug = names[k], sheet = slug && H(READ, `kilat-fonts:${slug}/faces.css`);
    // Google's color emoji are drawings in layers, which this engine cannot read. The installed ones are pictures of the same.
    if (k === 'noto color emoji') continue;
    if (!sheet) { far.push({ as: name, name: slug ? titled(slug) : name.replace(/\+/g, ' '), known: !!slug }); continue; }
    for (const [, body, more] of sheet.matchAll(/@font-face \{([^}]*)\}( \/\* symbols \*\/)?/g)) {
      // Google's own sheet, which a page may link to, has no such signs. Then they come from another font.
      if (more && linked.has(k)) continue;
      const range = body.match(/unicode-range: ([^;]*)/)?.[1];
      // HyperFrames asks for the letters of the page only, so a face has no others.
      if (range && !LATIN.test(range) && !range.split(',').some(r => { const [a, b] = r.trim().slice(2).split('-').map(x => parseInt(x, 16)); for (const c of seen) if (c >= a && c <= (b ?? a)) return true; return false; })) continue;
      out += `@font-face {${body.replace('$NAME', name.replace(/["\\]/g, '')).replace('url("', `url("kilat-fonts:${slug}/`)}}\n`;
    }
  }
  if (far.length) googleFaces(far, all).forEach((t, i) => { if (t) out += t; else if (!far[i].known) H(LOG, `font not brought by the page: ${far[i].as}`); });
  if (!out) return;
  const s = document.createElement('style'); s.setAttribute('data-hyperframes-deterministic-fonts', 'true'); s.textContent = out;
  const last = [...document.querySelectorAll('style, link[rel~="stylesheet"]')].pop(); if (last) last.after(s); else document.head.appendChild(s);
};
// A drawing in a clip or in a mounted composition finds its own gradients and shapes, though their names stand elsewhere on the page as well. HyperFrames renames the second of them; here the name stays for selectors, and `data-kilat-id` holds the new one for references.
// It only does so while it mounts compositions. On a page without any, a name means the first element that has it, be it a <div>.
const nameDrawings = () => {
  if (!document.querySelector('[data-composition-src]:not([data-composition-src=""])')) return;
  const named = [...document.querySelectorAll('svg [id], svg[id]')]; if (!named.length) return;
  const count = new Map(); for (const e of document.querySelectorAll('[id]')) { const l = count.get(e.id); if (l) l.push(e); else if (e.id) count.set(e.id, [e]); }
  if (!named.some(e => e.id && count.get(e.id).length > 1)) return;
  const CLIP = '[data-start]:not([data-composition-id]):not([data-composition-src])', hosts = [...document.querySelectorAll('[data-composition-src]')], inHost = e => { for (; e; e = e.parentElement) if (hosts.includes(e)) return true; return false; };
  const clips = [...document.querySelectorAll(CLIP)].filter(c => c.parentElement && !c.parentElement.closest(CLIP) && c.parentElement.closest('[data-composition-id]') && !inHost(c));
  const scopes = [...hosts.map(root => ({ root, name: root.getAttribute('data-composition-id') || 'composition' })), ...clips.map((root, i) => ({ root, name: 'clip-' + i }))]; if (!scopes.length) return;
  const roots = new Map(scopes.map(s => [s.root, s])), of = new Map(), REF = /url\(\s*(["']?)#([^"')]+)\1\s*\)/gi, isRef = (n, v) => (n === 'href' || n.endsWith(':href')) && v[0] === '#';
  for (const s of scopes) { s.refs = []; s.ids = new Set(); s.used = new Set(); s.map = new Map(); }
  const scopeOf = e => { for (; e; e = e.parentElement) if (roots.has(e)) return roots.get(e); return null; };
  // Asking for the elements that name another one is much cheaper than reading every attribute of a long film.
  const NAMING = ['fill', 'stroke', 'style', 'clip-path', 'mask', 'filter', 'marker', 'marker-start', 'marker-mid', 'marker-end'].map(n => `[${n}*="url("]`).join() + ',[href^="#"],[xlink\\:href^="#"]';
  for (const s of scopes) for (const e of [s.root, ...s.root.querySelectorAll(NAMING)]) for (const a of e.attributes) {
    const link = isRef(a.name, a.value); if (!link && !/url\(\s*["']?#/i.test(a.value)) continue; if (scopeOf(e) !== s) break;
    s.refs.push([e, a.name, a.value, link]); if (link) s.used.add(a.value.slice(1)); else for (const m of a.value.matchAll(REF)) s.used.add(m[2]);
  }
  for (const e of named) { const s = scopeOf(e); if (s) { s.ids.add(e.id); if (s.used.has(e.id)) of.set(e, s); } }
  const far = new Map();
  for (const [id, all] of count) {
    if (all.length < 2) continue;
    const keeper = all.find(e => !of.has(e)) ?? all[0];
    for (const e of all) { const s = of.get(e); if (e === keeper || !s) continue; s.map.set(id, `${s.name}--${id}`); }
    for (const e of all) { const s = of.get(e), to = s && s.map.get(id); if (!to) continue; e.setAttribute('data-kilat-id', to); if (e === all[0]) far.set(id, to); }
  }
  for (const s of scopes) { const to = id => s.map.get(id) ?? (s.ids.has(id) ? undefined : far.get(id));
    for (const [e, n, v, link] of s.refs) { const w = link ? (to(v.slice(1)) ? '#' + to(v.slice(1)) : v) : v.replace(REF, (m, q, id) => to(id) ? `url(${q}#${to(id)}${q})` : m); if (w !== v) e.setAttribute(n, w); } }
};
// The variables of a page as CSS, the way the compiler of HyperFrames writes them: those of a mounted file for its host, those of the page for `:root`, and each element that declares some gets them as well. A name that a sheet of the page sets itself is left alone.
const varStyles = () => {
  const by = G.__hfVariablesByComp || {}, own = [...document.querySelectorAll('[data-composition-variables]')], over = G.__hfVariables || {}; if (!own.length && !Object.keys(by).length) return;
  const css = [...document.querySelectorAll('style')].map(s => s.textContent).join('\n'), named = new Set(); for (const [w] of css.matchAll(/[\w-]+(?=\s*:)/g)) for (let i = w.indexOf('--'); i >= 0; i = w.indexOf('--', i + 1)) named.add(w.slice(i));
  const rules = [], put = (sel, vars) => { const l = Object.entries(vars).filter(([, v]) => typeof v === 'string' && v !== '' || typeof v === 'number').map(([k, v]) => `${__start.css(k)}: ${String(v).replace(/[;{}<>\r\n]/g, '')};`); if (l.length) rules.push(`${sel} {${l.join('')}}`); };
  const layer = (said, host = {}) => { const out = {}; for (const k in said) if (!named.has(__start.css(k))) out[k] = said[k]; for (const k in host) if (Object.hasOwn(said, k)) out[k] = host[k]; for (const k in over) if (Object.hasOwn(said, k) || Object.hasOwn(host, k)) out[k] = over[k]; return out; };
  for (const id in by) { const v = {}; for (const k in by[id]) if (Object.hasOwn(over, k)) v[k] = over[k]; else if (!named.has(__start.css(k))) v[k] = by[id][k]; put(`[data-composition-id="${CSS.escape(id)}"]`, v); }
  put(':root', layer(readVars(document.documentElement, 'data-composition-variables')));
  own.forEach((el, i) => { el.setAttribute('data-hf-var-scope', i + 1); put(`[data-hf-var-scope="${i + 1}"]`, layer(readVars(el, 'data-composition-variables'), readVars(el.parentElement?.closest('[data-variable-values]'), 'data-variable-values'))); });
  if (!rules.length) return; const s = document.createElement('style'); s.setAttribute('data-hf-composition-variables', ''); s.textContent = rules.join('\n'); document.head.appendChild(s);
};
// What the runtime of HyperFrames does to a page when it starts: after the scripts of <body>, before it reads a timeline, and before anyone hears that the page is ready.
// The page and the film's own box get their size and lose their margins. The clips right inside it leave the flow, and one without a size of its own gets that of the film.
const PLAIN = new Set(['script', 'style', 'link', 'meta']), pixels = (el, n) => { const v = parseFloat(el.getAttribute(n) || ''); return v > 0 && Number.isFinite(v) ? v + 'px' : null; };
const dressIn = (st, k, v) => { if (st[k] !== v) st[k] = v; };
const placeClips = root => {
  const at = getComputedStyle(root), st = root.style;
  // The runtime makes the box `relative`. Out of the flow in the corner it looks the same, and there a change inside costs a small layout only.
  if (!st.position && !(/absolute|fixed/.test(at.position) && parseFloat(at.top) === 0 && parseFloat(at.left) === 0)) st.position = 'relative'; dressIn(st, 'overflow', 'hidden');
  const kids = [...root.children].filter(el => !PLAIN.has(el._tag) && el.hasAttribute('data-start')), shut = kids.filter(el => el.style.getPropertyValue('display') === 'none').map(el => [el, el.style.getPropertyPriority('display')]);
  for (const [el] of shut) el.style.removeProperty('display');
  for (const el of kids) {
    const s = el.style, nil = v => v === '0px' || v === '0'; if (!(nil(s.top) && nil(s.left) && s.width === '100%' && s.height === '100%' && /translate\(\s*-50%\s*,\s*-50%\s*\)/.test(s.transform)) || el.hasAttribute('data-width') || el.hasAttribute('data-height')) continue;
    const was = [s.top, s.left, s.width, s.height]; s.top = s.left = s.width = s.height = ''; const c = getComputedStyle(el);
    if (['top', 'bottom', 'left', 'right'].every(k => c[k] === 'auto') && c.width === '0px' && c.height === '0px') [s.top, s.left, s.width, s.height] = was;
  }
  for (const el of kids) { const p = getComputedStyle(el).position; if (p !== 'absolute' && p !== 'fixed') el.style.position = 'absolute'; }
  for (const k of ['width', 'height']) {
    const todo = [];
    for (const el of kids) {
      if (el._tag === 'audio' || el.style[k]) continue; const own = pixels(el, 'data-' + k), film = el._tag === 'img' || el._tag === 'video'; if (!own && film) continue;
      const v = getComputedStyle(el)[k]; if (own ? v === '0px' || v === 'auto' : v === '0px') todo.push([el, own ?? '100%']);
    }
    for (const [el, v] of todo) el.style[k] = v;
  }
  for (const [el, p] of shut) el.style.setProperty('display', 'none', p);
};
const settleIn = () => {
  run(() => __start.edits(document)); run(() => __start.bind(document));
  for (const [tag, css] of [['hf-audio-group', 'hf-audio-group{display:contents!important}hf-audio-group[data-hidden]{display:none!important}'], ['hf-color-group', 'hf-color-group{display:contents!important}']]) if (document.querySelector(tag)) { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); }
  if (G.gsap) { run(() => G.gsap.registerPlugin?.({ name: '_auto', init: () => false })); run(() => __start.eases(G.gsap)); }
  const page = [document.documentElement, document.body].filter(Boolean); for (const { style } of page) { dressIn(style, 'margin', '0px'); dressIn(style, 'padding', '0px'); dressIn(style, 'overflow', 'hidden'); }
  run(() => __start.vars(document));
  const root = rootOf(); if (!root || root._svg) return;
  if (!root.hasAttribute('data-start')) root.setAttribute('data-start', '0');
  for (const k of ['width', 'height']) { const v = pixels(root, 'data-' + k); if (!v) continue; dressIn(root.style, k, v); root.style.setProperty('--comp-' + k, v); for (const { style } of page) dressIn(style, k, v); }
  run(() => placeClips(root));
  // It shows the film's own box, whatever the page says.
  if (getComputedStyle(root).visibility !== 'visible') root.style.visibility = 'visible';
};
// HyperFrames keeps everything that has a time of its own hidden until it has gone through the clips once, which is after the scripts of the page and the timers they set for right away. A script that asks before finds it hidden, and `innerText` empty.
let veil = false; const unveil = () => { if (veil) { veil = false; H(VEIL, 0); } };
const boot = () => {
  veil = true; H(VEIL, 1);
  G.__HF_RENDER_CAPTURE_MODE = true; G.__hf ??= {}; run(() => quietly(() => __run(H(GRADING, 1), 'queue.js')));
  const hosts = [...document.querySelectorAll('[data-composition-src]')]; nameHosts(hosts);
  for (const el of hosts) include(el);
  // A host that says how large its composition is, and has no size in its own style, gets that one.
  for (const el of hosts) { const css = el.getAttribute('style') || '', w = el.getAttribute('data-width'), h = el.getAttribute('data-height'); if (w && h) { const more = [css.includes('width') ? '' : `width:${w}px`, css.includes('height') ? '' : `height:${h}px`].filter(Boolean).join(';'); if (more) el.setAttribute('style', css ? css + ';' + more : more); } }
  run(varStyles); run(liftImports); run(dressFonts);
  hangTemplates(document); openInside(document); run(nameDrawings);
  joinScripts();
  // Modules and deferred files run when the page has been read, before anyone hears that it is ready. HyperFrames keeps the scripts of <body> back even longer: until the page and its fonts have been loaded.
  const all = [...document.querySelectorAll('script')], late = s => s.getAttribute('type') === 'module' || (s.hasAttribute('defer') && s.hasAttribute('src')), kept = new Set(document.body?.querySelectorAll('script'));
  const start = (own, at) => { for (const s of all) if (kept.has(s) === own && late(s) === at) launch(s); };
  start(false, false); start(false, true);
  document.readyState = 'interactive'; document.dispatchEvent(new Event('DOMContentLoaded', { bubbles: true }));
  // Whoever has asked by now hears that a file has arrived. Videos of the page say nothing, because HyperFrames never loads them there.
  for (const e of document.querySelectorAll('img, image, link, audio, svg[onload]')) if (e._done === undefined && listens(e)) arrived(e);
  document.readyState = 'complete'; document.dispatchEvent(new Event('readystatechange')); G.dispatchEvent(new Event('load'));
  // What these scripts want to do once the page is there, they do right after the last of them.
  run(() => __start.words(document));
  const loaded = G.onload; gate = []; start(true, false); start(true, true); for (const h of held.splice(0)) { nameElements(); moduleRun(h.s.textContent); } const waiting = gate; gate = null;
  settleIn(); giveSeeks(); later(unveil, 20, false, []);
  run(() => bind(info().tl));
  for (const [at, type, f] of waiting) run(() => typeof f === 'function' ? f.call(at, new Event(type)) : f.handleEvent(new Event(type)));
  if (typeof G.onload === 'function' && G.onload !== loaded) run(() => G.onload(new Event('load')));
  // HyperFrames says so before it films the first frame. Some pages draw nothing until then.
  G.__renderReady = true;
  run(() => G.__hfFlushSync?.());
};
// A composition file can be used many times, so its styles and scripts see only the element that hosts it.
const reEsc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const parts = (t, by) => { const out = []; let deep = 0, q = '', from = 0; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '\\') i++; else if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '(' || c === '[') deep++; else if (c === ')' || c === ']') deep--; else if (c === by && !deep) { out.push(t.slice(from, i)); from = i + 1; } } out.push(t.slice(from)); return out; };
const scopeSel = (sel, scope, comp, rootId) => {
  let t = sel.trim(); if (!t || t === '*') return t;
  const box = `${scope}:not(:has([data-hf-inner-root])), ${scope} > [data-hf-inner-root]`;
  if (rootId) t = t.replace(new RegExp('#' + reEsc(rootId) + '(?![\\w-])', 'g'), `[data-hf-authored-id="${rootId}"]`);
  if (/^(html|body|:root)$/i.test(t)) return box;
  const own = new RegExp(`\\[\\s*data-composition-id\\s*[\\^*$]?=\\s*(["'])${reEsc(comp)}\\1\\s*\\](?:\\s*\\[\\s*data-(?:start|duration)\\s*=\\s*(?:"[^"]*"|'[^']*')\\s*\\])*`, 'g');
  if (own.test(t)) { own.lastIndex = 0; const left = t.replace(own, '').trim(); if (!left) return box; const all = t.replace(own, () => scope); return rootId && left.startsWith('[data-hf-authored-id') ? `${all}, ${scope} ${left}` : all; }
  return `${scope} ${t}`;
};
const scopeCss = (css, scope, comp, rootId) => {
  css = css.replace(/\/\*[\s\S]*?\*\//g, ''); let out = '', i = 0;
  const end = k => { let deep = 0, q = ''; for (; k < css.length; k++) { const c = css[k]; if (q) { if (c === '\\') k++; else if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '{') deep++; else if (c === '}' && !--deep) return k; } return css.length; };
  while (i < css.length) {
    let k = i, q = ''; for (; k < css.length; k++) { const c = css[k]; if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '{' || c === ';') break; }
    if (k >= css.length || css[k] === ';') { out += css.slice(i, k + 1); i = k + 1; continue; }
    const head = css.slice(i, k), z = end(k), body = css.slice(k + 1, z); i = z + 1;
    if (/^\s*@(media|supports|container|layer)/i.test(head)) out += head + '{' + scopeCss(body, scope, comp, rootId) + '}';
    else if (/^\s*@/.test(head)) out += head + '{' + body + '}';
    else out += parts(head, ',').map(x => scopeSel(x, scope, comp, rootId)).join(', ') + '{' + body + '}\n';
  }
  return out;
};
const readVars = (el, name) => { const raw = el?.getAttribute?.(name); if (!raw) return {}; try { const v = JSON.parse(raw); if (!Array.isArray(v)) return v || {}; const o = {}; for (const x of v) if (typeof x.id === 'string' && 'default' in x) o[x.id] = x.default; return o; } catch { return {}; } };
const held = [];
const scoped = (host, comp, live, rootId, vars) => {
  const own = `[data-composition-id="${live}"]`, inIt = n => n === host || host.contains(n);
  const norm = q => { q = q.replace(new RegExp(`\\[\\s*data-composition-id\\s*=\\s*(?:"${reEsc(comp)}"|'${reEsc(comp)}')\\s*\\](?:\\s*\\[\\s*data-(?:start|duration)\\s*=\\s*(?:"[^"]*"|'[^']*')\\s*\\])*`, 'g'), () => own); return rootId ? q.replace(new RegExp('#' + reEsc(rootId) + '(?![\\w-])', 'g'), `[data-hf-authored-id="${rootId}"]`) : q; };
  const all = q => { if (typeof q !== 'string') return document.querySelectorAll(q); const n = norm(q); if (n.includes('data-composition-id')) return list(Array.prototype.filter.call(document.querySelectorAll(n), inIt).map(x => x._id)); return host.querySelectorAll(n); };
  const one = q => all(q)[0] || null;
  const byId = id => { id = String(id); if (id === rootId) { const r = host.querySelector(`[data-hf-authored-id="${id}"]`); if (r) return r; } const f = document.getElementById(id); if (f && inIt(f)) return f; if (host.id === id) return host; return host.querySelector(`[id="${id.replace(/["\\]/g, '\\$&')}"]`); };
  const bound = (t, k) => { const v = Reflect.get(t, k, t); return typeof v === 'function' && v.prototype === undefined ? v.bind(t) : v; };
  const doc = new Proxy(document, { get: (t, k) => k === 'querySelector' ? one : k === 'querySelectorAll' ? all : k === 'getElementById' ? byId : typeof t[k] === 'function' ? t[k].bind(t) : t[k], set: (t, k, v) => { t[k] = v; return true; } });
  const find = t => { if (typeof t !== 'string' && !Array.isArray(t)) return t; const r = typeof t === 'string' ? Array.from(all(t)) : t.flatMap(x => typeof x === 'string' ? Array.from(all(x)) : [x]); if (!r.length) r.toString = () => String(t); return r; };
  const line = tl => { for (const m of ['to', 'from', 'fromTo', 'set']) { const f = tl[m]; tl[m] = (t, ...a) => f.call(tl, find(t), ...a); } return tl; };
  const g = G.gsap && new Proxy(G.gsap, { get(t, k) {
    if (k === 'timeline') return (...a) => line(t.timeline(...a));
    if (k === 'to' || k === 'from' || k === 'fromTo' || k === 'set') return (x, ...a) => t[k](find(x), ...a);
    if (k === 'utils') return new Proxy(t.utils, { get: (u, m) => m === 'toArray' ? (x, ...a) => u.toArray(find(x), ...a) : m === 'selector' ? b => { const r = typeof b === 'string' ? one(b) : b || host; return q => Array.from(r.querySelectorAll(norm(q))); } : typeof u[m] === 'function' ? u[m].bind(u) : u[m] });
    return typeof t[k] === 'function' ? t[k].bind(t) : t[k];
  } });
  const lines = () => comp === live ? G.__timelines : new Proxy(G.__timelines, { get: (t, k) => k === comp ? t[live] ?? t[k] : t[k], set: (t, k, v) => { if (k !== comp) { t[k] = v; return true; } const mine = t[comp] === undefined || t[comp] === t[live]; t[live] = v; if (mine) t[comp] = v; return true; } });
  const hf = new Proxy(G.__hyperframes, { get: (t, k) => k === 'getVariables' ? () => ({ ...vars }) : t[k] });
  const win = new Proxy(G, { get: (t, k) => k === '__timelines' ? lines() : k === '__hyperframes' ? hf : bound(t, k), set: (t, k, v) => { if (k === '__timelines') { if (v && v !== t.__timelines) try { t.__timelines = v; } catch {} return true; } t[k] = v; return true; } });
  return [doc, g, win, hf];
};
// One file hosted several times gives every host its own name, the way the HyperFrames bundler numbers them.
const used = new Map();
const nameHosts = hosts => {
  const count = new Map(), root = document.querySelector('[data-composition-id]')?.getAttribute('data-composition-id');
  for (const h of hosts) { const id = (h.getAttribute('data-composition-id') || '').trim(); if (id) count.set(id, (count.get(id) || 0) + 1); }
  for (const h of hosts) {
    const id = (h.getAttribute('data-composition-id') || '').trim(); if (!id) continue;
    if (count.get(id) < 2 && !used.has(id) && id !== root) { if (h.parentElement) used.set(id, 0); continue; }
    const n = (used.get(id) || 0) + 1; used.set(id, n);
    h.setAttribute('data-hf-original-composition-id', id); h.setAttribute('data-composition-id', `${id}__hf${n}`);
  }
};
const include = (el, deep = 0) => {
  const src = el.getAttribute('data-composition-src'), html = H(READ, src); if (html === null) { H(LOG, 'composition not found: ' + src); return; }
  const f = wrap(H(PARSE, html, 0)), t = f.querySelector('template'), from = t ? t.content : f.querySelector('body') || f;
  const liveId = el.getAttribute('data-composition-id'), id = el.getAttribute('data-hf-original-composition-id') || liveId, roots = [...from.querySelectorAll('[data-composition-id]')];
  const inner = id ? roots.find(r => r.getAttribute('data-composition-id') === id) : roots[0], said = (inner || roots[0])?.getAttribute('data-composition-id') || '';
  const comp = id || said, scriptComp = said || id || '', live = liveId || comp, rootId = inner?.id || '', scope = `[data-composition-id="${live}"]`;
  if (!id && live) el.setAttribute('data-composition-id', live);
  for (const c of [...el.childNodes]) c.remove(); el.setAttribute('data-composition-file', src);
  const vars = { ...readVars(f.querySelector('html'), 'data-composition-variables'), ...readVars(inner, 'data-composition-variables'), ...readVars(el, 'data-variable-values') };
  if (live && Object.keys(vars).length) (G.__hfVariablesByComp ??= {})[live] = vars;
  const styles = [...(t ? [] : f.querySelectorAll('head style')), ...from.querySelectorAll('style')], links = f.querySelectorAll('link'), codes = [...(t ? [] : f.querySelectorAll('head script')), ...from.querySelectorAll('script')];
  const runs = codes.filter(s => { const k = s.getAttribute('type') || ''; return !k || /javascript|module/.test(k); });
  for (const s of runs) s._ran = true;
  for (const l of links) document.head.appendChild(l);
  for (const s of styles) { s.remove(); s.textContent = live ? scopeCss(s.textContent, scope, comp, rootId) : s.textContent; document.head.appendChild(s); }
  for (const s of runs) s.remove();
  if (inner) {
    for (const a of ['data-width', 'data-height', 'data-duration']) if (!el.hasAttribute(a) && inner.hasAttribute(a)) el.setAttribute(a, inner.getAttribute(a));
    const w = inner.getAttribute('data-width'), h = inner.getAttribute('data-height'), css = (inner.getAttribute('style') || '').trim();
    inner.setAttribute('style', `${css ? css + ';' : ''}width:${w ? w + 'px' : '100%'};height:${h ? h + 'px' : '100%'}`);
    for (const a of ['data-composition-id', 'data-start', 'data-duration', 'data-end', 'data-track-index', 'data-track', 'data-composition-src']) inner.removeAttribute(a);
    if (rootId) { inner.removeAttribute('id'); inner.setAttribute('data-hf-authored-id', rootId); }
    inner.setAttribute('data-hf-inner-root', 'true');
    el.appendChild(inner);
  } else for (const c of [...from.childNodes]) el.appendChild(c);
  for (const s of runs) held.push({ s, src: s.getAttribute('src'), module: s.getAttribute('type') === 'module', make: () => scriptComp ? scoped(el, scriptComp, live, rootId, vars) : null });
  if (deep < 8) { const inside = [...el.querySelectorAll('[data-composition-src]')].filter(c => c.getAttribute('data-composition-src') !== src); nameHosts(inside); for (const c of inside) include(c, deep + 1); }
};
const innerRun = h => {
  const code = h.s.textContent, a = h.make();
  if (a) run(() => classic('(function(document,gsap,window,__hyperframes){' + code + '\n})', 'composition').call(G, ...a)); else run(() => classic('(function(){' + code + '\n})()', 'composition'));
};
// HyperFrames puts the scripts of inner compositions at the end of <body>, and there makes one of all scripts that follow each other. It stands before the next file or at the very end.
const PLAINJS = /^\s*((application|text)\/(x-)?(java|ecma)script|text\/(javascript1\.[0-5]|jscript|livescript))?\s*$/i;
const joinScripts = () => {
  // A script that is put in would run at once, and these wait for their turn.
  const body = document.body, made = []; if (!body) return; const add = (src, more = {}) => { const s = document.createElement('script'); if (src) s.setAttribute('src', src); made.push(Object.assign(s, more, { _ran: true })); body.appendChild(s); return s; };
  const had = new Set([...document.querySelectorAll('script[src]')].map(s => s.getAttribute('src').trim())), list = held.filter(h => !h.module), far = h => /^([a-z][\w+.-]*:|\/\/)/i.test(h.src) || h.s.hasAttribute('integrity');
  held.splice(0, held.length, ...held.filter(h => h.module && !h.src));
  const file = h => { if (!had.has(h.src)) { had.add(h.src); add(h.src); } }; for (const h of list) if (h.src && far(h)) file(h);
  let mine = null; for (const h of list) if (!h.src) { mine ??= add('', { _inner: [] }); mine._inner.push(h); } else if (!far(h)) { mine = null; file(h); }
  const runs = []; let l = [];
  for (const s of body.querySelectorAll('script')) if (s.hasAttribute('src') || s.hasAttribute('defer') || s.hasAttribute('async') || /^\s*module\s*$/i.test(s.getAttribute('type') || '')) { if (l.length) runs.push([l, s]); l = []; } else if (!s.hasAttribute('nomodule') && PLAINJS.test(s.getAttribute('type') || '')) l.push(s);
  if (l.length) runs.push([l, null]);
  for (const [l, next] of runs) {
    const inner = l.flatMap(s => s._inner || []), codes = l.map(s => s.textContent.trim()).filter(Boolean), code = codes.join('\n;\n');
    if (l.length < 2) { if (!code && !inner.length) l[0].remove(); continue; }
    if (codes.length > 1 && !isCode(code)) continue;
    for (const s of l) s.remove(); if (!code && !inner.length) continue;
    const s = add('', { _inner: inner }); s.textContent = code; if (next) next.before(s);
  }
  for (const s of made) s._ran = false;
};
// The sound of a page as lines of text for the mixer: tracks, groups and their effects, read the way the HyperFrames renderer reads them.
// Knobs of an effect: lowest, highest, usual value, and whether it moves on a logarithmic scale. A list is a choice, its first entry the usual one. `moves` names the knobs a lane can move.
const HZ = (a, b, c) => [a, b, c, 1], EFFECTS = {
  gain: { gain: [-60, 12, 0] }, peaking: { frequency: HZ(20, 2e4, 1e3), gain: [-40, 40, 0], q: HZ(.1, 20, 1) }, lowshelf: { frequency: HZ(20, 2e3, 200), gain: [-40, 40, 0] }, highshelf: { frequency: HZ(500, 2e4, 4e3), gain: [-40, 40, 0] },
  highpass: { frequency: HZ(20, 2e4, 300), q: HZ(.1, 20, .707) }, lowpass: { frequency: HZ(100, 2e4, 8e3), q: HZ(.1, 20, .707) },
  compressor: { threshold: [-60, 0, -24], ratio: [1, 20, 4], attack: HZ(.01, 2e3, 20), release: HZ(.01, 9e3, 250), knee: [1, 8, 2.83], makeup: [0, 36, 0], mix: [0, 1, 1] },
  limiter: { limit: [-24, 0, -1], attack: [.1, 80, 5], release: HZ(1, 8e3, 50), level_out: [-24, 24, 0] }, truepeak: { ceiling: [-24, 0, -1], lookahead: [.5, 10, 3], release: HZ(10, 2e3, 80) },
  gate: { threshold: [-80, 0, -35], range: [-80, 0, -24], ratio: [1, 20, 10], attack: HZ(.01, 9e3, 1), release: HZ(.01, 9e3, 100) },
  saturate: { type: ['tanh', 'atan', 'cubic', 'exp', 'alg', 'quintic', 'sin', 'erf', 'hard'], threshold: [-40, 0, -6], output: [-24, 24, 0], oversample: [1, 8, 4] }, bitcrush: { bits: [1, 32, 8], samples: [1, 250, 1], mix: [0, 1, 1] }, pitchshift: { semitones: [-12, 12, 0], mix: [0, 1, 1] },
  delay: { time: HZ(1, 5e3, 250), feedback: [.01, .95, .35], mix: [0, 1, .4] }, chorus: { delay: [1, 100, 7], depth: [0, 10, 2], speed: [.01, 10, 1], mix: [0, 1, .5] },
  phaser: { in_gain: [0, 1, .4], out_gain: [0, 2, .74], delay: [.1, 5, 3], decay: [0, .99, .4], speed: [.1, 2, .5], type: ['0', '1'] }, reverb: { size: [.05, 1, .7], damping: [0, 1, .5], wet: [0, 1, .35], dry: [0, 1, .7] },
};
const MOVES = { gain: 'gain', peaking: 'frequency gain q', lowshelf: 'frequency gain', highshelf: 'frequency gain', highpass: 'frequency q', lowpass: 'frequency q', saturate: 'output', delay: 'time feedback mix', chorus: 'delay depth speed mix', phaser: 'in_gain out_gain speed', reverb: 'wet dry' };
// How long an effect rings on after its sound has ended, from the highest value each knob takes.
const TAILS = {
  reverb: k => k('wet') > 0 ? .6 + 2.6 * held01(k('size')) : 0, chorus: k => k('mix') > 0 ? k('delay') / 1e3 : 0, pitchshift: k => k('mix') > 0 ? .2 : 0,
  delay: k => { const gap = Math.min(5, k('time') / 1e3); return k('mix') > 0 && gap > 0 ? Math.ceil(Math.log(1e-3) / Math.log(Math.max(0, Math.min(.999, k('feedback'))))) * gap : 0; },
};
const held01 = v => Math.min(1, Math.max(0, v));
// How far a segment has come, bent by its curve or drawn through a point.
const bent = (u, p) => {
  if (p.viaX === undefined || p.viaY === undefined) return p.curve ? Math.pow(u, Math.pow(2, 2 * p.curve)) : u;
  u = held01(u);
  const n = p.viaX - .5, r = p.viaY - .5, a = .999, o = n > 0 ? n / (a - p.viaX) : n < 0 ? -n / (p.viaX - (1 - a)) : 0, s = r > 0 ? r / (a - p.viaY) : r < 0 ? -r / (p.viaY - (1 - a)) : 0, w = Math.min(1e6, Math.max(1, o, s)), cx = p.viaX + n / w, cy = p.viaY + r / w;
  const e = 2 - 2 * w, A = u * e - 1 + 2 * w * cx, B = -u * e - 2 * w * cx;
  const root = () => { if (Math.abs(A) < 1e-12) return Math.abs(B) < 1e-12 ? u : -u / B; const q = Math.sqrt(Math.max(0, B * B - 4 * A * u)), x = (-B + q) / (2 * A), y = (-B - q) / (2 * A), ok = v => v >= -1e-9 && v <= 1 + 1e-9; return ok(x) ? held01(x) : ok(y) ? held01(y) : u; };
  const k = root(), c = 1 - k, d = c * c + 2 * w * k * c + k * k; return d > 0 ? (2 * w * cy * k * c + k * k) / d : u;
};
const laneAt = (pts, t, log) => {
  if (t <= pts[0].t) return pts[0].v; if (t >= pts.at(-1).t) return pts.at(-1).v;
  let i = 0; while (i + 1 < pts.length && pts[i + 1].t <= t) i++;
  const a = pts[i], b = pts[i + 1], d = b.t - a.t; if (d <= 0) return b.v;
  const u = bent((t - a.t) / d, a); return log && a.v > 0 && b.v > 0 ? Math.exp(Math.log(a.v) + (Math.log(b.v) - Math.log(a.v)) * u) : a.v + (b.v - a.v) * u;
};
// A lane as points joined by straight lines, sampled a hundred times a second where it is not straight.
const lineOf = (pts, log, map) => {
  if (pts.length < 2 || pts.every(p => p.v === pts[0].v)) return [[0, map(pts[0].v)]];
  const out = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], d = b.t - a.t; if (d <= 0) continue;
    if (!a.curve && a.viaX === undefined && !log && map === same1) { out.push([a.t, a.v], [b.t, b.v]); continue; }
    const n = Math.max(2, Math.min(4096, Math.max(8, Math.ceil(d * 100))));
    for (let k = 0; k < n; k++) { const t = a.t + d * k / (n - 1); out.push([t, map(k === n - 1 ? b.v : laneAt(pts, t, log))]); }
  }
  return out;
};
const same1 = v => v, gainOf = v => Number.isFinite(v) ? Math.max(0, Math.min(MAXGAIN, v)) : 1, MAXGAIN = Math.pow(10, 12 / 20);
const finite = v => { const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? +v : NaN; return Number.isFinite(n) ? n : null; }, among = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const pointsOf = (list, [lo, hi]) => {
  const out = [];
  for (const p of list.map(p => {
    const t = finite(p?.t), v = finite(p?.v); if (t === null || v === null) return null;
    const c = among(finite(p.curve) ?? 0, -1, 1), x = finite(p.viaX), y = finite(p.viaY), at = { t: Math.max(0, t), v: among(v, lo, hi) }; if (c) at.curve = c;
    if (x !== null && y !== null) { const a = among(x, .001, .999), b = among(y, .001, .999); if (Math.abs(a - b) >= 1e-6) { at.viaX = a; at.viaY = b; } }
    return at;
  }).filter(Boolean).sort((a, b) => a.t - b.t)) if (out.at(-1)?.t === p.t) out[out.length - 1] = p; else out.push(p);
  return out.slice(0, 512);
};
const RANGES = { volume: [0, MAXGAIN], rate: [.1, 10] }, lanesOf = json => json ? (JSON.parse(json).lanes || []).map(l => ({ target: l.target, points: pointsOf(l.points || [], RANGES[l.target] || [-Infinity, Infinity]) })).filter(l => l.points.length) : [];
const sounds = () => {
  // Nobody draws this frame, but the layers of what will move are as large as here.
  if (!main) { frame(0); if (SET.played && H(MOVERS).length) H(PASS, 0, 0); }
  const out = [], bad = [], { root, d: length } = info(), groups = new Map(), num = v => String(+v || 0);
  const chain = (who, json, lanes) => {
    if (!json) return 0;
    const nodes = (JSON.parse(json).nodes || []).filter(n => n.enabled !== false), put = (key, pts, log, map) => out.push(['lane', who, key, ...lineOf(pts, log, map).flat().map(num)].join('\t')); let tail = 0;
    nodes.forEach((n, i) => {
      const def = EFFECTS[n.type]; if (!def) { bad.push(who + ': ' + n.type); return; }
      // Neighbors out of one preset are blended with the sound before them.
      const set = n.fromPreset; if (set && nodes[i - 1]?.fromPreset !== set) {
        let k = i; while (nodes[k]?.fromPreset === set) k++;
        out.push(['fx', who, 'blend', num(held01(finite(n.presetAmount) ?? 1)), k - i].join('\t'));
        for (const l of lanes) if (l.target === 'fx.preset.' + set) put(0, pointsOf(l.points, [0, 1]), false, same1);
      }
      const keys = Object.keys(def), of = key => lanes.filter(l => n.id && l.target === `fx.${n.id}.${key}`);
      const val = key => { const d = def[key], v = n.params?.[key]; return typeof d[0] === 'string' ? Math.max(0, d.indexOf(v)) : finite(v) === null ? d[2] : among(finite(v), d[0], d[1]); };
      out.push(['fx', who, (n.type === 'highpass' || n.type === 'lowpass') && String(n.params?.poles) === '1' ? n.type + '1' : n.type, ...keys.map(k => num(val(k)))].join('\t'));
      if (String(n.params?.poles) !== '1' || !def.q) for (const key of (MOVES[n.type] || '').split(' ')) { const l = key && of(key).at(-1); if (l) put(keys.indexOf(key), pointsOf(l.points, def[key]), def[key][3], n.type === 'gain' || n.type === 'saturate' ? v => Math.pow(10, v / 20) : same1); }
      tail += TAILS[n.type]?.(key => { const l = of(key)[0]; return l ? Math.max(...pointsOf(l.points, def[key]).map(p => p.v)) : val(key); }) || 0;
    });
    if (tail > 0) out.push(['tail', who, num(Math.min(5, tail))].join('\t'));
    return nodes.length;
  };
  // A volume lane, times the volume of what it belongs to. Where the product passes the loudest gain allowed, the line gets a corner.
  const volume = (who, lanes, dur, gain, ahead) => {
    const l = lanes.find(l => l.target === 'volume'); if (!l) return false;
    const own = gainOf(gain), g = v => ahead && own > 0 ? gainOf(own * v) / own : gainOf(own * v), pts = l.points, line = [];
    if (pts[0].t > 0) line.push([0, g(pts[0].v)]);
    pts.forEach((a, i) => {
      line.push([a.t, g(a.v)]); const b = pts[i + 1]; if (!b) return;
      if (a.curve || a.viaX !== undefined) { const n = Math.min(4096, Math.max(2, Math.ceil((b.t - a.t) * 30))); for (let k = 1; k < n; k++) { const t = a.t + (b.t - a.t) * k / n; line.push([t, g(laneAt(pts, t))]); } }
      else if ((own * a.v - MAXGAIN) * (own * b.v - MAXGAIN) < 0) line.push([a.t + (MAXGAIN / own - a.v) / (b.v - a.v) * (b.t - a.t), g(MAXGAIN / own)]);
    });
    if (dur > pts.at(-1).t) line.push([dur, g(pts.at(-1).v)]);
    out.push(['env', who, ...line.flat().map(num)].join('\t')); return true;
  };
  const real = (el, name, or = 0) => { const v = parseFloat(el?.getAttribute(name)); return Number.isFinite(v) ? v : or; }, plain = (el, name) => finite(el.getAttribute(name));
  const found = [...document.querySelectorAll('audio'), ...document.querySelectorAll('video')].filter(el => {
    if (el.closest('[data-hidden]') || (el._tag === 'video' && (el.hasAttribute('muted') || !['true', null].includes(el.getAttribute('data-has-audio'))))) return false; // <audio muted> is heard in a render
    const d = plain(el, 'data-duration'), end = plain(el, 'data-end'); if (d !== null && d <= 0 || end !== null && end <= (timeOf(el, 'data-start') || 0)) return false;
    return el.getAttribute('src') || el.querySelector('source[src]');
  });
  // Tweens of a volume are followed in steps of a frame from the start of the clip, and only changes are kept.
  const louder = v => !!v && typeof v === 'object' && ('volume' in v || Object.values(v.keyframes || {}).some(louder) || louder(v.keyframes)), moved = new Map();
  for (const el of G.gsap ? found.filter(el => G.gsap.getTweensOf(el).some(t => louder(t.vars))) : []) {
    const from = finite(el.getAttribute('data-start')) ?? 0, d = durationOf(el), end = Math.min(length, d > 0 ? from + d : length), step = 1 / Math.min(60, FPS), was = el.volume, still = gainOf(real(el, 'data-volume', 1)), keys = []; let last;
    if (Number.isFinite(real(el, 'data-volume', NaN))) el.volume = still;
    for (let t = Math.max(0, from); t <= end + 1e-6; t = Math.min(end, t + step)) {
      seekLines(t, true);
      const v = gainOf(+el.volume), now = [+t.toFixed(6), +v.toFixed(6)], top = keys.at(-1);
      if (!top || Math.abs(top[1] - v) > 1e-4) { if (top && last[0] > top[0]) keys.push(last); keys.push(now); } else if (t === end && now[0] > top[0]) keys.push(now);
      last = now; if (t === end) break;
    }
    el.volume = was;
    if (keys.some(k => Math.abs(k[1] - still) > 1e-4)) moved.set(el, keys);
  }
  if (moved.size) seekLines(0, true);
  // Where the composition around a clip ends.
  const limit = el => { const hosts = []; for (let p = el.parentElement; p && p.nodeType === 1; p = p.parentElement) if (p.hasAttribute('data-composition-id')) hosts.unshift(p); let end = Infinity; hosts.forEach((h, i) => { const d = durationOf(h); if (d && (i || h.matches('[data-composition-src], [data-composition-file]'))) end = Math.min(end, hostStart(h) + (timeOf(h, 'data-start') || 0) + d); }); return end; };
  let i = 0;
  for (const el of found) {
    const g = el.getAttribute('data-audio-group') || '', host = [...document.querySelectorAll('hf-audio-group')].find(x => g && x.id === g); if (host?.hasAttribute('data-hidden')) continue;
    const start = (timeOf(el, 'data-start') || 0) + hostStart(el), room = limit(el) - start, dur = durationOf(el), lanes = lanesOf(el.getAttribute('data-automation')), vol = real(el, 'data-volume', 1), who = 't' + i, from = ['data-playback-start', 'data-media-start'].map(n => plain(el, n)).find(v => v !== null && v >= 0) || 0, pace = real(el, 'data-playback-rate');
    if (room <= 0) continue;
    if (g && !groups.has(g)) groups.set(g, host);
    const src = el.getAttribute('src'), loops = el.hasAttribute('loop');
    out.push(['track', who, src || el.querySelector('source[src]').getAttribute('src'), num(start), num(dur ?? -1), num(from), num(pace > 0 ? among(pace, .1, 10) : 1), loops ? 1 : 0, num(vol), num(Math.max(0, real(el, 'data-fade-in'))), num(Math.max(0, real(el, 'data-fade-out'))), g, num(Number.isFinite(room) ? room : -1), el._tag === 'audio' && src && !loops ? 1 : 0].join('\t'));
    const ramp = lanes.find(l => l.target === 'rate');
    if (ramp) {
      // How much of the file has been played at each moment: the area under the speed.
      const pts = ramp.points, line = [[0, 0]], at = t => laneAt(pts, t, true), go = t => { const [u, s] = line.at(-1); if (t > u) line.push([t, s + (at(u) + at(t)) / 2 * (t - u)]); };
      go(pts[0].t); for (let k = 1; k < pts.length; k++) for (let j = 1; j <= 48; j++) go(pts[k - 1].t + (pts[k].t - pts[k - 1].t) * j / 48);
      out.push(['rate', who, num(pts[0].v), num(pts.at(-1).v), ...line.flat().map(num)].join('\t'));
    }
    const fx = chain(who, el.getAttribute('data-fx-chain'), lanes);
    if (!volume(who, lanes, dur || 0, vol, fx > 0) && moved.has(el)) out.push(['tween', who, ...moved.get(el).map(([t, v]) => [Math.max(0, t - start), v]).flat().map(num)].join('\t'));
    i++;
  }
  for (const [g, el] of groups) {
    const lanes = lanesOf(el?.getAttribute('data-automation')), vol = real(el, 'data-volume', 1);
    out.push(['group', 'g' + g, num(vol)].join('\t')); chain('g' + g, el?.getAttribute('data-fx-chain'), lanes); volume('g' + g, lanes, length, vol, false);
  }
  chain('m', root.getAttribute('data-fx-chain'), []);
  return H(LOG, 'sound', out.join('\n'), bad.join(', '));
};
def(G, { __kilat: { host: H, set: SET, boot, settle: () => { anew(); H(LOG, 'tell', settle(3000) || paintEarly() ? 1 : 0); }, before, frame, present: () => H(LOG, 'tell', present()), info: () => { const i = info(); const w = i.root.getAttribute('data-width'), h = i.root.getAttribute('data-height'); return H(LOG, 'info', +w || 0, +h || 0, i.d, +(i.root.getAttribute('data-fps') || 0)); }, reset: () => { main = null; }, reels: () => H(LOG, 'give', reels().join(' ')), at: () => now, clips: () => clips, timeOf, durationOf, hostStart, sounds, step: 0 } });
})();
