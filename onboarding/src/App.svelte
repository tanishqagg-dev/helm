<script lang="ts">
    import { onMount, tick } from "svelte";
    import { get } from "svelte/store";
    import { SvelteSet } from "svelte/reactivity";
    import * as pages from "./pages";
    import * as Browser from "./lib/browser";
    import { currentPage, devGoTo, flow, type Page } from "./lib/onboarding-flow";
    import {
        changeStep,
        reducedMotion,
        updateScrim,
    } from "./lib/stage";
    import { s } from "./lib/strings";
    import { focusStep } from "./lib/focus";
    import { keyAction, keysFor, skipPrompt } from "./lib/keys";
    import { closeNewTabPreview, ntpPreview } from "./lib/ntp-preview";
    import { ntpSettings } from "./lib/browser";

    import GlowCanvas from "./components/helm/GlowCanvas.svelte";
    import SailCross from "./components/helm/SailCross.svelte";
    import StepIndicator from "./components/StepIndicator.svelte";
    import PageNavigation from "./components/PageNavigation.svelte";

    // Long enough for the sail to finish crossing.
    const OUT_ANIMATION_DURATION = 1200;

    Browser.setup();

    // The real new tab in a frame (track 9, H2, and the owner's rework). It
    // loads as soon as Pick your look opens and stays across steps, so
    // "Preview new tab" and Cast off show it at once (a cold new tab can take
    // a second or two). It shows the look chosen on the step: the page reads
    // its look (`s`) only when it loads, and a src that differs only after
    // the # wouldn't reload it, so a new look gets a new frame ({#key}).
    const WARM_FROM = flow.indexOf("HelmLook");
    const preview = Browser.hasNewTabPreview();
    let warm = $state(false);
    $effect(() => {
        if (flow.indexOf($currentPage) >= WARM_FROM) warm = true;
    });
    const previewSrc = $derived(preview && warm ? Browser.newTabPreviewUrl($ntpSettings) : "");
    let loadedSrc = $state("");
    const previewLoaded = $derived(!!previewSrc && loadedSrc === previewSrc);
    const previewOpen = $derived(preview && $ntpPreview);

    let previewClose = $state<HTMLButtonElement>();
    let previewOpener: HTMLElement | null = null;
    $effect(() => {
        if (previewOpen) {
            previewOpener = document.activeElement as HTMLElement | null;
            tick().then(() => previewClose?.focus());
        }
    });
    // Back to the same choices, focus where it was.
    const closePreview = () => {
        closeNewTabPreview();
        const opener = previewOpener;
        previewOpener = null;
        tick().then(() => opener?.focus({ preventScroll: true }));
    };

    if (import.meta.env.DEV) {
        Object.assign(globalThis, { __go: devGoTo });
    }

    const mountedPages = new SvelteSet<Page>([$currentPage]);
    let previousPage = $currentPage;
    let direction = $state<1 | -1>(1);
    // Steps animate only when they change, never on the first paint (F3).
    let moved = $state(false);

    $effect(() => {
        const page = $currentPage;
        if (page === previousPage) {
            return;
        }

        const leavingPage = previousPage;
        moved = true;
        mountedPages.add(page);
        previousPage = page;
        direction = flow.indexOf(page) > flow.indexOf(leavingPage) ? 1 : -1;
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
        requestAnimationFrame(() => updateScrim(page));
        return () => removeEventListener("resize", onResize);
    });

    // Focus starts on the first step's primary choice (P6), and after a
    // restart on the step setup reopened on (P1).
    onMount(() => {
        focusStep();
    });

    // The keyboard path (P6, lib/keys.ts).
    const onKeyDown = (e: KeyboardEvent) => {
        if (previewOpen) {
            if (e.key === "Escape") {
                e.preventDefault();
                closePreview();
            }
            return;
        }
        const page = get(currentPage);
        const action = keyAction(e, page);
        if (!action) return;
        e.preventDefault();
        switch (action) {
        case "toggle":
            (e.target as HTMLElement).click();
            break;
        case "next":
            keysFor(page).next?.();
            break;
        case "back":
            keysFor(page).back?.();
            break;
        case "skip":
            skipPrompt.set(true);
            break;
        case "cancel-skip":
            skipPrompt.set(false);
            break;
        }
    };

    // F1: a control reached with Tab shows in full, ring included, inside
    // its step's scrolling list (scroll-padding keeps it clear of the fades).
    const onFocusIn = (e: FocusEvent) => {
        const el = e.target as HTMLElement | null;
        if (!el?.closest?.(".scrollable-page") || !el.matches(":focus-visible")) return;
        // Hidden inputs stand in for their whole row.
        const row = el.closest<HTMLElement>("label, [data-focus-row]") ?? el;
        row.scrollIntoView({
            block: "nearest",
            inline: "nearest",
            behavior: get(reducedMotion) ? "auto" : "smooth",
        });
    };
