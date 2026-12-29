/* Arcane Wilds site: language, counters, filters, moving pictures, table, voices. Loaded in <head> so the language is right before the first paint. */
const root = document.documentElement, store = { get: k => { try { return localStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch { } } };
function speak(l) {
  root.dataset.lang = root.lang = l;
  document.querySelectorAll('[data-en]').forEach(x => { if (x.placeholder !== undefined && x.tagName === 'INPUT') x.placeholder = x.dataset[l]; else x.textContent = x.dataset[l] });
}
speak(store.get('aw-lang') || 'en');                                      // English unless the visitor chose Thai with the button

/* counters: https://abacus.jasoncameron.dev (free, no account). A local preview only reads and never counts. */
const API = 'https://abacus.jasoncameron.dev', SPACE = 'arcanewilds-project', live = location.protocol === 'https:';
const ask = (what, key) => fetch(`${API}/${what}/${SPACE}/${key}`, { keepalive: true, referrerPolicy: 'no-referrer' }).then(r => r.ok ? r.json() : r.status === 404 ? { value: 0 } : Promise.reject());
function show(key, n) {
  document.querySelectorAll(`[data-count=${key}]`).forEach(x => { x.textContent = n.toLocaleString('en-US'); x.closest('.counts').hidden = false });
}
async function count() {
  const day = new Date().toISOString().slice(0, 10), fresh = live && store.get('aw-visit') !== day;          // one visit per browser and day
  const [v, d] = await Promise.all([ask(fresh ? 'hit' : 'get', 'visits'), ask('get', 'downloads')]);
  if (fresh) store.set('aw-visit', day);
  show('visits', v.value); show('downloads', d.value);
}

addEventListener('DOMContentLoaded', () => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  speak(root.dataset.lang);
  $('.lang').onclick = () => { const l = root.dataset.lang === 'en' ? 'th' : 'en'; store.set('aw-lang', l); speak(l) };
  count().catch(() => { });
  $$('[data-dl]').forEach(a => a.addEventListener('click', () => {
    if (!live || store.get('aw-dl') === a.dataset.dl) return;                                                // one download per browser and version
    store.set('aw-dl', a.dataset.dl); ask('hit', 'downloads').then(r => show('downloads', r.value)).catch(() => { });
  }));

  /* front page: find a dragon */
  const cards = $$('.band .cards li');
  if (cards.length) {
    const q = $('#q'), sel = { el: $('#el'), temper: $('#temper') }, tiers = $$('.find .tb button'), reset = $('.reset'); let tier = '';
    const paint = () => {
      const text = q.value.trim().toLowerCase(); let n = 0;
      cards.forEach(c => { c.hidden = !!(text && !c.dataset.name.includes(text) || tier && c.dataset.tier !== tier || sel.el.value && c.dataset.el !== sel.el.value || sel.temper.value && c.dataset.temper !== sel.temper.value); if (!c.hidden) n++ });
      const on = !!(text || tier || sel.el.value || sel.temper.value);
      document.body.classList.toggle('filtered', on);
      $$('.band').forEach(b => { b.hidden = ![...b.querySelectorAll('.cards li')].some(c => !c.hidden); $(`.jump .${b.id}`).toggleAttribute('data-off', b.hidden) });
      tiers.forEach(b => b.setAttribute('aria-pressed', b.dataset.tier === tier)); $('.none').hidden = n > 0; reset.hidden = !on;
    };
    q.oninput = paint; sel.el.onchange = sel.temper.onchange = paint;
    tiers.forEach(b => b.onclick = () => { tier = tier === b.dataset.tier ? '' : b.dataset.tier; paint() });
    reset.onclick = () => { q.value = sel.el.value = sel.temper.value = tier = ''; paint(); q.focus() };
    paint();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    cards.forEach(c => {
      const m = c.querySelector('.moving'), on = () => { if (still) return; m.onload = () => c.classList.add('play'); if (!m.src) m.src = m.dataset.src; else if (m.complete) c.classList.add('play') }, off = () => { m.onload = null; c.classList.remove('play') };
      c.addEventListener('mouseenter', on); c.addEventListener('mouseleave', off); c.addEventListener('focusin', on); c.addEventListener('focusout', off);
    });
  }

  /* compare: sort by a heading */
  const tb = $('#cmp tbody');
  if (tb) {
    const rows = [...tb.rows], ths = $$('#cmp thead th'); let last = -1, dir = 1;
    ths.forEach((th, i) => th.firstChild.onclick = () => {
      dir = i === last ? -dir : i >= 4 && i <= 7 ? -1 : 1; last = i; ths.forEach(x => x.removeAttribute('aria-sort')); th.setAttribute('aria-sort', dir > 0 ? 'ascending' : 'descending');
      const v = r => r.cells[i].dataset.v ?? r.cells[i].innerText.trim(); rows.sort((a, b) => { const x = v(a), y = v(b); return dir * (isNaN(x) || isNaN(y) ? x.localeCompare(y) : x - y) }).forEach(r => tb.append(r));
    });
  }

  /* dragon page: animations and voices */
  const img = $('.stage .anim'), tabs = $$('.tabs button');
  tabs.forEach((b, i) => {
    b.onclick = () => { tabs.forEach(x => { x.setAttribute('aria-selected', x === b); x.tabIndex = x === b ? 0 : -1 }); img.src = b.dataset.src }; b.tabIndex = i ? -1 : 0;
    b.onkeydown = ev => { const k = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (k) { const n = tabs[(i + k + tabs.length) % tabs.length]; n.focus(); n.click() } };
  });
  const au = new Audio(); let on = null; const off = () => { if (on) on.setAttribute('aria-pressed', false); on = null }; au.onended = au.onerror = off;
  $$('.voice button').forEach(b => b.onclick = () => { const same = on === b; au.pause(); off(); if (same) return; au.src = b.dataset.a; on = b; b.setAttribute('aria-pressed', true); au.play().catch(() => { if (on === b) off() }) });
});
