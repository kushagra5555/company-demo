// The town in front of the sign-in page: an office with one floor for each department, block people, cars and trees.
// Everything is made of boxes, so the graphics card can draw all of it at once. Sizes are in metres. +z is the street side.
export const M = { matte: 0, concrete: 1, wood: 2, metal: 3, light: 4, leaf: 5, paint: 6, city: 7, screen: 8, cloth: 9, carpet: 10, water: 11 };
export const STRIDE = 20; // 12 for the place and size, 4 for colour and material, 4 for the floor and small extras

const LOBBY = 5.4, H = 3.9; // heights
// One floor for each department, from the street up. x0..x1 and z0..z1 are the edges of its floor plate.
export const FLOORS = [
  { key: 'lobby', x0: -14, x1: 14, z0: -9, z1: 9 }, { key: 'accounts', x0: -14, x1: 14, z0: -9, z1: 9 }, { key: 'hr', x0: -14, x1: 14, z0: -9, z1: 9 }, { key: 'sales', x0: -11.5, x1: 17, z0: -8, z1: 10.8 },
  { key: 'dev', x0: -11.5, x1: 17, z0: -8, z1: 10.8 }, { key: 'member', x0: -14, x1: 11.5, z0: -9, z1: 9 }, { key: 'owner', x0: -9.5, x1: 8.5, z0: -7, z1: 5.6 },
].map((f, i) => ({ ...f, y0: i ? LOBBY + (i - 1) * H : 0, y1: LOBBY + i * H }));
const TOP = LOBBY + 6 * H, SHAFT = { x: -16, z: 2.6 };

const hex = (s) => [1, 3, 5].map((i) => (parseInt(s.slice(i, i + 2), 16) / 255) ** 2.2);
const C = Object.fromEntries(Object.entries({ concrete: '#b9b7b0', dark: '#3a4442', slab: '#d5d2ca', wood: '#a5683c', oak: '#c79a6a', metal: '#23302d', white: '#eeece6', warm: '#ffd9a0', cool: '#cfe6ff', orange: '#ff6a1e', pine: '#0f3a31', leaf: '#3f7a35', leaf2: '#5c9440', leaf3: '#2f6338', trunk: '#5b4028', pot: '#8d8a83', red: '#d2402b', screen: '#7fd0ff', stone: '#9a9890', rug: '#6d7d78', rug2: '#8c5c40', tyre: '#141617', glassy: '#1b2a30', sofa: '#c2562a', sofa2: '#2f6a5b' }).map(([k, v]) => [k, hex(v)]));
const SKINS = ['#e8b98f', '#c98f62', '#9a6540', '#7a4b2d', '#f0c9a4'].map(hex), HAIR = ['#1c1410', '#2b1a10', '#4a2c17', '#0e0e10', '#6a4a2c'].map(hex), SHIRT = ['#d2402b', '#2c6fae', '#e8a52c', '#2f8f63', '#eeece6', '#7a4a9c', '#1f8d94', '#d86a9a', '#39424a'].map(hex), PANTS = ['#26324a', '#2b2b30', '#5a4a3a', '#3d4f5e'].map(hex);

const random = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const place = (x, y, z, r = 0) => { const c = Math.cos(r), s = Math.sin(r); return [c, 0, -s, 0, 1, 0, s, 0, c, x, y, z]; };
const ONE = place(0, 0, 0);
// Hangs a part on another one, turned around its own x axis: an arm on a shoulder, a leg on a hip.
const hang = (m, x, y, z, a) => { const c = Math.cos(a), s = Math.sin(a), [ax, ay, az, bx, by, bz, cx, cy, cz, tx, ty, tz] = m; return [ax, ay, az, bx * c + cx * s, by * c + cy * s, bz * c + cz * s, cx * c - bx * s, cy * c - by * s, cz * c - bz * s, tx + ax * x + bx * y + cx * z, ty + ay * x + by * y + cy * z, tz + az * x + bz * y + cz * z]; };

// A growing list of boxes. y is the bottom of the box, x and z its middle.
export class Boxes {
  constructor(n) { this.data = new Float32Array(n * STRIDE); this.n = 0; }
  add(m, x, y, z, sx, sy, sz, col, mat = 0, floor = -1, seed = 0, glow = 0) {
    if ((this.n + 1) * STRIDE > this.data.length) { const d = new Float32Array(this.data.length * 2); d.set(this.data); this.data = d; }
    const d = this.data, o = this.n++ * STRIDE;
    d[o] = m[0] * sx; d[o + 1] = m[1] * sx; d[o + 2] = m[2] * sx; d[o + 3] = m[3] * sy; d[o + 4] = m[4] * sy; d[o + 5] = m[5] * sy; d[o + 6] = m[6] * sz; d[o + 7] = m[7] * sz; d[o + 8] = m[8] * sz;
    d[o + 9] = m[9] + m[0] * x + m[3] * y + m[6] * z; d[o + 10] = m[10] + m[1] * x + m[4] * y + m[7] * z; d[o + 11] = m[11] + m[2] * x + m[5] * y + m[8] * z;
    d[o + 12] = col[0]; d[o + 13] = col[1]; d[o + 14] = col[2]; d[o + 15] = mat; d[o + 16] = floor; d[o + 17] = seed; d[o + 18] = glow; d[o + 19] = 0;
  }
}

