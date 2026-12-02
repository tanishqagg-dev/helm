import { platform } from "./platform";
import { SvelteSet } from "svelte/reactivity";
import { derived, get, writable } from "svelte/store";

import {
    canBeDefault,
    isDefaultBrowser,
    preferences,
    searchEngines,
    type ArcImportCounts,
} from "./browser";
import { presetForBrowser, type Preset } from "./presets";
import { progress, saved } from "./progress";

// Track 9 (design/council.nosync/track9-consensus.md, O1 and O2): seven
// screens at most. Helm services consent lives on Welcome, because import
// (extensions), the AI packs and bangs all need it and come before Defaults.
export const flow = [
    "Welcome",
    "DataImport",
    "HelmLook",
    "ConnectAI",
    "HelmFeatures",
    "Defaults",
    "Finish",
] as const;

export type Page = typeof flow[number];

// P1: reopen on the step setup was on when it was interrupted.
const isPage = (p: unknown): p is Page => flow.includes(p as Page);
const index = writable(isPage(saved.step) ? flow.indexOf(saved.step) : 0);

export const currentPage = derived(
    index,
    $index => flow[$index]
);

/**
 * What each Defaults section shows. The old DefaultBrowser, SearchEngine and
 * PasswordManager steps keep their skip rules, per section.
 */
export const defaultsSections = derived(
    [preferences, isDefaultBrowser, canBeDefault, searchEngines],
    ([$prefs, $isDefault, $canBeDefault, $engines]) => ({
        // We can't undefault ourselves, so "already default" just says so.
        browser: platform.is.android || !$canBeDefault
            ? "hidden" as const
            : $isDefault ? "already" as const : "ask" as const,
        search: $engines.length > 0,
        // Password managers install from the Web Store through Helm services.
        passwords: platform.is.android
            ? "hidden" as const
            : $prefs["services.enabled"] && $prefs["services.ext_proxy"]
                ? "list" as const
                : "needs-services" as const,
    }),
);

const shouldSkip = (page: Page): boolean => {
    switch (page) {
        case "DataImport":
            return platform.is.android;
        case "Defaults": {
            const d = get(defaultsSections);
            return d.browser === "hidden" && !d.search && d.passwords === "hidden";
        }
        default:
            return false;
    }
}

const getPageNumber = (current: number, direction = 1) => {
    let next = current + direction;

    while (
        next >= 0 &&
        next < flow.length &&
        shouldSkip(flow[next])
    ) {
        next += direction;
    }

    return Math.max(0, Math.min(next, flow.length - 1));
}

/** Steps the user will actually see, for "Step 3 of 7". */
export const visibleSteps = derived(
    [index, defaultsSections],
    () => flow.filter(page => !shouldSkip(page))
);

// "Use defaults" on Welcome and Escape's "Skip to Cast off" jump to the end;
// Back from there returns to where the jump started, not to steps the user
// never saw.
let returnTo: Page | null = isPage(saved.returnTo) ? saved.returnTo : null;
const setReturnTo = (page: Page | null) => {
    returnTo = page;
    progress.update(p => ({ ...p, returnTo: page }));
};

export const nextPage = () => {
    setReturnTo(null);
    index.update((current) => getPageNumber(current));
}

export const previousPage = () => {
    if (returnTo && get(currentPage) === "Finish") {
        const page = returnTo;
        setReturnTo(null);
        index.set(flow.indexOf(page));
        return;
    }
    index.update((current) => getPageNumber(current, -1));
}

export const skipToEnd = () => {
    setReturnTo(get(currentPage));
    index.set(flow.indexOf("Finish"));
}

/** Dev only: jump straight to a step. */
export const devGoTo = (page: Page) => index.set(flow.indexOf(page));

export const previouslyImportedProfiles = writable(new SvelteSet<number>());

/** What setup did, for Cast off's summary card. */
export type SetupSummary = {
    usedDefaults: boolean;
    /** Profiles imported, as shown: "Chrome (Work)". */
    imported: string[];
    /** The importer's browser names, for the preset to suggest. */
    importedBrowsers: string[];
    arc: ArcImportCounts | null;
    /** Profiles whose sign-ins came across. */
    signIns: string[];
    /** AI apps connected, by name. */
    connected: string[];
    hitch: boolean;
    /** The preset applied on Pick your look. */
    preset: Preset["id"] | null;
};

export const summary = writable<SetupSummary>({
    usedDefaults: false,
    imported: [],
    importedBrowsers: [],
    arc: null,
    signIns: [],
    connected: [],
    hitch: false,
    preset: null,
    ...(saved.summary as Partial<SetupSummary> | null),
});

// Keep both where a restart can find them.
currentPage.subscribe(page => progress.update(p => ({ ...p, step: page })));
summary.subscribe(x => progress.update(p => ({ ...p, summary: x })));

/**
 * The "Work like…" card to preselect (track 9, O1): Arc after an Arc import,
 * Chrome for Chrome-family browsers, Safari for Safari, otherwise Helm.
 */
export const suggestedPreset = derived(summary, $s => {
    if ($s.arc || $s.importedBrowsers.some(b => /arc/i.test(b))) return "arc";
    return presetForBrowser($s.importedBrowsers[0]);
});
