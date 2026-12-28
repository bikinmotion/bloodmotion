// Variables and batches, with the rules, limits and messages of HyperFrames 0.10.69. It runs in a bare engine without a page: `decls` are the texts of the `data-composition-variables` attributes.
globalThis.__vars = (() => {
const give = t => (globalThis.__host || globalThis.__kilat.host)(33, 'give', t);
const no = (title, hint) => { throw [title, hint]; };
const kind = v => v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v, plain = v => kind(v) === 'object';
const schema = decls => decls.flatMap(t => { try { const v = JSON.parse(t); return Array.isArray(v) ? v.filter(x => x && typeof x.id === 'string') : []; } catch { return []; } });
const issues = (values, list) => {
  const known = new Map(list.map(d => [d.id, d])), out = []; if (!list.length) return out;
  for (const [id, v] of Object.entries(values)) {
    const d = known.get(id); if (!d) { out.push(`Variable "${id}" is not declared in data-composition-variables.`); continue; }
    const want = (e, got = kind(v)) => out.push(`Variable "${id}" expected ${e}, got ${got}.`);
    if (d.type === 'string' || d.type === 'color') { if (typeof v !== 'string') want(d.type); }
    else if (d.type === 'number') { if (typeof v !== 'number' || !Number.isFinite(v)) want('number'); }
    else if (d.type === 'boolean') { if (typeof v !== 'boolean') want('boolean'); }
    else if (d.type === 'enum') { const all = (d.options || []).map(o => o.value); if (typeof v !== 'string') want('enum (string)'); else if (!all.includes(v)) out.push(`Variable "${id}" must be one of ${all.map(x => `"${x}"`).join(', ')} (got "${v}").`); }
    else if (d.type === 'font') { if (typeof v !== 'string') { if (!plain(v)) want('font (object {name, source} or string)'); else if (typeof v.name !== 'string' || typeof v.source !== 'string') want('font object {name: string, source: string}', 'object missing string name/source'); } }
    else if (d.type === 'image') { if (typeof v !== 'string') { if (!plain(v)) want('image (object {url} or string)'); else if (typeof v.url !== 'string') want('image object {url: string}', 'object missing string url'); } }
  }
  return out;
};
const one = (text, decls, file) => {
  let v; try { v = JSON.parse(text); } catch (e) { no(file ? 'Invalid JSON in --variables-file' : 'Invalid JSON in --variables', e.message); }
  if (!plain(v)) no('Invalid variables payload', 'Variables must be a JSON object (e.g. {"title":"Hello"}).');
  return issues(v, decls);
};
// A path without `.` and `..`, seen from the folder the command was given in.
// On Windows a path begins with the letter of its disk.
const DISK = /^[a-z]:(?=\/)/i;
const resolve = (cwd, p) => {
  const here = (DISK.exec(cwd) || [''])[0], whole = p.startsWith('/') ? here + p : here && DISK.test(p) ? p : cwd + '/' + p, disk = here && DISK.exec(whole)[0], out = [];
  for (const x of whole.slice(disk.length).split('/')) { if (x === '..') out.pop(); else if (x && x !== '.') out.push(x); }
  return disk + '/' + out.join('/');
};
const up = p => p.slice(0, p.lastIndexOf('/')) || '/', holds = (dir, p) => p === dir || p.startsWith(dir === '/' ? '/' : dir + '/');
let sheet = null;
const plan = o => {
  const list = schema(o.decls), path = resolve(o.cwd, o.batch); let got; try { got = JSON.parse(o.text); } catch (e) { no('Invalid JSON in --batch', `${path}: ${e.message}`); }
  const rows = Array.isArray(got) ? got : plain(got) ? got.rows : undefined;
  if (!Array.isArray(rows)) no('Invalid batch payload', '--batch must be a JSON array of objects, or an object with a "rows" array.');
  if (!rows.length) no('Empty batch', `${path} contains zero rows.`);
  rows.forEach((r, i) => { if (!plain(r)) no('Invalid batch row', `Row ${i} must be a JSON object of variable values.`); });
  const fill = (row, i) => o.output.replace(/\{([A-Za-z0-9_.-]+)\}/g, (_, k) => {
    if (k === 'index') return String(i); if (!Object.hasOwn(row, k)) no('Invalid output template', `Missing value for placeholder {${k}} in row ${i}.`);
    if (!/^(string|number|boolean)$/.test(typeof row[k])) no('Invalid output template', `Placeholder {${k}} in row ${i} must resolve to a string, number, or boolean.`); return String(row[k]);
  });
  const outs = rows.map((r, i) => resolve(o.cwd, fill(r, i))), first = o.output.search(/\{[A-Za-z0-9_.-]+\}/);
  if (o.output !== '{path}' && first >= 0) { const head = o.output.slice(0, first), dir = first === 0 ? o.cwd : head.endsWith('/') ? resolve(o.cwd, head) : up(resolve(o.cwd, head)); outs.forEach((p, i) => { if (p === dir || !holds(dir, p)) no('Batch output outside --output folder', `Row ${i} resolves to ${p}, outside ${dir}. Row values may name subfolders of the --output folder but not leave it.`); }); }
  let common = up(outs[0]); for (const p of outs) while (common !== '/' && !holds(common, up(p))) common = up(common);
  const manifest = (common === '/' ? '' : common) + '/manifest.json';
  if (manifest === path) no('Batch manifest collision', `The generated manifest would overwrite the batch input: ${path}. Use a separate output directory in --output, such as renders/{index}.mp4.`);
  outs.forEach((p, i) => { const j = outs.indexOf(p); if (j < i) no('Batch output collision', `Rows ${j} and ${i} both resolve to ${p}. Use placeholders such as {index} or a unique row key in --output.`); if (p === manifest) no('Batch output collision', `Row ${i} resolves to the manifest path: ${manifest}.`); });
  const said = rows.map(r => issues(r, list)), bad = said.flatMap((s, i) => s.length ? [i] : []);
  if (o.strict && bad.length) no('Variable validation failed', `Aborting batch due to variable issues in row ${bad.join(', ')} (--strict-variables mode).`);
  sheet = { version: 1, batchPath: path, manifestPath: manifest, total: rows.length, completed: 0, failed: 0, skipped: 0, rows: rows.map((r, i) => ({ index: i, outputPath: outs[i], status: 'pending', durationMs: null, renderTimeMs: null, reference_background: null, error: null, startedAt: null, completedAt: null, variables: r })) };
  return [manifest, ...rows.map((r, i) => [outs[i], JSON.stringify(r)].join('\t')), '', ...said.flatMap((s, i) => s.map(x => `row ${i}: ${x}`))].join('\n');
};
// A row changes: `running`, `completed` or `failed`, and the list as it is to be written.
const row = (i, state, at, took, long, error) => {
  const r = sheet.rows[i], iso = new Date(at).toISOString(); r.status = state; if (state === 'running') r.startedAt = iso; else { r.completedAt = iso; if (state === 'completed') { r.renderTimeMs = took; r.durationMs = long; } else r.error = error; }
  return text();
};
const skip = at => { for (const r of sheet.rows) if (r.status === 'pending') { r.status = 'skipped'; r.error = 'Skipped after --batch-fail-fast.'; r.completedAt = new Date(at).toISOString(); } return text(); };
const text = () => { for (const s of ['completed', 'failed', 'skipped']) sheet[s] = sheet.rows.filter(r => r.status === s).length; return JSON.stringify(sheet, null, 2) + '\n'; };
const done = () => { const { manifestPath, total, completed, failed, skipped, rows } = sheet; return JSON.stringify({ type: 'batch-complete', manifestPath, total, completed, failed, skipped, rows }); };
// Every answer is `ok` or `wrong` on the first line.
const run = (f, ...a) => { try { give('ok\n' + f(...a)); } catch (e) { if (!Array.isArray(e)) throw e; give(`wrong\n${e[0]}\n${e[1].replace(/\n/g, ' ')}`); } };
return { one: (t, d, file) => run((...a) => one(...a).join('\n'), t, schema(d), file), plan: o => run(plan, o), text: () => run(text), row: (...a) => run(row, ...a), skip: at => run(skip, at), done: () => run(done) };
})();
