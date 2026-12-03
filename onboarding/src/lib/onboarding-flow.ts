import { platform } from "./platform";
import { SvelteSet } from "svelte/reactivity";
import { derived, get, writable } from "svelte/store";

import { searchEngines, type ArcImportCounts } from "./browser";
import { progress, saved } from "./progress";

// The short path (launch review, items 10 and 11): Welcome, then Import
// (optional), then Tabs and search, then Start browsing. AI setup and the
// tricks moved out of first run (Settings > System has AI apps; the tricks
// are on by default and live in Settings), and Helm asks to be the default
// browser only after the user has opened a real page (the browser's own
// prompt, onboarding_handler.cc). The search choice stays on the path, and
// Cast off shows it again with a way to change it.
export const flow = [
    "Welcome",
    "DataImport",
    "HelmLook",
    "SearchEngine",
    "Finish",
] as const;

export type Page = typeof flow[number];

// P1: reopen on the step setup was on when it was interrupted. A setup
// interrupted on a step that's gone reopens on the next one still here.
const isPage = (p: unknown): p is Page => flow.includes(p as Page);
const GONE: Record<string, Page> = {
    Defaults: "SearchEngine",
    ConnectAI: "SearchEngine",
    HelmFeatures: "SearchEngine",
    DefaultBrowser: "SearchEngine",
};
const savedStep = GONE[saved.step ?? ""] ?? saved.step;
const index = writable(isPage(savedStep) ? flow.indexOf(savedStep) : 0);

export const currentPage = derived(
    index,
    $index => flow[$index]
);

const skipRules = derived(
    [searchEngines],
    ([$engines]) => ({
        SearchEngine: $engines.length === 0,
    }),
);

const shouldSkip = (page: Page): boolean => {
    switch (page) {
        case "DataImport":
            return platform.is.android;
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

// "Start browsing" on Welcome and Escape's "Skip to Cast off" jump to the end;
// Back from there returns to where the jump started, not to steps the user
// never saw.
let returnTo: Page | null = isPage(saved.returnTo) ? saved.returnTo : null;
const setReturnTo = (page: Page | null) => {
    returnTo = page;
    progress.update(p => ({ ...p, returnTo: page }));
};

// "Change" on Cast off opens one step on its own; Next or Back on it come
// straight back to Cast off.
let detour = false;

/** Cast off's "Change": show `page`, then come back to Cast off. */
export const changeFromFinish = (page: Page) => {
    detour = true;
    index.set(flow.indexOf(page));
};

export const nextPage = () => {
    if (detour) {
        detour = false;
        index.set(flow.indexOf("Finish"));
        return;
    }
    setReturnTo(null);
    index.update((current) => getPageNumber(current));
}

export const previousPage = () => {
    if (detour) {
        detour = false;
        index.set(flow.indexOf("Finish"));
        return;
    }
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
