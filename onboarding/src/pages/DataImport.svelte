<script lang="ts">
    import { tick } from "svelte";
    import { get } from "svelte/store";
    import { fade } from "svelte/transition";
    import { getBoolean, s } from "../lib/strings";
    import { platform } from "../lib/platform";
    import { currentPage } from "../lib/onboarding-flow";
    import { importableProfiles, importDiscovery } from "../lib/browser";
    import { chosenItems, chosenProfiles, rankedProfiles, run, usesKeychain } from "../lib/import-run";

    import PageHeader from "../components/PageHeader.svelte";
    import ImportNotice from "../components/ImportNotice.svelte";
    import ImportPrompt from "../components/ImportPrompt.svelte";
    import MacImportNotice from "../components/MacImportNotice.svelte";
    import BrowserImportGraphic from "../components/BrowserImportGraphic.svelte";
    import ImportHub from "../components/helm/ImportHub.svelte";
    import ImportHeadsUp from "../components/helm/ImportHeadsUp.svelte";

    import IconTransferIn from "../icons/tabler/IconTransferIn.svelte";

    const PROMPT_FADE_DURATION = 80;

    // The browser only sets this where users can grant access to protected
    // browsers (macOS 27+).
    const showMacNotice = getBoolean("showMacImportPermissionNotice");

    const visible = $derived($currentPage === "DataImport");
    const discovered = $derived($importDiscovery.status === "loaded");
    const animateDiscovery = get(importDiscovery).status !== "loaded";
    let importContainer = $state<HTMLDivElement>();

    // After discovery, warn about the Keychain only if it will actually ask.
    const keychainNeeded = $derived(
        $chosenItems.savedPasswords &&
        $rankedProfiles.some(p => $chosenProfiles.has(p.id) && usesKeychain(p))
    );

    $effect.pre(() => {
        if (!discovered || !animateDiscovery || !importContainer) {
            return;
        }

        const container = importContainer;
        const style = getComputedStyle(container);
        const from = `${container.getBoundingClientRect().height}px`;

        tick().then(() => container.animate([{ height: from, offset: 0 }], {
            duration: parseFloat(style.transitionDuration) * 1000,
            easing: style.transitionTimingFunction,
        }));
    });
</script>

<div id="data-import-page" class="onboarding-page" class:visible inert={!visible} data-page="DataImport">
    <div
        id="data-import-container"
        bind:this={importContainer}
        class={["scrollable-page", { "prompt-only": !discovered }]}
        data-scrim
        style:--prompt-fade-duration={`${PROMPT_FADE_DURATION}ms`}
    >
        {#if animateDiscovery}
            <BrowserImportGraphic visible={!discovered} />
        {/if}
        <PageHeader
            title={s.dataImport.title}
            subtitle={s.dataImport.subtitle}
            noTopMargin={!discovered}
            Icon={IconTransferIn}
        />
        <div class="import-content">
            {#if !discovered}
                <div
                    class="page-content prompt-content"
                    out:fade={{ duration: PROMPT_FADE_DURATION }}
                >
                    <ImportPrompt />
                    {#if platform.is.macos}
                        <ImportHeadsUp />
                    {/if}
                </div>
            {:else}
                <div class={["page-content", { animate: animateDiscovery }]}>
                    {#if $importableProfiles.length === 0}
                        <ImportNotice role="status">
                            <p>{s.dataImport.noBrowsers}</p>
                        </ImportNotice>
                    {:else}
                        <ImportHub />
                    {/if}
                    {#if platform.is.macos && $run.phase === "idle"}
                        <ImportHeadsUp safari={false} keychain={keychainNeeded} />
                    {/if}
                    {#if showMacNotice}
                        <MacImportNotice />
                    {/if}
                    <p class="later">
                        {s.dataImport.later}
                        <span class="soon mono">{s.ai.soonTag}</span>
                    </p>
                </div>
            {/if}
        </div>
    </div>
</div>

<style>
    #data-import-container {
        --resize-duration: 450ms;
        --resize-easing: cubic-bezier(0.22, 1, 0.36, 1);

        height: calc-size(auto, min(size, 100%));
        max-width: 620px;
        box-sizing: border-box;
        transition: padding var(--resize-duration) var(--resize-easing);

        &.prompt-only {
            max-height: 100%;
            padding-block: var(--gap-1);
            mask-image: none;
        }
    }

    #data-import-container :global(.page-header) {
        transition: margin-top var(--resize-duration) var(--resize-easing);
    }

    .import-content {
        display: grid;
    }

    .page-content {
        grid-area: 1 / 1;
        gap: 12px;
    }

    .prompt-content {
        align-self: start;
    }

    .later {
        font-size: 12.5px;
        color: var(--tertiary);
    }

    .soon {
        display: inline-block;
        margin-left: 6px;
        padding: 1px 7px;
        border-radius: 999px;
        font-size: 10px;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: var(--flare);
        box-shadow: inset 0 0 0 1px rgb(255 122 26 / 0.45);
        vertical-align: 1px;
    }

    .animate {
        animation: page-in-soft 0.3s 0.05s backwards;
    }

    @keyframes page-in-soft {
        from {
            opacity: 0;
            translate: 0 12px;
        }
    }

    @media (prefers-reduced-motion: reduce) {
        #data-import-container {
            --resize-duration: 0ms;
        }
    }
</style>
