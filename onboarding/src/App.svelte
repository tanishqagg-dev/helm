<script lang="ts">
    import { SvelteSet } from "svelte/reactivity";
    import * as pages from "./pages";
    import * as Browser from "./lib/browser";
    import { currentPage, devGoTo, flow, type Page } from "./lib/onboarding-flow";
    import {
        changeStep,
        handingOff,
        introPhase,
        reducedMotion,
        setCurrentStep,
        updateScrim,
    } from "./lib/stage";

    import GlowCanvas from "./components/helm/GlowCanvas.svelte";
    import LaunchSequence from "./components/helm/LaunchSequence.svelte";
    import SailCross from "./components/helm/SailCross.svelte";
    import Voyage from "./components/helm/Voyage.svelte";
    import NewTabArrival from "./components/helm/NewTabArrival.svelte";
    import PageNavigation from "./components/PageNavigation.svelte";

    // Long enough for the sail to finish crossing.
    const OUT_ANIMATION_DURATION = 1200;

    Browser.setup();

    if (import.meta.env.DEV) {
        Object.assign(globalThis, { __go: devGoTo });
    }

    const mountedPages = new SvelteSet<Page>([$currentPage]);
    let previousPage = $currentPage;
    let direction = $state<1 | -1>(1);

    $effect(() => {
        const page = $currentPage;
        if (page === previousPage) {
            return;
        }

        const leavingPage = previousPage;
        mountedPages.add(page);
        previousPage = page;
        direction = flow.indexOf(page) > flow.indexOf(leavingPage) ? 1 : -1;
        setCurrentStep(page);
        changeStep(leavingPage, page, direction);

        window.setTimeout(() => {
            if ($currentPage !== leavingPage) {
                mountedPages.delete(leavingPage);
            }
        }, $reducedMotion ? 350 : OUT_ANIMATION_DURATION);
    });

    // Keep the glow's scrim on the current step when the window changes size.
    $effect(() => {
        const page = $currentPage;
        let frame = 0;
        const onResize = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => updateScrim(page));
        };
        addEventListener("resize", onResize);
        return () => removeEventListener("resize", onResize);
    });
</script>

{#key $reducedMotion}
    <GlowCanvas calm={$reducedMotion} />
{/key}

<main
    class:calm={$reducedMotion}
    class:launching={$introPhase === "launch"}
    class:handing-off={$handingOff}
    inert={$handingOff}
    style:--wipe-dir={direction}
>
    {#each flow as page (page)}
        {#if mountedPages.has(page)}
            {@const Component = pages[page]}
            <Component />
        {/if}
    {/each}
</main>

<SailCross />
<NewTabArrival />
<Voyage />

<!-- Keep navigation mounted on Finish so it can animate out. -->
{#if $currentPage !== "Welcome" && !$handingOff}
    <PageNavigation />
{/if}

{#if $introPhase !== "done"}
    <LaunchSequence />
{/if}

<style>
    main {
        position: fixed;
        inset: 0;
        z-index: 2;
        display: flex;
        justify-content: center;
        width: 100vw;
        height: 100dvh;

        & :global(.onboarding-page) {
            z-index: 1;
        }

        /* Leaving setup: the steps lift away before the new tab arrives. */
        &.handing-off :global(.onboarding-page) {
            opacity: 0;
            translate: 0 -18px;
            filter: blur(8px);
            transition: opacity 0.45s, translate 0.6s var(--ease-out), filter 0.45s;
        }
    }
</style>
