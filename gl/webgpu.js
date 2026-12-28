// WebGPU for page scripts, on the calls that gpu.c says to Dawn. Made on the first use of navigator.gpu in a page.
// `ask(canvas, what, ...)` reaches the host: 0 the calls and words, 1 run a buffer, 2 show the picture, 3 whether there may be a graphics card. `must` says whether the page cannot do without WebGPU.
// The answers are there at once, so every promise is settled from the start. This file gives all things their numbers, and takes them back.
((ask, tools) => {
'use strict';
const { EventTarget, Event, DOMException, ImageData, TextEncoder, bareOf, elementOf, warn, must } = tools;
const LIST = 0, RUN = 1, SHOW = 2, CARD = 3, OURS = {};
const [calls, ...lists] = ask(0, LIST).split('\n'), OP = {}, WORDS = {};
calls.split(' ').forEach((n, i) => { OP[n] = i; });
// Dawn says RGBA8UnormSrgb where a page says rgba8unorm-srgb.
const plain = s => s.toLowerCase().replace(/[-_]/g, '');
for (const l of lists) { const [kind, ...w] = l.split(' '), m = WORDS[kind] = new Map(); for (const x of w) { const [n, v] = x.split('='); m.set(plain(n), +v); } }
// The number of a word, 0 for one that was left out.
const word = (kind, w) => {
  if (w === undefined) return 0;
  const m = WORDS[kind]; let n = m.get(w); if (n === undefined && (n = m.get(plain(String(w)))) !== undefined) m.set(w, n);
  if (n === undefined) throw new TypeError(`The provided value '${w}' is not a valid enum value of type GPU${kind}.`);
  return n;
};
const list = s => s.split(' '), many = v => typeof v[Symbol.iterator] === 'function';

// ---- the buffer: each call is its number, how many words follow, and these ----
const PLENTY = 1 << 20, KEEP_ROOM = 1 << 22; let I = null, F = null, B = null, at = 0, start = 0, whole = 0;
const W = new Float64Array(1), HALVES = new Int32Array(W.buffer), code = new TextEncoder();
const room = n => { const m = new ArrayBuffer(n * 4), old = I; I = new Int32Array(m); F = new Float32Array(m); B = new Uint8Array(m); if (old) I.set(old.subarray(0, at)); };
room(1 << 14);
const need = n => { if (at + n > I.length) room(Math.max(I.length * 2, at + n)); };
// Whatever has no fixed size asks for its own room (`need`) on top of these 64 words. `whole` is the end of the last call that is complete: one that a mistake of the page broke off goes no further.
const open = op => { at = whole; if (at > PLENTY) send(); need(66); I[start = at] = op; at += 2; };
const shut = () => { I[start + 1] = at - start - 2; whole = at; };
const wide = v => { W[0] = v; I[at++] = HALVES[0]; I[at++] = HALVES[1]; };
const put = (op, ...v) => { open(op); need(v.length + 64); for (let i = 0; i < v.length; i++) I[at++] = v[i]; shut(); };
const bytes = b => { need((b.length >> 2) + 66); I[at++] = b.length; B.set(b, at * 4); at += b.length + 3 >> 2; };
const text = s => { if (s === undefined || s === null) I[at++] = -1; else bytes(code.encode(String(s))); };
// Hands over what was written. `source` is the node with the picture that the last call takes, `asks` whether that call is a question.
const send = (source = 0, asks = 0) => {
  if (!whole) return null;
  const b = B.subarray(0, whole * 4); at = whole = 0; const r = ask(0, RUN, b, source, asks);
  if (I.length > KEEP_ROOM) { I = null; room(1 << 14); }
  return r;
};
const answer = () => send(0, 1) || new ArrayBuffer(0);
const latin = b => { let s = ''; const u = new Uint8Array(b); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return s; };

// ---- things and their numbers ----
let last = 0, limit = 2048; const spare = [], living = [], OF = Symbol();
class Thing { constructor(key, label) { if (key !== OURS) throw new TypeError('Illegal constructor'); this._id = spare.pop() || ++last; this.label = label === undefined ? '' : String(label); } }
const let_go = x => { if (x._id) { put(OP.free, x._id); spare.push(x._id); x._id = 0; } };
// What a page no longer holds has to go there too. Whether it does is looked up from time to time.
const sweep = () => { let n = 0; for (const x of living) if (x.ref.deref()) living[n++] = x; else { put(OP.free, x.id); spare.push(x.id); } living.length = n; limit = Math.max(2048, n * 2); };
// JavaScriptCore does not see how much memory lies behind a texture, and would leave gigabytes of them. So it is told, with a piece of memory of that size that nobody touches: then it looks for what is not needed any more.
const HEAVY = 1 << 28; let weight = 0;
const weighs = n => { weight += n; if (weight >= HEAVY) { weight = 0; new ArrayBuffer(HEAVY); sweep(); } };
const make = (C, d, by) => { const x = new C(OURS, d?.label); if (by) by.push(x); else { if (living.length >= limit) sweep(); living.push({ id: x._id, ref: new WeakRef(x) }); } return x; };
const extent = s => { const [w, h = 1, d = 1] = many(s) ? s : [s.width, s.height, s.depthOrArrayLayers]; I[at++] = w; I[at++] = h; I[at++] = d; };
const origin = o => { const [x = 0, y = 0, z = 0] = !o ? [] : many(o) ? o : [o.x, o.y, o.z]; I[at++] = x; I[at++] = y; I[at++] = z; };
const spot = t => { I[at++] = t.texture._id; I[at++] = t.mipLevel || 0; origin(t.origin); I[at++] = word('TextureAspect', t.aspect ?? 'all'); };
const shelf = b => { I[at++] = b.buffer._id; wide(b.offset || 0); I[at++] = b.bytesPerRow ?? -1; I[at++] = b.rowsPerImage ?? -1; };
const formats = l => { const f = [...l || []]; need(f.length + 64); I[at++] = f.length; for (const x of f) I[at++] = word('TextureFormat', x ?? undefined); };
// A part of an array or a buffer, counted in the steps of the array.
const part = (v, from = 0, n) => { if (!ArrayBuffer.isView(v)) return new Uint8Array(v, from, n); const s = v.BYTES_PER_ELEMENT || 1; return new Uint8Array(v.buffer, v.byteOffset + from * s, n === undefined ? v.byteLength - from * s : n * s); };
const refuse = (m, n = 'OperationError') => new DOMException(m, n);
const owes = (kind, d, ...names) => { for (const n of names) if (d[n] === undefined) throw new TypeError(`Failed to read the '${n}' property from '${kind}': Required member is undefined.`); };

class GPUBuffer extends Thing {
  get size() { return this._size; } get usage() { return this._usage; } get mapState() { return this._open ? 'mapped' : this._waits ? 'pending' : 'unmapped'; }
  // `_open` says which part the page may look at, what was read there (`got`), and the pieces of memory that it took. `_kept` is what a buffer for writing holds: the page finds that again.
  mapAsync(mode, offset = 0, size = Math.max(0, this._size - offset)) {
    if (this._open || this._waits || this._gone || offset + size > this._size || !(this._usage & mode & 3)) return Promise.reject(refuse('The buffer cannot be mapped.'));
    let got = null;
    if (mode & 1) { open(OP.read); I[at++] = this._id; wide(offset); wide(size); shut(); got = answer(); if (got.byteLength !== size) return Promise.reject(refuse('The buffer could not be read.')); }
    // What was asked for is there already, but a page may look at the state in between.
    const now = this._waits = {};
    return Promise.resolve().then(() => { if (this._waits !== now) throw refuse('The buffer was unmapped before mapping was resolved.', 'AbortError'); this._waits = null; this._open = { offset, size, got, taken: [] }; });
  }
  getMappedRange(offset = 0, size = Math.max(0, this._size - offset)) {
    const m = this._open; if (!m || offset < m.offset || offset + size > m.offset + m.size || offset % 8 || size % 4) throw refuse('This range is not mapped.');
    if (m.taken.some(([o, p]) => offset < o + p.byteLength && o < offset + size)) throw refuse('This range overlaps with one that was taken before.');
    const from = offset - m.offset, p = !m.got ? new ArrayBuffer(size) : from || size !== m.got.byteLength ? m.got.slice(from, from + size) : m.got;
    if (this._kept) new Uint8Array(p).set(this._kept.subarray(offset, offset + size));
    m.taken.push([offset, p]); return p;
  }
  unmap() {
    const m = this._open; this._open = this._waits = null; if (!m || m.got) return;
    const fill = (offset, b) => { open(OP.fill); I[at++] = this._id; wide(offset); bytes(b); shut(); };
    for (const [offset, p] of m.taken) { const b = new Uint8Array(p); this._kept?.set(b, offset); fill(offset, b); }
    if (m.fresh) fill(0, new Uint8Array(0));
  }
  destroy() { this._open = this._waits = null; this._gone = true; put(OP.destroy, this._id); }
}
class GPUTexture extends Thing {
  get width() { return this._size[0]; } get height() { return this._size[1]; } get depthOrArrayLayers() { return this._size[2]; } get mipLevelCount() { return this._d.mipLevelCount ?? 1; } get sampleCount() { return this._d.sampleCount ?? 1; }
  get dimension() { return this._d.dimension ?? '2d'; } get format() { return this._d.format; } get usage() { return this._d.usage; } get textureBindingViewDimension() { return this._d.textureBindingViewDimension; }
  createView(d = {}) {
    const v = make(GPUTextureView, d, this._views), s = d.swizzle && d.swizzle !== 'rgba' ? [...d.swizzle].map(c => '01rgba'.indexOf(c) + 1) : [0, 0, 0, 0];
    put(OP.view, v._id, this._id, word('TextureFormat', d.format), word('TextureViewDimension', d.dimension), d.baseMipLevel || 0, d.mipLevelCount ?? -1, d.baseArrayLayer || 0, d.arrayLayerCount ?? -1, word('TextureAspect', d.aspect ?? 'all'), d.usage || 0, ...s);
    return v;
  }
  destroy() { put(OP.destroy, this._id); }
}
class GPUTextureView extends Thing {}
class GPUSampler extends Thing {}
class GPUExternalTexture extends Thing {}
class GPUBindGroupLayout extends Thing {}
class GPUBindGroup extends Thing {}
class GPUPipelineLayout extends Thing {}
class GPUCommandBuffer extends Thing {}
class GPURenderBundle extends Thing {}
class GPUQuerySet extends Thing { get type() { return this._d.type; } get count() { return this._d.count; } destroy() { put(OP.destroy, this._id); } }
// A texture can stand where one of its views is asked for, and then all of it is meant.
const view = x => !x ? 0 : x instanceof GPUTexture ? (x[OF] ??= x.createView())._id : x._id;

class GPUCompilationMessage { constructor(l) { const [type, lineNum, linePos, offset, length] = l.split(' ', 5).map(Number); Object.assign(this, { message: l.split(' ').slice(5).join(' '), type: ['', 'error', 'warning', 'info'][type], lineNum, linePos, offset, length }); } }
class GPUCompilationInfo { constructor(m) { this.messages = Object.freeze(m); } }
class GPUShaderModule extends Thing { getCompilationInfo() { soon(); put(OP.messages, this._id); return Promise.resolve(new GPUCompilationInfo(decode(answer()).split('\n').filter(Boolean).map(l => new GPUCompilationMessage(l)))); } }
const decode = b => { const s = latin(b); try { return decodeURIComponent(escape(s)); } catch { return s; } };
const layoutOf = (p, i) => { const l = make(GPUBindGroupLayout); put(OP.layoutOf, l._id, p._id, i); return l; };
class GPUComputePipeline extends Thing { getBindGroupLayout(i) { return layoutOf(this, i); } }
class GPURenderPipeline extends Thing { getBindGroupLayout(i) { return layoutOf(this, i); } }

// ---- mistakes ----
class GPUError { constructor(message) { this._message = String(message); } get message() { return this._message; } }
class GPUValidationError extends GPUError {}
class GPUOutOfMemoryError extends GPUError {}
class GPUInternalError extends GPUError {}
class GPUPipelineError extends DOMException { constructor(message = '', o) { super(message, 'GPUPipelineError'); this._reason = o.reason; } get reason() { return this._reason; } }
class GPUUncapturedErrorEvent extends Event { constructor(type, o) { super(type, o); this._error = o.error; } get error() { return this._error; } }
class GPUDeviceLostInfo { constructor(reason, message) { this.reason = reason; this.message = message; } }
const VALIDATION = 2, OUT_OF_MEMORY = 3, faulty = (type, m) => new (type === VALIDATION ? GPUValidationError : type === OUT_OF_MEMORY ? GPUOutOfMemoryError : GPUInternalError)(m);
// What Dawn says about the last call: null when all is well.
const verdict = b => { const type = b.byteLength ? new Int32Array(b, 0, 1)[0] : 0; return type ? { type, message: decode(b.slice(4)) } : null; };
const devices = []; let telling = false;
// Mistakes that no scope took reach the page when it waits for something, and with every picture. All devices of a page are one here, so each of them hears it.
const soon = () => { if (telling) return; telling = true; Promise.resolve().then(() => { telling = false; tellMistakes(); }); };
const tellMistakes = () => {
  put(OP.wrong);
  for (const l of decode(answer()).split('\n')) if (l) { let calm = false; for (const d of devices) { const e = new GPUUncapturedErrorEvent('uncapturederror', { error: faulty(+l[0], l.slice(1)), cancelable: true }); d.dispatchEvent(e); calm ||= e.defaultPrevented; } if (!calm) warn(l.slice(1)); }
};

// ---- what is written down for the card ----
const nothing = { pushDebugGroup() {}, popDebugGroup() {}, insertDebugMarker() {} };
class GPUCommandEncoder extends Thing {
  // Passes keep their numbers until the list is done, so that Dawn can say what is wrong with one that goes on after its end.
  _begun(p) { (this._passes ??= []).push(p); return p; }
  beginRenderPass(d) {
    const p = this._begun(new GPURenderPassEncoder(OURS, d.label)), c = [...d.colorAttachments], z = d.depthStencilAttachment, t = d.timestampWrites;
    // The views first: one that is made here is a call of its own.
    for (const x of c) if (x) owes('GPURenderPassColorAttachment', x, 'view', 'loadOp', 'storeOp');
    const seen = c.map(x => [view(x?.view), view(x?.resolveTarget)]), deep = view(z?.view);
    open(OP.renderPass); need(c.length * 13 + 84); I[at++] = this._id; I[at++] = p._id; I[at++] = c.length; I[at++] = z ? 1 : 0; I[at++] = d.occlusionQuerySet?._id || 0; I[at++] = t?.querySet._id || 0; I[at++] = t?.beginningOfPassWriteIndex ?? -1; I[at++] = t?.endOfPassWriteIndex ?? -1;
    wide(d.maxDrawCount ?? 50000000);
    c.forEach((x, i) => {
      I[at++] = seen[i][0]; I[at++] = x?.depthSlice ?? -1; I[at++] = seen[i][1]; I[at++] = word('LoadOp', x?.loadOp); I[at++] = word('StoreOp', x?.storeOp);
      const v = x?.clearValue, [r = 0, g = 0, b = 0, a = 0] = !v ? [] : many(v) ? v : [v.r, v.g, v.b, v.a]; wide(r); wide(g); wide(b); wide(a);
    });
    if (z) {
      I[at++] = deep; I[at++] = word('LoadOp', z.depthLoadOp); I[at++] = word('StoreOp', z.depthStoreOp); F[at++] = z.depthClearValue ?? NaN; I[at++] = z.depthReadOnly ? 1 : 0;
      I[at++] = word('LoadOp', z.stencilLoadOp); I[at++] = word('StoreOp', z.stencilStoreOp); I[at++] = z.stencilClearValue || 0; I[at++] = z.stencilReadOnly ? 1 : 0;
    }
    shut(); return p;
  }
  beginComputePass(d = {}) { const p = this._begun(new GPUComputePassEncoder(OURS, d.label)), t = d.timestampWrites; put(OP.computePass, this._id, p._id, t?.querySet._id || 0, t?.beginningOfPassWriteIndex ?? -1, t?.endOfPassWriteIndex ?? -1); return p; }
  // (from, to, size) stands for whole buffers.
  copyBufferToBuffer(from, a, to, b, n) {
    if (a instanceof GPUBuffer) { n = to; to = a; a = b = 0; }
    open(OP.copyBuffer); I[at++] = this._id; I[at++] = from._id; wide(a || 0); I[at++] = to._id; wide(b || 0); wide(n ?? from._size - (a || 0)); shut();
  }
  copyBufferToTexture(from, to, n) { open(OP.toTexture); I[at++] = this._id; shelf(from); spot(to); extent(n); shut(); }
  copyTextureToBuffer(from, to, n) { open(OP.toBuffer); I[at++] = this._id; shelf(to); spot(from); extent(n); shut(); }
  copyTextureToTexture(from, to, n) { open(OP.copyTexture); I[at++] = this._id; spot(from); spot(to); extent(n); shut(); }
  clearBuffer(b, offset = 0, n) { open(OP.clear); I[at++] = this._id; I[at++] = b._id; wide(offset); wide(n ?? -1); shut(); }
  resolveQuerySet(q, first, n, to, offset) { open(OP.resolve); I[at++] = this._id; I[at++] = q._id; I[at++] = first; I[at++] = n; I[at++] = to._id; wide(offset); shut(); }
  writeTimestamp(q, i) { put(OP.stamp, this._id, q._id, i); }
  finish(d) { return finished(this, new GPUCommandBuffer(OURS, d?.label)); }
}
const finished = (e, x) => { put(OP.finish, e._id, x._id); if (e._passes) for (const p of e._passes) let_go(p); if (e._id) spare.push(e._id); e._id = 0; return x; };
const ended = p => put(OP.end, p._id);
// What passes and bundles have in common.
const bound = {
  setBindGroup(i, g, moves, from = 0, n) { const m = moves ? n === undefined ? [...moves] : moves.subarray(from, from + n) : []; open(OP.bind); need(m.length + 64); I[at++] = this._id; I[at++] = i; I[at++] = g ? g._id : 0; for (let k = 0; k < m.length; k++) I[at++] = m[k]; shut(); },
  setImmediates(offset, data, from, n) { open(OP.immediates); I[at++] = this._id; I[at++] = offset; bytes(part(data, from, n)); shut(); },
};
const drawing = {
  setPipeline(p) { open(OP.pipeline); I[at++] = this._id; I[at++] = p._id; shut(); },
  setVertexBuffer(i, b, offset = 0, n) { open(OP.vertices); I[at++] = this._id; I[at++] = i; I[at++] = b ? b._id : 0; wide(offset); wide(n ?? -1); shut(); },
  setIndexBuffer(b, format, offset = 0, n) { open(OP.indices); I[at++] = this._id; I[at++] = b._id; I[at++] = word('IndexFormat', format); wide(offset); wide(n ?? -1); shut(); },
  draw(n, times = 1, first = 0, one = 0) { open(OP.draw); I[at++] = this._id; I[at++] = n; I[at++] = times; I[at++] = first; I[at++] = one; shut(); },
  drawIndexed(n, times = 1, first = 0, base = 0, one = 0) { open(OP.drawIndexed); I[at++] = this._id; I[at++] = n; I[at++] = times; I[at++] = first; I[at++] = base; I[at++] = one; shut(); },
  drawIndirect(b, offset) { open(OP.drawFrom); I[at++] = this._id; I[at++] = b._id; wide(offset); I[at++] = 0; shut(); },
  drawIndexedIndirect(b, offset) { open(OP.drawFrom); I[at++] = this._id; I[at++] = b._id; wide(offset); I[at++] = 1; shut(); },
};
const drawMany = (p, indexed, b, offset, most, count, from = 0) => { open(OP.drawMany); I[at++] = p._id; I[at++] = b._id; wide(offset); I[at++] = indexed; I[at++] = most; I[at++] = count ? count._id : 0; wide(from); shut(); };
class GPURenderPassEncoder extends Thing {
  setViewport(...v) { open(OP.viewport); I[at++] = this._id; for (let i = 0; i < 6; i++) F[at++] = v[i]; shut(); }
  setScissorRect(x, y, w, h) { put(OP.scissor, this._id, x, y, w, h); }
  setBlendConstant(c) { const [r, g, b, a] = many(c) ? c : [c.r, c.g, c.b, c.a]; open(OP.blend); I[at++] = this._id; wide(r); wide(g); wide(b); wide(a); shut(); }
  setStencilReference(v) { put(OP.stencil, this._id, v); }
  beginOcclusionQuery(i) { put(OP.query, this._id, i); }
  endOcclusionQuery() { put(OP.queryEnd, this._id); }
  executeBundles(l) { put(OP.bundles, this._id, ...[...l].map(b => b._id)); }
  multiDrawIndirect(b, offset, most, count, from) { drawMany(this, 0, b, offset, most, count, from); }
  multiDrawIndexedIndirect(b, offset, most, count, from) { drawMany(this, 1, b, offset, most, count, from); }
  writeTimestamp(q, i) { put(OP.stamp, this._id, q._id, i); }
  end() { ended(this); }
}
class GPUComputePassEncoder extends Thing {
  setPipeline(p) { put(OP.pipeline, this._id, p._id); }
  dispatchWorkgroups(x, y = 1, z = 1) { put(OP.dispatch, this._id, x, y, z); }
  dispatchWorkgroupsIndirect(b, offset) { open(OP.dispatchFrom); I[at++] = this._id; I[at++] = b._id; wide(offset); shut(); }
  writeTimestamp(q, i) { put(OP.stamp, this._id, q._id, i); }
  end() { ended(this); }
}
class GPURenderBundleEncoder extends Thing { finish(d) { return finished(this, make(GPURenderBundle, d)); } }
const hidden = (C, ...m) => { for (const o of m) for (const k in o) Object.defineProperty(C.prototype, k, { value: o[k], writable: true, configurable: true }); };
hidden(GPUCommandEncoder, nothing); hidden(GPURenderPassEncoder, nothing, bound, drawing); hidden(GPURenderBundleEncoder, nothing, bound, drawing); hidden(GPUComputePassEncoder, nothing, bound);

class GPUQueue extends Thing {
  // The card can begin with these while the script goes on.
  submit(l) { const c = [...l]; put(OP.submit, ...c.map(x => x._id)); for (const x of c) { if (x._id) spare.push(x._id); x._id = 0; } send(); }
  onSubmittedWorkDone() { soon(); return Promise.resolve(); }
  writeBuffer(b, offset, data, from, n) { const p = part(data, from, n); if (!p.length) return; open(OP.write); I[at++] = b._id; wide(offset); bytes(p); shut(); }
  writeTexture(to, data, how, n) {
    const p = part(data).subarray(how.offset || 0), [, h = 1, d = 1] = many(n) ? [...n] : [n.width, n.height, n.depthOrArrayLayers], all = how.bytesPerRow ? how.bytesPerRow * (how.rowsPerImage ?? h) * d : p.length;
    open(OP.upload); spot(to); I[at++] = how.bytesPerRow ?? -1; I[at++] = how.rowsPerImage ?? -1; extent(n); bytes(p.subarray(0, all)); shut();
  }
  copyExternalImageToTexture(from, to, n) {
    let s = from.source; const own = s instanceof ImageData ? s : bareOf(s); if (!own) { s = s._bitmap || s._drawing?.() || s; s._ctx?._flush?.(); }
    const [w, h = 1] = many(n) ? [...n] : [n.width, n.height], [x = 0, y = 0] = !from.origin ? [] : many(from.origin) ? [...from.origin] : [from.origin.x, from.origin.y];
    open(OP.picture); spot(to); I[at++] = w; I[at++] = h; I[at++] = x; I[at++] = y; I[at++] = from.flipY ? 1 : 0; I[at++] = to.premultipliedAlpha ? 1 : 0; I[at++] = own ? own.width : 0; I[at++] = own ? own.height : 0;
    bytes(own ? part(own.data) : new Uint8Array(0)); shut(); send(own ? 0 : s._id);
  }
  // What is larger than the texture is cut at its size, wherever it goes.
  drawElementImageToTexture(from, to) { const c = elementOf(this, arguments), t = to.texture, room = n => Math.max(1, n >> (to.mipLevel || 0)); if (c) this.copyExternalImageToTexture({ source: c }, to, [Math.min(c.width, room(t.width)), Math.min(c.height, room(t.height))]); }
}

// ---- features and limits ----
class GPUSupportedFeatures extends Set {}
class WGSLLanguageFeatures extends Set {}
const FEATURES = list('core-features-and-limits depth-clip-control depth32float-stencil8 texture-compression-bc texture-compression-bc-sliced-3d texture-compression-etc2 texture-compression-astc texture-compression-astc-sliced-3d timestamp-query indirect-first-instance shader-f16 rg11b10ufloat-renderable bgra8unorm-storage float32-filterable float32-blendable clip-distances dual-source-blending subgroups texture-formats-tier1 texture-formats-tier2 primitive-index texture-component-swizzle subgroup-size-control texture-compression-unaligned atomic-vec2u-min-max chromium-experimental-timestamp-query-inside-passes chromium-experimental-multi-draw-indirect');
const LANGUAGE = list('readonly_and_readwrite_storage_textures packed_4x8_integer_dot_product unrestricted_pointer_parameters pointer_composite_access uniform_buffer_standard_layout subgroup_id texture_and_sampler_let subgroup_uniformity texture_formats_tier1 linear_indexing immediate_address_space buffer_view swizzle_assignment fragment_depth');
const named = (kind, names, numbers) => { const by = new Map(names.map(n => [WORDS[kind].get(plain(n)) ?? WORDS[kind].get(plain(n.replace('chromium-experimental-multi', 'multi'))), n])); return numbers.map(n => by.get(n)).filter(Boolean); };
// What a device can do that asks for nothing more.
const LIMITS = Object.fromEntries(list('maxTextureDimension1D=8192 maxTextureDimension2D=8192 maxTextureDimension3D=2048 maxTextureArrayLayers=256 maxBindGroups=4 maxBindGroupsPlusVertexBuffers=24 maxBindingsPerBindGroup=1000 maxDynamicUniformBuffersPerPipelineLayout=8 maxDynamicStorageBuffersPerPipelineLayout=4 maxSampledTexturesPerShaderStage=16 maxSamplersPerShaderStage=16 maxStorageBuffersPerShaderStage=8 maxStorageTexturesPerShaderStage=4 maxUniformBuffersPerShaderStage=12 maxUniformBufferBindingSize=65536 maxStorageBufferBindingSize=134217728 minUniformBufferOffsetAlignment=256 minStorageBufferOffsetAlignment=256 maxVertexBuffers=8 maxBufferSize=268435456 maxVertexAttributes=16 maxVertexBufferArrayStride=2048 maxInterStageShaderVariables=16 maxColorAttachments=8 maxColorAttachmentBytesPerSample=32 maxComputeWorkgroupStorageSize=16384 maxComputeInvocationsPerWorkgroup=256 maxComputeWorkgroupSizeX=256 maxComputeWorkgroupSizeY=256 maxComputeWorkgroupSizeZ=64 maxComputeWorkgroupsPerDimension=65535 maxImmediateSize=64 maxStorageBuffersInFragmentStage=8 maxStorageTexturesInFragmentStage=4 maxStorageBuffersInVertexStage=8 maxStorageTexturesInVertexStage=4').map(l => { const [n, v] = l.split('='); return [n, +v]; }));
// Their fields stand on the prototype, as in a browser.
const fields = (C, names) => { for (const n of names) Object.defineProperty(C.prototype, n, { get() { return this._v[n]; }, enumerable: true, configurable: true }); };
class Told { constructor(v) { Object.defineProperty(this, '_v', { value: v }); } }
class GPUSupportedLimits extends Told {} fields(GPUSupportedLimits, Object.keys(LIMITS));
class GPUAdapterInfo extends Told {} fields(GPUAdapterInfo, ['vendor', 'architecture', 'device', 'description', 'subgroupMinSize', 'subgroupMaxSize', 'subgroupMatrixConfigs', 'isFallbackAdapter']);

const stage = (s, constants) => { text(s.entryPoint); for (const [k, v] of constants) { text(k); wide(+v); } }, constantsOf = s => Object.entries(s.constants || {});
const computePipeline = (d, asks) => {
  const p = make(GPUComputePipeline, d), c = constantsOf(d.compute);
  open(OP.compute); I[at++] = p._id; I[at++] = d.layout === 'auto' ? 0 : d.layout._id; I[at++] = asks; I[at++] = d.compute.module._id; I[at++] = c.length; stage(d.compute, c); shut(); return p;
};
const SAME = {}, renderPipeline = (d, asks) => {
  const p = make(GPURenderPipeline, d), v = d.vertex, f = d.fragment, b = [...v.buffers || []], c = constantsOf(v), s = d.primitive || SAME, z = d.depthStencil, m = d.multisample || SAME;
  open(OP.render); I[at++] = p._id; I[at++] = d.layout === 'auto' ? 0 : d.layout._id; I[at++] = asks; I[at++] = v.module._id; I[at++] = b.length; I[at++] = c.length;
  I[at++] = word('PrimitiveTopology', s.topology ?? 'triangle-list'); I[at++] = word('IndexFormat', s.stripIndexFormat); I[at++] = word('FrontFace', s.frontFace ?? 'ccw'); I[at++] = word('CullMode', s.cullMode ?? 'none'); I[at++] = s.unclippedDepth ? 1 : 0;
  I[at++] = m.count ?? 1; I[at++] = m.mask ?? -1; I[at++] = m.alphaToCoverageEnabled ? 1 : 0; I[at++] = z ? 1 : 0; I[at++] = f ? 1 : 0; stage(v, c);
  for (const x of b) {
    const l = x ? [...x.attributes] : []; need(l.length * 4 + 68); I[at++] = x ? word('VertexStepMode', x.stepMode ?? 'vertex') : 0; wide(x ? x.arrayStride : 0); I[at++] = l.length;
    for (const w of l) { I[at++] = word('VertexFormat', w.format); wide(w.offset); I[at++] = w.shaderLocation; }
  }
  if (z) {
    const side = o => { I[at++] = word('CompareFunction', o.compare ?? 'always'); I[at++] = word('StencilOperation', o.failOp ?? 'keep'); I[at++] = word('StencilOperation', o.depthFailOp ?? 'keep'); I[at++] = word('StencilOperation', o.passOp ?? 'keep'); };
    I[at++] = word('TextureFormat', z.format); I[at++] = z.depthWriteEnabled === undefined ? 2 : z.depthWriteEnabled ? 1 : 0; I[at++] = word('CompareFunction', z.depthCompare); side(z.stencilFront || SAME); side(z.stencilBack || SAME);
    I[at++] = z.stencilReadMask ?? -1; I[at++] = z.stencilWriteMask ?? -1; I[at++] = z.depthBias || 0; F[at++] = z.depthBiasSlopeScale || 0; F[at++] = z.depthBiasClamp || 0;
  }
  if (f) {
    const t = [...f.targets], k = constantsOf(f); need(t.length * 9 + 68); I[at++] = f.module._id; I[at++] = t.length; I[at++] = k.length; stage(f, k); need(t.length * 9 + 68);
    for (const x of t) {
      const mix = o => { I[at++] = word('BlendOperation', o.operation ?? 'add'); I[at++] = word('BlendFactor', o.srcFactor ?? 'one'); I[at++] = word('BlendFactor', o.dstFactor ?? 'zero'); };
      I[at++] = word('TextureFormat', x?.format); I[at++] = x?.writeMask ?? 15; I[at++] = x?.blend ? 1 : 0; mix(x?.blend?.color || SAME); mix(x?.blend?.alpha || SAME);
    }
  }
  shut(); return p;
};
const later = (how, d) => { soon(); const p = how(d, 1), bad = verdict(answer()); return bad ? Promise.reject(new GPUPipelineError(bad.message, { reason: bad.type === VALIDATION ? 'validation' : 'internal' })) : Promise.resolve(p); };

class GPUDevice extends EventTarget {
  constructor(key, adapter, d, features, limits) {
    super(); if (key !== OURS) throw new TypeError('Illegal constructor');
    this.label = d.label ?? ''; this.features = features; this.limits = limits; this.adapterInfo = adapter.info; this.queue = new GPUQueue(OURS, d.defaultQueue?.label); this.onuncapturederror = null; this.lost = new Promise(f => { this._end = f; });
  }
  createBuffer(d) {
    owes('GPUBufferDescriptor', d, 'size', 'usage'); const b = make(GPUBuffer, d), n = d.size, fresh = !!d.mappedAtCreation; if (fresh && n % 4) throw new RangeError('The size of a buffer that is mapped at creation has to be a multiple of 4.');
    weighs(n); b._size = n; b._usage = d.usage; b._open = fresh ? { offset: 0, size: n, got: null, fresh, taken: [] } : null; b._kept = d.usage & 2 ? new Uint8Array(n) : null;
    open(OP.buffer); I[at++] = b._id; wide(n); I[at++] = d.usage; I[at++] = fresh ? 1 : 0; shut(); return b;
  }
  createTexture(d) {
    owes('GPUTextureDescriptor', d, 'size', 'format', 'usage'); const t = make(GPUTexture, d), [w, h = 1, l = 1] = many(d.size) ? [...d.size] : [d.size.width, d.size.height, d.size.depthOrArrayLayers]; t._size = [w, h, l]; t._d = { ...d }; weighs(w * h * l * (d.sampleCount ?? 1) * (/^rgba(16|32)/.test(d.format) ? 8 : 4));
    open(OP.texture); I[at++] = t._id; I[at++] = w; I[at++] = h; I[at++] = l; I[at++] = d.mipLevelCount ?? 1; I[at++] = d.sampleCount ?? 1; I[at++] = word('TextureDimension', d.dimension ?? '2d'); I[at++] = word('TextureFormat', d.format); I[at++] = d.usage;
    I[at++] = word('TextureViewDimension', d.textureBindingViewDimension); formats(d.viewFormats); shut(); return t;
  }
  createSampler(d = {}) {
    const s = make(GPUSampler, d), edge = k => word('AddressMode', d[k] ?? 'clamp-to-edge');
    open(OP.sampler); I[at++] = s._id; I[at++] = edge('addressModeU'); I[at++] = edge('addressModeV'); I[at++] = edge('addressModeW'); I[at++] = word('FilterMode', d.magFilter ?? 'nearest'); I[at++] = word('FilterMode', d.minFilter ?? 'nearest');
    I[at++] = word('MipmapFilterMode', d.mipmapFilter ?? 'nearest'); F[at++] = d.lodMinClamp ?? 0; F[at++] = d.lodMaxClamp ?? 32; I[at++] = word('CompareFunction', d.compare); I[at++] = d.maxAnisotropy ?? 1; shut(); return s;
  }
  importExternalTexture(d) {
    const s = d.source; if (!s.videoWidth) throw refuse("Failed to import texture from video that doesn't have back resource.", 'OperationError');
    const t = make(GPUExternalTexture, d); put(OP.external, t._id); send(s._id); return t;
  }
  createBindGroupLayout(d) {
    const l = make(GPUBindGroupLayout, d), e = [...d.entries]; open(OP.layout); need(e.length * 7 + 68); I[at++] = l._id; I[at++] = e.length;
    for (const x of e) {
      let k = [0, 0, 0, 0], n = 0; owes('GPUBindGroupLayoutEntry', x, 'binding', 'visibility');
      if (x.buffer) { k = [1, word('BufferBindingType', x.buffer.type ?? 'uniform'), x.buffer.hasDynamicOffset ? 1 : 0]; n = x.buffer.minBindingSize || 0; }
      else if (x.sampler) k = [2, word('SamplerBindingType', x.sampler.type ?? 'filtering'), 0];
      else if (x.texture) k = [3, word('TextureSampleType', x.texture.sampleType ?? 'float'), word('TextureViewDimension', x.texture.viewDimension ?? '2d'), x.texture.multisampled ? 1 : 0];
      else if (x.storageTexture) k = [4, word('StorageTextureAccess', x.storageTexture.access ?? 'write-only'), word('TextureFormat', x.storageTexture.format), word('TextureViewDimension', x.storageTexture.viewDimension ?? '2d')];
      else if (x.externalTexture) k = [5, 0, 0, 0];
      I[at++] = x.binding; I[at++] = x.visibility; I[at++] = k[0]; I[at++] = k[1]; I[at++] = k[2]; if (k[0] === 1) wide(n); else { I[at++] = k[3]; I[at++] = 0; }
    }
    shut(); return l;
  }
  createBindGroup(d) {
    const g = make(GPUBindGroup, d), e = [...d.entries].map(({ binding, resource: r }) => {
      if (r instanceof GPUSampler) return [binding, 2, r._id, 0, 0]; if (r instanceof GPUTextureView || r instanceof GPUTexture) return [binding, 3, view(r), 0, 0]; if (r instanceof GPUExternalTexture) return [binding, 5, r._id, 0, 0];
      const b = r instanceof GPUBuffer ? { buffer: r } : r; return [binding, 1, b.buffer._id, b.offset || 0, b.size ?? -1];
    });
    open(OP.group); need(e.length * 7 + 68); I[at++] = g._id; I[at++] = d.layout._id; I[at++] = e.length; for (const [i, k, id, offset, n] of e) { I[at++] = i; I[at++] = k; I[at++] = id; wide(offset); wide(n); }
    shut(); return g;
  }
  createPipelineLayout(d) { const p = make(GPUPipelineLayout, d), l = [...d.bindGroupLayouts]; put(OP.plan, p._id, d.immediateSize || 0, l.length, ...l.map(x => x ? x._id : 0)); return p; }
  createShaderModule(d) { owes('GPUShaderModuleDescriptor', d, 'code'); const m = make(GPUShaderModule, d); open(OP.shader); I[at++] = m._id; text(d.code); shut(); return m; }
  createComputePipeline(d) { return computePipeline(d, 0); } createRenderPipeline(d) { return renderPipeline(d, 0); }
  createComputePipelineAsync(d) { return later(computePipeline, d); } createRenderPipelineAsync(d) { return later(renderPipeline, d); }
  createCommandEncoder(d) { const e = new GPUCommandEncoder(OURS, d?.label); put(OP.encoder, e._id); return e; }
  createRenderBundleEncoder(d) { const e = new GPURenderBundleEncoder(OURS, d.label); open(OP.bundler); I[at++] = e._id; I[at++] = word('TextureFormat', d.depthStencilFormat); I[at++] = d.sampleCount ?? 1; I[at++] = d.depthReadOnly ? 1 : 0; I[at++] = d.stencilReadOnly ? 1 : 0; formats(d.colorFormats); shut(); return e; }
  createQuerySet(d) { owes('GPUQuerySetDescriptor', d, 'type', 'count'); const q = make(GPUQuerySet, d); q._d = { ...d }; put(OP.queries, q._id, word('QueryType', d.type), d.count); return q; }
  pushErrorScope(f) { put(OP.push, word('ErrorFilter', f)); }
  popErrorScope() { soon(); put(OP.pop); const bad = verdict(answer()); return bad && bad.type < 0 ? Promise.reject(refuse('There is no error scope to pop.')) : Promise.resolve(bad ? faulty(bad.type, bad.message) : null); }
  destroy() { this._end(new GPUDeviceLostInfo('destroyed', 'Device was destroyed.')); }
}
class GPUAdapter {
  constructor(key, about) {
    if (key !== OURS) throw new TypeError('Illegal constructor');
    const [kind, vendor, architecture, groups, features, , limits] = about, [low, high] = groups.split(' ').map(Number), v = {}; for (const l of limits.trim().split(' ')) { const [n, x] = l.split('='); v[n] = +x; }
    for (const [k, s] of [['Buffers', 'maxStorageBuffersPerShaderStage'], ['Textures', 'maxStorageTexturesPerShaderStage']]) for (const at of ['Fragment', 'Vertex']) v[`maxStorage${k}In${at}Stage`] = v[s];
    this.features = new GPUSupportedFeatures(named('FeatureName', FEATURES, features.trim().split(' ').map(Number))); this.limits = new GPUSupportedLimits(v); this.info = new GPUAdapterInfo({ vendor, architecture, device: '', description: '', subgroupMinSize: low, subgroupMaxSize: high, subgroupMatrixConfigs: [], isFallbackAdapter: kind === 'soft' });
  }
  requestDevice(d = {}) {
    const v = { ...LIMITS }, wants = ['core-features-and-limits', ...d.requiredFeatures || []];
    for (const f of wants) if (!this.features.has(f)) return Promise.reject(new TypeError(`Unsupported feature: ${f}`));
    for (const [n, x] of Object.entries(d.requiredLimits || {})) {
      if (x === undefined) continue;
      const most = this.limits[n], least = n.startsWith('min'); if (most === undefined) return Promise.reject(refuse(`The limit "${n}" with a non-undefined value is not recognized.`));
      if (least ? x < most : x > most) return Promise.reject(refuse(`Required limit (${x}) is ${least ? 'less' : 'greater'} than the supported limit (${most}) of ${n}.`));
      v[n] = (least ? Math.min : Math.max)(v[n], x);
    }
    const made = new GPUDevice(OURS, this, d, new GPUSupportedFeatures(wants), new GPUSupportedLimits(v)); devices.push(made); return Promise.resolve(made);
  }
}

// ---- the canvas ----
const SHOWS = new Set(['rgba8unorm', 'bgra8unorm', 'rgba16float']);
class GPUCanvasContext {
  // `_set` is how the page wants it, `_now` the texture of this frame. `_owed`: there is a picture that the canvas does not show yet.
  constructor(key, canvas) { if (key !== OURS) throw new TypeError('Illegal constructor'); for (const [k, value] of Object.entries({ canvas, _set: null, _now: null, _owed: false })) Object.defineProperty(this, k, { value, writable: true, enumerable: k === 'canvas' }); this._size = this._sized(); }
  configure(d) {
    if (!SHOWS.has(d.format)) throw new TypeError(`Unsupported canvas context format '${d.format}'.`);
    word('TextureFormat', d.format); this._over(); this._set = { usage: 16, viewFormats: [], colorSpace: 'srgb', toneMapping: { mode: 'standard' }, alphaMode: 'opaque', ...d }; this._wipe();
  }
  unconfigure() { this._over(); this._set = null; this._wipe(); }
  getConfiguration() { return this._set && { ...this._set }; }
  // The same texture for the whole frame.
  getCurrentTexture() {
    const s = this._set; if (!s) throw refuse('The canvas is not configured.', 'InvalidStateError');
    if (this._now) return this._now;
    const t = this._now = new GPUTexture(OURS), w = Math.max(1, this.canvas.width), h = Math.max(1, this.canvas.height); t._size = [w, h, 1]; t._d = { format: s.format, usage: s.usage }; t._views = [];
    open(OP.now); I[at++] = t._id; I[at++] = this.canvas._id; I[at++] = w; I[at++] = h; I[at++] = word('TextureFormat', s.format); I[at++] = s.usage; formats(s.viewFormats); shut(); this._owed = true;
    return t;
  }
  // The frame is over, and the page may not draw on its texture any more.
  _over() { const t = this._now; if (!t) return; for (const v of t._views) let_go(v); let_go(t); this._now = null; put(OP.done, this.canvas._id); }
  _wipe() { put(OP.close, this.canvas._id); this._owed = false; }
  _show() { const c = this.canvas, u = c._users; if (u) { c._users = null; for (const x of u) x._flush(); } if (ask(c._id, SHOW, this._set?.alphaMode === 'premultiplied' ? 0 : 1) === 2) tellMistakes(); }
  _flush() { if (!this._owed) return; send(); this._show(); }
  _present(seen) { this._over(); if (!seen || !this._owed) return; send(); this._show(); this._owed = false; }
  _reset() { this._size = this._sized(); this._over(); this._wipe(); }
  _sized() { return this.canvas.width + 'x' + this.canvas.height; } _same() { return this._size === this._sized(); }
}

class GPU {
  constructor(key) { if (key !== OURS) throw new TypeError('Illegal constructor'); }
  _tell() { if (!this._about) { put(OP.about); this._about = decode(answer()).split('\n'); } return this._about; }
  get wgslLanguageFeatures() { const a = this._tell(); return this._tongue ??= new WGSLLanguageFeatures(named('WGSLLanguageFeatureName', LANGUAGE, (a[5] || '').trim().split(' ').map(Number))); }
  getPreferredCanvasFormat() { return 'rgba8unorm'; }
  // Without a card only a page that needs WebGPU gets it, as in HyperFrames. Others have another way, and that is a faster one then.
  requestAdapter() { if (!must() && !ask(0, CARD)) return Promise.resolve(null); const a = this._tell(); return Promise.resolve(a[0] === 'card' || (a[0] === 'soft' && must()) ? new GPUAdapter(OURS, a) : null); }
}
const constants = (name, o) => Object.freeze(Object.defineProperty(o, Symbol.toStringTag, { value: name }));
const classes = { GPU, GPUAdapter, GPUAdapterInfo, GPUBindGroup, GPUBindGroupLayout, GPUBuffer, GPUCanvasContext, GPUCommandBuffer, GPUCommandEncoder, GPUCompilationInfo, GPUCompilationMessage, GPUComputePassEncoder, GPUComputePipeline, GPUDevice, GPUDeviceLostInfo, GPUError, GPUExternalTexture, GPUInternalError, GPUOutOfMemoryError, GPUPipelineError, GPUPipelineLayout, GPUQuerySet, GPUQueue, GPURenderBundle, GPURenderBundleEncoder, GPURenderPassEncoder, GPURenderPipeline, GPUSampler, GPUShaderModule, GPUSupportedFeatures, GPUSupportedLimits, GPUTexture, GPUTextureView, GPUUncapturedErrorEvent, GPUValidationError, WGSLLanguageFeatures };
for (const n in classes) Object.defineProperty(classes[n].prototype, Symbol.toStringTag, { value: n, configurable: true });
Object.assign(classes, {
  GPUBufferUsage: constants('GPUBufferUsage', { MAP_READ: 1, MAP_WRITE: 2, COPY_SRC: 4, COPY_DST: 8, INDEX: 16, VERTEX: 32, UNIFORM: 64, STORAGE: 128, INDIRECT: 256, QUERY_RESOLVE: 512 }),
  GPUTextureUsage: constants('GPUTextureUsage', { COPY_SRC: 1, COPY_DST: 2, TEXTURE_BINDING: 4, STORAGE_BINDING: 8, RENDER_ATTACHMENT: 16, TRANSIENT_ATTACHMENT: 32 }),
  GPUShaderStage: constants('GPUShaderStage', { VERTEX: 1, FRAGMENT: 2, COMPUTE: 4 }), GPUMapMode: constants('GPUMapMode', { READ: 1, WRITE: 2 }), GPUColorWrite: constants('GPUColorWrite', { RED: 1, GREEN: 2, BLUE: 4, ALPHA: 8, ALL: 15 }),
});
return { classes, gpu: new GPU(OURS), make: canvas => new GPUCanvasContext(OURS, canvas) };
})
