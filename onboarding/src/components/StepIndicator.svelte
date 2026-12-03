<script lang="ts">
    import { s } from "../lib/strings";
    import { substituteLocalizedString } from "../lib/i18n";
    import { currentPage, visibleSteps, type Page } from "../lib/onboarding-flow";

    // Track 9, F6 (the owner's call): a quiet step indicator, centred above
    // the text column. One short segment per step the user will see, the
    // current one marked, and "Step 3 of 8", which VoiceOver reads too.
    // Welcome and Cast off have none.

    const visible = $derived($currentPage !== "Welcome" && $currentPage !== "Finish");
    const index = $derived(Math.max(0, $visibleSteps.indexOf($currentPage)));
    const label = $derived(substituteLocalizedString(s.progress.label, {
        current: index + 1,
        total: $visibleSteps.length,
    }));

    // VoiceOver reads the step's name too: "Step 3 of 8, Pick your look" (P6).
    const NAME: Record<Page, string> = {
        Welcome: s.welcome.greeting,
        DataImport: s.dataImport.title,
        HelmLook: s.look.title,
        ConnectAI: s.ai.title,
        HelmFeatures: s.features.title,
        DefaultBrowser: s.defaultBrowser.title,
        SearchEngine: s.search.title,
        Finish: s.castoff.title,
    };
    const spoken = $derived(substituteLocalizedString(s.progress.labelNamed, {
        current: index + 1,
        total: $visibleSteps.length,
        name: NAME[$currentPage],
    }));
</script>

<div class="steps" class:visible>
    <span class="segments" aria-hidden="true">
        {#each $visibleSteps as step, i (step)}
            <span class:passed={i < index} class:current={i === index}></span>
        {/each}
    </span>
    <p aria-hidden="true">{label}</p>
    <p class="sr-only" aria-live="polite">{spoken}</p>
</div>

<style>
    .steps {
        position: fixed;
        z-index: 9;
        top: 12px;
        left: 50%;
        translate: -50% 0;
        display: flex;
        align-items: center;
        gap: 12px;
        height: 30px;
        padding: 0 14px;
        border-radius: 999px;
        background: var(--glass-chrome);
        -webkit-backdrop-filter: var(--glass-blur);
        backdrop-filter: var(--glass-blur);
        box-shadow: var(--glass-edge);
        text-shadow: var(--text-lift);
        visibility: hidden;
        opacity: 0;
        transition: opacity 0.3s, visibility 0s 0.3s;

        &.visible {
            visibility: visible;
            opacity: 1;
            transition: opacity 0.3s;
        }
    }

    .segments {
        display: flex;
        align-items: center;
        gap: 4px;

        & span {
            width: 10px;
            height: 3px;
            border-radius: 2px;
            background: rgb(247 245 240 / 0.28);
            transition: width 0.4s var(--ease-out), background-color 0.3s;
        }

        & .passed {
            background: rgb(247 245 240 / 0.7);
        }

        & .current {
            width: 22px;
            background: var(--paper);
        }
    }

    p {
        font-size: 12.5px;
        font-weight: 520;
        white-space: nowrap;
        color: var(--secondary);
        font-variant-numeric: tabular-nums;
    }

    @media (prefers-reduced-motion: reduce) {
        .steps, .steps.visible, .segments span {
            transition: none;
        }
    }
</style>
