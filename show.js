// The public copy has no server. This file answers the app from recorded answers of the practice copy.
// What a visitor does stays in the visitor's own browser tab and is gone when the tab closes.
const real = window.fetch.bind(window), ready = real('data.json').then((r) => r.json()), KEY = 'showcase', copy = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
let kept = { me: null, log: [] }; try { kept = JSON.parse(sessionStorage.getItem(KEY)) ?? kept; } catch { /* a new visit */ }
const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* then only until the page is loaded again */ } };
let D = null, now = null;

const change = (v, d) => {
  if ('s' in d) return copy(d.s);
  if (d.o) { const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {}; for (const [k, x] of Object.entries(d.o)) { if (x.x) delete o[k]; else o[k] = change(o[k], x); } return o; }
  if (d.l) {
    const gone = new Set(d.l.gone), l = (Array.isArray(v) ? v : []).filter((x) => !gone.has(x.id));
    for (const p of d.l.put) { const i = l.findIndex((x) => x.id === p.id); if (p.d) { if (i >= 0) l[i] = change(l[i], p.d); } else if (i < 0) l.splice(p.after === null ? 0 : l.findIndex((x) => x.id === p.after) + 1 || l.length, 0, copy(p.v)); }
    return l;
  }
  return v;
};
const box = (s) => s.messages ?? s.chat.messages;
const step = (e) => {
  if (e.key) { for (const [p, d] of Object.entries(D.done[e.key].d)) now[p] = change(now[p], d); return; }
  if (e.read) { for (const m of box(now[e.me])) if (m.from_id === e.read && m.person_id === e.me) m.seen = 1; return; }
  if (e.to) { const name = (id) => now[D.owner].people.find((p) => p.id === id)?.name; for (const p of [e.me, e.to]) if (now[p]) box(now[p]).unshift({ id: e.id, day: now[p].today, person_id: e.to, subject: `Message from ${name(e.me)}`, text: e.text, status: 'sent', way: 'teams', tries: 1, next_try: 0, error: null, sent_at: e.at, from_id: e.me, seen: 0, name: name(e.to), writer: name(e.me) }); }
};
const build = () => { now = copy(D.base); for (const e of kept.log) step(e); };
const add = (e) => { kept.log.push(e); step(e); keep(); };

async function answer(path, body) {
  if (!D) { D = await ready; build(); }
  const ok = (x = { ok: true }) => [200, x], no = (error, code = 400) => [code, { error }], me = kept.me;
  if (path === 'start') return ok({ ...D.start });
  if (path === 'enter') { if (!now[body.id]) return no('This person is not here.'); kept.me = Number(body.id); keep(); return ok(); }
  if (path === 'fresh') { kept.log = []; build(); keep(); return ok(); }
  if (path === 'logout') { kept.me = null; keep(); return ok(); }
  if (path === 'login') return no('This is the practice copy. Choose a person instead of typing.');
  if (!me) return no('Please sign in.', 401);
  if (path === 'state') return ok(copy(now[me]));
  if (body === undefined) return D.answers[path] ? ok(copy(D.answers[path])) : no('This is not in the public copy.');
  if (path === 'messages') { const text = String(body.text ?? '').trim().slice(0, 2000); if (!text) return no('Write something first.'); add({ me, to: Number(body.to), text, at: new Date().toISOString(), id: 100000 + kept.log.length }); return ok(); }
  const read = /^messages\/(\d+)\/read$/.exec(path); if (read) { add({ me, read: Number(read[1]) }); return ok(); }
  if (/^tasks\/\d+\/done$/.test(path) && !body.done) { const i = kept.log.findLastIndex((e) => e.key === `${path}|true`); if (i < 0) return no('Not possible.'); kept.log.splice(i, 1); build(); keep(); return ok(); }
  const key = `${path}|${body.decision ?? body.say ?? body.approve ?? body.done ?? ''}`; if (D.done[key]) { if (kept.log.some((e) => e.key === key)) return ok(); add({ key }); return ok(copy(D.done[key].r)); }
  return no('This button works in the real app. The public copy only shows it, so nothing was saved.');
}
window.fetch = async (url, o = {}) => {
  const u = String(url); if (!u.startsWith('/api/')) return real(url, o);
  let body; if (o.method === 'POST') { try { body = JSON.parse(o.body); } catch { body = {}; } }
  let r; try { r = await answer(u.slice(5).split('?')[0], body); } catch (e) { console.error(e); r = [500, { error: 'Something went wrong. Please load the page again.' }]; }
  return new Response(JSON.stringify(r[1]), { status: r[0], headers: { 'content-type': 'application/json' } });
};
// Papers are files here
addEventListener('click', (e) => { const a = e.target.closest?.('a[href^="/api/"]'); if (!a) return; e.preventDefault(); const f = D?.files[a.getAttribute('href').slice(5)]; if (f) open(f, '_blank', 'noopener'); else alert('This paper is not in the public copy.'); }, true);
