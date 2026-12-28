// The report of everything a page asks for that this engine does not do. It runs after prelude.js and before the page's own scripts, looks at the page whenever a picture of it was drawn, and keeps no list of
// what works: it asks the engine (does this value change anything? does this rule count?), tries a tiny page, or looks whether a function in prelude.js is still an empty stand-in.
// Only two things are kept by hand: what Chrome knows (chrome.json) and what never shows in a film (HARMLESS). KNOWN is made by build.sh from the match arms of style.blood and cascade.blood.
(KNOWN, CHROME, G) => {
'use strict';
const H = G.__kilat.host, SET = G.__kilat.set, LOG = 33, READ = 37, KNOW = 90;
const found = new Map(), chromeCss = new Set(CHROME.css), props = new Set(KNOWN.props), words = new Set(KNOWN.words), tags = new Set(KNOWN.tags);
const cut = s => { s = String(s).replace(/\s+/g, ' ').trim(); return s.length > 90 ? s.slice(0, 87) + '...' : s; };
// kind and name make a finding, `where` is the first place, `at` the moment it first showed, and `count` how often it did at that moment. `effect` says whether the picture differs.
let mute = false;
const note = (kind, name, where, harmless) => { if (mute) return; name = cut(name); const k = kind + '\t' + name, f = found.get(k), at = G.__kilat.at(); if (f) { if (f.at === at) f.count++; if (!harmless) f.effect = 'picture differs'; } else found.set(k, { kind, name, where: cut(where || ''), count: 1, at, effect: harmless ? 'harmless' : 'picture differs' }); };
const once = f => { const m = new Map(); return k => { if (!m.has(k)) m.set(k, f(k)); return m.get(k); }; };
const place = el => { try { let s = el._tag || el.tagName.toLowerCase(); const id = el.getAttribute('id'), c = el.getAttribute('class'); if (id) s += '#' + id; if (c) s += '.' + c.trim().split(/\s+/).slice(0, 3).join('.'); return s; } catch { return ''; } };

// CSS properties that move, or only matter to someone with a mouse, a keyboard or a printer.
const HARMLESS = /^(-webkit-box-orient|cursor|pointer-events|touch-action|user-select|-webkit-(user-select|user-drag|tap-highlight-color|font-smoothing|text-size-adjust|touch-callout|overflow-scrolling|app-region|print-color-adjust|locale)|print-color-adjust|text-size-adjust|text-rendering|scroll-.*|scrollbar-.*|overscroll-.*|caret-.*|resize|orphans|widows|break-.*|page.*|-webkit-column-break-.*|transition.*|contain|contain-intrinsic-.*|content-visibility|speak|app-region|view-transition-.*|interactivity|overflow-anchor|color-interpolation|color-rendering|shape-rendering|buffered-rendering|nav-.*|forced-color-adjust|math-.*|size|will-change|animation-composition|field-sizing|reading-.*|interpolate-size|dynamic-range-limit|image-orientation|text-spacing-trim|text-autospace|font-optical-sizing|font-display|timeline-scope|view-timeline.*|zoom-origin|-webkit-rtl-ordering|font-synthesis.*)$/;
const PLAIN = /^(-?0(\.0+)?([a-z]+|%)?|none|auto|normal|initial|inherit|unset|revert|revert-layer|transparent|currentcolor|static|visible|baseline|stretch|start|flex-start|left|top|legacy|content-box|border-box|view-box|padding-box|repeat|scroll|local|fixed|fill|row|nowrap|inline|separate|show|solid|flat|srgb|sRGB|linearRGB|nonzero|butt|miter|mixed|horizontal-tb|ltr|isolate-auto|match-source|add|alpha|running|ease|0s|0ms|1|100%|400|medium|disc|outside|economy|balance|smooth|crisp|all|clip|flow-root|50%|center|both|slice|break-spaces|over|under|from-font|ink|manual|no-repeat|optimizequality|xmidymid|luminance|geometricprecision|optimizelegibility|antialiased|normal normal|on|off|no-preference|light|dark|only)$/i;
const plain = v => v.split(/[\s,/]+/).every(w => !w || PLAIN.test(w)) || /^(rgba?|hsla?)\([^)]*[,/]\s*0(\.0+)?%?\s*\)$/i.test(v);
const reads = once(k => { const i = k.indexOf('\t'); return H(KNOW, 'style', k.slice(0, i), k.slice(i + 1)); });
// 3: taken like a word nobody knows, so its words must at least stand somewhere in the engine. 4 and 1: no trace at all.
// These change a layer that is already there, so on an empty style they never leave a trace.
const LAYERS = /^(-webkit-)?(background|mask)-(clip|origin|size|position|repeat|attachment|blend-mode|composite|mode)/;
const trace = (p, v) => { const r = reads(p + '\t' + v); return r === 2 || ((r === 3 || LAYERS.test(p)) && v.split(/[\s,/()]+/).every(w => !/^-?[a-z]/i.test(w) || words.has(w.toLowerCase()))); };
// A number may be the one that stands there anyway, and then another number tells.
const works = (p, v) => trace(p, v) || (/\d/.test(v) && trace(p, v.replace(/\d*\.?\d+(?![\w]*\()/g, n => String(+n / 2 + 0.3))));
const top = (t, by) => { const out = []; let deep = 0, q = '', from = 0; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '\\') i++; else if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '(') deep++; else if (c === ')') deep--; else if (!deep && by.test(c)) { out.push(t.slice(from, i)); from = i + 1; } } out.push(t.slice(from)); return out.map(x => x.trim()).filter(Boolean); };
// Every function call in a value, with its arguments, outermost first.
const calls = v => { const out = []; for (let i = 0; i < v.length; i++) { const m = /^[a-zA-Z-][\w-]*\(/.exec(v.slice(i, i + 40)); if (!m || (i && /[\w-]/.test(v[i - 1]))) continue; let deep = 0, k = i + m[0].length - 1, q = ''; for (; k < v.length; k++) { const c = v[k]; if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '(') deep++; else if (c === ')' && !--deep) break; } out.push([m[0].slice(0, -1).toLowerCase(), v.slice(i, k + 1)]); if (/^(url|var|env|attr)\($/i.test(m[0])) i = k; else i += m[0].length - 1; } return out; };
const COLORS = /^(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark|device-cmyk|contrast-color)$/, MATHS = /^(calc|min|max|clamp|round|mod|rem|abs|sign|sin|cos|tan|asin|acos|atan|atan2|pow|sqrt|hypot|log|exp|anchor|anchor-size|fit-content|calc-size)$/;
const IMAGES = /^(-webkit-)?(repeating-)?(linear|radial|conic)-gradient$|^(-webkit-)?(image-set|cross-fade)$|^(element|paint|image|-webkit-gradient)$/, FILTERS = /^(blur|brightness|contrast|drop-shadow|grayscale|hue-rotate|invert|opacity|saturate|sepia)$/, SHAPES = /^(inset|circle|ellipse|polygon|path|rect|xywh|shape|ray)$/, TURNS = /^(matrix|matrix3d|translate[xyz3]?d?|scale[xyz3]?d?|rotate[xyz3]?d?|skew[xy]?|perspective)$/;
const UNIT = /(?:^|[\s(,+*/-])[-+]?(?:\d+\.?\d*|\.\d+)(px|em|rem|vw|vh|vmin|vmax|svw|svh|lvw|lvh|dvw|dvh|vi|vb|cqw|cqh|cqi|cqb|cqmin|cqmax|ch|ex|lh|rlh|cap|ic|rex|rch|rcap|ric|cm|mm|in|pt|pc|q|deg|rad|grad|turn|s|ms|dpi|dppx|x|fr)\b/gi;
const known = new Set();
// One declaration: is the property known, is the value, and is everything inside the value?
const decl = (p, v, where) => {
  p = p.startsWith('--') ? p : p.toLowerCase(); v = v.replace(/\s*!important\s*$/i, '').trim();
  const key = p + '\t' + v; if (known.has(key)) return; known.add(key);
  if (!v || p.startsWith('--')) return;
  const name = p;
  if (!props.has(name)) {
    if (!chromeCss.has(name) || (name.startsWith('-webkit-') && props.has(name.slice(8)) && !words.has(name) && plain(v))) return;
    if (HARMLESS.test(name)) return note('css property', name, where(), true);
    if (!plain(v) && !(words.has(name) && works(name, v))) note('css property', name + ': ' + v, where());
    return;
  }
  if (/^(initial|inherit|unset|revert|revert-layer)$/i.test(v) || /^(animation|transition)/.test(name)) { if (name === 'animation-timeline' && !plain(v)) note('css value', name + ': ' + v, where()); return; }
  let inner = false;
  for (const [f, text] of calls(v)) {
    if (/\bvar\(/i.test(text)) continue;
    const bad = COLORS.test(f) ? !works('background-color', text) && !plain(text) : MATHS.test(f) ? !(works('width', text) || works('opacity', text) || works('rotate', text) || plain(text)) && !/^calc$/.test(f) : IMAGES.test(f) ? !works('background-image', text) : FILTERS.test(f) && /filter/.test(name) ? !works('filter', text) : SHAPES.test(f) && /clip-path|offset|shape/.test(name) ? !works('clip-path', text) : TURNS.test(f) && name === 'transform' ? !works('transform', text) : false;
    if (bad) { inner = true; note('css value', COLORS.test(f) || MATHS.test(f) ? f + '()' : text, where()); }
    if (IMAGES.test(f) && !bad) {
      const how = /\bin\s+(srgb-linear|display-p3|a98-rgb|prophoto-rgb|rec2020|lab|oklab|xyz(-d50|-d65)?|hsl|hwb|lch|oklch)(\s+(shorter|longer|increasing|decreasing)\s+hue)?\b/i.exec(text);
      const alike = b => H(KNOW, 'alike', 'background-image', text, b) > 0;
      if (how && !/^srgb$/i.test(how[1]) && (alike(text.replace(how[0], '')) || (how[3] && !/shorter/i.test(how[4]) && alike(text.replace(how[3], ' '))))) { inner = true; note('css value', 'gradient ' + how[0], where()); }
    }
  }
  for (const m of v.replace(/url\([^)]*\)|"[^"]*"|'[^']*'|#[\w-]+/g, ' ').matchAll(UNIT)) { const u = m[1].toLowerCase(); if (!/^(px|em|rem|%|s|ms|deg|fr|x|dpi|dppx|rad|grad|turn)$/.test(u) && !works('width', '7' + u)) { inner = true; note('css value', 'unit ' + u, where()); } }
  if (inner || /\b(var|env)\(/i.test(v) || plain(v) || /^(content|font-family|font|src|unicode-range|counter-.*|quotes|grid-area|will-change|background|background-image|mask|mask-image|d|x|y|cx|cy|r|rx|ry)$/.test(name) || /color$|^(fill|stroke)$/.test(name)) return;
  if (/(^|[\s,(])-?[\d.]+(?!(px|em|rem|vw|vh|vmin|vmax|[sld]v[whib]|vi|vb|cq\w+|r?ch|r?ex|r?lh|r?cap|r?ic|cm|mm|in|pt|pc|q|deg|g?rad|turn|m?s|dpi|dpcm|dppx|x|fr|e[-+]?\d+)\b)[a-z]/i.test(v)) return; // no unit of CSS, so Chrome drops it too
  if (!works(name, v)) note('css value', name + ': ' + v, where());
};

// Style sheets. The parser here is a plain one: it finds rules, says where they stand, and leaves the meaning to the engine.
const clean = t => t.replace(/\/\*[\s\S]*?\*\//g, '');
const close = (t, k) => { let deep = 0, q = ''; for (; k < t.length; k++) { const c = t[k]; if (q) { if (c === '\\') k++; else if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '{') deep++; else if (c === '}' && !--deep) return k; } return t.length; };
const pieces = t => { const out = []; let i = 0; while (i < t.length) { let k = i, q = '', deep = 0; for (; k < t.length; k++) { const c = t[k]; if (q) { if (c === '\\') k++; else if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '(') deep++; else if (c === ')') deep--; else if (!deep && (c === '{' || c === ';')) break; } const head = t.slice(i, k).trim(); if (k >= t.length || t[k] === ';') { if (head) out.push([head, null]); i = k + 1; continue; } const z = close(t, k); out.push([head, t.slice(k + 1, z)]); i = z + 1; } return out; };
const css = t => H(KNOW, 'rules', t);
const probe = (html, prop) => H(KNOW, 'probe', html, prop);
const view = () => [+(document.querySelector('[data-composition-id]')?.getAttribute('data-width') || G.innerWidth), +(document.querySelector('[data-composition-id]')?.getAttribute('data-height') || G.innerHeight)];
// Does a media query hold in a film? Undefined when it asks for something unusual.
const media = q => { const [w, h] = view(); const one = x => { x = x.trim().toLowerCase(); if (!x || x === 'all' || x === 'screen' || x === 'only screen') return true; if (x === 'print' || x === 'speech') return false; if (x.startsWith('not ')) { const v = one(x.slice(4)); return v === undefined ? v : !v; } let ok = true; for (const p of x.split(/\s+and\s+/)) { const m = /^\(\s*([\w-]+)\s*(?::\s*([^)]+?)\s*)?\)$/.exec(p.trim()); let v; if (/^(only\s+)?(screen|all)$/.test(p)) v = true; else if (p === 'print') v = false; else if (m) { const [, k, a] = m, px = parseFloat(a) * (/em$/.test(a) ? 16 : 1); v = k === 'min-width' ? w >= px : k === 'max-width' ? w <= px : k === 'min-height' ? h >= px : k === 'max-height' ? h <= px : k === 'orientation' ? (a === 'landscape') === (w >= h) && (a !== 'portrait' || h >= w) : k === 'prefers-reduced-motion' || k === 'prefers-color-scheme' || k === 'prefers-contrast' ? a === 'no-preference' || a === 'light' : k === 'hover' || k === 'any-hover' ? a !== 'none' : k === 'pointer' || k === 'any-pointer' ? a !== 'coarse' && a !== 'none' : undefined; } if (v === undefined) return undefined; ok = ok && v; } return ok; }; let any = false; for (const x of q.split(',')) { const v = one(x); if (v === undefined) return v; any = any || v; } return any; };
// Small pages that show whether a rule of CSS works at all. They run only when a page uses the thing.
const TRY = {
  nesting: ['<style>div{p{z-index:7}}</style><div><p></p></div>', '7'], '&': ['<style>div{& > p{z-index:7}}</style><div><p></p></div>', '7'],
  layer: ['<style>@layer a,b;@layer b{p{z-index:7}}@layer a{p{z-index:3}}</style><p></p>', '7'], unlayered: ['<style>p{z-index:7}@layer a{p.x{z-index:3}}</style><p class="x"></p>', '7'],
  container: ['<style>div{container-type:inline-size;width:500px}@container (min-width:400px){p{z-index:7}}</style><div><p></p></div>', '7'],
  scope: ['<style>@scope (div){p{z-index:7}}</style><div><p></p></div>', '7'], property: ['<style>@property --q{syntax:"<integer>";inherits:false;initial-value:7}p{z-index:var(--q)}</style><p></p>', '7'],
  supports: ['<style>p{z-index:7}@supports (kilat:no){p{z-index:3}}</style><p></p>', '7'], notsupports: ['<style>p{z-index:7}@supports not (display:block){p{z-index:3}}</style><p></p>', '7'],
};
const does = once(k => { const [html, want] = TRY[k]; return String(probe(html, 'z-index')) === want; });
const selector = once(s => H(KNOW, 'selector', s) > 0);
const NOSHOW = /^::?(-webkit-scrollbar.*|-moz-.*|-ms-.*|selection|-webkit-(slider|media|search|inner|outer|file|input|autofill|calendar|details|meter|progress|resizer).*|backdrop|file-selector-button|cue.*|target-text|spelling-error|grammar-error|view-transition.*|highlight.*|placeholder|hover|active|focus|focus-visible|focus-within|visited|link|any-link|target|autofill|popover-open|fullscreen|modal|user-.*|(in)?valid|in-range|out-of-range|read-only|read-write|default|playing|paused)$/i;
const strip = s => s.replace(/::?[\w-]+(\([^()]*(\([^()]*\)[^()]*)*\))?/g, m => /^:(is|where|not|has|nth-|first-|last-|only-|root|empty)/i.test(m) ? m : '').trim();
const reaches = once(s => { const q = top(s, /,/).map(x => strip(x) || '*').join(','); try { return document.querySelector(q); } catch { return null; } });
const vars = (v, el, deep = 0) => deep > 6 || !/\bvar\(/i.test(v) ? v : vars(calls(v).filter(([f]) => f === 'var').reduce((t, [, call]) => { const inner = call.slice(4, -1), i = inner.indexOf(','), n = (i < 0 ? inner : inner.slice(0, i)).trim(); let x = ''; try { x = getComputedStyle(el).getPropertyValue(n); } catch {} return t.replace(call, () => String(x || (i < 0 ? '' : inner.slice(i + 1))).trim()); }, v), el, deep + 1);
const files = once(u => H(KNOW, 'file', u)), WEB = /^(https?:)?\/\//i;
const address = (u, where, what) => { u = u.trim().replace(/^['"]|['"]$/g, ''); if (!u || u.startsWith('#')) return; if (u.startsWith('data:')) { const f = files(u); if (f === 2 || (f === 3 && what === 'feImage')) note('file', 'cannot be read: ' + u, where); return; } const f = files(u); if (f === 0 && WEB.test(u)) return note('file', 'not loaded from the net: ' + u.replace(/[?#].*$/, ''), where, what === 'link'); if (f === 0) note('file', 'not found: ' + u, where); else if (f === 2) note('file', 'cannot be read: ' + u, where); };
const block = (sel, body, inside) => {
  const own = [], nested = [];
  for (const [head, inner] of pieces(body)) inner === null ? own.push(head) : nested.push([head, inner]);
  if (nested.length) { const plainNest = nested.filter(([h]) => !h.startsWith('@')); if (nested.length && !(does('nesting') && does('&'))) note('css rule', 'nesting', sel); for (const [h, b] of plainNest) block(h.includes('&') ? h.replace(/&/g, `:is(${sel})`) : `:is(${sel}) ${h}`, b, inside); for (const [h, b] of nested) if (h.startsWith('@')) at(h, b, sel); }
  if (!own.length) return;
  for (const m of sel.matchAll(/::?[\w-]+/g)) { const n = m[0]; if (NOSHOW.test(n)) { if (/hover|active|focus|visited|target|scrollbar|selection/.test(n)) return; continue; } if (/^:(is|where|not|has|root)$/.test(n)) continue; if (!selector('a' + n + (/^:(nth-|lang|dir|host-context|state)/.test(n) ? '(1)' : ''))) { if (reaches(sel)) note('css selector', n, sel); return; } }
  let el; for (const d of own) { const i = d.indexOf(':'); if (i < 0) continue; const p = d.slice(0, i).trim(); let v = d.slice(i + 1).trim(); if (known.has(p.toLowerCase() + '\t' + v)) continue; if (el === undefined) el = reaches(sel); if (!el) return; if (/\bvar\(/i.test(v) && !p.startsWith('--')) v = vars(v, el); for (const [f, t] of calls(v)) if (f === 'url') address(t.slice(4, -1), sel); decl(p, v, () => sel); }
};
const at = (head, body, sel) => {
  const m = /^@([\w-]+)\s*([\s\S]*)$/.exec(head); if (!m) return; const w = m[1].toLowerCase(), rest = m[2].trim(), run = b => { if (sel) block(sel, b); else sheet(b); };
  if (body === null) { if (w === 'import') { const u = /url\(([^)]*)\)|["']([^"']+)["']/.exec(rest); note('css rule', '@import', u ? u[1] || u[2] : rest); } else if (w === 'layer' && !(does('layer') && does('unlayered'))) note('css rule', '@layer order', head); return; }
  if (/keyframes$/.test(w)) { for (const [k, b] of pieces(body)) if (b !== null) for (const d of top(b, /;/)) { const i = d.indexOf(':'); if (i > 0 && !/\bvar\(/.test(d)) decl(d.slice(0, i).trim(), d.slice(i + 1).trim(), () => `@keyframes ${rest} ${k}`); } return; }
  if (w === 'font-face') { const s = /src\s*:\s*([^;]+(?:;base64,[^;]+)*)/i.exec(body); if (s && !/local\(/.test(s[1])) for (const u of s[1].matchAll(/url\(([^)]*)\)/g)) { address(u[1], '@font-face ' + (/font-family\s*:\s*([^;]+)/i.exec(body)?.[1] || '')); break; } return; }
  if (w === 'media') { const real = media(rest), ours = css(`@media ${rest}{a{color:red}}`) > 0; if (real === undefined) { if (ours) run(body); return note('css rule', '@media ' + rest, 'answer unsure'); } if (real !== ours) note('css rule', '@media ' + rest, real ? 'left out' : 'taken in'); if (real) run(body); return; }
  if (w === 'supports') { if (!(does('supports') && does('notsupports')) && /\bnot\b/.test(rest)) note('css rule', '@supports ' + rest, head); return /^not\b/i.test(rest) ? undefined : run(body); }
  if (w === 'layer') { if (!(does('layer') && does('unlayered'))) note('css rule', '@layer order', head); return run(body); }
  if (w === 'container') { if (!does('container')) return note('css rule', '@container', head); return run(body); }
  if (w === 'scope') { if (!does('scope')) return note('css rule', '@scope', head); return run(body); }
  if (w === 'property') { if (!does('property') && /initial-value/.test(body)) note('css rule', '@property', head); return; }
  if (/^(starting-style|page|counter-style|font-feature-values|font-palette-values|view-transition|position-try|function|custom-media|namespace|charset|viewport|-ms-viewport|-moz-document)$/.test(w)) { if (/palette/.test(w)) note('css rule', '@' + w, head); return; }
  note('css rule', '@' + w, head);
};
const sheet = text => { for (const [head, body] of pieces(text)) { if (head.startsWith('@')) at(head, body); else if (body !== null && head) block(head, body); } };

// Elements. A tag that Chrome draws in its own way and that no line of the engine names is not drawn right.
// A frame is drawn as a part of the page. What stands still in it comes out right but for the hinting of its letters. Its scripts get less than a window of their own, and a page from elsewhere is not opened.
const frame = e => { const from = e.getAttribute('srcdoc') ? '' : e.getAttribute('src') || ''; if (e._doc) return e._doc.querySelector('script') ? note('element', 'iframe with scripts', place(e)) : note('element', 'iframe', place(e), true); if (from && from !== 'about:blank') note('element', 'iframe not opened: ' + from, place(e)); };
// A column shows when an attribute or a rule gives it a width, a ground or a border.
const dressed = e => e.attributes.length > (e.hasAttribute('span') ? 1 : 0) || /(^|[\s>+~},])col(group)?\b[^{}]*\{/.test(sheets);
const LOOKS = { object: 1, embed: 1, marquee: 1, meter: 1, progress: 1, math: 1, ruby: 1, input: e => !/^(hidden)$/.test(e.getAttribute('type') || ''), textarea: 1, select: 1, button: e => !/appearance|border|background/.test(e.getAttribute('style') || '') && computedOf(e, 'border-top-style') === 'none' && 0, details: e => !e.hasAttribute('open'), dialog: e => e.hasAttribute('open'), fieldset: e => computedOf(e, 'border-top-style') === 'none', frameset: 1, col: dressed, colgroup: dressed, hr: e => computedOf(e, 'border-top-style') === 'none' && !computedOf(e, 'height').match(/^[1-9]/) };
const LIST = e => computedOf(e, 'list-style-type') !== 'none';
const SVG = { marker: 1, switch: 1, animate: 1, animateTransform: 1, animateMotion: 1, set: 1, foreignObject: 1, textPath: 1, view: 0, mpath: 0, discard: 0, tref: 0, hatch: 0, solidcolor: 0, mesh: 0 };
const computedOf = (e, p) => { try { return String(getComputedStyle(e).getPropertyValue(p)); } catch { return ''; } };
const shown = e => { try { return computedOf(e, 'display') !== 'none' && !e.closest('[data-kilat-off],defs,template'); } catch { return true; } };
const BOXES = {
  hr: '<hr>', progress: '<progress value=".5"></progress>', meter: '<meter value=".5"></meter>', input: '<input value="x">', textarea: '<textarea>x</textarea>', select: '<select><option>x</select>', iframe: '<iframe></iframe>',
};
// Fonts a page names and nobody has. HyperFrames may still get such a font from the net, a font of another system it cannot get either.
const ELSEWHERE = /^(-apple-system|blinkmacsystemfont|sf (pro|mono|compact).*|\.?sfns.*|segoe ui.*|helvetica( neue)?|system-ui|ui-.*|apple color emoji|twemoji.*|menlo|monaco|consolas|cascadia.*|avenir.*|roboto mono|courier( new)?|georgia|cambria|charter|palatino.*|calibri|tahoma|verdana|trebuchet.*|times.*|arial.*|lucida.*|pingfang.*|hiragino.*|microsoft.*|noto .*|ubuntu.*|cantarell.*|droid.*|oxygen.*|fira sans|liberation.*|dejavu.*|impact|haettenschweiler|gill sans.*|optima|futura|didot|baskerville|garamond|sfmono.*|emoji|math|fangsong)$/;
const GENERIC = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|inherit|initial|unset|)$/, lists = new Set(), haveFont = once(n => H(KNOW, 'font', n) > 0);
const letters = e => {
  const v = computedOf(e, 'font-family'); if (lists.has(v)) return; lists.add(v);
  const names = top(v, /,/).map(x => x.trim().replace(/^['"]|['"]$/g, '').toLowerCase()); if (!names.length || GENERIC.test(names[0]) || haveFont(names[0])) return;
  note('font', names[0], place(e), ELSEWHERE.test(names[0]));
};
let seen = -1, sheets = '';
const LETTERS = [[/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/, 'right-to-left text'], [/[\u0900-\u0dff\u1000-\u109f\u1780-\u17ff]/, 'letters that trade places (Indic, Khmer, Burmese)']];
const look = () => {
  const styles = [...document.querySelectorAll('style')].map(s => s.textContent);
  for (const l of document.querySelectorAll('link[rel~="stylesheet"]')) { const h = l.getAttribute('href') || '', t = h && H(READ, h); if (t) styles.push(t.replace(/url\(\s*(['"]?)(?!data:|#|\/|[a-z][a-z0-9+.-]*:)([^)'"]+)\1\s*\)/gi, (_, q, u) => `url(${q}${h.replace(/[^\/]*$/, '')}${u}${q})`)); else if (h && t === null) note('file', WEB.test(h) ? 'not loaded from the net: ' + h.replace(/[?#].*$/, '') : 'not found: ' + h, 'link'); }
  const all = styles.join('\n');
  if (all !== sheets) { sheets = all; for (const s of styles) sheet(clean(s)); }
  const every = document.querySelectorAll('*');
  if (every.length !== seen) {
    seen = every.length;
    for (const e of every) {
      if (!/^(script|style|template|title|head|meta|link)$/.test(e._tag || '') && [...e.childNodes].some(c => c.nodeType === 3 && c.data.trim())) letters(e);
      const tag = e._tag || e.tagName, svg = e._svg ?? /[a-z]/.test(e.tagName);
      if (/^fe[A-Z]/.test(tag) || /^fe[a-z]/.test(tag)) { if (!words.has(tag) && !words.has(tag.toLowerCase()) && !(tag === 'feMergeNode' && words.has('femerge'))) note('svg filter step', tag, place(e.closest('filter') || e)); }
      if (tag === 'template' && e.hasAttribute('shadowrootmode') && !words.has('shadowrootmode')) note('element', 'declarative shadow DOM', place(e.parentElement || e));
      if (svg ? SVG[tag] : LOOKS[tag]) { const f = svg ? 1 : LOOKS[tag]; if (!tags.has(tag) && (f === 1 || f(e)) && (svg || shown(/^col/.test(tag) ? e.closest('table') || e : e))) note('element', tag, place(e)); }
      if (tag === 'iframe' && shown(e)) frame(e);
      if (!svg && tag === 'li' && !props.has('list-style-type') && shown(e) && LIST(e) && !props.has('list-style')) note('element', 'list markers', place(e));
      const src = tag === 'img' ? e.getAttribute('src') : tag === 'image' || tag === 'feImage' || tag === 'use' ? e.getAttribute('href') || e.getAttribute('xlink:href') : null; if (src) address(src, place(e), tag);
      if (tag === 'use' && src && !src.startsWith('#')) note('element', 'use of another file', place(e));
      if (svg) for (const n of e.getAttributeNames()) { const k = n.toLowerCase(); if (n === 'style' || !chromeCss.has(k)) { if (n === 'textLength' && !words.has(n)) note('svg attribute', n, place(e)); continue; } if (/^(x|y|width|height|cx|cy|r|rx|ry|d|transform|class|id|offset)$/.test(k)) continue; const v = e.getAttribute(n); decl(k, /^(font-size|letter-spacing|word-spacing|stroke-width|stroke-dashoffset|baseline-shift)$/.test(k) && /^-?[\d.]+$/.test(v.trim()) ? v.trim() + 'px' : v, () => place(e)); }
    }
  }
  for (const e of document.querySelectorAll('[style]')) for (const d of top(e.getAttribute('style') || '', /;/)) { const i = d.indexOf(':'); if (i < 0) continue; const p = d.slice(0, i).trim(); let v = d.slice(i + 1).trim(); const m = /^(transform|translate|rotate|scale|opacity|width|height|top|left|right|bottom|visibility|display|z-index)$/.test(p) && !/[a-z]{3,}\(.*\bvar|anchor|cq/i.test(v); if (m || p.startsWith('--') || known.has(p + '\t' + v)) continue; if (/\bvar\(/i.test(v)) v = vars(v, e); for (const [f, t] of calls(v)) if (f === 'url') address(t.slice(4, -1), place(e)); decl(p, v.length > 400 ? v.replace(/url\([^)]*\)/g, 'url(x)') : v, () => place(e)); }
  const text = document.body?.textContent || ''; for (const [r, name] of LETTERS) if (r.test(text)) { const e = [...document.querySelectorAll('body *')].reverse().find(x => !/^(script|style|template)$/.test(x._tag) && r.test(x.textContent)); if (e && !(name === 'right-to-left text' && words.has('rtl') && props.has('direction'))) note('text', name, place(e)); }
};

// Script. What prelude.js answers with nothing is wrapped, so that using it is noticed. A function that was written for real no longer looks empty and is left alone. The HyperFrames runtime in the engine (grading.js) asks too, and that is not the page.
const EMPTY = /\{\s*(return\s*(this|null|false|true|''|""|\[\]|'data:image\/png;base64,'|'blob:kilat')?;?|f\(null\);)?\s*\}\s*$|=>\s*(null|\[\]|false)\s*$/;
const stand = (o, k, name, harmless, when) => { const d = o && Object.getOwnPropertyDescriptor(o, k), f = d?.value; if (typeof f !== 'function' || !EMPTY.test(String(f))) return; const g = function (...a) { if ((!when || when(a, this)) && !/grading\.js/.test(new Error().stack.split('\n')[1] || '')) note('script', name, SET.at || '', harmless); return Reflect.apply(f, this, a); }; Object.defineProperty(o, k, { ...d, value: g }); };
const C2 = G.CanvasRenderingContext2D?.prototype, CE = G.HTMLCanvasElement?.prototype;
stand(C2, 'isPointInPath', 'canvas isPointInPath'); stand(C2, 'isPointInStroke', 'canvas isPointInStroke'); stand(CE, 'toDataURL', 'canvas toDataURL'); stand(CE, 'toBlob', 'canvas toBlob'); stand(CE, 'transferControlToOffscreen', 'canvas transferControlToOffscreen', true);
stand(G.Element?.prototype, 'attachShadow', 'shadow DOM'); stand(G.customElements, 'define', 'custom elements'); stand(G.URL, 'createObjectURL', 'URL.createObjectURL'); stand(G.CSS, 'registerProperty', 'CSS.registerProperty', true);
stand(G.document, 'elementFromPoint', 'elementFromPoint'); stand(Object.getPrototypeOf(G.document), 'elementFromPoint', 'elementFromPoint'); stand(Object.getPrototypeOf(G.document), 'getAnimations', 'document.getAnimations');
for (const n of ['IntersectionObserver', 'ResizeObserver', 'MutationObserver']) { const p = G[n]?.prototype; if (p) stand(p, 'observe', n); }
if (C2) for (const k of CHROME.canvas) {
  if (k === 'canvas') continue;
  const d = Object.getOwnPropertyDescriptor(C2, k);
  if (!d) { Object.defineProperty(C2, k, { get() { note('canvas', k, place(this.canvas || {})); return undefined; }, set(v) { note('canvas', k, place(this.canvas || {})); Object.defineProperty(this, k, { value: v, writable: true, configurable: true }); }, configurable: true }); continue; }
  if (!d.set || /imageSmoothingQuality|textRendering/.test(k)) continue;
  // A setting that leaves no trace in the list of calls does nothing.
  const t = Object.create(C2); t._n = []; t._s = []; t._st = {}; try { d.set.call(t, /Spacing/.test(k) ? '5px' : k === 'direction' ? 'rtl' : 'none'); } catch { continue; }
  if (!t._n.length && t._st[k] !== undefined) Object.defineProperty(C2, k, { ...d, set(v) { if (!/^(0(px)?|auto|normal|ltr|inherit|none|)$/.test(String(v))) note('canvas', k + ' = ' + v, place(this.canvas || {})); d.set.call(this, v); } });
}
if (CE) { const f = CE.getContext; CE.getContext = function (k, ...a) { const x = f.call(this, k, ...a); if (!x && !this._ctx) note('canvas', `getContext('${k}')`, place(this)); return x; }; }
{ const f = G.matchMedia; if (f) G.matchMedia = q => { const r = f(q), v = media(String(q)); if (v !== undefined && v !== !!r.matches) note('script', `matchMedia('${q}')`, 'answers ' + r.matches); return r; }; }
{ const f = G.fetch; if (f) G.fetch = (u, ...a) => { const s = String(u?.url ?? u), r = f(u, ...a), none = () => note('file', 'not loaded from the net: ' + s.replace(/[?#].*$/, ''), 'fetch'); if (WEB.test(s)) r.then(x => { if (!x.ok) none(); }, none); return r; }; }
// Hooks by which HyperFrames moves other libraries. The ones that prelude.js does not name stand still here.
if (KNOWN.hooks.includes('hf-seek')) for (const o of [G, G.EventTarget?.prototype, Object.getPrototypeOf(document)]) { const f = o && Object.getOwnPropertyDescriptor(o, 'addEventListener')?.value; if (f) Object.defineProperty(o, 'addEventListener', { value: function (k, ...a) { if (k === 'hf-seek') note('script', "event 'hf-seek'", 'window'); return f.call(this, k, ...a); }, configurable: true, writable: true }); }
const hooks = () => { for (const h of KNOWN.hooks) { if (h.startsWith('data-')) { const e = document.querySelector(`[${h}]`); if (e) note('attribute', h, place(e)); continue; } const v = h.startsWith('__') ? Object.getOwnPropertyDescriptor(G, h)?.value : undefined; if (v !== undefined && v !== null && !(Array.isArray(v) && !v.length)) note('script', 'window.' + h, 'window'); } };
// Names Chrome has and this engine lacks. Asking for one is often only a library looking around, so it counts as a difference for those that make pictures.
const PICTURES = /^(Worker|SharedWorker|XMLHttpRequest|createImageBitmap|ImageDecoder|VideoDecoder|VideoFrame|ImageBitmap|ImageBitmapRenderingContext|DOMParser|XMLSerializer|XSLTProcessor|Highlight|CSSStyleSheet|MediaSource|EventSource|WebSocket|BroadcastChannel)$/;
if (SET.trace) {
  const missing = new Set(CHROME.globals.filter(n => !(n in G))), base = Object.getPrototypeOf(G);
  try { Object.setPrototypeOf(G, new Proxy(base, { get: (t, k, r) => { if (typeof k === 'string' && missing.has(k)) note('script', k, 'window', !PICTURES.test(k)); return Reflect.get(t, k, r); } })); } catch {}
  const node = new Set([...CHROME.node, ...CHROME.document]), last = G.EventTarget.prototype;
  try { Object.setPrototypeOf(last, new Proxy(Object.prototype, { get: (t, k, r) => { if (typeof k === 'string' && !(k in t) && node.has(k) && !/^on|^aria/.test(k)) note('script', '.' + k, place(r), !/^(getAnimations|setHTML|computedStyleMap|attributeStyleMap|requestVideoFrameCallback|getBoxQuads|checkVisibility|getScreenCTM|createSVG.*|animate|getHTML|moveBefore|replaceChildren|insertAdjacent.*|closest|matches|innerText)$/.test(k)); return Reflect.get(t, k, r); } })); } catch {}
}
G.__kilat.mute = v => { mute = v; };
G.__kilat.audit = () => { try { look(); hooks(); } catch (e) { note('report', 'the report itself failed: ' + e, String(e.stack || '').split('\n')[0]); } };
// An error the page would also throw in Chrome (a name that Chrome does not have either) is the page's own fault. Of the others nobody knows.
const errors = () => { for (const e of new Set(G.__errors || [])) { const m = /Can't find variable: ([\w$]+)/.exec(e); if (!(m && !CHROME.globals.includes(m[1]))) note('script error', e, ''); } };
G.__kilat.findings = () => { errors(); return H(LOG, 'give', [...found.values()].map(f => [f.kind, f.name, f.effect, f.count, f.where, f.at].join('\t')).join('\n')); };
}
