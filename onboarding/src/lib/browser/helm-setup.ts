// Track 9's browser messages (CONTRACT.md, "Track 9 (2026-12-02): new
// messages"). The browser registers them together and advertises them with
// the load-time integer helmSetupApi. An unregistered chrome.send is a hard
// error in current Chromium, so every wrapper here refuses to send unless the
// browser said it can answer, and every caller has a fallback.

import * as cr from "../cr";
import { getBoolean, getInteger } from "../strings";

/** True when the browser handles every message in this file. */
export const hasSetupApi = () => getInteger("helmSetupApi") >= 1;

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
    /** Pinned tabs, folders included. */
    pins: number;
    folders: number;
    /** Up to 4 titles, in Arc's order. */
    firstPins: string[];
};

export type ArcPreview = {
    /** In Arc's order. */
    spaces: ArcSpace[];
    /** Arc's top favourites, every profile. */
    favourites: number;
    totals: { spaces: number; pins: number; folders: number };
    /** "2026-12-22": the day Arc for Mac stops working. */
    stopsOn: string;
    /**
     * Arc already came across (phase 2, P1). The browser refuses a second
     * import; setup shows the receipt instead of the Import button.
     */
    imported: boolean;
};

export type ArcImportCounts = {
    spaces: number;
    pins: number;
    folders: number;
    favourites: number;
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

// ---- Pick your look -----------------------------------------------------

export type PresetApplyResult = { applied: number; rejected: string[] };

/** Full pref names, as in Settings' BUILTIN_PRESETS. */
export const helmApplyPreset = (values: Record<string, unknown>) =>
    send<PresetApplyResult>("helmApplyPreset", values);

// ---- Your AI ------------------------------------------------------------

export type AIAppId = "claude-code" | "codex" | "claude-desktop" | "cursor";

export type AIApp = {
    id: AIAppId;
    /** "Claude Code", … */
    name: string;
    installed: boolean;
    /** Helm's MCP entry is in the app's settings. */
    connected: boolean;
};

export type AIStatus = {
    hitch: { installed: boolean; running: boolean };
    mcp: { available: boolean; reason: "" | "no-node" | "no-server" };
    apps: AIApp[];
};

export type AIFailure = { id: string; error: string };
export type AIConnectResult = { connected: string[]; failed: AIFailure[] };
export type AIDisconnectResult = { disconnected: string[]; failed: AIFailure[] };

export const helmGetAIStatus = () => send<AIStatus>("helmGetAIStatus");
export const helmConnectAI = (ids: string[]) => send<AIConnectResult>("helmConnectAI", ids);
export const helmDisconnectAI = (ids: string[]) =>
    send<AIDisconnectResult>("helmDisconnectAI", ids);

// ---- Tricks -------------------------------------------------------------

export type BangResolution = {
    bang: string;
    name: string;
    query: string;
    host: string;
};

/** What the address bar would do with `text`. Never navigates. */
export const helmResolveBang = (text: string) =>
    send<BangResolution | null>("helmResolveBang", text);
