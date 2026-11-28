<script lang="ts">
    import { onMount } from "svelte";
    import { get } from "svelte/store";
    import { s } from "../../lib/strings";
    import {
        ARCH_PATH,
        GLYPH_VIEWBOX,
        STEM_PATH,
        foldShade,
        sailPath,
    } from "../../lib/helm-glyph";
    import { ease, lerp, Timeline } from "../../lib/motion/timeline";
    import { glow, introPhase, reducedMotion, updateScrim } from "../../lib/stage";
    import { markIntroSeen } from "../../lib/onboarding-flow";

    // The cinematic launch, about 5.5 seconds:
    //   black, a spark, the glow explodes outward, the h-sail folds itself
    //   together out of paper, the sail fills with wind, the steps arrive.
    // Click, or press any key, to fast-forward.

    let root = $state<HTMLDivElement>();
    let stageEl = $state<HTMLDivElement>();
    let stem = $state<HTMLDivElement>();
    let arch = $state<HTMLDivElement>();
    let sail = $state<HTMLDivElement>();
    let stemPath = $state<SVGPathElement>();
    let archPath = $state<SVGPathElement>();
    let sailPathEl = $state<SVGPathElement>();
    let showSkip = $state(false);
    let leaving = $state(false);

    let timeline: Timeline | undefined;
    const size = Math.round(Math.min(innerHeight * 0.3, 260, innerWidth * 0.42));

    const skip = () => {
        if (!timeline || leaving) return;
        timeline.timeScale = 5;
        showSkip = false;
    };

    const finishIntro = () => {
        introPhase.set("done");
        markIntroSeen();
    };

    const calmIntro = () => {
        // Reduced motion: the glow and the first step fade in, nothing moves.
        const engine = glow();
        if (engine) {
            engine.seed();
            engine.reveal.radius = 3;
            engine.exposure = 0;
        }
        introPhase.set("arriving");
        const tl = new Timeline()
            .to(0, 1.1, k => {
                if (engine) {
                    engine.exposure = k;
                    engine.invalidate();
                }
            }, ease.inOutSine)
            .call(1.15, () => updateScrim("Welcome"));
        tl.play().then(finishIntro);
    };

    onMount(() => {
        if (get(reducedMotion)) {
            leaving = true;
            calmIntro();
            return;
        }

        const engine = glow();
        const vw = innerWidth, vh = innerHeight;
        const cx = 0.5, cy = 0.46;

        if (engine) {
            engine.reveal.x = cx;
            engine.reveal.y = cy;
            engine.reveal.radius = 0;
            engine.spark.x = cx;
            engine.spark.y = cy;
            engine.relax = 0.7;
        }

        const setPanel = (
            el: HTMLElement | undefined,
            path: SVGPathElement | undefined,
            transform: string,
            angle: number,
            opacity = 1,
        ) => {
            if (!el) return;
            el.style.transform = transform;
            el.style.opacity = String(opacity);
            path?.setAttribute("fill", foldShade(angle));
        };

        // Folded state before anything shows.
        setPanel(stem, stemPath, "rotateX(-88deg)", 88, 0);
        setPanel(arch, archPath, "rotateY(-178deg)", 178, 0);
        setPanel(sail, sailPathEl, "rotateY(-175deg)", 175, 0);
        sailPathEl?.setAttribute("d", sailPath(-1));

        const tl = new Timeline();
        timeline = tl;

        // 1. The spark.
        tl.to(0.3, 0.7, k => {
            if (!engine) return;
            const flicker = 1 + 0.12 * Math.sin(tl.time * 61) * (1 - k);
            engine.spark.intensity = 1.35 * k * flicker;
            engine.spark.size = lerp(1.5, 7, k);
        }, ease.outQuint);
        // Anticipation: it draws in before it goes.
        tl.to(1.0, 0.14, k => {
            if (!engine) return;
            engine.spark.size = lerp(7, 4.2, k);
            engine.spark.intensity = lerp(1.35, 2.3, k);
        }, ease.inCubic);

        // 2. The glow explodes outward.
        const BOOM = 1.14;
        tl.call(BOOM, () => {
            if (!engine) return;
            const x = cx * vw, y = cy * vh;
            for (let i = 0; i < 18; i++) {
                const a = (i / 18) * Math.PI * 2 + 0.2;
                const sp = 3400 + 1800 * Math.sin(i * 7.3) ** 2;
                engine.burst(x + Math.cos(a) * 26, y + Math.sin(a) * 26,
                    Math.cos(a) * sp, -Math.sin(a) * sp, 120);
            }
            engine.surge(2.2);
        });
        tl.to(BOOM, 0.5, k => {
            if (!engine) return;
            engine.spark.intensity = lerp(2.6, 0, k);
            engine.spark.size = lerp(4.2, 26, Math.min(1, k * 2.5));
        }, ease.outCubic);
        tl.to(BOOM, 2.3, k => {
            if (!engine) return;
            engine.reveal.radius = lerp(0, 2.3, k);
        }, (t: number) => 1 - Math.pow(1 - t, 2.6));
        tl.to(BOOM, 1.6, k => {
            if (!engine) return;
            engine.reveal.rim = lerp(1.1, 0, k);
            engine.reveal.inject = lerp(8, 0, k);
        }, ease.inOutSine);
        tl.to(BOOM, 0.32, k => {
            if (engine) engine.reveal.flash = lerp(0.32, 0, k);
        }, ease.outCubic);
        tl.to(BOOM, 2.4, k => {
            if (engine) engine.relax = lerp(5, 0.7, k);
        }, ease.inOutSine);

        // 3. The h-sail folds itself together out of paper.
        tl.to(1.6, 0.7, k => {
            const a = lerp(-88, 0, k);
            setPanel(stem, stemPath, `rotateX(${a}deg)`, a, Math.min(1, k * 4));
        }, ease.outBack(1.5));
        tl.to(1.95, 0.78, k => {
            const a = lerp(-178, 0, k);
            setPanel(arch, archPath, `rotateY(${a}deg)`, a, Math.min(1, k * 6));
        }, ease.outBack(1.25));
        tl.to(2.3, 0.8, k => {
            const a = lerp(-175, 0, k);
            setPanel(sail, sailPathEl, `rotateY(${a}deg)`, a, Math.min(1, k * 6));
        }, ease.outBack(1.15));
        // Slack canvas flutters while it waits for the wind.
        tl.to(2.6, 0.5, k => {
            sailPathEl?.setAttribute("d", sailPath(-0.88 + 0.14 * Math.sin(k * 26) * (1 - k * 0.3)));
        }, ease.linear);

        // 4. The sail fills with wind.
        const GUST = 3.08;
        const fill = ease.spring(11, 0.42);
        tl.to(GUST, 0.95, k => {
            sailPathEl?.setAttribute("d", sailPath(lerp(-1, 0, fill(k))));
        }, ease.linear);
        tl.to(GUST - 0.05, 1.1, k => {
            if (!stageEl) return;
            const heel = -7 * Math.exp(-k * 4.2) * Math.sin(k * 11 + 0.4);
            stageEl.style.setProperty("--heel", `${heel.toFixed(2)}deg`);
        }, ease.linear);
        tl.to(GUST - 0.2, 0.6, k => {
            if (!engine) return;
            // A gust sweeps through the glow and into the sail.
            const x = lerp(0.18, 0.82, k) * vw;
            for (const dy of [-0.12, 0, 0.12]) {
                engine.splat(x, (cy + dy) * vh, 1300, -90, 120);
            }
        }, ease.inOutSine);

        // 5. The steps arrive: the logo glides to its place on Welcome.
        const ARRIVE = 3.95;
        let from: DOMRect | undefined;
        let to: DOMRect | undefined;
        tl.call(ARRIVE, () => {
            introPhase.set("arriving");
            showSkip = false;
            from = stageEl?.getBoundingClientRect();
            to = document.querySelector("#welcome-logo-slot")?.getBoundingClientRect();
        });
        tl.to(ARRIVE, 0.75, k => {
            if (!stageEl || !from || !to) return;
            const dx = (to.left + to.width / 2) - (from.left + from.width / 2);
            const dy = (to.top + to.height / 2) - (from.top + from.height / 2);
            const sc = to.width / from.width;
            const arc = Math.sin(k * Math.PI) * -28;
            stageEl.style.translate = `${dx * k}px ${dy * k + arc}px`;
            stageEl.style.scale = String(lerp(1, sc, k));
        }, ease.inOutCubic);
        tl.call(ARRIVE + 0.75, () => {
            leaving = true;
            updateScrim("Welcome");
        });
        tl.call(ARRIVE + 1.3, () => {});

        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Tab") return;
            skip();
        };
        addEventListener("keydown", onKey);
        const skipTimer = setTimeout(() => (showSkip = !leaving), 1200);

        tl.play().then(finishIntro);
        if (import.meta.env.DEV) {
            Object.assign(globalThis, { __launch: tl });
        }

        return () => {
            tl.stop();
            clearTimeout(skipTimer);
            removeEventListener("keydown", onKey);
        };
    });
