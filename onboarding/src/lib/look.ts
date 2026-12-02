// Pick your look: which "Work like…" preset is chosen, and applying it.
// Applying happens on pick, as before track 9. The card setup preselects
// (the one matching the import) is applied when the user moves on with it,
// so nothing changes until they choose (track 6, G10).

import { get, writable } from "svelte/store";
import * as cr from "./cr";
import { hasSetupApi, helmApplyPreset, preferences, type PresetApplyResult } from "./browser";
import { PRESETS, type Preset } from "./presets";
import { summary, suggestedPreset } from "./onboarding-flow";
import { progress, saved } from "./progress";

type PresetId = Preset["id"];

// P1: a preset applied before a restart stays applied and chosen.
const savedPreset = PRESETS.find(p => p.id === saved.preset)?.id ?? null;

/** The card shown as chosen. */
export const chosenPreset = writable<PresetId | null>(savedPreset);
/** The preset whose values the browser has. */
export const appliedPreset = writable<PresetId | null>(savedPreset);
/** What the last apply did, for the step's status line. */
export const applyResult = writable<
    | { state: "idle" }
    | { state: "applying"; id: PresetId }
    | { state: "done"; id: PresetId; result: PresetApplyResult }
    | { state: "failed"; id: PresetId }
>({ state: "idle" });

let userPicked = savedPreset !== null;

/** Preselect the card that matches the import, until the user picks one. */
export const preselectPreset = () => {
    if (!userPicked) chosenPreset.set(get(suggestedPreset));
};

const HELIUM_PREFIX = "helium.";

// Without helmApplyPreset, setPref is all there is: it takes only helium.*
// prefs, named without the prefix (CONTRACT.md, "How pref names work").
const applyWithSetPref = async (values: Record<string, unknown>): Promise<PresetApplyResult> => {
    const others = Object.keys(values).filter(k => !k.startsWith(HELIUM_PREFIX));
    const ours = Object.entries(values).filter(([k]) => k.startsWith(HELIUM_PREFIX));
    const results = await Promise.allSettled(ours.map(([k, v]) =>
        cr.sendWithPromise("setPref", k.slice(HELIUM_PREFIX.length), v)));
    const failed = results.flatMap((r, i) => r.status === "rejected" ? [ours[i][0]] : []);
    return { applied: ours.length - failed.length, rejected: [...others, ...failed] };
};

let applying = Promise.resolve();

const apply = (id: PresetId) => {
    const preset = PRESETS.find(p => p.id === id);
    if (!preset) return applying;
    applying = applying.then(async () => {
        applyResult.set({ state: "applying", id });
        try {
            const result = hasSetupApi()
                ? await helmApplyPreset(preset.values)
                : await applyWithSetPref(preset.values);
            if (result.rejected.length) {
                console.warn(`helm: preset ${id} left out`, result.rejected);
            }
            appliedPreset.set(id);
            summary.update(s => ({ ...s, preset: id }));
            progress.update(p => ({ ...p, preset: id }));
            applyResult.set({ state: "done", id, result });
        } catch (err) {
            console.warn(`helm: could not apply preset ${id}`, err);
            applyResult.set({ state: "failed", id });
        }
    });
    return applying;
};

// Arrow keys can run through the cards quickly; apply only where they stop.
let timer: ReturnType<typeof setTimeout> | undefined;

/** The user picked a card: show it chosen and apply it. */
export const pickPreset = (id: PresetId) => {
    userPicked = true;
    chosenPreset.set(id);
    clearTimeout(timer);
    timer = setTimeout(() => {
        if (get(appliedPreset) !== id) apply(id);
    }, 160);
};

/** Moving on with the chosen card confirms it. */
export const confirmPreset = async () => {
    clearTimeout(timer);
    const id = get(chosenPreset);
    if (id && get(appliedPreset) !== id) {
        userPicked = true;
        await apply(id);
    }
    await applying;
};

/**
 * The new tab look a preset leads to, for "Preview new tab" (P2): its own
 * new tab settings on top of the current ones, as Settings merges them, or
 * the current ones when it has none.
 */
export const newTabLookFor = (id: PresetId | null) => {
    const current = (get(preferences)["helm.ntp.settings"] ?? {}) as Record<string, unknown>;
    const own = PRESETS.find(p => p.id === id)?.values["helium.helm.ntp.settings"];
    return own && typeof own === "object" ? { ...current, ...own } : current;
};
