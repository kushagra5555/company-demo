// The company pass on the sign-in page. It hangs on a band and swings. A square on it shows the initials of the person who signs in,
// and a short hint when somebody stops in the middle. It only decorates the form: signing in works the same without it.
import { h, calm } from './ui.js';

export function buddy(text) {
  const sign = h('b.buddy-sign', {}, text), bubble = h('p.buddy-say'), el = h('div.buddy', { 'aria-hidden': 'true' }, bubble, sign); let mode = 'free';
  const set = (m) => { if (mode === m) return; el.classList.remove(mode); mode = m; el.classList.add(m); }, think = (on) => el.classList.toggle('think', on), say = (t) => { bubble.textContent = t || bubble.textContent; bubble.classList.toggle('show', !!t); if (!t) think(false); };
  return { el, set, say, think, name: (t) => { if (sign.textContent !== t) sign.textContent = t; } };
}

// Makes a card hang: it follows the pointer a little and swings when something pushes it.
export function hang(card) {
  if (calm()) return { push() {}, end() {} };
  let a = 0, v = 0, tx = 0, ty = 0, x = 0, y = 0, run = 0, last = 0, px = null;
  const tick = (now) => { const dt = Math.min(.033, (now - last) / 1000 || .016); last = now; v += (-a * 46 - v * 3.4) * dt; a += v * dt; x += (tx - x) * Math.min(1, dt * 7); y += (ty - y) * Math.min(1, dt * 7);
    card.style.transform = `perspective(1200px) rotateZ(${a.toFixed(3)}deg) rotateX(${x.toFixed(3)}deg) rotateY(${y.toFixed(3)}deg)`; card.style.setProperty('--gloss', `${(50 + y * 11).toFixed(1)}%`);
    if (!card.isConnected) { run = 0; return end(); } if (Math.abs(a) + Math.abs(v) + Math.abs(tx - x) + Math.abs(ty - y) < .01) { run = 0; if (!tx && !ty) card.style.transform = ''; return; } run = requestAnimationFrame(tick); };
  const go = () => { if (!run) { last = performance.now(); run = requestAnimationFrame(tick); } };
  const move = (e) => { if (e.pointerType === 'touch' || innerWidth <= 980) return; const over = card.contains(e.target), r = card.getBoundingClientRect(); tx = over ? 0 : -((e.clientY - r.top - r.height / 2) / innerHeight) * 5; ty = over ? 0 : ((e.clientX - r.left - r.width / 2) / innerWidth) * 7; if (px !== null && !over) v += Math.max(-.5, Math.min(.5, (e.clientX - px) * .006)); px = e.clientX; go(); };
  const end = () => removeEventListener('pointermove', move); addEventListener('pointermove', move, { passive: true });
  return { push(n) { if (innerWidth <= 980) return; v += n; go(); }, end() { end(); cancelAnimationFrame(run); run = 0; card.style.transform = ''; } };
}