// ---------- Block people ----------
export function person(B, p, t, extra = 0) { // p: x y z r look walk(0..1) sit floor phase
  const { look: k } = p, stand = place(p.x, p.y, p.z, p.r), m = p.tip ? hang(stand, 0, 0, 0, p.tip) : stand, f = p.floor ?? -1, w = p.walk ?? 0, a = Math.sin(t * 6.2 * (p.pace ?? 1) + p.phase) * .72 * w, bob = Math.abs(Math.cos(t * 6.2 * (p.pace ?? 1) + p.phase)) * .045 * w, sit = p.sit ? 1 : 0, hip = (sit ? .5 : .78) + bob, s = p.phase;
  const type = sit ? Math.sin(t * 9 + p.phase * 3) * .07 * (Math.sin(t * .7 + p.phase) > -.3 ? 1 : 0) : 0, idle = Math.sin(t * 1.3 + p.phase) * .06;
  for (const d of [-1, 1]) {
    const leg = hang(m, d * .115, hip, 0, sit ? -1.5 : d * a); if (sit) { B.add(leg, 0, -.42, 0, .21, .42, .21, k.pants, M.cloth, f, s); B.add(hang(leg, 0, -.42, 0, 1.5), 0, -.4, 0, .2, .42, .2, k.pants, M.cloth, f, s); } else { B.add(leg, 0, -.68, 0, .215, .68, .215, k.pants, M.cloth, f, s); B.add(leg, 0, -.78, .03, .225, .1, .29, C.tyre, M.cloth, f, s); }
    const up = p.phone && d > 0 ? -2.3 : sit ? -1.15 + type * d : -d * a * .9 + idle * d * .3 - (p.point && d > 0 ? 1.5 + idle * 2 : 0), arm = hang(m, d * .315, hip + .58, 0, up); B.add(arm, 0, -.34, 0, .17, .36, .19, k.shirt, M.cloth, f, s); B.add(arm, 0, -.56, 0, .165, .22, .185, k.skin, M.cloth, f, s);
    if (k.bag && d > 0 && !sit) B.add(arm, 0, -.86, 0, .1, .28, .4, k.bag, M.cloth, f, s);
  }
  B.add(m, 0, hip, 0, .46, .64, .25, k.shirt, M.cloth, f, s); if (k.tie) B.add(m, 0, hip + .16, .13, .07, .44, .02, k.tie, 0, f, s);
  const head = hang(m, 0, hip + .64, 0, sit ? .1 : idle * .5); B.add(head, 0, .02, 0, .42, .42, .42, k.skin, M.cloth, f, s); B.add(head, 0, .34, -.01, .45, .14, .45, k.hair, M.cloth, f, s); B.add(head, 0, .1, -.17, .45, .26, .13, k.hair, M.cloth, f, s); if (k.long) B.add(head, 0, -.16, -.2, .42, .3, .09, k.hair, M.cloth, f, s);
  for (const d of [-1, 1]) { B.add(head, d * .1, .2, .211, .09, .065, .012, C.white, 0, f, s); B.add(head, d * .085, .2, .216, .045, .065, .012, HAIR[0], 0, f, s); }
  B.add(head, 0, .1, .211, .13, .03, .012, [k.skin[0] * .5, k.skin[1] * .38, k.skin[2] * .38], 0, f, s);
}
const looks = (r, shirt) => ({ skin: SKINS[r() * SKINS.length | 0], hair: HAIR[r() * HAIR.length | 0], shirt: shirt ?? SHIRT[r() * SHIRT.length | 0], pants: PANTS[r() * PANTS.length | 0], long: r() > .5, tie: r() > .7 ? C.orange : null, bag: r() > .55 ? [C.wood, C.dark, C.sofa2][r() * 3 | 0] : null });

// ---------- Trees and plants ----------
function tree(B, x, y, z, s, r, floor = -1) {
  const m = place(x, y, z, (r() * 4 | 0) * Math.PI / 2), u = .85 * s, high = 2 + (r() * 2 | 0), tone = [C.leaf, C.leaf2, C.leaf3][r() * 3 | 0];
  for (let i = 0; i < high + 1; i++) B.add(m, 0, i * u, 0, u * .5, u, u * .5, C.trunk, M.wood, floor, r());
  for (let l = 0; l < 4; l++) { const R = [2, 2, 1, 1][l]; for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { if (Math.abs(a) === R && Math.abs(b) === R && (l === 3 || r() < .62)) continue; if (l < 2 && !a && !b) continue; const k = .82 + r() * .36; B.add(m, a * u, (high + l) * u, b * u, u, u, u, tone.map((c) => c * k), M.leaf, floor, r()); } }
}
function plant(B, x, y, z, s, r, floor = -1) { const m = place(x, y, z); B.add(m, 0, 0, 0, .46 * s, .4 * s, .46 * s, C.pot, M.concrete, floor); for (let i = 0; i < 9; i++) B.add(m, (r() - .5) * .5 * s, (.36 + r() * .75) * s, (r() - .5) * .5 * s, .3 * s, .3 * s, .3 * s, (r() > .5 ? C.leaf : C.leaf2).map((c) => c * (.8 + r() * .5)), M.leaf, floor, r()); }
function hedge(B, x, z, sx, sz, r) { B.add(ONE, x, 0, z, sx, .42, sz, C.concrete, M.concrete); const n = Math.max(1, Math.round(sx / .55)), k = Math.max(1, Math.round(sz / .55)); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) B.add(ONE, x - sx / 2 + (i + .5) * sx / n, .42, z - sz / 2 + (j + .5) * sz / k, sx / n, .34 + r() * .34, sz / k, (r() > .5 ? C.leaf : C.leaf3).map((c) => c * (.8 + r() * .45)), M.leaf, -1, r()); }

// ---------- Letters for the sign ----------
const ROWS = { A: '01110 10001 11111 10001 10001', B: '11110 10001 11110 10001 11110', C: '01111 10000 10000 10000 01111', D: '11110 10001 10001 10001 11110', E: '11111 10000 11110 10000 11111', F: '11111 10000 11110 10000 10000', G: '01111 10000 10011 10001 01111', H: '10001 10001 11111 10001 10001', I: '111 010 010 010 111', J: '00111 00010 00010 10010 01100', K: '10001 10010 11100 10010 10001', L: '10000 10000 10000 10000 11111', M: '10001 11011 10101 10001 10001', N: '10001 11001 10101 10011 10001', O: '01110 10001 10001 10001 01110', P: '11110 10001 11110 10000 10000', Q: '01110 10001 10101 10010 01101', R: '11110 10001 11110 10010 10001', S: '01111 10000 01110 00001 11110', T: '11111 00100 00100 00100 00100', U: '10001 10001 10001 10001 01110', V: '10001 10001 10001 01010 00100', W: '10001 10001 10101 11011 10001', X: '10001 01010 00100 01010 10001', Y: '10001 01010 00100 00100 00100', Z: '11111 00010 00100 01000 11111', '.': '0 0 0 0 1' };
function sign(B, text, x, y, z, u, col, glow) {
  const l = [...text.toUpperCase()].map((c) => (ROWS[c] ?? '000 000 000 000 000').split(' ')), wide = l.reduce((n, c) => n + c[0].length + 1, -1) * u; let at = x - wide / 2;
  for (const c of l) { c.forEach((row, j) => { for (let i = 0; i < row.length; i++) { if (row[i] !== '1') continue; let k = i; while (row[k + 1] === '1') k++; B.add(ONE, at + (i + (k - i + 1) / 2) * u, y + (4 - j) * u, z, (k - i + 1) * u, u, u * .7, col, M.light, -1, 0, glow); i = k; } }); at += (c[0].length + 1) * u; }
}

