// Counted phrases ("1 pin", "12 pins") and lists ("Claude Code and Codex"),
// in the page's language. Each count has a ONE and a MANY message in
// helium_onboarding_strings.grdp, like DATA_IMPORT_DONE_ONE/MANY.

import { s } from "./strings";
import { substituteLocalizedString } from "./i18n";

type Many = { value: string; substitutions: { count: string } };

const lang = () => document.documentElement.lang || navigator.language || "en";

const phrase = (n: number, one: string, many: Many) =>
    n === 1 ? one : substituteLocalizedString(many, { count: n.toLocaleString(lang()) });

export const spaces = (n: number) => phrase(n, s.count.spacesOne, s.count.spacesMany);
export const pins = (n: number) => phrase(n, s.count.pinsOne, s.count.pinsMany);
export const folders = (n: number) => phrase(n, s.count.foldersOne, s.count.foldersMany);
export const favourites = (n: number) => phrase(n, s.count.favouritesOne, s.count.favouritesMany);
export const sites = (n: number) => phrase(n, s.count.sitesOne, s.count.sitesMany);
export const skipped = (n: number) => phrase(n, s.count.skippedOne, s.count.skippedMany);
export const bookmarks = (n: number) => phrase(n, s.count.bookmarksOne, s.count.bookmarksMany);
export const historyPages = (n: number) => phrase(n, s.count.historyOne, s.count.historyMany);
export const passwords = (n: number) => phrase(n, s.count.passwordsOne, s.count.passwordsMany);
export const autofillEntries = (n: number) => phrase(n, s.count.autofillOne, s.count.autofillMany);
export const searchEngines = (n: number) => phrase(n, s.count.searchEnginesOne, s.count.searchEnginesMany);

/** "A, B and C" in the page's language. */
export const list = (items: string[]) =>
    new Intl.ListFormat(lang(), { style: "long", type: "conjunction" }).format(items);

/** A YYYY-MM-DD day, written out ("22 December 2026"). */
export const longDate = (day: string) => {
    const [y, m, d] = day.split("-").map(Number);
    if (!y || !m || !d) return day;
    return new Intl.DateTimeFormat(lang(), { dateStyle: "long", timeZone: "UTC" })
        .format(new Date(Date.UTC(y, m - 1, d)));
};
