// Pick your look, after the owner's rework of track 9: two plain choices
// instead of "Work like…" presets.
// - Tabs: Sidebar (browser.layout 2) or Top (0), and one Compact switch whose
//   meaning follows the layout (CONTRACT.md, "Tab layout goes through
//   Helium's own pref"): with top tabs it's layout 1 against 0, with the
//   sidebar it's helm.look.compact.
// - New tab look: Aurora, Plain or Paper, the `bg` of helm.ntp.settings.
// Each choice is written with setPref the moment it changes, as Helium's
// toggles do. After an Arc import the step suggests the sidebar with Spaces,
// and writes that when the user moves on with it (track 6, G10: suggest, the
// user confirms).

import { derived, get, writable } from "svelte/store";
import {
    HELIUM_LAYOUT,
    helmPrefs,
    layout,
    ntpSettings,
    preferences,
    setHelmPref,
    setLayout,
    setNewTabBg,
    setSpaces,
} from "./browser";
import { arcImported, summary, type LookSummary } from "./onboarding-flow";

export type Tabs = LookSummary["tabs"];
export type NewTabBg = LookSummary["bg"];

export const NEW_TAB_LOOKS: readonly NewTabBg[] = ["aurora", "plain", "paper"];

/** The sidebar, suggested after an Arc import and not written yet. */
const suggested = writable<Tabs | null>(null);

/** Top tabs' compact choice, kept while the user tries the sidebar. */
const topCompactKept = writable<boolean | null>(null);

/** Spaces this step turned on, so picking Top turns them off again. */
let spacesOnHere = false;

export const tabs = derived(
    [suggested, layout],
    ([$suggested, $layout]): Tabs => $suggested
        ?? ($layout === HELIUM_LAYOUT.vertical ? "sidebar" : "top"),
);

/** Compact as each choice would have it, for the switch and the drawings. */
export const compactFor = derived(
    [tabs, layout, helmPrefs, topCompactKept],
    ([$tabs, $layout, $helm, $kept]) => ({
        sidebar: $helm["helm.look.compact"],
        top: $tabs === "top" ? $layout === HELIUM_LAYOUT.compact : !!$kept,
    }),
);

export const compact = derived([tabs, compactFor], ([$tabs, $c]) => $c[$tabs]);

const isLook = (bg: unknown): bg is NewTabBg => NEW_TAB_LOOKS.includes(bg as NewTabBg);

/**
 * The new tab's background. "Automatic" (or nothing saved) shows as what the
 * new tab would draw now: Plain in the Apple native style, Paper in light
 * mode, Aurora in dark (newtab.js, resolveBg).
 */
export const newTabBg = derived(
    [ntpSettings, preferences],
    ([$ntp, $prefs]): NewTabBg => {
        if (isLook($ntp.bg)) return $ntp.bg;
        if ($prefs["helm.look.style"] === 1) return "plain";
        return matchMedia("(prefers-color-scheme: light)").matches ? "paper" : "aurora";
    },
);

const record = () => summary.update(x => ({
    ...x,
    look: { tabs: get(tabs), bg: get(newTabBg) },
}));

/** When the step opens: suggest the sidebar after an Arc import, once. */
export const suggestLook = () => {
    if (get(summary).look || !get(arcImported)) return;
    suggested.set("sidebar");
};

const writeTabs = (next: Tabs) => {
    const current = get(layout);
    if (next === "sidebar") {
        if (current !== HELIUM_LAYOUT.vertical) {
            topCompactKept.set(current === HELIUM_LAYOUT.compact);
            setLayout(HELIUM_LAYOUT.vertical);
        }
        // Spaces need the sidebar; Arc's spaces came across as Helm spaces.
        if (get(arcImported) && get(preferences)["helm.spaces.enabled"] !== true) {
            spacesOnHere = true;
            setSpaces(true);
        }
        return;
    }
    if (current === HELIUM_LAYOUT.vertical) {
        setLayout(get(topCompactKept) ? HELIUM_LAYOUT.compact : HELIUM_LAYOUT.classic);
    }
    if (spacesOnHere || get(preferences)["helm.spaces.enabled"] === true) {
        spacesOnHere = false;
        setSpaces(false);
    }
};

/** A suggestion the user acts on is theirs: write it first. */
const takeSuggestion = () => {
    const pending = get(suggested);
    if (!pending) return;
    suggested.set(null);
    writeTabs(pending);
};

export const pickTabs = (next: Tabs) => {
    suggested.set(null);
    writeTabs(next);
    record();
};

export const flipCompact = () => {
    takeSuggestion();
    const on = get(compact);
    if (get(tabs) === "sidebar") {
        setHelmPref("helm.look.compact", !on);
    } else {
        setLayout(on ? HELIUM_LAYOUT.classic : HELIUM_LAYOUT.compact);
    }
    record();
};

export const pickNewTab = (bg: NewTabBg) => {
    if (bg !== get(newTabBg) || !isLook(get(ntpSettings).bg)) {
        setNewTabBg(bg);
    }
    record();
};

/** Next on Pick your look: the suggestion is the user's choice now. */
export const confirmLook = async () => {
    takeSuggestion();
    record();
};
