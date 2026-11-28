<script lang="ts">
    import { onMount } from "svelte";
    import { get } from "svelte/store";
    import { GlowEngine } from "../../lib/glow/engine";
    import GlowSwatch from "./GlowSwatch.svelte";
    import {
        introPhase,
        reducedMotion,
        registerGlow,
        THEMES,
    } from "../../lib/stage";
    import { currentPage } from "../../lib/onboarding-flow";

    type Props = { calm: boolean };
    const { calm }: Props = $props();

    let canvas = $state<HTMLCanvasElement>();
    let fallback = $state(false);

    onMount(() => {
        let engine: GlowEngine;
        try {
            engine = new GlowEngine(canvas!, { calm });
        } catch (err) {
            console.warn("helm: glow unavailable, using a still image", err);
            fallback = true;
            return;
        }

        // Start on the current step's arrangement; the launch sequence owns
        // exposure and reveal until it finishes.
        engine.setTheme(THEMES[get(currentPage)], 0.001);
        if (get(introPhase) !== "launch") {
            engine.seed();
            engine.reveal.radius = 3;
        }
        registerGlow(engine);

        const onResize = () => engine.resize();
        const onMove = (e: PointerEvent) => engine.pointerMove(e.clientX, e.clientY);
        const onLeave = () => engine.pointerLeave();
        const onVisibility = () => {
            if (document.hidden) engine.stop();
            else engine.start();
        };
        const lost = (e: Event) => {
            e.preventDefault();
            engine.stop();
        };

        addEventListener("resize", onResize);
        addEventListener("pointermove", onMove, { passive: true });
        document.documentElement.addEventListener("pointerleave", onLeave);
        document.addEventListener("visibilitychange", onVisibility);
        canvas!.addEventListener("webglcontextlost", lost);
        if (!document.hidden) engine.start();

        return () => {
            removeEventListener("resize", onResize);
            removeEventListener("pointermove", onMove);
            document.documentElement.removeEventListener("pointerleave", onLeave);
            document.removeEventListener("visibilitychange", onVisibility);
            canvas?.removeEventListener("webglcontextlost", lost);
            registerGlow(null);
            engine.destroy();
        };
    });
</script>

{#if fallback}
    <div class="glow still" aria-hidden="true"><GlowSwatch /></div>
{:else}
    <canvas class="glow" bind:this={canvas} aria-hidden="true"></canvas>
{/if}

<style>
    .glow {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        z-index: 0;
        display: block;
        background: var(--ink);
        pointer-events: none;
    }

    .still {
        filter: brightness(0.72);
    }
</style>
