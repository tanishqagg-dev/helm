// Resume after an interruption (track 9, phase 2, P1). Setup keeps its place
// and what it has done in chrome://setup's localStorage, which survives a
// quit or a restart: the step, the import receipt, the AI apps it connected
// and what Pick your look chose (in the summary). Done actions show as done
// and never run again. The look itself lives in the browser's prefs.
// Nothing imports on its own, so a skipped import stays skipped.
// Where the browser knows better (ArcPreview.imported, AIStatus.connected),
// the browser wins over what's stored here.

import { writable } from "svelte/store";
import type { ArcImportCounts, SignInError } from "./browser/helm-setup";

/** One line of Bring your cargo's receipt (P3). */
export type ReceiptEntry =
    | { kind: "arc"; counts: ArcImportCounts }
    | {
        kind: "profile";
        /** Importer name and profile name, stable across restarts. */
        key: string;
        label: string;
        /**
         * What came across, as import-run ItemKeys: the browser said each
         * finished (or, from a browser without per-item events, the import
         * as a whole succeeded).
         */
        items: string[];
        /** How many of each arrived, where the browser counts them. */
        counts?: Record<string, number>;
        /** Finished with nothing to bring. */
        empty?: string[];
        /** Asked for, but the browser never said whether it arrived. */
        unknown?: string[];
        /** Didn't come across: the import failed before it finished. */
        failed: string[];
        ok: boolean;
    }
    | {
        kind: "signins";
        id: string;
        label: string;
        imported?: number;
        sites?: number;
        skipped?: number;
        error?: SignInError | "other";
    };

export type Progress = {
    v: 1;
    /** The step setup was on: where it reopens. */
    step: string | null;
    /** After a skip to Cast off, the step Back returns to. */
    returnTo: string | null;
    /** Cast off's summary (onboarding-flow's SetupSummary). */
    summary: Record<string, unknown> | null;
    receipt: ReceiptEntry[];
    /** AI apps setup connected, so Undo still works after a restart. */
    aiConnected: string[];
};

const KEY = "helm.setup.progress";

const EMPTY: Progress = {
    v: 1,
    step: null,
    returnTo: null,
    summary: null,
    receipt: [],
    aiConnected: [],
};

const load = (): Progress => {
    try {
        // Dev only: ?fresh starts over.
        if (import.meta.env.DEV && new URLSearchParams(location.search).has("fresh")) {
            localStorage.removeItem(KEY);
        }
        const raw = localStorage.getItem(KEY);
        const saved = raw ? JSON.parse(raw) : null;
        if (saved?.v !== 1) return { ...EMPTY };
        // Saved before the rework: the preset is gone.
        delete saved.preset;
        return { ...EMPTY, ...saved };
    } catch {
        return { ...EMPTY };
    }
};

/** What was saved when this page opened. */
export const saved: Readonly<Progress> = load();

export const progress = writable<Progress>({ ...saved });

let finished = false;
progress.subscribe(p => {
    if (finished) return;
    try {
        localStorage.setItem(KEY, JSON.stringify(p));
    } catch {
        // Storage can be full or blocked; setup still works, it just won't
        // resume.
    }
});

/** Setup is over: nothing to resume. */
export const clearProgress = () => {
    finished = true;
    try {
        localStorage.removeItem(KEY);
    } catch {
        // Nothing to do.
    }
};

const sameEntry = (a: ReceiptEntry, b: ReceiptEntry) =>
    a.kind === b.kind && (
        a.kind === "arc"
        || (a.kind === "profile" && b.kind === "profile" && a.key === b.key)
        || (a.kind === "signins" && b.kind === "signins" && a.id === b.id));

/** Add a receipt line, replacing an earlier one for the same source. */
export const setReceipt = (entry: ReceiptEntry) => progress.update(p => {
    const at = p.receipt.findIndex(e => sameEntry(e, entry));
    const receipt = [...p.receipt];
    if (at < 0) receipt.push(entry);
    else receipt[at] = entry;
    return { ...p, receipt };
});

export const dropReceipt = (match: (e: ReceiptEntry) => boolean) =>
    progress.update(p => ({ ...p, receipt: p.receipt.filter(e => !match(e)) }));
