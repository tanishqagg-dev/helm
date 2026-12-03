// One-tap import: pick up every browser profile on this device, lead with
// the likeliest one, and bring every kind of data across in a single move.
//
// Helium's importer reports which data types each profile has and a status
// per profile import. Helm's browser adds `helm-import-item-changed`: each
// kind of data as it starts and finishes, with how many items the import
// wrote ("Import receipt" in CONTRACT.md). The receipt says what arrived,
// what had nothing to bring, and what the browser never confirmed, and a
// retry brings only the kinds that didn't make it.

import { derived, get, writable } from "svelte/store";
import * as cr from "./cr";
import type { BrowserProfile } from "./cr";
import { importableProfiles, importProfile, preferences, type WhatToImport } from "./browser";
import { previouslyImportedProfiles, summary } from "./onboarding-flow";
import { loadSignInSources } from "./cargo";
import { progress, setReceipt } from "./progress";
import { react } from "./stage";

export type ItemKey =
    | "bookmarks"
    | "history"
    | "savedPasswords"
    | "autofillFormData"
    | "searchEngine"
    | "extensions";

export const ITEM_KEYS: ItemKey[] = [
    "bookmarks", "history", "savedPasswords", "autofillFormData", "searchEngine", "extensions",
];

// Which BrowserProfile flag says a profile has each kind of data.
const SUPPORT: Record<ItemKey, keyof BrowserProfile> = {
    bookmarks: "favorites",
    history: "history",
    savedPasswords: "passwords",
    autofillFormData: "autofillFormData",
    searchEngine: "search",
    extensions: "extensions",
};

// The import_dialog_* names the browser uses for each kind of data.
const ITEM_FROM_IMPORT_TYPE: Record<string, ItemKey> = {
    import_dialog_bookmarks: "bookmarks",
    import_dialog_history: "history",
    import_dialog_saved_passwords: "savedPasswords",
    import_dialog_autofill_form_data: "autofillFormData",
    import_dialog_search_engine: "searchEngine",
    import_dialog_extensions: "extensions",
};

/** Extra fields the browser may add to BrowserProfile (see CONTRACT.md). */
export type ProfileExtras = {
    /** When the profile was last used, ms since the epoch. */
    lastUsed?: number;
    /** How much of each kind of data there is. */
    counts?: Partial<Record<ItemKey, number>>;
};
export type RichProfile = BrowserProfile & ProfileExtras;

// Without a last-used time, lead with the browsers people most often leave.
const USUAL_ORDER = [
    "Google Chrome", "Arc", "Brave", "Microsoft Edge", "Safari", "Mozilla Firefox",
    "Helium", "Dia", "Vivaldi", "Opera", "Zen", "Chromium", "Perplexity Comet",
];

const SHORT_NAMES: Record<string, string> = {
    "Google Chrome": "Chrome",
    "Google Chrome Beta": "Chrome Beta",
    "Google Chrome Dev": "Chrome Dev",
    "Google Chrome Canary": "Chrome Canary",
    "Microsoft Edge": "Edge",
    "Mozilla Firefox": "Firefox",
    "Perplexity Comet": "Comet",
    "NAVER Whale": "Whale",
};

export const shortName = (browser: string) => SHORT_NAMES[browser] ?? browser;

/** Stable across restarts, unlike the importer's ids (P1). */
export const profileKey = (p: BrowserProfile) => `${p.name}|${p.profileName}`;

/** Came across already, in this run of setup or before a restart. */
export const wasImported = (p: BrowserProfile) => get(progress).receipt
    .some(e => e.kind === "profile" && e.key === profileKey(p) && e.ok);

/** "Chrome (Work)": how setup names one profile. */
export const profileLabel = (p: BrowserProfile) =>
    p.profileName ? `${shortName(p.name)} (${p.profileName})` : shortName(p.name);

/**
 * Whether a profile has this kind of data and Helm can bring it. Extensions
 * download through Helm services, so they need services and the proxy on.
 */
export const supports = (p: BrowserProfile, item: ItemKey) => {
    if (!p[SUPPORT[item]]) return false;
    if (item === "extensions") {
        const prefs = get(preferences);
        return prefs["services.enabled"] !== false && prefs["services.ext_proxy"] !== false;
    }
    return true;
};

/** Chrome-family browsers keep passwords in the macOS Keychain. */
export const usesKeychain = (p: BrowserProfile) =>
    p.passwords && !/safari|firefox|zen/i.test(p.name);

