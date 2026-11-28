// Placeholder Paper Boat, used until brand/mascot-svg/mascot.js lands.
//
// Same idea as the real rig: the boat is a fixed set of flat paper facets,
// and every pose uses the same number of points per facet, so changing state
// refolds the paper instead of swapping drawings. Flat vector only.

import type { MascotAction, MascotController, MascotOptions, MascotState } from "./types";

const PAPER = "#F7F5F0";
const FOLD = "#DCD7CC";
const DEEP = "#B9B3A6";
const INK = "#0A0A0C";
const NS = "http://www.w3.org/2000/svg";

type Pt = [number, number];
type Facet = [Pt, Pt, Pt, Pt];
type Eye = { x: number; y: number; rx: number; top: number; bot: number; tilt: number };
type Pose = {
    facets: [Facet, Facet, Facet, Facet, Facet];
    tones: [string, string, string, string, string];
    eyes: [Eye, Eye];
};

const eye = (x: number, y: number, rx = 5.4, ry = 9, bot = ry, tilt = 0): Eye => ({
    x, y, rx, top: ry, bot, tilt,
});

// Facet order (draw order): back, sail left, sail right, hull, lip.
const BOAT: Pose = {
    facets: [
        [[22, 86], [100, 70], [178, 80], [100, 84]],
        [[62, 92], [104, 22], [103, 94], [103, 94]],
        [[104, 22], [144, 90], [103, 94], [103, 94]],
        [[20, 84], [180, 78], [150, 128], [52, 130]],
        [[20, 84], [180, 78], [178, 83], [24, 89]],
    ],
    tones: [DEEP, PAPER, FOLD, PAPER, FOLD],
    eyes: [eye(98, 107), eye(121, 105.5)],
};

const PLANE: Pose = {
    facets: [
        [[24, 70], [122, 42], [188, 66], [112, 62]],
        [[66, 92], [188, 66], [114, 118], [114, 118]],
        [[188, 66], [152, 96], [114, 118], [114, 118]],
        [[16, 74], [188, 66], [112, 104], [62, 98]],
        [[16, 74], [188, 66], [186, 69], [20, 78]],
    ],
    tones: [DEEP, FOLD, DEEP, PAPER, FOLD],
    eyes: [eye(122, 82, 5.2, 4.6, 8.6, 0), eye(142, 80, 5.2, 4.6, 8.6, 0)],
};

const SHEET: Pose = {
    facets: [
        [[30, 124], [150, 114], [176, 128], [54, 138]],
        [[150, 114], [165, 121], [143, 123], [143, 123]],
        [[150, 115], [151, 115], [150, 116], [150, 116]],
        [[28, 123], [150, 113], [176, 128], [54, 139]],
        [[54, 139], [176, 128], [176, 131], [54, 142]],
    ],
    tones: [DEEP, FOLD, FOLD, PAPER, FOLD],
    eyes: [eye(92, 127, 5.4, -1.2, 3.2), eye(114, 125.5, 5.4, -1.2, 3.2)],
};

const jitter = (p: Pose, seed: number): Pose => ({
    ...p,
    facets: p.facets.map((f, i) => f.map(([x, y], j) => [
        x + Math.sin(seed + i * 3.1 + j * 1.7) * 5,
        y + Math.cos(seed + i * 2.3 + j * 2.9) * 5,
    ])) as Pose["facets"],
    tones: [DEEP, FOLD, DEEP, FOLD, DEEP],
});

const POSES: Record<string, Pose> = {
    happy: BOAT,
    sailing: BOAT,
    still: BOAT,
    carrying: BOAT,
    listening: BOAT,
    love: BOAT,
    shy: BOAT,
    surprised: BOAT,
    thinking: BOAT,
    working: PLANE,
    sleeping: SHEET,
    error: jitter(BOAT, 1.3),
};

