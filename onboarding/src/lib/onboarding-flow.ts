import { platform } from "./platform";
import { SvelteSet } from "svelte/reactivity";
import { derived, get, writable } from "svelte/store";

import {
    canBeDefaultBrowser,
    isDefaultBrowser,
    preferences,
} from "./browser";

// Services comes first because extension import and password managers need
// the user's consent to Helm services before they can work.
export const flow = [
    "Welcome",
    "HeliumServices",
    "DataImport",
    "DefaultBrowser",
    "SearchEngine",
    "PasswordManager",
    "ConnectAI",
    "HelmFeatures",
    "HelmLook",
    "Finish"
] as const;

export type Page = typeof flow[number];

const index = writable(0);

export const currentPage = derived(
    index,
    $index => flow[$index]
);

const shouldSkip = (page: typeof flow[number]): boolean => {
    switch (page) {
        case 'DataImport':
            return platform.is.android;
        case 'PasswordManager':
            // skip if we aren't allowed to install extensions
            const pref = get(preferences);
            return platform.is.android
                || !pref['services.ext_proxy']
                || !pref['services.enabled'];
        case 'DefaultBrowser':
            // skip if we're already default (we can't undefault ourselves)
            return platform.is.android || !canBeDefaultBrowser || get(isDefaultBrowser);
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

/** Steps the user will actually see, for the waterline progress marks. */
export const visibleSteps = derived(
    [index, preferences, isDefaultBrowser],
    () => flow.filter(page => !shouldSkip(page))
);

export const nextPage = () => {
    index.update((current) => getPageNumber(current));
}

export const previousPage = () => {
    index.update((current) => getPageNumber(current, -1));
}

/** Dev only: jump straight to a step. */
export const devGoTo = (page: Page) => index.set(flow.indexOf(page));

export const ONBOARDING_INTRO_DELAY_MS = 800;

export const hasSeenIntro = writable(false);
export const markIntroSeen = () => {
    hasSeenIntro.set(true);
}

export const userChoseHeliumAsDefault = writable(true);
export const selectedProfiles = writable(new SvelteSet<number>());
export const previouslyImportedProfiles = writable(new SvelteSet<number>());