</script>

<svelte:document onfocusin={onFocusIn} />
<svelte:window onkeydown={onKeyDown} />

{#key $reducedMotion}
    <GlowCanvas calm={$reducedMotion} />
{/key}

{#if previewSrc}
    {#key previewSrc}
        <iframe
            class="ntp-preview"
            class:shown={previewLoaded && ($currentPage === "Finish" || previewOpen)}
            class:open={previewOpen}
            class:calm={$reducedMotion}
            src={previewSrc}
            title=""
            tabindex="-1"
            aria-hidden="true"
            inert
            onload={() => (loadedSrc = previewSrc)}
        ></iframe>
    {/key}
{/if}

{#if previewOpen}
    <div class="preview-veil" class:loaded={previewLoaded} aria-hidden="true">
        {#if !previewLoaded}<p>{s.look.previewLoading}</p>{/if}
    </div>
    <div class="preview-bar" role="dialog" aria-modal="true" aria-label={s.look.previewLabel}>
        <button class="button primary" bind:this={previewClose} onclick={closePreview}>
            {s.look.previewBack}
        </button>
    </div>
{/if}

<main
    class:calm={$reducedMotion}
    class:moved
    style:--wipe-dir={direction}
    inert={previewOpen}
>
    {#each flow as page (page)}
        {#if mountedPages.has(page)}
            {@const Component = pages[page]}
            <Component />
        {/if}
    {/each}
</main>

<SailCross />
<div class="chrome" inert={previewOpen}>
    <StepIndicator />
    <PageNavigation />
</div>

<style>
    .ntp-preview {
        position: fixed;
        inset: 0;
        z-index: 1;
        width: 100%;
        height: 100%;
        border: 0;
        pointer-events: none;
        visibility: hidden;
        opacity: 0;
        transition: opacity 0.25s, visibility 0s 0.25s;

        &.shown {
            visibility: visible;
            opacity: 1;
            transition: opacity 0.25s;
        }

        &.calm {
            transition: none;
        }

        /* "Preview new tab": above everything, still inert. */
        &.open {
            z-index: 40;
        }
    }

    .preview-veil {
        position: fixed;
        inset: 0;
        z-index: 39;
        display: grid;
        place-items: center;
        background: var(--ink);

        & p {
            font-size: 14px;
            color: var(--secondary);
        }
    }

    .preview-bar {
        position: fixed;
        z-index: 41;
        left: 50%;
        bottom: 24px;
        translate: -50% 0;
        padding: 4px;
        border-radius: 999px;
        background: var(--glass-chrome);
        -webkit-backdrop-filter: var(--glass-blur);
        backdrop-filter: var(--glass-blur);
        box-shadow: var(--glass-edge), 0 20px 50px -20px rgb(0 0 0 / 0.5);

        & :global(.button) {
            --size: 44px;
            padding-inline: 20px;
            border-radius: 999px;
        }
    }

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
    }
</style>
