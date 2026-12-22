"""Rebuild the map from today's YC directory:  python tools/build_data.py
Needs: pip install onnxruntime "tokenizers<1" umap-learn numpy   (a few minutes)"""
import json, re, urllib.request
from pathlib import Path
import numpy as np, onnxruntime as ort, umap
from tokenizers import Tokenizer
D = Path(__file__).resolve().parents[1] / 'data'
raw = json.load(urllib.request.urlopen('https://raw.githubusercontent.com/yc-oss/api/main/companies/all.json'))
flat = lambda t: re.sub(r'\s+', ' ', t or '').strip()
d = [c for c in raw if (c.get('one_liner') or c.get('long_description')) and c['batch'] != 'Unspecified']
S = {'Winter': 0, 'Spring': 1, 'Summer': 2, 'Fall': 3}
when = lambda c: int(c['batch'].split()[1]) + S[c['batch'].split()[0]] / 4
d.sort(key=when)
tok = Tokenizer.from_file(str(D / 'tokenizer.json')); tok.enable_truncation(128); tok.enable_padding()
net = ort.InferenceSession(str(D / 'model.onnx'))
def emb(T):
    out = []
    for i in range(0, len(T), 64):
        e = tok.encode_batch(T[i:i + 64]); ids = np.array([x.ids for x in e], np.int64); m = np.array([x.attention_mask for x in e], np.int64)
        h = net.run(None, {'input_ids': ids, 'attention_mask': m, 'token_type_ids': np.zeros_like(ids)})[0]
        v = (h * m[..., None]).sum(1) / m.sum(1, keepdims=True); out.append(v / np.linalg.norm(v, axis=1, keepdims=True))
    return np.concatenate(out)
E = emb([((c.get('one_liner') or '') + '. ' + flat(c.get('long_description'))[:350]).strip('. ') for c in d])
O = emb([flat(c.get('one_liner')) or flat(c.get('long_description'))[:90] for c in d])
xy = umap.UMAP(n_neighbors=18, min_dist=.35, spread=1.1, metric='cosine', random_state=4).fit_transform(E)
lo, hi = np.percentile(xy, .5, 0), np.percentile(xy, 99.5, 0); xy = np.clip((xy - (lo + hi) / 2) / ((hi - lo).max() / 2), -1.15, 1.15)
# The 3D view has its own layout, centred, with nearly every company within a distance of 1
p3 = umap.UMAP(n_components=3, n_neighbors=18, min_dist=.35, spread=1.1, metric='cosine', random_state=4).fit_transform(E)
p3 -= np.median(p3, 0); p3 /= np.percentile(np.linalg.norm(p3, axis=1), 98); p3 *= np.minimum(1, 1.15 / np.maximum(np.linalg.norm(p3, axis=1, keepdims=True), 1e-9))
np.round(p3 * 20000).astype('<i2').tofile(D / 'layout3d.bin')   # 20000 must match SCALE in space.js
rec = [{'n': c['name'], 'p': flat(c.get('one_liner')) or flat(c.get('long_description'))[:90], 'b': c['batch'], 't': when(c), 's': c['status'],
        'a': int(bool(re.search(r'\bAI\b', (c.get('one_liner') or '') + ' ' + (c.get('long_description') or '')))), 'u': c['slug'], 'g': c.get('subindustry') or 'Unspecified', 'x': round(float(p[0]), 4), 'y': round(float(p[1]), 4)} for c, p in zip(d, xy)]
(D / 'companies.json').write_text('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rec) + '\n]')
q = lambda A: np.clip(np.round(A * 254), -127, 127).astype(np.int8)
np.concatenate([q(E), q(O)]).tofile(D / 'vectors.bin')
print(len(rec), 'companies. A new layout can move neighbourhoods: check REGIONS in app.js before filming.')