</script>

<div
    class="launch"
    class:leaving
    bind:this={root}
    onpointerdown={skip}
    role="presentation"
>
    <div
        class="fold-stage"
        bind:this={stageEl}
        style:width={`${size}px`}
        style:height={`${size}px`}
        aria-hidden="true"
    >
        <div class="panel stem" bind:this={stem}>
            <svg viewBox={GLYPH_VIEWBOX}><path bind:this={stemPath} d={STEM_PATH} /></svg>
        </div>
        <div class="panel arch" bind:this={arch}>
            <svg viewBox={GLYPH_VIEWBOX}><path bind:this={archPath} d={ARCH_PATH} /></svg>
        </div>
        <div class="panel sail" bind:this={sail}>
            <svg viewBox={GLYPH_VIEWBOX}><path bind:this={sailPathEl} d={sailPath(-1)} /></svg>
        </div>
    </div>

    {#if showSkip}
        <button class="skip mono" onclick={skip}>
            {s.intro.skip}
            <kbd aria-hidden="true">esc</kbd>
        </button>
    {/if}
</div>

<style>
    .launch {
        position: fixed;
        inset: 0;
        z-index: 20;
        display: grid;
        place-items: center;
        perspective: 1100px;
        cursor: default;

        &.leaving {
            pointer-events: none;
        }
    }

    .fold-stage {
        position: relative;
        /* Sit the glyph's optical centre on the spark. */
        margin-top: -8vh;
        transform-style: preserve-3d;
        transform-origin: 50% 98%;
        rotate: var(--heel, 0deg);
        will-change: transform, translate, scale;
    }

    .leaving .fold-stage {
        opacity: 0;
        transition: opacity 0.25s 0.05s;
    }

    .panel {
        position: absolute;
        inset: 0;
        backface-visibility: visible;
        will-change: transform;

        & svg {
            width: 100%;
            height: 100%;
            display: block;
            overflow: visible;
        }
    }

    .stem {
        transform-origin: 50% 98%;
    }

    /* Hinges, in the glyph's 256 box: hull at x 76.8, sail at x 89.77. */
    .arch {
        transform-origin: 30% 50%;
    }

    .sail {
        transform-origin: 35.07% 30%;
    }

    .skip {
        position: fixed;
        right: 28px;
        bottom: 26px;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        padding: 8px 10px 8px 14px;
        font-size: 12.5px;
        color: rgb(247 245 240 / 0.7);
        background: rgb(247 245 240 / 0.06);
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.12);
        border-radius: 999px;
        animation: skip-in 0.6s var(--ease-out) both;

        & kbd {
            font-family: var(--mono);
            font-size: 11px;
            padding: 2px 6px;
            border-radius: 6px;
            background: rgb(247 245 240 / 0.12);
        }
    }

    @keyframes skip-in {
        from {
            opacity: 0;
            translate: 0 8px;
        }
    }
</style>
