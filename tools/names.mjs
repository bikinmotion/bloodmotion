// names.mjs: asks Chrome which CSS properties, globals and canvas calls it knows, and which properties `getComputedStyle` lists in which order, and writes dom/chrome.json. Needed again only when Chrome moves on.
import { createRequire } from 'module'; import { writeFileSync } from 'fs';
const { default: puppeteer } = await import(createRequire(process.env.HF + '/x.js').resolve('puppeteer-core'));
const b = await puppeteer.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--headless'] }), p = await b.newPage();
await p.goto('about:blank');
const out = await p.evaluate(() => {
  const kebab = s => s.startsWith('webkit') ? '-' + s.replace(/[A-Z]/g, c => '-' + c.toLowerCase()) : s.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
  const css = new Set(); for (const k in document.body.style) { const n = kebab(k); if (CSS.supports(n, 'initial')) css.add(n); }
  const own = (...l) => [...new Set(l.flatMap(o => Object.getOwnPropertyNames(o)))].filter(n => n !== 'constructor').sort();
  const tags = 'a abbr audio b bdi bdo blockquote br button canvas center code dd details dialog div dl dt em embed fieldset figure font form frame frameset h1 hr i iframe img input ins kbd label legend li mark marquee math menu meter object ol optgroup option output p picture pre progress q rp rt ruby s select small span strong sub summary sup svg table tbody td template textarea tfoot th thead tr u ul var video wbr'.split(' ');
  // What each property starts with, and whether it is handed down: a child of an element with another value shows that.
  const up = document.body.appendChild(document.createElement('x-up')), said = getComputedStyle(up), from = getComputedStyle(up.appendChild(document.createElement('x-in'))), first = {}, passed = [], names = [...new Set([...css, ...said])];
  for (const n of names) first[n] = said.getPropertyValue(n);
  for (const n of names) for (const v of 'red 3px 7 50% none auto normal hidden both all bold italic center right end inline block "x" x 1s linear bevel round evenodd under vertical-rl rtl uppercase pre nowrap balance break-all anywhere fixed contain cover small-caps upright filled sideways collapse bottom inside square loose dark manual text always stroke antialiased 2 0.5 xy crispedges optimizespeed geometricprecision linearrgb srgb exact economy allow-end cap trim-start full-width no-autospace oldstyle-nums jis78 sub emoji compact no-common-ligatures 200% allow-keywords dot "a"1 "smcp" "wght"300 disc read-only auto-phrase no-limit standard zoom paused forwards grid inter-word circle ruby-base spell-out first hide preserve middle url(#a) inert 1px/1px/red red/blue read-write visual smooth multiply space alternate intersect luminance reverse 1/2 a/1 row-reverse space-between column luminancemask repeat-x wrap wrap-reverse column-reverse flat preserve-3d border-box fill-box non-scaling-stroke --a scale-down 2/3 mandatory x/mandatory stylistic(a) stable thin pixelated isolate alpha underline dotted 1deg clone avoid strict inline-size add embed horizontal after dynamic most-width rotate(1deg)'.split(' ')) {
    up.style.cssText = ''; up.style.setProperty(n, v.replace(/"(\d+)$/, '" $1').replaceAll('/', ' ')); if (said.getPropertyValue(n) === first[n]) continue;
    if (from.getPropertyValue(n) !== first[n]) passed.push(n); break;
  }
  return { css: [...css].sort(), listed: [...getComputedStyle(document.body)], first, passed, globals: Object.getOwnPropertyNames(window).filter(n => !/^on|^webkit|^chrome$|^cdc_/.test(n)).sort(), canvas: own(CanvasRenderingContext2D.prototype), tags,
    node: own(Node.prototype, Element.prototype, HTMLElement.prototype, SVGElement.prototype, SVGGraphicsElement.prototype, SVGGeometryElement.prototype), document: own(Document.prototype) };
});
await b.close(); writeFileSync(new URL('../dom/chrome.json', import.meta.url), JSON.stringify(out) + '\n'); console.log(Object.entries(out).map(([k, v]) => k + ' ' + v.length).join(', '));
