// Helm UI prototype v3. One window: Arc-style sidebar or top bar, optional
// folders, split view up to 4 panes, ⌘E command bar, agent panel, auto
// picture-in-picture, parallel downloads, hide distractions.
// motion.js owns how things move; this file decides what moves when.
import { icon } from './icons.js';
import { mountGlow } from './glow.js';
import * as M from './motion.js';

const { animate, SPRINGS: S, EASE, REDUCED } = M;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const done = (a) => (a && a.finished ? a.finished.catch(() => {}) : Promise.resolve());
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const W = 1920; // page captures are 1920 px wide (1280 css × 1.5)
M.installCSSVars();

// ------------------------------------------------------------------ data
const SITES = {
  github: { bg: '#0d1117', title: 'tanishqagg-dev/helm', name: 'GitHub', url: 'https://github.com/tanishqagg-dev/helm', fav: 'github.com', page: 'github-helm.jpg', h: 3900, blocked: 0 },
  ghlogin: { bg: '#0d1117', title: 'Sign in to GitHub', name: 'GitHub', url: 'https://github.com/login', fav: 'github.com', page: 'github-login.jpg', h: 1350, blocked: 0 },
  mdn: { bg: '#1b1b1b', title: 'Picture-in-Picture API – MDN', name: 'MDN', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Picture-in-Picture_API', fav: 'developer.mozilla.org', page: 'mdn-pip.jpg', h: 3900, blocked: 3 },
  linear: { bg: '#08090a', title: 'Linear – Plan and build products', name: 'Linear', url: 'https://linear.app/', fav: 'linear.app', page: 'linear.jpg', h: 3900, blocked: 2 },
  wiki: { bg: '#ffffff', title: 'Sailing – Wikipedia', name: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Sailing', fav: 'wikipedia.org', page: 'wiki-sailing.jpg', h: 3900, blocked: 0,
    targets: [{ id: 'banner', label: 'Banner', x: 0, y: 134, w: 1920, h: 140, slice: true },
              { id: 'appearance', label: 'Appearance panel', x: 1700, y: 545, w: 205, h: 420 }] },
  hn: { bg: '#f6f6ef', title: 'Hacker News', name: 'Hacker News', url: 'https://news.ycombinator.com/', fav: 'news.ycombinator.com', page: 'hn.jpg', h: 3900, blocked: 0 },
  apple: { bg: '#ffffff', title: 'MacBook Air – Apple', name: 'Apple', url: 'https://www.apple.com/macbook-air/', fav: 'apple.com', page: 'apple-mba.jpg', h: 3900, blocked: 6, video: true },
  verge: { bg: '#ffffff', title: 'The Verge', name: 'The Verge', url: 'https://www.theverge.com/', fav: 'theverge.com', page: 'verge.jpg', h: 3900, blocked: 27 },
  ntp: { title: 'New tab', url: '', fav: null, page: null },
};
const SHORTCUTS = ['github', 'linear', 'wiki', 'hn', 'verge', 'apple', 'mdn'];
let uid = 0;
const tab = (site, extra = {}) => ({ id: 't' + ++uid, site, ...extra });
const T = {
  github: tab('github'), mdn: tab('mdn'), linear: tab('linear'), wiki: tab('wiki'),
  apple: tab('apple', { playing: true }), verge: tab('verge'), hn: tab('hn'),
};
const hash = new URLSearchParams(location.hash.slice(1));
const state = {
  ui: hash.get('ui') === 'top' ? 'top' : 'sidebar',
  folderMode: hash.get('folders') === 'on',   // folders are optional, off by default
  tabs: Object.fromEntries(Object.values(T).map((t) => [t.id, t])),
  order: Object.values(T).map((t) => t.id),     // every tab, oldest first
  pinned: [T.github.id, T.linear.id],           // Arc-style pinned tabs (no folders)
  folders: [                                    // used only when folders are on
    { id: 'f1', name: 'Helm build', color: 'oklch(0.70 0.17 266)', open: true, tabs: [T.github.id, T.mdn.id, T.linear.id] },
    { id: 'f2', name: 'Sailing research', color: 'oklch(0.72 0.18 300)', open: true, tabs: [T.wiki.id] },
    { id: 'f3', name: 'Shopping', color: 'oklch(0.76 0.16 55)', open: false, tabs: [T.apple.id, T.verge.id] },
  ],
  space: 'overboard',
  layout: 1, panes: [T.github.id], focus: 0, split: { c: 0.5, r: 0.5 },
  hidden: {}, agent: null, pipTab: null,
};
const SPACES = [{ id: 'overboard', name: 'Overboard' }, { id: 'personal', name: 'Personal', icon: 'sailboat' }, { id: 'college', name: 'College', icon: 'layers' }];
const site = (tid) => SITES[state.tabs[tid].site];
const focused = () => state.panes[state.focus];
const allTabIds = () => [...state.order];
const inFolders = () => new Set(state.folders.flatMap((f) => f.tabs));
const pinnedIds = () => state.folderMode ? [] : state.pinned.filter((x) => state.tabs[x]);
const todayIds = () => { const skip = state.folderMode ? inFolders() : new Set(state.pinned); return state.order.filter((x) => !skip.has(x)).reverse(); }; // newest first, like Arc
const agentOf = (tid) => state.agent && state.agent.tabId === tid ? (state.agent.status === 'wait' ? 'waiting' : state.agent.status === 'run' ? 'active' : '') : '';
const favImg = (s, cls = 'fav') => s.fav ? `<img class="${cls}" src="assets/favicons/${s.fav}.png" alt="">` : `<span class="${cls}" style="display:grid;place-items:center">${icon('plus', 12)}</span>`;
const hostOf = (u) => { try { return new URL(u).host.replace(/^www\./, ''); } catch { return ''; } };
const markHtml = () => `<span class="mark"><span class="mark-halo"></span><span class="mark-tile"></span>${M.glyphSvg()}</span>`;

// ------------------------------------------------------------------ mascots
const boats = {};
function boat(el, st, opts = {}) {
  if (!window.HelmMascot || !el) return null;
  const m = HelmMascot.mount(el, { state: st, follow: false, blink: true, ...opts });
  el.style.width = '';   // the controller falls back to 160px when mounted hidden; let CSS size it
  return m;
}

// ------------------------------------------------------------------ motion helpers used by the chrome
const bounceIn = (el, delay = 0, from = 0.55) => el && animate(el, [{ transform: `scale(${from})`, opacity: 0 }, { transform: 'none', opacity: 1 }], { spring: S.bounce, delay });
let pendingBounce = new Set();   // tab ids whose favicon should bounce on the next render (a page just loaded)
function bounceFavicons(root) {
  if (!pendingBounce.size) return;
  for (const tid of pendingBounce) $$(`[data-tab="${tid}"] .fav`, root).forEach((f) => bounceIn(f, 60));
}

// ------------------------------------------------------------------ chrome: sidebar (Arc) and top bar
let sidePill, tabPill, cmdPill, splitPill, segPills = [], sbRing, urlRing, cmdRing;
let enterMode = null, exitMode = null, ready = false;

function actsHtml(where) {
  const tid = focused(), s = site(tid), hiddenN = (state.hidden[tid] || []).length;
  const b = (act, ico, title, badge = '', dis = false) => `<button class="icon-btn" data-act="${act}" title="${title}" aria-label="${title}" ${dis ? 'disabled' : ''}>${icon(ico, where === 'top' ? 17 : 15)}${badge !== '' ? `<span class="badge" data-badge="${act}">${badge}</span>` : ''}</button>`;
  const pipOk = state.tabs[tid].playing || state.pipTab;
  return b('shield', 'shield-check', 'uBlock Origin: blocked on this site', s.blocked || '') + b('hide', 'eye-off', 'Hide distractions', hiddenN || '')
    + b('pip', 'picture-in-picture-2', 'Picture in picture', '', !pipOk) + b('split', 'columns-2', 'Split view') + b('shot', 'camera', 'Screenshot full page')
    + (where === 'top' ? b('dl', 'download', 'Downloads') : '');
}
function rowHtml(tid, cls = '') {
  const t = state.tabs[tid], s = SITES[t.site], ag = agentOf(tid);
  const sel = state.panes.includes(tid), foc = focused() === tid;
  const meta = ag ? `<span class="agent-chip"><span class="dot"></span>${ag === 'waiting' ? 'Needs you' : 'Claude'}</span>` : t.playing ? `<span class="sound">${icon('volume-2', 14)}</span>` : '';
  return `<button class="row ${cls}" role="treeitem" draggable="true" data-key="tab:${tid}" data-tab="${tid}" aria-selected="${sel}" data-focus="${foc}" ${ag ? `data-agent="${ag}"` : ''}>
    ${favImg(s)}<span class="title">${s.title}</span>${meta ? `<span class="meta">${meta}</span>` : ''}
    <span class="close" data-close="${tid}" title="Close tab">${icon('x', 13)}</span>${ag === 'active' ? '<span class="wake"><i></i></span>' : ''}</button>`;
}
function treeHtml() {
  const pinnedBlock = state.folderMode
    ? state.folders.map((f) => `
      <button class="row folder" data-key="folder:${f.id}" data-folder="${f.id}" aria-expanded="${f.open}">
        <span class="fico">${icon(f.open ? 'folder-open' : 'folder', 16)}</span><span class="title">${f.name}</span>
        <span class="count">${f.tabs.filter((x) => state.tabs[x]).length}</span><span class="chev">${icon('chevron-right', 14)}</span></button>
      ${f.open ? `<div class="folder-kids" data-kids="${f.id}">${f.tabs.filter((x) => state.tabs[x]).map((x) => rowHtml(x)).join('')}</div>` : ''}`).join('')
    : pinnedIds().map((x) => rowHtml(x, 'pinned')).join('');
  return `
    <div class="sb-section" data-key="sec">${state.folderMode ? 'Folders' : 'Pinned'}
      <button class="icon-btn" data-newfolder title="${state.folderMode ? 'New folder' : 'Turn on folders'}">${icon(state.folderMode ? 'plus' : 'folder', 14)}</button></div>
    ${pinnedBlock}
    <div class="divider" data-key="div"><button data-clear title="Archive today's tabs">${icon('arrow-right', 12)}Clear</button></div>
    <button class="row newtab" id="newTabRow" data-key="newtab"><span class="plus">${icon('plus', 16)}</span><span class="title">New Tab</span><span class="meta"><kbd>⌘T</kbd></span></button>
    ${todayIds().map((x) => rowHtml(x)).join('')}`;
}
function enterRow(el, i) {
  if (enterMode === 'newtab') {
    el.style.transformOrigin = '50% 0';
    return animate(el, [{ opacity: 0, transform: 'translateY(-34px) scaleY(.6)' }, { opacity: 1, transform: 'none' }], { spring: S.pop });
  }
  if (enterMode === 'folder') return animate(el, [{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { spring: S.pop, delay: Math.min(i, 8) * 32 });
  return animate(el, [{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { spring: S.pop, delay: Math.min(i, 8) * 20 });
}
function exitRow(g) {
  if (exitMode === 'folder') return animate(g, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-6px)' }], { duration: 120, easing: EASE.exit, fill: 'forwards' });
  g.style.transformOrigin = '0 50%';
  return animate(g, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-10px) scaleY(.7)' }], { duration: 170, easing: EASE.exit, fill: 'forwards' });
}
function renderSidebar({ anim = true } = {}) {
  const tree = $('#tree');
  const snap = anim && ready && state.ui === 'sidebar' ? M.capture(tree) : null;
  $('#treeList').innerHTML = treeHtml();
  renderSpaces();
  sidePill?.sync({ jump: !ready });
  if (snap) M.play(snap, { spring: S.snap, enter: enterRow, exit: exitRow });
  bounceFavicons(tree);
}
function renderSpaces() {
  $('#spaces').innerHTML = SPACES.map((sp) => `<button class="space-dot" data-space="${sp.id}" aria-current="${sp.id === state.space}" aria-label="${sp.name}">
      ${sp.icon ? icon(sp.icon, 15) : markHtml()}<span class="space-name-tip">${sp.name}</span></button>`).join('')
    + `<button class="space-dot" data-space="new" aria-label="New space">${icon('plus', 15)}</button>`;
  $('#spaceLabel').textContent = SPACES.find((x) => x.id === state.space).name;
}
function renderPins() {
  $('#pins').innerHTML = ['gmail.com', 'calendar.google.com', 'figma.com', 'claude.ai'].map((d) =>
    `<button class="pin" data-pin="${d}" title="${d}"><img src="assets/favicons/${d}.png" alt=""></button>`).join('');
}
function tabHtml(tid, opts = {}) {
  const t = state.tabs[tid], s = SITES[t.site], ag = agentOf(tid);
  return `<button class="tab ${opts.pin ? 'pin-tab' : ''}" role="tab" draggable="true" data-key="tab:${tid}" data-tab="${tid}" aria-selected="${state.panes.includes(tid)}" data-focus="${focused() === tid}"
    ${ag ? `data-agent="${ag}"` : ''} ${opts.group ? `data-group style="--gc:${opts.group}"` : ''} title="${s.title}">
    ${favImg(s)}<span class="title">${s.title}</span>${ag ? `<span class="agent-chip"><span class="dot"></span></span>` : t.playing ? `<span class="sound">${icon('volume-2', 13)}</span>` : ''}
    <span class="close" data-close="${tid}" title="Close tab">${icon('x', 13)}</span>${ag === 'active' ? '<span class="wake"><i></i></span>' : ''}</button>`;
}
function renderTabstrip({ anim = true } = {}) {
  if (state.ui !== 'top') return;
  const box = $('#tabs');
  const snap = anim && ready ? M.capture(box) : null;
  let html = '', n = 0;
  const sep = () => `<span class="tab-sep" data-key="sep:${n++}"></span>`;
  if (state.folderMode) {
    html += state.folders.map((f, i) => (i ? sep() : '') + `<button class="tgroup" data-key="group:${f.id}" data-folder="${f.id}" style="--gc:${f.color}" aria-expanded="${f.open}">${f.name}${f.open ? '' : `<span class="n">${f.tabs.length}</span>`}</button>`
      + (f.open ? f.tabs.filter((x) => state.tabs[x]).map((x) => tabHtml(x, { group: f.color })).join('') : '')).join('');
    html += sep();
  } else html += pinnedIds().map((x) => tabHtml(x, { pin: true })).join('') + sep();
  html += todayIds().map((x) => tabHtml(x)).join('');
  html += `<button class="icon-btn newtab-btn" id="newTabBtn" data-key="newtab" title="New tab (⌘T)" aria-label="New tab">${icon('plus', 17)}</button>`;
  $('.ts-list', box).innerHTML = html;
  tabPill?.sync({ jump: !ready });
  if (snap) M.play(snap, { spring: S.snap, axis: 'x',
    enter: (el, i) => { el.style.transformOrigin = '0 50%'; return animate(el, [{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'none' }], { spring: S.pop, delay: Math.min(i, 6) * 24 }); },
    exit: (g) => animate(g, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.85)' }], { duration: 150, easing: EASE.exit, fill: 'forwards' }) });
  bounceFavicons(box);
}
let lastBlocked = 0;
function renderToolbar() {
  const tid = focused(), s = site(tid);
  const input = $('#urlInput');
  if (document.activeElement !== input) {
    if (s.url) { const u = new URL(s.url); input.value = u.host.replace(/^www\./, '') + (u.pathname === '/' ? '' : u.pathname); }
    else input.value = '';
    input.placeholder = 'Search or ask Claude';
  }
  $$('[data-urllock]').forEach((e) => (e.innerHTML = s.url ? icon('lock', 13) : icon('search', 14)));
  const host = $('[data-urlhost]');
  if (s.url) { const u = new URL(s.url); host.innerHTML = `${u.host.replace(/^www\./, '')}<em>${u.pathname === '/' ? '' : u.pathname}</em>`; } else host.innerHTML = '<em class="ph">Search or ask Claude</em>';
  $$('[data-acts]').forEach((e) => (e.innerHTML = actsHtml(e.closest('.toolbar') ? 'top' : 'side')));
  // numbers tick: the blocked-tracker count rolls to the new page's number
  if (s.blocked && s.blocked !== lastBlocked) $$('[data-badge="shield"]').forEach((b) => M.tickNumber(b, s.blocked, { from: lastBlocked, duration: 520 }));
  lastBlocked = s.blocked || 0;
  $('#tabref').innerHTML = `${s.fav ? `<img src="assets/favicons/${s.fav}.png" alt="">` : icon('globe', 12)}${s.url ? hostOf(s.url) : 'New tab'}`;
  updateDownloads();
}

// ------------------------------------------------------------------ view / panes
const contentSig = (tid) => `${tid}|${state.tabs[tid].site}|${(state.hidden[tid] || []).join(',')}`;
function pageDoc(tid) {
  const s = site(tid);
  if (!s.page) return '';
  const hidden = state.hidden[tid] || [];
  const slice = (s.targets || []).find((t) => t.slice);
  const src = `assets/pages/${s.page}`;
  const part = (y0, h, id = '') => `<div class="slice" ${id ? `data-slice="${id}"` : ''} style="aspect-ratio:${W}/${h}">
      <img src="${src}" alt="" decoding="async" style="margin-top:-${(y0 / W) * 100}%"></div>`;
  let img;
  if (slice) {
    const gone = hidden.includes(slice.id);
    img = part(0, slice.y) + (gone ? '' : part(slice.y, slice.h, slice.id)) + part(slice.y + slice.h, s.h - slice.y - slice.h);
  } else img = `<img src="${src}" alt="${s.title}" decoding="async">`;   // decode off the frame; the crossfade covers the first paint
  const others = (s.targets || []).filter((t) => !t.slice && hidden.includes(t.id))
    .map((t) => `<div style="position:absolute;left:${t.x / W * 100}%;top:${t.y / s.h * 100}%;width:${t.w / W * 100}%;height:${t.h / s.h * 100}%;background:#fff"></div>`).join('');
  return `<div class="doc" style="position:relative">${img}${others}</div>`;
}
function ntpHtml(tid) {
  return `<div class="ntp" data-ntp="${tid}"><div class="poster"></div><div class="veil"></div>
    <div class="ntp-main">
      <h1 class="ntp-logo flutter" aria-label="Helm"><span class="mark-halo"></span>${M.glyphSvg()}</h1>
      <form class="ntp-search" data-ntp-search role="search">${icon('search', 18)}<input placeholder="Search Google or type a URL" aria-label="Search Google or type a URL" autocomplete="off" spellcheck="false"><span class="kb"><kbd>/</kbd></span></form>
      <nav class="tiles" aria-label="Shortcuts">${SHORTCUTS.map((id) => `<button class="tile" data-goto="${id}"><span class="ti"><img src="assets/favicons/${SITES[id].fav}.png" alt=""></span><span class="tl">${SITES[id].name}</span></button>`).join('')}
        <button class="tile" data-addtile><span class="ti">${icon('plus', 20)}</span><span class="tl">Add shortcut</span></button></nav>
    </div>
    <div class="boat-wrap"></div>
    <button class="icon-btn ntp-custom" data-customize title="Customize this page" aria-label="Customize this page">${icon('pencil', 15)}</button></div>`;
}
function buildContent(tid) {
  const s = site(tid), el = document.createElement('div');
  el.className = 'pane-in'; el.dataset.sig = contentSig(tid); el.dataset.tid = tid;
  const bar = `<div class="pane-bar">${favImg(s)}<span>${s.url ? hostOf(s.url) : 'New tab'}</span><button data-unsplit="${tid}" title="Close pane">${icon('x', 11)}</button></div>`;
  if (!s.page) el.innerHTML = bar + ntpHtml(tid);
  else { el.style.background = s.bg; el.innerHTML = bar + `<div class="page">${pageDoc(tid)}</div>`; }
  return el;
}
let glowShared = null;
function sharedGlow() {
  if (!glowShared) { const canvas = document.createElement('canvas'); canvas.className = 'glow'; glowShared = { canvas, ready: mountGlow(canvas) }; }
  return glowShared;
}
const disposers = new WeakMap();
function mountContent(el) {
  const fns = [], ntp = $('.ntp', el);
  if (ntp) {
    // The WebGL glow costs 50–70 ms of synchronous context setup, so there is one
    // shared context, created at idle after start-up; its canvas moves into whichever
    // new tab page is open. A static CSS poster of the same glow covers until it lands.
    let dead = false;
    const attach = () => { if (dead || !el.isConnected) return;
      const G = sharedGlow(); ntp.insertBefore(G.canvas, $('.veil', ntp));
      G.ready.then((g) => { if (dead) return; ntp._glow = g; g.focus(false); g.resume(); G.canvas.getAnimations().forEach((a) => a.cancel());
        animate(G.canvas, [{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: EASE.outQuint, fill: 'both' }); }); };
    const t = glowShared ? setTimeout(attach, 120) : setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(attach, { timeout: 400 }) : attach()), 820);
    fns.push(() => { dead = true; clearTimeout(t); const c = glowShared?.canvas; if (c && ntp.contains(c)) { c.getAnimations().forEach((a) => a.cancel()); c.remove(); } });
    boat($('.boat-wrap', ntp), 'sailing');
    const search = $('.ntp-search', ntp), ring = new M.FluidRing(search, { rest: 'live', speed: 0.85, settleAfter: 2400 });
    ntp._ring = ring; fns.push(() => ring.destroy());
    search.addEventListener('focusin', () => { ntp.dataset.focus = 'true'; ntp._glow?.focus(true); ntp._glow?.surge(0.8); });
    search.addEventListener('focusout', () => { ntp.dataset.focus = 'false'; ntp._glow?.focus(false); });
    $('input', search).addEventListener('input', () => ntp._glow?.surge(0.25));
    // arrival: the mark draws itself, the pill rises, the shortcut icons bounce in
    M.drawIn($('.ntp-logo', ntp), 40);
    animate($('.ntp-logo .mark-halo', ntp), [{ opacity: 0, transform: 'scale(.5)' }, { opacity: 0.6, transform: 'scale(1)' }], { duration: 900, easing: EASE.outExpo, delay: 200 });
    animate(search, [{ opacity: 0, transform: 'translateY(10px) scale(.98)' }, { opacity: 1, transform: 'none' }], { spring: S.pop, delay: 90 });
    $$('.tile .ti', ntp).forEach((t, i) => bounceIn(t, 180 + i * 34, 0.5));
    $$('.tile .tl', ntp).forEach((t, i) => animate(t, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 240 + i * 34 }));
  }
  disposers.set(el, fns);
}
function unmountContent(el) { (disposers.get(el) || []).forEach((f) => f()); disposers.delete(el); }
function crossfade(o, n, { depth = true } = {}) {
  o.classList.add('leaving');
  n.style.transformOrigin = o.style.transformOrigin = '50% 40%';
  animate(n, [{ opacity: 0, ...(depth ? { transform: 'scale(1.012)' } : {}) }, { opacity: 1, ...(depth ? { transform: 'none' } : {}) }], { duration: 240, easing: EASE.outQuint });
  const a = depth ? animate(o, [{ transform: 'none' }, { transform: 'scale(.985)' }], { duration: 240, easing: EASE.outQuint, fill: 'forwards' }) : null;
  (a ? done(a) : sleep(240)).then(() => { unmountContent(o); o.remove(); });
}
function syncAgentRim(p, tid) {
  const st = state.agent && state.agent.tabId === tid && state.agent.status !== 'done' ? (state.agent.status === 'wait' ? 'waiting' : 'active') : '';
  if (st) {
    p.dataset.agent = st;
    if (!$(':scope > .rim', p)) {
      p.insertAdjacentHTML('beforeend', `<div class="rim"><img src="${M.conicImage('base')}" alt=""></div><div class="rim-glow"></div>`);
      $$(':scope > .rim, :scope > .rim-glow', p).forEach((r) => animate(r, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: EASE.outExpo }));
    }
  } else if (p.dataset.agent) {
    delete p.dataset.agent;
    $$(':scope > .rim, :scope > .rim-glow', p).forEach((r) => done(animate(r, [{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' })).then(() => r.remove()));
  }
}
function setSplitVars() {
  const p = $('#panes');
  p.style.setProperty('--c1', `${state.split.c}fr`); p.style.setProperty('--c2', `${1 - state.split.c}fr`);
  p.style.setProperty('--r1', `${state.split.r}fr`); p.style.setProperty('--r2', `${1 - state.split.r}fr`);
}
function renderView() {
  const panesEl = $('#panes');
  const old = $$(':scope > .pane:not(.ghost-out)', panesEl);
  const before = new Map(old.map((p) => [p, p.getBoundingClientRect()]));
  const prevLayout = panesEl.dataset.layout;
  panesEl.dataset.layout = state.layout; setSplitVars();
  const used = new Set(), entering = [], swaps = [];
  state.panes.forEach((tid, i) => {
    let p = old.find((x) => x.dataset.tid === tid && !used.has(x));
    if (!p) p = old.find((x) => !used.has(x) && +x.dataset.pane === i && !state.panes.includes(x.dataset.tid));
    if (!p) { p = document.createElement('div'); p.className = 'pane'; panesEl.append(p); entering.push(p); }
    used.add(p);
    p.dataset.tid = tid; p.dataset.pane = i; p.dataset.focus = i === state.focus;
    const cur = $(':scope > .pane-in:not(.leaving)', p);
    if (!cur || cur.dataset.sig !== contentSig(tid)) {
      const nu = buildContent(tid);
      const rim = $(':scope > .rim', p); rim ? p.insertBefore(nu, rim) : p.append(nu);
      mountContent(nu);
      if (cur && ready) swaps.push([cur, nu]); else if (cur) { unmountContent(cur); cur.remove(); }
    }
    syncAgentRim(p, tid);
  });
  const pr = panesEl.getBoundingClientRect();
  for (const p of old) if (!used.has(p)) {       // panes that left the layout fade where they were
    const r = before.get(p); p.classList.add('ghost-out'); M.cancelAnims(p);
    Object.assign(p.style, { position: 'absolute', left: r.left - pr.left + 'px', top: r.top - pr.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    done(animate(p, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.94)' }], { duration: 170, easing: EASE.exit, fill: 'forwards' }))
      .then(() => { $$('.pane-in', p).forEach(unmountContent); p.remove(); });
  }
  $$(':scope > .gutter', panesEl).forEach((g) => g.remove()); panesEl.insertAdjacentHTML('beforeend', gutters());
  const moved = new Set();
  if (ready) for (const p of old) if (used.has(p)) {   // panes that stay glide to their new rect
    M.cancelAnims(p); $$(':scope > .pane-in', p).forEach((c) => M.cancelAnims(c));
    if (M.morph(p, before.get(p), p.getBoundingClientRect(), $$(':scope > .pane-in', p), { fit: fitOf })) moved.add(p);
  }
  for (const p of entering) if (ready && old.length) {
    p.style.transformOrigin = '50% 50%';
    animate(p, [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { spring: S.glide, delay: 60 });
  }
  for (const [o, n] of swaps) crossfade(o, n, { depth: !moved.has(o.parentElement) });
  if (ready && prevLayout !== String(state.layout)) $$(':scope > .gutter', panesEl).forEach((g) => animate(g, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 240 }));
}
function gutters() {
  const L = state.layout, c = state.split.c * 100, r = state.split.r * 100;
  let g = '';
  if (L >= 2) g += `<div class="gutter v" data-g="c" style="left:${c}%"></div>`;
  if (L === 3) g += `<div class="gutter h" data-g="r" style="top:${r}%;left:${c}%"></div>`;
  if (L === 4) g += `<div class="gutter h" data-g="r" style="top:${r}%"></div>`;
  return g;
}
function renderChrome() { renderSidebar(); renderTabstrip(); }
function render() { renderChrome(); renderToolbar(); renderView(); pendingBounce.clear(); }

// focus / open a tab
function openTab(tid, { inPane } = {}) {
  const prev = focused();
  const at = state.panes.indexOf(tid);
  if (at >= 0) state.focus = at;
  else state.panes[inPane ?? state.focus] = tid;
  afterFocusChange(prev);
  render();
}
function afterFocusChange(prev) {
  // Auto picture-in-picture: leaving a tab with playing video pops it out.
  const nowVisible = (tid) => state.panes.includes(tid);
  const playing = Object.values(state.tabs).find((t) => t.playing);
  if (playing && !nowVisible(playing.id) && prev === playing.id && state.pipTab !== playing.id) openPip(playing.id, true);
  if (state.pipTab && nowVisible(state.pipTab)) closePip();
}
function newTab() {
  if (state.layout > 1) { state.layout = 1; state.panes = [focused()]; state.focus = 0; }
  const t = tab('ntp'); state.tabs[t.id] = t; state.order.push(t.id);
  const prev = focused(); state.panes[state.focus] = t.id; afterFocusChange(prev);
  enterMode = 'newtab'; render(); enterMode = null;
  requestAnimationFrame(() => $('.pane[data-focus="true"] .ntp-search input')?.focus());
}
function navigateTab(tid, siteId) { state.tabs[tid].site = siteId; pendingBounce.add(tid); render(); }
function closeTab(tid) {
  const prev = focused();
  state.folders.forEach((f) => (f.tabs = f.tabs.filter((x) => x !== tid)));
  state.order = state.order.filter((x) => x !== tid); state.pinned = state.pinned.filter((x) => x !== tid);
  if (state.pipTab === tid) closePip();
  const i = state.panes.indexOf(tid);
  if (i >= 0) {
    const rest = allTabIds().filter((x) => !state.panes.includes(x));
    if (state.layout > 1) { state.panes.splice(i, 1); state.layout = state.panes.length; state.focus = Math.min(state.focus, state.layout - 1); }
    else state.panes[0] = rest[rest.length - 1] || newTabId();
  }
  delete state.tabs[tid];
  afterFocusChange(prev); render();
}
function newTabId() { const t = tab('ntp'); state.tabs[t.id] = t; state.order.push(t.id); return t.id; }

// ------------------------------------------------------------------ split view
function setLayout(n, fill = []) {
  const prev = focused();
  const pool = [...fill, ...allTabIds().reverse()].filter((x, i, a) => a.indexOf(x) === i && !state.panes.includes(x) && SITES[state.tabs[x].site].page);
  while (state.panes.length < n) state.panes.push(pool.shift() || newTabId());
  state.panes = state.panes.slice(0, n);
  state.layout = n; state.focus = Math.min(state.focus, n - 1);
  if (n === 1) state.split = { c: 0.5, r: 0.5 };
  afterFocusChange(prev); render();
}
function dropZones() {
  const L = state.layout;
  // [label, rect(%), apply]
  if (L === 1) return [
    ['Split left', [0, 0, 50, 100], (t) => { state.panes = [t, state.panes[0]]; state.layout = 2; state.focus = 0; }],
    ['Split right', [50, 0, 50, 100], (t) => { state.panes = [state.panes[0], t]; state.layout = 2; state.focus = 1; }]];
  if (L === 2) return [
    ['Replace', [0, 0, 50, 100], (t) => { state.panes[0] = t; state.focus = 0; }],
    ['Stack on the right', [50, 50, 50, 50], (t) => { state.panes = [state.panes[0], state.panes[1], t]; state.layout = 3; state.focus = 2; }],
    ['Replace', [50, 0, 50, 50], (t) => { state.panes[1] = t; state.focus = 1; }]];
  if (L === 3) return [
    ['Make a 2 × 2 grid', [0, 50, 50, 50], (t) => { state.panes = [state.panes[0], state.panes[1], t, state.panes[2]]; state.layout = 4; state.focus = 2; }],
    ['Replace', [0, 0, 50, 50], (t) => { state.panes[0] = t; state.focus = 0; }],
    ['Replace', [50, 0, 50, 50], (t) => { state.panes[1] = t; state.focus = 1; }],
    ['Replace', [50, 50, 50, 50], (t) => { state.panes[2] = t; state.focus = 2; }]];
  return [0, 1, 2, 3].map((i) => ['Replace', [(i % 2) * 50, Math.floor(i / 2) * 50, 50, 50], (t) => { state.panes[i] = t; state.focus = i; }]);
}
// The drop highlight morphs between zones: four springs (x, y, w, h) drive a
// clip-path on a fill and an evenodd ring path on the glow, so the corners
// never stretch.
const rrPath = (x, y, w, h, r) => `M${x + r},${y}H${x + w - r}A${r},${r} 0 0 1 ${x + w},${y + r}V${y + h - r}A${r},${r} 0 0 1 ${x + w - r},${y + h}H${x + r}A${r},${r} 0 0 1 ${x},${y + h - r}V${y + r}A${r},${r} 0 0 1 ${x + r},${y}Z`;
const dropHl = { sv: null, zone: -1 };
function dropHlTo(i) {
  const view = $('#view'), drop = $('#drop'), now = performance.now();
  if (i === dropHl.zone) return; dropHl.zone = i; drop.classList.toggle('on', i >= 0);
  if (i < 0) return;
  const [, [zx, zy, zw, zh]] = zones[i], vw = view.clientWidth, vh = view.clientHeight;
  const r = { x: zx / 100 * vw + 4, y: zy / 100 * vh + 4, w: zw / 100 * vw - 8, h: zh / 100 * vh - 8 };
  const first = !dropHl.sv;
  if (first) dropHl.sv = ['x', 'y', 'w', 'h'].map(() => new M.SpringValue(0, S.snap));
  ['x', 'y', 'w', 'h'].forEach((k, j) => dropHl.sv[j].set(r[k], now, { jump: first }));
  $('.hl-label', drop).textContent = zones[i][0];
  const fill = $('.hl-fill', drop), ring = $('.hl-ring', drop), label = $('.hl-label', drop);
  const step = (t) => {
    const [x, y, w, h] = dropHl.sv.map((s) => s.read(t)[0]), R = 12;
    fill.style.clipPath = `inset(${y}px ${vw - x - w}px ${vh - y - h}px ${x}px round ${R}px)`;
    ring.style.clipPath = `path(evenodd, "${rrPath(x, y, w, h, R)} ${rrPath(x + 2, y + 2, w - 4, h - 4, R - 2)}")`;
    label.style.transform = `translate(${x + w / 2 - label.offsetWidth / 2}px, ${y + h / 2 - 16}px)`;
    return dropHl.sv.some((s) => !s.done);
  };
  if (step(now)) M.tick(step);
}
let dragTab = null, zones = [];
function onDragStart(e) {
  const r = e.target.closest('.row[data-tab], .tab[data-tab]'); if (!r) return;
  dragTab = r.dataset.tab; e.dataTransfer.setData('text/plain', dragTab); e.dataTransfer.effectAllowed = 'move';
  zones = dropZones(); dropHl.zone = -1; dropHl.sv = null;
  $('#drop').innerHTML = zones.map(([, [x, y, w, h]], i) => `<div class="zone" style="--i:${i};left:calc(${x}% + 4px);top:calc(${y}% + 4px);width:calc(${w}% - 8px);height:calc(${h}% - 8px)"></div>`).join('')
    + `<div class="hl-fill"></div><div class="hl-ring"><img src="${M.conicImage('base')}" alt=""></div><div class="hl-label"></div>`;
  $('#drop').classList.remove('on');
  $('#view').classList.add('dragging');
}
function zoneAt(e) {
  const r = $('#view').getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * 100, y = (e.clientY - r.top) / r.height * 100;
  return zones.findIndex(([, [zx, zy, zw, zh]]) => x >= zx && x < zx + zw && y >= zy && y < zy + zh);
}
function wireDrag() {
  for (const src of [$('#tree'), $('#tabs')]) {
    src.addEventListener('dragstart', onDragStart);
    src.addEventListener('dragend', () => { $('#view').classList.remove('dragging'); dragTab = null; });
  }
  const view = $('#view');
  view.addEventListener('dragover', (e) => { if (!dragTab) return; e.preventDefault(); dropHlTo(zoneAt(e)); });
  view.addEventListener('dragleave', (e) => { if (!view.contains(e.relatedTarget)) dropHlTo(-1); });
  view.addEventListener('drop', (e) => {
    e.preventDefault(); const z = zoneAt(e); const t = dragTab; $('#view').classList.remove('dragging'); dragTab = null;
    if (z < 0 || !t) return;
    const prev = focused();
    if (state.panes.includes(t)) state.panes = state.panes.filter((x) => x !== t), state.layout = state.panes.length; // moving an open pane
    zones[z][2](t); state.layout = state.panes.length; afterFocusChange(prev); render();
  });
  // gutters
  $('#panes').addEventListener('pointerdown', (e) => {
    const g = e.target.closest('.gutter'); if (!g) return;
    e.preventDefault(); g.setPointerCapture(e.pointerId); g.classList.add('dragging');
    const box = $('#panes').getBoundingClientRect(), key = g.dataset.g;
    const move = (ev) => {
      const v = key === 'c' ? (ev.clientX - box.left) / box.width : (ev.clientY - box.top) / box.height;
      state.split[key] = clamp(v, 0.2, 0.8); setSplitVars();
      if (key === 'c') { g.style.left = state.split.c * 100 + '%'; $$('.gutter.h').forEach((h) => { if (state.layout === 3) h.style.left = state.split.c * 100 + '%'; }); }
      else g.style.top = state.split.r * 100 + '%';
    };
    const up = () => { g.classList.remove('dragging'); g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); };
    g.addEventListener('pointermove', move); g.addEventListener('pointerup', up);
  });
}

// ------------------------------------------------------------------ toasts (pills that spring up)
let toastN = 0;
function toast(html, ms = 4200) {
  const box = $('#toasts'), snap = M.capture(box, '.toast', 'tid');
  const el = document.createElement('div'); el.className = 'toast'; el.dataset.tid = 'n' + ++toastN; el.innerHTML = html; box.append(el);
  M.play(snap, { spring: S.pop });
  el.style.transformOrigin = '50% 100%';
  animate(el, [{ opacity: 0, transform: 'translateY(18px) scale(.88)' }, { opacity: 1, transform: 'none' }], { spring: S.pop });
  const t = setTimeout(() => dismissToast(el), ms);
  el.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) { clearTimeout(t); dismissToast(el); } });
  el._timer = t;
  return el;
}
function dismissToast(el) {
  if (!el || el._gone) return; el._gone = true; clearTimeout(el._timer);
  done(animate(el, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(6px) scale(.94)' }], { duration: 150, easing: EASE.exit, fill: 'forwards' }))
    .then(() => { const box = $('#toasts'), snap = M.capture(box, '.toast', 'tid'); el.remove(); M.play(snap, { spring: S.pop }); });
}

// ------------------------------------------------------------------ screenshot (Helm Core)
function screenshot() {
  const pane = $(`#panes > .pane[data-pane="${state.focus}"]`); const s = site(focused());
  if (!s.page) { toast(`<span class="muted">Nothing to capture on a new tab</span>`); return; }
  const f = document.createElement('div'); f.className = 'flash'; pane.append(f);
  done(animate(f, [{ opacity: 0.85 }, { opacity: 0 }], { duration: 420, easing: EASE.outQuint, fill: 'forwards', keep: true })).then(() => f.remove());
  animate(pane, [{ transform: 'scale(.992)' }, { transform: 'none' }], { spring: S.pop });
  const t = toast(`${icon('check', 15)}<span>Copied · Saved to Downloads</span><span class="sep"></span>
    <button class="tbtn" data-send>${icon('send', 14)}Send to AI</button><button class="tbtn" data-x aria-label="Dismiss">${icon('x', 14)}</button>`, 6000);
  t.querySelector('[data-send]').onclick = () => { openPanel(true); agentNote(`Sent a full-page screenshot of <b>${hostOf(s.url)}</b> (1280 × ${Math.round(s.h / 1.5)}) to Claude.`); };
}

// ------------------------------------------------------------------ hide distractions (Helm Core)
function pickMode() {
  const tid = focused(), s = site(tid), pane = $(`#panes > .pane[data-pane="${state.focus}"]`);
  const page = pane && $(':scope > .pane-in:not(.leaving) .page', pane); if (!page) return;
  if (!s.targets) toast(`${icon('eye-off', 15)}<span class="muted">Hover anything on the page, then click to hide it</span>`);
  const doc = $('.doc', page);
  const ov = document.createElement('div'); ov.className = 'pick'; ov.innerHTML = '<div class="hl" hidden><span></span></div>'; doc.append(ov);
  const hint = toast(`${icon('mouse-pointer-2', 15)}<span>Click something to hide it on <b>${hostOf(s.url)}</b></span><span class="muted">esc to stop</span>`, 60000);
  const hl = $('.hl', ov);
  let cur = null;
  const targets = (s.targets || []).filter((t) => !(state.hidden[tid] || []).includes(t.id));
  const at = (e) => { const r = doc.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.width * W;
    return targets.find((t) => x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h); };
  ov.onpointermove = (e) => {
    const nu = at(e); if (nu === cur) return; cur = nu; hl.hidden = !cur; if (!cur) return;
    const k = doc.getBoundingClientRect().width / W;
    Object.assign(hl.style, { width: cur.w * k + 'px', height: cur.h * k + 'px', transform: `translate(${cur.x * k}px, ${cur.y * k}px)` });
    hl.firstChild.textContent = `Hide ${cur.label.toLowerCase()}`;
    animate(hl, [{ opacity: 0.4 }, { opacity: 1 }], { duration: 160 });
  };
  const stop = () => { ov.remove(); dismissToast(hint); removeEventListener('keydown', esc, true); };
  const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); stop(); } };
  addEventListener('keydown', esc, true);
  ov.onclick = async () => {
    if (!cur) return; const t = cur; stop();
    const el = t.slice && $(`[data-slice="${t.id}"]`, doc);
    (state.hidden[tid] ||= []).push(t.id);
    if (el) {
      // fold the banner away (transform + opacity), then close the gap: the content below glides up
      el.style.transformOrigin = '50% 0';
      await done(animate(el, [{ opacity: 1, transform: 'perspective(700px) rotateX(0)' }, { opacity: 0, transform: 'perspective(700px) rotateX(-80deg)' }], { duration: 300, easing: EASE.inOut, fill: 'forwards' }));
      const h = el.getBoundingClientRect().height, next = el.nextElementSibling;
      el.remove(); $('.pane-in:not(.leaving)', pane).dataset.sig = contentSig(tid);
      if (next) animate(next, [{ transform: `translateY(${h}px)` }, { transform: 'none' }], { spring: S.glide });
    } else renderView();
    renderToolbar();
    const tt = toast(`${icon('eye-off', 15)}<span>Hidden on ${hostOf(s.url)}. Helm will keep it hidden.</span><span class="sep"></span><button class="tbtn" data-undo>Undo</button>`, 6000);
    tt.querySelector('[data-undo]').onclick = () => { state.hidden[tid] = state.hidden[tid].filter((x) => x !== t.id); renderView(); renderToolbar(); dismissToast(tt); };
  };
}

// ------------------------------------------------------------------ picture in picture (transform-positioned, springs to corners)
const pip = { x: 0, y: 0, corner: 'br', anim: null };
const pipEl = () => $('#pip');
// PiP corners sit inside the page area (never over the sidebar or the toolbar), 14 px in from the card edge.
function pipCornerXY(corner, w = pipEl().offsetWidth, h = pipEl().offsetHeight) {
  const wr = $('#win').getBoundingClientRect(), v = $('#view').getBoundingClientRect(), m = 14;
  const L = v.left - wr.left + m, T = v.top - wr.top + m, R = v.right - wr.left - w - m, B = v.bottom - wr.top - h - m;
  return { x: corner.includes('r') ? R : L, y: corner.includes('b') ? B : T };
}
function setPipXY(x, y) { pip.x = x; pip.y = y; pipEl().style.transform = `translate3d(${x}px, ${y}px, 0)`; }
function openPip(tid, auto = false) {
  state.pipTab = tid; const s = site(tid), el = pipEl();
  const f = $('#pipFrame'); f.style.backgroundImage = `url(assets/pages/${s.page})`; f.style.backgroundSize = '160% auto'; f.style.backgroundPosition = '45% 9%';
  const wasOpen = el.classList.contains('open');
  el.classList.add('open'); el.classList.remove('paused'); el.getAnimations().forEach((a) => a.cancel());
  setPipIcons(); renderToolbar();
  const c = pipCornerXY(pip.corner); setPipXY(c.x, c.y);
  if (!wasOpen) {
    const pane = $(`#panes > .pane[data-pane="${state.focus}"]`), wr = $('#win').getBoundingClientRect(), pr = pane?.getBoundingClientRect();
    if (auto && pr) {   // the video leaves the page and flies into the corner
      const k = pr.width / el.offsetWidth;
      animate(el, [{ transform: `translate3d(${pr.left - wr.left}px, ${pr.top - wr.top}px, 0) scale(${k})`, opacity: 0.25 },
        { transform: `translate3d(${c.x}px, ${c.y}px, 0)`, opacity: 1 }], { spring: S.glide });
    } else animate(el, [{ transform: `translate3d(${c.x}px, ${c.y + 18}px, 0) scale(.9)`, opacity: 0 }, { transform: `translate3d(${c.x}px, ${c.y}px, 0)`, opacity: 1 }], { spring: S.pop });
  }
  if (auto) toast(`${icon('picture-in-picture-2', 15)}<span>Video kept playing in picture-in-picture</span><span class="sep"></span><button class="tbtn" data-back>Back to tab</button>`).querySelector('[data-back]').onclick = () => openTab(tid);
}
function closePip() {
  state.pipTab = null; const el = pipEl(); if (!el.classList.contains('open')) return renderToolbar();
  done(animate(el, [{ transform: `translate3d(${pip.x}px, ${pip.y}px, 0)`, opacity: 1 }, { transform: `translate3d(${pip.x + el.offsetWidth * 0.05}px, ${pip.y + 12}px, 0) scale(.9)`, opacity: 0 }],
    { duration: 160, easing: EASE.exit, fill: 'forwards' })).then(() => { if (!state.pipTab) { el.classList.remove('open'); el.getAnimations().forEach((a) => a.cancel()); } });
  renderToolbar();
}
function setPipIcons() {
  const paused = pipEl().classList.contains('paused');
  $('#pipPlay').innerHTML = icon(paused ? 'play' : 'pause', 20); $('#pipPlay').setAttribute('aria-label', paused ? 'Play' : 'Pause');
}
function wirePip() {
  $('#pipClose').innerHTML = icon('x', 16); $('#pipBack10').innerHTML = icon('skip-back', 17); $('#pipFwd10').innerHTML = icon('skip-forward', 17);
  $('#pipClose').onclick = (e) => { e.stopPropagation(); closePip(); };
  $('#pipPlay').onclick = (e) => { e.stopPropagation(); pipEl().classList.toggle('paused'); setPipIcons(); };
  $('#pipFrame').ondblclick = () => state.pipTab && openTab(state.pipTab);
  const el = pipEl(), win = $('#win');
  // Drag to move: it follows the finger 1:1, then a toss projects the release
  // velocity forward, picks the nearest corner and springs there with that velocity.
  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    const resizing = e.target.id === 'pipResize';
    el.getAnimations().forEach((a) => a.cancel()); pip.springing = false;
    const sx = e.clientX, sy = e.clientY, x0 = pip.x, y0 = pip.y, w0 = el.offsetWidth, h0 = el.offsetHeight;
    const samples = [[performance.now(), sx, sy]];
    el.setPointerCapture(e.pointerId); el.style.willChange = 'transform';
    const move = (ev) => {
      if (resizing) { const w = clamp(w0 + (sx - ev.clientX), 240, 640); el.style.width = w + 'px'; setPipXY(x0 + (w0 - w), y0 + (h0 - el.offsetHeight)); return; }
      setPipXY(x0 + ev.clientX - sx, y0 + ev.clientY - sy);
      samples.push([performance.now(), ev.clientX, ev.clientY]); if (samples.length > 5) samples.shift();
    };
    const up = () => {
      el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.style.willChange = '';
      if (resizing) return;
      const [t0, ax, ay] = samples[0], [t1, bx, by] = samples[samples.length - 1], dt = Math.max(16, t1 - t0) / 1000;
      const vx = (bx - ax) / dt, vy = (by - ay) / dt;
      const px = pip.x + vx * 0.14 + el.offsetWidth / 2, py = pip.y + vy * 0.14 + el.offsetHeight / 2;
      const v = $('#view').getBoundingClientRect(), wr = win.getBoundingClientRect();
      pip.corner = (py > v.top - wr.top + v.height / 2 ? 'b' : 't') + (px > v.left - wr.left + v.width / 2 ? 'r' : 'l');
      const c = pipCornerXY(pip.corner), now = performance.now();
      const X = new M.SpringValue(pip.x, S.toss), Y = new M.SpringValue(pip.y, S.toss);
      X.set(c.x, now, { velocity: vx }); Y.set(c.y, now, { velocity: vy });
      pip.springing = true; el.style.willChange = 'transform';
      M.tick((t) => { if (!pip.springing) return false; setPipXY(X.read(t)[0], Y.read(t)[0]); const live = !(X.done && Y.done); if (!live) el.style.willChange = ''; return live; });
    };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up);
  });
}

// ------------------------------------------------------------------ downloads (parallel); built once, then updated in place
const dl = { segs: [0, 0, 0, 0, 0, 0], speed: [1.1, 0.8, 1.3, 0.9, 1.2, 1.0], done: null };
function buildDownloads() {
  $('#dlPop').innerHTML = `<h3>${icon('download', 15)}Downloads<span data-dl-state>1 in progress</span></h3>
    <div class="dl" data-dl-main><div class="file">${icon('file-archive', 17)}</div><div style="min-width:0"><b>Xcode_27.xip</b><small data-dl-text></small></div>
      <div class="segs">${dl.segs.map((_, i) => `<i style="--i:${i}"><b></b></i>`).join('')}</div></div>
    <div class="dl done"><div class="file">${icon('file-archive', 17)}</div><div style="min-width:0"><b>helm_158.0.8127.88_arm64-macos.dmg</b><small>98.3 MB · Done</small></div></div>
    <div class="note">${icon('gauge', 14)}Helm splits big downloads into 6 parallel connections.</div>`;
  const ring = `${icon('download', 16)}<svg class="ring" width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="none" stroke="oklch(0.3 0.01 275)" stroke-width="1.5"/><circle class="p" cx="12" cy="12" r="11" fill="none" stroke="oklch(0.64 0.21 266)" stroke-width="1.5" stroke-dasharray="0 69.1" stroke-linecap="round"/></svg>`;
  $$('.sb-foot [data-act="dl"]').forEach((b) => (b.innerHTML = ring));
}
function updateDownloads() {
  const main = $('[data-dl-main]'); if (!main) return;
  const total = dl.segs.reduce((a, b) => a + b, 0) / 6, isDone = total >= 100, open = $('#dlPop').classList.contains('open');
  main.classList.toggle('done', isDone);
  $$('.segs i', main).forEach((el, i) => { el.firstChild.style.setProperty('--p', Math.min(1, dl.segs[i] / 100)); el.classList.toggle('full', dl.segs[i] >= 100); });
  const text = $('[data-dl-text]', main);
  if (isDone !== dl.done) {
    dl.done = isDone; $('[data-dl-state]').textContent = isDone ? 'All done' : '1 in progress';
    text.innerHTML = isDone ? '12.4 GB · Done' : `<span data-n="got">0.0</span> of 12.4 GB · <span data-n="speed">180</span> MB/s · <span data-n="left">11</span> min left`;
  }
  if (!isDone) {
    const vals = { got: 12.4 * total / 100, speed: 170 + Math.random() * 30, left: Math.max(1, Math.round((100 - total) / 9)) };
    const fmts = { got: (v) => v.toFixed(1), speed: (v) => Math.round(v).toString(), left: (v) => Math.round(v).toString() };
    for (const k of Object.keys(vals)) { const el = $(`[data-n="${k}"]`, text); if (open) M.tickNumber(el, vals[k], { fmt: fmts[k], duration: 460 }); else el.textContent = fmts[k](vals[k]); }
  }
  const ring = Math.min(100, total);
  $$('.sb-foot [data-act="dl"] .p').forEach((c) => c.setAttribute('stroke-dasharray', `${isDone ? 0 : (ring / 100) * 69.1} 69.1`));
}
setInterval(() => {
  if (dl.segs.every((p) => p >= 100)) { setTimeout(() => (dl.segs = [0, 0, 0, 0, 0, 0]), 4000); return updateDownloads(); }
  dl.segs = dl.segs.map((p, i) => Math.min(100, p + dl.speed[i] * (0.6 + Math.random() * 0.8)));
  updateDownloads();
}, 500);

// ------------------------------------------------------------------ popovers (scale from their anchor)
function closePops(except) {
  for (const p of $$('.pop.open')) {
    if (p === except || p._closing) continue;
    const a = animate(p, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.96)' }], { duration: 130, easing: EASE.exit, fill: 'forwards' });
    p._closing = a || true;
    done(a).then(() => { if (p._closing !== (a || true)) return; p._closing = null; p.classList.remove('open'); p.getAnimations().forEach((x) => x.cancel()); });
  }
}
function togglePop(pop, anchor, place = 'below') {
  const wasOpen = pop.classList.contains('open') && !pop._closing;
  closePops(); if (wasOpen) return;
  pop._closing = null; pop.getAnimations().forEach((x) => x.cancel());
  const wr = $('#win').getBoundingClientRect(), ar = anchor.getBoundingClientRect();
  pop.classList.add('open');
  if (place === 'above') { pop.style.left = ar.left - wr.left + 'px'; pop.style.top = 'auto'; pop.style.bottom = wr.bottom - ar.top + 8 + 'px'; }
  else if (place === 'right') { pop.style.bottom = 'auto'; pop.style.top = ar.top - wr.top - 6 + 'px'; pop.style.left = ar.right - wr.left + 10 + 'px'; }
  else { pop.style.bottom = 'auto'; pop.style.top = ar.bottom - wr.top + 8 + 'px'; pop.style.left = clamp(ar.right - wr.left - pop.offsetWidth, 8, wr.width - pop.offsetWidth - 12) + 'px'; }
  const pr = pop.getBoundingClientRect();
  pop.style.transformOrigin = `${clamp(ar.left + ar.width / 2 - pr.left, 0, pr.width)}px ${clamp(ar.top + ar.height / 2 - pr.top, 0, pr.height)}px`;
  animate(pop, [{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { spring: S.pop });
  $$('.pop-item, .dl', pop).forEach((it, i) => animate(it, [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { spring: S.pop, delay: 30 + i * 22 }));
  if (pop.id === 'splitPop') splitPill?.sync({ jump: true });
  if (pop.id === 'dlPop') updateDownloads();
}
function renderSplitPop() {
  const lay = (n, label, svg) => `<button class="pop-item" data-layout="${n}" aria-selected="${state.layout === n}"><span class="ico">${svg}</span><span class="lbl">${label}</span><span class="k"><kbd>⌃</kbd><kbd>${n}</kbd></span></button>`;
  const g = (rects) => `<svg width="14" height="11" viewBox="0 0 16 12">${rects.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="currentColor" opacity=".9"/>`).join('')}</svg>`;
  $('#splitItems').innerHTML = lay(1, 'One page', g([[0, 0, 16, 12]])) + lay(2, 'Side by side', g([[0, 0, 7.5, 12], [8.5, 0, 7.5, 12]]))
    + lay(3, 'One big, two stacked', g([[0, 0, 7.5, 12], [8.5, 0, 7.5, 5.5], [8.5, 6.5, 7.5, 5.5]])) + lay(4, 'Grid of four', g([[0, 0, 7.5, 5.5], [8.5, 0, 7.5, 5.5], [0, 6.5, 7.5, 5.5], [8.5, 6.5, 7.5, 5.5]]));
}

// ------------------------------------------------------------------ stage morphs (sidebar collapse, agent panel)
const paneContents = () => $$('#panes > .pane > .pane-in');
const fitOf = (c) => (c.querySelector(':scope > .ntp') ? 'none' : 'width');   // pages reflow with width; the new tab page keeps its size
function captureToolbar() { return state.ui === 'top' ? { tb: M.capture($('#toolbar')), tabs: M.capture($('#tabs')), url: $('#url').getBoundingClientRect() } : null; }
function playToolbar(c) {
  if (!c) return;
  M.play(c.tb, { spring: S.glide, axis: 'x' }); M.play(c.tabs, { spring: S.glide, axis: 'x' });
  const url = $('#url'); M.cancelAnims(url);
  M.morph(url, c.url, url.getBoundingClientRect(), $$(':scope > :not(.fr)', url), { fit: 'none' });
}
function openPanel(open = $('#win').dataset.panel !== 'open', { focus = true } = {}) {
  const win = $('#win'), agent = $('#agent'), view = $('#view');
  if ((win.dataset.panel === 'open') === open) return;
  const from = view.getBoundingClientRect(), tb = ready ? captureToolbar() : null;
  agent.getAnimations().forEach((a) => a.cancel()); agent.classList.remove('leaving');
  win.dataset.panel = open ? 'open' : 'closed'; $$('[data-act="agent"]').forEach((b) => b.setAttribute('aria-pressed', open));
  if (open) {
    if (!$('#agBody').children.length) agentIdle();
    animate(agent, [{ opacity: 0, transform: 'translateX(48px)' }, { opacity: 1, transform: 'none' }], { spring: S.glide });
  } else {
    agent.classList.add('leaving');
    done(animate(agent, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(48px)' }], { duration: 200, easing: EASE.exit, fill: 'forwards' }))
      .then(() => { if (win.dataset.panel !== 'open') { agent.classList.remove('leaving'); agent.getAnimations().forEach((a) => a.cancel()); } });
  }
  if (ready) { M.morph(view, from, view.getBoundingClientRect(), paneContents(), { fit: fitOf }); playToolbar(tb); }
  if (open && focus) $('#prompt').focus({ preventScroll: true });
}
function toggleSidebar() {
  if (state.ui === 'top') return;
  const win = $('#win'), sb = $('#sidebar'), view = $('#view');
  const collapsing = win.dataset.sidebar === 'open';
  const from = view.getBoundingClientRect();
  sb.getAnimations().forEach((a) => a.cancel());
  if (collapsing) {
    sb.classList.add('leaving'); win.dataset.sidebar = 'collapsed';
    done(animate(sb, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-28px)' }], { duration: 190, easing: EASE.exit, fill: 'forwards' }))
      .then(() => { if (win.dataset.sidebar !== 'open') { sb.classList.remove('leaving'); sb.getAnimations().forEach((a) => a.cancel()); } });
  } else {
    if (peekWatch) { win.removeEventListener('pointermove', peekWatch); peekWatch = null; }
    sb.classList.remove('leaving'); win.dataset.sidebar = 'open';
    animate(sb, [{ opacity: 0, transform: 'translateX(-28px)' }, { opacity: 1, transform: 'none' }], { spring: S.glide, delay: 20 });
    sidePill?.sync({ jump: true });
  }
  M.morph(view, from, view.getBoundingClientRect(), paneContents(), { fit: fitOf });
}
// Peek: the left edge slides the sidebar out as a floating panel. It closes when
// the pointer moves clearly past its right edge (not on the first stray leave).
let peekWatch = null;
function peek(on) {
  const win = $('#win'), sb = $('#sidebar');
  if (on && win.dataset.sidebar === 'collapsed') {
    sb.getAnimations().forEach((a) => a.cancel()); win.dataset.sidebar = 'peek'; sidePill?.sync({ jump: true });
    sb.style.transformOrigin = '0 50%';
    animate(sb, [{ opacity: 0, transform: 'translateX(-18px) scale(.98)' }, { opacity: 1, transform: 'none' }], { spring: S.pop });
    peekWatch = (e) => { if (e.clientX > sb.getBoundingClientRect().right + 24) peek(false); };
    win.addEventListener('pointermove', peekWatch);
  } else if (!on && win.dataset.sidebar === 'peek') {
    win.removeEventListener('pointermove', peekWatch); peekWatch = null;
    done(animate(sb, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-14px) scale(.985)' }], { duration: 150, easing: EASE.exit, fill: 'forwards' }))
      .then(() => { if (win.dataset.sidebar === 'peek' && !peekWatch) { win.dataset.sidebar = 'collapsed'; sb.getAnimations().forEach((a) => a.cancel()); } });
  }
}

// ------------------------------------------------------------------ agent panel
let mainBoat = null, run = null;
function agentIdle() {
  $('#agBody').innerHTML = `<div class="ag-hero"><div class="boat" id="agBoat"></div><div><div class="task">What should Claude do?</div>
    <div class="status">It works in your tabs while you keep browsing. You approve anything sensitive.</div></div></div>
    <div class="ag-chips">
      <button class="chip" data-ask="Star the helm repo on GitHub">${icon('star', 14)}Star the helm repo on GitHub</button>
      <button class="chip" data-ask="Summarize this page">${icon('sparkles', 14)}Summarize this page</button>
      <button class="chip" data-ask="Compare the tabs in Helm build">${icon('columns-3', 14)}Compare the tabs in Helm build</button></div>`;
  mainBoat?.destroy(); mainBoat = boat($('#agBoat'), 'listening', { follow: true });
  $$('#agBody .chip').forEach((c, i) => animate(c, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { spring: S.pop, delay: 120 + i * 40 }));
}
function agentNote(html) {
  if (!$('#agBody .steps')) { $('#agBody').innerHTML = `<div class="ag-hero"><div class="boat" id="agBoat"></div><div><div class="task">Screenshot attached</div><div class="status">Ask Claude about it below.</div></div></div><ul class="steps"></ul>`; mainBoat?.destroy(); mainBoat = boat($('#agBoat'), 'screenshot'); }
  const li = stepEl(`<span class="mark-s">${icon('camera', 13)}</span><span class="what">${html}</span>`, 'done'); $('#agBody .steps').append(li); stepIn(li);
  $('#prompt').focus();
}
function setAgent(status) {
  if (state.agent) state.agent.status = status;
  renderChrome();
  $$('#panes > .pane:not(.ghost-out)').forEach((p) => syncAgentRim(p, p.dataset.tid));
}
const stepEl = (inner, s) => { const li = document.createElement('li'); li.className = 'step'; li.dataset.s = s; li.innerHTML = inner + '<i class="line"></i>'; return li; };
function stepIn(li) {
  animate(li, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { spring: S.pop });
  const prev = li.previousElementSibling?.querySelector('.line');
  if (prev) animate(prev, [{ transform: 'scaleY(0)' }, { transform: 'none' }], { spring: S.glide });
}
function addStep(text, sub = '', s = 'run') {
  const li = stepEl(`<span class="mark-s">${icon(s === 'run' ? 'circle-dashed' : s === 'wait' ? 'hand' : 'check', 13)}</span><span class="what">${text}${sub ? `<small>${sub}</small>` : ''}</span>`, s);
  $('#agBody .steps').append(li); stepIn(li); li.scrollIntoView({ block: 'nearest', behavior: REDUCED ? 'auto' : 'smooth' }); return li;
}
// the check mark draws itself and the circle lands with a small bounce
const finish = (li, text, glyph) => {
  li.dataset.s = 'done'; const m = $('.mark-s', li);
  m.innerHTML = glyph ? icon(glyph, 13) : M.checkSvg(13);
  bounceIn(m, 0, 0.6);
  if (text) $('.what', li).firstChild.textContent = text;
};

// Ghost cursor driving a page. Coordinates are in capture pixels (1920 wide).
function paneOf(tid) { return $(`#panes > .pane[data-tid="${tid}"]:not(.ghost-out)`); }
function docOf(tid) { const p = paneOf(tid); return p && $(':scope > .pane-in:not(.leaving) .doc', p); }
async function ghostTo(tid, x, y, { click = false, label = 'Claude' } = {}) {
  const doc = docOf(tid); if (!doc) return; const page = doc.parentElement;
  let g = $('.ghost', doc);
  const k = doc.getBoundingClientRect().width / W;
  if (!g) { g = document.createElement('div'); g.className = 'ghost';
    g.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24"><path d="M4 3l16 7.5-6.6 2.1L11 19.5z" fill="#fff" stroke="#0A0A0C" stroke-width="1.6" stroke-linejoin="round"/></svg><span class="tag">${label}</span>`;
    g.style.transform = `translate(${doc.clientWidth * 0.5}px, ${page.scrollTop + 80}px)`; doc.append(g);
    animate(g, [{ opacity: 0, transform: g.style.transform + ' scale(.6)' }, { opacity: 1, transform: g.style.transform }], { spring: S.bounce });
    await sleep(30); }
  const ty = y * k; if (ty < page.scrollTop + 40 || ty > page.scrollTop + page.clientHeight - 60) page.scrollTo({ top: Math.max(0, ty - page.clientHeight / 3), behavior: REDUCED ? 'auto' : 'smooth' });
  await sleep(REDUCED ? 0 : 260);
  const from = g.style.transform; const to = `translate(${x * k - 4}px, ${y * k - 3}px)`;
  await done(animate(g, [{ transform: from }, { transform: to }], { duration: 640, easing: EASE.inOut, fill: 'forwards' }));
  g.style.transform = to; g.getAnimations().forEach((a) => a.cancel());
  if (click) {
    animate(g, [{ transform: to }, { transform: to + ' scale(.82)', offset: 0.35 }, { transform: to }], { duration: 260, easing: EASE.outQuint });
    const r = document.createElement('div'); r.className = 'ripple'; r.style.left = x * k + 'px'; r.style.top = y * k + 'px'; doc.append(r);
    done(animate(r, [{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 560, easing: EASE.outQuint, fill: 'forwards' })).then(() => r.remove());
    await sleep(260);
  }
}
function overlayOn(tid, html, x, y, w, h, cls = '') {
  const doc = docOf(tid); if (!doc) return; const s = site(tid); const el = document.createElement('div');
  el.className = cls; el.style.cssText = `position:absolute;left:${x / W * 100}%;top:${y / s.h * 100}%;width:${w / W * 100}%;height:${h / s.h * 100}%;`;
  el.innerHTML = html; doc.append(el); return el;
}
async function navigate(tid, siteId) { state.tabs[tid].site = siteId; pendingBounce.add(tid); render(); await sleep(250); }

async function runAgent(prompt) {
  openPanel(true, { focus: false });
  if (run) return;
  const tid = T.github.id;
  if (!state.tabs[tid]) { toast('<span class="muted">The GitHub tab is closed</span>'); return; }
  run = { cancelled: false };
  const guard = () => { if (run?.cancelled) throw new Error('stopped'); };
  $('#agStop').hidden = false;
  $('#agBody').innerHTML = `<div class="ag-hero"><div class="boat" id="agBoat"></div><div><div class="task">${prompt}</div><div class="status" id="agStatus">Working in github.com</div></div></div><ul class="steps"></ul>`;
  animate($('#agBody .ag-hero'), [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { spring: S.pop });
  mainBoat?.destroy(); mainBoat = boat($('#agBoat'), 'thinking');
  try {
    if (!state.panes.includes(tid)) openTab(tid);
    state.agent = { tabId: tid, status: 'run' }; setAgent('run');
    let s = addStep('Reading the repo page', 'github.com/tanishqagg-dev/helm');
    await ghostTo(tid, 900, 520); await sleep(500); await ghostTo(tid, 1300, 980); guard(); finish(s);
    mainBoat?.set('working');
    s = addStep('Starring needs a signed-in account. Opening sign-in', 'click · "Sign in"');
    await ghostTo(tid, 1655, 50, { click: true }); guard(); await navigate(tid, 'ghlogin'); finish(s);
    s = addStep('Typing the username', 'input#login_field');
    await ghostTo(tid, 760, 311, { click: true }); guard();
    const user = overlayOn(tid, `<span style="font:500 1.17cqw Geist, sans-serif;color:#e6edf3;position:absolute;left:3%;top:50%;transform:translateY(-50%)"></span>`, 700, 286, 520, 50);
    for (const ch of 'tanishqagg-dev') { user.firstChild.textContent += ch; await sleep(REDUCED ? 0 : 45); }
    finish(s);
    // the password moment: Claude asks, Helm fills, Claude never sees it
    s = addStep('Needs your saved password for github.com', 'waiting for you', 'wait');
    setAgent('wait'); mainBoat?.set('permission'); $('#agStatus').textContent = 'Waiting for your OK';
    const hl = overlayOn(tid, '', 696, 402, 528, 60, 'fill-hl');
    const answer = await askPermission();
    hl?.remove(); guard();
    if (answer === 'deny') {
      finish(s, 'You said no. Claude stopped and did not sign in.', 'x'); setAgent('done'); mainBoat?.set('shy');
      $('#agStatus').textContent = 'Stopped'; return;
    }
    finish(s, null, 'key-round');
    $('.what', s).innerHTML = `Helm filled your saved password<small>Claude saw "••••••••", never the password</small>`;
    setAgent('run'); mainBoat?.set('working'); $('#agStatus').textContent = 'Working in github.com';
    const dots = overlayOn(tid, `<span style="font:700 1.4cqw Geist, sans-serif;letter-spacing:.23cqw;color:#e6edf3;position:absolute;left:3%;top:50%;transform:translateY(-50%)">••••••••••••</span>`, 700, 406, 520, 52);
    dots && animate(dots.firstChild, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 420, easing: EASE.outQuint });
    await sleep(400);
    s = addStep('Signing in', 'click · "Sign in"');
    await ghostTo(tid, 960, 516, { click: true }); guard(); await sleep(200); await navigate(tid, 'github'); finish(s);
    s = addStep('Starring tanishqagg-dev/helm', 'click · "Star"');
    await ghostTo(tid, 1795, 302, { click: true }); guard();
    const star = overlayOn(tid, `<div style="position:absolute;inset:0;border-radius:6px;background:#212830;display:flex;align-items:center;gap:.47cqw;padding-left:.86cqw;font:600 1.055cqw Geist, sans-serif;color:#e6edf3;box-shadow:inset 0 0 0 1px #3d444d">
      <svg style="width:1.17cqw;height:1.17cqw" viewBox="0 0 24 24" fill="#e3b341" stroke="#e3b341" stroke-width="1.5"><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg>Starred
      <span style="margin-left:auto;margin-right:9px;padding:.08cqw .55cqw;border-radius:9px;background:#3d444d;font-size:.94cqw">1</span></div>`, 1742, 282, 131, 42);
    star && bounceIn($('svg', star), 0, 0.3);
    finish(s); await sleep(300);
    $$('.ghost').forEach((g) => done(animate(g, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' })).then(() => g.remove()));
    state.agent.status = 'done'; setAgent('done'); state.agent = null; renderChrome();
    mainBoat?.set('done'); $('#agStatus').innerHTML = 'Done in <span data-n="secs">0</span> s';
    M.tickNumber($('[data-n="secs"]'), 14, { from: 0, duration: 700 });
    const sum = document.createElement('div'); sum.className = 'summary';
    sum.innerHTML = `<b>Starred tanishqagg-dev/helm.</b> Signed in as tanishqagg-dev with your saved password. Claude never saw it: Helm filled the field itself.`;
    $('#agBody').append(sum); animate(sum, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { spring: S.pop });
    sum.scrollIntoView({ block: 'nearest', behavior: REDUCED ? 'auto' : 'smooth' });
    setTimeout(() => mainBoat?.set('celebrate'), 1400);
  } catch (e) {
    if (e.message !== 'stopped') throw e;
    $('#agStatus').textContent = 'Stopped by you'; mainBoat?.set('still'); if (state.agent) setAgent('done'); state.agent = null; renderChrome();
  } finally {
    $$('.ghost').forEach((g) => g.remove()); $('#agStop').hidden = true; run = null;
  }
}
function askPermission() {
  return new Promise((resolve) => {
    const card = document.createElement('div'); card.className = 'ask';
    card.innerHTML = `<span class="breath"></span><span class="pulse"></span><span class="need">${icon('key-round', 13)}Needs you</span>
      <p><b>Claude wants to sign in to github.com</b> as tanishqagg-dev with your saved password.</p>
      <div class="fine">${icon('lock', 13)}<span>Helm types the password into the page. Claude only sees dots, and the password never leaves this Mac.</span></div>
      <div class="acts"><button class="btn primary" data-a="once">Allow once</button><button class="btn" data-a="always">Always for github.com</button><button class="btn ghost-b" data-a="deny">Deny</button></div>`;
    $('#agBody').append(card); card.scrollIntoView({ block: 'nearest', behavior: REDUCED ? 'auto' : 'smooth' });
    card.style.transformOrigin = '50% 0';
    animate(card, [{ opacity: 0, transform: 'translateY(12px) scale(.97)' }, { opacity: 1, transform: 'none' }], { spring: S.pop });
    // one attention pulse, then the Ember glow keeps breathing (CSS)
    animate($('.pulse', card), [{ opacity: 0.9, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.07)' }], { duration: 760, easing: EASE.outExpo, delay: 280 });
    $$('.acts .btn', card).forEach((b, i) => animate(b, [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { spring: S.pop, delay: 120 + i * 40 }));
    const finishCard = (a) => {
      removeEventListener('keydown', key);
      done(animate(card, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.97)' }], { duration: 160, easing: EASE.exit, fill: 'forwards' })).then(() => card.remove());
      resolve(a);
    };
    card.onclick = (e) => { const b = e.target.closest('[data-a]'); if (b) finishCard(b.dataset.a); };
    const key = (e) => { if (e.key === 'Enter' && !e.target.closest('textarea,input')) finishCard('once'); }; addEventListener('keydown', key);
    if (run) run.reject = () => finishCard('deny');
  });
}

// ------------------------------------------------------------------ command bar (⌘E)
const fuzzy = (q, s) => { if (!q) return 1; q = q.toLowerCase(); s = s.toLowerCase(); if (s.includes(q)) return 2 + q.length / s.length; let i = 0; for (const c of s) if (c === q[i]) i++; return i === q.length ? 1 : 0; };
function commands(q) {
  const actions = [
    { id: 'shot', ico: 'camera', label: 'Screenshot full page', alias: 'ss capture', run: screenshot },
    { id: 'hide', ico: 'eye-off', label: 'Hide something on this page', alias: 'distraction focus clean', run: pickMode },
    { id: 'pip', ico: 'picture-in-picture-2', label: 'Picture in picture', alias: 'pip video float', run: () => togglePipCmd() },
    { id: 's2', ico: 'columns-2', label: 'Split view: side by side', alias: 'split two', run: () => setLayout(2) },
    { id: 's3', ico: 'layout-panel-left', label: 'Split view: one big, two stacked', alias: 'split three', run: () => setLayout(3) },
    { id: 's4', ico: 'layout-grid', label: 'Split view: grid of four', alias: 'split four 4', run: () => setLayout(4) },
    { id: 's1', ico: 'square', label: 'Single page', alias: 'unsplit one', run: () => setLayout(1) },
    { id: 'new', ico: 'plus', label: 'New tab', alias: 'open', keys: ['⌘', 'T'], run: newTab },
    { id: 'sb', ico: 'panel-left', label: 'Toggle sidebar', alias: 'hide show', keys: ['⌘', 'S'], run: toggleSidebar },
    { id: 'agent', ico: 'sparkles', label: 'Agent panel', alias: 'ai claude', keys: ['⌘', 'J'], run: () => openPanel() },
    { id: 'dl', ico: 'download', label: 'Downloads', alias: 'files', run: () => openDownloads() },
    { id: 'folders', ico: 'folder', label: state.folderMode ? 'Turn off folders' : 'Turn on folders', alias: 'group organise organize', run: () => setFolders(!state.folderMode) },
    { id: 'ui', ico: state.ui === 'top' ? 'panel-left' : 'rows-2', label: state.ui === 'top' ? 'Switch to sidebar tabs' : 'Switch to top tabs', alias: 'layout look horizontal vertical', run: () => setUi(state.ui === 'top' ? 'sidebar' : 'top') },
  ];
  const tabs = allTabIds().map((tid) => ({ id: 'tab:' + tid, fav: site(tid), label: site(tid).title, sub: site(tid).url ? hostOf(site(tid).url) : '', run: () => openTab(tid) }));
  const score = (c) => Math.max(fuzzy(q, c.label), fuzzy(q, c.alias || ''), fuzzy(q, c.sub || ''));
  const A = actions.map((c) => ({ ...c, s: score(c) })).filter((c) => c.s > 0).sort((a, b) => b.s - a.s);
  const B = tabs.map((c) => ({ ...c, s: score(c) })).filter((c) => c.s > 0).sort((a, b) => b.s - a.s);
  const ask = { id: 'ask', ask: true, label: q ? `Ask Claude: “${q}”` : 'Ask Claude to do something in this tab', run: () => runAgent(q || 'Star the helm repo on GitHub') };
  const groups = [];
  groups.push(['Ask', [ask]]);
  if (A.length) groups.push(['Helm', q ? A : A.slice(0, 6)]);
  if (B.length) groups.push(['Tabs', q ? B.slice(0, 6) : B.slice(0, 4)]);
  if (q && A.length) groups.unshift(groups.splice(1, 1)[0]); // a matching action beats "ask"
  return groups;
}
let cmdItems = [], cmdSel = 0;
function renderCmd({ jump = false } = {}) {
  const q = $('#cmdInput').value.trim(); const groups = commands(q); cmdItems = groups.flatMap(([, items]) => items);
  cmdSel = Math.min(cmdSel, cmdItems.length - 1);
  let n = 0;
  $('#cmdItems').innerHTML = groups.map(([name, items]) => `<div class="cmd-group">${name}</div>` + items.map((c) => {
    const i = n++;
    const ico = c.ask ? `<span class="ico boat" data-boatslot></span>` : c.fav ? `<span class="ico">${favImg(c.fav, '')}</span>` : `<span class="ico">${icon(c.ico, 14)}</span>`;
    return `<button class="cmd-item ${c.ask ? 'ask-item' : ''}" role="option" data-i="${i}" data-key="${c.id}" aria-selected="${i === cmdSel}">${ico}<span class="lbl">${c.label}${c.sub ? `<em>${c.sub}</em>` : ''}</span>
      ${c.keys ? `<span class="k">${c.keys.map((k) => `<kbd>${k}</kbd>`).join('')}</span>` : `<span class="k enter"><kbd>↵</kbd></span>`}</button>`;
  }).join('')).join('');
  const slot = $('[data-boatslot]'); if (slot) { slot.innerHTML = ''; boat(slot, 'still'); }
  cmdPill?.sync({ jump });
}
function selectCmd(i) {
  cmdSel = i; $$('.cmd-item').forEach((x) => x.setAttribute('aria-selected', +x.dataset.i === cmdSel));
  const el = $(`.cmd-item[data-i="${cmdSel}"]`); el?.scrollIntoView({ block: 'nearest' }); cmdPill?.select(el);
}
function openCmd(prefill = '', from = null) {
  const layer = $('#cmd'), box = $('.cmd-box', layer), bloom = $('.cmd-bloom', layer), scrim = $('#cmdScrim');
  const wasOpen = layer.classList.contains('open') && !layer._closing;
  [box, bloom, scrim].forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
  layer._closing = null; layer.classList.add('open');
  $('#cmdInput').value = prefill; cmdSel = 0; renderCmd({ jump: true }); $('#cmdInput').focus(); $('#cmdInput').select();
  if (wasOpen) return;
  // it grows out of whatever opened it (the address pill, the toolbar field, or the top centre)
  const br = box.getBoundingClientRect(), ar = from?.getBoundingClientRect();
  box.style.transformOrigin = ar ? `${clamp(ar.left + ar.width / 2 - br.left, -160, br.width + 160)}px ${clamp(ar.top + ar.height / 2 - br.top, -120, 40)}px` : '50% 0';
  animate(box, [{ opacity: 0, transform: 'scale(.9)', filter: 'blur(10px)' }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }], { spring: S.pop });
  animate(bloom, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 0.5, transform: 'none' }], { duration: 700, easing: EASE.outExpo });
  animate(scrim, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: EASE.outQuint });
  $$('#cmdItems > *', layer).slice(0, 10).forEach((el, i) => animate(el, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { spring: S.pop, delay: 30 + i * 16 }));
  cmdRing?.force(null);
}
function closeCmd() {
  const layer = $('#cmd'); if (!layer.classList.contains('open') || layer._closing) return;
  const box = $('.cmd-box', layer), bloom = $('.cmd-bloom', layer), scrim = $('#cmdScrim');
  const a = animate(box, [{ opacity: 1, transform: 'none', filter: 'blur(0px)' }, { opacity: 0, transform: 'scale(.97)', filter: 'blur(4px)' }], { duration: 150, easing: EASE.exit, fill: 'forwards' });
  animate(bloom, [{ opacity: 0.5 }, { opacity: 0 }], { duration: 150, fill: 'forwards' }); animate(scrim, [{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' });
  layer._closing = a || true;
  done(a).then(() => { if (!layer._closing) return; layer.classList.remove('open'); layer._closing = null; [box, bloom, scrim].forEach((el) => el.getAnimations().forEach((x) => x.cancel())); $('#cmdInput').blur(); });
}
function runCmd(i) { const c = cmdItems[i]; if (!c) return; cmdRing?.flash(); setTimeout(closeCmd, 150); c.run(); }
function togglePipCmd() { const p = Object.values(state.tabs).find((t) => t.playing); if (state.pipTab) closePip(); else if (p) openPip(p.id); else toast('<span class="muted">No video is playing</span>'); }

// ------------------------------------------------------------------ view modes
function syncHash() { history.replaceState(null, '', `#ui=${state.ui}&folders=${state.folderMode ? 'on' : 'off'}`); }
function syncSwitcher() {
  $$('#segUi button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.ui === state.ui));
  $$('#segFolders button').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.folders === 'on') === state.folderMode));
  segPills.forEach((p) => p.sync());
}
function setUi(ui) {
  if (ui === state.ui) return;
  const view = $('#view'), from = view.getBoundingClientRect();
  state.ui = ui; $('#win').dataset.ui = ui; $('#win').dataset.sidebar = 'open'; syncHash(); syncSwitcher();
  ready = false; render(); ready = true;   // a new layout: no per-row FLIP, the page card glides instead
  sidePill?.sync({ jump: true }); tabPill?.sync({ jump: true });
  M.morph(view, from, view.getBoundingClientRect(), paneContents(), { fit: fitOf });
  const chrome = ui === 'top' ? [$('#tabstrip'), $('#toolbar')] : [$('#sidebar')];
  chrome.forEach((el, i) => animate(el, [{ opacity: 0, transform: ui === 'top' ? 'translateY(-8px)' : 'translateX(-16px)' }, { opacity: 1, transform: 'none' }], { spring: S.glide, delay: 40 + i * 40 }));
  M.drawIn(chrome[0], 120);
}
function setFolders(on) {
  state.folderMode = on; syncHash(); syncSwitcher();
  enterMode = 'folder'; exitMode = 'folder'; render(); enterMode = exitMode = null;
  toast(`${icon('folder', 15)}<span>${on ? 'Folders on. Group tabs like Codex projects.' : 'Folders off. Pinned and Today, like Arc.'}</span>`, 2600);
}
function openDownloads(anchor) {
  const a = anchor || $$('[data-act="dl"]').find((b) => b.offsetParent);
  togglePop($('#dlPop'), a, state.ui === 'top' ? 'below' : 'above');
}
function toggleFolder(id) {
  const fo = state.folders.find((z) => z.id === id); fo.open = !fo.open;
  enterMode = fo.open ? 'folder' : null; exitMode = 'folder'; renderChrome(); enterMode = exitMode = null;
  const kids = $(`#tree [data-kids="${id}"]`);
  if (kids && !REDUCED) kids.animate([{ transform: 'scaleY(0)' }, { transform: 'none' }], { pseudoElement: '::before', duration: 300, easing: EASE.outQuint });
}

// ------------------------------------------------------------------ wiring
function wire() {
  $('#sbToggle').innerHTML = icon('panel-left-close', 16); $('#sbShow').innerHTML = icon('panel-left', 17);
  $$('[data-nav="back"]').forEach((b) => (b.innerHTML = icon('arrow-left', 16))); $$('[data-nav="fwd"]').forEach((b) => (b.innerHTML = icon('arrow-right', 16)));
  $$('[data-nav="reload"]').forEach((b) => (b.innerHTML = icon('rotate-cw', 15)));
  $('#agClose').innerHTML = icon('x', 16); $('#agStop').innerHTML = icon('circle-stop', 16);
  $('#cmdIcon').innerHTML = icon('search', 17); $('.composer .send').innerHTML = icon('send', 14);
  $$('[data-mark]').forEach((m) => (m.outerHTML = markHtml()));
  $('#splitPop').innerHTML = `<h3>${icon('columns-2', 15)}Split view<span>or drag a tab onto the page</span></h3><div class="pop-list" id="splitList"><div id="splitItems" style="display:contents"></div></div>`;
  boats.foot = boat($('#footBoat'), 'still'); boats.ask = boat($('#askBoat'), 'still');
  $('#win').dataset.ui = state.ui;
  renderPins(); buildDownloads();

  // motion systems
  sidePill = new M.HoverPill($('#tree'), { items: '.row', selected: '.row[data-focus="true"]' });
  tabPill = new M.HoverPill($('#tabs'), { items: '.tab', selected: '.tab[data-focus="true"]' });
  cmdPill = new M.HoverPill($('#cmdList'), { items: '.cmd-item', selected: '.cmd-item[aria-selected="true"]', hover: false });
  splitPill = new M.HoverPill($('#splitList'), { items: '.pop-item', selected: '.pop-item[aria-selected="true"]' });
  segPills = $$('.seg').map((s) => new M.HoverPill(s, { items: 'button', selected: 'button[aria-pressed="true"]', hover: false }));
  sbRing = new M.FluidRing($('#sbUrl'), { rest: 'still' });
  urlRing = new M.FluidRing($('#url'), { rest: 'still', input: $('#urlInput') });
  cmdRing = new M.FluidRing($('#cmdField'), { rest: 'live', input: $('#cmdInput'), settleAfter: 1400 });
  M.magnetic(document, '.icon-btn, .pin, .ask-btn, .send, .brand-lockup, .tile, .btn.primary');
  syncSwitcher();

  // prototype switcher
  $('#segUi').onclick = (e) => { const b = e.target.closest('[data-ui]'); if (b) setUi(b.dataset.ui); };
  $('#segFolders').onclick = (e) => { const b = e.target.closest('[data-folders]'); if (b) setFolders(b.dataset.folders === 'on'); };
  $('#showNtp').onclick = () => newTab();
  $$('[data-home]').forEach((b) => b.addEventListener('click', () => { $$('.glyph', b).forEach((g) => { g.classList.remove('flutter-now'); void g.offsetWidth; g.classList.add('flutter-now'); }); newTab(); }));

  $('#sbToggle').onclick = toggleSidebar; $('#sbShow').onclick = toggleSidebar;
  $('#edge').onpointerenter = () => peek(true);

  // tabs: sidebar tree and top tab strip share one handler
  const onTabs = (e) => {
    const x = e.target.closest('[data-close]'); if (x) { e.stopPropagation(); return closeTab(x.dataset.close); }
    const f = e.target.closest('[data-folder]'); if (f) return toggleFolder(f.dataset.folder);
    if (e.target.closest('[data-newfolder]')) return state.folderMode ? toast('<span class="muted">New folder: drag tabs into it</span>') : setFolders(true);
    if (e.target.closest('[data-clear]')) return toast(`${icon('arrow-right', 15)}<span>Today's tabs go to Archive after 12 hours. Clear does it now.</span>`);
    const r = e.target.closest('[data-tab]'); if (r) return openTab(r.dataset.tab);
    if (e.target.closest('#newTabRow, #newTabBtn')) newTab();
  };
  $('#tree').addEventListener('click', onTabs); $('#tabs').addEventListener('click', onTabs);
  $('#spaces').onclick = (e) => { const b = e.target.closest('[data-space]'); if (!b) return;
    if (b.dataset.space === 'new') return toast('<span class="muted">New space: its own pinned tabs, folders and agent</span>');
    state.space = b.dataset.space; renderSpaces(); if (state.space !== 'overboard') toast(`<span class="muted">${SPACES.find((x) => x.id === state.space).name} space (demo shows Overboard's tabs)</span>`, 2000); };
  $('#pins').addEventListener('click', (e) => { const p = e.target.closest('[data-pin]'); if (!p) return; if (p.dataset.pin === 'claude.ai') return openPanel(true); toast(`<span class="muted">Favorite: ${p.dataset.pin}</span>`); });

  // page-level actions (sidebar address pill, top toolbar, footer)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]'); if (!a || a.disabled) return;
    e.stopPropagation();
    const act = a.dataset.act;
    if (act === 'agent') return openPanel();
    if (act === 'dl') return openDownloads(a);
    if (act === 'shot') return screenshot();
    if (act === 'hide') return pickMode();
    if (act === 'pip') return togglePipCmd();
    if (act === 'split') { renderSplitPop(); return togglePop($('#splitPop'), a, state.ui === 'top' ? 'below' : 'right'); }
    if (act === 'shield') return toast(`${icon('shield-check', 15)}<span>uBlock Origin blocked ${site(focused()).blocked} trackers and ads on ${hostOf(site(focused()).url) || 'this page'}</span>`);
  }, true);
  $$('[data-nav="reload"]').forEach((b) => (b.onclick = () => {
    $$('svg', b).forEach((s) => animate(s, [{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 560, easing: EASE.outQuint }));
    const c = $(`#panes > .pane[data-pane="${state.focus}"] > .pane-in:not(.leaving)`); if (c) { c.dataset.sig = ''; renderView(); }
  }));
  $$('[data-nav="back"]').forEach((b) => (b.onclick = () => toast('<span class="muted">Back</span>', 900)));

  // Arc: clicking the address pill opens the command bar with the URL selected
  $('#sbUrl').addEventListener('click', (e) => { if (!e.target.closest('[data-act]')) { sbRing.flash(); openCmd(site(focused()).url || '', $('#sbUrl')); } });
  $('#sbUrl').addEventListener('keydown', (e) => { if (e.key === 'Enter') openCmd(site(focused()).url || '', $('#sbUrl')); });

  $('#panes').addEventListener('pointerdown', (e) => { const p = e.target.closest('#panes > .pane'); if (p && !e.target.closest('.gutter') && +p.dataset.pane !== state.focus) { const prev = focused(); state.focus = +p.dataset.pane;
    $$('#panes > .pane').forEach((x) => (x.dataset.focus = +x.dataset.pane === state.focus)); afterFocusChange(prev); renderChrome(); renderToolbar(); } });
  $('#panes').addEventListener('click', (e) => {
    const u = e.target.closest('[data-unsplit]'); if (u) { const i = state.panes.indexOf(u.dataset.unsplit); if (i >= 0) { state.panes.splice(i, 1); state.layout = state.panes.length; state.focus = Math.min(state.focus, state.layout - 1); render(); } return; }
    const g = e.target.closest('[data-goto]'); if (g) { const tid = e.target.closest('.pane-in').dataset.tid; return navigateTab(tid, g.dataset.goto); }
    if (e.target.closest('[data-addtile]')) return toast('<span class="muted">Add shortcut: name and URL</span>');
    if (e.target.closest('[data-customize]')) return toast('<span class="muted">Customize: background, shortcuts, the boat</span>');
  });
  $('#panes').addEventListener('submit', (e) => {
    e.preventDefault(); const form = e.target.closest('[data-ntp-search]'); if (!form) return;
    const q = $('input', form).value.trim(); if (!q) return;
    form.closest('.ntp')?._ring?.flash();
    const tid = form.closest('.pane-in').dataset.tid;
    const hit = Object.entries(SITES).find(([id, s]) => s.page && id !== 'ghlogin' && (hostOf(s.url).includes(q.toLowerCase()) || s.name?.toLowerCase().includes(q.toLowerCase())));
    setTimeout(() => (hit ? navigateTab(tid, hit[0]) : toast(`${icon('search', 15)}<span>Searching Google for “${q}”</span>`)), 220);
  });
  $('#agBody').addEventListener('click', (e) => { const a = e.target.closest('[data-ask]'); if (a) runAgent(a.dataset.ask); });
  $('#composer').onsubmit = (e) => { e.preventDefault(); const q = $('#prompt').value.trim(); if (!q) return; $('#prompt').value = ''; runAgent(q); };
  $('#prompt').onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#composer').requestSubmit(); } };
  $('#agClose').onclick = () => openPanel(false);
  $('#agStop').onclick = () => { if (run) { run.cancelled = true; run.reject?.(); } };
  $('#splitPop').onclick = (e) => { const b = e.target.closest('[data-layout]'); if (b) { closePops(); setLayout(+b.dataset.layout); } };
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.pop, [data-act="dl"], [data-act="split"]')) closePops(); });

  const url = $('#urlInput');
  url.onfocus = () => { const s = site(focused()); url.value = s.url; url.select(); };
  url.onblur = () => renderToolbar();
  url.onkeydown = (e) => { if (e.key === 'Enter') { const q = url.value.trim(); urlRing.flash(); setTimeout(() => url.blur(), 120); if (q && !/^\S+\.\S+$/.test(q) && !q.startsWith('http')) runAgent(q); } if (e.key === 'Escape') url.blur(); };

  $('#cmdInput').oninput = () => { cmdSel = 0; renderCmd(); };
  $('#cmdInput').onkeydown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); selectCmd((cmdSel + 1) % cmdItems.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); selectCmd((cmdSel - 1 + cmdItems.length) % cmdItems.length); }
    else if (e.key === 'Enter') { e.preventDefault(); runCmd(cmdSel); }
    else if (e.key === 'Escape') closeCmd();
  };
  $('#cmdList').onclick = (e) => { const b = e.target.closest('.cmd-item'); if (b) runCmd(+b.dataset.i); };
  $('#cmdList').onpointermove = (e) => { const b = e.target.closest('.cmd-item'); if (b && +b.dataset.i !== cmdSel) selectCmd(+b.dataset.i); };
  $('#cmdScrim').onclick = closeCmd;
  // the bloom behind ⌘E leans toward the cursor
  $('#cmd').addEventListener('pointermove', (e) => { const r = $('.cmd-box').getBoundingClientRect();
    $('.cmd-bloom').style.translate = `${clamp((e.clientX - r.left - r.width / 2) * 0.04, -18, 18)}px ${clamp((e.clientY - r.top - r.height / 2) * 0.04, -12, 12)}px`; });

  addEventListener('keydown', (e) => {
    const mod = e.metaKey || e.ctrlKey; const k = e.key.toLowerCase();
    if (mod && k === 'e') { e.preventDefault(); $('#cmd').classList.contains('open') && !$('#cmd')._closing ? closeCmd() : openCmd('', state.ui === 'top' ? $('#url') : $('#sbUrl')); }
    else if (mod && k === 'l') { e.preventDefault(); state.ui === 'top' ? $('#urlInput').focus() : openCmd(site(focused()).url || '', $('#sbUrl')); }
    else if (mod && k === 'j') { e.preventDefault(); openPanel(); }
    else if (mod && k === 's') { e.preventDefault(); toggleSidebar(); }
    else if (mod && k === 't') { e.preventDefault(); newTab(); }
    else if (e.ctrlKey && ['1', '2', '3', '4'].includes(e.key)) { e.preventDefault(); setLayout(+e.key); }
    else if (e.key === 'Escape') { closeCmd(); closePops(); }
    else if (e.key === '/' && !e.target.closest('input, textarea')) { const s = $('.pane[data-focus="true"] .ntp-search input'); if (s) { e.preventDefault(); s.focus(); } }
  });
  wireDrag(); wirePip();
}

wire(); render();
// first paint: the marks draw themselves, favicons bounce in
M.drawIn(document.querySelector(state.ui === 'top' ? '#tabstrip' : '#sidebar'), 60);
if (!REDUCED) {
  const favs = $$(state.ui === 'top' ? '#tabs .fav' : '#tree .fav, #pins img');
  favs.forEach((f, i) => bounceIn(f, 120 + i * 22, 0.4));
}
ready = true;
if (hash.has('ntp')) newTab();
// warm the shared WebGL glow while nothing is moving, so the first new tab page doesn't pay for it
else (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(() => sharedGlow(), { timeout: 2500 });
window.__helm = { state, openCmd, closeCmd, newTab, setLayout, openTab, runAgent, toggleSidebar, openPanel, setUi, setFolders, T };
