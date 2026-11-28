// Helm docs: search, theme, navigation. No dependencies; works from file://.
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.body.dataset.root || '';
  const DATA = window.HELM_DOCS || { entries: [], thesaurus: {} };
  const store = {
    get(k, d) { try { const v = localStorage.getItem('helm-docs:' + k); return v == null ? d : v; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('helm-docs:' + k, v); } catch {} },
  };

  // ---------------------------------------------------------------- theme
  const themeBtn = $('[data-theme-toggle]');
  const MODES = ['auto', 'light', 'dark'];
  const LABEL = { auto: 'Theme: follow system', light: 'Theme: light', dark: 'Theme: dark' };
  function applyTheme(mode) {
    if (mode === 'auto') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = mode;
    if (themeBtn) { themeBtn.dataset.mode = mode; themeBtn.setAttribute('aria-label', LABEL[mode]); themeBtn.title = LABEL[mode]; }
  }
  applyTheme(store.get('theme', 'auto'));
  themeBtn?.addEventListener('click', () => {
    const next = MODES[(MODES.indexOf(themeBtn.dataset.mode) + 1) % MODES.length];
    store.set('theme', next); applyTheme(next);
  });

  // ---------------------------------------------------------------- nav (small screens)
  $('[data-nav-toggle]')?.addEventListener('click', () => document.body.classList.toggle('nav-open'));
  document.addEventListener('click', e => {
    if (document.body.classList.contains('nav-open') && !e.target.closest('.side, [data-nav-toggle]')) document.body.classList.remove('nav-open');
  });
  // Keep the current page in view inside the sidebar only (scrollIntoView
  // would scroll the whole document too).
  const cur = $('.side a[aria-current="page"]'), sideIn = $('.side-in');
  if (cur && sideIn) {
    const r = cur.getBoundingClientRect(), s = sideIn.getBoundingClientRect();
    if (r.bottom > s.bottom - 40 || r.top < s.top) sideIn.scrollTop += r.top - s.top - s.height / 3;
  }

  // ---------------------------------------------------------------- copy
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
    const ta = Object.assign(document.createElement('textarea'), { value: text });
    ta.style.cssText = 'position:fixed;opacity:0'; document.body.append(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch {} ta.remove(); return ok;
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    if (await copyText(b.dataset.copy)) {
      b.classList.add('done'); const label = b.getAttribute('aria-label'); b.setAttribute('aria-label', 'Copied');
      setTimeout(() => { b.classList.remove('done'); b.setAttribute('aria-label', label); }, 1400);
    }
  });

  // ---------------------------------------------------------------- search
  const STOP = new Set('how do does i to the a an my in of for can is it on with me where what be this that and you your please there are am we its want wanna need'.split(' '));
  const SOFT = new Set('change changing set setting settings make get use using turn enable enabled switch put show add open find see go option options let way'.split(' '));
  const KEYWORDS = new Set(['shortcut', 'shortcuts', 'keyboard', 'hotkey', 'hotkeys', 'keybinding', 'keybind', 'key', 'keys']);
  const MODS = { cmd: '⌘', command: '⌘', '⌘': '⌘', shift: '⇧', '⇧': '⇧', option: '⌥', opt: '⌥', alt: '⌥', '⌥': '⌥', ctrl: '⌃', control: '⌃', '⌃': '⌃' };

  function stem(w) {
    if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
    if (w.length > 5 && /(ches|shes|sses|xes)$/.test(w)) return w.slice(0, -2);
    if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
    if (w.length > 6 && w.endsWith('ing')) return w.slice(0, -3);
    if (w.length > 5 && w.endsWith('ed')) return w.slice(0, -2);
    return w;
  }
  const words = s => (s || '').toLowerCase().replace(/[’']/g, '').replace(/([a-z])-([a-z])/g, '$1$2 $1 $2').split(/[^a-z0-9⌘⇧⌥⌃]+/).filter(Boolean);

  // Index once: each field becomes a list of stemmed words.
  const FIELDS = [['t', 12], ['y', 9], ['p', 7], ['m', 5], ['d', 3], ['s', 2.2], ['b', 1.1]];
  const KIND_W = { setting: 1, task: 1.08, feature: 1, shortcuts: 1, troubleshooting: 1, reference: .9, heading: .55, key: .86, pref: .6, section: .5 };
  const entries = DATA.entries.map(e => {
    const f = {};
    for (const [k] of FIELDS) f[k] = words(e[k]).map(stem);
    return { e, f, title: (e.t || '').toLowerCase(), syn: (e.y || '').toLowerCase(), raw: ((e.p || '') + ' ' + (e.t || '')).toLowerCase(), combos: (e.x || '').split(/\s+or\s+|\s*\/\s*/i).map(normCombo).filter(Boolean) };
  });

  function normCombo(k) {
    k = String(k || '').replace(/\s+/g, '').toUpperCase();
    if (!k) return '';
    const mods = [...'⌃⌥⇧⌘'].filter(m => k.includes(m)).join('');
    return mods + k.replace(/[⌘⇧⌥⌃]/g, '');
  }
  function edits(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i]; let best = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        best = Math.min(best, cur[j]);
      }
      if (best > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  function tokenScore(tok, list) {
    let best = 0;
    for (const w of list) {
      if (w === tok) return 1;
      if (tok.length >= 2 && w.startsWith(tok)) best = Math.max(best, tok.length >= 3 ? .82 : .6);
      else if (tok.length >= 4 && w.length >= 4 && w.includes(tok)) best = Math.max(best, .38);
      else if (tok.length >= 4 && best < .45) {
        const max = tok.length >= 8 ? 2 : 1;
        if (edits(tok, w, max) <= max) best = Math.max(best, .45);
      }
    }
    return best;
  }

  function parse(q) {
    const raw = q.trim().toLowerCase();
    const toks = words(raw);
    const required = [], soft = [];
    let keyIntent = false;
    for (const t of toks) {
      if (KEYWORDS.has(t)) { keyIntent = true; soft.push(stem(t)); continue; }
      if (STOP.has(t) || (t === 'helm' && toks.length > 1)) continue;
      if (SOFT.has(t) || t === 'off' || t === 'on') { soft.push(t); continue; }
      required.push(stem(t));
    }
    if (!required.length && soft.length) required.push(...soft.splice(0).filter(t => !KEYWORDS.has(t) || !keyIntent));
    if (!required.length && keyIntent) required.push('shortcut');
    // "cmd shift t", "⌘⇧T": a key combination.
    let combo = '';
    const parts = raw.split(/[\s+]+/).filter(Boolean);
    if (parts.some(p => MODS[p] || /[⌘⇧⌥⌃]/.test(p))) {
      combo = normCombo(parts.map(p => MODS[p] || p.toUpperCase()).join(''));
    }
    return { raw, required, soft, keyIntent, combo };
  }

  function search(q, limit = 12) {
    const P = parse(q);
    if (!P.raw) return [];
    const syn = DATA.thesaurus || {};
    const expand = t => (syn[t] || syn[t + 's'] || []).map(stem);
    const literal = /[._/:]/.test(P.raw) ? P.raw.replace(/\s+/g, '') : '';
    const out = [];
    for (const x of entries) {
      const e = x.e;
      let score = 0, missed = 0;
      for (const tok of P.required) {
        let best = 0;
        for (const [k, w] of FIELDS) {
          const s = tokenScore(tok, x.f[k]);
          if (s) best = Math.max(best, s * w);
        }
        for (const alt of expand(tok)) {
          for (const [k, w] of FIELDS) {
            if (k === 'b') continue;
            const s = tokenScore(alt, x.f[k]);
            if (s) best = Math.max(best, s * w * .62);
          }
        }
        if (best) score += best; else missed++;
      }
      for (const tok of P.soft) {
        for (const [k, w] of FIELDS) { if (k !== 'b' && x.f[k].includes(tok)) { score += w * .18; break; } }
      }
      if (literal && x.raw.includes(literal)) score += 40;
      if (P.combo && x.combos.includes(P.combo)) score += 60;
      if (!score) continue;
      if (missed) {
        if (P.required.length < 3 || missed > 1) { if (!(literal && x.raw.includes(literal)) && !(P.combo && x.combos.includes(P.combo))) continue; }
        score *= .5;
      }
      const phrase = P.required.join(' ');
      if (phrase.length > 2) {
        if (x.title === P.raw) score += 34;
        else if (x.title.startsWith(P.raw)) score += 18;
        else if (x.title.includes(P.raw)) score += 12;
        if (x.syn && (', ' + x.syn + ',').includes(', ' + P.raw + ',')) score += 22;
        else if (x.syn.includes(P.raw)) score += 10;
      }
      let w = KIND_W[e.k] ?? 1;
      if (P.keyIntent && (e.k === 'key' || e.k === 'shortcuts')) w *= 1.9;
      if (literal && e.k === 'pref') w *= 2.2;
      if (e.st === 'coming-soon') w *= .86;
      out.push({ e, score: score * w });
    }
    out.sort((a, b) => b.score - a.score);
    // Keep one entry per URL.
    const seen = new Set(), res = [];
    for (const r of out) { if (seen.has(r.e.u)) continue; seen.add(r.e.u); res.push(r); if (res.length >= limit) break; }
    return res.map(r => ({ ...r, tokens: [...P.required, ...P.soft] }));
  }

  window.HelmDocsSearch = search; // used by the QA script
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function mark(text, tokens) {
    let h = esc(text);
    const ts = [...new Set(tokens.filter(t => t.length > 1))].sort((a, b) => b.length - a.length);
    if (!ts.length) return h;
    const re = new RegExp('\\b(' + ts.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi');
    return h.replace(/(<[^>]+>)|([^<]+)/g, (m, tag, txt) => tag || txt.replace(re, '<mark>$1</mark>'));
  }
  const ICON = {
    setting: '<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
    task: '<svg viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/></svg>',
    key: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="3"/><path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10"/></svg>',
    pref: '<svg viewBox="0 0 24 24"><path d="M8 4c-2 0-3 1-3 3v2c0 1.5-1 2.5-2 3 1 .5 2 1.5 2 3v2c0 2 1 3 3 3M16 4c2 0 3 1 3 3v2c0 1.5 1 2.5 2 3-1 .5-2 1.5-2 3v2c0 2-1 3-3 3"/></svg>',
    heading: '<svg viewBox="0 0 24 24"><path d="M5 12h14M5 6h14M5 18h9"/></svg>',
    section: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>',
    feature: '<svg viewBox="0 0 24 24"><path d="M12 3l2.5 5.5L20 11l-5.5 2.5L12 19l-2.5-5.5L4 11l5.5-2.5z"/></svg>',
    troubleshooting: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>',
  };
  ICON.shortcuts = ICON.key; ICON.reference = ICON.pref;
  const KIND_NAME = { setting: 'Setting', task: 'How to', key: 'Shortcut', pref: 'Pref', heading: 'Section of a page', section: 'Area', feature: 'Feature', troubleshooting: 'Fix', shortcuts: 'Shortcuts', reference: 'Reference' };
  function keycaps(k) {
    return '<span class="keys">' + String(k).split(/\s+/).map(tok => {
      if (/^(or|then|and|\/|–|-|to)$/i.test(tok)) return `<span class="kj">${esc(tok)}</span>`;
      const caps = []; let rest = tok;
      while (rest && '⌘⌥⇧⌃'.includes(rest[0])) { caps.push(rest[0]); rest = rest.slice(1); }
      if (rest) caps.push(rest);
      return caps.map(c => `<kbd>${esc(c)}</kbd>`).join('');
    }).join('') + '</span>';
  }
  function row(r, i, sel) {
    const e = r.e;
    let sub = '';
    if (e.k === 'key') sub = esc(e.s) + (e.m && e.m !== '-' ? ' · ' + esc(e.m.replace(/\s*>\s*/g, ' › ')) : '');
    else if (e.k === 'pref') sub = `${esc(e.d)} · ${esc(e.s)}`;
    else if (e.k === 'heading') sub = 'In ' + esc(e.s);
    else if (e.m) sub = esc(e.s) + ' · ' + esc(e.m.replace(/\s*>\s*/g, ' › '));
    else sub = esc(e.s) + (e.d ? ' · ' + esc(e.d) : '');
    const right = (e.k === 'key' && e.x ? keycaps(e.x) : '') + (e.st === 'coming-soon' ? '<span class="tag soon">Soon</span>' : '') +
      (e.o === 'helm' && e.k !== 'pref' && e.k !== 'key' ? '<span class="tag origin-helm">Helm</span>' : '');
    const title = e.k === 'pref' ? `<code>${mark(e.t, r.tokens)}</code>` : mark(e.t, r.tokens);
    return `<li role="presentation"><a role="option" id="r-${i}" href="${root}${esc(e.u)}" aria-selected="${i === sel}" data-i="${i}">
      <span class="ic" aria-hidden="true">${ICON[e.k] || ICON.setting}</span>
      <span class="rt">${title}</span><span class="rx">${right}</span>
      <span class="rs"><span class="sr" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">${KIND_NAME[e.k] || ''}: </span>${sub}</span></a></li>`;
  }

  // A search box (the home field or the palette) wired to a result list.
  function wire(input, list, { onEmpty } = {}) {
    let results = [], sel = 0;
    const render = () => {
      const q = input.value;
      if (!q.trim()) { results = []; list.innerHTML = onEmpty ? onEmpty() : ''; list.hidden = !list.innerHTML; input.setAttribute('aria-expanded', String(!list.hidden)); return; }
      results = search(q);
      sel = 0;
      if (!results.length) {
        list.innerHTML = `<li class="empty">Nothing matches <strong>${esc(q)}</strong>. Try fewer or plainer words, like <em>tabs</em>, <em>cookies</em> or <em>shortcut</em>.</li>`;
      } else {
        list.innerHTML = results.map((r, i) => row(r, i, sel)).join('');
      }
      list.hidden = false; input.setAttribute('aria-expanded', 'true');
      input.setAttribute('aria-activedescendant', results.length ? 'r-0' : '');
    };
    const move = d => {
      const opts = $$('[role="option"]', list); if (!opts.length) return;
      sel = (sel + d + opts.length) % opts.length;
      opts.forEach((o, i) => o.setAttribute('aria-selected', String(i === sel)));
      opts[sel].scrollIntoView({ block: 'nearest' });
      input.setAttribute('aria-activedescendant', opts[sel].id);
    };
    input.addEventListener('input', render);
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || (e.ctrlKey && e.key === 'n')) { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp' || (e.ctrlKey && e.key === 'p')) { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter') {
        const opts = $$('[role="option"]', list);
        const target = opts[sel] || opts[0];
        if (target) { e.preventDefault(); go(target); }
      }
    });
    list.addEventListener('pointermove', e => {
      const a = e.target.closest('[role="option"]'); if (!a) return;
      const i = +a.dataset.i; if (i === sel) return;
      sel = i; $$('[role="option"]', list).forEach((o, j) => o.setAttribute('aria-selected', String(j === sel)));
    });
    list.addEventListener('click', e => {
      const a = e.target.closest('[role="option"]'); if (!a) return;
      if (a.dataset.fill != null) { e.preventDefault(); input.value = a.dataset.fill; input.focus(); render(); return; }
      e.preventDefault(); go(a);
    });
    const go = a => {
      if (a.dataset.fill != null) { input.value = a.dataset.fill; render(); return; }
      try { sessionStorage.setItem('helm-docs:landed', '1'); sessionStorage.setItem('helm-docs:q', input.value); } catch {}
      location.href = a.href;
    };
    return { render };
  }

  const POPULAR = $$('.chip').map(c => c.dataset.try);
  const popularRows = () => {
    const qs = POPULAR.length ? POPULAR : ['vertical tabs', 'change app icon', 'turn off suggestions', 'block cookie banners', 'make it rounder', 'dark mode', 'keyboard shortcuts'];
    return '<li class="group">Try</li>' + qs.map((q, i) => `<li role="presentation"><a role="option" id="r-${i}" href="#" data-fill="${esc(q)}" data-i="${i}" aria-selected="${i === 0}"><span class="ic" aria-hidden="true">${ICON.heading}</span><span class="rt">${esc(q)}</span><span class="rx"></span><span class="rs">Search</span></a></li>`).join('');
  };

  // Home page search.
  const homeQ = $('#home-q');
  if (homeQ) {
    const box = homeQ.closest('.home-search'), hero = $('.hero');
    const ctl = wire(homeQ, $('#home-results'));
    const narrow = matchMedia('(max-width: 560px)');
    const setPh = () => { homeQ.placeholder = narrow.matches ? 'What do you want to change?' : 'Try “vertical tabs” or “turn off suggestions”'; };
    setPh(); narrow.addEventListener('change', setPh);
    let surgeT = 0;
    homeQ.addEventListener('focus', () => { box.classList.add('focus'); hero.classList.add('focus'); });
    homeQ.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== homeQ) { box.classList.remove('focus'); hero.classList.remove('focus'); } }, 120));
    homeQ.addEventListener('input', () => { box.classList.add('surge'); clearTimeout(surgeT); surgeT = setTimeout(() => box.classList.remove('surge'), 700); });
    document.addEventListener('pointerdown', e => { if (!e.target.closest('.home-search')) $('#home-results').hidden = true; });
    homeQ.addEventListener('focus', () => { if (homeQ.value.trim()) ctl.render(); });
    $$('.chip').forEach(c => c.addEventListener('click', () => { homeQ.value = c.dataset.try; homeQ.focus(); ctl.render(); }));
    const q0 = new URLSearchParams(location.search).get('q');
    if (q0) { homeQ.value = q0; ctl.render(); }
  }

  // The palette, on every page: / or ⌘K.
  const pal = $('.palette');
  let palCtl = null, lastFocus = null;
  function openPalette(prefill = '') {
    if (homeQ) { homeQ.focus(); homeQ.select(); return; }
    if (!pal) return;
    lastFocus = document.activeElement;
    pal.hidden = false;
    const input = $('input', pal);
    if (!palCtl) palCtl = wire(input, $('.results', pal), { onEmpty: popularRows });
    input.value = prefill; palCtl.render();
    input.focus(); input.select();
    document.documentElement.style.overflow = 'hidden';
  }
  function closePalette() {
    if (!pal || pal.hidden) return;
    pal.hidden = true; document.documentElement.style.overflow = '';
    lastFocus?.focus?.();
  }
  $$('[data-open-search]').forEach(b => b.addEventListener('click', () => openPalette()));
  pal?.addEventListener('click', e => { if (e.target.closest('[data-close-search]')) closePalette(); });
  document.addEventListener('keydown', e => {
    const typing = e.target.closest?.('input, textarea, select, [contenteditable="true"]');
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal && !pal.hidden ? closePalette() : openPalette(); return; }
    if (e.key === 'Escape') {
      if (pal && !pal.hidden) { e.preventDefault(); closePalette(); }
      else if (homeQ && document.activeElement === homeQ) { homeQ.value = ''; homeQ.dispatchEvent(new Event('input')); }
      return;
    }
    if (!typing && e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); openPalette(); }
  });
  // Focus trap: Tab stays inside the palette.
  pal?.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    e.preventDefault(); $('input', pal).focus();
  });

  // ---------------------------------------------------------------- landing
  function land() {
    let landedFromSearch = false;
    try { landedFromSearch = sessionStorage.getItem('helm-docs:landed') === '1'; sessionStorage.removeItem('helm-docs:landed'); } catch {}
    const id = decodeURIComponent(location.hash.slice(1));
    const target = id && document.getElementById(id);
    if (target) {
      target.classList.add('landed');
      if (target.tagName !== 'TR') target.classList.add('landed-rim');
      setTimeout(() => target.classList.remove('landed', 'landed-rim'), 2600);
    } else if (landedFromSearch) {
      const box = $('.where-box');
      if (box) { box.classList.add('landed-rim'); setTimeout(() => box.classList.remove('landed-rim'), 2000); }
    }
  }
  land();
  addEventListener('hashchange', land);

  // ---------------------------------------------------------------- on this page
  const tocLinks = $$('.toc a');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const map = new Map(tocLinks.map(a => [decodeURIComponent(a.hash.slice(1)), a]));
    const io = new IntersectionObserver(items => {
      for (const it of items) if (it.isIntersecting) { tocLinks.forEach(a => a.classList.remove('on')); map.get(it.target.id)?.classList.add('on'); }
    }, { rootMargin: '-80px 0px -70% 0px' });
    map.forEach((_, id) => { const h = document.getElementById(id); if (h) io.observe(h); });
  }
})();
