// On-device idea search: MiniLM sentence embedding + rare-word overlap. No server, no API key.
const STOP = new Set('a an the for of to and or in on that which with your you my is are it its by from app tool ai who do does so as at be'.split(' '));
const words = s => (s.toLowerCase().match(/[a-z0-9]+/g) || []).map(w => w.length > 3 ? w.replace(/(ies)$/, 'y').replace(/([^s])s$/, '$1') : w);

export function makeIndex(companies, vec) {
  const n = companies.length, dim = vec.length / n / 2, df = new Map();
  const sets = companies.map(c => new Set(words(c.n + ' ' + c.p)));
  for (const s of sets) for (const w of s) df.set(w, (df.get(w) || 0) + 1);
  const norm = new Float32Array(2 * n);
  for (let i = 0; i < 2 * n; i++) { let s = 0; for (let k = 0; k < dim; k++) s += vec[i * dim + k] ** 2; norm[i] = Math.sqrt(s) || 1; }
  return { companies, vec, n, dim, df, sets, norm };
}

export function rank(ix, q, v, k = 5) {
  const uniq = [...new Set(words(q))], key = uniq.filter(w => !STOP.has(w));
  const use = key.length ? key : uniq, idf = use.map(w => Math.log(ix.n / (1 + (ix.df.get(w) || 0)))), tot = idf.reduce((a, b) => a + b, 0) || 1;
  const same = words(q).join(' '), out = [];
  for (let i = 0; i < ix.n; i++) {
    let a = 0, b = 0;
    for (let j = 0; j < ix.dim; j++) { a += v[j] * ix.vec[i * ix.dim + j]; b += v[j] * ix.vec[(i + ix.n) * ix.dim + j]; }
    const sim = Math.max(a / ix.norm[i], b / ix.norm[i + ix.n]);
    let cov = 0; use.forEach((w, j) => { if (ix.sets[i].has(w)) cov += idf[j]; });
    const exact = words(ix.companies[i].p).join(' ') === same;
    out.push({ i, sim, exact, score: exact ? 1 : .7 * sim + .3 * cov / tot });
  }
  out.sort((x, y) => y.score - x.score || y.sim - x.sim);
  const top = out.slice(0, k), s = top[0].score, ex = out.filter(o => o.exact).length;
  const verdict = ex > 1 ? `${ex} companies, same pitch` : s >= .66 ? 'Already funded' : s >= .5 ? 'Close, but not the same' : 'Looks open';
  return { q, top, verdict };
}

export async function makeEmbedder(base = './') {
  const [{ Tokenizer }, ort, tj, tc] = await Promise.all([import(base + 'vendor/tokenizers.min.mjs'), import(base + 'vendor/ort.wasm.min.mjs'),
    fetch(base + 'data/tokenizer.json').then(r => r.json()), fetch(base + 'data/tokenizer_config.json').then(r => r.json())]);
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = new URL(base + 'vendor/', location.href).href;
  const tok = new Tokenizer(tj, tc);
  const model = new Uint8Array(await (await fetch(base + 'data/model.onnx')).arrayBuffer());
  const s = await ort.InferenceSession.create(model, { executionProviders: ['wasm'] });
  return async text => {
    const ids = tok.encode(text).ids.slice(0, 128), L = ids.length, big = f => new ort.Tensor('int64', BigInt64Array.from(ids, f), [1, L]);
    const o = await s.run({ input_ids: big(x => BigInt(x)), attention_mask: big(() => 1n), token_type_ids: big(() => 0n) });
    const h = Object.values(o)[0].data, d = h.length / L, v = new Float32Array(d);
    for (let i = 0; i < L; i++) for (let k = 0; k < d; k++) v[k] += h[i * d + k];
    const n = Math.hypot(...v); return v.map(x => x / n);
  };
}