export const rankedProfiles = derived(importableProfiles, $profiles => {
    const rank = (p: RichProfile) => {
        const i = USUAL_ORDER.indexOf(p.name);
        return i < 0 ? USUAL_ORDER.length : i;
    };
    return [...($profiles as RichProfile[])].sort((a, b) => {
        if (a.lastUsed || b.lastUsed) return (b.lastUsed ?? 0) - (a.lastUsed ?? 0);
        return rank(a) - rank(b) || a.index - b.index;
    });
});

export const chosenProfiles = writable(new Set<number>());
export const chosenItems = writable<Record<ItemKey, boolean>>(
    Object.fromEntries(ITEM_KEYS.map(k => [k, true])) as Record<ItemKey, boolean>,
);

// The likeliest profile starts chosen, once, when the list first arrives.
// Profiles that already came across are never chosen again.
let seeded = false;
rankedProfiles.subscribe($ranked => {
    if (seeded || !$ranked.length) return;
    seeded = true;
    const first = $ranked.find(p => !wasImported(p));
    chosenProfiles.set(new Set(first ? [first.id] : []));
});

export type Status = "waiting" | "importing" | "done" | "failed" | "unknown";

export const run = writable<{
    phase: "idle" | "running" | "done";
    profiles: Record<number, Status>;
    /** Per-profile, per-type status. Filled live if the browser reports it. */
    items: Record<number, Partial<Record<ItemKey, Status>>>;
    /** Per-profile, per-type counts of what the import wrote. */
    counts: Record<number, Partial<Record<ItemKey, number>>>;
    /** Profiles the browser sent per-type events for, this run. */
    itemEvents: Record<number, boolean>;
    /** The kinds of data being brought, per profile, this run. */
    asked: Record<number, ItemKey[]>;
}>({ phase: "idle", profiles: {}, items: {}, counts: {}, itemEvents: {}, asked: {} });

export const importing = derived(run, $run => $run.phase === "running");

let activeProfileId: number | null = null;

// The browser's per-item event (CONTRACT.md, "Import receipt"):
// { item, status: "inProgress" | "succeeded" | "unknown", count? }.
cr.addWebUiListener("helm-import-item-changed",
    (e: { item: string; status: string; count?: number }) => {
        const item = ITEM_FROM_IMPORT_TYPE[e?.item];
        if (!item || activeProfileId === null) return;
        const status: Status = e.status === "succeeded" ? "done"
            : e.status === "unknown" ? "unknown"
            : e.status === "failed" ? "failed" : "importing";
        const id = activeProfileId;
        run.update(r => ({
            ...r,
            itemEvents: { ...r.itemEvents, [id]: true },
            items: { ...r.items, [id]: { ...r.items[id], [item]: status } },
            counts: typeof e.count === "number"
                ? { ...r.counts, [id]: { ...r.counts[id], [item]: e.count } }
                : r.counts,
        }));
    });

const tasksFor = (p: BrowserProfile, items: Record<ItemKey, boolean>): WhatToImport => {
    const pick = (k: ItemKey) => items[k] && supports(p, k);
    return {
        bookmarks: pick("bookmarks"),
        history: pick("history"),
        savedPasswords: pick("savedPasswords"),
        autofillFormData: pick("autofillFormData"),
        searchEngine: pick("searchEngine"),
        extensions: pick("extensions"),
    };
};

const setProfile = (id: number, status: Status) =>
    run.update(r => ({ ...r, profiles: { ...r.profiles, [id]: status } }));

// What a profile was asked for, as ItemKeys.
const requested = (p: BrowserProfile, items: Record<ItemKey, boolean>) => {
    const tasks = tasksFor(p, items) as Record<ItemKey, boolean | undefined>;
    return ITEM_KEYS.filter(k => tasks[k]);
};

const receiptFor = (p: BrowserProfile) => {
    const entry = get(progress).receipt.find(e => e.kind === "profile" && e.key === profileKey(p));
    return entry?.kind === "profile" ? entry : null;
};

/** The kinds of data a profile's last import didn't confirm. */
export const missingItems = (p: BrowserProfile): ItemKey[] => {
    const entry = receiptFor(p);
    return entry ? [...entry.failed, ...(entry.unknown ?? [])] as ItemKey[] : [];
};

