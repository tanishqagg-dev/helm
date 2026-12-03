// Helm's new tab page (chrome://new-tab-page), served by the browser itself.
// Works like a Chromium new tab: editable shortcuts with undo, address-bar
// suggestions and a Customize panel that remembers your choices. Plus paste,
// attach and drop (images search with Google Lens). Everything it shows comes
// from the browser through host.js: most visited sites, history, the search
// engine's suggestions and Helm's prefs.
import * as host from './host.js';
import { deletePhoto, getPhoto, savePhoto } from './photo.js';

(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const store = {
    get: (k, d) => { try { const v = localStorage.getItem('helm-ntp:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem('helm-ntp:' + k, JSON.stringify(v)); } catch {} },
  };
  const I = d => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const ICON = {
    search: I('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'),
    clock: I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    globe: I('<circle cx="12" cy="12" r="9"/><path d="M12 3a13 13 0 0 0 0 18 13 13 0 0 0 0-18M3 12h18"/>'),
    calc: I('<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7h7M9 11h.01M12 11h.01M15 11h.01M9 14.5h.01M12 14.5h.01M15 14.5h.01M9 18h.01M12 18h.01M15 18h.01"/>'),
    x: I('<path d="M17 7 7 17M7 7l10 10"/>'),
    dots: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="18.5" r="1.4" fill="currentColor" stroke="none"/></svg>',
    plus: I('<path d="M12 5v14M5 12h14"/>'),
    edit: I('<path d="M16.4 3.6a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z"/>'),
    trash: I('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
    hide: I('<path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10 10 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-2.2 3.2M6.6 6.6A17 17 0 0 0 2.5 12S6 19 12 19a9.6 9.6 0 0 0 5.4-1.6"/>'),
  };

  // ---- favicons: brand marks (Simple Icons, CC0) in their colours ----
  const P = {
    github: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
    youtube: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
    linear: 'M2.886 4.18A11.982 11.982 0 0 1 11.99 0C18.624 0 24 5.376 24 12.009c0 3.64-1.62 6.903-4.18 9.105L2.887 4.18ZM1.817 5.626l16.556 16.556c-.524.33-1.075.62-1.65.866L.951 7.277c.247-.575.537-1.126.866-1.65ZM.322 9.163l14.515 14.515c-.71.172-1.443.282-2.195.322L0 11.358a12 12 0 0 1 .322-2.195Zm-.17 4.862 9.823 9.824a12.02 12.02 0 0 1-9.824-9.824Z',
    notion: 'M4.459 4.208c.746.606 1.026.56 2.428.466l13.215-.793c.28 0 .047-.28-.046-.326L17.86 1.968c-.42-.326-.981-.7-2.055-.607L3.01 2.295c-.466.046-.56.28-.374.466zm.793 3.08v13.904c0 .747.373 1.027 1.214.98l14.523-.84c.841-.046.935-.56.935-1.167V6.354c0-.606-.233-.933-.748-.887l-15.177.887c-.56.047-.747.327-.747.933zm14.337.745c.093.42 0 .84-.42.888l-.7.14v10.264c-.608.327-1.168.514-1.635.514-.748 0-.935-.234-1.495-.933l-4.577-7.186v6.952L12.21 19s0 .84-1.168.84l-3.222.186c-.093-.186 0-.653.327-.746l.84-.233V9.854L7.822 9.76c-.094-.42.14-1.026.793-1.073l3.456-.233 4.764 7.279v-6.44l-1.215-.139c-.093-.514.28-.887.747-.933zM1.936 1.035l13.31-.98c1.634-.14 2.055-.047 3.082.7l4.249 2.986c.7.513.934.653.934 1.213v16.378c0 1.026-.373 1.634-1.68 1.726l-15.458.934c-.98.047-1.448-.093-1.962-.747l-3.129-4.06c-.56-.747-.793-1.306-.793-1.96V2.667c0-.839.374-1.54 1.447-1.632z',
    reddit: 'M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286C.775 23.225 1.097 24 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0Zm4.388 3.199c1.104 0 1.999.895 1.999 1.999 0 1.105-.895 2-1.999 2-.946 0-1.739-.657-1.947-1.539v.002c-1.147.162-2.032 1.15-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363.473-.363 1.064-.58 1.707-.58 1.547 0 2.802 1.254 2.802 2.802 0 1.117-.655 2.081-1.601 2.531-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87-.954-.447-1.614-1.415-1.614-2.538 0-1.548 1.255-2.802 2.803-2.802.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01c0-1.663 1.263-3.034 2.88-3.207.188-.911.993-1.595 1.959-1.595Zm-8.085 8.376c-.784 0-1.459.78-1.506 1.797-.047 1.016.64 1.429 1.426 1.429.786 0 1.371-.369 1.418-1.385.047-1.017-.553-1.841-1.338-1.841Zm7.406 0c-.786 0-1.385.824-1.338 1.841.047 1.017.634 1.385 1.418 1.385.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797Zm-3.703 4.013c-.974 0-1.907.048-2.77.135-.147.015-.241.168-.183.305.483 1.154 1.622 1.964 2.953 1.964 1.33 0 2.47-.81 2.953-1.964.057-.137-.037-.29-.184-.305-.863-.087-1.795-.135-2.769-.135Z',
    wikipedia: 'M12.09 13.119c-.936 1.932-2.217 4.548-2.853 5.728-.616 1.074-1.127.931-1.532.029-1.406-3.321-4.293-9.144-5.651-12.409-.251-.601-.441-.987-.619-1.139-.181-.15-.554-.24-1.122-.271C.103 5.033 0 4.982 0 4.898v-.455l.052-.045c.924-.005 5.401 0 5.401 0l.051.045v.434c0 .119-.075.176-.225.176l-.564.031c-.485.029-.727.164-.727.436 0 .135.053.33.166.601 1.082 2.646 4.818 10.521 4.818 10.521l.136.046 2.411-4.81-.482-1.067-1.658-3.264s-.318-.654-.428-.872c-.728-1.443-.712-1.518-1.447-1.617-.207-.023-.313-.05-.313-.149v-.468l.06-.045h4.292l.113.037v.451c0 .105-.076.15-.227.15l-.308.047c-.792.061-.661.381-.136 1.422l1.582 3.252 1.758-3.504c.293-.64.233-.801.111-.947-.07-.084-.305-.22-.812-.24l-.201-.021c-.052 0-.098-.015-.145-.051-.045-.031-.067-.076-.067-.129v-.427l.061-.045c1.247-.008 4.043 0 4.043 0l.059.045v.436c0 .121-.059.178-.193.178-.646.03-.782.095-1.023.439-.12.186-.375.589-.646 1.039l-2.301 4.273-.065.135 2.792 5.712.17.048 4.396-10.438c.154-.422.129-.722-.064-.895-.197-.172-.346-.273-.857-.295l-.42-.016c-.061 0-.105-.014-.152-.045-.043-.029-.072-.075-.072-.119v-.436l.059-.045h4.961l.041.045v.437c0 .119-.074.18-.209.18-.648.03-1.127.18-1.443.421-.314.255-.557.616-.736 1.067 0 0-4.043 9.258-5.426 12.339-.525 1.007-1.053.917-1.503-.031-.571-1.171-1.773-3.786-2.646-5.71l.053-.036z',
  };
  const ink = () => (document.body.dataset.bg === 'paper' ? '#17171a' : '#ecebe8');
  const BRAND = {
    'github.com': () => `<path fill="${ink()}" d="${P.github}"/>`,
    'youtube.com': () => `<path fill="#FF0033" d="${P.youtube}"/><path fill="#fff" d="M9.545 15.568V8.432L15.818 12z"/>`,
    'mail.google.com': () => '<path fill="#4285F4" d="M1.636 21.002h3.819V11.73L0 7.64v11.726c0 .904.732 1.636 1.636 1.636z"/><path fill="#34A853" d="M18.545 21.002h3.819c.904 0 1.636-.732 1.636-1.636V7.64l-5.455 4.09z"/><path fill="#FBBC04" d="M18.545 4.64v7.09L24 7.64V5.457c0-2.023-2.309-3.178-3.927-1.964z"/><path fill="#EA4335" d="M5.455 11.73V4.64L12 9.548l6.545-4.908v7.09L12 16.64z"/><path fill="#C5221F" d="M0 5.457V7.64l5.455 4.09V4.64L3.927 3.493C2.309 2.28 0 3.434 0 5.457z"/>',
    'figma.com': () => '<path fill="#F24E1E" d="M12 0H8a4 4 0 0 0 0 8h4z"/><path fill="#FF7262" d="M12 0h4a4 4 0 0 1 0 8h-4z"/><path fill="#A259FF" d="M12 8H8a4 4 0 0 0 0 8h4z"/><circle fill="#1ABCFE" cx="16" cy="12" r="4"/><path fill="#0ACF83" d="M12 16H8a4 4 0 1 0 4 4z"/>',
    'linear.app': () => `<path fill="#7A84EE" d="${P.linear}"/>`,
    'notion.so': () => `<path fill="${ink()}" d="${P.notion}"/>`,
    'reddit.com': () => `<circle fill="#fff" cx="12" cy="12" r="10"/><path fill="#FF4500" d="${P.reddit}"/>`,
    'wikipedia.org': () => `<path fill="${ink()}" d="${P.wikipedia}"/>`,
  };
  const hostOf = u => { try { return new URL(/^[a-z]+:\/\//i.test(u) ? u : 'https://' + u).hostname.replace(/^www\./, ''); } catch { return String(u); } };
  const MONO = ['#5b8def', '#e0607e', '#2fae86', '#d99a2b', '#9b6cf0', '#2ea9c2', '#e06a3c'];
  function favicon(url, name = '') {
    const h = hostOf(url);
    const key = Object.keys(BRAND).find(k => h === k || h.endsWith('.' + k));
    if (key) return `<svg class="fav" viewBox="0 0 24 24" aria-hidden="true">${BRAND[key]()}</svg>`;
    const letter = (name || h).trim().charAt(0).toUpperCase() || '?';
    const m = MONO[[...h].reduce((a, c) => a + c.charCodeAt(0), 0) % MONO.length];
    if (/^https?:\/\//i.test(url) || /^[\w-]+(\.[\w-]+)+/.test(url)) {
      const page = /^[a-z]+:\/\//i.test(url) ? url : 'https://' + url;
      return `<img class="fav" src="${esc(host.favicon(page, 24))}" alt="" data-letter="${esc(letter)}" data-m="${m}">`;
    }
    return `<span class="mono" style="--m:${m}" aria-hidden="true">${esc(letter)}</span>`;
  }
  // A favicon that fails to load becomes the coloured initial.
  addEventListener('error', e => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.classList.contains('fav')) return;
    const mono = document.createElement('span');
    mono.className = 'mono'; mono.style.setProperty('--m', img.dataset.m); mono.textContent = img.dataset.letter;
    img.replaceWith(mono);
  }, true);

  // ---- data: everything comes from the browser (host.js) ----
  const DEFAULT_SHORTCUTS = [];
  let recent = store.get('recent', []);
  let engineName = (() => { try { return JSON.parse(localStorage.getItem('helm.engine') || 'null')?.name || 'Google'; } catch { return 'Google'; } })();

  // The page follows the window's light or dark appearance. "Automatic" is
  // Aurora in dark and Paper in light; Aurora and Plain take the window colour.
  const scheme = () => (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  const DEFAULTS = { bg: 'auto', mode: 'most', rows: 1, labels: true, logo: true, closed: false, reading: false, layout: 'centred', dim: 25, blur: 0, folder: '' };
  let settings = { ...DEFAULTS, ...store.get('settings', {}) };
  // Older pages saved no background for "follow the system", and hid
  // shortcuts with a separate switch.
  if (!settings.bg) settings.bg = 'auto';
  if (settings.showTiles === false) settings.mode = 'hidden';
  delete settings.showTiles;
  // The Apple native style (Make Helm yours > Style) makes Automatic Plain: no
  // Aurora. Remembered here so the next new tab paints it first (boot.js).
  let nativeStyle = localStorage.getItem('helm-ntp:native') === '1';
  const resolveBg = () => (settings.bg === 'auto' ? (nativeStyle ? 'plain' : scheme() === 'light' ? 'paper' : 'aurora') : settings.bg);
  let shortcuts = store.get('shortcuts', DEFAULT_SHORTCUTS.map(s => ({ ...s })));
  // Most visited comes from the browser; sites you hide stay hidden.
  // The last list shown, so the first frame has its tiles: arriving a moment
  // later, they pushed the centred logo and search box up by a row.
  let mostVisited = store.get('most', []);
  let hidden = store.get('hidden', []);
  let glow = null;
  // Customise's options also live in a pref (helium.helm.ntp.settings), so
  // presets and Settings can set them; the copy here paints the first frame.
  // Only the options go there: shortcuts and hidden sites stay on this page.
  const SETTINGS_PREF = 'helium.helm.ntp.settings';
  const optionsOf = s => Object.fromEntries(Object.keys(DEFAULTS).map(k => [k, s[k]]));
  // While this page's own change is on its way, the pref still holds the
  // old options; reading them back then would undo the change.
  let prefTimer = 0, prefPending = false;
  const savePref = () => {
    clearTimeout(prefTimer);
    prefPending = true;
    prefTimer = setTimeout(() => host.setPref(SETTINGS_PREF, optionsOf(settings)).catch(() => {}).finally(() => { prefPending = false; }), 300);
  };
  const save = () => { store.set('settings', settings); store.set('shortcuts', shortcuts); store.set('hidden', hidden); savePref(); };
  // ---- what a most-visited tile is: one per site, never a search page,
  // named the way people say it ("MDN", not "developer.moz…").
  const PER_ROW = 6, MOST = 12;
  const NAMES = {
    'github.com': 'GitHub', 'youtube.com': 'YouTube', 'developer.mozilla.org': 'MDN',
    'news.ycombinator.com': 'Hacker News', 'wikipedia.org': 'Wikipedia', 'reddit.com': 'Reddit',
    'x.com': 'X', 'twitter.com': 'X', 'mail.google.com': 'Gmail', 'drive.google.com': 'Drive',
    'docs.google.com': 'Docs', 'calendar.google.com': 'Calendar', 'maps.google.com': 'Maps',
    'google.com': 'Google', 'chatgpt.com': 'ChatGPT', 'claude.ai': 'Claude',
    'stackoverflow.com': 'Stack Overflow', 'netflix.com': 'Netflix', 'linkedin.com': 'LinkedIn',
    'notion.so': 'Notion', 'figma.com': 'Figma', 'instagram.com': 'Instagram',
    'web.whatsapp.com': 'WhatsApp', 'whatsapp.com': 'WhatsApp', 'spotify.com': 'Spotify',
    'open.spotify.com': 'Spotify', 'twitch.tv': 'Twitch', 'medium.com': 'Medium',
    'amazon.com': 'Amazon', 'amazon.in': 'Amazon', 'apple.com': 'Apple', 'vercel.com': 'Vercel',
  };
  const SEARCH_HOSTS = /(^|\.)(google|bing|duckduckgo|search\.brave|startpage|ecosia|yahoo|kagi|qwant|yandex|baidu)\./;
  // google.com, bbc.co.uk: the part that names the site.
  const siteOf = h => {
    const parts = h.split('.');
    const n = parts.length >= 3 && /^(co|com|org|net|gov|ac|edu)$/.test(parts[parts.length - 2]) && parts[parts.length - 1].length === 2 ? 3 : 2;
    return parts.slice(-n).join('.');
  };
  const isSearchPage = (url, title) => {
    try {
      const u = new URL(url);
      const query = /[?&#](q|query|p|search_query|text|wd)=/.test(u.search + u.hash);
      if (query && (SEARCH_HOSTS.test(u.hostname) || /\/(search|results)\b/.test(u.pathname))) return true;
    } catch {}
    return / [-–—] (Google|Bing|DuckDuckGo|Brave|Startpage|Ecosia|Yahoo|Kagi)( Search)?$/i.test(title || '') || / at DuckDuckGo$/.test(title || '');
  };
  const isSignIn = h => /^(accounts|login|signin|auth|sso|id)\./.test(h);
  function nameFor(url, title) {
    const h = hostOf(url);
    if (NAMES[h]) return NAMES[h];
    if (NAMES[siteOf(h)] && h.split('.').length <= siteOf(h).split('.').length + 1) return NAMES[siteOf(h)];
    const parts = String(title || '').split(/\s+[-–—|·:]\s+|,\s+/).map(t => t.trim()).filter(t => t.length >= 2);
    const short = t => t && t.length <= 22 && !/^(home|login|log in|sign in|welcome|dashboard|untitled)$/i.test(t);
    if (parts.length > 1 && short(parts[parts.length - 1])) return parts[parts.length - 1];
    if (short(parts[0])) return parts[0];
    const label = siteOf(h).split('.')[0];
    return label ? label[0].toUpperCase() + label.slice(1) : h;
  }

  async function loadMostVisited() {
    let sites = await host.topSites().catch(() => []);
    // A young profile's most-visited list is short; recent sites fill it up.
    if (sites.length < MOST * 2) {
      const recent = (await host.history('', 80).catch(() => []))
        .map(h => ({ url: h.url, title: h.title || '' }));
      sites = [...sites, ...recent];
    }
    const seen = new Set();
    mostVisited = sites
      .filter(x => /^https?:/i.test(x.url) && !hidden.includes(x.url) && !isSearchPage(x.url, x.title) && !isSignIn(hostOf(x.url)))
      .map(x => ({ name: nameFor(x.url, x.title), url: x.url, full: x.title || hostOf(x.url) }))
      // One per site, and never two tiles with the same name.
      .filter(x => { const k = siteOf(hostOf(x.url)), n = 'n:' + x.name.toLowerCase(); return !seen.has(k) && !seen.has(n) && seen.add(k) && seen.add(n); })
      .slice(0, MOST);
    // Redraw only if the list changed, so the tiles' fade doesn't play twice.
    if (JSON.stringify(mostVisited) === JSON.stringify(store.get('most', []))) return;
    store.set('most', mostVisited);
    if (settings.mode === 'most') renderTiles();
  }

  // ---- toast ----
  const toastEl = $('.toast');
  let toastTimer = 0;
  function toast(text, { note = '', actions = [] } = {}) {
    toastEl.replaceChildren(text);
    if (note) { const n = document.createElement('span'); n.className = 'note'; n.textContent = note; toastEl.append(n); }
    if (actions.length) toastEl.append(Object.assign(document.createElement('span'), { className: 'gap' }));
    for (const a of actions) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = a.label;
      b.addEventListener('click', () => { hideToast(); a.fn(); });
      toastEl.append(b);
    }
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, actions.length ? 6000 : 2600);
  }
  const hideToast = () => toastEl.classList.remove('on');

  // ---- shortcuts ----
  const tiles = $('.tiles');
  // Shortcuts from a bookmarks folder (UI council track 6, G5, like Safari's
  // Favourites): its sites in its order, read-only here.
  let folderSites = store.get('folder-sites', []);
  async function loadFolder() {
    try {
      const r = await host.folderSites(settings.folder);
      folderSites = (r?.sites || []).map(s => ({ url: s.url, name: s.title || hostOf(s.url), full: s.title }));
    } catch { folderSites = []; }
    if (JSON.stringify(folderSites) === JSON.stringify(store.get('folder-sites', []))) return;
    store.set('folder-sites', folderSites);
    if (settings.mode === 'folder') renderTiles();
  }
  host.on('bookmarks-changed', () => { if (settings.mode === 'folder') loadFolder(); });
  const list = () => (settings.mode === 'mine' ? shortcuts : settings.mode === 'most' ? mostVisited : settings.mode === 'folder' ? folderSites : []);
  let tilesSig = window.helmBootTiles ? localStorage.getItem('helm-ntp:tiles-sig') : null;
  function renderTiles() {
    const mine = settings.mode === 'mine', room = settings.rows * PER_ROW;
    const items = list().slice(0, room);
    const canAdd = mine && shortcuts.length < room;
    tiles.hidden = settings.mode === 'hidden' || settings.layout === 'minimal';
    const html = items.map((s, i) => `
      <div class="tile" style="--i:${i}" data-i="${i}"${mine ? ' draggable="true"' : ''}>
        <a class="hit" href="${esc(s.url)}" data-i="${i}"${mine ? ' draggable="false"' : ''} title="${esc(s.full || s.name)}\n${esc(hostOf(s.url))}"><span class="ic">${favicon(s.url, s.name)}</span><span class="name">${esc(s.name)}</span></a>
        ${settings.mode === 'folder' ? '' : `<button type="button" class="more" data-i="${i}" aria-label="More actions for ${esc(s.name)}" aria-haspopup="menu" aria-expanded="false">${ICON.dots}</button>`}
      </div>`).join('') + (canAdd ? `
      <div class="tile add" style="--i:${items.length}"><button type="button" class="hit" data-add><span class="ic">${ICON.plus}</span><span class="name">Add shortcut</span></button></div>` : '');
    // The same tiles as on screen (boot.js drew the last ones before the
    // first frame) stay untouched, so their icons don't reload. Different
    // ones swap at once. Only tiles arriving on an empty row fade in (.fresh).
    const sig = JSON.stringify([settings.mode, canAdd, items.map(s => [s.url, s.name])]);
    if (sig === tilesSig) return;
    const empty = !tiles.children.length;
    tilesSig = sig;
    tiles.innerHTML = html;
    tiles.classList.toggle('fresh', empty);
    try { localStorage.setItem('helm-ntp:tiles-html', html); localStorage.setItem('helm-ntp:tiles-sig', sig); } catch {}
  }
  // Your own shortcuts reorder: drag one onto another, or ⌥ and an arrow key.
  let dragFrom = -1;
  function moveShortcut(from, to, keepFocus) {
    if (from === to || to < 0 || to >= shortcuts.length) return;
    const before = shortcuts.map(s => ({ ...s }));
    const [moved] = shortcuts.splice(from, 1);
    shortcuts.splice(to, 0, moved);
    save(); renderTiles();
    if (keepFocus) tiles.querySelector(`a.hit[data-i="${to}"]`)?.focus();
    toast(`${moved.name} moved`, { actions: [{ label: 'Undo', fn: () => { shortcuts = before; save(); renderTiles(); } }] });
  }
  tiles.addEventListener('dragstart', e => {
    const t = e.target.closest?.('.tile[draggable="true"]');
    if (!t) return;
    dragFrom = +t.dataset.i; e.dataTransfer.effectAllowed = 'move'; t.classList.add('dragging');
  });
  tiles.addEventListener('dragover', e => { if (dragFrom >= 0 && e.target.closest('.tile[draggable="true"]')) e.preventDefault(); });
  tiles.addEventListener('drop', e => {
    const t = e.target.closest('.tile[draggable="true"]');
    if (dragFrom < 0 || !t) return;
    e.preventDefault(); moveShortcut(dragFrom, +t.dataset.i);
  });
  tiles.addEventListener('dragend', () => { dragFrom = -1; tiles.querySelector('.dragging')?.classList.remove('dragging'); });
  tiles.addEventListener('keydown', e => {
    if (settings.mode !== 'mine' || !e.altKey || !/^Arrow/.test(e.key)) return;
    const a = e.target.closest('a.hit'); if (!a) return;
    e.preventDefault();
    const i = +a.dataset.i;
    moveShortcut(i, i + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1), true);
  });
  tiles.addEventListener('click', e => {
    if (e.target.closest('a.hit')) return; // a normal link: the browser opens it
    if (e.target.closest('[data-add]')) return openDialog(-1);
    const more = e.target.closest('.more');
    if (more) openTileMenu(more, +more.dataset.i);
  });

  // Tile menu: Edit / Remove, like Chromium.
  const menu = $('#tile-menu');
  let menuFor = null;
  function openTileMenu(btn, i) {
    closeTileMenu();
    menuFor = { btn, i };
    menu.innerHTML = settings.mode === 'mine'
      ? `<button type="button" role="menuitem" data-act="edit">${ICON.edit}Edit shortcut</button><button type="button" role="menuitem" data-act="remove">${ICON.trash}Remove</button>`
      : `<button type="button" role="menuitem" data-act="remove">${ICON.hide}Don't show on this page</button>`;
    const r = btn.getBoundingClientRect();
    menu.hidden = false;
    menu.style.left = Math.min(r.left, innerWidth - menu.offsetWidth - 8) + 'px';
    menu.style.top = r.bottom + 6 + 'px';
    btn.setAttribute('aria-expanded', 'true');
    menu.querySelector('button').focus();
  }
  function closeTileMenu(refocus) {
    if (menu.hidden) return;
    menu.hidden = true;
    menuFor?.btn.setAttribute('aria-expanded', 'false');
    if (refocus) menuFor?.btn.focus();
    menuFor = null;
  }
  menu.addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act || !menuFor) return;
    const i = menuFor.i;
    closeTileMenu(false);
    if (act === 'edit') openDialog(i);
    if (act === 'remove') removeTile(i);
  });
  menu.addEventListener('keydown', e => {
    const items = [...menu.querySelectorAll('button')], at = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(at + 1) % items.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); items[(at - 1 + items.length) % items.length].focus(); }
    if (e.key === 'Escape') { e.preventDefault(); closeTileMenu(true); }
    if (e.key === 'Tab') closeTileMenu(false);
  });

  function removeTile(i) {
    const arr = list(), before = arr.map(s => ({ ...s })), hiddenBefore = [...hidden];
    const [gone] = arr.splice(i, 1);
    if (settings.mode === 'most') hidden = [...hidden, gone.url];
    save(); renderTiles();
    toast(settings.mode === 'mine' ? 'Shortcut removed' : `${gone.name} hidden`, { actions: [
      { label: 'Undo', fn: () => { arr.splice(0, arr.length, ...before); hidden = hiddenBefore; save(); renderTiles(); } },
      ...(settings.mode === 'most' ? [{ label: 'Show all', fn: () => { hidden = []; save(); loadMostVisited(); } }] : []),
    ] });
  }

  // Add / edit dialog
  const dlg = $('#dlg'), dform = dlg.querySelector('form');
  const fName = dform.elements.name, fUrl = dform.elements.url, done = dform.querySelector('.primary');
  let editing = -1;
  const normal = u => { u = u.trim(); if (!u) return ''; if (!/^[a-z]+:\/\//i.test(u)) u = 'https://' + u; try { const x = new URL(u); return x.hostname.includes('.') || x.hostname === 'localhost' ? x.href.replace(/\/$/, '') : ''; } catch { return ''; } };
  function openDialog(i) {
    editing = i;
    $('#dlg-title').textContent = i < 0 ? 'Add shortcut' : 'Edit shortcut';
    fName.value = i < 0 ? '' : shortcuts[i].name;
    fUrl.value = i < 0 ? '' : shortcuts[i].url;
    done.disabled = !normal(fUrl.value);
    dlg.showModal();
    (i < 0 ? fName : fUrl).focus();
  }
  fUrl.addEventListener('input', () => { done.disabled = !normal(fUrl.value); });
  dform.querySelector('[data-cancel]').addEventListener('click', () => dlg.close());
  dform.addEventListener('submit', e => {
    const url = normal(fUrl.value);
    if (!url) { e.preventDefault(); return; }
    const before = shortcuts.map(s => ({ ...s }));
    const item = { name: fName.value.trim() || hostOf(url), url };
    if (editing < 0) shortcuts.push(item); else shortcuts[editing] = item;
    save(); renderTiles();
    toast(editing < 0 ? 'Shortcut added' : 'Shortcut edited', { actions: [{ label: 'Undo', fn: () => { shortcuts = before; save(); renderTiles(); } }] });
  });

  // ---- Customize panel ----
  const panel = $('#panel'), customizeBtn = $('.customize');
  // Layout's "Left" names the edge it lines up on, which is the right one in a
  // right-to-left language.
  if (getComputedStyle(document.documentElement).direction === 'rtl') panel.querySelector('[data-v="leading"]').textContent = 'Right';
  // Customise and the search list never overlap: opening the panel closes the
  // suggestions and moves focus in; closing it returns focus to its button.
  function openPanel() { closeSuggest(); syncPanel(); panel.inert = false; panel.classList.add('on'); document.body.classList.add('panel-on'); panel.querySelector('[aria-checked="true"]')?.focus(); }
  // Settings › New tab page links here with #customise.
  if (location.hash === '#customise') { history.replaceState(null, '', location.pathname); setTimeout(openPanel, 0); }
  function closePanel() { if (!panel.classList.contains('on')) return; panel.classList.remove('on'); document.body.classList.remove('panel-on'); panel.inert = true; customizeBtn.focus(); }
  customizeBtn.addEventListener('click', () => panel.classList.contains('on') ? closePanel() : openPanel());
  panel.querySelector('[data-close]').addEventListener('click', closePanel);
  // The folder picker: every bookmarks folder, indented by depth.
  async function fillFolders() {
    const select = panel.querySelector('select[name="folder"]');
    let folders = [];
    try { folders = await host.bookmarkFolders(); } catch {}
    select.innerHTML = '<option value="">Automatic: Favourites, or the bookmarks bar</option>' +
      folders.map(f => `<option value="${esc(f.id)}">${'\u2003'.repeat(f.depth)}${esc(f.title || 'Untitled folder')}</option>`).join('');
    select.value = folders.some(f => f.id === settings.folder) ? settings.folder : '';
  }
  function syncPanel() {
    panel.querySelectorAll('.swatch[data-bg]').forEach(s => s.setAttribute('aria-checked', String(s.dataset.bg === settings.bg)));
    panel.querySelector('.photo-acts').hidden = !(hasPhoto && settings.bg === 'photo');
    panel.querySelector('.photo-tune').hidden = settings.bg !== 'photo';
    const dim = panel.querySelector('input[name="dim"]');
    dim.value = settings.dim; dim.nextElementSibling.value = `${settings.dim}%`;
    panel.querySelectorAll('.seg[data-key]').forEach(seg => seg.querySelectorAll('button').forEach(b =>
      b.setAttribute('aria-checked', String(String(settings[seg.dataset.key]) === b.dataset.v))));
    panel.querySelector('.tile-opts').hidden = settings.mode === 'hidden';
    panel.querySelector('.mine-only').hidden = settings.mode !== 'mine';
    panel.querySelector('.folder-only').hidden = settings.mode !== 'folder';
    if (settings.mode === 'folder') fillFolders();
    for (const name of ['logo', 'labels', 'closed', 'reading']) panel.querySelector(`input[name="${name}"]`).checked = settings[name];
  }
  panel.addEventListener('click', e => {
    const sw = e.target.closest('.swatch');
    if (sw?.dataset.bg === 'photo' && !hasPhoto) { photoPicker.click(); return; }
    if (sw?.dataset.bg) { settings.bg = sw.dataset.bg; save(); applyBg(); syncPanel(); }
    const seg = e.target.closest('.seg[data-key] button');
    if (seg) {
      const key = seg.parentElement.dataset.key, v = seg.dataset.v;
      settings[key] = key === 'rows' || key === 'blur' ? Number(v) : v;
      save(); applyLook(); renderTiles(); loadSections(); syncPanel();
      if (key === 'mode' && v === 'folder') loadFolder();
    }
    const photoAct = e.target.closest('[data-photo]')?.dataset.photo;
    if (photoAct === 'change') photoPicker.click();
    if (photoAct === 'remove') {
      deletePhoto().then(() => { showPhoto(null); settings.bg = 'auto'; save(); applyBg(); syncPanel(); toast('Photo removed'); });
    }
    // Resets this page only (app-wide looks live in Make Helm yours), with Undo.
    if (e.target.closest('.reset')) {
      const snap = JSON.parse(JSON.stringify({ settings, shortcuts, hidden }));
      const restoreAll = s => { settings = s.settings; shortcuts = s.shortcuts; hidden = s.hidden; save(); applyBg(); loadMostVisited(); renderTiles(); loadSections(); syncPanel(); };
      restoreAll(JSON.parse(JSON.stringify({ settings: DEFAULTS, shortcuts: DEFAULT_SHORTCUTS, hidden: [] })));
      toast('New tab page reset', { actions: [{ label: 'Undo', fn: () => restoreAll(snap) }] });
    }
  });
  panel.addEventListener('input', e => {
    if (e.target.name !== 'dim') return;
    settings.dim = Number(e.target.value); e.target.nextElementSibling.value = `${settings.dim}%`;
    applyLook(); save();
  });
  panel.addEventListener('change', e => {
    const t = e.target;
    if (['logo', 'labels', 'closed', 'reading'].includes(t.name)) {
      settings[t.name] = t.checked;
      save(); applyLook(); loadSections();
    }
    if (t.name === 'folder') {
      settings.folder = t.value;
      save(); loadFolder();
    }
  });
  // Show or hide the logo and names, the layout, and the photo's dim and blur.
  function applyLook() {
    const b = document.body;
    b.classList.toggle('no-logo', !settings.logo);
    b.classList.toggle('no-labels', !settings.labels);
    b.dataset.layout = settings.layout;
    b.style.setProperty('--photo-dim', String(settings.dim / 100));
    b.style.setProperty('--photo-blur', `${settings.blur}px`);
    tiles.hidden = settings.mode === 'hidden' || settings.layout === 'minimal';
  }

  // The glow takes the window colour: each pixel's luminance times the
  // accent, scaled so the accent's brightest channel reaches 1.12. Exact hue
  // everywhere; a grey accent gives grey. Done once into the still image and
  // in the live shader, not as a CSS filter: an SVG filter on the glow
  // re-rendered every frame of its animations (the speed chat measured new
  // tabs at ten times Helium's GPU time).
  let glowTint = null;
  let poster = null;
  // Always paints with the latest tint: the image can report complete
  // before its load event, so a paint queued for an older tint must not win.
  function tintPoster() {
    const paint = () => {
      const tint = glowTint;
      if (!tint || !poster.naturalWidth) return;
      const c = document.createElement('canvas');
      c.width = poster.naturalWidth; c.height = poster.naturalHeight;
      const ctx = c.getContext('2d');
      ctx.drawImage(poster, 0, 0);
      const img = ctx.getImageData(0, 0, c.width, c.height), px = img.data;
      // The same fade as the live glow (glow.js glowMask), so the hand-over
      // from this still to the canvas has no step.
      const w = c.width, h = c.height;
      for (let i = 0; i < px.length; i += 4) {
        const l = 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
        px[i] = Math.min(255, l * tint[0]); px[i + 1] = Math.min(255, l * tint[1]); px[i + 2] = Math.min(255, l * tint[2]);
        const p = i / 4, u = (p % w + .5) / w, v = (Math.floor(p / w) + .5) / h;
        px[i + 3] = (window.glowMask ? window.glowMask(u, v) : 1) * 255 + Math.random() - .5;
      }
      ctx.putImageData(img, 0, 0);
      const url = c.toDataURL();
      document.getElementById('glow').style.backgroundImage = `url(${url})`;
      // boot.js paints this before the next new tab's first frame, so its glow
      // doesn't pop in a moment after the page.
      try { localStorage.setItem('helm-ntp:glow-poster', url); } catch {}
    };
    if (!poster) {
      poster = new Image();
      poster.onload = paint;
      poster.src = 'glow-poster.png';
    } else if (poster.complete) {
      paint();
    }
  }
  function tintGlow() {
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--color-sys-primary').trim();
    const m = raw.match(/^#([0-9a-f]{6})/i);
    if (!m) return;
    let [r, g, b] = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16) / 255);
    // Ink: the theme's primary keeps the seed's hue, so go by the pref.
    if (document.body.classList.contains('ink')) r = g = b = 1;
    const top = Math.max(r, g, b) || 1;
    const tint = [r, g, b].map(v => (v / top) * 1.12);
    if (glowTint && tint.every((v, i) => v === glowTint[i])) return;
    glowTint = tint;
    tintPoster();
    glow?.set({ tint });
  }
  tintGlow();
  document.getElementById('theme')?.addEventListener('load', tintGlow);

  // Open tabs, for "Switch to tab" results.
  let openTabsList = [];
  const refreshTabs = () => host.openTabs().then(t => { openTabsList = t || []; }).catch(() => {});
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { refreshTabs(); loadSections(); } });

  // ---- sections: Recently closed and Reading list (off by default) ----
  const secClosed = $('#sec-closed'), secReading = $('#sec-reading');
  async function loadSections() {
    const show = settings.layout !== 'minimal';
    const closed = show && settings.closed ? await host.closed().catch(() => []) : [];
    secClosed.querySelector('ul').innerHTML = closed.slice(0, 5).map(c => `<li><button type="button" data-restore="${c.id}" title="${esc(c.url)}">
      <span class="lead">${favicon(c.url, c.title)}</span><span class="t">${esc(c.title || hostOf(c.url))}</span>
      <small>${c.tabs > 1 ? `${c.tabs} tabs` : esc(hostOf(c.url))}</small></button></li>`).join('');
    secClosed.hidden = !closed.length;
    const reading = show && settings.reading ? await host.readingList().catch(() => []) : [];
    secReading.querySelector('ul').innerHTML = reading.slice(0, 5).map(r => `<li><a href="${esc(r.url)}" title="${esc(r.url)}">
      <span class="lead">${favicon(r.url, r.title)}</span><span class="t">${esc(r.title || hostOf(r.url))}</span><small>${esc(hostOf(r.url))}</small></a></li>`).join('');
    secReading.hidden = !reading.length;
  }
  secClosed.addEventListener('click', e => {
    const b = e.target.closest('[data-restore]');
    if (b) { host.restore(+b.dataset.restore); setTimeout(loadSections, 500); }
  });
  function applyBg() {
    document.body.dataset.bg = resolveBg();
    document.body.dataset.scheme = scheme();
    // Plain and photo backgrounds hide the glow, so it shouldn't draw at all.
    glow?.set({ active: !['plain', 'photo'].includes(document.body.dataset.bg) });
    renderTiles();
  }

  // Your own photo. The full image comes from IndexedDB; boot.js has already
  // painted the small preview.
  const photoPicker = $('.photo-picker');
  let hasPhoto = false, photoUrl = '';
  function showPhoto(blob) {
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = blob ? URL.createObjectURL(blob) : '';
    hasPhoto = !!blob;
    document.body.classList.toggle('has-photo', hasPhoto);
    if (photoUrl) document.body.style.setProperty('--photo', `url("${photoUrl}")`);
    else document.body.style.removeProperty('--photo');
  }
  getPhoto().then(record => { showPhoto(record?.blob || null); syncPanel(); });
  photoPicker.addEventListener('change', async () => {
    const file = photoPicker.files?.[0];
    photoPicker.value = '';
    if (!file) return;
    try {
      const { blob } = await savePhoto(file);
      showPhoto(blob);
      settings.bg = 'photo'; save(); applyBg(); syncPanel();
    } catch { toast('Helm couldn\'t open that image'); }
  });
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { applyBg(); syncPanel(); });

  // Helm's own prefs in Customize: the app icon, and the compact sidebar when
  // tabs are vertical.
  const ICON_PREF = 'helium.helm.look.app_icon', COMPACT_PREF = 'helium.helm.look.compact', LAYOUT_PREF = 'helium.browser.layout';
  const GLOW_PREF = 'helium.helm.look.ntp_glow', GRAY_PREF = 'browser.theme.is_grayscale2', STYLE_PREF = 'helium.helm.look.style';
  // Look > Motion: 0 System, 1 Subtle (fades only, like Reduce motion), 2 Off
  // (nothing animates). <html data-motion> carries it to newtab.css.
  const MOTION_PREF = 'helium.helm.look.motion';
  // Setup's small previews (#preview&still) draw the still frame, so a row
  // of them costs nothing; a preview frame never hears the pref.
  let glowMotion = /(^#|&)still(&|$)/.test(location.hash) || document.documentElement.dataset.motion === 'off' ? 'off' : 'system';
  const helm = { ready: false, icon: 'glow', vertical: false, compact: false };
  async function loadHelmPrefs() {
    try {
      const prefs = await host.getPrefs([ICON_PREF, COMPACT_PREF, LAYOUT_PREF, GLOW_PREF, GRAY_PREF, STYLE_PREF, SETTINGS_PREF, MOTION_PREF]);
      glowMotion = ['system', 'subtle', 'off'][prefs[MOTION_PREF]] || 'system';
      if (glowMotion === 'system') delete document.documentElement.dataset.motion;
      else document.documentElement.dataset.motion = glowMotion;
      glow?.set({ motion: glowMotion });
      // A preset or Settings changed the options: follow them. Before the
      // pref has anything, it starts from this page's own copy.
      const shared = prefs[SETTINGS_PREF];
      if (prefPending) {
        // This page's own change wins; the pref is about to hold it.
      } else if (shared && typeof shared === 'object' && Object.keys(shared).length) {
        const next = { ...settings, ...optionsOf({ ...DEFAULTS, ...shared }) };
        if (JSON.stringify(optionsOf(next)) !== JSON.stringify(optionsOf(settings))) {
          settings = next;
          store.set('settings', settings);
          applyBg(); applyLook(); renderTiles(); loadSections();
          if (settings.mode === 'folder') loadFolder();
        }
      } else if (Object.keys(store.get('settings', {})).length) {
        savePref();
      }
      document.body.classList.toggle('ink', prefs[GRAY_PREF] === true);
      if ((prefs[STYLE_PREF] === 1) !== nativeStyle) {
        nativeStyle = prefs[STYLE_PREF] === 1;
        try { localStorage.setItem('helm-ntp:native', nativeStyle ? '1' : '0'); } catch {}
        applyBg();
      }
      tintGlow();
      Object.assign(helm, { ready: true, icon: prefs[ICON_PREF] || 'glow', vertical: prefs[LAYOUT_PREF] === 2, compact: prefs[COMPACT_PREF] === true });
      // Glow turned off in setup (or by an agent) and no background picked
      // here yet: use Plain, and remember it so the next new tab paints it first.
      if (prefs[GLOW_PREF] === false && !settings.bg) { settings.bg = 'plain'; save(); applyBg(); }
    } catch {}
    syncPanel();
  }
  host.on('prefs-changed', loadHelmPrefs);

  // ---- the search box ----
  const box = $('.box'), inner = box.querySelector('.inner'), atList = box.querySelector('.atts');
  const input = $('#q'), send = box.querySelector('.send'), suggest = $('#suggest'), picker = box.querySelector('.picker');
  // Setup's Cast off: what the user typed after Return, before this page took
  // over the tab, goes in front of anything typed here since (UI council
  // track 9: the first character lands once).
  // A Return typed after the text comes as a trailing newline: the text goes
  // in first, in one change (VoiceOver reads the field once), then it's
  // submitted. Return alone never gets here.
  if (window.helmFromSetup) {
    host.typedAhead().then(held => {
      const submit = /\n$/.test(held || '');
      const text = (held || '').replace(/\n+$/, '');
      if (!text) return;
      input.value = text + input.value;
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
      input.dispatchEvent(new Event('input'));
      if (submit) go();
    }).catch(() => {});
  }
  const say = n => dispatchEvent(new CustomEvent(n));
  new ResizeObserver(() => { box.style.height = inner.offsetHeight + 'px'; }).observe(inner);

  let atts = [], seq = 0;
  const size = n => n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`;
  const ext = n => (n.includes('.') ? n.split('.').pop() : 'file').slice(0, 4).toUpperCase();
  function add(files) {
    const room = 10 - atts.length, take = [...files].slice(0, room);
    if (files.length > room) toast('Up to 10 attachments');
    take.forEach((f, n) => {
      const a = { id: ++seq, kind: f.type.startsWith('image/') ? 'image' : 'file', name: f.name || 'pasted image', size: f.size, file: f };
      if (a.kind === 'image') a.url = URL.createObjectURL(f);
      atts.push(a);
      const li = document.createElement('li');
      li.className = `att ${a.kind === 'image' ? 'img' : 'file'} reading`;
      li.dataset.id = a.id; li.title = a.name; li.style.animationDelay = `${n * 60}ms`;
      if (a.kind === 'image') { const img = new Image(); img.src = a.url; img.alt = a.name; li.append(img); }
      else {
        li.innerHTML = '<span class="ft"></span><span class="fn"><b></b><small></small></span>';
        li.querySelector('.ft').textContent = ext(a.name);
        li.querySelector('b').textContent = a.name;
        li.querySelector('small').textContent = size(a.size);
      }
      const x = document.createElement('button');
      x.type = 'button'; x.className = 'x'; x.innerHTML = ICON.x; x.setAttribute('aria-label', `Remove ${a.name}`);
      x.addEventListener('click', () => { remove(a.id); input.focus(); });
      li.append(x); atList.append(li);
      setTimeout(() => li.classList.remove('reading'), 520 + n * 90);
    });
    if (take.length) { say('helm-surge'); update(); input.focus(); closeSuggest(); }
  }
  function remove(id) {
    const a = atts.find(t => t.id === id); if (!a) return;
    atts = atts.filter(t => t.id !== id);
    if (a.url) URL.revokeObjectURL(a.url);
    const li = atList.querySelector(`[data-id="${id}"]`);
    li.classList.add('leaving'); setTimeout(() => li.remove(), 230);
    update();
  }
  function clearAll() {
    atts.forEach(a => a.url && URL.revokeObjectURL(a.url));
    atts = []; atList.replaceChildren(); input.value = ''; update();
  }
  function update() {
    const ready = input.value.trim() !== '' || atts.length > 0;
    send.classList.toggle('ready', ready);
    send.tabIndex = ready ? 0 : -1;
  }

  const choose = accept => { picker.accept = accept; picker.click(); };
  picker.addEventListener('change', () => { add(picker.files); picker.value = ''; });
  box.querySelector('.attach').addEventListener('click', () => choose(''));
  box.querySelector('.lens').addEventListener('click', () => choose('image/*'));

  addEventListener('paste', e => {
    if (dlg.open) return;
    const files = [...(e.clipboardData?.files || [])];
    if (files.length) { e.preventDefault(); add(files); }
    else if (document.activeElement === document.body && e.clipboardData?.getData('text')) {
      e.preventDefault(); input.focus(); input.value += e.clipboardData.getData('text'); input.dispatchEvent(new Event('input'));
    }
  });
  let depth = 0;
  const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
  addEventListener('dragenter', e => { if (!hasFiles(e)) return; e.preventDefault(); if (++depth === 1) document.body.classList.add('dragging'); });
  addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
  addEventListener('dragleave', e => { if (!hasFiles(e)) return; if (--depth <= 0) { depth = 0; document.body.classList.remove('dragging'); } });
  addEventListener('drop', e => { if (!hasFiles(e)) return; e.preventDefault(); depth = 0; document.body.classList.remove('dragging'); add(e.dataTransfer.files); });

  // Suggestions, built the way the address bar orders them.
  let opts = [], sel = -1;
  const looksLikeUrl = q => /^(https?:\/\/)?(localhost|[\w-]+(\.[\w-]+)+)(:\d+)?(\/\S*)?$/i.test(q);
  function calc(q) {
    if (!/^[\d\s.+\-*/×÷^()]+$/.test(q) || !/\d\s*[+\-*/×÷^]\s*[\d(]/.test(q)) return null;
    try { const v = Function(`"use strict";return (${q.replace(/×/g, '*').replace(/÷/g, '/').replace(/\^/g, '**')})`)(); return Number.isFinite(v) ? +v.toPrecision(12) : null; } catch { return null; }
  }
  const boldRest = (s, q) => s.toLowerCase().startsWith(q.toLowerCase()) ? esc(s.slice(0, q.length)) + '<b>' + esc(s.slice(q.length)) + '</b>' : esc(s);
  const boldMatch = (s, q) => { const i = s.toLowerCase().indexOf(q.toLowerCase()); return i < 0 ? esc(s) : esc(s.slice(0, i)) + '<b>' + esc(s.slice(i, i + q.length)) + '</b>' + esc(s.slice(i + q.length)); };

  // History and the engine's suggestions come from the browser. The list is
  // drawn at once from what's known and again when the answer arrives.
  let remote = { q: '', history: [], words: [] }, remoteTimer = 0;
  // Site-search aliases (SO3): "yt cats" searches the site whose keyword is
  // "yt". The first row names the site before you press Enter.
  let aliases = new Map();
  host.aliases?.().then(list => { aliases = new Map((list || []).map(a => [a.keyword.toLowerCase(), a])); }).catch(() => {});
  function aliasOf(q) {
    const m = /^(\S+)\s+(.+)$/.exec(q);
    const site = m && aliases.get(m[1].toLowerCase());
    return site ? { site, terms: m[2] } : null;
  }
  function fetchRemote(q) {
    clearTimeout(remoteTimer);
    remoteTimer = setTimeout(async () => {
      const [history, body] = await Promise.all([
        host.history(q, 6).catch(() => []), host.suggest(q).catch(() => null)]);
      let words = [];
      try { const data = JSON.parse(body); words = Array.isArray(data?.[1]) ? data[1].filter(w => typeof w === 'string') : []; } catch {}
      if (input.value.trim() !== q) return;
      remote = { q, history, words };
      if (document.activeElement === input) buildSuggest(true);
    }, 60);
  }
  function buildSuggest(fromRemote = false) {
    const q = input.value.trim(), ql = q.toLowerCase();
    if (q && remote.q !== q && !fromRemote) fetchRemote(q);
    const keep = fromRemote ? opts[sel]?.value : undefined;
    opts = []; let head = '';
    if (!q) {
      if (atts.length) return closeSuggest();
      head = '<div class="head">Recent searches</div>';
      opts = recent.slice(0, 5).map(r => ({ kind: 'recent', lead: ICON.clock, html: esc(r), value: r, removable: true }));
    } else {
      // The first row is what Enter does (open the address, or search), then
      // your open tabs, then the rest. Each row says what it does.
      const urlRow = { kind: 'url', lead: favicon(q), html: esc(q.replace(/^https?:\/\//, '')), tag: 'Open', value: q };
      const imgs = atts.filter(a => a.kind === 'image').length;
      const searchRow = { kind: 'search', lead: ICON.search, html: esc(q), sub: imgs ? 'Google Lens with your image' : `${esc(engineName)}`, value: q };
      const alias = !imgs && aliasOf(q);
      if (alias) {
        let siteHost = '';
        try { siteHost = new URL(alias.site.url.replace(/\{[^}]*\}/g, 'x')).hostname; } catch {}
        opts.push({ kind: 'alias', lead: favicon(siteHost ? `https://${siteHost}` : ''), html: esc(alias.terms), sub: esc(alias.site.name), value: alias.terms, keyword: alias.site.keyword });
      }
      opts.push(looksLikeUrl(q) && !imgs ? urlRow : searchRow);
      const seenTabs = new Set();
      for (const t of openTabsList.filter(t => ((t.title || '').toLowerCase().includes(ql) || hostOf(t.url).includes(ql)) && !seenTabs.has(t.url) && seenTabs.add(t.url)).slice(0, 3))
        opts.push({ kind: 'tab', id: t.id, lead: favicon(t.url, t.title), html: boldMatch(t.title || hostOf(t.url), q), sub: esc(hostOf(t.url)), tag: 'Switch to tab', value: t.url });
      if (looksLikeUrl(q) && !imgs) opts.push(searchRow);
      const n = calc(q);
      if (n !== null) opts.push({ kind: 'calc', lead: ICON.calc, html: `<b>${n.toLocaleString()}</b>`, sub: `${esc(q)} =`, tag: 'Copy', value: String(n) });
      for (const r of recent) if (r.toLowerCase().startsWith(ql) && r.toLowerCase() !== ql)
        opts.push({ kind: 'recent', lead: ICON.clock, html: boldRest(r, q), value: r, removable: true });
      if (remote.q === q) {
        const shown = new Set([ql, ...recent.map(r => r.toLowerCase())]);
        for (const w of remote.words.slice(0, 4)) if (!shown.has(w.toLowerCase()) && shown.add(w.toLowerCase()))
          opts.push(looksLikeUrl(w)
            ? { kind: 'url', lead: favicon(w), html: esc(w.replace(/^https?:\/\//, '')), tag: 'Open', value: w }
            : { kind: 'recent', lead: ICON.search, html: boldRest(w, q), value: w });
        for (const h of remote.history.slice(0, 3))
          opts.push({ kind: 'history', lead: favicon(h.url, h.title), html: boldMatch(h.title || hostOf(h.url), q), sub: esc(hostOf(h.url)), tag: 'Open', value: h.url });
      }
      opts = mergeDestinations(opts).slice(0, 8);
    }
    if (!opts.length) return closeSuggest();
    // The highlighted row is what Enter does: the first one.
    const kept = opts.findIndex(o => o.value === keep);
    sel = q ? (kept >= 0 ? kept : 0) : -1;
    suggest.innerHTML = head + opts.map((o, i) => `<div class="opt" role="option" id="opt-${i}" data-i="${i}" aria-selected="${i === sel}">
      <span class="lead">${o.lead}</span><span class="t">${o.html}</span>${o.sub ? `<span class="s">${o.sub}</span>` : '<span class="s"></span>'}
      ${o.tag ? `<span class="tag">${o.tag}</span>` : ''}${o.removable ? `<button type="button" class="rm" tabindex="-1" data-rm="${i}" aria-label="Remove ${esc(o.value)} from history">${ICON.x}</button>` : ''}</div>`).join('');
    suggest.hidden = false; box.classList.add('open');
    input.setAttribute('aria-expanded', 'true');
    sel >= 0 ? input.setAttribute('aria-activedescendant', `opt-${sel}`) : input.removeAttribute('aria-activedescendant');
  }
  // Z18: rows that open the same page (the typed address, a suggestion that
  // is an address, history) collapse into the first; a tab of that page stays,
  // since switching to it is a different thing to do. Rows that still read
  // the same, two pages of one site with one title, show their paths.
  function destKey(u) {
    try { const x = new URL(toUrl(u)); return (x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/$/, '') + x.search).toLowerCase(); }
    catch { return String(u).toLowerCase(); }
  }
  function mergeDestinations(list) {
    // History of a page that's open in a tab goes; Switch to tab does that job.
    const seen = new Set(list.filter(o => o.kind === 'tab').map(o => destKey(o.value)));
    const out = list.filter((o, i) => {
      if (o.kind !== 'url' && o.kind !== 'history') return true;
      const key = destKey(o.value);
      if (i === 0) return seen.add(key), true; // what Enter does always stays
      return !seen.has(key) && seen.add(key);
    });
    const look = o => `${o.html}|${o.sub || ''}`;
    const counts = new Map();
    for (const o of out) if (o.kind === 'history' || o.kind === 'tab') counts.set(look(o), (counts.get(look(o)) || 0) + 1);
    for (const o of out) {
      if ((o.kind === 'history' || o.kind === 'tab') && counts.get(look(o)) > 1) {
        try { const x = new URL(o.value); o.sub = esc(x.hostname.replace(/^www\./, '') + (x.pathname === '/' && !x.search ? '' : x.pathname) + x.search); } catch {}
      }
    }
    return out;
  }
  function closeSuggest() {
    suggest.hidden = true; box.classList.remove('open'); opts = []; sel = -1;
    input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant');
  }
  function move(d) {
    if (!opts.length) return;
    sel = sel < 0 ? (d > 0 ? 0 : opts.length - 1) : (sel + d + opts.length) % opts.length;
    suggest.querySelectorAll('.opt').forEach((el, i) => el.setAttribute('aria-selected', String(i === sel)));
    input.setAttribute('aria-activedescendant', `opt-${sel}`);
  }
  suggest.addEventListener('pointermove', e => { const el = e.target.closest('.opt'); if (el && +el.dataset.i !== sel) { sel = +el.dataset.i - 0; move(0); } });
  suggest.addEventListener('pointerdown', e => e.preventDefault());
  suggest.addEventListener('click', e => {
    const rm = e.target.closest('[data-rm]');
    if (rm) { const o = opts[+rm.dataset.rm]; recent = recent.filter(r => r !== o.value); store.set('recent', recent); buildSuggest(); return; }
    const el = e.target.closest('.opt'); if (el) act(opts[+el.dataset.i]);
  });

  const toUrl = q => /^[a-z][\w+.-]*:/i.test(q) ? q : 'https://' + q;
  function act(o) {
    if (o.kind === 'calc') { navigator.clipboard?.writeText(o.value).catch(() => {}); return toast(`Copied ${o.value}`); }
    if (o.kind === 'tab') { closeSuggest(); return host.switchTab(o.id); }
    if (o.kind === 'url' || o.kind === 'history') return fly(() => location.assign(toUrl(o.value)));
    if (o.kind === 'alias') {
      const typed = input.value.trim();
      recent = [typed, ...recent.filter(r => r !== typed)].slice(0, 8); store.set('recent', recent);
      return fly(() => host.search(o.value, o.keyword));
    }
    if (o.kind === 'recent') { input.value = o.value; }
    go();
  }
  function go() {
    const q = input.value.trim();
    if (!q && !atts.length) return;
    if (q && looksLikeUrl(q) && !atts.length) return fly(() => location.assign(toUrl(q)));
    const image = atts.find(a => a.kind === 'image');
    if (atts.length && !image) return toast('Helm searches with images. Other files can\'t be searched yet.');
    if (q) { recent = [q, ...recent.filter(r => r !== q)].slice(0, 8); store.set('recent', recent); }
    if (image) return fly(() => lens(image, q));
    fly(() => host.search(q));
  }
  function fly(goNow) {
    closeSuggest(); say('helm-send');
    goNow();
  }
  // Google Lens: the same multipart POST Chromium's "Search image with Google
  // Lens" sends, as a normal navigation of this tab. Big images are scaled to
  // 2000 px on the long side first.
  async function lens(att, q) {
    let blob = att.file;
    try {
      const bitmap = await createImageBitmap(blob);
      const k = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
      if (k < 1 || blob.size > 6 * 1048576) {
        const c = new OffscreenCanvas(Math.round(bitmap.width * k), Math.round(bitmap.height * k));
        c.getContext('2d').drawImage(bitmap, 0, 0, c.width, c.height);
        blob = await c.convertToBlob({ type: 'image/jpeg', quality: 0.9 });
      }
    } catch {}
    const file = new File([blob], blob.type === 'image/jpeg' ? 'image.jpg' : (att.name || 'image.png'), { type: blob.type || 'image/png' });
    const form = document.createElement('form');
    form.method = 'post'; form.enctype = 'multipart/form-data'; form.hidden = true;
    const params = new URLSearchParams({ ep: 'ccm', re: 'df', s: '4', st: String(Date.now()) });
    if (q) params.set('q', q);
    form.action = `https://lens.google.com/v3/upload?${params}`;
    const field = document.createElement('input');
    field.type = 'file'; field.name = 'encoded_image';
    const dt = new DataTransfer(); dt.items.add(file); field.files = dt.files;
    form.append(field); document.body.append(form); form.submit();
  }

  box.addEventListener('submit', e => { e.preventDefault(); sel >= 0 && opts[sel] ? act(opts[sel]) : go(); });
  input.addEventListener('input', () => { say('helm-keystroke'); update(); buildSuggest(); });
  // The search box's autofocus doesn't open Recent searches: a list popping
  // open on every new tab read as a flash. A click in the box, Tab into it, or
  // the down arrow opens it.
  const openedAt = performance.now();
  let userInput = false;
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => { userInput = true; document.body.classList.add('interacted'); }, { capture: true, passive: true });
  input.addEventListener('focus', () => { if (userInput || performance.now() - openedAt > 1000) buildSuggest(); });
  input.addEventListener('pointerdown', () => { if (suggest.hidden) setTimeout(buildSuggest, 0); });
  input.addEventListener('blur', () => setTimeout(() => { if (!box.contains(document.activeElement)) closeSuggest(); }, 0));
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); suggest.hidden ? buildSuggest() : move(1); }
    else if (e.key === 'ArrowUp' && opts.length) { e.preventDefault(); move(-1); }
    else if (e.key === 'Escape') {
      if (!suggest.hidden) { e.preventDefault(); closeSuggest(); }
      else if (input.value || atts.length) { e.preventDefault(); clearAll(); }
      else input.blur();
    } else if (e.key === 'Backspace' && !input.value && atts.length) { e.preventDefault(); remove(atts[atts.length - 1].id); }
    else if (e.key === 'Delete' && e.shiftKey && sel >= 0 && opts[sel]?.removable) {
      e.preventDefault(); recent = recent.filter(r => r !== opts[sel].value); store.set('recent', recent); buildSuggest();
    }
  });

  // ---- page-wide keys and clicks ----
  addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!menu.hidden) { e.preventDefault(); return closeTileMenu(true); }
      if (panel.classList.contains('on')) { e.preventDefault(); return closePanel(); }
    }
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || dlg.open) return;
    if (document.activeElement !== document.body) return;
    // Like Chromium: start typing anywhere and it lands in the search box.
    if (e.key === '/') { e.preventDefault(); input.focus(); }
    else if (e.key.length === 1 && e.key !== ' ') input.focus();
  });
  addEventListener('pointerdown', e => {
    if (!menu.hidden && !menu.contains(e.target) && !e.target.closest('.more')) closeTileMenu(false);
    if (panel.classList.contains('on') && !panel.contains(e.target) && !customizeBtn.contains(e.target) && !dlg.open) closePanel();
    if (!suggest.hidden && !box.contains(e.target)) closeSuggest();
  });

  // ---- aurora ----
  const sky = $('#glow');
  // Starts asleep; applyBg() below wakes it unless the background hides it.
  glow = window.mountGlow?.(sky, { zoom: 0.8, oy: 0.46, sat: 1.15, gain: 1.05, drift: 2.2, lean: 0.8, scale: 0.35, active: false, blurPx: 18, tint: glowTint, mask: true, breathe: true, motion: glowMotion });
  const kick = cls => { sky.classList.remove('swell', 'flare'); void sky.offsetWidth; sky.classList.add(cls); };
  // No swell per keystroke: the glow answers paste, drop and send only.
  addEventListener('helm-surge', () => kick('swell'));
  addEventListener('helm-send', () => kick('flare'));

  // The engine's name goes in the box; Helm follows the one set in Settings.
  function showEngine(name) {
    if (!name) return;
    engineName = name;
    input.placeholder = `Search ${name} or type a URL`;
    input.setAttribute('aria-label', input.placeholder);
  }
  showEngine(engineName);
  host.engine().then(info => {
    if (!info?.name) return;
    try { localStorage.setItem('helm.engine', JSON.stringify(info)); } catch {}
    showEngine(info.name);
  }).catch(() => {});
  host.on('engine-changed', info => showEngine(info?.name));

  if (document.documentElement.dataset.handoff) {
    // From setup: keep its dark last frame on screen, then crossfade (the
    // body's .4 s background transition) to your theme.
    glow?.set({ active: true });
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => {
      delete document.documentElement.dataset.handoff;
      applyBg(); syncPanel();
    }, 120)));
    update();
  } else {
    applyBg(); update(); syncPanel();
  }
  applyLook(); renderTiles(); loadMostVisited(); loadHelmPrefs(); loadSections(); refreshTabs();
  if (settings.mode === 'folder') loadFolder();
  // Coming back to an old new tab: refresh what may have changed.
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') loadMostVisited(); });
  setTimeout(() => document.body.classList.add('settled'), 1600);
  // After the autofocus has landed: from here on the glow eases to new heights.
  setTimeout(() => document.body.classList.add('primed'), 400);
})();
