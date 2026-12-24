// The front door: a small company building at night. It draws itself like a sketch, then the lights go on.
// Every lit window is work going on, an orange one waits for an owner. Plain canvas, no library.
const STORIES = [['A bill came in', 'It waits for an owner', 'Approved and paid'], ['PF is due on the 15th', 'An owner reads the amount', 'Paid on time'], ['A contract ends in 30 days', 'Keep it or stop it?', 'Decided before the last day'], ['Somebody new joins on Monday', 'The laptop is not ready', 'Everything is ready'], ['A tool renews next week', 'Worth the money?', 'Renewed, one year']];
const BOXES = [
  { x: [3.4, 8.2], z: [-11, -6.5], h: 10.6, cols: [6, 6], rows: 11, far: 1 },
  { x: [-9.4, -2.7], z: [-3.2, 1.2], h: 4.6, cols: [9, 5], rows: 4 },
  { x: [2.7, 7.6], z: [-2.6, 1.7], h: 7.7, cols: [5, 5], rows: 7 },
  { x: [-2.7, 2.7], z: [-2.7, 2.7], h: 13.4, cols: [7, 7], rows: 13, main: 1 }];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = (t) => 1 - (1 - clamp(t)) ** 3, both = (t) => { t = clamp(t); return t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function scene(canvas, note) {
  const g = canvas.getContext('2d', { alpha: false }), still = matchMedia('(prefers-reduced-motion: reduce)').matches, panes = [], text = note.querySelector('span'); seed = 7;
  let W = 0, H = 0, dpr = 1, unit = 40, cx = 0, hy = 0, t = 0, last = 0, stopped = false, paused = false, slow = 0, mx = 0, my = 0, tx = 0, ty = 0, px = -999, py = -999, dim = 1, dimTo = 1, flying = null, typed = [], story = null, turn = 0, next = 3.4;
  BOXES.forEach((b, k) => ['front', 'side'].forEach((face, s) => { const n = b.cols[s]; for (let r = 0; r < b.rows; r++) for (let c = 0; c < n; c++) { if (b.main && !s && !r) continue; const fh = b.h / b.rows, a0 = (c + .13) / n, a1 = (c + .87) / n, lit = rnd() < (b.far ? .22 : .36); panes.push({ b, k, face, a0, a1, y0: r * fh + fh * .2, y1: r * fh + fh * .82, r, base: lit ? .55 + rnd() * .45 : 0, now: 0, at: 1.5 + r / b.rows * .8 + rnd() * .9, turn: rnd() * 60 + 8, call: 0, hot: 0, tone: rnd() }); } }));
  const people = Array.from({ length: 7 }, (_, i) => ({ x: -9 + i * 2.9 + rnd() * 1.2, z: 4 + rnd() * 3.6, v: (rnd() < .5 ? -1 : 1) * (.22 + rnd() * .16), s: .46 + rnd() * .07, p: rnd() * 6 })), trees = [[-8.4, 3.4, 2.1], [-5.9, 3, 1.6], [5.4, 3.5, 2.3], [8.8, 2.6, 1.8], [-11.6, 1.4, 2.4]], city = [0, 1].map((k) => Array.from({ length: 26 }, (_, i) => [i / 26 + rnd() * .02, .018 + rnd() * .03, .7 + rnd() * (k ? 1.5 : 3)])), stars = Array.from({ length: 70 }, () => [rnd(), rnd() * .6, rnd()]);

  // The camera. Upright lines stay upright, the way architects draw.
  let yaw = .5, co = 1, si = 0, camX = 0, dist = 25, eye = 2.6, f = 1, wx = 0, wz = 0;
  const P = (x, y, z) => { const d = Math.max(.12, dist - (x * si + z * co)); return [cx + f * (x * co - z * si - camX) / d, hy - f * (y - eye) / d, d]; };
  const quad = (a, b, c, d) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); };
  const line = (a, b) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
  const on = (b, face, a) => face === 'front' ? [mix(b.x[0], b.x[1], a), b.z[1]] : [b.x[1], mix(b.z[1], b.z[0], a)];
  const seen = (b, face) => face === 'front' ? wz > b.z[1] : wx > b.x[1];
  const edge = () => innerWidth > 980 ? canvas.parentElement?.querySelector('.gate-card')?.offsetLeft || W : W;
  function size() { const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, slow > 40 ? 1 : 2); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); const phone = innerWidth <= 980; unit = phone ? Math.min(H * .031, W * .044) : H * .05; cx = phone ? W * .54 : W * .475; hy = H * (phone ? .82 : .72); if (still || paused) draw(); }

  function box(b, grow, fill) {
    const e = soft(grow), far = b.far ? .45 : 1, corners = [[b.x[0], b.z[1]], [b.x[1], b.z[1]], [b.x[1], b.z[0]]];
    for (const face of ['front', 'side']) if (seen(b, face)) {
      const [x0, z0] = on(b, face, 0), [x1, z1] = on(b, face, 1), top = b.h * soft(fill); if (fill > 0) { g.globalAlpha = clamp(fill * 1.6); g.fillStyle = b.far ? (face === 'front' ? '#0e362d' : '#0b2e26') : face === 'front' ? '#164a3e' : '#0f3b31'; quad(P(x0, 0, z0), P(x1, 0, z1), P(x1, top, z1), P(x0, top, z0)); g.fill(); }
      for (const q of panes) if (q.b === b && q.face === face) pane(q, face, 1);
      if (b.main && face === 'front' && fill > .2) lobby(b, clamp(fill * 1.4 - .3));
    }
    // sketch lines that run a little past the corner
    g.strokeStyle = '#bfe0d3'; g.lineWidth = b.far ? .7 : 1.1; g.globalAlpha = .62 * far; const over = .55 * e;
    corners.forEach(([x, z], i) => { if (i === 2 && !seen(b, 'side')) return; line(P(x, 0, z), P(x, (b.h + over) * e, z)); });
    const u = soft((grow - .55) / .45); if (u > 0) { if (seen(b, 'front')) line(P(b.x[0] - over, b.h, b.z[1]), P(mix(b.x[0], b.x[1] + over, u), b.h, b.z[1])); if (seen(b, 'side')) line(P(b.x[1], b.h, b.z[1] + over), P(b.x[1], b.h, mix(b.z[1], b.z[0] - over, u))); } g.globalAlpha = 1;
  }
  function pane(q, face, up) {
    const show = clamp((t - q.at + .5) * 2.2); if (show <= 0 && !still) return; const [ax, az] = on(q.b, face, q.a0), [bx, bz] = on(q.b, face, q.a1), a = P(ax, q.y0 * up, az), b = P(bx, q.y0 * up, bz), c = P(bx, q.y1 * up, bz), d = P(ax, q.y1 * up, az);
    if (up > 0) { const near = Math.hypot((a[0] + c[0]) / 2 - px, (a[1] + c[1]) / 2 - py); q.near = clamp(1 - near / 95); q.sx = (a[0] + c[0]) / 2; q.sy = Math.min(c[1], d[1]); quad(a, b, c, d); g.globalAlpha = .75 * (still ? 1 : show); g.fillStyle = q.b.far ? '#0a2a23' : '#0b2f27'; g.fill(); }
    const lit = clamp(Math.max(q.now * dim, q.near ?? 0, q.hot)); if (lit < .02) return; if (up < 0) quad(a, b, c, d);
    g.globalAlpha = lit * (q.b.far ? .5 : 1) * (up < 0 ? .17 * clamp(1 - q.y0 / 6) : 1); g.fillStyle = q.hot > .5 ? '#ff7a2e' : q.tone < .5 ? '#ffd79a' : q.tone < .8 ? '#ffe6bd' : '#f8c27a'; g.fill(); g.globalAlpha = 1;
    if (q.hot > .05 && up > 0) { const R = unit * 2.6 * (1 + .12 * Math.sin(t * 4)), m = [q.sx, (a[1] + c[1]) / 2], glow = g.createRadialGradient(...m, 0, ...m, R); glow.addColorStop(0, '#ff6a1e80'); glow.addColorStop(.28, '#ff6a1e38'); glow.addColorStop(.6, '#ff6a1e0f'); glow.addColorStop(1, '#ff7a2e00'); g.globalAlpha = q.hot; g.globalCompositeOperation = 'lighter'; g.fillStyle = glow; g.fillRect(m[0] - R, m[1] - R, R * 2, R * 2); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  }
  function lobby(b, a) { const z = b.z[1], glass = '#ffe2b0'; for (let i = 0; i < 6; i++) { const x0 = -2.4 + i * .82, mid = i === 2 || i === 3; if (mid) continue; g.globalAlpha = a * .5 * dim; g.fillStyle = glass; quad(P(x0, .08, z), P(x0 + .7, .08, z), P(x0 + .7, .86, z), P(x0, .86, z)); g.fill(); } g.globalAlpha = a; g.fillStyle = '#fff1d6'; quad(P(-.62, 0, z), P(.62, 0, z), P(.62, .92, z), P(-.62, .92, z)); g.fill(); const slide = flying ? .56 * both((t - flying.from) / .5) : 0; for (const m of [-1, 1]) { g.fillStyle = '#ffd99b'; g.globalAlpha = a * .75; quad(P(m * slide, 0, z), P(m * .62, 0, z), P(m * .62, .92, z), P(m * slide, .92, z)); g.fill(); g.globalAlpha = a; g.strokeStyle = '#0f3a31'; g.lineWidth = 1; line(P(m * slide, 0, z), P(m * slide, .92, z)); } g.fillStyle = '#f26a21'; quad(P(-1, .98, z), P(1, .98, z), P(1, 1.06, z), P(-1, 1.06, z)); g.fill(); g.globalAlpha = 1; }
  function walker(q) { const a = P(q.x, 0, q.z); if (a[2] < 1.5) return; const k = f / a[2] * q.s, x = a[0], y = a[1], w = Math.sin(t * 6.5 + q.p) * .16; g.strokeStyle = g.fillStyle = '#061c17'; g.lineCap = 'round'; g.lineWidth = k * .1; line([x, y - k * .45], [x - k * w, y]); line([x, y - k * .45], [x + k * w, y]); g.lineWidth = k * .24; line([x, y - k * .74], [x, y - k * .5]); g.beginPath(); g.arc(x, y - k * .94, k * .1, 0, 7); g.fill(); }
  function tree([x, z, s], i) { const a = P(x, 0, z); if (a[2] < 1.5) return; const k = f / a[2] * s * soft((t - .9 - i * .12) / .9), sway = Math.sin(t * .7 + i) * k * .012; g.strokeStyle = '#8fc0ae'; g.lineWidth = 1; g.globalAlpha = .55; line(a, [a[0] + sway, a[1] - k * .62]); g.fillStyle = '#1d5a4b'; g.globalAlpha = .5; g.beginPath(); g.arc(a[0] + sway, a[1] - k * .72, k * .36, 0, 7); g.fill(); g.globalAlpha = .6; g.stroke(); g.globalAlpha = 1; }

  function draw() {
    const go = flying ? both((t - flying.from) / .95) : 0, base = 25; mx += (tx - mx) * .05; my += (ty - my) * .05;
    yaw = mix(.5 + (still ? 0 : Math.sin(t * .16) * .05) + mx * .13, 0, soft(go * 1.6)); co = Math.cos(yaw); si = Math.sin(yaw); dist = 2.7 + 22.3 * (.2 / 22.3) ** go; eye = mix(2.6 + my * .5, .55, go); f = unit * base; wx = dist * si; wz = dist * co; camX = 0; const kx = cx, ky = hy; cx = mix(kx, W / 2, go); hy = mix(ky, H * .55, go);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; const sky = g.createLinearGradient(0, 0, 0, hy); sky.addColorStop(0, '#071f1a'); sky.addColorStop(.6, '#0f3a31'); sky.addColorStop(1, '#25695a'); g.fillStyle = sky; g.fillRect(0, 0, W, hy + 1); const floor = g.createLinearGradient(0, hy, 0, H); floor.addColorStop(0, '#1b5447'); floor.addColorStop(.2, '#103c32'); floor.addColorStop(1, '#0a2821'); g.fillStyle = floor; g.fillRect(0, hy, W, H - hy);
    for (const [k, c] of [[0, '#1f5d4f'], [1, '#184d41']]) { g.fillStyle = c; g.globalAlpha = 1; for (const [x, w, y] of city[k]) g.fillRect((x * 1.2 - .1) * W - mx * (6 + k * 8), hy - y * unit * (1.2 - k * .3) * soft((t - k * .15) / 1.4), w * W, y * unit + 2); } // the town behind
    g.fillStyle = '#d6ece4'; for (const [x, y, s] of stars) { g.globalAlpha = (.12 + s * .4) * (still ? 1 : .7 + .3 * Math.sin(t * (.5 + s) + s * 9)) * (1 - go); g.fillRect((x * W - mx * 8 * s + W) % W, y * hy, 1 + s, 1 + s); }
    const p = still ? 9 : t; g.strokeStyle = '#8fc0ae'; g.lineWidth = 1; const far = soft(p / 1.1); for (let i = -10; i <= 10; i++) { g.globalAlpha = .13 * far; line(P(i * 3, 0, 2.7), P(i * 3, 0, mix(2.7, 17, far))); } for (let i = 0; i < 6; i++) { const z = 2.7 + i * 2.6; g.globalAlpha = .13 * far; line(P(-34 * far, 0, z), P(34 * far, 0, z)); } g.globalAlpha = 1;
    if (slow < 40) for (const q of panes) if (!q.b.far && seen(q.b, q.face)) pane(q, q.face, -1);
    const spill = clamp(p - 1.8) * .34; if (spill > 0) { const a = P(0, 0, 2.7), z = P(0, 0, 9), l = g.createLinearGradient(a[0], a[1], z[0], z[1]); l.addColorStop(0, '#ffe2b0'); l.addColorStop(1, '#ffe2b000'); g.globalAlpha = spill; g.fillStyle = l; quad(P(-.62, 0, 2.7), P(.62, 0, 2.7), P(2.1, 0, 9), P(-2.1, 0, 9)); g.fill(); g.globalAlpha = 1; }
    const order = wx > 2.7 ? [0, 1, 3, 2] : [0, 1, 2, 3]; for (const k of order) box(BOXES[k], (p - k * .12) / 1.3, (p - .9 - k * .1) / 1);
    trees.forEach(tree); if (p > 1.6) { g.globalAlpha = 1; people.forEach(walker); }
    if (go > .82) { g.globalAlpha = soft((go - .82) / .15); g.fillStyle = '#e6ecea'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    cx = kx; hy = ky; tell(go);
  }
  function tell(go) { // the note on one window: came in, waits, done
    if (story) { const q = story.pane, x = clamp(q.sx, 112, edge() - 112); note.style.transform = `translate(${x.toFixed(1)}px,${(q.sy - 12).toFixed(1)}px)`; } note.classList.toggle('show', !!story?.say && !go && dimTo === 1);
  }
  function live(dt) {
    dim += (dimTo - dim) * Math.min(1, dt * 9); for (const q of panes) { const want = t < q.at ? 0 : q.call ? q.call : q.base; q.now += (want - q.now) * Math.min(1, dt * 7); q.hot += ((q.wait ? 1 : 0) - q.hot) * Math.min(1, dt * 7); if ((q.turn -= dt) < 0) { q.turn = 14 + Math.random() * 50; if (t > 4 && !q.call && !q.wait) q.base = q.base ? 0 : .55 + Math.random() * .45; } }
    for (const q of people) { q.x += q.v * dt; if (Math.abs(q.x) > 13) q.v *= -1; }
    if (!story && t > next) { const say = canvas.parentElement.querySelector('.gate-say').getBoundingClientRect(), l = panes.filter((q) => (q.b.main || q.b.cols[0] === 5) && q.face === 'front' && q.r > 2 && q.r < q.b.rows - 2 && q.sy > H * .16 && q.sx < edge() - 125 && q.sx > 112 && (q.sx - 115 > say.right || q.sy - 56 > say.bottom)); if (l.length) story = { pane: l[Math.floor(Math.random() * l.length)], words: STORIES[turn++ % STORIES.length], from: t, step: -1, say: true }; else next = t + 1; }
    if (story) { const s = t - story.from, step = s < 1.7 ? 0 : s < 4 ? 1 : 2; if (step !== story.step) { story.step = step; text.textContent = story.words[step]; note.dataset.step = step; } story.pane.wait = step < 2; if (step === 2) story.pane.call = 1; if (s > 5.9) story.say = false; if (s > 6.4) { story.pane.call = 0; story.pane.base = 1; story = null; next = t + 1.1; } }
  }
  function frame(now) {
    if (stopped || !canvas.isConnected) return end(); requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || .016); if (now - last > 34 && last && now - last < 300) { if (++slow === 41) size(); } last = now; if (paused && !flying) return; t += dt; live(dt); draw();
  }
  const move = (e) => { if (e.pointerType === 'touch') return; tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; const r = canvas.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; }, out = () => { tx = ty = 0; px = py = -999; };
  function end() { stopped = true; removeEventListener('resize', size); removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', out); }
  addEventListener('resize', size); if (still) { t = 9; for (const q of panes) q.now = q.base; } else { addEventListener('pointermove', move); document.documentElement.addEventListener('pointerleave', out); } size(); if (!still) requestAnimationFrame(frame);
  return {
    still,
    type(n) { if (still) return; while (typed.length < n && typed.length < 60) { const l = panes.filter((q) => !q.call && !q.wait && !q.b.far && q.base < .3 && seen(q.b, q.face)); if (!l.length) break; const q = l[Math.floor(Math.random() * l.length)]; q.call = 1; typed.push(q); } while (typed.length > n) typed.pop().call = 0; },
    wrong() { flying = null; if (still) return; dimTo = .08; setTimeout(() => { dimTo = .7; }, 260); setTimeout(() => { dimTo = .1; }, 400); setTimeout(() => { dimTo = 1; }, 760); },
    enter() { if (still) return Promise.resolve(); flying = { from: t }; for (const q of panes) q.base = .75 + q.tone * .25; return new Promise((r) => setTimeout(r, 1000)); },
    pause(v) { paused = v; }, end };
}