// P3: what actually came across, kept for the receipt and a restart. A retry
// of some kinds keeps what the earlier run confirmed for the others.
const record = (p: BrowserProfile, asked: ItemKey[]) => {
    const r = get(run);
    const ok = r.profiles[p.id] === "done";
    const perItem = !!r.itemEvents[p.id];
    const confirmed: ItemKey[] = [];
    const empty: ItemKey[] = [];
    const unknown: ItemKey[] = [];
    const failed: ItemKey[] = [];
    const counts: Record<string, number> = {};
    for (const k of asked) {
        const st = r.items[p.id]?.[k];
        const n = r.counts[p.id]?.[k];
        if (st === "done") {
            if (n === 0) {
                empty.push(k);
            } else {
                confirmed.push(k);
                if (typeof n === "number") counts[k] = n;
            }
        } else if (st === "unknown") {
            unknown.push(k);
        } else if (st === "failed" || !ok) {
            failed.push(k);
        } else if (perItem) {
            // The browser reported other kinds but never this one.
            unknown.push(k);
        } else {
            // A browser without per-item events: the import as a whole
            // succeeded, which is all setup can say.
            confirmed.push(k);
        }
    }
    const before = receiptFor(p);
    const keep = (list: string[] | undefined) =>
        (list ?? []).filter(k => !asked.includes(k as ItemKey));
    const items = [...keep(before?.items), ...confirmed];
    setReceipt({
        kind: "profile",
        key: profileKey(p),
        label: profileLabel(p),
        items,
        counts: {
            ...Object.fromEntries(Object.entries(before?.counts ?? {})
                .filter(([k]) => !asked.includes(k as ItemKey))),
            ...counts,
        },
        empty: [...keep(before?.empty), ...empty],
        unknown: [...keep(before?.unknown), ...unknown],
        failed: [...keep(before?.failed), ...failed],
        ok: ok || !!before?.ok,
    });
};

/**
 * Bring everything from the chosen profiles, one after another. With
 * `onlyItems`, bring just those kinds (a retry), even from a profile that
 * already came across.
 */
export const startImport = async (onlyIds?: number[], onlyItems?: ItemKey[]) => {
    // A profile that already came across never imports twice, except for
    // the kinds a retry asks for again.
    const profiles = get(rankedProfiles).filter(p =>
        (onlyIds ?? [...get(chosenProfiles)]).includes(p.id) && (onlyItems || !wasImported(p)));
    if (!profiles.length || get(importing)) return;
    const items = onlyItems
        ? Object.fromEntries(ITEM_KEYS.map(k => [k, onlyItems.includes(k)])) as Record<ItemKey, boolean>
        : get(chosenItems);

    run.update(r => ({
        ...r,
        phase: "running",
        profiles: { ...r.profiles, ...Object.fromEntries(profiles.map(p => [p.id, "waiting" as Status])) },
        items: { ...r.items, ...Object.fromEntries(profiles.map(p => [p.id, {}])) },
        counts: { ...r.counts, ...Object.fromEntries(profiles.map(p => [p.id, {}])) },
        itemEvents: { ...r.itemEvents, ...Object.fromEntries(profiles.map(p => [p.id, false])) },
        asked: { ...r.asked, ...Object.fromEntries(profiles.map(p => [p.id, requested(p, items)])) },
    }));
    react("import-start");

    let failed = false;
    for (const p of profiles) {
        activeProfileId = p.id;
        setProfile(p.id, "importing");
        const asked = requested(p, items);
        try {
            await importProfile(p.index, tasksFor(p, items));
            setProfile(p.id, "done");
            previouslyImportedProfiles.update(s => {
                s.add(p.id);
                return s;
            });
            summary.update(s => s.imported.includes(profileLabel(p)) ? s : {
                ...s,
                imported: [...s.imported, profileLabel(p)],
                importedBrowsers: [...s.importedBrowsers, p.name],
            });
        } catch {
            failed = true;
            setProfile(p.id, "failed");
        }
        record(p, asked);
    }
    activeProfileId = null;

    // What came across is done: the list offers only what's left.
    chosenProfiles.update(set => new Set([...set].filter(id => get(run).profiles[id] !== "done")));
    run.update(r => ({ ...r, phase: "done" }));
    react(failed ? "import-failed" : "import-done");
    // Sign-ins are asked about separately, once something has come across.
    if (profiles.some(p => get(run).profiles[p.id] === "done")) {
        loadSignInSources();
    }
};

/** Try again: only the kinds that didn't come across, or everything if none did. */
export const retry = (id: number) => {
    const p = get(rankedProfiles).find(x => x.id === id);
    if (!p) return;
    const missing = missingItems(p);
    return missing.length ? startImport([id], missing) : startImport([id]);
};
