// The 3D view: where each company sits in space, and the camera that looks at it.
const PERSP = 3.2, SCALE = 20000;             // SCALE must match tools/build_data.py
export const weighted = (at, pick, w = pick.map(() => 1)) => { const t = w.reduce((a, b) => a + b, 0); return [0, 1, 2].map(k => pick.reduce((s, i, j) => s + at[3 * i + k] * w[j], 0) / t); };

export async function loadSpace(companies, version = '') {
  const r = await fetch('data/layout3d.bin' + version); if (!r.ok) throw new Error('No 3D layout');
  const raw = new DataView(await r.arrayBuffer()), at = new Float32Array(raw.byteLength / 2);
  if (at.length !== companies.length * 3) throw new Error('The 3D layout does not match companies.json');
  for (let i = 0; i < at.length; i++) at[i] = raw.getInt16(2 * i, true) / SCALE;
  return at;
}
// Area names were placed by hand on the flat map. In 3D each one goes where its nearest companies went.
export function regionSpots(regions, companies, at, n = 25) {
  return regions.map(([name, x, y]) => {
    const near = companies.map((c, i) => [(c.x - x) ** 2 + (c.y - y) ** 2, i]).sort((a, b) => a[0] - b[0]).slice(0, n).map(e => e[1]);
    const mid = k => near.map(i => at[3 * i + k]).sort((a, b) => a - b)[n >> 1];
    return [name, mid(0), mid(1), mid(2)];
  });
}

// cam: yaw, pitch, zoom and the point it looks at (t). Returns [x, y, nearness], nearness 1 at that point.
export function makeCamera(cam, cx, cy, k) {
  const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), [tx, ty, tz] = cam.t, K = k * cam.zoom;
  return (x, y, z) => {
    x -= tx; y -= ty; z -= tz;
    const x1 = x * c + z * s, z1 = z * c - x * s, y2 = y * cp + z1 * sp, z2 = z1 * cp - y * sp, p = PERSP / Math.max(.35, PERSP + z2);
    return [cx + x1 * K * p, cy + y2 * K * p, p];
  };
}
// The angles that bring a point to the front, by the shortest way round from the current yaw.
export function facing([x, y, z], from) {
  const yaw = Math.atan2(x, -z), turn = 2 * Math.PI, d = ((yaw - from) % turn + turn * 1.5) % turn - Math.PI;
  return { yaw: from + d, pitch: Math.atan2(y, Math.hypot(x, z)) };
}