// ---------- The building ----------
export function build(names = []) {
  const B = new Boxes(9000), G = new Boxes(600), r = random(77), people = [], walkers = [], first = (s) => String(s ?? '').split(/\s+/)[0].replace(/[^A-Za-z.]/g, '').slice(0, 9);
  const glass = (x, y, z, sx, sy, sz, f) => G.add(ONE, x, y, z, sx, sy, sz, C.white, 0, f, r());

  const box = FLOORS.slice(1);
  for (const [k, f] of box.entries()) {
    const i = k + 1, y = f.y0, cx = (f.x0 + f.x1) / 2, cz = (f.z0 + f.z1) / 2, w = f.x1 - f.x0, d = f.z1 - f.z0, up = y + .42, tall = H - .42, warm = i === 4 ? C.cool : C.warm;
    B.add(ONE, cx, y, cz, w, .42, d, C.slab, M.concrete, -1, i); B.add(ONE, cx, y - .03, cz, w - 1.2, .03, d - 1.2, C.dark, 0);
    B.add(ONE, cx, up, cz, w - .9, .03, d - .9, i === 6 || i === 3 ? C.oak : i === 4 ? C.dark : C.rug, i === 6 || i === 3 ? M.wood : M.carpet, i, i); B.add(ONE, cx, y + H - .06, cz, w - .9, .05, d - .9, C.white, 0, i);
    for (let x = f.x0 + 1.8; x < f.x1 - 1; x += 3.1) for (let z = f.z0 + 2; z < f.z1 - 1; z += 3.6) B.add(ONE, x, y + H - .1, z, i % 2 ? 1.7 : .16, .05, i % 2 ? .16 : 2.2, warm, M.light, i, 0, 5);
    // Glass all around, with thin metal posts
    const gx0 = f.x0 + .38, gx1 = f.x1 - .38, gz0 = f.z0 + .38, gz1 = f.z1 - .38; glass(cx, up, gz1, w - .76, tall, .05, i); glass(cx, up, gz0, w - .76, tall, .05, i); glass(gx0, up, cz, .05, tall, d - .76, i); glass(gx1, up, cz, .05, tall, d - .76, i);
    const posts = (n, put) => { for (let j = 0; j <= n; j++) put(j / n); }; posts(Math.round(w / 1.55), (q) => { const x = gx0 + q * (gx1 - gx0); B.add(ONE, x, up, gz1 + .04, .07, tall, .13, C.metal, M.metal); B.add(ONE, x, up, gz0 - .04, .07, tall, .13, C.metal, M.metal); }); posts(Math.round(d / 1.55), (q) => { const z = gz0 + q * (gz1 - gz0); B.add(ONE, gx0 - .04, up, z, .13, tall, .07, C.metal, M.metal); B.add(ONE, gx1 + .04, up, z, .13, tall, .07, C.metal, M.metal); });
    B.add(ONE, cx, up + .86, gz1 + .05, w - .8, .045, .07, C.metal, M.metal);
    // Wooden fins, a different rhythm on each floor
    const fins = { 1: [[-13.6, -5.6]], 2: [[5.2, 13.6], [-13.6, -11]], 3: [[9.6, 16.6]], 4: [[-11, -5.4], [13, 16.6]], 5: [[3.4, 11.1]], 6: [] }[i]; for (const [a, b] of fins) for (let x = a; x <= b; x += .42) B.add(ONE, x, up, f.z1 - .1, .09, tall, .34, C.wood, M.wood, -1, x);
    for (const e of [f.x0 + .1, f.x1 - .1]) if (i % 2 === 0) for (let z = f.z0 + 1; z < f.z0 + 7; z += .5) B.add(ONE, e, up, z, .3, tall, .09, C.wood, M.wood, -1, z);
    B.add(ONE, 0, up, -3.6, 6.4, tall, 4, i % 2 ? C.oak : C.concrete, i % 2 ? M.wood : M.concrete, i, i); for (const x of [-1.6, 1.6]) B.add(ONE, x, up, -1.58, 1.5, 2.3, .06, C.metal, M.metal, i);
    furnish(B, i, f, up, r, people);
  }
  // Ground floor: set back behind columns, tall glass, a door that slides
  const L = FLOORS[0]; B.add(ONE, 0, .02, 0, 26.4, .06, 15.8, C.stone, M.water, 0, 3); B.add(ONE, 0, LOBBY - .08, 0, 27, .06, 17, C.oak, M.wood, 0, 2); for (let x = -12; x <= 12; x += 2) { B.add(ONE, x, LOBBY - .12, 1.8, .12, .05, 10, C.warm, M.light, 0, 0, 5); }
  for (const x of [-13.2, -6.6, 6.6, 13.2]) for (const z of [8.2, -8.2]) B.add(ONE, x, 0, z, .62, LOBBY, .62, C.concrete, M.concrete, -1, x);
  for (const d of [-1, 1]) { glass(d * 7.7, .05, 7.2, 11, LOBBY - .1, .06, 0); glass(d * 13.2, .05, 0, .06, LOBBY - .1, 14.4, 0); for (let x = 2.2; x <= 13.2; x += 2.2) B.add(ONE, d * x, 0, 7.24, .09, LOBBY, .16, C.metal, M.metal); for (let z = -7; z <= 7; z += 2.33) B.add(ONE, d * 13.24, 0, z, .16, LOBBY, .09, C.metal, M.metal); }
  B.add(ONE, 0, 0, -7.4, 26.4, LOBBY, .3, C.concrete, M.concrete, 0, 9); glass(0, 3, 7.2, 4.4, LOBBY - 3, .06, 0); B.add(ONE, 0, 2.9, 7.24, 4.4, .12, .2, C.metal, M.metal); for (const x of [-2.2, 2.2]) B.add(ONE, x, 0, 7.24, .14, LOBBY, .22, C.metal, M.metal);
  B.add(ONE, 0, 3.5, 9.6, 11, .28, 5.4, C.metal, M.metal); B.add(ONE, 0, 3.52, 12.34, 11.1, .2, .1, C.orange, M.light, -1, 0, 3.2); for (let x = -4.5; x <= 4.5; x += 1.5) B.add(ONE, x, 3.47, 10.6, .24, .04, .24, C.warm, M.light, -1, 0, 7); for (const x of [-5.1, 5.1]) B.add(ONE, x, 0, 11.8, .16, 3.5, .16, C.metal, M.metal);
  sign(B, first(names[0]) || 'OFFICE', 0, 3.86, 12.1, .235, C.white, 1.5); if (first(names[1])) sign(B, first(names[1]), 8.2, FLOORS[5].y1 + .5, 8.7, .24, C.warm, 1.35);
  // The lobby
  B.add(ONE, 0, .08, -3.7, 9, LOBBY - .2, 4, C.wood, M.wood, 0, 4); for (const x of [-3.2, 3.2]) B.add(ONE, x, .08, -1.66, 1.7, 2.6, .06, C.metal, M.metal, 0); B.add(ONE, 0, .08, -1.69, 2.7, 3.1, .08, C.metal, M.metal, 0);
  B.add(ONE, 7.4, .08, 1.6, 4.4, 1.08, .8, C.pine, M.wood, 0, 6); B.add(ONE, 7.4, 1.16, 1.6, 4.6, .06, .96, C.white, 0, 0); B.add(ONE, 7.4, .3, 2.03, 4.2, .05, .03, C.orange, M.light, 0, 0, 2.4); people.push({ x: 6.6, y: .08, z: .8, r: 0, look: looks(r, C.pine), floor: 0, phase: 1, point: true }, { x: 8.2, y: .08, z: .8, r: .2, look: looks(r, C.pine), floor: 0, phase: 4 });
  sofa(B, -7.6, .08, 1.2, Math.PI / 2, C.sofa, 0); sofa(B, -10.6, .08, 1.2, -Math.PI / 2, C.sofa2, 0); B.add(ONE, -9.1, .08, 1.2, 1, .38, 1, C.oak, M.wood, 0); B.add(ONE, -9.1, .08, 1.2, 4.6, .02, 4, C.rug2, M.carpet, 0); people.push({ x: -10.4, y: .06, z: 1.5, r: Math.PI / 2, look: looks(r), floor: 0, phase: 2, sit: true }); for (const [x, z] of [[-12.2, 5.6], [12.2, 5.6], [-4.4, 5.8], [4.4, 5.8], [-12, -5.6]]) plant(B, x, .08, z, 1.5, r, 0);
  // The terrace and the roof
  const f5 = FLOORS[5], o = FLOORS[6]; B.add(ONE, (f5.x0 + f5.x1) / 2, f5.y1, 0, f5.x1 - f5.x0, .42, 18, C.slab, M.concrete, -1, 5); B.add(ONE, -.5, f5.y1 + .42, 0, 24, .04, 16.6, C.oak, M.wood, -1, 8);
  glass(-1.25, f5.y1 + .42, 8.7, 25, 1.05, .04, -1); glass(-13.75, f5.y1 + .42, 0, .04, 1.05, 17.4, -1); glass(11.2, f5.y1 + .42, 0, .04, 1.05, 17.4, -1); B.add(ONE, -1.25, f5.y1 + 1.46, 8.7, 25, .05, .08, C.metal, M.metal);
  tree(B, -11.7, f5.y1 + .4, 5.2, .62, r); tree(B, -11.8, f5.y1 + .4, -4.6, .7, r); tree(B, 10, f5.y1 + .4, -5.6, .6, r); for (const [x, z] of [[-8.6, 7.6], [-4.4, 7.6], [4, 7.6], [9.6, 2]]) plant(B, x, f5.y1 + .44, z, 1.5, r); sofa(B, -11.6, f5.y1 + .44, .6, Math.PI / 2, C.sofa, -1); for (let x = -12.6; x < 10.6; x += 2.9) B.add(ONE, x, f5.y1 + .5, 8.45, .1, .1, .1, C.warm, M.light, -1, 0, 8);
  const ry = TOP; B.add(ONE, -.5, ry, -.7, 19.4, .4, 13.8, C.slab, M.concrete, -1, 7); B.add(ONE, -.5, ry + .4, -.7, 18.6, .05, 13, C.dark, M.concrete); for (const [x, z, a, b, c] of [[-4, -4, 3.4, 1.3, 2.2], [1, -4.4, 2.2, 1, 2], [5, -2, 1.6, 1.5, 1.6]]) { B.add(ONE, x, ry + .42, z, a, b, c, C.pot, M.metal); B.add(ONE, x, ry + .42 + b, z, a * .7, .08, c * .7, C.dark, M.metal); }
  for (let x = -8; x <= 0; x += 1.35) { const m = hang(place(x, ry + .75, 2.4), 0, 0, 0, .42); B.add(m, 0, 0, 0, 1.2, .06, 2, C.glassy, M.paint); } B.add(ONE, 7.4, ry + .4, -5.6, .09, 5.4, .09, C.metal, M.metal); B.add(ONE, 7.4, ry + 5.8, -5.6, .2, .2, .2, C.red, M.light, -1, 9, 9);
  // The glass lift on the side
  for (const x of [-1.15, 1.15]) for (const z of [-1.15, 1.15]) B.add(ONE, SHAFT.x + x, 0, SHAFT.z + z, .13, TOP - .6, .13, C.metal, M.metal); for (let y = 0; y <= TOP - .6; y += H / 2) for (const z of [-1.15, 1.15]) B.add(ONE, SHAFT.x, y, SHAFT.z + z, 2.3, .07, .07, C.metal, M.metal); glass(SHAFT.x, .1, SHAFT.z + 1.2, 2.2, TOP - .8, .04, -1); glass(SHAFT.x - 1.2, .1, SHAFT.z, .04, TOP - .8, 2.2, -1); B.add(ONE, SHAFT.x, TOP - .6, SHAFT.z, 2.8, .5, 2.8, C.dark, M.metal);
  for (const f of box) { const a = SHAFT.x + 1.2, b = f.x0; if (b - a > .1) { B.add(ONE, (a + b) / 2, f.y0 + .16, SHAFT.z, b - a, .26, 2.2, C.slab, M.concrete); glass((a + b) / 2, f.y0 + .42, SHAFT.z + 1.05, b - a, 1.1, .04, -1); } }

  // ---------- Outside ----------
  for (const x of [-22, -17.6, 17.6, 22]) hedge(B, x, 17.6, 3.2, 1.5, r); hedge(B, -9.6, 15.4, 5, 1.2, r); hedge(B, 9.6, 15.4, 5, 1.2, r);
  for (const [x, z, s] of [[-21, 13, 1.25], [21.5, 12.4, 1.3], [-24.5, 3, 1.4], [24.6, 1.5, 1.35], [-25, -8, 1.3], [25, -9, 1.45], [-19, -15, 1.4], [18, -16, 1.3], [-7, -17, 1.25], [6, -18, 1.4], [-33, 19, 1.3], [33, 19, 1.35], [-36, 6, 1.5], [37, 5, 1.4], [-38, -10, 1.6], [38, -12, 1.5]]) tree(B, x, 0, z, s, r);
  for (let x = -66; x <= 66; x += 11) if (Math.abs(x) > 5) { tree(B, x + (r() - .5) * 2, 0, 41.5 + r() * 3, 1.15 + r() * .3, r); if (Math.abs(x) > 40) tree(B, x, 0, 18 + r() * 4, 1.2 + r() * .3, r); }
  const lamps = []; for (const x of [-44, -29, -13, 13, 29, 44]) { lamps.push([x, 5.4, 22.9]); B.add(ONE, x, 0, 23.4, .14, 5.8, .14, C.metal, M.metal); B.add(ONE, x, 5.7, 22.9, .12, .1, 1.3, C.metal, M.metal); B.add(ONE, x, 5.6, 22.6, .26, .09, .6, C.warm, M.light, -1, 1, 14); }
  for (const x of [-14.5, 14.5]) { B.add(ONE, x, .42, 13.4, 2.6, .09, .62, C.wood, M.wood); for (const d of [-1, 1]) B.add(ONE, x + d, 0, 13.4, .12, .42, .5, C.metal, M.metal); } people.push({ x: -14.9, y: -.02, z: 13.4, r: .1, look: looks(r), phase: 3, sit: true }, { x: 14.1, y: -.02, z: 13.4, r: -.2, look: looks(r), phase: 5, sit: true });
  for (const x of [-3, 3]) for (const z of [13.6, 16.6, 19.6]) { B.add(ONE, x, 0, z, .16, .7, .16, C.metal, M.metal); B.add(ONE, x, .58, z, .18, .07, .18, C.warm, M.light, -1, 1, 9); }
  // The rest of the city, further away on every side
  for (let i = 0; i < 150; i++) { const a = i / 150 * Math.PI * 2 + r() * .05, R = 92 + r() * 120, x = Math.sin(a) * R, z = Math.cos(a) * R; if (Math.abs(z - 30) < 14) continue; const h = 10 + r() * r() * 62 * (z < 0 ? 1.15 : .8), w = 12 + r() * 13, d = 12 + r() * 12, m = place(x, 0, z, (r() - .5) * .3), k = .5 + r() * .7; B.add(m, 0, 0, 0, w, h, d, [.2 * k, .24 * k, .25 * k], M.city, -1, r()); if (r() > .5) B.add(m, w * .1, h, 0, w * .5, 3 + r() * 5, d * .5, [.18 * k, .22 * k, .23 * k], M.city, -1, r()); }

  // ---------- Who walks where ----------
  const road = (n, z, dir) => { for (let i = 0; i < n; i++) walkers.push({ kind: 'line', z: z + (r() - .5) * 1.3, dir, speed: 1.05 + r() * .5, at: r() * 120, look: looks(r), phase: r() * 9, phone: r() > .8 }); }; road(7, 23.6, 1); road(6, 24.2, -1); road(6, 37.2, 1); road(5, 38, -1);
  for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1; walkers.push({ kind: 'visit', path: [[s * 58, 22.6], [s * 6, 22.4], [s * .7, 18.5], [s * .55, 9], [s * .6, 4.6], [s * 3.2, .1]], speed: 1.35 + r() * .3, at: i * 19 + r() * 6, look: looks(r), phase: r() * 9 }); }
  for (const f of box) { const i = FLOORS.indexOf(f); walkers.push({ kind: 'pace', floor: i, y: f.y0 + .45, x0: f.x0 + 2, x1: f.x1 - 2, z: f.z1 - 1.5, speed: .8 + r() * .4, at: r() * 40, look: looks(r), phase: r() * 9 }); }
  const cars = [], paint = ['#e8a52c', '#d2402b', '#eeece6', '#2c6fae', '#39424a', '#2f8f63', '#f26a21'].map(hex); for (const [z, dir, n] of [[28, 1, 5], [32.8, -1, 5]]) for (let i = 0; i < n; i++) cars.push({ z, dir, at: i * 52 + r() * 16, speed: dir > 0 ? 9 : 10.5, col: paint[(cars.length * 3 + 1) % paint.length], type: ['car', 'taxi', 'car', 'bus', 'van'][(i + (dir > 0 ? 0 : 2)) % 5], x: 0 });
  return { still: B, glass: G, people, walkers, cars, lamps };
}
function sofa(B, x, y, z, a, col, f) { const m = place(x, y, z, a); B.add(m, 0, .1, 0, 2.2, .34, .85, col, M.cloth, f); B.add(m, 0, .1, -.4, 2.2, .8, .2, col, M.cloth, f); for (const d of [-1, 1]) B.add(m, d * 1.1, .1, 0, .2, .58, .85, col, M.cloth, f); }
function desk(B, x, y, z, a, f, r, people, { screens = 1, shirt, seat = true, top = C.oak } = {}) {
  const m = place(x, y, z, a); B.add(m, 0, .72, 0, 1.6, .05, .78, top, M.wood, f, r()); for (const d of [-.74, .74]) B.add(m, d, 0, 0, .05, .72, .7, C.metal, M.metal, f);
  for (let i = 0; i < screens; i++) { const o = (i - (screens - 1) / 2) * .62; B.add(m, o, .92, .18, .56, .34, .03, C.metal, M.metal, f); B.add(m, o, .94, .16, .52, .3, .01, C.screen, M.screen, f, r(), 1.6); B.add(m, o, .77, .2, .06, .16, .05, C.metal, M.metal, f); } B.add(m, 0, .77, -.12, .42, .015, .14, C.white, 0, f); if (r() > .5) B.add(m, .62, .77, -.1, .08, .1, .08, C.orange, 0, f); if (r() > .5) B.add(m, -.6, .77, 0, .24, .07, .3, C.white, 0, f);
  const c = place(x + Math.sin(a) * -.62, y, z + Math.cos(a) * -.62, a); B.add(c, 0, .42, 0, .5, .08, .5, C.dark, M.cloth, f); B.add(c, 0, .5, -.26, .48, .55, .07, C.dark, M.cloth, f); B.add(c, 0, 0, 0, .08, .42, .08, C.metal, M.metal, f);
  if (seat) people.push({ x: c[9], y, z: c[11] + 0, r: a, look: looks(r, shirt), floor: f, phase: r() * 9, sit: true });
}
function furnish(B, i, f, y, r, people) { // every floor looks like the work that happens there
  const front = f.z1 - 3.4, opt = (o) => ({ seat: r() > .22, ...o });
  if (i === 1) { for (let x = f.x0 + 2.2; x < f.x1 - 1.5; x += 2.9) { desk(B, x, y, front, 0, i, r, people, opt()); desk(B, x, y, front - 2.6, 0, i, r, people, opt()); } for (let x = -13; x < -5; x += 1.05) for (let s = 0; s < 4; s++) { B.add(ONE, x, y, -7.6, 1, 2, .4, C.oak, M.wood, i); B.add(ONE, x, y + .1 + s * .48, -7.36, .8, .34, .1, [C.orange, C.pine, C.white, C.red][(s + Math.round(x)) & 3], 0, i); } }
  if (i === 2) { for (let x = f.x0 + 2.4; x < 1; x += 3.1) desk(B, x, y, front, 0, i, r, people, opt()); sofa(B, 6.4, y, front + 1.2, Math.PI, C.sofa, i); sofa(B, 6.4, y, front - 1.8, 0, C.sofa2, i); B.add(ONE, 6.4, y, front - .3, 1.3, .4, .8, C.oak, M.wood, i); people.push({ x: 6, y: y - .02, z: front - 1.6, r: 0, look: looks(r), floor: i, phase: 2, sit: true }, { x: 7, y: y - .02, z: front + 1, r: Math.PI, look: looks(r), floor: i, phase: 7, sit: true }, { x: 11, y, z: front, r: -1, look: looks(r), floor: i, phase: 1 }, { x: 10, y, z: front + .4, r: 1.6, look: looks(r), floor: i, phase: 5, point: true }); plant(B, 9, y, front + 1.8, 1.4, r, i); }
  if (i === 3) { for (let x = f.x0 + 2.2; x < 3; x += 3) desk(B, x, y, front, 0, i, r, people, opt()); for (const x of [7, 12.4]) { B.add(ONE, x, y + .72, front, 2.6, .07, 1.5, C.white, 0, i); B.add(ONE, x, y, front, .3, .72, .3, C.metal, M.metal, i); for (const [a, b, q] of [[-.8, 1.25, Math.PI], [.8, 1.25, Math.PI], [0, -1.25, 0]]) people.push({ x: x + a, y, z: front + b, r: q, look: looks(r), floor: i, phase: r() * 9, point: r() > .6 }); } B.add(ONE, 10, y + .8, -6.9, 5, 1.7, .08, C.screen, M.screen, i, .3, 1.3); people.push({ x: 4.6, y, z: front + 1.6, r: .3, look: looks(r), floor: i, phase: 3, phone: true }); }
  if (i === 4) { for (let x = f.x0 + 2; x < f.x1 - 1.6; x += 2.7) { desk(B, x, y, front, 0, i, r, people, opt({ screens: 2, top: C.dark })); desk(B, x, y, front - 2.9, Math.PI, i, r, people, opt({ screens: 2, top: C.dark })); } for (let x = 9; x < 15; x += 1.1) { B.add(ONE, x, y, -6.4, .8, 2.3, .9, C.metal, M.metal, i); for (let s = 0; s < 6; s++) B.add(ONE, x + (s % 2 ? .2 : -.2), y + .3 + s * .3, -5.94, .16, .05, .02, s % 3 ? C.screen : C.orange, M.light, i, s + x, 4); } }
  if (i === 5) { for (const x of [-10.6, -6, 6.6]) { B.add(ONE, x, y + .82, front, 3, .07, 1.5, C.white, 0, i); for (const d of [-1.3, 1.3]) B.add(ONE, x + d, y, front, .08, .82, 1.3, C.metal, M.metal, i); for (let k = 0; k < 7; k++) B.add(ONE, x - 1 + r() * 2, y + .89, front - .45 + r() * .9, .18 + r() * .22, .15 + r() * .7, .18 + r() * .22, r() > .8 ? C.orange : C.white, 0, i); people.push({ x: x - .7, y, z: front - 1.15, r: 0, look: looks(r), floor: i, phase: r() * 9, point: true }, { x: x + .9, y, z: front - 1.2, r: -.3, look: looks(r), floor: i, phase: r() * 9 }); } for (let x = -12; x < -4; x += 1.9) { B.add(ONE, x, y + .9, -8, 1.6, 1.2, .05, C.white, 0, i); for (let k = 0; k < 5; k++) B.add(ONE, x - .5 + r(), y + 1.05 + r() * .7, -7.95, .3 + r() * .4, .03, .02, C.pine, 0, i); } desk(B, .5, y, front, 0, i, r, people, { screens: 2 }); }
  if (i === 6) { B.add(ONE, 3, y + .74, 1.4, 4.6, .1, 1.7, C.wood, M.wood, i, 3); for (const d of [-1.7, 1.7]) B.add(ONE, 3 + d, y, 1.4, .14, .74, 1.3, C.metal, M.metal, i); for (const [x, z, q] of [[1.8, 2.75, Math.PI], [4.2, 2.75, Math.PI], [3, .05, 0]]) people.push({ x, y, z, r: q, look: { ...looks(r, z < 1 ? C.orange : null), bag: null }, floor: i, phase: r() * 9, sit: true }); desk(B, -6, y, 2.4, 0, i, r, people, { screens: 1, shirt: C.orange }); sofa(B, -2.2, y, 3.2, Math.PI, C.sofa2, i); B.add(ONE, -5.6, y + .9, -6.4, 3, 1.6, .06, C.orange, 0, i); plant(B, 7.2, y, 3.8, 1.7, r, i); plant(B, -8, y, 4, 1.5, r, i); }
}

