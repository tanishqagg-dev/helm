// The stage: one place that owns the glow, the mascot and the step-change
// choreography, so pages only have to say what happened ("the user picked a
// browser to import") and the stage decides how the world reacts.

import { readable, writable, get } from "svelte/store";
import type { GlowEngine, GlowTheme } from "./glow/engine";
import type { MascotAction, MascotController, MascotState } from "./mascot";
import type { flow } from "./onboarding-flow";

export type Page = typeof flow[number];
export type Direction = 1 | -1;

const motionQuery = typeof matchMedia === "function"
    ? matchMedia("(prefers-reduced-motion: reduce)")
    : undefined;

export const reducedMotion = readable(!!motionQuery?.matches, set => {
    const onChange = () => set(!!motionQuery?.matches);
    motionQuery?.addEventListener("change", onChange);
    return () => motionQuery?.removeEventListener("change", onChange);
});

/** launch: cinematic intro playing; arriving: steps animate in; done. */
export const introPhase = writable<"launch" | "arriving" | "done">("launch");

/** True while a step change is mid-flight. */
export const transitioning = writable(false);

// Each step moves the camera over the brand glow: same colours, different
// part of the field in front, so every step recolours without leaving the
// palette.
export const THEMES: Record<Page, GlowTheme> = {
    Welcome: { rot: 0, zoom: 1, ox: 0, oy: 0, hue: 0, sat: 1, gain: 1 },
    HeliumServices: { rot: 0.4, zoom: 1.2, ox: 0.08, oy: -0.06, hue: 0, sat: 0.95, gain: 0.95 },
    DataImport: { rot: -0.3, zoom: 1.25, ox: -0.13, oy: 0.1, hue: 0, sat: 1, gain: 1 },
    DefaultBrowser: { rot: 0.85, zoom: 1.15, ox: 0.06, oy: 0.12, hue: 0, sat: 1, gain: 1 },
    SearchEngine: { rot: -0.55, zoom: 1.25, ox: 0.15, oy: -0.12, hue: 0, sat: 1, gain: 1 },
    PasswordManager: { rot: 2.3, zoom: 1.1, ox: 0, oy: 0.02, hue: 0, sat: 0.92, gain: 0.88 },
    ConnectAI: { rot: 3.1, zoom: 1.2, ox: 0.02, oy: -0.02, hue: -0.1, sat: 1.05, gain: 1.05 },
    HelmFeatures: { rot: -1.15, zoom: 1.2, ox: -0.06, oy: 0.08, hue: 0.06, sat: 1, gain: 1 },
    HelmLook: { rot: 1.55, zoom: 1.05, ox: 0, oy: 0, hue: 0, sat: 1, gain: 1 },
    Finish: { rot: 0, zoom: 1, ox: 0, oy: 0, hue: 0, sat: 1.05, gain: 1.08 },
};

// What the boat does when a step opens.
const STEP_MOOD: Record<Page, MascotState> = {
    Welcome: "happy",
    HeliumServices: "listening",
    DataImport: "happy",
    DefaultBrowser: "listening",
    SearchEngine: "thinking",
    PasswordManager: "shy",
    ConnectAI: "working",
    HelmFeatures: "happy",
    HelmLook: "happy",
    Finish: "happy",
};

type SailCross = (dir: Direction) => Promise<void>;
type Voyage = {
    sailTo(page: Page, dir: Direction, duration: number): Promise<void>;
    overboard(): Promise<void>;
    dock(duration?: number): Promise<void>;
};
type Arrival = (duration: number) => Promise<void>;

let engine: GlowEngine | null = null;
let mascot: MascotController | null = null;
let sailCross: SailCross | null = null;
let voyage: Voyage | null = null;
let arrival: Arrival | null = null;

export const registerGlow = (e: GlowEngine | null) => { engine = e; };
export const registerMascot = (m: MascotController | null) => { mascot = m; };
export const registerSailCross = (fn: SailCross | null) => { sailCross = fn; };
export const registerVoyage = (v: Voyage | null) => { voyage = v; };
export const registerArrival = (a: Arrival | null) => { arrival = a; };
export const glow = () => engine;
export const boat = () => mascot;

/** The glow parts around the element marked data-scrim on the given page. */
export const updateScrim = (page: Page) => {
    if (!engine) return;
    const root = document.querySelector<HTMLElement>(`[data-page="${page}"]`);
    const target = root?.querySelector<HTMLElement>("[data-scrim]") ?? root;
    if (!target) return;
    const r = target.getBoundingClientRect();
    const pad = 36;
    const strength = Number(target.dataset.scrimStrength ?? 0.62);
    engine.setScrim({
        x: r.left - pad,
        y: Math.max(0, r.top - pad),
        w: r.width + pad * 2,
        h: Math.min(r.height + pad * 2, innerHeight - Math.max(0, r.top - pad)),
    }, strength);
};

