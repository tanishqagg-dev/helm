// Bring your cargo, beyond Helium's importer: the Arc rescue (track 9, O5)
// and sign-ins, asked about separately once a browser's import is done.
// Both need helmSetupApi; neither reads anything before "Find my browsers".

import { derived, get, writable } from "svelte/store";
import {
    hasSetupApi,
    helmGetArcPreview,
    helmGetSignInSources,
    helmImportArc,
    helmImportSignIns,
    loadImportableProfiles,
    type ArcImportCounts,
    type ArcPreview,
    type SignInError,
    type SignInSource,
} from "./browser";
import { summary } from "./onboarding-flow";
import { react } from "./stage";
import { dropReceipt, progress, saved, setReceipt } from "./progress";

export type ArcState =
    | { status: "idle" | "loading" | "none" }
    | { status: "ready" | "importing"; preview: ArcPreview }
    | { status: "failed"; preview: ArcPreview; error: string }
    | { status: "done"; preview: ArcPreview; result: ArcImportCounts };

export const arc = writable<ArcState>({ status: "idle" });

// Arc's own totals stand in when setup didn't see the import happen.
const countsFrom = (preview: ArcPreview): ArcImportCounts => ({
    ...preview.totals,
    favourites: preview.favourites,
});

const savedArc = () => {
    const entry = get(progress).receipt.find(e => e.kind === "arc");
    return entry?.kind === "arc" ? entry.counts : null;
};

const loadArcPreview = async () => {
    if (!hasSetupApi()) {
        arc.set({ status: "none" });
        return;
    }
    arc.set({ status: "loading" });
    try {
        const preview = await helmGetArcPreview();
        if (!preview || !preview.spaces.length) {
            arc.set({ status: "none" });
            return;
        }
        // The browser knows whether Arc came across; it wins over what setup
        // stored before a restart. Importing again is safe (API 2): it adds
        // only what isn't here yet.
        if (preview.imported) {
            const result = savedArc() ?? countsFrom(preview);
            setReceipt({ kind: "arc", counts: result });
            summary.update(s => ({ ...s, arc: result }));
            arc.set({ status: "done", preview, result });
        } else {
            dropReceipt(e => e.kind === "arc");
            summary.update(s => ({ ...s, arc: null }));
            arc.set({ status: "ready", preview });
        }
    } catch (err) {
        console.warn("helm: no Arc preview", err);
        arc.set({ status: "none" });
    }
};

/**
 * "Find my browsers": Helium's detection, plus Arc's sidebar. After a
 * restart with imports already done, it also asks about their sign-ins.
 */
export const findBrowsers = () => Promise.all([
    loadImportableProfiles(),
    loadArcPreview(),
    get(progress).receipt.some(e => e.kind === "profile" && e.ok)
        ? loadSignInSources()
        : null,
]);

export const importArc = async () => {
    const state = get(arc);
    if (state.status !== "ready" && state.status !== "failed") return;
    const { preview } = state;
    arc.set({ status: "importing", preview });
    react("import-start");
    try {
        const result = await helmImportArc();
        if ("error" in result) {
            arc.set({ status: "failed", preview, error: result.error });
            react("import-failed");
            return;
        }
        arc.set({ status: "done", preview, result });
        setReceipt({ kind: "arc", counts: result });
        summary.update(s => ({ ...s, arc: result }));
        react("import-done");
        loadSignInSources();
    } catch (err) {
        arc.set({ status: "failed", preview, error: String(err) });
        react("import-failed");
    }
};

export type SignInRun =
    | { status: "importing" }
    | { status: "done"; imported: number; skipped: number }
    | { status: "failed"; error: SignInError | "other" };

// Sign-ins that came across before a restart stay done and never re-run.
const restoredRuns = (): Record<string, SignInRun> => Object.fromEntries(saved.receipt
    .flatMap(e => e.kind === "signins" && !e.error
        ? [[e.id, { status: "done", imported: e.imported ?? 0, skipped: e.skipped ?? 0 }]]
        : []));

export const signIns = writable<{
    status: "idle" | "loading" | "ready";
    sources: SignInSource[];
    runs: Record<string, SignInRun>;
}>({ status: "idle", sources: [], runs: restoredRuns() });

/** Asked once a browser's import has finished, never before. */
export const loadSignInSources = async () => {
    if (!hasSetupApi() || get(signIns).status === "loading") return;
    signIns.update(s => ({ ...s, status: "loading" }));
    try {
        const sources = await helmGetSignInSources();
        signIns.update(s => ({ ...s, status: "ready", sources }));
    } catch (err) {
        console.warn("helm: no sign-in sources", err);
        signIns.update(s => ({ ...s, status: "ready", sources: [] }));
    }
};

export const signInLabel = (source: Pick<SignInSource, "browser" | "profile">) =>
    source.profile ? `${source.browser} (${source.profile})` : source.browser;

/**
 * One profile's sign-ins. Also "Try sign-ins again" after a denial: it
 * calls helmImportSignIns and nothing else.
 */
export const importSignIns = async (source: Pick<SignInSource, "id" | "browser" | "profile">) => {
    const current = get(signIns).runs[source.id];
    if (current?.status === "done" || current?.status === "importing") return;
    const label = signInLabel(source);
    const setRun = (run: SignInRun) =>
        signIns.update(s => ({ ...s, runs: { ...s.runs, [source.id]: run } }));
    setRun({ status: "importing" });
    try {
        const result = await helmImportSignIns(source.id);
        if ("error" in result) {
            setRun({ status: "failed", error: result.error });
            setReceipt({ kind: "signins", id: source.id, label, error: result.error });
            return;
        }
        setRun({ status: "done", ...result });
        setReceipt({ kind: "signins", id: source.id, label, ...result });
        summary.update(s => s.signIns.includes(label) ? s : { ...s, signIns: [...s.signIns, label] });
        react("import-done");
    } catch {
        setRun({ status: "failed", error: "other" });
        setReceipt({ kind: "signins", id: source.id, label, error: "other" });
    }
};

/** Parse "Chrome (Work)" back into the parts signInLabel joined. */
export const signInSourceFromLabel = (id: string, label: string) => {
    const m = /^(.*) \((.*)\)$/.exec(label);
    return { id, browser: m ? m[1] : label, profile: m ? m[2] : "" };
};

/**
 * Something came across (or Arc did, before a restart): Bring your cargo
 * leads with the receipt and Continue, and tucks the other browsers behind
 * "Import from another browser".
 */
export const landed = derived(progress, $p => $p.receipt.some(e =>
    e.kind === "arc"
    || (e.kind === "profile" && e.items.length > 0)
    || (e.kind === "signins" && !e.error)));

/** True while Arc's sidebar or someone's sign-ins are coming across. */
export const cargoBusy = derived([arc, signIns], ([$arc, $signIns]) =>
    $arc.status === "loading" || $arc.status === "importing"
    || Object.values($signIns.runs).some(r => r.status === "importing"));