// ---------- Click somebody in the street: they fall over, and the police are there in seconds ----------
const COP = { skin: SKINS[1], hair: hex('#16264d'), shirt: hex('#1f3f86'), pants: hex('#141a2c'), tie: C.warm }, MIDDLE = 30.4;
const hurt = (look, k) => Object.fromEntries(Object.entries(look).map(([q, v]) => [q, Array.isArray(v) ? v.map((c, i) => c * (1 - k) + (i ? .03 : .8) * k) : v]));
export function knock(s, w) { if (w.fall !== undefined || !w.spot) return; w.fall = 0; w.gone = null; w.lies = { ...w.spot, z: w.spot.z + (w.sit ? .8 : 0) }; (s.calls ??= []).push(w); }
function fallen(D, w, dt) { // falls back, turns red for a moment, stays down until the police took over, then a puff of blocks
  const p = w.lies; w.fall += dt; if (w.gone === null) { const k = Math.min(1, w.fall / .34); person(D, { ...p, y: p.y + .22 * k, tip: -Math.PI / 2 * k * k, look: hurt(w.look, Math.max(0, 1 - w.fall / .8) * .85), phase: 0, walk: 0, sit: false, phone: false }, 0); return; }
  w.gone += dt; const g = w.gone / .9; if (g < 1) for (let i = 0; i < 14; i++) { const a = i * 2.4, q = .26 * (1 - g) * (1 + i % 3 * .3); D.add(place(p.x + Math.cos(a) * (.3 + g * .8), p.y + .1 + g * (.6 + i % 5 * .35), p.z - .7 + Math.sin(a) * (.3 + g * .8), a), 0, 0, 0, q, q, q, C.white, M.matte); }
  if (w.gone > (w.sit ? 25 : 5)) { w.fall = undefined; const l = w.kind === 'line' ? 130 : (w.long ?? 0) * 2 + 14; if (w.kind) w.at = Math.ceil(w.at / l) * l; w.face = undefined; } // somebody new walks in from the end of the street
}
function police(D, s, cars, t, dt) {
  const calls = s.calls ??= []; let P = s.police, hold = false;
  if (!P && calls.length) { const x = calls[0].lies.x, dir = x > 0 ? -1 : 1; P = s.police = { x: x - dir * 80, dir, yaw: dir > 0 ? 0 : Math.PI, v: 30, act: 'drive', men: [], time: 0 }; }
  if (P) {
    P.time += dt; const w = P.w && P.w.gone === null ? P.w : (P.w = calls[0]);
    if (P.act === 'leave' && calls.length) P.act = 'drive';
    if (P.act === 'drive') { const gap = w.lies.x - P.x; if (Math.abs(gap) > .5) P.dir = Math.sign(gap); P.v = Math.min(30, P.v + dt * 40, Math.abs(gap) * 2.4 + 1.2); P.x += Math.sign(gap) * Math.min(Math.abs(gap), P.v * dt); hold = Math.abs(gap) < 24; if (Math.abs(gap) < .1) { P.act = 'wait'; P.v = 0; } }
    if (P.act === 'wait') { hold = true; if (s.flow < .06) { P.act = 'run'; const side = Math.sign(w.lies.z - MIDDLE); P.men = [-1, 1].map((d) => ({ x: P.x + d * .9, z: MIDDLE + side * 1.3, d, side })); } }
    if (P.act === 'run' || P.act === 'back') { hold = true; let there = 0; for (const m of P.men) { const gx = P.act === 'run' ? w.lies.x + m.d * 1.05 : P.x + m.d * .9, gz = P.act === 'run' ? w.lies.z - m.side * .5 : MIDDLE + m.side * 1.3, dx = gx - m.x, dz = gz - m.z, l = Math.hypot(dx, dz), go = Math.min(l, 6 * dt); if (l > .02) { m.x += dx / l * go; m.z += dz / l * go; m.r = Math.atan2(dx, dz); m.walk = 1; } if (l < .05) { m.walk = 0; there++; } } if (there === 2) { if (P.act === 'run') { P.act = 'look'; P.time = 0; } else { P.men = []; P.act = calls.length ? 'drive' : 'leave'; } } }
    else if (P.act === 'look') { hold = true; for (const m of P.men) m.r = Math.atan2(w.lies.x - m.x, w.lies.z - m.z); if (P.time > 1.5) { for (const c of calls) if (Math.hypot(c.lies.x - w.lies.x, c.lies.z - w.lies.z) < 5) c.gone = 0; s.calls = calls.filter((c) => c.gone === null); P.act = 'end'; P.time = 0; } }
    else if (P.act === 'end') { hold = true; if (P.time > .8) P.act = 'back'; }
    if (P.act === 'leave') { P.v = Math.min(24, P.v + dt * 14); P.x += P.dir * P.v * dt; if (Math.abs(P.x) > 138) s.police = null; }
    P.yaw += ((P.dir > 0 ? 0 : Math.PI) - P.yaw) * Math.min(1, dt * 7); const m = place(P.x, 0, MIDDLE, P.yaw), blink = Math.sin(t * 16) > 0, blue = hex('#1d56ff'), navy = COP.shirt;
    D.add(m, 0, .34, 0, 4.5, .54, 1.9, C.white, M.paint); D.add(m, 0, .5, 0, 4.52, .2, 1.92, navy, M.paint); D.add(m, -.25, .88, 0, 2.4, .52, 1.66, C.glassy, M.paint); D.add(m, -.25, 1.4, 0, 2.2, .08, 1.68, C.white, M.paint); for (const e of [-1.35, .85]) D.add(m, e, .88, 0, .12, .52, 1.7, C.white, M.paint);
    D.add(m, -.2, 1.48, 0, .34, .07, 1.3, C.metal, M.metal); D.add(m, -.2, 1.55, -.36, .32, .2, .56, C.red, M.light, -1, 1, blink ? 16 : .5); D.add(m, -.2, 1.55, .36, .32, .2, .56, blue, M.light, -1, 1, blink ? .5 : 22);
    for (const e of [-1, 1]) for (const f of [-1, 1]) { D.add(m, e * 1.4, 0, f * .85, .68, .68, .24, C.tyre, M.matte); D.add(m, e * 1.4, .2, f * .98, .26, .26, .03, C.pot, M.metal); } for (const f of [-1, 1]) { D.add(m, 2.26, .6, f * .64, .05, .16, .36, C.white, M.light, -1, 1, 14); D.add(m, -2.26, .6, f * .66, .05, .14, .34, C.red, M.light, -1, 1, 6); }
    P.men.forEach((o, i) => person(D, { x: o.x, y: 0, z: o.z, r: o.r ?? 0, look: { ...COP, skin: SKINS[i ? 0 : 1] }, walk: o.walk ? 1 : 0, pace: 1.9, phase: i * 2, point: P.act === 'look' && !i, phone: P.act === 'look' && i === 1 }, t)); s.flash = [P.x, MIDDLE, blink];
  } else s.flash = null;
  // The traffic stops while the officers cross, but only when nobody stands in their way
  s.flow ??= 1; const stop = hold && (s.flow < .95 || !cars.some((k) => Math.abs((k.x ?? 999) - s.police.x) < 8)); s.flow += ((stop ? 0 : 1) - s.flow) * Math.min(1, dt * (stop ? 4.5 : 1.6));
}

