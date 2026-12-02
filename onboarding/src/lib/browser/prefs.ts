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
    // The new tab page's look (helium.helm.ntp.settings, a dict) that the
    // presets write. Absent until the browser registers it.
    'helm.ntp.settings'?: Record<string, unknown>,
} & HelmPreferences;

// Helm's own pref that setup writes. The handler prepends "helium.", so it's
// stored as helium.helm.ai.client; see CONTRACT.md. Keep the default in sync
// with C++. Hitch reads it. Since track 9, setup no longer writes
// helm.features.* or helm.look.*: presets (helmApplyPreset) carry the look,
// and the Tricks screen teaches without switches.
export type AIClient = 'none' | 'claude' | 'codex' | 't3code';
export type HelmPreferences = {
    'helm.ai.client': AIClient,
};

export const HELM_DEFAULTS: HelmPreferences = {
    'helm.ai.client': 'none',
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
