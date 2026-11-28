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
} & HelmPreferences;

// Helm's own prefs. The handler prepends "helium.", so these are stored as
// helium.helm.*; see CONTRACT.md. Keep the defaults in sync with C++.
export type AIClient = 'none' | 'claude' | 'codex' | 't3code';
export type HelmPreferences = {
    'helm.ai.client': AIClient,
    'helm.features.autoclean': boolean,
    'helm.features.auto_pip': boolean,
    'helm.features.command_bar': boolean,
    'helm.look.vertical_tabs': boolean,
    'helm.look.compact': boolean,
    'helm.look.ntp_glow': boolean,
};

export const HELM_DEFAULTS: HelmPreferences = {
    'helm.ai.client': 'none',
    'helm.features.autoclean': true,
    'helm.features.auto_pip': true,
    'helm.features.command_bar': true,
    'helm.look.vertical_tabs': false,
    'helm.look.compact': false,
    'helm.look.ntp_glow': true,
};

export type PrefKey = keyof Preferences;

const _preferences = writable({} as Preferences);
export const setup = () => {
    cr.sendWithPromise<Preferences>('getPrefs').then(
        prefs => _preferences.set(prefs)
    );

    cr.addWebUiListener(
        'helium-prefs-changed',
        (prefs: Preferences) => _preferences.set(prefs)
    );
}

export const preferences = readonly(_preferences);

// Optimistic values for Helm prefs, so the UI answers instantly and still
// works on a build where the C++ side hasn't registered them yet.
const _helmLocal = writable<Partial<HelmPreferences>>({});

export const HELIUM_LAYOUT = { classic: 0, compact: 1, vertical: 2, dynamic: 3 } as const;

export const helmPrefs = derived(
    [_preferences, _helmLocal],
    ([$prefs, $local]) => {
        const out = { ...HELM_DEFAULTS };
        // Until helium.helm.look.* exist, start from Helium's real layout.
        const layout = $prefs?.['browser.layout'];
        if (typeof layout === 'number') {
            out['helm.look.vertical_tabs'] = layout === HELIUM_LAYOUT.vertical;
            out['helm.look.compact'] = layout === HELIUM_LAYOUT.compact;
        }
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

/**
 * Apply a tab layout through Helium's own pref, so the browser switches
 * immediately with no new C++. The modes are exclusive: vertical tabs win
 * over compact. Also mirrored in helm.look.* for Helm's own use.
 */
export const setLayout = async (vertical: boolean, compact: boolean) => {
    const value = vertical ? HELIUM_LAYOUT.vertical
                : compact ? HELIUM_LAYOUT.compact
                : HELIUM_LAYOUT.classic;
    try {
        await cr.sendWithPromise('setPref', 'browser.layout', value);
    } catch (err) {
        console.warn('helm: could not set browser.layout', err);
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