// Eye shapes per state, as overrides on top of the pose's eyes.
const happyEyes = (e: Eye): Eye => ({ ...e, top: e.top * 1.0, bot: -e.top * 0.55 });
const EYES: Record<string, (e: Eye, i: number) => Eye> = {
    happy: e => e,
    sailing: e => e,
    still: e => e,
    carrying: e => e,
    love: e => happyEyes(e),
    listening: e => ({ ...e, top: e.top * 1.1, bot: e.bot * 1.1 }),
    surprised: e => ({ ...e, rx: e.rx * 1.2, top: e.top * 1.25, bot: e.bot * 1.25 }),
    shy: e => ({ ...e, y: e.y + 3, top: e.top * 0.55 }),
    thinking: (e, i) => ({ ...e, top: e.top * (i ? 0.9 : 0.75) }),
    error: (e, i) => ({ ...e, top: e.top * 0.8, tilt: i ? -0.35 : 0.35 }),
    working: e => e,
    sleeping: e => e,
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease3 = (t: number) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const outBack = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a: string, b: string, t: number) => {
    const A = hex(a), B = hex(b);
    return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(",")})`;
};

const eyePath = (e: Eye, look: Pt) => {
    const x = e.x + look[0], y = e.y + look[1];
    const k = 1.33;
    const t = e.top * k, b = e.bot * k, r = e.rx;
    const c = Math.cos(e.tilt), s = Math.sin(e.tilt);
    const P = (dx: number, dy: number) => {
        const rx = dx * c - dy * s, ry = dx * s + dy * c;
        return `${(x + rx).toFixed(2)} ${(y + ry).toFixed(2)}`;
    };
    return `M${P(-r, 0)}C${P(-r, -t)} ${P(r, -t)} ${P(r, 0)}C${P(r, b)} ${P(-r, b)} ${P(-r, 0)}Z`;
};

export const createPlaceholderMascot = (
    host: HTMLElement,
    opts: MascotOptions = {},
): MascotController => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 200 160");
    svg.setAttribute("aria-hidden", "true");
    svg.style.overflow = "visible";
    svg.style.width = "100%";
    svg.style.height = "100%";
    svg.style.display = "block";

    const body = document.createElementNS(NS, "g");
    const facetEls = Array.from({ length: 5 }, () => {
        const p = document.createElementNS(NS, "path");
        p.setAttribute("stroke-linejoin", "round");
        p.setAttribute("stroke-width", "2.4");
        body.appendChild(p);
        return p;
    });
    const face = document.createElementNS(NS, "g");
    const eyeEls = [0, 1].map(() => {
        const p = document.createElementNS(NS, "path");
        p.setAttribute("fill", INK);
        face.appendChild(p);
        return p;
    });
    body.appendChild(face);
    svg.appendChild(body);
    host.appendChild(svg);

    let reduced = !!opts.reducedMotion;
    let state: MascotState = (opts.state as MascotState) ?? "happy";
    let from: Pose = POSES[state] ?? BOAT;
    let to: Pose = from;
    let fromEyes = from.eyes.map((e, i) => (EYES[state] ?? EYES.happy)(e, i));
    let toEyes = fromEyes;
    let morphT = 1;
    let morphStart = 0;
    const MORPH = 0.62;

    // Body transform, layered: action (one-shots) on top of idle bob.
    const act = { x: 0, y: 0, rot: 0, sx: 1, sy: 1, flip: 0 };
    let look: Pt = [0, 0];
    let lookTarget: Pt = [0, 0];
    let blinkUntil = 0;
    let nextBlink = performance.now() + 1800;
    let raf = 0;
    let t0 = performance.now();
    let lastFrame = t0;
    let destroyed = false;
    let follow = opts.followCursor ?? true;

    const current = (): Pose => {
        if (morphT >= 1) return to;
        const k = outBack(morphT);
        return {
            facets: to.facets.map((f, i) => f.map((p, j) => [
                lerp(from.facets[i][j][0], p[0], k),
                lerp(from.facets[i][j][1], p[1], k),
            ])) as Pose["facets"],
            tones: to.tones.map((t, i) => mixHex(from.tones[i], t, Math.min(1, morphT * 1.6))) as Pose["tones"],
            eyes: to.eyes,
        };
    };

    const currentEyes = (): Eye[] => {
        const k = morphT >= 1 ? 1 : outBack(morphT);
        return toEyes.map((e, i) => {
            const a = fromEyes[i];
            return {
                x: lerp(a.x, e.x, k), y: lerp(a.y, e.y, k), rx: lerp(a.rx, e.rx, k),
                top: lerp(a.top, e.top, k), bot: lerp(a.bot, e.bot, k), tilt: lerp(a.tilt, e.tilt, k),
            };
        });
    };

    const draw = (now: number) => {
        const time = (now - t0) / 1000;
        const dt = Math.min(0.05, (now - lastFrame) / 1000);
        lastFrame = now;
        if (morphT < 1) {
            morphT = Math.min(1, (now - morphStart) / 1000 / MORPH);
        }
        const pose = current();
        pose.facets.forEach((f, i) => {
            facetEls[i].setAttribute("d", `M${f.map(p => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join("L")}Z`);
            const tone = typeof pose.tones[i] === "string" ? pose.tones[i] : PAPER;
            facetEls[i].setAttribute("fill", tone);
            facetEls[i].setAttribute("stroke", tone);
        });

        // Eyes: blink, then look.
        const k = 1 - Math.exp(-dt * 10);
        look = [lerp(look[0], lookTarget[0], k), lerp(look[1], lookTarget[1], k)];
        if (!reduced && now > nextBlink) {
            blinkUntil = now + 130;
            nextBlink = now + 2200 + Math.random() * 3200;
        }
        const blinking = now < blinkUntil && state !== "sleeping";
        const eyes = currentEyes();
        eyes.forEach((e, i) => {
            const shown = blinking ? { ...e, top: 0.9, bot: 0.9 } : e;
            eyeEls[i].setAttribute("d", eyePath(shown, state === "sleeping" ? [0, 0] : look));
        });

        // Idle motion per state.
        let bobY = 0, rot = 0, sy = 1;
        if (!reduced) {
            if (state === "working") {
                bobY = Math.sin(time * 3.2) * 3;
                rot = Math.sin(time * 3.2 - 0.6) * 2.5 - 3;
            } else if (state === "sleeping") {
                sy = 1 + Math.sin(time * 1.6) * 0.035;
                bobY = Math.sin(time * 1.6) * 0.8;
            } else if (state === "thinking") {
                bobY = Math.sin(time * 1.4) * 2;
                rot = Math.sin(time * 0.9) * 5;
            } else {
                bobY = Math.sin(time * 2.1) * 2.6;
                rot = Math.sin(time * 2.1 - 0.9) * 3.2;
                sy = 1 + Math.sin(time * 4.2 + 1.2) * 0.012;
            }
        }
        const tx = act.x, ty = act.y + bobY, r = rot + act.rot;
        body.setAttribute(
            "transform",
            `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) rotate(${r.toFixed(2)} 100 128) ` +
            `translate(100 128) scale(${act.sx.toFixed(3)} ${(act.sy * sy).toFixed(3)}) translate(-100 -128)`,
        );
        // Keep the face upright while capsized.
        face.setAttribute("transform", act.flip ? `rotate(${(-act.flip).toFixed(2)} 110 106)` : "");

        // With reduced motion and nothing changing, stop drawing until
        // something does.
        const idle = reduced && morphT >= 1 && now >= blinkUntil;
        raf = !destroyed && !idle ? requestAnimationFrame(draw) : 0;
    };
    raf = requestAnimationFrame(draw);
    const kick = () => {
        if (!raf && !destroyed) raf = requestAnimationFrame(draw);
    };

    const onPointer = (e: PointerEvent) => {
        if (!follow || reduced) return;
        const r = svg.getBoundingClientRect();
        const cx = r.left + r.width * 0.55, cy = r.top + r.height * 0.66;
        const dx = e.clientX - cx, dy = e.clientY - cy;
        const d = Math.hypot(dx, dy) || 1;
        const m = Math.min(1, d / 400) * 2.6;
        lookTarget = [dx / d * m, dy / d * m * 0.8];
    };
    addEventListener("pointermove", onPointer, { passive: true });

    // Tween helper for one-shot actions.
    const animate = (dur: number, fn: (k: number) => void) => new Promise<void>(resolve => {
        if (reduced) {
            fn(1);
            kick();
            resolve();
            return;
        }
        const start = performance.now();
        const step = (now: number) => {
            const k = Math.min(1, (now - start) / 1000 / dur);
            fn(k);
            if (k < 1 && !destroyed) requestAnimationFrame(step);
            else resolve();
        };
        requestAnimationFrame(step);
    });

    const setState = (next: MascotState, opts: { instant?: boolean } = {}) => {
        if (destroyed) return Promise.resolve();
        const pose = POSES[next] ?? BOAT;
        from = current();
        fromEyes = currentEyes();
        to = pose;
        state = next;
        toEyes = pose.eyes.map((e, i) => (EYES[next] ?? EYES.happy)(e, i));
        morphT = reduced || opts.instant ? 1 : 0;
        morphStart = performance.now();
        kick();
        return new Promise<void>(r => setTimeout(r, reduced || opts.instant ? 0 : MORPH * 1000));
    };

    const play = async (action: MascotAction) => {
        if (destroyed) return;
        switch (action) {
        case "hop":
        case "celebrate": {
            const big = action === "celebrate";
            await animate(0.12, k => { act.sy = 1 - 0.14 * k; act.sx = 1 + 0.1 * k; });
            await animate(big ? 0.5 : 0.36, k => {
                const arc = Math.sin(k * Math.PI);
                act.y = -arc * (big ? 34 : 18);
                act.sy = lerp(0.86, 1, Math.min(1, k * 3)) + arc * 0.06;
                act.sx = lerp(1.1, 1, Math.min(1, k * 3)) - arc * 0.04;
                if (big) act.rot = Math.sin(k * Math.PI * 2) * 10;
            });
            await animate(0.28, k => {
                const s = Math.exp(-k * 5) * Math.cos(k * 14);
                act.sy = 1 - 0.12 * s;
                act.sx = 1 + 0.08 * s;
                act.rot = 0;
            });
            break;
        }
        case "nod":
            await animate(0.5, k => { act.rot = Math.sin(k * Math.PI * 2) * 7 * (1 - k); });
            break;
        case "hello": {
            // A rock side to side, like a wave from the whole boat.
            await animate(1.3, k => {
                const env = Math.sin(k * Math.PI);
                act.rot = Math.sin(k * Math.PI * 4) * 17 * env;
                act.y = -Math.abs(Math.sin(k * Math.PI * 4)) * 10 * env;
                act.sy = 1 + Math.abs(Math.sin(k * Math.PI * 4)) * 0.05 * env;
            });
            act.sy = 1;
            act.rot = 0;
            act.y = 0;
            break;
        }
        case "overboard": {
            // Crouch, leap and flip; the host moves the boat across the page.
            await animate(0.16, k => { act.sy = 1 - 0.18 * k; act.sx = 1 + 0.12 * k; });
            void setState("happy");
            await animate(0.78, k => {
                act.sy = lerp(0.82, 1.06, Math.min(1, k * 4));
                act.sx = lerp(1.12, 0.96, Math.min(1, k * 4));
                act.rot = 180 * ease3(Math.min(1, k / 0.75));
                act.flip = act.rot;
            });
            toEyes = toEyes.map(e => happyEyes({ ...e, x: 110 + (e.x - 110) * 0.9 }));
            fromEyes = toEyes;
            await animate(0.5, k => {
                const s = Math.exp(-k * 5) * Math.cos(k * 13);
                act.sy = 1 - 0.1 * s;
                act.sx = 1 + 0.07 * s;
            });
            break;
        }
        }
    };

    return {
        el: svg,
        get state() { return state; },
        setState,
        play,
        lookAt(x: number, y: number) {
            onPointer({ clientX: x, clientY: y } as PointerEvent);
        },
        followCursor(on: boolean) {
            follow = on;
            if (!on) lookTarget = [0, 0];
        },
        setReducedMotion(on: boolean) {
            reduced = on;
            kick();
        },
        reset() {
            Object.assign(act, { x: 0, y: 0, rot: 0, sx: 1, sy: 1, flip: 0 });
            kick();
        },
        destroy() {
            destroyed = true;
            cancelAnimationFrame(raf);
            removeEventListener("pointermove", onPointer);
            svg.remove();
        },
    };
};
