import { derived, get, readonly, writable } from "svelte/store";
import * as cr from "../cr";

export type Preferences = {
    'completed_onboarding': boolean,
    'services.bangs': boolean,
    'services.enabled': boolean,
    'services.ext_proxy': boolean,
    'services.origin_override': string,
    'services.user_consented': boolean,
    'services.spellcheck_files': boolean,
    'services.browser_updates': boolean,
    'services.ublock_assets': boolean,
    // Helium's own layout pref (helium.browser.layout), already registered:
    // 0 classic top tabs, 1 compact, 2 vertical sidebar, 3 dynamic.
    'browser.layout': number,
    'browser.vertical_right_aligned': boolean,
    // The new tab page's options (helium.helm.ntp.settings, a dict). Pick
    // your look writes its `bg`, keeping every other key. Absent until the
    // browser registers it.
    'helm.ntp.settings'?: Record<string, unknown>,
    // Spaces (helium.helm.spaces.enabled). They need tabs in the sidebar.
    'helm.spaces.enabled'?: boolean,
    // The Apple native style (helium.helm.look.style 1) makes the new tab's
    // Automatic background Plain.
    'helm.look.style'?: number,
    // Settings > System > AI features (helium.helm.ai.enabled). Setup only
    // reads it: false leaves out Cast off's line about AI apps. Absent counts
    // as on.
    'helm.ai.enabled'?: boolean,
} & HelmPreferences;

// Helm's own prefs that setup writes. The handler prepends "helium.", so
// they're stored as helium.helm.*; see CONTRACT.md. Keep the defaults in sync
// with C++. Hitch reads helm.ai.client. The Tricks screen teaches without
// switches, so setup writes no helm.features.*.
export type AIClient = 'none' | 'claude' | 'codex' | 't3code';
export type HelmPreferences = {
    'helm.ai.client': AIClient,
    // Only meaningful with the vertical layout: the toolbar moves into the
    // sidebar. Pick your look writes it only while Sidebar is chosen, and
    // the switch starts from the browser's value (getPrefs). Default on.
    'helm.look.compact': boolean,
};

export const HELM_DEFAULTS: HelmPreferences = {
    'helm.ai.client': 'none',
    'helm.look.compact': true,
};

export type PrefKey = keyof Preferences;

const _preferences = writable({} as Preferences);
const _prefsLoaded = writable(false);
export const setup = () => {
    cr.sendWithPromise<Preferences>('getPrefs').then(prefs => {
        _preferences.set(prefs);
        _prefsLoaded.set(true);
    });

    cr.addWebUiListener(
        'helium-prefs-changed',
        (prefs: Preferences) => _preferences.set(prefs)
    );
}

export const preferences = readonly(_preferences);
/** AI features are on (helm.ai.enabled), as far as getPrefs has said. */
export const aiEnabled = derived(
    _preferences,
    $prefs => $prefs?.['helm.ai.enabled'] !== false,
);
/** True once getPrefs has answered, so switches show real values. */
export const prefsLoaded = readonly(_prefsLoaded);

// Optimistic values for Helm prefs, so the UI answers instantly and still
// works on a build where the C++ side hasn't registered them yet.
const _helmLocal = writable<Partial<HelmPreferences>>({});

export const helmPrefs = derived(
    [_preferences, _helmLocal],
    ([$prefs, $local]) => {
        const out = { ...HELM_DEFAULTS };
        for (const key of Object.keys(HELM_DEFAULTS) as (keyof HelmPreferences)[]) {
            if (key in $local) {
                (out as Record<string, unknown>)[key] = $local[key];
            } else if ($prefs && key in $prefs) {
                (out as Record<string, unknown>)[key] = $prefs[key];
            }
        }
        return out;
    }
);

export const setHelmPref = async <Key extends keyof HelmPreferences>(
    name: Key,
    value: HelmPreferences[Key],
) => {
    _helmLocal.update(local => ({ ...local, [name]: value }));
    try {
        await cr.sendWithPromise('setPref', name, value);
    } catch (err) {
        console.warn(`helm: could not save ${name}`, err);
    }
};

export const HELIUM_LAYOUT = { classic: 0, compact: 1, vertical: 2, dynamic: 3 } as const;

/**
 * The tab layout lives in Helium's own pref (helium.browser.layout), so the
 * browser switches at once. Like helmPrefs, a local value answers instantly.
 */
const _layoutLocal = writable<number | null>(null);
export const layout = derived(
    [_preferences, _layoutLocal],
    ([$prefs, $local]) => $local
        ?? (typeof $prefs?.['browser.layout'] === 'number'
            ? $prefs['browser.layout']
            : HELIUM_LAYOUT.classic),
);

export const setLayout = async (value: number) => {
    _layoutLocal.set(value);
    try {
        await cr.sendWithPromise('setPref', 'browser.layout', value);
    } catch (err) {
        console.warn('helm: could not set browser.layout', err);
    }
};

/**
 * The new tab page's options as setup last chose them: the pref, with the
 * background picked here on top, so the preview and the hand-off show the
 * choice at once, also on a build that rejects the write.
 */
const _ntpBgLocal = writable<string | null>(null);
export const ntpSettings = derived(
    [_preferences, _ntpBgLocal],
    ([$prefs, $bg]) => {
        const saved = $prefs?.['helm.ntp.settings'];
        const out = saved && typeof saved === 'object' && !Array.isArray(saved)
            ? { ...saved } as Record<string, unknown>
            : {};
        if ($bg) {
            // Always last, so the same look always encodes the same way.
            delete out.bg;
            out.bg = $bg;
        }
        return out;
    },
);

/** Writes the new tab's background, keeping its other options. */
export const setNewTabBg = async (bg: string) => {
    _ntpBgLocal.set(bg);
    const saved = get(_preferences)['helm.ntp.settings'];
    const next = { ...(saved && typeof saved === 'object' ? saved : {}), bg };
    try {
        await cr.sendWithPromise('setPref', 'helm.ntp.settings', next);
    } catch (err) {
        console.warn('helm: could not save helm.ntp.settings', err);
    }
};

/** Spaces on or off. They work only with tabs in the sidebar. */
export const setSpaces = async (on: boolean) => {
    try {
        await cr.sendWithPromise('setPref', 'helm.spaces.enabled', on);
    } catch (err) {
        console.warn('helm: could not set helm.spaces.enabled', err);
    }
};

export const getHelmPref = <Key extends keyof HelmPreferences>(name: Key) =>
    get(helmPrefs)[name];

export const setPref = async <
    Key extends PrefKey,
    Value extends Preferences[PrefKey]
>(name: Key, value: Value): Promise<void> => {
    await cr.sendWithPromise('setPref', name, value);
}

export const acceptLatestSchema = () => {
    chrome.send("acceptLatestSchema");
}

/**
 * "Turn on Helm services" from a later step: the same prefs Welcome's
 * switches write. `also` turns on one service that's off on its own (the
 * !bangs list, the extension proxy), since services alone wouldn't help.
 */
export const turnOnServices = async (
    also?: 'services.bangs' | 'services.ext_proxy',
) => {
    const prefs = get(_preferences);
    if (!prefs['services.enabled']) {
        await setPref('services.enabled', true);
    }
    if (also && !prefs[also]) {
        await setPref(also, true);
    }
    // Using a service from setup is consent to it, as on Welcome.
    if (!prefs['services.user_consented']) {
        await setPref('services.user_consented', true);
    }
};
