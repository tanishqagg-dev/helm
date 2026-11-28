<script lang="ts">
    import {
        Button,
        IconArrowLeft,
        IconArrowRight,
    } from "@imput/helium-prism";
    import { s } from "../lib/strings";
    import { setPref, finishOnboarding } from "../lib/browser";
    import { currentPage, previousPage } from "../lib/onboarding-flow";
    import { boat, handoff, transitioning } from "../lib/stage";
    import HelmAppIcon from "../components/helm/HelmAppIcon.svelte";

    const visible = $derived($currentPage === "Finish");
    let leaving = $state(false);
    let waved = false;

    // Wave goodbye once the boat has sailed to the last mark.
    $effect(() => {
        if (visible && !$transitioning && !waved) {
            waved = true;
            setTimeout(() => boat()?.play("hello"), 250);
        }
        if (!visible) waved = false;
    });

    const done = () => {
        if (leaving) return;
        leaving = true;
        handoff({
            story: true,
            ready: setPref('completed_onboarding', true),
            navigate: finishOnboarding,
        });
    }
</script>

<div
    id="finish-page"
    class="onboarding-page"
    class:visible
    class:leaving-flow={leaving}
    data-page="Finish"
>
    <div id="finish-page-container" data-scrim data-scrim-strength="0.45">
        <HelmAppIcon class="finish-icon" />
        <h1 tabindex="-1">{s.finish.title}</h1>
        <p>{s.finish.body}</p>
        <div class="action-buttons">
            <Button onclick={previousPage} disabled={leaving}>
                <IconArrowLeft />
                {s.button.back}
            </Button>
            <Button primary onclick={done} disabled={leaving}>
                {s.button.letsGo}
                <IconArrowRight />
            </Button>
        </div>
    </div>
</div>

<style>
    #finish-page-container {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 18px;
        max-width: 820px;
        padding-inline: 24px;

        & h1 {
            outline: none;
        }

        & p {
            font-size: 18px;
            max-width: 430px;
            color: var(--secondary);
            text-wrap: pretty;
        }
    }

    #finish-page-container :global(.finish-icon) {
        width: 76px;
        height: 76px;
        margin-bottom: 8px;
    }

    .action-buttons {
        margin-top: 14px;
        gap: 10px;

        & :global(.button) {
            --size: 48px;
            padding-inline: 20px;
            font-size: 16px;
        }

        & :global(.button.primary) {
            padding-inline: 26px 20px;
        }
    }

    .visible #finish-page-container > :global(*) {
        animation: rise 0.8s var(--ease-out) both;
    }

    .visible #finish-page-container > :global(:nth-child(2)) { animation-delay: 0.08s; }
    .visible #finish-page-container > :global(:nth-child(3)) { animation-delay: 0.16s; }
    .visible #finish-page-container > :global(:nth-child(4)) { animation-delay: 0.24s; }

    .leaving-flow #finish-page-container {
        opacity: 0;
        translate: 0 -16px;
        filter: blur(6px);
        transition: opacity 0.5s, translate 0.6s var(--ease-out), filter 0.5s;
    }

    @keyframes rise {
        from {
            opacity: 0;
            translate: 0 18px;
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .visible #finish-page-container > :global(*) {
            animation: none;
        }
    }
</style>