/**
 * Move from one step to the next: the h-sail crosses along the waterline,
 * the water surges and recolours in its wake, and the boat sails to the new
 * mark on the waterline.
 */
export const changeStep = async (from: Page, to: Page, dir: Direction) => {
    const reduced = get(reducedMotion);
    transitioning.set(true);
    engine?.setTheme(THEMES[to], reduced ? 0.6 : 1.5);
    if (!reduced) {
        engine?.surge(1);
    }
    mascot?.setState(STEP_MOOD[to]);

    const duration = reduced ? 0 : 1.05;
    await Promise.all([
        reduced || !sailCross ? Promise.resolve() : sailCross(dir),
        voyage?.sailTo(to, dir, duration) ?? Promise.resolve(),
    ]);
    transitioning.set(false);
    requestAnimationFrame(() => updateScrim(to));
};

export type Reaction =
    | "import-start"
    | "import-pick"
    | "import-done"
    | "import-failed"
    | "default-yes"
    | "default-no"
    | "search-pick"
    | "password-install"
    | "ai-pick"
    | "ai-none"
    | "feature-on"
    | "feature-off"
    | "look-change"
    | "services-off"
    | "services-on";

/** Pages report what happened; the boat (silently) reacts. */
export const react = (what: Reaction, at?: { x: number; y: number }) => {
    if (!mascot) return;
    if (at) {
        mascot.lookAt(at.x, at.y);
        ripple(at.x, at.y);
    }
    const play = (a: MascotAction) => void mascot!.play(a);
    switch (what) {
    case "import-pick":
    case "search-pick":
    case "feature-on":
    case "look-change":
    case "services-on":
        play("hop");
        break;
    case "import-start":
        mascot.setState("carrying");
        break;
    case "import-done":
    case "default-yes":
    case "password-install":
        mascot.setState("happy").then(() => play("celebrate"));
        break;
    case "import-failed":
        mascot.setState("error");
        setTimeout(() => mascot?.setState("happy"), 2400);
        break;
    case "default-no":
    case "feature-off":
    case "services-off":
        mascot.setState("shy");
        setTimeout(() => mascot?.setState(STEP_MOOD[currentStep] ?? "happy"), 1600);
        break;
    case "ai-pick":
        mascot.setState("working").then(() => play("hop"));
        break;
    case "ai-none":
        mascot.setState("happy").then(() => play("nod"));
        break;
    }
};

/** Where an interaction happened: the pointer, or the element for keys. */
export const pointOf = (e: Event) => {
    const m = e as MouseEvent;
    if (m.clientX || m.clientY) return { x: m.clientX, y: m.clientY };
    const r = (e.currentTarget as Element | null)?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined;
};

/** A ring of water pushed outward from a point, like a dropped pebble. */
export const ripple = (x: number, y: number, power = 1100) => {
    if (!engine || get(reducedMotion)) return;
    for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        engine.burst(x + Math.cos(a) * 22, y + Math.sin(a) * 22,
            Math.cos(a) * power, -Math.sin(a) * power, 34);
    }
};

let currentStep: Page = "Welcome";
export const setCurrentStep = (p: Page) => { currentStep = p; };

export const overboard = () => voyage?.overboard() ?? Promise.resolve();

/** True once the user has left setup and the page is becoming the new tab. */
export const handingOff = writable(false);

/**
 * Leave setup for the app. The steps clear away, the boat goes overboard
 * (optional), and the page settles into an exact copy of the new tab page's
 * first frame, so switching to the real one is invisible. Then the browser
 * either navigates, or (immersive first run) reveals its own chrome around
 * the page. Any key or click skips ahead.
 */
export const handoff = async ({
    story,
    ready,
    navigate,
}: {
    story: boolean;
    /** Work that must finish before the page goes away (saving prefs). */
    ready?: Promise<unknown>;
    navigate: () => void;
}) => {
    const reduced = get(reducedMotion);
    handingOff.set(true);
    engine?.setScrim(engine.scrim.rect, 0);

    let skip = () => {};
    const skipped = new Promise<void>(r => (skip = r));
    const arm = setTimeout(() => {
        addEventListener("keydown", skip);
        addEventListener("pointerdown", skip);
    }, 300);

    const sequence = (async () => {
        if (story && !reduced) {
            await voyage?.overboard();
        }
        await Promise.all([
            voyage?.dock(reduced ? 0 : 1.25),
            arrival?.(reduced ? 0.35 : 1.3),
        ]);
        await new Promise(r => setTimeout(r, reduced ? 100 : 350));
    })();

    await Promise.race([sequence, skipped]);
    clearTimeout(arm);
    removeEventListener("keydown", skip);
    removeEventListener("pointerdown", skip);
    await ready;
    navigate();
};

// Dev-only handle for poking at the stage from the console.
if (import.meta.env.DEV) {
    Object.assign(globalThis, {
        __helm: { glow: () => engine, boat: () => mascot, introPhase, changeStep, ripple },
    });
}
