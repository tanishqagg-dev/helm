// The real Paper Boat (brand/mascot-svg), behind the onboarding's
// MascotController interface. States are prebuilt element trees (see
// util/vendor-mascot.mts) so nothing is parsed from strings at runtime.

import "./vendor/mascot.js";
import states from "./vendor/states.json";
import type { MascotAction, MascotController, MascotOptions, MascotState } from "./types";

type Tree = [string, Record<string, string> | 0, ...(Tree | string)[]];

type HelmMascotInstance = {
    state: string | null;
    svg: SVGSVGElement | null;
    follow: boolean;
    set(name: string, opts?: { instant?: boolean; replay?: boolean }): Promise<void>;
    play(name: string, opts?: { then?: string; hold?: number }): Promise<void>;
    lookAt(x: number, y: number): void;
    blink(): void;
    destroy(): void;
};

declare global {
    var HelmMascot: { mount(el: HTMLElement, opts: object): HelmMascotInstance } | undefined;
    var HelmMascotStates: Record<string, unknown> | undefined;
    var HelmMascotBuild: ((tree: Tree) => SVGSVGElement) | undefined;
}

const NS = "http://www.w3.org/2000/svg";
let uid = 0;

/** Build an SVG from a tree, giving its ids a per-instance suffix. */
const build = (tree: Tree): SVGSVGElement => {
    const tag = `--hb${++uid}`;
    const fixRefs = (v: string) => v
        .replace(/url\(#([^)]+)\)/g, `url(#$1${tag})`)
        .replace(/^#(.+)$/, `#$1${tag}`);
    const make = (t: Tree): Element => {
        const [name, attrs, ...children] = t;
        const el = document.createElementNS(NS, name);
        if (attrs) {
            for (const [k, v] of Object.entries(attrs)) {
                if (k === "id" || k === "aria-labelledby") el.setAttribute(k, v + tag);
                else if (k === "href") el.setAttribute(k, fixRefs(v));
                else el.setAttribute(k, v.includes("url(#") ? fixRefs(v) : v);
            }
        }
        for (const c of children) {
            if (typeof c === "string") {
                el.appendChild(document.createTextNode(
                    name === "style" ? c.replace(/url\(#([^)]+)\)/g, `url(#$1${tag})`) : c,
                ));
            } else {
                el.appendChild(make(c));
            }
        }
        return el;
    };
    return make(tree) as SVGSVGElement;
};

globalThis.HelmMascotStates = states as Record<string, unknown>;
globalThis.HelmMascotBuild = build;

// The onboarding's state names -> the art's state names.
const ART: Record<MascotState, string> = {
    happy: "idle",
    working: "working",
    thinking: "thinking",
    sleeping: "idle",
    error: "error",
    listening: "listening",
    surprised: "idle",
    shy: "shy",
    love: "hello",
    sailing: "sailing",
    still: "still",
    carrying: "downloading",
};

/**
 * WebUI CSP could forbid inline <style>, which the state art needs. Check
 * once; if styles don't apply, the caller falls back to the placeholder.
 */
export const realMascotUsable = (() => {
    let result: boolean | undefined;
    return () => {
        if (result !== undefined) return result;
        if (!globalThis.HelmMascot) return (result = false);
        const probe = document.createElement("div");
        probe.className = "helm-csp-probe";
        const style = document.createElement("style");
        style.textContent = ".helm-csp-probe{width:3px;position:absolute}";
        document.head.appendChild(style);
        document.body.appendChild(probe);
        result = probe.getBoundingClientRect().width === 3;
        probe.remove();
        style.remove();
        return result;
    };
})();

export const createRealMascot = (host: HTMLElement, opts: MascotOptions = {}): MascotController => {
    // Our own wrapper takes hops and nods, so they never fight the art's
    // transforms or the host's position.
    const wrap = document.createElement("div");
    wrap.style.cssText = "position:absolute;inset:0;transform-origin:50% 76%";
    const mount = document.createElement("div");
    mount.style.cssText = "width:100%;height:100%;aspect-ratio:auto";
    wrap.appendChild(mount);
    host.appendChild(wrap);

    let mood: MascotState = opts.state ?? "happy";
    let reduced = !!opts.reducedMotion;
    let moodTimer = 0;
    const boat = globalThis.HelmMascot!.mount(mount, {
        state: ART[mood],
        follow: opts.followCursor ?? true,
        blink: true,
    });

    const setArt = (s: MascotState, instant = false) =>
        boat.set(ART[s] ?? "idle", { instant }).catch(() => {});

    const moveWrap = (frames: Keyframe[], duration: number) => reduced
        ? Promise.resolve()
        : wrap.animate(frames, { duration, easing: "cubic-bezier(.34,1.4,.64,1)" }).finished.then(() => {}, () => {});

    // A short visit to another state, then back to the current mood.
    const visit = (art: string, ms: number) => {
        clearTimeout(moodTimer);
        const p = boat.set(art).catch(() => {});
        moodTimer = window.setTimeout(() => setArt(mood), ms);
        return p;
    };

    return {
        el: mount,
        get state() { return mood; },
        setState(next: MascotState, o?: { instant?: boolean }) {
            mood = next;
            clearTimeout(moodTimer);
            return setArt(next, !!o?.instant);
        },
        async play(action: MascotAction) {
            switch (action) {
            case "hop":
                await moveWrap([
                    { transform: "none" },
                    { transform: "translateY(-14%) scale(0.96, 1.05)", offset: 0.4 },
                    { transform: "translateY(0) scale(1.05, 0.94)", offset: 0.75 },
                    { transform: "none" },
                ], 520);
                break;
            case "nod":
                await moveWrap([
                    { transform: "none" },
                    { transform: "rotate(-8deg)", offset: 0.3 },
                    { transform: "rotate(5deg)", offset: 0.65 },
                    { transform: "none" },
                ], 600);
                break;
            case "hello":
                await visit("hello", 3800);
                break;
            case "celebrate":
                await visit("celebrate", 3200);
                break;
            case "overboard":
                // The finale uses playOverboardStory() in its own big host.
                break;
            }
        },
        lookAt(x: number, y: number) {
            boat.lookAt(x, y);
        },
        followCursor(on: boolean) {
            boat.follow = on;
        },
        setReducedMotion(on: boolean) {
            reduced = on;
        },
        reset() {},
        destroy() {
            clearTimeout(moodTimer);
            boat.destroy();
            wrap.remove();
        },
    };
};

/**
 * Plays the Overboard story (the boat sails off a plank, flips, splashes and
 * floats capsized, then becomes the Overboard logo) in `host`.
 * `rate` speeds it up, `cutAt` stops early (a fraction of the story) and
 * `onSplash` fires when the boat hits the water. Resolves with the story's
 * boat element still on screen, so the caller can swap it out seamlessly;
 * call `done()` to remove it.
 */
export const playOverboardStory = async (
    host: HTMLElement,
    { rate = 1, cutAt = 1, onSplash }: { rate?: number; cutAt?: number; onSplash?: () => void } = {},
) => {
    const boat = globalThis.HelmMascot!.mount(host, { follow: false, blink: false });
    await boat.set("overboard", { instant: true });
    const svg = boat.svg;
    const dur = parseFloat(svg?.getAttribute("data-dur") ?? "6.4");
    const anims = svg?.getAnimations({ subtree: true }) ?? [];
    anims.forEach(a => {
        a.playbackRate = rate;
    });
    // The hull meets the water at 43% of the story.
    const splash = window.setTimeout(() => onSplash?.(), (dur * 0.43 * 1000) / rate);
    // Wait on the story's own motion track so the cut is exact. (A finished
    // animation's clock stops at its end, so it has to be the long one.)
    const target = dur * cutAt * 1000;
    const clock = anims.find(a => (a as CSSAnimation).animationName === "overboard-mv");
    const started = performance.now();
    await new Promise<void>(resolve => {
        const tick = () => {
            const t = clock
                ? Number(clock.currentTime ?? 0)
                : (performance.now() - started) * rate;
            if (t >= target || performance.now() - started > (dur * 1000) / rate + 500) resolve();
            else requestAnimationFrame(tick);
        };
        tick();
    });
    clearTimeout(splash);
    // Freeze on this frame so the swap lines up.
    anims.forEach(a => a.pause());
    return {
        boatRect: () => svg?.querySelector(".fig-boat")?.getBoundingClientRect(),
        done: () => boat.destroy(),
    };
};
