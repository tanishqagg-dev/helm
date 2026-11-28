<script lang="ts">
    import { onMount, tick } from "svelte";
    import { get } from "svelte/store";
    import { s } from "../../lib/strings";
    import { substituteLocalizedString } from "../../lib/i18n";
    import { createMascot, overboardStory, type MascotController } from "../../lib/mascot";
    import { currentPage, visibleSteps, type Page } from "../../lib/onboarding-flow";
    import {
        glow,
        introPhase,
        reducedMotion,
        registerMascot,
        registerVoyage,
        type Direction,
    } from "../../lib/stage";
    import { ease, lerp } from "../../lib/motion/timeline";

    // The waterline is the progress bar: one mark per step, and the Paper
    // Boat sails from mark to mark. It ends in the Overboard leap.

    const BOAT_W = 124;
    const BOAT_H = BOAT_W;
    // Where the boat's centre sits in its box, and where the art's own sea
    // line sits in the Overboard story (both in the 200-unit art box).
    const BOAT_CX = 0.52, BOAT_CY = 0.59;
    const STORY_SEA = 0.78;

    let width = $state(innerWidth);
    let host = $state<HTMLDivElement>();
    let boatX = $state(-BOAT_W * 2);
    let boatY = $state(0);
    let boatTilt = $state(0);
    let boatScale = $state(1);
    let boatOpacity = $state(1);
    let finale = $state(false);
    let storyHost = $state<HTMLDivElement>();
    let story = $state<{ left: number; top: number; size: number } | null>(null);
    let arrived = $state(false);
    let splashes = $state<{ id: number; x: number; dx: number; dy: number; s: number }[]>([]);
    let mascot: MascotController | undefined;

    const steps = $derived($visibleSteps);
    const index = $derived(Math.max(0, steps.indexOf($currentPage)));
    const margin = $derived(Math.max(56, Math.min(width * 0.1, 160)));
    const markX = (i: number, n = steps.length) =>
        n <= 1 ? width / 2 : margin + (i * (width - margin * 2)) / (n - 1);
    const boatLeft = (i: number) => markX(i) - BOAT_W * BOAT_CX;
    const progressX = $derived(markX(index));
    const label = $derived(substituteLocalizedString(s.progress.label, {
        current: index + 1,
        total: steps.length,
    }));

    const lineY = () => innerHeight - (parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue("--waterline")
    ) || 108);

    // Every new move of the boat cancels the one before it.
    let moveToken = 0;

    const animate = (dur: number, fn: (k: number) => void, token = moveToken) => new Promise<void>(resolve => {
        if (dur <= 0) {
            fn(1);
            resolve();
            return;
        }
        const start = performance.now();
        const frame = (now: number) => {
            if (token !== moveToken) {
                resolve();
                return;
            }
            const k = Math.min(1, (now - start) / 1000 / dur);
            fn(k);
            if (k < 1) requestAnimationFrame(frame);
            else resolve();
        };
        requestAnimationFrame(frame);
    });

    // Small wake behind the boat while it moves.
    const wake = (x: number, v: number) => {
        const engine = glow();
        if (!engine || Math.abs(v) < 20) return;
        engine.splat(x + BOAT_W * BOAT_CX, lineY() + 4, v * 0.6, 40, 42);
    };

    const sailBoat = async (to: number, dur: number) => {
        const token = ++moveToken;
        const from = boatX;
        let last = from, lastT = performance.now();
        await animate(dur, k => {
            const e = ease.inOutCubic(k);
            boatX = lerp(from, to, e);
            const now = performance.now();
            const v = (boatX - last) / Math.max(1e-3, (now - lastT) / 1000);
            last = boatX;
            lastT = now;
            boatTilt = Math.max(-9, Math.min(9, -v * 0.012));
            wake(boatX, v);
        }, token);
        if (token === moveToken) boatTilt = 0;
    };

    const sailTo = async (page: Page, _dir: Direction, duration: number) => {
        const i = Math.max(0, get(visibleSteps).indexOf(page));
        const target = boatLeft(i);
        if (get(reducedMotion)) {
            ++moveToken;
            boatX = target;
            return;
        }
        await sailBoat(target, Math.max(0.5, duration * 1.1));
    };

    const splashAt = (cx: number, cy: number, foam = 0.03) => {
        const engine = glow();
        for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI;
            // Sideways jets along the surface, a little lift.
            engine?.burst(cx + Math.cos(a) * 34, cy,
                Math.cos(a) * 1900, 160 + Math.sin(a) * 320, 40,
                [foam, foam, foam * 1.13]);
        }
        engine?.surge(0.5);
        splashes = Array.from({ length: 9 }, (_, i) => ({
            id: performance.now() + i,
            x: cx,
            dx: (i - 4) * 22 + (Math.random() - 0.5) * 14,
            dy: -60 - Math.random() * 80,
            s: 4 + Math.random() * 6,
        }));
    };

    // Where the host box sits before any transform, in page coordinates.
    const layout = () => {
        const v = host!.parentElement!.getBoundingClientRect();
        return { left: v.left + host!.offsetLeft, top: v.top + host!.offsetTop };
    };

    // Move and scale the boat so the boat drawn in its box covers `target`.
    const alignTo = async (target: DOMRect) => {
        await tick();
        const fig = host!.querySelector(".fig-boat") ?? host!.querySelector("svg");
        if (!fig) return;
        const r = fig.getBoundingClientRect();
        const L = layout();
        const ox = L.left + BOAT_W * BOAT_CX + boatX, oy = L.top + BOAT_W * BOAT_CY + boatY;
        const k = (target.width / Math.max(1, r.width));
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        // Scaling about the origin moves the drawing's centre.
        const nx = ox + (cx - ox) * k, ny = oy + (cy - oy) * k;
        boatScale *= k;
        boatX += target.left + target.width / 2 - nx;
        boatY += target.top + target.height / 2 - ny;
        await tick();
    };

    // The real Paper Boat's Overboard story, played big on the waterline. It
    // stops while the boat floats capsized after the splash; our boat takes
    // its place, rights itself, and is ready to dock in the new tab.
    const storyFinale = async (play: NonNullable<ReturnType<typeof overboardStory>>) => {
        const token = ++moveToken;
        const size = Math.round(Math.min(innerHeight * 0.52, 460, innerWidth * 0.6));
        const left = (innerWidth - size) / 2;
        const top = lineY() - size * STORY_SEA;
        finale = true;
        mascot?.setState("happy");

        // Glide and grow onto the story's opening pose: the boat on its plank,
        // at 44% scale, centred on (56, 80) in the art box.
        const r = host!.getBoundingClientRect();
        const from = { x: boatX, y: boatY };
        const cx = r.left + r.width * BOAT_CX, cy = r.top + r.height * BOAT_CY;
        const dx = left + size * 0.28 - cx, dy = top + size * 0.4 - cy;
        const k1 = (size * 0.44) / BOAT_W;
        await animate(0.7, k => {
            const e = ease.inOutCubic(k);
            boatX = from.x + dx * e;
            boatY = from.y + dy * e - Math.sin(k * Math.PI) * 50;
            boatScale = lerp(1, k1, e);
            boatTilt = Math.sin(k * Math.PI) * -8;
        }, token);
        if (token !== moveToken) return;

        story = { left, top, size };
        await tick();
        const playing = play(storyHost!, {
            rate: 1.6,
            cutAt: 0.56,
            // The capsized boat lands at x = 146 of the 200-unit box.
            onSplash: () => splashAt(left + size * 0.73, lineY(), 0.035),
        });
        requestAnimationFrame(() => (boatOpacity = 0));
        const frozen = await playing;
        if (token !== moveToken) {
            frozen.done();
            return;
        }

        // Swap in our own boat, plain and upside down, exactly on top.
        await mascot?.setState("still", { instant: true });
        boatTilt = 180;
        const target = frozen.boatRect();
        if (target) await alignTo(target);
        boatOpacity = 1;
        await tick();
        frozen.done();
        story = null;

        // It rights itself with a hop.
        const y0 = boatY;
        const flip = ease.outBack(1.4);
        await animate(0.75, k => {
            boatTilt = 180 * (1 - flip(k));
            boatY = y0 - Math.sin(k * Math.PI) * 54;
        }, token);
        boatTilt = 0;
    };

    // Sail into the new tab page's corner: a 96px boat, 32px from the left
    // and 18px from the bottom, on its sailing pose (see CONTRACT.md).
    const NTP_BOAT = { size: 96, left: 32, bottom: 18 };
    const dock = async (dur = 1.2) => {
        const token = ++moveToken;
        finale = true;
        mascot?.setState("sailing");
        const L = layout();
        const k = NTP_BOAT.size / BOAT_W;
        const to = {
            x: NTP_BOAT.left + NTP_BOAT.size * BOAT_CX - (L.left + BOAT_W * BOAT_CX),
            y: innerHeight - NTP_BOAT.bottom - NTP_BOAT.size + NTP_BOAT.size * BOAT_CY - (L.top + BOAT_W * BOAT_CY),
        };
        if (get(reducedMotion)) {
            boatX = to.x;
            boatY = to.y;
            boatScale = k;
            boatTilt = 0;
            boatOpacity = 1;
            return;
        }
        const from = { x: boatX, y: boatY, s: boatScale, t: boatTilt };
        let last = boatX, lastT = performance.now();
        await animate(dur, e0 => {
            const e = ease.inOutCubic(e0);
            boatX = lerp(from.x, to.x, e);
            boatY = lerp(from.y, to.y, e) - Math.sin(e0 * Math.PI) * 30;
            boatScale = lerp(from.s, k, e);
            const now = performance.now();
            const v = (boatX - last) / Math.max(1e-3, (now - lastT) / 1000);
            last = boatX;
            lastT = now;
            boatTilt = lerp(from.t, 0, e) + Math.max(-8, Math.min(8, -v * 0.01));
            wake(boatX, v);
        }, token);
        if (token === moveToken) boatTilt = 0;
    };

    const overboard = async () => {
        if (!mascot) return;
        if (get(reducedMotion)) return;
        const play = overboardStory();
        if (play) {
            await storyFinale(play);
            return;
        }
        const token = ++moveToken;
        const x0 = boatX;
        const leap = mascot.play("overboard");
        await animate(0.16, () => {}, token);
        let splashed = false;
        await animate(0.78, k => {
            // A short hop forward, up and over, then down through the surface.
            boatX = x0 + 64 * ease.outCubic(k);
            const up = -Math.sin(Math.min(1, k / 0.62) * Math.PI) * 110;
            const dive = Math.max(0, (k - 0.62) / 0.38);
            boatY = k < 0.62 ? up : ease.inCubic(dive) * 46;
            if (!splashed && k > 0.8) {
                splashed = true;
                splashAt(boatX + BOAT_W * BOAT_CX, lineY());
            }
        }, token);
        // Bob back up to float, capsized and content.
        await animate(0.9, k => {
            boatY = 46 * (1 - ease.spring(9, 0.34)(k));
        }, token);
        await leap;
    };

    onMount(() => {
        mascot = createMascot(host!, {
            state: "happy",
            reducedMotion: get(reducedMotion),
        });
        registerMascot(mascot);
        registerVoyage({ sailTo, overboard, dock });

        const unsubMotion = reducedMotion.subscribe(v => mascot?.setReducedMotion(v));

        const onResize = () => {
            width = innerWidth;
            // Once the boat has left the waterline (finale, docked in the new
            // tab's corner) it stays put relative to the bottom-left.
            if (arrived && !finale) {
                boatX = boatLeft(Math.max(0, get(visibleSteps).indexOf(get(currentPage))));
            }
        };
        addEventListener("resize", onResize);

        // Sail in when the launch hands over to the steps.
        const unsubIntro = introPhase.subscribe(phase => {
            if (arrived || phase === "launch") return;
            arrived = true;
            const target = boatLeft(index);
            if (get(reducedMotion) || phase === "done") {
                boatX = target;
                return;
            }
            boatX = -BOAT_W * 1.6;
            const token = moveToken;
            setTimeout(() => {
                // Only if nothing else has moved the boat in the meantime.
                if (token !== moveToken) return;
                const mark = boatLeft(Math.max(0, get(visibleSteps).indexOf(get(currentPage))));
                mascot?.setState("sailing");
                sailBoat(mark, 1.5).then(() => {
                    if (token + 1 !== moveToken) return;
                    mascot?.setState("happy");
                    mascot?.play("hello");
                });
            }, 250);
        });

        return () => {
            unsubIntro();
            unsubMotion();
            removeEventListener("resize", onResize);
            registerMascot(null);
            registerVoyage(null);
            mascot?.destroy();
        };
    });