// ---------- What moves ----------
export const DOOR = 7.2;
export function move(D, town, s) { // s: t dt open(0..1 forced) lift
  const { t, dt } = s; D.n = 0; let near = 0;
  const street = s.street = [], near2 = (x, z) => s.calls?.some((c) => Math.hypot(c.lies.x - x, c.lies.z - z) < 12); police(D, s, town.cars, t, dt);
  for (const p of town.people) { if (p.fall !== undefined) { fallen(D, p, dt); continue; } if (p.floor === undefined) { p.spot = p; street.push(p); } person(D, p, t); }
  for (const w of town.walkers) {
    if (w.fall !== undefined) { fallen(D, w, dt); continue; } const fast = w.spot && near2(w.spot.x, w.spot.z) ? 2.2 : 1; w.at += w.speed * dt * fast; w.spot = null; let x, z, r, y = 0, floor = -1;
    if (w.kind === 'line') { const l = 130; x = ((w.at % l) - l / 2) * w.dir; z = w.z; r = w.dir * Math.PI / 2; }
    else if (w.kind === 'pace') { const l = w.x1 - w.x0, a = w.at % (l * 2), back = a > l; x = back ? w.x1 - (a - l) : w.x0 + a; z = w.z; r = back ? -Math.PI / 2 : Math.PI / 2; y = w.y; floor = w.floor; }
    else { const P = w.path; w.long ??= P.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - P[i][0], q[1] - P[i][1]), 0); let a = w.at % (w.long * 2 + 14); const back = a > w.long + 7; if (a > w.long && !back) continue; if (back) a = w.long * 2 + 7 - a; if (a < 0) continue; let i = 0; for (;; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (a <= l || i === P.length - 2) { const q = a / l; x = P[i][0] + (P[i + 1][0] - P[i][0]) * q; z = P[i][1] + (P[i + 1][1] - P[i][1]) * q; r = Math.atan2(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) + (back ? Math.PI : 0); break; } a -= l; } if (back) x += .9 * Math.sign(P[0][0]) * -1; if (s.clear) { if (z < 19 && z - s.clear.z < 3 && z - s.clear.z > -4) continue; x += Math.sign(x || 1) * s.clear.k * (Math.abs(z - DOOR) < 1.2 ? .45 : 1.5); } if (z < DOOR) floor = 0; if (z < DOOR + .3) y = .08; if (Math.abs(z - DOOR) < 3.4) near = 1; }
    w.face ??= r; let d = r - w.face; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; w.face += d * Math.min(1, dt * 7); if (floor < 0) { w.spot = { x, y, z, r: w.face }; street.push(w); } person(D, { x, y, z, r: w.face, look: w.look, walk: 1, pace: w.speed * (fast > 1 ? 1.6 : 1), phase: w.phase, floor, phone: w.phone }, t);
  }
  // The sliding doors, and the lift doors at the back that open only for you
  s.door = (s.door ?? 0) + (Math.max(near, s.open) - (s.door ?? 0)) * Math.min(1, dt * 5); const g = .56 + s.door * 1.02; for (const d of [-1, 1]) { D.add(ONE, d * g, .06, DOOR, 1.08, .1, .07, C.metal, M.metal); D.add(ONE, d * g, 2.78, DOOR, 1.08, .1, .07, C.metal, M.metal); for (const e of [-.5, .5]) D.add(ONE, d * g + e, .06, DOOR, .07, 2.8, .07, C.metal, M.metal); D.add(ONE, d * (g - .4), 1.05, DOOR + .06, .04, .7, .05, C.orange, M.light, -1, 0, 1.4); }
  const lift = s.lift ?? 0, a = .64 + lift * 1.25; D.add(ONE, 0, .1, -1.64, 2.5, 2.95, .02, C.warm, M.light, 0, 0, .15 + lift * 3); for (const d of [-1, 1]) if (lift < .98) D.add(ONE, d * Math.min(a, 1.3) + 0, .1, -1.6, Math.max(.02, 1.27 - lift * 1.25), 2.95, .05, C.stone, M.metal, 0);
  // The glass lift goes from floor to floor and waits a moment
  const c = s.cab ??= { y: 0, to: 3, wait: 1, floor: 0, look: { skin: SKINS[1], hair: HAIR[0], shirt: C.orange, pants: PANTS[0], tie: C.pine } }; if (s.call !== undefined && s.call !== null && c.to !== s.call) { c.to = s.call; c.wait = 0; } const goal = FLOORS[c.to].y0 + (c.to ? .42 : .1), gap = goal - c.y; if (c.wait > 0) { c.wait -= dt; if (c.wait <= 0 && (s.call ?? null) === null) { let n; do n = Math.random() * 7 | 0; while (n === c.to); c.to = n; } } else if (Math.abs(gap) < .02) { c.y = goal; c.wait = 2.6; } else c.y += Math.sign(gap) * Math.min(Math.abs(gap), dt * Math.min(5.5, .5 + Math.abs(gap) * 1.8));
  D.add(ONE, SHAFT.x, c.y - .1, SHAFT.z, 2.05, .1, 2.05, C.metal, M.metal); D.add(ONE, SHAFT.x, c.y + 2.5, SHAFT.z, 2.05, .1, 2.05, C.metal, M.metal); D.add(ONE, SHAFT.x, c.y + 2.44, SHAFT.z, 1.5, .05, 1.5, C.warm, M.light, -1, 0, 8); D.add(ONE, SHAFT.x + .98, c.y, SHAFT.z, .05, 2.5, 2, C.oak, M.wood, 0); person(D, { x: SHAFT.x, y: c.y, z: SHAFT.z, r: -.5, look: c.look, phase: 0, floor: 0 }, t);
  // Cars, all of one lane at the same speed so nobody bumps into anybody
  s.lights = []; for (const k of town.cars) {
    k.at += k.speed * dt * s.flow; const l = 280, x = k.x = ((k.at % l) - l / 2) * k.dir, m = place(x, 0, k.z, k.dir > 0 ? 0 : Math.PI), bus = k.type === 'bus', van = k.type === 'van', L = bus ? 9.4 : van ? 4.9 : 4.2, W = bus ? 2.4 : 1.86, taxi = k.type === 'taxi', col = taxi ? hex('#f2b01e') : bus ? C.red : k.col;
    if (bus || van) { D.add(m, 0, .42, 0, L, bus ? 1.05 : .75, W, col, M.paint); D.add(m, bus ? 0 : -.3, bus ? 1.47 : 1.17, 0, L - (bus ? .3 : 1.1), .85, W - .12, C.glassy, M.paint, -1, 0, bus ? .5 : 0); D.add(m, bus ? 0 : -.3, bus ? 2.32 : 2.02, 0, L - (bus ? .1 : 1), .2, W, col, M.paint); if (bus) for (let i = -4; i <= 4; i++) D.add(m, i, 1.47, 0, .1, .85, W - .06, col, M.paint); }
    else { D.add(m, 0, .34, 0, L, .52, W, col, M.paint); D.add(m, -.25, .86, 0, 2.3, .52, W - .22, C.glassy, M.paint); D.add(m, -.25, 1.38, 0, 2.1, .08, W - .24, col, M.paint); for (const e of [-1.3, .8]) D.add(m, e, .86, 0, .12, .52, W - .18, col, M.paint); if (taxi) D.add(m, -.25, 1.46, 0, .5, .17, .26, C.warm, M.light, -1, 0, 4); }
    for (const e of [-1, 1]) for (const f of [-1, 1]) { D.add(m, e * L * .31, 0, f * (W / 2 - .1), .66, .66, .24, C.tyre, M.matte); D.add(m, e * L * .31, .2, f * (W / 2 + .025), .26, .26, .03, C.pot, M.metal); } for (const f of [-1, 1]) { D.add(m, L / 2, .58, f * (W / 2 - .3), .05, .16, .36, C.white, M.light, -1, 1, 12); D.add(m, -L / 2, .6, f * (W / 2 - .28), .05, .14, .34, C.red, M.light, -1, 1, 6); }
    s.lights.push([x + k.dir * L / 2, k.z, k.dir, 1]);
  }
}
