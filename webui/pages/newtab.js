// Helm's new tab page (chrome://new-tab-page), served by the browser itself.
// Works like a Chromium new tab: editable shortcuts with undo, address-bar
// suggestions and a Customize panel that remembers your choices. Plus an
// image search with Google Lens (the camera button, paste or drop).
// Everything it shows comes from the browser through host.js: most visited
// sites, history, the search engine's suggestions and Helm's prefs.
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
  // Site icons as the browser has them (host.siteIcon, review item 24): the
  // icon an open tab of the site shows, the same one the sidebar draws, else
  // the favicon cache. Kept here by host with how dark the artwork is, so the
  // first frame (boot.js's cached tiles) already has them. A host the browser
  // has no icon for gets its coloured initial, never the grey globe.
  let icons = store.get('icons', {});
  const pageOf = url => (/^[a-z]+:\/\//i.test(url) ? url : 'https://' + url);
  const isSite = url => /^https?:\/\//i.test(url) || /^[\w-]+(\.[\w-]+)+/.test(url);
  const brandOf = h => Object.keys(BRAND).find(k => h === k || h.endsWith('.' + k));
  function favicon(url, name = '') {
    const h = hostOf(url);
    const key = brandOf(h);
    if (key) return `<svg class="fav" viewBox="0 0 24 24" aria-hidden="true">${BRAND[key]()}</svg>`;
    const letter = (name || h).trim().charAt(0).toUpperCase() || '?';
    const m = MONO[[...h].reduce((a, c) => a + c.charCodeAt(0), 0) % MONO.length];
    const known = icons[h];
    if (isSite(url) && known?.src !== null) {
      const src = known?.src || host.favicon(pageOf(url), 24, true);
      return `<img class="fav" src="${esc(src)}" alt="" data-letter="${esc(letter)}" data-m="${m}"${known?.tone ? ` data-tone="${known.tone}"` : ''}>`;
    }
    return `<span class="mono" style="--m:${m}" aria-hidden="true">${esc(letter)}</span>`;
  }
  // A favicon that fails to load becomes the coloured initial.
  const toMono = img => {
    const mono = document.createElement('span');
    mono.className = 'mono'; mono.style.setProperty('--m', img.dataset.m); mono.textContent = img.dataset.letter;
    img.replaceWith(mono);
  };
  addEventListener('error', e => {
    const img = e.target;
    if (img instanceof HTMLImageElement && img.classList.contains('fav')) toMono(img);
  }, true);
  // Ones that failed in boot.js's tiles, before this listener existed.
  document.querySelectorAll('img.fav').forEach(img => { if (img.complete && !img.naturalWidth && img.dataset.letter) toMono(img); });
  // How the artwork reads on its own: 'dark' (GitHub's black mark), 'light'
  // (a white one), or '' for mid tones and icons with their own background.
  function toneOf(src) {
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => {
        try {
          const n = 24, c = document.createElement('canvas');
          c.width = c.height = n;
          const ctx = c.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(img, 0, 0, n, n);
          const px = ctx.getImageData(0, 0, n, n).data;
          let lum = 0, ink = 0, solid = 0;
          for (let i = 0; i < px.length; i += 4) {
            const a = px[i + 3] / 255;
            if (a > .9) solid++;
            if (a < .2) continue;
            lum += a * (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255; ink += a;
          }
          if (!ink || solid > n * n * .8) return resolve('');
          lum /= ink;
          resolve(lum < .3 ? 'dark' : lum > .88 ? 'light' : '');
        } catch { resolve(''); }
      };
      img.onerror = () => resolve('');
      img.src = src;
    });
  }
  // Asks the browser once per page for each tile's icon, and redraws the
  // tiles if any changed.
  const iconsAsked = new Set();
  let iconsTimer = 0;
  function refreshIcons() {
    clearTimeout(iconsTimer);
    iconsTimer = setTimeout(async () => {
      const sites = list().flatMap(s => s.items || [s]).filter(s => isSite(s.url) && !brandOf(hostOf(s.url)) && !iconsAsked.has(hostOf(s.url)));
      if (!sites.length) return;
      let changed = false;
      await Promise.all(sites.map(async s => {
        const h = hostOf(s.url);
        iconsAsked.add(h);
        let src = null;
        try { src = await host.siteIcon(pageOf(s.url), 48); } catch { return; }
        const next = { src: typeof src === 'string' && src.startsWith('data:image/') ? src : null, tone: '' };
        if (next.src) next.tone = await toneOf(next.src);
        if (icons[h]?.src !== next.src || icons[h]?.tone !== next.tone) { icons[h] = next; changed = true; }
      }));
      if (!changed) return;
      // Only the sites the page can show keep their icons.
      const keep = new Set([...mostVisited, ...allLinks(), ...Object.values(folderCache).flatMap(f => f.sites)].map(s => hostOf(s.url)));
      icons = Object.fromEntries(Object.entries(icons).filter(([h]) => keep.has(h)));
      store.set('icons', icons);
      renderTiles();
    }, 150);
  }

  // ---- data: everything comes from the browser (host.js) ----
  const DEFAULT_SHORTCUTS = [];
  let recent = store.get('recent', []);
  let engineName = (() => { try { return JSON.parse(localStorage.getItem('helm.engine') || 'null')?.name || 'Google'; } catch { return 'Google'; } })();

  // The page follows the window's light or dark appearance. "Automatic" is
  // Aurora in dark and Paper in light; Aurora and Plain take the window colour.
  const scheme = () => (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  // rows: 0 is All. cols: 'auto' or 4 to 8. size: small, medium or large.
  const DEFAULTS = { bg: 'auto', mode: 'most', rows: 1, labels: true, logo: true, closed: false, reading: false, layout: 'centred', dim: 25, blur: 0, folder: '', cols: 'auto', size: 'medium' };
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
  // Shortcut groups (helium.helm.ntp.dials), like Vivaldi's Speed Dial:
  //   { groups: [{ id, name, kind, folder, items }], active, hidden }
  // Each group shows your own list ('mine'), Most visited ('most') or a
  // bookmarks folder ('folder'). Your own list holds shortcuts ({ name, url })
  // and folders ({ id, name, items: [shortcuts] }). The first group's kind and
  // folder are Customise's Shortcuts and folder options (settings.mode and
  // .folder, which presets and Settings set); its own kind is remembered for
  // when Shortcuts is Hidden. hidden: the Most visited sites you hid.
  // One group is the page as it always was: no group tabs.
  // Older pages kept the list and hidden sites in this page's storage only;
  // they move into the group pref unchanged (loadHelmPrefs).
  const DIALS_PREF = 'helium.helm.ntp.dials';
  const KINDS = ['mine', 'most', 'folder'];
  const str = (v, max = 2048) => (typeof v === 'string' ? v.slice(0, max) : '');
  const cleanLink = x => (x && typeof x === 'object' && typeof x.url === 'string' && x.url ? { name: str(x.name, 200), url: str(x.url) } : null);
  // Same shape and key order as the browser hands back, so copies compare as
  // text.
  function cleanDials(d) {
    if (!d || typeof d !== 'object' || !Array.isArray(d.groups) || !d.groups.length) return null;
    const ids = new Set();
    const uid = id => { id = str(id, 40) || Math.random().toString(36).slice(2, 9); while (ids.has(id)) id += 'x'; ids.add(id); return id; };
    const groups = d.groups.filter(g => g && typeof g === 'object').map(g => ({
      folder: str(g.folder, 40),
      id: uid(g.id),
      items: (Array.isArray(g.items) ? g.items : []).map(x => (x && Array.isArray(x.items)
        ? { id: uid(x.id), items: x.items.map(cleanLink).filter(Boolean), name: str(x.name, 200) }
        : cleanLink(x))).filter(Boolean),
      kind: KINDS.includes(g.kind) ? g.kind : 'mine',
      name: str(g.name, 200),
    }));
    if (!groups.length) return null;
    return {
      active: groups.some(g => g.id === d.active) ? d.active : groups[0].id,
      groups,
      hidden: (Array.isArray(d.hidden) ? d.hidden : []).filter(u => typeof u === 'string'),
    };
  }
  let dials = cleanDials(store.get('dials', null)) || cleanDials({
    groups: [{ id: 'main', kind: KINDS.includes(settings.mode) ? settings.mode : 'most', folder: settings.folder, items: store.get('shortcuts', DEFAULT_SHORTCUTS) }],
    hidden: store.get('hidden', []),
  });
  // Most visited comes from the browser; sites you hide stay hidden.
  // The last list shown, so the first frame has its tiles: arriving a moment
  // later, they pushed the centred logo and search box up by a row.
  let mostVisited = store.get('most', []);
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
  let dialsTimer = 0, dialsPending = false;
  const saveDials = () => {
    // The first group remembers its own kind and folder, for when Shortcuts
    // is Hidden and for when it moves along the row.
    const first = dials.groups[0];
    first.kind = kindOf(first); first.folder = folderOf(first);
    store.set('dials', dials);
    clearTimeout(dialsTimer);
    dialsPending = true;
    dialsTimer = setTimeout(() => host.setPref(DIALS_PREF, dials).catch(() => {}).finally(() => { dialsPending = false; }), 300);
  };
  const save = () => { store.set('settings', settings); savePref(); saveDials(); };
  // ---- what a most-visited tile is: one per site, never a search page,
  // named the way people say it ("MDN", not "developer.moz…").
  // Most visited keeps up to 24 sites, for more rows and columns.
  const MOST = 24;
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
      .filter(x => /^https?:/i.test(x.url) && !dials.hidden.includes(x.url) && !isSearchPage(x.url, x.title) && !isSignIn(hostOf(x.url)))
      .map(x => ({ name: nameFor(x.url, x.title), url: x.url, full: x.title || hostOf(x.url) }))
      // One per site, and never two tiles with the same name.
      .filter(x => { const k = siteOf(hostOf(x.url)), n = 'n:' + x.name.toLowerCase(); return !seen.has(k) && !seen.has(n) && seen.add(k) && seen.add(n); })
      .slice(0, MOST);
    // Redraw only if the list changed, so the tiles' fade doesn't play twice.
    if (JSON.stringify(mostVisited) === JSON.stringify(store.get('most', []))) return;
    store.set('most', mostVisited);
    if (kindOf(shownGroup()) === 'most') renderTiles();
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
  const newId = () => Math.random().toString(36).slice(2, 9);
  const shownGroup = () => dials.groups.find(g => g.id === dials.active) || dials.groups[0];
  // The first group follows Customise's Shortcuts and folder options.
  function kindOf(g) { return g === dials.groups[0] && KINDS.includes(settings.mode) ? settings.mode : g.kind; }
  function folderOf(g) { return g === dials.groups[0] ? settings.folder || '' : g.folder; }
  const allLinks = () => dials.groups.flatMap(g => g.items.flatMap(x => x.items || [x]));
  // A folder of your own shortcuts open in place of the group (in memory
  // only: every new tab opens on the group).
  let openFolder = null;
  const folderNow = () => (openFolder && kindOf(shownGroup()) === 'mine' ? shownGroup().items.find(x => x.id === openFolder && x.items) || null : null);
  // The list being shown and edited: the open folder's, or the group's own.
  const ownList = () => folderNow()?.items || shownGroup().items;
  // Shortcuts from a bookmarks folder (UI council track 6, G5, like Safari's
  // Favourites): its sites in its order, read-only here. Kept by folder id
  // ('' is Automatic), so each group's tiles are there in the first frame.
  let folderCache = store.get('folder-cache', null) || { [settings.folder || '']: { title: '', sites: store.get('folder-sites', []) } };
  async function loadFolder() {
    const id = folderOf(shownGroup());
    let next = { title: '', sites: [] };
    try {
      const r = await host.folderSites(id);
      next = { title: r?.title || '', sites: (r?.sites || []).map(s => ({ url: s.url, name: s.title || hostOf(s.url), full: s.title })) };
    } catch {}
    if (JSON.stringify(next) === JSON.stringify(folderCache[id])) return;
    folderCache[id] = next;
    // Only the folders some group shows stay cached.
    const used = new Set(dials.groups.filter(g => kindOf(g) === 'folder').map(folderOf));
    folderCache = Object.fromEntries(Object.entries(folderCache).filter(([k]) => used.has(k) || k === id));
    store.set('folder-cache', folderCache);
    renderTiles();
  }
  host.on('bookmarks-changed', () => { if (kindOf(shownGroup()) === 'folder') loadFolder(); });
  const list = () => {
    if (settings.mode === 'hidden') return [];
    const g = shownGroup(), kind = kindOf(g);
    return kind === 'mine' ? ownList() : kind === 'most' ? mostVisited.filter(x => !dials.hidden.includes(x.url)) : kind === 'folder' ? folderCache[folderOf(g)]?.sites || [] : [];
  };
  const isMine = () => settings.mode !== 'hidden' && kindOf(shownGroup()) === 'mine';
  // A group you haven't named goes by what it shows. New groups get a name.
  const groupName = g => g.name || (kindOf(g) === 'most' ? 'Most visited'
    : kindOf(g) === 'folder' ? folderCache[folderOf(g)]?.title || 'Bookmarks' : 'My shortcuts');
  // Tiles per row and how many rows: Automatic is about 550 pt of tiles (six
  // medium ones), wrapping in a narrow window.
  const AUTO_COLS = { small: 7, medium: 6, large: 5 };
  const perRow = () => (Number(settings.cols) >= 4 ? Number(settings.cols) : AUTO_COLS[settings.size] || 6);
  const room = () => (settings.rows > 0 ? settings.rows * perRow() : Infinity);
  const CHEVRON = I('<path d="m6 9 6 6 6-6"/>'), BACK = I('<path d="m15 18-6-6 6-6"/>');
  const CHECK = I('<path d="m5 12 5 5 9-10"/>');

  function groupsBar() {
    if (dials.groups.length < 2 || openFolder) return '';
    const shown = shownGroup();
    return `<div class="groups" role="tablist" aria-label="Shortcut groups">${dials.groups.map((g, i) => {
      const on = g === shown;
      return `<div class="gw${on ? ' on' : ''}" data-g="${esc(g.id)}"><button type="button" class="gtab" role="tab" aria-selected="${on}" tabindex="${on ? 0 : -1}" draggable="true" data-g="${esc(g.id)}">${esc(groupName(g))}</button>${on ? `<button type="button" class="gmore" data-g="${esc(g.id)}" aria-label="Options for ${esc(groupName(g))}" aria-haspopup="menu" aria-expanded="false">${CHEVRON}</button>` : ''}</div>`;
    }).join('')}<button type="button" class="gadd" data-gadd aria-label="Add group" title="Add group">${ICON.plus}</button></div>`;
  }
  function folderHead(f) {
    return `<div class="crumb"><button type="button" class="back" data-back title="Back to ${esc(groupName(shownGroup()))}" aria-label="Back to ${esc(groupName(shownGroup()))}">${BACK}<span>${esc(groupName(shownGroup()))}</span></button><input class="fname" value="${esc(f.name)}" aria-label="Folder name" placeholder="Folder" maxlength="60" spellcheck="false"></div>`;
  }
  const tileHtml = (s, i, mine) => (s.items ? `
      <div class="tile fold" style="--i:${i}" data-i="${i}" draggable="true">
        <button type="button" class="hit" data-open="${i}" title="${esc(s.name || 'Folder')}\n${s.items.length === 1 ? '1 shortcut' : `${s.items.length} shortcuts`}"><span class="ic">${s.items.slice(0, 4).map(x => `<span class="mini">${favicon(x.url, x.name)}</span>`).join('')}</span><span class="name">${esc(s.name || 'Folder')}</span></button>
        <button type="button" class="more" data-i="${i}" aria-label="More actions for ${esc(s.name || 'Folder')}" aria-haspopup="menu" aria-expanded="false">${ICON.dots}</button>
      </div>` : `
      <div class="tile" style="--i:${i}" data-i="${i}"${mine ? ' draggable="true"' : ''}>
        <a class="hit" href="${esc(s.url)}" data-i="${i}"${mine ? ' draggable="false"' : ''} title="${esc(s.full || s.name)}\n${esc(hostOf(s.url))}"><span class="ic">${favicon(s.url, s.name)}</span><span class="name">${esc(s.name)}</span></a>
        ${kindOf(shownGroup()) === 'folder' ? '' : `<button type="button" class="more" data-i="${i}" aria-label="More actions for ${esc(s.name)}" aria-haspopup="menu" aria-expanded="false">${ICON.dots}</button>`}
      </div>`);
  let tilesSig = window.helmBootTiles ? localStorage.getItem('helm-ntp:tiles-sig') : null;
  function renderTiles({ swap = false } = {}) {
    if (openFolder && !folderNow()) openFolder = null;
    const mine = isMine(), folder = folderNow();
    const items = list().slice(0, room());
    const canAdd = mine && items.length < room();
    tiles.hidden = settings.mode === 'hidden' || settings.layout === 'minimal';
    const html = (folder ? folderHead(folder) : groupsBar()) + items.map((s, i) => tileHtml(s, i, mine)).join('') + (canAdd ? `
      <div class="tile add" style="--i:${items.length}"><button type="button" class="hit" data-add><span class="ic">${ICON.plus}</span><span class="name">Add shortcut</span></button></div>` : '');
    // The same tiles as on screen (boot.js drew the last ones before the
    // first frame) stay untouched, so their icons don't reload. Different
    // ones swap at once. Only tiles arriving on an empty row fade in (.fresh).
    const iconSig = s => { const i = icons[hostOf(s.url)]; return i ? `${i.tone}:${i.src ? i.src.length + i.src.slice(-12) : '-'}` : ''; };
    const sigOf = s => (s.items ? ['F', s.id, s.name, s.items.slice(0, 4).map(iconSig).join(), s.items.map(x => x.url).join(' ')] : [s.url, s.name, iconSig(s)]);
    const view = dials.groups.length > 1 || folder ? [dials.active, folder?.id || '', folder?.name || '', dials.groups.map(g => groupName(g))] : null;
    const sig = JSON.stringify([kindOf(shownGroup()), canAdd, items.map(sigOf), ...(view ? [view] : [])]);
    refreshIcons();
    if (sig === tilesSig) return;
    const empty = !tiles.children.length;
    tilesSig = sig;
    // Keep a name being typed in the open folder's name field.
    const typing = document.activeElement?.classList.contains('fname') ? document.activeElement.value : null;
    tiles.innerHTML = html;
    if (typing !== null) { const f = tiles.querySelector('.fname'); f.value = typing; f.focus(); }
    tiles.classList.toggle('fresh', empty);
    if (swap) { tiles.classList.remove('swap'); void tiles.offsetWidth; tiles.classList.add('swap'); }
    // The next new tab paints what this one would open on: the group, not a
    // folder inside it.
    if (!folder) try { localStorage.setItem('helm-ntp:tiles-html', html); localStorage.setItem('helm-ntp:tiles-sig', sig); } catch {}
  }

  // Every change to the shortcuts and groups offers Undo.
  function change(label, fn, more = []) {
    const before = JSON.stringify(dials), mode = settings.mode, folder = settings.folder;
    fn();
    save(); renderTiles();
    if (label) toast(label, { actions: [{ label: 'Undo', fn: () => {
      dials = JSON.parse(before); settings.mode = mode; settings.folder = folder;
      save(); renderTiles(); syncPanel();
    } }, ...more] });
  }
  // Reorders and removals in the first place keep Customise's Shortcuts
  // option on the first group's kind.
  function regroup(fn) {
    const first = dials.groups[0];
    first.kind = kindOf(first); first.folder = folderOf(first);
    fn();
    const now = dials.groups[0];
    if (now !== first) {
      if (settings.mode !== 'hidden') settings.mode = now.kind;
      settings.folder = now.folder;
    }
  }

  // Your own shortcuts reorder: drag one onto another's side, or ⌥ and an
  // arrow key. Dropped on a shortcut's middle, the two make a folder; on a
  // folder, it goes in. On a group's name, it moves to that group; on the
  // open folder's back button, out of the folder.
  function moveShortcut(from, to, keepFocus) {
    const arr = ownList();
    if (from === to || to < 0 || to >= arr.length) return;
    const name = arr[from].name || 'Folder';
    change(`${name} moved`, () => { const [moved] = arr.splice(from, 1); arr.splice(to, 0, moved); });
    if (keepFocus) tiles.querySelector(`.tile[data-i="${to}"] .hit`)?.focus();
  }
  let drag = null;
  const clearDrop = () => tiles.querySelectorAll('.drop-into, .drop-before, .drop-after, .drop-to').forEach(el => el.classList.remove('drop-into', 'drop-before', 'drop-after', 'drop-to'));
  function dropZone(e) {
    if (!drag) return null;
    if (drag.group) {
      const w = e.target.closest('.gw');
      return w && w.dataset.g !== drag.group ? { el: w, kind: 'group' } : null;
    }
    const gw = e.target.closest('.gw');
    if (gw) {
      const g = dials.groups.find(x => x.id === gw.dataset.g);
      return g && g !== shownGroup() && kindOf(g) === 'mine' ? { el: gw, kind: 'to', g } : null;
    }
    if (e.target.closest('.back')) return ownList()[drag.from]?.items ? null : { el: e.target.closest('.back'), kind: 'out' };
    const t = e.target.closest('.tile[draggable="true"]');
    if (!t || +t.dataset.i === drag.from) return null;
    const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
    const rtl = getComputedStyle(tiles).direction === 'rtl';
    const dragged = ownList()[drag.from];
    const into = !dragged?.items && !folderNow() && x > .28 && x < .72;
    return { el: t, kind: into ? 'into' : (x < .5) !== rtl ? 'before' : 'after', i: +t.dataset.i };
  }
  tiles.addEventListener('dragstart', e => {
    const gtab = e.target.closest?.('.gtab');
    if (gtab) { drag = { group: gtab.dataset.g }; e.dataTransfer.effectAllowed = 'move'; return; }
    const t = e.target.closest?.('.tile[draggable="true"]');
    if (!t) return;
    drag = { from: +t.dataset.i }; e.dataTransfer.effectAllowed = 'move'; t.classList.add('dragging');
    closeTileMenu(false);
  });
  tiles.addEventListener('dragover', e => {
    const z = dropZone(e);
    clearDrop();
    if (!z) return;
    e.preventDefault();
    z.el.classList.add(z.kind === 'into' ? 'drop-into' : z.kind === 'before' ? 'drop-before' : z.kind === 'after' ? 'drop-after' : 'drop-to');
  });
  tiles.addEventListener('dragleave', e => { if (!tiles.contains(e.relatedTarget)) clearDrop(); });
  tiles.addEventListener('drop', e => {
    const z = dropZone(e), d = drag;
    // The drop redraws the tiles, so dragend lands on a node that's gone.
    drag = null;
    clearDrop();
    if (!z) return;
    e.preventDefault();
    if (z.kind === 'group') return moveGroup(d.group, dials.groups.findIndex(g => g.id === z.el.dataset.g));
    const from = d.from, arr = ownList(), item = arr[from];
    if (z.kind === 'before' || z.kind === 'after') {
      let to = z.i + (z.kind === 'after' ? 1 : 0);
      if (from < to) to--;
      return moveShortcut(from, to);
    }
    if (z.kind === 'to') return change(`${item.name} moved to ${groupName(z.g)}`, () => { arr.splice(from, 1); z.g.items.push(item); });
    if (z.kind === 'out') {
      const g = shownGroup(), f = folderNow();
      return change(`${item.name} moved out of ${f.name || 'the folder'}`, () => {
        arr.splice(from, 1);
        g.items.splice(g.items.indexOf(f) + 1, 0, item);
        if (!f.items.length) { g.items.splice(g.items.indexOf(f), 1); openFolder = null; }
      });
    }
    // Into: a folder takes it; a shortcut becomes a folder of the two.
    const target = arr[z.i];
    if (target.items) return change(`${item.name} added to ${target.name || 'Folder'}`, () => { arr.splice(from, 1); target.items.push(item); });
    change('Folder made', () => {
      const folder = { id: newId(), items: [target, item], name: 'Folder' };
      arr[z.i] = folder; arr.splice(arr.indexOf(item), 1);
    });
  });
  tiles.addEventListener('dragend', () => { drag = null; clearDrop(); tiles.querySelector('.dragging')?.classList.remove('dragging'); });
  tiles.addEventListener('keydown', e => {
    // Group names: arrows move along them, ⌥ and an arrow moves the group.
    const gtab = e.target.closest('.gtab');
    if (gtab && /^Arrow(Left|Right)$/.test(e.key)) {
      e.preventDefault();
      const i = dials.groups.findIndex(g => g.id === gtab.dataset.g), d = (e.key === 'ArrowLeft') !== (getComputedStyle(tiles).direction === 'rtl') ? -1 : 1;
      if (e.altKey) { moveGroup(gtab.dataset.g, i + d); tiles.querySelector(`.gtab[data-g="${CSS.escape(gtab.dataset.g)}"]`)?.focus(); return; }
      const next = dials.groups[(i + d + dials.groups.length) % dials.groups.length];
      switchGroup(next.id);
      tiles.querySelector(`.gtab[data-g="${CSS.escape(next.id)}"]`)?.focus();
      return;
    }
    if (gtab && e.key === 'F2') { e.preventDefault(); renameGroup(gtab.dataset.g); return; }
    if (e.target.classList.contains('fname')) {
      if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); e.target.value = folderNow()?.name || ''; e.target.blur(); }
      return;
    }
    if (!isMine() || !e.altKey || !/^Arrow/.test(e.key)) return;
    const a = e.target.closest('.tile .hit'); if (!a) return;
    e.preventDefault();
    const i = +a.closest('.tile').dataset.i;
    moveShortcut(i, i + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1), true);
  });
  // The open folder's name saves when you leave the field or press Return.
  tiles.addEventListener('change', e => {
    if (!e.target.classList.contains('fname')) return;
    const f = folderNow(), name = e.target.value.trim() || 'Folder';
    if (f && f.name !== name) change('Folder renamed', () => { f.name = name; });
  });
  tiles.addEventListener('click', e => {
    if (e.target.closest('a.hit')) return; // a normal link: the browser opens it
    if (e.target.closest('[data-add]')) return openDialog(-1);
    if (e.target.closest('[data-gadd]')) return addGroup();
    if (e.target.closest('[data-back]')) return closeFolder();
    const open = e.target.closest('[data-open]');
    if (open) return openFolderAt(+open.dataset.open);
    const gmore = e.target.closest('.gmore');
    if (gmore) return openGroupMenu(gmore, gmore.dataset.g);
    const gtab = e.target.closest('.gtab');
    if (gtab) return switchGroup(gtab.dataset.g);
    const more = e.target.closest('.more');
    if (more) openTileMenu(more, +more.dataset.i);
  });
  tiles.addEventListener('dblclick', e => { const gtab = e.target.closest('.gtab'); if (gtab) renameGroup(gtab.dataset.g); });
  // Right-click opens the same menus as the ⋯ and chevron buttons.
  tiles.addEventListener('contextmenu', e => {
    const gw = e.target.closest('.gw');
    if (gw) { e.preventDefault(); if (gw.dataset.g !== dials.active) switchGroup(gw.dataset.g); const b = tiles.querySelector('.gmore'); if (b) openGroupMenu(b, b.dataset.g); return; }
    const more = e.target.closest('.tile')?.querySelector('.more');
    if (more) { e.preventDefault(); openTileMenu(more, +more.dataset.i); }
  });

  // ---- groups and folders ----
  // Switching groups and opening folders keep the tiles' room, so the
  // search box and the group names stay where they are under the pointer.
  // It only grows while the page is open; Customise's tile options reset it.
  let held = 0;
  function holdHeight(reset = false) {
    held = reset ? 0 : Math.max(held, tiles.offsetHeight);
    tiles.style.minHeight = held ? `${held}px` : '';
  }
  function switchGroup(id) {
    if (id === dials.active && !openFolder) return;
    holdHeight();
    openFolder = null;
    dials.active = id;
    saveDials(); renderTiles({ swap: true }); syncPanel();
    if (kindOf(shownGroup()) === 'folder') loadFolder();
  }
  function moveGroup(id, to) {
    const from = dials.groups.findIndex(g => g.id === id);
    if (from < 0 || to < 0 || to >= dials.groups.length || from === to) return;
    change(`${groupName(dials.groups[from])} moved`, () => regroup(() => { const [g] = dials.groups.splice(from, 1); dials.groups.splice(to, 0, g); }));
  }
  function addGroup() {
    closePanel();
    const g = { folder: '', id: newId(), items: [], kind: 'mine', name: '' };
    change('', () => { dials.groups.push(g); dials.active = g.id; openFolder = null; });
    renameGroup(g.id, true);
  }
  function deleteGroup(id) {
    const g = dials.groups.find(x => x.id === id);
    if (!g || dials.groups.length < 2) return;
    change(`${groupName(g)} deleted`, () => regroup(() => {
      const i = dials.groups.indexOf(g);
      dials.groups.splice(i, 1);
      if (dials.active === id) dials.active = dials.groups[Math.max(0, i - 1)].id;
      openFolder = null;
    }));
    syncPanel();
    if (kindOf(shownGroup()) === 'folder') loadFolder();
  }
  function setKind(g, kind) {
    if (kind === 'hidden') { settings.mode = 'hidden'; return; }
    if (g === dials.groups[0]) settings.mode = kind;
    else { g.kind = kind; if (settings.mode === 'hidden') settings.mode = dials.groups[0].kind; }
  }
  // Rename in place: the name becomes a field; Return or leaving it saves,
  // Escape keeps the old name. A new group starts here.
  function renameGroup(id, fresh = false) {
    const gw = tiles.querySelector(`.gw[data-g="${CSS.escape(id)}"]`), g = dials.groups.find(x => x.id === id);
    if (!gw || !g) return;
    const i = dials.groups.indexOf(g);
    const input = document.createElement('input');
    input.className = 'gname'; input.value = g.name || (fresh ? '' : groupName(g)); input.placeholder = `Group ${i + 1}`;
    input.maxLength = 60; input.spellcheck = false; input.setAttribute('aria-label', 'Group name');
    input.style.width = `${Math.max(9, input.value.length + 2)}ch`;
    gw.replaceChildren(input);
    input.focus(); input.select();
    let done = false;
    const finish = keep => {
      if (done) return; done = true;
      const name = input.value.trim() || (fresh ? `Group ${i + 1}` : g.name);
      tilesSig = null;
      if (keep && name !== g.name && !(name === groupName(g) && !g.name)) change(fresh ? '' : 'Group renamed', () => { g.name = name; });
      else renderTiles();
      tiles.querySelector(`.gtab[data-g="${CSS.escape(id)}"]`)?.focus();
    };
    input.addEventListener('input', () => { input.style.width = `${Math.max(9, input.value.length + 2)}ch`; });
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); finish(true); }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(fresh); }
    });
    input.addEventListener('blur', () => finish(true));
  }
  function openFolderAt(i) {
    const f = ownList()[i];
    if (!f?.items) return;
    holdHeight();
    openFolder = f.id;
    renderTiles({ swap: true });
    tiles.querySelector('.tile .hit, .back')?.focus();
  }
  function closeFolder() {
    const id = openFolder;
    if (!id) return;
    openFolder = null;
    renderTiles({ swap: true });
    const at = shownGroup().items.findIndex(x => x.id === id);
    tiles.querySelector(`.tile[data-i="${at}"] .hit`)?.focus();
  }

  // Tile and group menus: Edit / Remove like Chromium, plus groups and folders.
  const menu = $('#tile-menu');
  let menuFor = null;
  const item = (act, icon, label, extra = '') => `<button type="button" role="menuitem" data-act="${act}"${extra}>${icon}${label}</button>`;
  function showMenu(btn, html, ctx) {
    closeTileMenu();
    menuFor = { btn, ...ctx };
    menu.innerHTML = html;
    const r = btn.getBoundingClientRect();
    menu.hidden = false;
    menu.style.left = Math.max(8, Math.min(r.left, innerWidth - menu.offsetWidth - 8)) + 'px';
    menu.style.top = Math.min(r.bottom + 6, innerHeight - menu.offsetHeight - 8) + 'px';
    btn.setAttribute('aria-expanded', 'true');
    menu.querySelector('button').focus();
  }
  function openTileMenu(btn, i) {
    const s = ownList()[i] || list()[i];
    if (!isMine()) return showMenu(btn, item('remove', ICON.hide, 'Don\'t show on this page'), { i });
    if (s.items) return showMenu(btn, item('open', FOLDER, 'Open folder') + item('rename', ICON.edit, 'Rename folder') + item('remove', ICON.trash, 'Remove folder'), { i });
    const others = folderNow() ? [] : dials.groups.filter(g => g !== shownGroup() && kindOf(g) === 'mine');
    showMenu(btn, item('edit', ICON.edit, 'Edit shortcut')
      + (folderNow() ? item('out', BACK, 'Move out of folder') : '')
      + others.map(g => item(`to:${g.id}`, MOVE, `Move to ${esc(groupName(g))}`)).join('')
      + item('remove', ICON.trash, 'Remove'), { i });
  }
  function openGroupMenu(btn, id) {
    const g = dials.groups.find(x => x.id === id), i = dials.groups.indexOf(g), kind = kindOf(g);
    const radio = (k, label) => `<button type="button" role="menuitemradio" aria-checked="${kind === k}" data-act="kind:${k}">${kind === k ? CHECK : '<span class="ico"></span>'}${label}</button>`;
    showMenu(btn, item('g-rename', ICON.edit, 'Rename group')
      + '<div class="sep" role="separator"></div>'
      + radio('mine', 'My shortcuts') + radio('most', 'Most visited') + radio('folder', 'Bookmarks folder')
      + (kind === 'folder' ? item('g-folder', FOLDER, 'Choose folder…') : '')
      + '<div class="sep" role="separator"></div>'
      + (i > 0 ? item('g-left', BACK, 'Move left') : '')
      + (i < dials.groups.length - 1 ? item('g-right', I('<path d="m9 18 6-6-6-6"/>'), 'Move right') : '')
      + item('g-delete', ICON.trash, 'Delete group'), { g: id });
  }
  const FOLDER = I('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>');
  const MOVE = I('<path d="M5 12h14M13 6l6 6-6 6"/>');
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
    const { i, g: gid } = menuFor;
    closeTileMenu(false);
    if (gid) {
      const g = dials.groups.find(x => x.id === gid), at = dials.groups.indexOf(g);
      if (!g) return;
      if (act === 'g-rename') renameGroup(gid);
      if (act === 'g-left') moveGroup(gid, at - 1);
      if (act === 'g-right') moveGroup(gid, at + 1);
      if (act === 'g-delete') deleteGroup(gid);
      if (act === 'g-folder') openFolderDialog(g);
      if (act.startsWith('kind:')) {
        const kind = act.slice(5);
        if (kind !== kindOf(g)) change(`${groupName(g)} shows ${kind === 'mine' ? 'your shortcuts' : kind === 'most' ? 'most visited sites' : 'a bookmarks folder'}`, () => { setKind(g, kind); openFolder = null; });
        syncPanel();
        if (kind === 'folder') { loadFolder(); openFolderDialog(g); }
        if (kind === 'most') loadMostVisited();
      }
      return;
    }
    if (act === 'edit') openDialog(i);
    if (act === 'remove') removeTile(i);
    if (act === 'open') openFolderAt(i);
    if (act === 'rename') { openFolderAt(i); const f = tiles.querySelector('.fname'); f?.focus(); f?.select(); }
    if (act === 'out') {
      const arr = ownList(), s = arr[i], g = shownGroup(), f = folderNow();
      change(`${s.name} moved out of ${f.name || 'the folder'}`, () => {
        arr.splice(i, 1);
        g.items.splice(g.items.indexOf(f) + 1, 0, s);
        if (!f.items.length) { g.items.splice(g.items.indexOf(f), 1); openFolder = null; }
      });
    }
    if (act.startsWith('to:')) {
      const to = dials.groups.find(x => x.id === act.slice(3)), arr = ownList(), s = arr[i];
      if (to) change(`${s.name} moved to ${groupName(to)}`, () => { arr.splice(i, 1); to.items.push(s); });
    }
  });
  menu.addEventListener('keydown', e => {
    const items = [...menu.querySelectorAll('button')], at = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(at + 1) % items.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); items[(at - 1 + items.length) % items.length].focus(); }
    if (e.key === 'Escape') { e.preventDefault(); closeTileMenu(true); }
    if (e.key === 'Tab') closeTileMenu(false);
  });

  function removeTile(i) {
    const arr = list(), gone = arr[i];
    if (!gone) return;
    if (!isMine()) {
      return change(`${gone.name} hidden`, () => { dials.hidden = [...dials.hidden, gone.url]; },
        [{ label: 'Show all', fn: () => { change('', () => { dials.hidden = []; }); loadMostVisited(); } }]);
    }
    const f = folderNow();
    change(gone.items ? 'Folder removed' : 'Shortcut removed', () => {
      arr.splice(i, 1);
      // An emptied folder goes too.
      if (f && !f.items.length) { const g = shownGroup(); g.items.splice(g.items.indexOf(f), 1); openFolder = null; }
    });
  }

  // Add / edit dialog
  const dlg = $('#dlg'), dform = dlg.querySelector('form');
  const fName = dform.elements.name, fUrl = dform.elements.url, done = dform.querySelector('.primary');
  let editing = -1;
  const normal = u => { u = u.trim(); if (!u) return ''; if (!/^[a-z]+:\/\//i.test(u)) u = 'https://' + u; try { const x = new URL(u); return x.hostname.includes('.') || x.hostname === 'localhost' ? x.href.replace(/\/$/, '') : ''; } catch { return ''; } };
  function openDialog(i) {
    editing = i;
    const s = ownList()[i];
    $('#dlg-title').textContent = i < 0 ? 'Add shortcut' : 'Edit shortcut';
    fName.value = i < 0 ? '' : s.name;
    fUrl.value = i < 0 ? '' : s.url;
    done.disabled = !normal(fUrl.value);
    dlg.showModal();
    (i < 0 ? fName : fUrl).focus();
  }
  fUrl.addEventListener('input', () => { done.disabled = !normal(fUrl.value); });
  dform.querySelector('[data-cancel]').addEventListener('click', () => dlg.close());
  dform.addEventListener('submit', e => {
    const url = normal(fUrl.value);
    if (!url) { e.preventDefault(); return; }
    const item = { name: fName.value.trim() || hostOf(url), url };
    const arr = ownList(), at = editing;
    change(at < 0 ? 'Shortcut added' : 'Shortcut edited', () => { if (at < 0) arr.push(item); else arr[at] = item; });
  });

  // A group's bookmarks folder, chosen on the page.
  const gdlg = $('#gdlg'), gform = gdlg.querySelector('form'), gselect = gform.elements.folder;
  let folderFor = null;
  async function openFolderDialog(g) {
    folderFor = g.id;
    await fillFolders(gselect, folderOf(g));
    gdlg.showModal();
    gselect.focus();
  }
  gform.querySelector('[data-cancel]').addEventListener('click', () => gdlg.close());
  gform.addEventListener('submit', () => {
    const g = dials.groups.find(x => x.id === folderFor);
    if (!g || gselect.value === folderOf(g)) return;
    change('', () => { if (g === dials.groups[0]) settings.folder = gselect.value; else g.folder = gselect.value; });
    syncPanel(); loadFolder();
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
  async function fillFolders(select = panel.querySelector('select[name="folder"]'), value = folderOf(shownGroup())) {
    let folders = [];
    try { folders = await host.bookmarkFolders(); } catch {}
    select.innerHTML = '<option value="">Automatic: Favourites, or the bookmarks bar</option>' +
      folders.map(f => `<option value="${esc(f.id)}">${'\u2003'.repeat(f.depth)}${esc(f.title || 'Untitled folder')}</option>`).join('');
    select.value = folders.some(f => f.id === value) ? value : '';
  }
  function syncPanel() {
    panel.querySelectorAll('.swatch[data-bg]').forEach(s => s.setAttribute('aria-checked', String(s.dataset.bg === settings.bg)));
    panel.querySelector('.photo-acts').hidden = !(hasPhoto && settings.bg === 'photo');
    panel.querySelector('.photo-tune').hidden = settings.bg !== 'photo';
    const dim = panel.querySelector('input[name="dim"]');
    dim.value = settings.dim; dim.nextElementSibling.value = `${settings.dim}%`;
    // Shortcuts is the shown group's kind; with more than one group, the
    // panel says which group it's for.
    const kind = settings.mode === 'hidden' ? 'hidden' : kindOf(shownGroup());
    const value = key => (key === 'mode' ? kind : String(settings[key]));
    panel.querySelectorAll('.seg[data-key]').forEach(seg => seg.querySelectorAll('button').forEach(b =>
      b.setAttribute('aria-checked', String(value(seg.dataset.key) === b.dataset.v))));
    const many = dials.groups.length > 1 && kind !== 'hidden';
    const note = panel.querySelector('.group-note');
    note.hidden = !many;
    if (many) note.textContent = `For the ${groupName(shownGroup())} group. Each group has its own.`;
    panel.querySelector('.tile-opts').hidden = kind === 'hidden';
    panel.querySelector('.mine-only').hidden = kind !== 'mine';
    panel.querySelector('.folder-only').hidden = kind !== 'folder';
    panel.querySelector('.reset-tiles').hidden = !['mine', 'most'].includes(kind);
    if (kind === 'folder') fillFolders();
    for (const name of ['logo', 'labels', 'closed', 'reading']) panel.querySelector(`input[name="${name}"]`).checked = settings[name];
  }
  panel.addEventListener('click', e => {
    const sw = e.target.closest('.swatch');
    if (sw?.dataset.bg === 'photo' && !hasPhoto) { photoPicker.click(); return; }
    if (sw?.dataset.bg) { settings.bg = sw.dataset.bg; save(); applyBg(); syncPanel(); }
    const seg = e.target.closest('.seg[data-key] button');
    if (seg) {
      const key = seg.parentElement.dataset.key, v = seg.dataset.v;
      if (key === 'mode') { setKind(shownGroup(), v); openFolder = null; }
      else settings[key] = key === 'rows' || key === 'blur' || (key === 'cols' && v !== 'auto') ? Number(v) : v;
      if (['rows', 'cols', 'size', 'mode', 'layout'].includes(key)) holdHeight(true);
      save(); applyLook(); renderTiles(); loadSections(); syncPanel();
      // Bookmarks: the folder choice shows at once, in view.
      if (key === 'mode' && v === 'folder') { loadFolder(); panel.querySelector('.folder-only').scrollIntoView({ block: 'nearest' }); }
      if (key === 'mode' && v === 'most') loadMostVisited();
    }
    const photoAct = e.target.closest('[data-photo]')?.dataset.photo;
    if (photoAct === 'change') photoPicker.click();
    if (photoAct === 'remove') {
      deletePhoto().then(() => { showPhoto(null); settings.bg = 'auto'; save(); applyBg(); syncPanel(); toast('Photo removed'); });
    }
    // Appearance and layout only, like Settings > New tab page: your
    // shortcuts, hidden sites and photo stay (review item 31). App-wide looks
    // live in Make Helm yours. With Undo.
    if (e.target.closest('.reset')) {
      const before = { ...settings };
      const restoreLook = s => {
        settings = s; save(); applyBg(); applyLook(); renderTiles(); loadSections(); syncPanel();
        if (kindOf(shownGroup()) === 'folder') loadFolder();
      };
      restoreLook({ ...DEFAULTS });
      toast('Appearance and layout reset', { actions: [{ label: 'Undo', fn: () => restoreLook(before) }] });
    }
    // Shortcut tiles have their own reset: the shown group's own shortcuts
    // go, and sites you hid from Most visited come back. With Undo.
    if (e.target.closest('.reset-tiles')) {
      change('Shortcut tiles reset', () => { shownGroup().items = DEFAULT_SHORTCUTS.map(x => ({ ...x })); dials.hidden = []; openFolder = null; });
      loadMostVisited();
    }
    if (e.target.closest('.add-group')) addGroup();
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
      if (t.name === 'labels') holdHeight(true);
      save(); applyLook(); loadSections();
    }
    if (t.name === 'folder') {
      const g = shownGroup();
      if (g === dials.groups[0]) settings.folder = t.value; else g.folder = t.value;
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
    // Tile size and columns (boot.js sets the same before the first frame).
    if (['small', 'large'].includes(settings.size)) b.dataset.tiles = settings.size; else delete b.dataset.tiles;
    if (Number(settings.cols) >= 4) b.style.setProperty('--cols', String(Number(settings.cols))); else b.style.removeProperty('--cols');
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
      const prefs = await host.getPrefs([ICON_PREF, COMPACT_PREF, LAYOUT_PREF, GLOW_PREF, GRAY_PREF, STYLE_PREF, SETTINGS_PREF, MOTION_PREF, DIALS_PREF]);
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
          if (kindOf(shownGroup()) === 'folder') loadFolder();
        }
      } else if (Object.keys(store.get('settings', {})).length) {
        savePref();
      }
      // Groups and shortcuts: another new tab's change, or the first time,
      // this page's own list moving into the pref (an older page kept it here
      // only).
      if (!dialsPending) {
        const shared = cleanDials(prefs[DIALS_PREF]);
        if (!shared) saveDials();
        else if (JSON.stringify(shared) !== JSON.stringify(dials)) {
          dials = shared;
          store.set('dials', dials);
          renderTiles(); syncPanel();
          if (kindOf(shownGroup()) === 'folder') loadFolder();
        }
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
  const sayEl = box.querySelector('.say');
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

  // Why Return did nothing, said under the box until you type again.
  const WHY = {
    'no-engine': 'No search engine is set. Choose one in Settings.',
    script: 'javascript: addresses can\'t run from the new tab page.',
    nothing: 'Helm couldn\'t open or search for that.',
  };
  function explain(error) {
    sayEl.textContent = error ? WHY[error] || WHY.nothing : '';
    sayEl.classList.toggle('on', !!error);
    if (error) closeSuggest();
  }

  // Google Lens: one image at a time, from the camera button, paste or drop.
  // The chip under the field says where it goes before you press Return.
  let image = null;
  const isImage = f => /^image\//.test(f?.type || '');
  function attach(files) {
    const all = [...(files || [])];
    const file = all.find(isImage);
    if (!file) {
      if (all.length) toast('Only images can be searched', { note: 'They go to Google Lens' });
      return;
    }
    if (all.length > 1) toast('Google Lens takes one image at a time');
    dropImage(false);
    image = { file, name: file.name || 'Pasted image', url: URL.createObjectURL(file) };
    const li = document.createElement('li');
    li.className = 'att lens-att reading';
    li.title = image.name;
    li.innerHTML = '<img alt=""><span class="fn"><b>Search with Google Lens</b><small></small></span>';
    li.querySelector('img').src = image.url;
    li.querySelector('small').textContent = image.name;
    const x = document.createElement('button');
    x.type = 'button'; x.className = 'x'; x.innerHTML = ICON.x; x.setAttribute('aria-label', 'Remove image');
    x.addEventListener('click', () => { dropImage(); input.focus(); });
    li.append(x);
    atList.replaceChildren(li);
    setTimeout(() => li.classList.remove('reading'), 520);
    explain('');
    say('helm-surge'); update(); input.focus(); closeSuggest();
  }
  function dropImage(animate = true) {
    if (!image) return;
    URL.revokeObjectURL(image.url);
    image = null;
    const li = atList.firstElementChild;
    if (li && animate) { li.classList.add('leaving'); setTimeout(() => li.remove(), 230); }
    else atList.replaceChildren();
    update();
  }
  function clearAll() {
    dropImage(false); input.value = ''; explain(''); update();
  }
  // The field and the send button say where Return goes.
  function placeholder() {
    input.placeholder = image ? 'Add words to search with the image' : `Search ${engineName} or type a URL`;
    input.setAttribute('aria-label', image ? 'Add words to your Google Lens search' : input.placeholder);
  }
  function update() {
    const ready = input.value.trim() !== '' || !!image;
    send.classList.toggle('ready', ready);
    send.tabIndex = ready ? 0 : -1;
    const label = image ? 'Search with Google Lens' : 'Go';
    send.setAttribute('aria-label', label); send.title = label;
    placeholder();
  }

  picker.addEventListener('change', () => { attach(picker.files); picker.value = ''; });
  box.querySelector('.lens').addEventListener('click', () => picker.click());

  addEventListener('paste', e => {
    if (dlg.open) return;
    const files = [...(e.clipboardData?.files || [])];
    if (files.length) { e.preventDefault(); attach(files); }
    else if (document.activeElement === document.body && e.clipboardData?.getData('text')) {
      e.preventDefault(); input.focus(); input.value += e.clipboardData.getData('text'); input.dispatchEvent(new Event('input'));
    }
  });
  let depth = 0;
  const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
  addEventListener('dragenter', e => { if (!hasFiles(e)) return; e.preventDefault(); if (++depth === 1) document.body.classList.add('dragging'); });
  addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
  addEventListener('dragleave', e => { if (!hasFiles(e)) return; if (--depth <= 0) { depth = 0; document.body.classList.remove('dragging'); } });
  addEventListener('drop', e => { if (!hasFiles(e)) return; e.preventDefault(); depth = 0; document.body.classList.remove('dragging'); attach(e.dataTransfer.files); });

  // Suggestions, built the way the address bar orders them.
  let opts = [], sel = -1;
  // Only for drawing a row before the browser's answer arrives (classifyNow):
  // what Return does is always the browser's own reading of the text.
  const guessUrl = q => !/\s/.test(q) && (/^[a-z][\w+.-]*:\/\/./i.test(q) || /^(about|chrome|view-source):/i.test(q) ||
    /^(localhost|\d{1,3}(\.\d{1,3}){3}|[\w-]+(\.[\w-]+)+)(:\d+)?([/?#]\S*)?$/i.test(q));
  function calc(q) {
    if (!/^[\d\s.+\-*/×÷^()]+$/.test(q) || !/\d\s*[+\-*/×÷^]\s*[\d(]/.test(q)) return null;
    try { const v = Function(`"use strict";return (${q.replace(/×/g, '*').replace(/÷/g, '/').replace(/\^/g, '**')})`)(); return Number.isFinite(v) ? +v.toPrecision(12) : null; } catch { return null; }
  }
  const boldRest = (s, q) => s.toLowerCase().startsWith(q.toLowerCase()) ? esc(s.slice(0, q.length)) + '<b>' + esc(s.slice(q.length)) + '</b>' : esc(s);
  const boldMatch = (s, q) => { const i = s.toLowerCase().indexOf(q.toLowerCase()); return i < 0 ? esc(s) : esc(s.slice(0, i)) + '<b>' + esc(s.slice(i, i + q.length)) + '</b>' + esc(s.slice(i + q.length)); };

  // History and the engine's suggestions come from the browser. The list is
  // drawn at once from what's known and again when the answer arrives.
  let remote = { q: '', history: [], words: [] }, remoteTimer = 0;
  // The browser's reading of the text (helmNtpClassify), for the first row.
  let classified = { q: '' }, classifying = '';
  function classifyNow(q) {
    if (classified.q === q || classifying === q) return;
    classifying = q;
    host.classify(q).then(r => {
      if (classifying === q) classifying = '';
      classified = { q, ...(r || {}) };
      if (input.value.trim() === q && !suggest.hidden) buildSuggest(true);
    }).catch(() => { if (classifying === q) classifying = ''; });
  }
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
    if (q && !fromRemote) { classifyNow(q); if (remote.q !== q) fetchRemote(q); }
    const keep = fromRemote ? opts[sel]?.value : undefined;
    opts = []; let head = '';
    if (!q) {
      if (image) return closeSuggest();
      head = '<div class="head">Recent searches</div>';
      opts = recent.slice(0, 5).map(r => ({ kind: 'recent', lead: ICON.clock, html: esc(r), value: r, removable: true }));
    } else {
      // The first row is what Enter does (open the address, or search), then
      // your open tabs, then the rest. Each row says what it does.
      const known = classified.q === q && !classified.error ? classified : null;
      const isUrl = !image && (known ? known.kind === 'url' : guessUrl(q));
      const dest = known?.url || q;
      const typedRow = image
        ? { kind: 'typed', lead: ICON.search, html: esc(q), sub: 'Google Lens with your image', value: q }
        : isUrl
          ? { kind: 'typed', isUrl, url: dest, lead: /^https?:\/\//i.test(dest) || !/^[a-z][\w+.-]*:/i.test(dest) ? favicon(dest) : ICON.globe, html: esc(q.replace(/^https?:\/\//, '')), tag: 'Open', value: q }
          : { kind: 'typed', lead: ICON.search, html: esc(q), sub: esc(known?.engine || engineName), value: q };
      const searchRow = { kind: 'search', lead: ICON.search, html: esc(q), sub: `${esc(engineName)}`, value: q };
      const alias = !image && aliasOf(q);
      if (alias) {
        let siteHost = '';
        try { siteHost = new URL(alias.site.url.replace(/\{[^}]*\}/g, 'x')).hostname; } catch {}
        opts.push({ kind: 'alias', lead: favicon(siteHost ? `https://${siteHost}` : ''), html: esc(alias.terms), sub: esc(alias.site.name), value: alias.terms, keyword: alias.site.keyword });
      }
      opts.push(typedRow);
      const seenTabs = new Set();
      for (const t of openTabsList.filter(t => ((t.title || '').toLowerCase().includes(ql) || hostOf(t.url).includes(ql)) && !seenTabs.has(t.url) && seenTabs.add(t.url)).slice(0, 3))
        opts.push({ kind: 'tab', id: t.id, lead: favicon(t.url, t.title), html: boldMatch(t.title || hostOf(t.url), q), sub: esc(hostOf(t.url)), tag: 'Switch to tab', value: t.url });
      if (isUrl) opts.push(searchRow);
      const n = calc(q);
      if (n !== null) opts.push({ kind: 'calc', lead: ICON.calc, html: `<b>${n.toLocaleString()}</b>`, sub: `${esc(q)} =`, tag: 'Copy', value: String(n) });
      for (const r of recent) if (r.toLowerCase().startsWith(ql) && r.toLowerCase() !== ql)
        opts.push({ kind: 'recent', lead: ICON.clock, html: boldRest(r, q), value: r, removable: true });
      if (remote.q === q) {
        const shown = new Set([ql, ...recent.map(r => r.toLowerCase())]);
        for (const w of remote.words.slice(0, 4)) if (!shown.has(w.toLowerCase()) && shown.add(w.toLowerCase()))
          opts.push(guessUrl(w)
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
  const toUrl = q => /^[a-z][\w+.-]*:/i.test(q) ? q : 'https://' + q;
  function destKey(u) {
    try { const x = new URL(toUrl(u)); return (x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/$/, '') + x.search).toLowerCase(); }
    catch { return String(u).toLowerCase(); }
  }
  const opens = o => o.kind === 'url' || o.kind === 'history' || (o.kind === 'typed' && o.isUrl);
  function mergeDestinations(list) {
    // History of a page that's open in a tab goes; Switch to tab does that job.
    const seen = new Set(list.filter(o => o.kind === 'tab').map(o => destKey(o.value)));
    const out = list.filter((o, i) => {
      if (!opens(o)) return true;
      const key = destKey(o.url || o.value);
      if (i === 0 || o.kind === 'typed') return seen.add(key), true; // what Enter does always stays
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

  const remember = q => { recent = [q, ...recent.filter(r => r !== q)].slice(0, 8); store.set('recent', recent); };
  function act(o) {
    if (o.kind === 'calc') { navigator.clipboard?.writeText(o.value).catch(() => {}); return toast(`Copied ${o.value}`); }
    if (o.kind === 'tab') { closeSuggest(); return host.switchTab(o.id); }
    if (o.kind === 'history') { fly(); return location.assign(o.value); }
    if (o.kind === 'alias') return run(host.search(o.value, o.keyword), input.value.trim());
    if (o.kind === 'typed') return go();
    input.value = o.value;
    // A suggested address goes through the browser's reading like typed
    // text; the search row, recent searches and the engine's suggestions are
    // always searches, even when the words look like an address.
    if (o.kind === 'url') return go();
    run(host.search(o.value), o.value);
  }
  // Return: an image goes to Google Lens. Text goes to the browser, which
  // reads it as the address bar does and opens it in this tab, or says why
  // it can't.
  function go() {
    const q = input.value.trim();
    if (image) {
      if (q) remember(q);
      fly();
      return lens(image, q);
    }
    if (!q) return;
    const alias = aliasOf(q);
    if (alias) return run(host.search(alias.terms, alias.site.keyword), q);
    run(host.go(q), q);
  }
  async function run(request, typed) {
    let answer = null;
    try { answer = await request; } catch {}
    if (!answer?.ok) return explain(answer?.error || 'nothing');
    if (answer.kind === 'search' && typed) remember(typed);
    fly();
  }
  function fly() {
    closeSuggest(); say('helm-send');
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
  input.addEventListener('input', () => { explain(''); say('helm-keystroke'); update(); buildSuggest(); });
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
      else if (input.value || image) { e.preventDefault(); clearAll(); }
      else input.blur();
    } else if (e.key === 'Backspace' && !input.value && image) { e.preventDefault(); dropImage(); }
    else if (e.key === 'Delete' && e.shiftKey && sel >= 0 && opts[sel]?.removable) {
      e.preventDefault(); recent = recent.filter(r => r !== opts[sel].value); store.set('recent', recent); buildSuggest();
    }
  });

  // ---- page-wide keys and clicks ----
  addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!menu.hidden) { e.preventDefault(); return closeTileMenu(true); }
      if (panel.classList.contains('on')) { e.preventDefault(); return closePanel(); }
      if (openFolder && !dlg.open && !gdlg.open && !e.defaultPrevented) { e.preventDefault(); return closeFolder(); }
    }
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || dlg.open || gdlg.open) return;
    if (document.activeElement !== document.body) return;
    // Like Chromium: start typing anywhere and it lands in the search box.
    if (e.key === '/') { e.preventDefault(); input.focus(); }
    else if (e.key.length === 1 && e.key !== ' ') input.focus();
  });
  addEventListener('pointerdown', e => {
    if (!menu.hidden && !menu.contains(e.target) && !e.target.closest('.more, .gmore')) closeTileMenu(false);
    if (panel.classList.contains('on') && !panel.contains(e.target) && !customizeBtn.contains(e.target) && !dlg.open && !gdlg.open) closePanel();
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
    placeholder();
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
  if (kindOf(shownGroup()) === 'folder') loadFolder();
  // Coming back to an old new tab: refresh what may have changed.
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { iconsAsked.clear(); loadMostVisited(); refreshIcons(); } });
  setTimeout(() => document.body.classList.add('settled'), 1600);
  // After the autofocus has landed: from here on the glow eases to new heights.
  setTimeout(() => document.body.classList.add('primed'), 400);
})();
