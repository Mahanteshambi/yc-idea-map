// Turns a search result into something to post: a link that reruns the search, and a 1080x1350 image.
// The idea goes after the # in the link, because browsers never send that part to the web server.
const W = 1080, H = 1350, PAD = 64, FIELD = '#1631e0', INK = '#070d3d', HIT = '#ffe600';
export const MAX_IDEA = 120;

export const shareLink = q => location.origin + location.pathname + '#' + new URLSearchParams({ q });
export const ideaFromLink = () => (new URLSearchParams(location.hash.slice(1)).get('q') || '').trim().slice(0, MAX_IDEA);

const font = (g, weight, px) => { g.font = `${weight} ${px}px IT, sans-serif`; };
function cut(g, text, max) {
  if (g.measureText(text).width <= max) return text;
  const ch = [...text]; while (ch.length && g.measureText(ch.join('') + '…').width > max) ch.pop();
  return ch.join('').trimEnd() + '…';
}
function wrap(g, text, max, lines) {
  const out = [], ws = text.split(/\s+/);
  while (ws.length && out.length < lines) {
    let s = ws.shift(); while (ws.length && g.measureText(s + ' ' + ws[0]).width <= max) s += ' ' + ws.shift();
    if (out.length === lines - 1 && ws.length) s += ' ' + ws.splice(0).join(' ');
    out.push(cut(g, s, max));
  }
  return out;
}

export async function shareImage(result, companies) {
  await Promise.all([600, 700, 800].map(w => document.fonts.load(`${w} 40px IT`)));
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), inner = W - 2 * PAD; cv.width = W; cv.height = H;
  const box = (y, h, col) => { g.fillStyle = col; g.fillRect(PAD, y, inner, h); };
  g.fillStyle = FIELD; g.fillRect(0, 0, W, H); g.textBaseline = 'middle';
  g.fillStyle = '#fff'; font(g, 800, 50); g.fillText('Has YC already funded this?', PAD, 92);

  font(g, 700, 50); const idea = wrap(g, result.q, inner - 56, 2), ih = 50 + idea.length * 60; let y = 146;
  box(y, ih, '#fff'); g.fillStyle = INK; idea.forEach((t, i) => g.fillText(t, PAD + 28, y + 57 + i * 60)); y += ih;
  box(y, 104, HIT); g.fillStyle = INK; font(g, 800, 58); g.fillText(result.verdict, PAD + 28, y + 55); y += 104;
  for (const m of result.top.slice(0, 3)) {
    const c = companies[m.i]; box(y, 112, INK); g.fillStyle = '#2a3170'; g.fillRect(PAD, y, inner, 2);
    g.fillStyle = '#fff'; font(g, 700, 36); g.fillText(cut(g, c.p, inner - 56), PAD + 28, y + 41);
    g.fillStyle = '#c3c9f4'; font(g, 600, 27); g.fillText(cut(g, c.n, inner - 300), PAD + 28, y + 83);
    g.textAlign = 'right'; g.fillText(c.b, W - PAD - 28, y + 83); g.textAlign = 'left'; y += 112;
  }

  const top = y + 34, bottom = H - 116, k = Math.min(inner / 2.1, (bottom - top) / 1.56), cy = (top + bottom) / 2;
  const at = p => [W / 2 + p.x * k, cy + p.y * k], dot = (p, r) => { const [a, b] = at(p); g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); };
  g.fillStyle = 'rgba(255,255,255,.55)'; for (const c of companies) dot(c, 2);
  const [qx, qy] = at(result), hits = result.top.slice(0, 3).map(m => companies[m.i]);
  g.strokeStyle = g.fillStyle = HIT; g.lineWidth = 4;
  for (const c of hits) { g.beginPath(); g.moveTo(qx, qy); g.lineTo(...at(c)); g.stroke(); dot(c, 10); }
  g.fillRect(qx - 15, qy - 15, 30, 30); g.fillStyle = INK; g.fillRect(qx - 7, qy - 7, 14, 14);

  g.fillStyle = '#fff'; font(g, 700, 32); g.fillText('Check yours: ' + (location.host + location.pathname).replace(/\/(index\.html)?$/, ''), PAD, H - 78);
  g.fillStyle = '#cdd3ff'; font(g, 600, 23); g.fillText('Not affiliated with Y Combinator. Data: yc-oss/api', PAD, H - 38);
  return new Promise((ok, no) => cv.toBlob(b => b ? ok(new File([b], 'yc-idea-check.png', { type: 'image/png' })) : no(new Error('No image')), 'image/png'));
}
