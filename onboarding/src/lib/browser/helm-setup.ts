// Track 9's browser messages (CONTRACT.md, "Track 9 (2026-12-02): new
// messages"). The browser registers them together and advertises them with
// the load-time integer helmSetupApi. An unregistered chrome.send is a hard
// error in current Chromium, so every wrapper here refuses to send unless the
// browser said it can answer, and every caller has a fallback.

import * as cr from "../cr";
import { getBoolean, getInteger } from "../strings";

/** True when the browser handles every message in this file. */
export const hasSetupApi = () => getInteger("helmSetupApi") >= 1;
// Version 2 adds fields, not messages: the Arc preview names Arc's profiles
// and the Helm profile everything goes into, and helmImportArc can run again
// without duplicating anything. The page reads each field only if it's there.

/** True when setup may show chrome://newtab/#preview behind Cast off. */
export const hasNewTabPreview = () => getBoolean("helmNewTabPreview");

const send = <T>(name: string, ...args: unknown[]): Promise<T> => {
    if (!hasSetupApi()) {
        return Promise.reject(new Error(`helm: ${name} needs helmSetupApi >= 1`));
    }
    return cr.sendWithPromise<T>(name, ...args);
};

// ---- Bring your cargo ---------------------------------------------------

export type ArcSpace = {
    id: string;
    /** "" when the user never named it. */
    title: string;
    /** An emoji, or "". */
    icon: string;
    /** A CSS colour, or "". */
    color: string;
    /** The Arc profile's directory ("Default", "Profile 1"). API 2. */
    profile?: string;
    /** Pinned tabs, folders included. */
    pins: number;
    folders: number;
    /** Up to 4 titles, in Arc's order. */
    firstPins: string[];
    /** This space is in Helm already, from an earlier import. API 2. */
    alreadyHere?: boolean;
};

/** One of Arc's profiles. Arc keeps sign-ins and history per profile. */
export type ArcProfile = {
    /** Its directory: "Default", "Profile 1". */
    dir: string;
    /** The name Arc shows, or "" when Arc's Local State doesn't say. */
    name: string;
    spaces: number;
    favourites: number;
};

export type ArcPreview = {
    /** In Arc's order. */
    spaces: ArcSpace[];
    /** Arc's top favourites, every profile, each page once. */
    favourites: number;
    totals: { spaces: number; pins: number; folders: number };
    /** "2026-12-22": the day Arc for Mac stops working. */
    stopsOn: string;
    /**
     * Arc came across before (phase 2, P1): setup shows the receipt
     * instead of the Import button.
     */
    imported: boolean;
    /** API 2: Arc's profiles, the default first. */
    profiles?: ArcProfile[];
    /** API 2: the Helm profile everything goes into, by its name. */
    destination?: string;
    /** API 2: what comes across: "spaces", "pinnedTabs", "folders", "favourites". */
    copies?: string[];
    /** API 2: what stays in Arc: "history", "passwords", "signIns", "openTabs". */
    leaves?: string[];
    /** API 2: what this window already has from an earlier import. */
    alreadyHere?: { spaces: number; favourites: number };
};

export type ArcImportCounts = {
    /** What's in Helm from Arc now, including anything already here. */
    spaces: number;
    pins: number;
    folders: number;
    favourites: number;
    /** API 2: what this import added, and what it found already here. */
    added?: { spaces: number; favourites: number };
    alreadyHere?: { spaces: number; favourites: number };
};
export type ArcImportResult = ArcImportCounts | { error: string };

export type SignInSource = {
    /** Opaque; pass it back to helmImportSignIns. */
    id: string;
    /** "Chrome", "Arc", "Firefox", … */
    browser: string;
    /** The profile's display name. */
    profile: string;
    /** macOS asks once for the browser's Keychain key. */
    asksPassword: boolean;
};

export type SignInError = "denied" | "unreadable" | "unsupported";
export type SignInImportResult =
    /** imported and skipped count cookies; sites counts the sites they belong to. */
    | { imported: number; skipped: number; sites?: number }
    | { error: SignInError };

/** null when Arc isn't installed or its sidebar can't be read. */
export const helmGetArcPreview = () => send<ArcPreview | null>("helmGetArcPreview");
export const helmImportArc = () => send<ArcImportResult>("helmImportArc");
export const helmGetSignInSources = () => send<SignInSource[]>("helmGetSignInSources");
export const helmImportSignIns = (id: string) =>
    send<SignInImportResult>("helmImportSignIns", id);

// ---- Prefs Settings shows ---------------------------------------------

// Version 3 adds helmReadPrefs, so setup can show a switch Settings also has
// (search.suggest_enabled) and write it with Settings' own allowlist.
export const hasSettingsPrefs = () => getInteger("helmSetupApi") >= 3;
/** {name: value} for each name Settings allows; others are left out. */
export const helmReadPrefs = (names: string[]) =>
    send<Record<string, unknown>>("helmReadPrefs", names);
export const helmApplyPrefs = (prefs: Record<string, unknown>) =>
    send<{ applied: number; rejected: string[] }>("helmApplyPreset", prefs);

// Pick your look writes its prefs with setPref (prefs.ts); since the
// owner's rework it sends no helmApplyPreset. Your AI (helmGetAIStatus,
// helmConnectAI) and the bangs demo (helmResolveBang) left first run with the
// launch review: AI apps connect from Settings > System.