</script>

<div class="voyage" class:arrived class:finale class:calm={$reducedMotion} aria-hidden="false">
    <p class="sr-only" aria-live="polite">{label}</p>
    <div class="waterline" aria-hidden="true">
        <div class="lane dim">
            <svg class="wave" preserveAspectRatio="none" viewBox="0 0 96 8">
                <path d="M0 4 Q12 1 24 4 T48 4 T72 4 T96 4" />
            </svg>
        </div>
        <div class="lane bright" style:width={`${progressX}px`}>
            <svg class="wave" preserveAspectRatio="none" viewBox="0 0 96 8">
                <path d="M0 4 Q12 1 24 4 T48 4 T72 4 T96 4" />
            </svg>
        </div>
    </div>
    <div class="marks" aria-hidden="true">
        {#each steps as step, i (step)}
            <span
                class="mark"
                class:passed={i < index}
                class:current={i === index}
                style:left={`${markX(i)}px`}
            ></span>
        {/each}
    </div>
    {#each splashes as d (d.id)}
        <span
            class="drop"
            style:left={`${d.x}px`}
            style:--dx={`${d.dx}px`}
            style:--dy={`${d.dy}px`}
            style:--s={`${d.s}px`}
            aria-hidden="true"
        ></span>
    {/each}
    <div
        class="boat"
        bind:this={host}
        style:width={`${BOAT_W}px`}
        style:height={`${BOAT_H}px`}
        style:transform={`translate3d(${boatX}px, ${boatY}px, 0) rotate(${boatTilt}deg) scale(${boatScale})`}
        style:opacity={boatOpacity}
        aria-hidden="true"
    ></div>
    {#if story}
        <div
            class="story"
            bind:this={storyHost}
            style:left={`${story.left}px`}
            style:top={`${story.top}px`}
            style:width={`${story.size}px`}
            style:height={`${story.size}px`}
            aria-hidden="true"
        ></div>
    {/if}
</div>

<style>
    .voyage {
        position: fixed;
        inset: auto 0 0 0;
        height: calc(var(--waterline) + 140px);
        z-index: 5;
        pointer-events: none;
    }

    .sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
    }

    .waterline {
        position: absolute;
        left: 0;
        right: 0;
        bottom: calc(var(--waterline) - 4px);
        height: 8px;
        overflow: hidden;
        transform-origin: left center;
        transform: scaleX(0);
        transition: transform 1.1s var(--ease-out);
    }

    .lane {
        position: absolute;
        left: 0;
        top: 0;
        height: 100%;
        overflow: hidden;

        &.dim {
            right: 0;
            opacity: 0.3;
        }

        &.bright {
            transition: width 1.15s cubic-bezier(0.65, 0, 0.35, 1);
        }
    }

    .arrived .waterline {
        transform: scaleX(1);
    }

    .wave {
        position: absolute;
        left: 0;
        top: 0;
        width: calc(100vw + 96px);
        height: 8px;
        animation: wave-drift 2.6s linear infinite;

        & path {
            fill: none;
            stroke: rgb(247 245 240 / 0.85);
            stroke-width: 1.4px;
            vector-effect: non-scaling-stroke;
        }
    }

    @keyframes wave-drift {
        to { translate: -96px 0; }
    }

    .marks {
        position: absolute;
        left: 0;
        right: 0;
        bottom: var(--waterline);
        opacity: 0;
        transition: opacity 0.6s 0.6s;
    }

    .arrived .marks {
        opacity: 1;
    }

    .mark {
        position: absolute;
        top: 0;
        width: 5px;
        height: 5px;
        margin: -2.5px 0 0 -2.5px;
        border-radius: 50%;
        background: rgb(247 245 240 / 0.35);
        transition: transform 0.5s var(--ease-spring), background 0.4s;

        &.passed {
            background: var(--paper);
        }

        &.current {
            background: var(--paper);
            transform: scale(1.6);
            box-shadow: 0 0 0 4px rgb(247 245 240 / 0.12), 0 0 18px rgb(247 245 240 / 0.6);
        }
    }

    .boat {
        position: absolute;
        left: 0;
        /* The art's hull bottom sits 24% up its box; dip it just under the line. */
        bottom: calc(var(--waterline) - 27px);
        transform-origin: 52% 59%;
        will-change: transform;
        filter: drop-shadow(0 6px 14px rgb(0 0 0 / 0.35));
    }

    .story {
        position: fixed;
        filter: drop-shadow(0 10px 24px rgb(0 0 0 / 0.35));
    }

    .finale .marks,
    .finale .waterline {
        opacity: 0;
        transition: opacity 0.7s;
    }

    .drop {
        position: absolute;
        bottom: var(--waterline);
        width: var(--s);
        height: var(--s);
        margin-left: calc(var(--s) / -2);
        border-radius: 50%;
        background: var(--paper);
        animation: drop 0.9s cubic-bezier(0.2, 0.6, 0.4, 1) forwards;
    }

    @keyframes drop {
        0% {
            transform: translate(0, 0) scale(0.4);
            opacity: 1;
        }
        45% {
            transform: translate(calc(var(--dx) * 0.7), var(--dy)) scale(1);
            opacity: 1;
        }
        100% {
            transform: translate(var(--dx), 40px) scale(0.2);
            opacity: 0;
        }
    }

    .calm {
        .wave {
            animation: none;
        }

        .waterline, .lane.bright {
            transition: none;
        }
    }
</style>
