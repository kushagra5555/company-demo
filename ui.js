// Small building blocks. Elements are always made from text, so nothing a person types can run as code.
export function h(tag, props = {}, ...kids) {
  const [t, ...cls] = tag.split('.'), el = document.createElement(t || 'div');
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (['value', 'checked', 'disabled'].includes(k)) el[k] = v;
    else if (k === 'css') for (const [a, b] of Object.entries(v)) el.style.setProperty(a, b);
    else if (k === 'class') el.className += ' ' + v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter((k) => k !== null && k !== undefined && k !== false && k !== ''));
  return el;
}
export function s(tag, props = {}, ...kids) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(props)) k.startsWith('on') ? el.addEventListener(k.slice(2), v) : el.setAttribute(k, v);
  el.append(...kids.flat().filter(Boolean)); return el;
}
const ICONS = {
  paper: 'M5 3h7l3 3v11H5zM12 3v3h3M7.5 9.5h5M7.5 12h5M7.5 14.5h3',
  send: 'M3 9.5L17 4l-4.5 13-3-5.500zM9.500 11.500L17 4',
  today: 'M3 10h3M8.5 10h3M14 10h3M4.5 10a1 1 0 1 0 0 .1M10 13.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', play: 'M6 4.5v11l9-5.5z', pause: 'M7 5v10M13 5v10', chat: 'M4 5h12v8H9l-3 3v-3H4z',
  approve: 'M3 11l3-7h8l3 7v5H3zM3 11h4l1 2h4l1-2h4', week: 'M3 5h14v12H3zM3 9h14M7 3v4M13 3v4', month: 'M3 17h14M5 14V9M10 14V5M15 14v-3', board: 'M3 5h4M9 5h2M13 5h4M3 10h4M9 10h2M13 10h4M3 15h4M9 15h2M13 15h4',
  flow: 'M3 4h5v4H3zM12 4h5v4h-5zM12 13h5v4h-5zM8 6h4M14.500 8v5',
  lock: 'M5 9h10v8H5zM7 9V6.500a3 3 0 0 1 6 0V9M10 12v2',
  home: 'M3 9.500L10 3.500l7 6M5 8v8.500h10V8M8.500 16.500v-4.500h3v4.500', screen: 'M3 4h14v9.500H3zM7 17h6M10 13.500V17',
  people: 'M7 9.5a2.8 2.8 0 1 0 0-5.600 2.800 2.800 0 0 0 0 5.600zM2.500 16c0-2.600 2-4.300 4.500-4.300s4.500 1.700 4.500 4.300M13 9.300a2.400 2.400 0 1 0-.6-4.700M14 11.800c2 .2 3.500 1.700 3.500 4',
  history: 'M10 5v5l3 2M4 10a6 6 0 1 0 2-4.5M4 3v3h3', search: 'M9 15A6 6 0 1 0 9 3a6 6 0 0 0 0 12zM13.5 13.5L17 17', plus: 'M10 4v12M4 10h12', work: 'M4 6l1.5 1.5L8 5M4 13l1.5 1.5L8 12M11 6.5h6M11 13.5h6', bill: 'M5 3h10v14l-2.5-1.5L10 17l-2.5-1.5L5 17zM8 7h4M8 10h4',
  money: 'M3 6h14v9H3zM10 12.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', close: 'M5 5l10 10M15 5L5 15', good: 'M4.5 10.5l3.5 3.5 7.5-8', warn: 'M10 5v6M10 14.5v.1', bad: 'M6 6l8 8M14 6l-8 8', right: 'M8 5l5 5-5 5', link: 'M4 10h12M11 5l5 5-5 5', bell: 'M5 14V9a5 5 0 0 1 10 0v5l1 1H4zM8.5 17h3', more: 'M5 10h.1M10 10h.1M15 10h.1', copy: 'M7 7h9v10H7zM4 13V3h9', spark: 'M10 3l1.8 5.2L17 10l-5.2 1.8L10 17l-1.8-5.2L3 10l5.2-1.8z',
};
export const icon = (name, size = 20) => s('svg', { viewBox: '0 0 20 20', width: size, height: size, class: 'icon', 'aria-hidden': 'true' }, s('path', { d: ICONS[name], fill: 'none', stroke: 'currentColor', 'stroke-width': name === 'more' ? 2.6 : 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));

export const money = (m, c = 'INR') => new Intl.NumberFormat(c === 'INR' ? 'en-IN' : 'en-GB', { style: 'currency', currency: c || 'INR', currencyDisplay: 'narrowSymbol', minimumFractionDigits: m % 100 ? 2 : 0, maximumFractionDigits: m % 100 ? 2 : 0 }).format(m / 100);
export const short = (m) => { const r = m / 100; return Math.abs(r) >= 1e7 ? `₹${+(r / 1e7).toFixed(2)} crore` : Math.abs(r) >= 1e5 ? `₹${+(r / 1e5).toFixed(1)} lakh` : money(m); };
export const date = (d, opt = { day: 'numeric', month: 'short' }) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { ...opt, timeZone: 'UTC' });
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';

