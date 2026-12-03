// The stage: one place that owns the glow and the step-change choreography,
// so pages only have to say what happened ("the user picked a browser to
// import") and the stage decides how the world reacts. Since track 9 (F6, the
// owner's call) the Paper Boat no longer rides a progress line on the steps.

import { readable, writable, get } from "svelte/store";
import type { GlowEngine, GlowTheme } from "./glow/engine";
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

/** True while a step change is mid-flight. */
export const transitioning = writable(false);

// Each step moves the camera over the brand glow: same colours, different
// part of the field in front, so every step recolours without leaving the
// palette.
export const THEMES: Record<Page, GlowTheme> = {
    Welcome: { rot: 0, zoom: 1, ox: 0, oy: 0, hue: 0, sat: 1, gain: 1 },
    DataImport: { rot: -0.3, zoom: 1.25, ox: -0.13, oy: 0.1, hue: 0, sat: 1, gain: 1 },
    HelmLook: { rot: 1.55, zoom: 1.05, ox: 0, oy: 0, hue: 0, sat: 1, gain: 1 },
    ConnectAI: { rot: 3.1, zoom: 1.2, ox: 0.02, oy: -0.02, hue: -0.1, sat: 1.05, gain: 1.05 },
    HelmFeatures: { rot: -1.15, zoom: 1.2, ox: -0.06, oy: 0.08, hue: 0.06, sat: 1, gain: 1 },
    DefaultBrowser: { rot: 0.85, zoom: 1.15, ox: 0.06, oy: 0.12, hue: 0, sat: 1, gain: 1 },
    SearchEngine: { rot: 2.3, zoom: 1.18, ox: -0.04, oy: 0.1, hue: 0.04, sat: 1, gain: 1 },
    Finish: { rot: 0, zoom: 1, ox: 0, oy: 0, hue: 0, sat: 1.05, gain: 1.08 },
};

type SailCross = (dir: Direction) => Promise<void>;

let engine: GlowEngine | null = null;
let sailCross: SailCross | null = null;

export const registerGlow = (e: GlowEngine | null) => { engine = e; };
export const registerSailCross = (fn: SailCross | null) => { sailCross = fn; };
export const glow = () => engine;

/** An element's box in the viewport, ignoring transforms and translate. */
const layoutRect = (el: HTMLElement) => {
    let x = 0, y = 0;
    for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null) {
        x += node.offsetLeft;
        y += node.offsetTop;
    }
    return { left: x, top: y, width: el.offsetWidth, height: el.offsetHeight };
};

/** The glow parts around the element marked data-scrim on the given page. */
export const updateScrim = (page: Page) => {
    if (!engine) return;
    const root = document.querySelector<HTMLElement>(`[data-page="${page}"]`);
    const target = root?.querySelector<HTMLElement>("[data-scrim]") ?? root;
    if (!target) return;
    // The card's place in the layout, not where its entrance has it this
    // frame: the scrim moves to the new step while the card drifts in.
    const r = layoutRect(target);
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
 * Move from one step to the next: the h-sail crosses above the footer, and
 * the water surges and recolours in its wake.
 */
export const changeStep = async (from: Page, to: Page, dir: Direction) => {
    const reduced = get(reducedMotion);
    transitioning.set(true);
    engine?.setTheme(THEMES[to], reduced ? 0.6 : 1.5);
    if (!reduced) {
        engine?.surge(1);
    }
    // The scrim (the darker water under each card) moves to the new step as
    // the sail sets off, so the glass is over dimmed water by the time its
    // text is sharp, not a beat later.
    requestAnimationFrame(() => updateScrim(to));
    if (!reduced && sailCross) {
        await sailCross(dir);
    }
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
    | "ai-pick"
    | "ai-none"
    | "look-change"
    | "services-off"
    | "services-on";

/** Pages report what happened; the water answers where it happened. */
export const react = (_what: Reaction, at?: { x: number; y: number }) => {
    if (at) ripple(at.x, at.y);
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

// Dev-only handle for poking at the stage from the console.
if (import.meta.env.DEV) {
    Object.assign(globalThis, {
        __helm: { glow: () => engine, changeStep, ripple },
    });
}
