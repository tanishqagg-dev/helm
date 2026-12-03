import { platform } from "./platform";
import { SvelteSet } from "svelte/reactivity";
import { derived, get, writable } from "svelte/store";

import {
    canBeDefault,
    isDefaultBrowser,
    searchEngines,
    type ArcImportCounts,
} from "./browser";
import { progress, saved } from "./progress";

// The owner's rework of track 9: Defaults was cramped, so the default
// browser and the search engine are their own short steps again, and the
// password manager step is gone. Helm services consent lives on Welcome,
// because import (extensions), the AI packs and bangs all need it.
export const flow = [
    "Welcome",
    "DataImport",
    "HelmLook",
    "ConnectAI",
    "HelmFeatures",
    "DefaultBrowser",
    "SearchEngine",
    "Finish",
] as const;

export type Page = typeof flow[number];

// P1: reopen on the step setup was on when it was interrupted. A setup
// interrupted on the old Defaults step reopens on Default browser.
const isPage = (p: unknown): p is Page => flow.includes(p as Page);
const savedStep = saved.step === "Defaults" ? "DefaultBrowser" : saved.step;
const index = writable(isPage(savedStep) ? flow.indexOf(savedStep) : 0);

export const currentPage = derived(
    index,
    $index => flow[$index]
);

// Default browser is skipped when Helm already is the default, but only until
// the user has seen the step: making Helm the default there mustn't take the
// step away while they're on it, or shorten "Step 6 of 8" under them.
const defaultStepSeen = writable(false);
currentPage.subscribe(page => {
    if (page === "DefaultBrowser") defaultStepSeen.set(true);
});

const skipRules = derived(
    [isDefaultBrowser, canBeDefault, defaultStepSeen, searchEngines],
    ([$isDefault, $canBeDefault, $seen, $engines]) => ({
        // We can't undefault ourselves, and some Macs can't set it at all.
        DefaultBrowser: platform.is.android || !$canBeDefault || ($isDefault && !$seen),
        SearchEngine: $engines.length === 0,
    }),
);

const shouldSkip = (page: Page): boolean => {
    switch (page) {
        case "DataImport":
            return platform.is.android;
        case "DefaultBrowser":
        case "SearchEngine":
            return get(skipRules)[page];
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

/** Steps the user will actually see, for "Step 3 of 8". */
export const visibleSteps = derived(
    [index, skipRules],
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
    /** The importer's browser names. */
    importedBrowsers: string[];
    arc: ArcImportCounts | null;
    /** Profiles whose sign-ins came across. */
    signIns: string[];
    /** AI apps connected, by name. */
    connected: string[];
    hitch: boolean;
    /** What Pick your look settled on, once the user chose or moved on. */
    look: LookSummary | null;
};

export type LookSummary = {
    tabs: "sidebar" | "top";
    bg: "aurora" | "plain" | "paper";
};

// A summary saved before the rework has a preset; Pick your look now says
// what it chose in plain words instead.
const { preset: _oldPreset, ...savedSummary } =
    (saved.summary ?? {}) as Partial<SetupSummary> & { preset?: unknown };

export const summary = writable<SetupSummary>({
    usedDefaults: false,
    imported: [],
    importedBrowsers: [],
    arc: null,
    signIns: [],
    connected: [],
    hitch: false,
    look: null,
    ...savedSummary,
});

// Keep both where a restart can find them.
currentPage.subscribe(page => progress.update(p => ({ ...p, step: page })));
summary.subscribe(x => progress.update(p => ({ ...p, summary: x })));

/** Arc came across, so Pick your look suggests the sidebar and Spaces. */
export const arcImported = derived(summary, $s =>
    !!$s.arc || $s.importedBrowsers.some(b => /arc/i.test(b)));