// One soft highlight that follows the mouse from row to row, instead of each row blinking on and off.
export function glide(box, sel) {
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches) return box;
  const g = h('span.glider', { 'aria-hidden': 'true' }); box.classList.add('gliding'); box.prepend(g); let on = null;
  box.addEventListener('pointerover', (e) => {
    const t = e.target.closest(sel); if (!t || !box.contains(t) || t === on) return; const a = box.getBoundingClientRect(), b = t.getBoundingClientRect(), first = !on; on = t;
    if (first) g.style.transition = 'opacity 140ms ease'; g.style.transform = `translate(${b.left - a.left + box.scrollLeft}px,${b.top - a.top + box.scrollTop}px)`; g.style.width = `${b.width}px`; g.style.height = `${b.height}px`; if (first) { void g.offsetWidth; g.style.transition = ''; } g.style.opacity = 1;
  });
  box.addEventListener('pointerleave', () => { on = null; g.style.opacity = 0; });
  return box;
}
// A number or date that changed rolls to its new value.
export function roll(el, text) {
  const old = el.textContent; if (old === String(text)) return; el.textContent = text; if (!old || calm()) return;
  el.animate([{ transform: 'translateY(55%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: OUT });
}
// Approved, with a few seconds to change your mind. Nothing is sent until the time is over.
export function hold(text, ms, undo) {
  const box = toastBox(), t = h('div.toast.hold', {}, icon('good', 18), h('span', {}, text), h('button.undo', { onclick: () => { undo(); end(); } }, 'Undo')); t.style.setProperty('--hold', `${ms}ms`);
  const end = () => { t.classList.add('leaving'); setTimeout(() => t.remove(), 220); }; box.append(t); return end;
}

// Shown again each time, so a message is also on top of an open form.
function toastBox() { const box = document.getElementById('toasts'); if (box.showPopover) { box.popover = 'manual'; if (box.matches(':popover-open')) box.hidePopover(); box.showPopover(); } return box; }
export function toast(text, bad = false) {
  const box = toastBox(), t = h('div.toast', { class: bad ? 'bad' : '' }, icon(bad ? 'warn' : 'good', 18), text);
  const plain = box.querySelectorAll('.toast:not(.hold)'); if (plain.length > 1) plain[0].remove();
  box.append(t); setTimeout(() => { t.classList.add('leaving'); setTimeout(() => t.remove(), 220); }, bad ? 7000 : 3600);
}

// The five whiteboard steps. Green is done, orange is the owner's turn.
export function track(steps, stage, { you = true, finished = false, rejected = false } = {}) {
  const el = h('ol.track', { class: (finished ? 'finished ' : '') + (rejected ? 'rejected' : '') }, h('span.line', { 'aria-hidden': 'true' }, h('i')),
    steps.map((t, i) => h('li', { class: (finished || i < stage ? 'past' : i === stage ? 'now' : 'next') + (i === 3 && you ? ' you' : ''), 'aria-current': i === stage && !finished ? 'step' : null }, h('span.node', {}, icon(rejected && i === 3 ? 'bad' : 'good', 14)), h('span.step', {}, t))));
  el.style.setProperty('--at', finished ? 1 : stage / 4);
  return el;
}
export const miniTrack = (cols, you) => h('span.mini', { 'aria-hidden': 'true' }, cols.map((c, i) => h('i', { class: (c.some((x) => x.state !== 'soon') ? 'on' : '') + (i === 3 && you ? ' you' : '') + (c.some((x) => x.state === 'pending') ? ' hot' : '') })));

export const checks = (list, plain) => h('ul.checks', {}, list.map((p) => h('li', { class: p.level }, h('span.mark', {}, icon(p.level, 12)), h('span', {}, plain || p.level === 'good' ? null : h('b', {}, p.level === 'bad' ? 'Problem. ' : 'Check. '), p.text))));

export function sheet(build, { kind = 'side', label = '' } = {}) {
  return new Promise((done) => {
    const d = h('dialog', { class: kind, 'aria-label': label }); let result = null;
    const end = (v = null) => { if (d.classList.contains('leaving')) return; result = v; d.classList.add('leaving'); setTimeout(() => d.close(), calm() ? 0 : 180); };
    d.addEventListener('cancel', (e) => { e.preventDefault(); end(); });
    d.addEventListener('mousedown', (e) => { if (e.target === d && !d.querySelector('form.edited')) end(); });
    d.addEventListener('input', (e) => e.target.closest('form')?.classList.add('edited'));
    d.addEventListener('close', () => { d.remove(); done(result); });
    d.append(build(end, d)); document.body.append(d); d.showModal();
  });
}
export const ask = (title, text, yes) => sheet((end) => h('form.stack', { onsubmit: (e) => { e.preventDefault(); end(true); } }, h('h2', {}, title), h('p', {}, text), h('div.buttons', {}, h('button.btn.dark', {}, yes), h('button.btn', { type: 'button', onclick: () => end() }, 'Go back'))), { kind: 'box', label: title });
export const askText = (title, label, yes, min = 3) => sheet((end) => h('form.stack', { onsubmit: (e) => { e.preventDefault(); end(new FormData(e.target).get('t').trim()); } }, h('h2', {}, title), h('label.field', {}, label, h('textarea', { name: 't', required: true, minlength: min, maxlength: 500, rows: 3 })), h('div.buttons', {}, h('button.btn.dark', {}, yes), h('button.btn', { type: 'button', onclick: () => end() }, 'Go back'))), { kind: 'box', label: title });

export function input(f, ctx, value) {
  const base = { name: f.key, required: !f.optional }, v = value ?? f.value ?? '';
  const pick = (opts) => { const el = h('select', base, h('option', { value: '' }, 'Choose'), opts.map(([a, b]) => h('option', { value: a }, b))); el.value = String(v); return el; };
  const el = f.type === 'select' ? pick(f.options.map((o) => Array.isArray(o) ? o : [o, o])) : f.type === 'employee' ? pick(ctx.staff.map((p) => [p.id, `${p.name}, ${p.department}`])) : f.type === 'client' ? pick(ctx.clients.map((c) => [c.id, c.name]))
    : f.type === 'long' || f.type === 'code' ? h('textarea', { ...base, rows: f.type === 'code' ? 9 : 4, value: v, class: f.type, spellcheck: f.type === 'code' ? 'false' : null })
    : h('input', { ...base, type: f.type === 'date' ? 'date' : 'text', inputmode: f.type === 'money' ? 'decimal' : f.type === 'number' ? 'numeric' : null, maxlength: f.max && f.type !== 'number' ? f.max : 80, value: f.type === 'money' && typeof v === 'number' ? String(v / 100) : String(v), list: f.list });
  return h('label.field', { class: ['long', 'code'].includes(f.type) ? 'full' : '' }, f.label, el, f.hint && h('small', {}, f.hint));
}

// Bank balance over the next 30 days. One line, starting at zero, with the exact numbers on hover and in the list beside it.
export function cashChart(a) {
  const small = innerWidth < 620, W = small ? 360 : 620, H = small ? 220 : 232, L = small ? 44 : 52, R = 18, T = 26, B = 30, days = Math.round((Date.parse(a.to) - Date.parse(a.from)) / 864e5), top = Math.max(a.start, 1), low = Math.min(0, ...a.moves.map((m) => m.left));
  const x = (d) => L + (Date.parse(d) - Date.parse(a.from)) / 864e5 / days * (W - L - R), y = (v) => T + (top - v) / (top - low) * (H - T - B);
  const pts = [{ day: a.from, left: a.start, text: 'Today' }]; for (const m of a.moves) { const last = pts.at(-1); if (last.day === m.day) { last.left = m.left; last.list = [...(last.list ?? []), m]; } else pts.push({ day: m.day, left: m.left, list: [m] }); }
  let path = `M${x(a.from)} ${y(a.start)}`; for (const p of pts) path += `H${x(p.day)}V${y(p.left)}`; path += `H${W - R}`;
  const step = 10 ** Math.floor(Math.log10(top / 100)) * 100, size = top / step > 5 ? step * 2 : top / step > 2 ? step : step / 2, grid = []; for (let v = 0; v <= top; v += size) grid.push(v);
  const cross = s('line', { y1: T, y2: H - B, class: 'cross' }), dot = s('circle', { r: 5, class: 'dot' }), tip = h('div.tip', { hidden: true });
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Bank balance goes from ${money(a.start)} to ${money(pts.at(-1).left)} in 30 days` },
    grid.map((v) => [s('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: v ? 'grid' : 'base' }), Object.assign(s('text', { x: L - 10, y: y(v) + 4, 'text-anchor': 'end' }), { textContent: v ? short(v).replace(' lakh', 'L').replace(' crore', 'Cr') : '₹0' })]).flat(),
    [0, 10, 20, 30].map((n) => { const d = new Date(Date.parse(a.from) + n * 864e5).toISOString().slice(0, 10); return Object.assign(s('text', { x: x(d), y: H - 8, 'text-anchor': n === 0 ? 'start' : n === 30 ? 'end' : 'middle' }), { textContent: n ? date(d) : 'Today' }); }),
    s('path', { d: `${path}V${y(low)}H${L}Z`, class: 'area' }), s('path', { d: path, class: 'curve', pathLength: 1 }), cross, dot);
  const box = h('div.chart', {}, svg, tip);
  const hide = () => { tip.hidden = true; box.classList.remove('live'); };
  svg.addEventListener('pointerleave', hide);
  svg.addEventListener('pointermove', (e) => { const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * W, near = pts.reduce((q, p) => Math.abs(x(p.day) - px) < Math.abs(x(q.day) - px) ? p : q); cross.setAttribute('x1', x(near.day)); cross.setAttribute('x2', x(near.day)); dot.setAttribute('cx', x(near.day)); dot.setAttribute('cy', y(near.left));
    tip.replaceChildren(h('b', {}, money(near.left)), h('span', {}, near.day === a.from ? 'Today' : date(near.day, { weekday: 'short', day: 'numeric', month: 'short' })), ...(near.list ?? []).map((m) => h('span', {}, `${m.text}, ${money(m.amount)}`))); tip.hidden = false; box.classList.add('live');
    const at = x(near.day) / W * r.width; tip.style.left = `${Math.min(Math.max(at, 110), r.width - 110)}px`; tip.style.top = `${y(near.left) / H * r.height}px`; tip.classList.toggle('below', y(near.left) < 110); });
  return box;
}
