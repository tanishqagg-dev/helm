import * as cr from './cr';
import type { DefaultBrowserInfo } from './cr/default_browser_browser_proxy';
import type { SearchEngine, SearchEnginesInfo } from './cr/search_engines_browser_proxy';
import {
    HeliumImportType,
    type AIStatus,
    type ArcPreview,
    type BangResolution,
    type ExtensionStatus,
    type HeliumImportTypes,
    type InstallError,
    type SignInSource,
} from './browser';
import { parseBang, resolveBangLocally } from './bangs';
import type { AIPack } from './ai-packs';

declare namespace globalThis {
    namespace chrome {
        function send(msg: string, params?: any[]): void;
    }
}

if (import.meta.env.DEV) {

let chrome: Record<string, Function> = {};

if (!('chrome' in globalThis)) {
    Object.assign(globalThis, { chrome });
} else {
    chrome = globalThis.chrome as typeof chrome;
}

const prefs: Record<string, unknown> = {
    'completed_onboarding': false,
    'services.bangs': true,
    'services.enabled': true,
    'services.ext_proxy': true,
    'services.origin_override': '',
    'services.user_consented': false,
    'services.spellcheck_files': true,
    'services.browser_updates': true,
    'services.ublock_assets': true,
    // Helium's layout pref: 0 classic, 1 compact, 2 vertical, 3 dynamic.
    'browser.layout': 0,
    'browser.vertical_right_aligned': false,
    // Helm prefs (stored as helium.helm.* in the browser).
    'helm.ai.client': 'none',
};

// Dev only: start from stored values, e.g. ?pref.services.bangs=false or
// ?pref.browser.layout=2, to check pages read getPrefs instead of defaults.
for (const [key, value] of new URLSearchParams(location.search)) {
    if (!key.startsWith('pref.')) continue;
    try { prefs[key.slice(5)] = JSON.parse(value); } catch { prefs[key.slice(5)] = value; }
}

const searchEngineTemplate: SearchEngine = {
    canBeActivated: false,
    canBeDeactivated: false,
    canBeDefault: true,
    canBeEdited: true,
    canBeRemoved: true,
    default: false,
    displayName: '',
    iconPath: 'chrome://theme/IDR_DUMMY_ICON_DOT_COM@2x',
    iconURL: "https://dummy.invalid/favicon.ico",
    id: -1,
    isManaged: false,
    isOmniboxExtension: false,
    isPrepopulated: true,
    isStarterPack: false,
    keyword: 'domain.com',
    name: 'Search',
    shouldConfirmRemoval: true,
    url: 'https://dummy.invalid/suggest?q=%s',
    suggestionsUrl: '',
    urlLocked: true
};

const searchEngines: SearchEnginesInfo = {
    actives: [],
    defaults: [],
    extensions: [],
    others: []
};

let currentDefault = 0;

const actualDefaults: [string, number, string, boolean, boolean][] = [
    ["DuckDuckGo", 6, "duckduckgo.com", true, true],
    ["Kagi", 7, "kagi.com", false, true],
    ["Ecosia", 3, "ecosia.org", false, true],
    ["Qwant", 4, "qwant.com", false, true],
    ["Microsoft Bing", 2, "bing.com", false, true],
    ["Google", 5, "google.com", false, true],
    ["Startpage", 8, "startpage.com", false, true],
    ["Brave Search", 9, "search.brave.com", false, true],
];

for (const [ name, id, keyword, isDefault, isPrepopulated ] of actualDefaults) {
    const engine = structuredClone(searchEngineTemplate);
    engine.name = name;
    engine.displayName = name;
    if (isDefault) engine.displayName += ` (Default)`;
    engine.id = id;
    engine.keyword = keyword;
    engine.default = isDefault;
    engine.isPrepopulated = isPrepopulated;
    searchEngines.defaults.push(engine);
}

const defaultBrowser: DefaultBrowserInfo = {
    canBeDefault: true,
    canPin: true,
    isDefault: false,
    isDisabledByPolicy: false,
    isUnknownError: false,
};

let profileName = 'Work';

let importerListLoaded = false;

const ff_has = new Set(["autofillFormData", "favorites", "history"]);
const chrome_has = new Set(["extensions", "history", "passwords"]);
const chrome_has_favs = new Set([...chrome_has, "favorites"]);
const safari_has = new Set(["favorites"]);

const importerListSimple = [
    [ "Safari", "", safari_has ],
    [ "Bookmarks HTML File", "", safari_has ],

    [ "Mozilla Firefox", "default release", ff_has ],
    [ "Zen", "default release", ff_has ],

    [ "Google Chrome", "Your Chrome", chrome_has_favs ],
    [ "Google Chrome Beta", "Your Chrome", chrome_has_favs ],
    [ "Google Chrome Dev", "Your Chrome", chrome_has_favs ],
    [ "Google Chrome Canary", "Your Chrome", chrome_has_favs ],
    [ "Chromium", "Work", chrome_has ],
    [ "Chromium", "Play", chrome_has ],

    [ "Vivaldi", "Work", chrome_has_favs ],
    [ "Opera", "lalala", chrome_has_favs ],
    [ "Yandex", "Бла бла бла", chrome_has_favs ],
    [ "NAVER Whale", "Work", chrome_has ],
    [ "Arc", "Person 1", chrome_has ],
    [ "Dia", "Person 1", chrome_has ],
    [ "Microsoft Edge", "Profile 1", chrome_has ],
    [ "Microsoft Edge", "Bill Gates", chrome_has ],
    [ "Brave", "Work", chrome_has_favs ],
    [ "Brave", "Jork", chrome_has_favs ],
    [ "Brave", "New Jork", chrome_has_favs ],
    [ "Perplexity Comet", "Work", chrome_has ],
] as const;

const importerList: cr.BrowserProfile[] = importerListSimple.map((data, index) => {
    const [ name, profileName, features ] = data;
    return {
        id: 1000 + index,
        name,
        index,
        profileName,
        history: features.has('history'),
        favorites: features.has('favorites'),
        passwords: features.has('passwords'),
        search: features.has('search'),
        autofillFormData: features.has('autofillFormData'),
        extensions: features.has('extensions')
    };
});

const extensionList: ExtensionStatus = {
    aeblfdkhhhdcdjpifhhbdiojplfjncoa: true,
    ahfgeienlihckogmohjhadlkjgocpleb: true,
    blockjmkbacgjkknlgpkjjiijinjdanf: true,
    jfnekidfgkhnfagaabpddmioknbjglgp: true,
    mhjfbmdgcfjbbpaeojofohoefgiehjai: true,
};

// ---- Track 9 fakes (CONTRACT.md, "Track 9 (2026-12-02): new messages") ----
// URL flags: ?arc (Arc installed), ?hitch (Hitch installed and running),
// ?nomcp (no MCP: no-node), ?noapi (no helmSetupApi, see strings.ts.in),
// ?signin-deny (Keychain denied), ?aifail (one app fails to connect),
// ?packs (sample extension packs on Your AI), ?arc-imported (Arc came across
// before a restart), ?default-keep (Keep the old default in macOS's prompt),
// ?fresh (forget saved progress, see progress.ts).
const flags = new URLSearchParams(location.search);
const later = (fn: () => void, ms = 300) => setTimeout(fn, ms);
const reply = (id: string, value: unknown, ms = 300) =>
    later(() => cr.webUIResponse(id, true, structuredClone(value)), ms);

const arcPreview: ArcPreview = {
    spaces: [
        { id: 'sp-work', title: 'Work', icon: '💼', color: '#5b8cff', pins: 14, folders: 3,
          firstPins: ['Linear', 'Figma', 'GitHub', 'Notion'] },
        { id: 'sp-home', title: 'Personal', icon: '🏡', color: '#f2a65a', pins: 11, folders: 2,
          firstPins: ['Gmail', 'Calendar', 'YouTube', 'Spotify'] },
        { id: 'sp-3', title: '', icon: '🎬', color: '#f25c54', pins: 7, folders: 1,
          firstPins: ['Letterboxd', 'Are.na', 'Hacker News'] },
    ],
    favourites: 8,
    totals: { spaces: 3, pins: 32, folders: 6 },
    stopsOn: '2026-12-22',
    imported: flags.has('arc-imported'),
};

const signInSources: SignInSource[] = [
    { id: 'si-chrome', browser: 'Chrome', profile: 'Your Chrome', asksPassword: true },
    { id: 'si-arc', browser: 'Arc', profile: 'Person 1', asksPassword: true },
    { id: 'si-brave-work', browser: 'Brave', profile: 'Work', asksPassword: true },
    { id: 'si-firefox', browser: 'Firefox', profile: 'default release', asksPassword: false },
    { id: 'si-safari', browser: 'Safari', profile: '', asksPassword: false },
];

const aiStatus: AIStatus = {
    hitch: flags.has('hitch')
        ? { installed: true, running: true }
        : { installed: false, running: false },
    mcp: flags.has('nomcp')
        ? { available: false, reason: 'no-node' }
        : { available: true, reason: '' },
    apps: [
        { id: 'claude-code', name: 'Claude Code', installed: true, connected: false },
        { id: 'codex', name: 'Codex', installed: true, connected: false },
        { id: 'claude-desktop', name: 'Claude Desktop', installed: true, connected: false },
        { id: 'cursor', name: 'Cursor', installed: false, connected: false },
    ],
};

// The address bar's list knows more than setup's short table. Without the
// !bangs list (services or bangs off), it knows nothing.
const browserBangs: Record<string, { name: string; host: string }> = {
    imdb: { name: 'IMDb', host: 'www.imdb.com' },
    mdn: { name: 'MDN Web Docs', host: 'developer.mozilla.org' },
    wa: { name: 'Wolfram|Alpha', host: 'www.wolframalpha.com' },
};
const resolveBang = (text: string): BangResolution | null => {
    if (!prefs['services.enabled'] || !prefs['services.bangs']) return null;
    const parsed = parseBang(text);
    if (!parsed) return null;
    const extra = browserBangs[parsed.bang.slice(1)];
    return extra ? { bang: parsed.bang, query: parsed.query, ...extra } : resolveBangLocally(text);
};

if (flags.has('packs')) {
    const packs: AIPack[] = [
        { id: 'dev-core', name: 'Helm Core', desc: 'Page tools for agents.', extensions: [
            { id: 'aaaabbbbccccddddeeeeffffgggghhhh', name: 'Helm Core' },
        ] },
        { id: 'dev-research', name: 'Research', desc: 'Read and cite pages.', extensions: [
            { id: 'hhhhggggffffeeeeddddccccbbbbaaaa', name: 'Reader' },
            { id: 'simulateusercancelledxxxxxxxxxxx', name: 'Citations' },
        ] },
    ];
    Object.assign(globalThis, { __devPacks: packs });
}

const track9 = (msg: string, params: any[]): boolean => {
    const id: string = params[0];
    switch (msg) {
    case 'helmGetArcPreview':
        reply(id, flags.has('arc') ? arcPreview : null);
        return true;
    case 'helmImportArc':
        // The browser refuses a second import.
        if (arcPreview.imported) {
            reply(id, { error: 'Arc already came across.' });
            return true;
        }
        arcPreview.imported = true;
        reply(id, { spaces: 3, pins: 32, folders: 6, favourites: 8 }, 1400);
        return true;
    case 'helmGetSignInSources':
        reply(id, signInSources);
        return true;
    case 'helmImportSignIns': {
        const source = signInSources.find(x => x.id === params[1]);
        reply(id, flags.has('signin-deny') && source?.asksPassword
            ? { error: 'denied' }
            : source?.browser === 'Safari' ? { error: 'unsupported' }
            : { imported: 312, skipped: 4 }, 900);
        return true;
    }
    case 'helmApplyPreset': {
        const values = params[1] as Record<string, unknown>;
        const rejected: string[] = [];
        let applied = 0;
        for (const [name, value] of Object.entries(values)) {
            const local = name.startsWith('helium.') ? name.slice(7) : name;
            if (local in prefs) prefs[local] = value;
            applied++;
        }
        later(() => {
            cr.webUIResponse(id, true, { applied, rejected });
            cr.webUIListenerCallback('helium-prefs-changed', { ...prefs });
        });
        return true;
    }
    case 'helmGetAIStatus':
        reply(id, aiStatus);
        return true;
    case 'helmConnectAI': {
        const ids = params[1] as string[];
        const failing = flags.has('aifail') ? 'claude-desktop' : '';
        for (const app of aiStatus.apps) {
            if (ids.includes(app.id) && app.id !== failing) app.connected = true;
        }
        reply(id, {
            connected: ids.filter(x => x !== failing),
            failed: ids.includes(failing)
                ? [{ id: failing, error: "Its settings file is read-only." }]
                : [],
        }, 600);
        return true;
    }
    case 'helmDisconnectAI': {
        const ids = params[1] as string[];
        for (const app of aiStatus.apps) {
            if (ids.includes(app.id)) app.connected = false;
        }
        reply(id, { disconnected: ids, failed: [] }, 400);
        return true;
    }
    case 'helmResolveBang':
        reply(id, resolveBang(String(params[1] ?? '')), 120);
        return true;
    case 'helmTypedAhead':
        // Fire and forget: the browser keeps it for the new tab.
        return true;
    }
    return false;
};

const _send_polyfill = (msg: string, params?: any[]) => {
    console.log(msg, params);

    if (msg.startsWith('helm') && flags.has('noapi')) {
        // An older browser: an unregistered message is a hard error.
        alert(`BUG: ${msg} sent without helmSetupApi`);
        return;
    }
    if (track9(msg, params ?? [])) {
        return;
    }

    if (msg === 'getPrefs') {
        cr.webUIResponse(params![0], true, { ...prefs });
    } else if (msg === 'setPref') {
        const [id, name, new_val] = params! as [string, string, any];

        const cur_val = prefs[name];
        if (typeof name !== 'string') {
            cr.webUIResponse(id, false, 'invalid name');
        } else if (cur_val === undefined) {
            cr.webUIResponse(id, false, `helium.${name} does not exist`);
        } else if (typeof cur_val !== typeof new_val) {
            cr.webUIResponse(id, false, 'invalid value type');
        } else {
            prefs[name] = new_val;
            cr.webUIResponse(id, true, null);
            cr.webUIListenerCallback('helium-prefs-changed', {...prefs});
        }
    } else if (msg === 'getSearchEnginesList') {
        cr.webUIResponse(params![0],
                         true, structuredClone(searchEngines));
    } else if (msg === 'getProfileName') {
        cr.webUIResponse(params![0], true, profileName);
    } else if (msg === 'setProfileName') {
        profileName = params![0];
    } else if (msg === 'acceptLatestSchema') {
    } else if (msg === 'openFilesAndFoldersSettings') {
    } else if (msg === 'setDefaultSearchEngine') {
        const currentDefaultEngine = searchEngines.defaults[currentDefault];
        currentDefaultEngine.displayName = currentDefaultEngine.name;
        currentDefaultEngine.default = false;
        if (params && params.length >= 1) {
            const browserIndex = +params[0];
            const nextDefaultEngineIdx = searchEngines.defaults.findIndex(
                e => e.id === browserIndex);
            if (nextDefaultEngineIdx < 0) {
                return alert('BUG: did not find engine with id ' + browserIndex);
            }
            const nextDefaultEngine = searchEngines.defaults[nextDefaultEngineIdx];
            nextDefaultEngine.default = true;
            nextDefaultEngine.displayName = `${nextDefaultEngine.name} (Default)`;
            currentDefault = nextDefaultEngineIdx;
        }
        cr.webUIListenerCallback('search-engines-changed', structuredClone(searchEngines));
    } else if (msg === 'requestDefaultBrowserState') {
        cr.webUIResponse(params![0], true, defaultBrowser);
    } else if (msg === 'setAsDefaultBrowser') {
        // macOS's prompt: Use Helm, or (?default-keep) keep the old one.
        setTimeout(() => {
            defaultBrowser.isDefault = !flags.has('default-keep');
            cr.webUIListenerCallback('browser-default-state-changed', structuredClone(defaultBrowser));
        }, 1200);
    } else if (msg === 'initializeImportDialog') {
        importerListLoaded = true;
        cr.webUIResponse(params![0], true, structuredClone(importerList));
    } else if (msg === 'importData' || msg === 'importFromBookmarksFile') {
        if (!importerListLoaded) {
            return;
        }

        if (msg !== 'importFromBookmarksFile') {
            const id: number = params![0];
            const imports: HeliumImportTypes = params![1];

            if (id < 0 || id > importerList.length) {
                return cr.webUIListenerCallback(
                    'import-data-status-changed',
                    cr.ImportDataStatus.FAILED
                );
            }

            const necessary_keys = Object.values(HeliumImportType);
            if (necessary_keys.some(k => typeof imports[k] !== 'boolean')) {
                return alert('browser crash');
            }
        }

        // ?importfail fails half the imports; ?itemevents sends the proposed
        // per-type progress events (see CONTRACT.md).
        const q = new URLSearchParams(location.search);
        setTimeout(() => {
            cr.webUIListenerCallback('import-data-status-changed', cr.ImportDataStatus.IN_PROGRESS);
        }, 100);

        if (q.has('itemevents') && msg === 'importData') {
            const types = Object.entries(params![1] as Record<string, boolean>)
                .filter(([, on]) => on).map(([k]) => k);
            types.forEach((item, i) => {
                setTimeout(() => cr.webUIListenerCallback('helm-import-item-changed',
                    { item, status: 'inProgress' }), 150 + i * 280);
                setTimeout(() => cr.webUIListenerCallback('helm-import-item-changed',
                    { item, status: 'succeeded' }), 420 + i * 280);
            });
        }

        setTimeout(() => {
            cr.webUIListenerCallback(
                'import-data-status-changed',
                q.has('importfail') && Math.random() < 0.5
                ? cr.ImportDataStatus.FAILED
                : cr.ImportDataStatus.SUCCEEDED
            );
        }, 2000);
    } else if (msg === 'finishOnboarding') {
        // Dev preview of what the browser does in an immersive first run.
        import('./dev/reveal-chrome').then(m => m.revealChrome(params?.[0]));
    } else if (msg === 'getExtensions') {
        cr.webUIResponse(params![0], true, structuredClone(extensionList));
    } else if (msg === 'installExtension') {
        let err: InstallError | undefined;

        if (params?.length !== 2) {
            err = {
                code: 1,
                error: 'missing extension ID'
            };
        }

        const extid: string = params![1];
        if (extid.toLowerCase() !== extid || extid.length !== 32) {
            err = {
                code: 5,
                error: 'invalid extension ID'
            };
        } else if (extid === 'simulateusercancelledxxxxxxxxxxx') {
            err = {
                code: 10,
                error: 'user cancelled (this is not a "real" error)'
            };
        } else if (extid === 'simulatewebstorerequesterrorxxxx') {
            err = {
                code: 7,
                error: 'invalid webstore response'
            };
        }

        setTimeout(() => {
            if (!err) {
                extensionList[extid] = true;
                cr.webUIListenerCallback('extension-state-changed', {
                    [extid]: true
                });
            }

            cr.webUIResponse(params![0], !err, err || null);
        }, Math.random() * 1500);
    } else if (params?.[0]) {
        cr.webUIResponse(params[0], false, 'unknown method');
        alert('unknown method: ' + params[0]);
    }
}

if (!('send' in chrome)) {
    chrome.send = _send_polyfill;
    console.log('polyfilled chrome.send()');
}

} /* if(import.meta.env.DEV) */
