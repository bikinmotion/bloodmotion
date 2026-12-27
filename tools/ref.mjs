// ref.mjs <name> <page.html> <out> [t,t...]: Chrome's pictures of a page at four moments, or at the times given, kept between runs. A fifth argument `css` also puts every CSS animation at the moment itself.
// ref.mjs --many: the same for one page per line of stdin (name, page, folder, times or -, css), with tabs between, in one Chrome. The judge only; the engine never needs Chrome.
import fs from 'node:fs';
import path from 'node:path';
const puppeteer = (await import(process.env.HF + '/puppeteer-core/lib/puppeteer/puppeteer-core.js')).default;
const jobs = (process.argv[2] === '--many' ? fs.readFileSync(0, 'utf8').split('\n').filter(Boolean).map(l => l.split('\t')) : [process.argv.slice(2)]).filter(([name, , out]) => !fs.existsSync(`${out}/${name}.json`));
if (!jobs.length) process.exit(0);
// HyperFrames assembles the page and drives it, so the pictures are what its own renderer sees.
const { bundleToSingleHtml } = await import(process.env.HF + '/hyperframes/dist/compiler-RPKFSGM7.js');
const { buildChromeArgs, extractVideoFramesRange, injectVideoFramesBatch } = await import(process.env.HF + '/hyperframes/dist/chunk-XK3L4QGO.js');
// Clips come the way its renderer brings them: ffmpeg takes the picture out, and an <img> beside the <video> shows it, also to WebGL.
// Its render leaves drawImage(video) empty, because the clip itself never loads. Here that takes the same picture, which is what a page means.
const films = async (p, t, fps, dir) => {
  const list = await p.evaluate(t => [...document.querySelectorAll('video[data-start]')].map((e, i) => {
    e.id ||= 'film-' + i; const s = +e.dataset.start || 0, d = +e.dataset.duration || Infinity;
    return { id: e.id, src: e.currentSrc || e.src || e.querySelector('source')?.src || '', on: t >= s - 1e-9 && t < s + d - 1e-9 && getComputedStyle(e).display !== 'none', at: (+e.dataset.mediaStart || 0) + (t - s) * (+e.dataset.playbackRate || 1) };
  }), t);
  if (!list.length) return;
  const shown = [];
  for (const v of list) if (v.on && v.src.startsWith('file:')) {
    const to = fs.mkdtempSync(`${dir}/film-`);
    try { const got = await extractVideoFramesRange(decodeURIComponent(new URL(v.src).pathname), v.id, v.at, 1 / fps, { fps, format: 'png', outputDir: to }); shown.push({ videoId: v.id, dataUri: 'data:image/png;base64,' + fs.readFileSync(got.framePaths.get(0), 'base64') }); }
    catch (e) { console.log(v.id, 'no picture:', String(e).slice(0, 160)); }
    fs.rmSync(to, { recursive: true, force: true });
  }
  await injectVideoFramesBatch(p, shown, [], { activeVideoIds: shown.map(v => v.videoId), reseekGpuTime: t });
  await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
};
// Its compiler settles the fonts as well: it takes some faces from its own package and asks the net for the rest. tools/fonts.mjs has
// asked once and kept them all in fonts/, so here the net is refused and the kept faces stand in. A family it does not know comes from this machine.
const { FONT_ALIASES, normalizeSystemFontPrimaryFamilies, injectDeterministicFontFaces } = await import(process.env.HF + '/hyperframes/dist/deterministicFonts-7LH7FJ3W.js');
const quiet = { info() {}, warn() {}, error() {}, debug() {} }, pack = path.join(import.meta.dirname, '../fonts');
const faces = name => {
  const dir = path.join(pack, FONT_ALIASES[name.toLowerCase()] || '-'); if (!fs.existsSync(`${dir}/faces.css`)) return null;
  return fs.readFileSync(`${dir}/faces.css`, 'utf8').replaceAll('$NAME', name).replace(/url\("([^"]+)"\)/g, (_, f) => `url("data:font/woff2;base64,${fs.readFileSync(`${dir}/${f}`, 'base64')}")`);
};
const dressed = async html => (await injectDeterministicFontFaces(normalizeSystemFontPrimaryFamilies(html), { fetchImpl: async () => new Response('', { status: 404 }), allowSystemFontCapture: false, logger: quiet }))
  .replace(/(<style data-hyperframes-deterministic-fonts[^>]*>)([\s\S]*?)<\/style>/, (all, tag, css) => tag + [...new Set([...css.matchAll(/font-family: "([^"]*)"/g)].map(m => m[1]))].map(n => faces(n) ?? '').join('\n') + '</style>');
// A page that says it needs WebGPU gets it on SwiftShader, as from HyperFrames with PRODUCER_ALLOW_SOFTWARE_WEBGPU.
const requiresWebGpu = jobs.some(([, file]) => fs.readFileSync(file, 'utf8').includes('data-requires-webgpu'));
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: 'shell', protocolTimeout: 60000, args: [...buildChromeArgs({ width: 1080, height: 1920, captureMode: 'screenshot', requiresWebGpu }, { browserGpuMode: 'software', allowSoftwareWebGpu: true }).filter(a => !a.startsWith('--window-size')), '--no-sandbox', '--hide-scrollbars', '--allow-file-access-from-files'] });
for (const [name, file, out, when, clock] of jobs) {
  const at = when && when !== '-' ? when : '';
  const dir = path.dirname(file), page = `${out}/${name}.html`;
  let real = file;
  try { fs.writeFileSync(page, (await dressed(await bundleToSingleHtml(dir, { entryFile: path.basename(file) }))).replace(/<head[^>]*>/i, m => `${m}<base href="file://${dir}/">`)); real = page; } catch (e) { console.log(name, 'not bundled:', String(e).slice(0, 120)); }
  const p = await b.newPage(), said = [], ms = [], begun = Date.now();
  p.on('pageerror', e => said.push(String(e).slice(0, 200)));
  p.on('requestfailed', q => said.push('missing ' + q.url().slice(0, 160)));
  // Random numbers as HyperFrames' renderer makes them: seeded, and again from the time of every frame.
  await p.evaluateOnNewDocument(() => {
    window.__timelines = window.__timelines || {};
    const own = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (i, ...a) { const n = i instanceof HTMLVideoElement && i.nextElementSibling; return own.call(this, n && n.classList.contains('__render_frame__') && n.naturalWidth ? n : i, ...a); };
    let seed = 0;
    window.__reseed = ms => { seed = (Math.imul(Math.floor(ms) | 0, -1640531527) + 0x9E3779B9) | 0; }; window.__reseed(0);
    Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  // Animations inside a <use> are on no list a page can ask for, only on that of the debugger.
  const cdp = await p.createCDPSession(), moving = new Set();
  if (clock === 'css') { cdp.on('Animation.animationStarted', e => moving.add(e.animation.id)); cdp.on('Animation.animationCanceled', e => moving.delete(e.id)); await cdp.send('Animation.enable'); }
  try {
    await p.setViewport({ width: 1080, height: 1920 }); await p.goto('file://' + real, { timeout: (+process.env.WAIT || 40000) });
    const i = await p.evaluate(async () => {
      await document.fonts.ready; await new Promise(r => setTimeout(r, 300));
      // A page with modules says when it is built, and HyperFrames waits for that.
      await Promise.race([Promise.all(Object.values(window.__hf?.buildReady || {})), new Promise(r => setTimeout(r, 30000))]);
      const root = document.querySelector('[data-composition-id]'), tl = window.__timelines[root.dataset.compositionId] || Object.values(window.__timelines)[0];
      return { fps: +root.dataset.fps || 30, w: +root.dataset.width || root.offsetWidth, h: +root.dataset.height || root.offsetHeight, d: +root.dataset.duration || tl?.duration?.() || 0, live: !!window.__player };
    });
    await p.setViewport({ width: i.w, height: i.h });
    const times = at ? at.split(',').map(Number) : [0.12, 0.37, 0.62, 0.88].map(k => Math.round(k * i.d * i.fps) / i.fps);
    let k = 0; const load = Date.now() - begun;
    for (const t of times) {
      const from = Date.now();
      await p.evaluate(async t => {
        window.__reseed(t * 1000);
        const live = window.__player?.renderSeek || window.__player?.seek;
        if (live) {
          live.call(window.__player, t);
          await Promise.all([...document.images].map(i => i.decode().catch(() => 0)));
          return;
        }
        const root = document.querySelector('[data-composition-id]');
        const tl = window.__timelines[root?.dataset.compositionId] || Object.values(window.__timelines)[0]; if (tl) { tl.pause(); tl.totalTime(t, false); }
        for (const [k, q] of Object.entries(window.__timelines)) { if (q === tl) continue; const h = document.querySelector(`[data-composition-id="${k}"]`); q.pause?.(); q.totalTime?.(Math.max(0, t - (+h?.dataset.start || 0)), false); }
        window.__hf?.seek?.(t);
        for (const a of document.getAnimations()) { a.pause(); a.currentTime = t * 1000; }
        for (const e of document.querySelectorAll('[data-start]')) {
          if (e === root || /^(AUDIO|SCRIPT|STYLE)$/.test(e.tagName)) continue; const s = +e.dataset.start, d = +e.dataset.duration; if (!Number.isFinite(s)) continue;
          const on = t >= s - 1e-9 && (!d || t < s + d - 1e-9);
          if (on) { e.style.removeProperty('display'); e.style.setProperty('visibility', 'visible'); } else { e.style.setProperty('visibility', 'hidden', 'important'); e.style.setProperty('display', 'none', 'important'); }
        }
        await Promise.all([...document.images].map(i => i.decode().catch(() => 0)));
      }, t);
      if (clock === 'css') await p.evaluate(t => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = t * 1000; } }, t);
      if (moving.size) { const animations = [...moving]; await cdp.send('Animation.setPaused', { animations, paused: true }).catch(() => 0); await cdp.send('Animation.seekAnimations', { animations, currentTime: t * 1000 }).catch(() => 0); }
      await p.evaluate(() => new Promise(r => { requestAnimationFrame(() => requestAnimationFrame(r)); setTimeout(r, 500); }));
      await films(p, t, i.fps, out);
      // Chrome may hand over a picture with missing tiles when the machine is busy: ask until two agree.
      let last = '', shot; for (let n = 0; n < 5; n++) { shot = await p.screenshot({ encoding: 'base64' }); if (shot === last) break; last = shot; }
      fs.writeFileSync(`${out}/${name}-r${k++}.png`, Buffer.from(shot, 'base64')); ms.push(Date.now() - from);
    }
    fs.writeFileSync(`${out}/${name}.json`, JSON.stringify({ ...i, times, said, load, ms }));
  } catch (e) { console.log(name, String(e).slice(0, 160)); }
  await p.close().catch(() => 0); fs.rmSync(page, { force: true });
}
await b.close(); process.exit(0);
