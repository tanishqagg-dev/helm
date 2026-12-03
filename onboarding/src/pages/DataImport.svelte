<script lang="ts">
    import { getBoolean, s } from "../lib/strings";
    import { scrollFades } from "../lib/scroll";
    import { platform } from "../lib/platform";
    import { currentPage, nextPage } from "../lib/onboarding-flow";
    import { importableProfiles, importDiscovery } from "../lib/browser";
    import { importing, run } from "../lib/import-run";
    import { arc, cargoBusy, landed } from "../lib/cargo";
    import { transitioning } from "../lib/stage";
    import { focusStep } from "../lib/focus";

    import PageHeader from "../components/PageHeader.svelte";
    import ImportNotice from "../components/ImportNotice.svelte";
    import ImportPrompt from "../components/ImportPrompt.svelte";
    import MacImportNotice from "../components/MacImportNotice.svelte";
    import ImportHub from "../components/helm/ImportHub.svelte";
    import ImportHeadsUp from "../components/helm/ImportHeadsUp.svelte";
    import ArcRescue from "../components/helm/ArcRescue.svelte";
    import SignIns from "../components/helm/SignIns.svelte";
    import CargoReceipt from "../components/helm/CargoReceipt.svelte";

    import IconTransferIn from "../icons/tabler/IconTransferIn.svelte";

    // Bring your cargo (track 9, F2, F4 and O5; launch review, item 12). It's
    // optional. Before anything comes across: the consent prompt, then only
    // what was found, Arc's card on top when it's installed. Once something
    // has come across: the receipt, Continue right under it, and the other
    // browsers behind "Import from another browser". Also after a restart
    // (P1).

    // The browser only sets this where users can grant access to protected
    // browsers (macOS 27+).
    const showMacNotice = getBoolean("showMacImportPermissionNotice");

    const visible = $derived($currentPage === "DataImport");
    const discovered = $derived($importDiscovery.status === "loaded");

    let moreOpen = $state(false);

    // Continue waits while anything here is still running, like Next did.
    const busy = $derived(
        $transitioning || $importDiscovery.refreshing || $importing || $cargoBusy
    );
    const next = () => {
        if (busy) return;
        nextPage();
        focusStep();
    };
</script>

{#snippet others()}
    {#if !discovered}
        <ImportPrompt />
        {#if platform.is.macos}
            <ImportHeadsUp />
        {/if}
    {:else}
        <ArcRescue />
        {#if $importableProfiles.length === 0 && $arc.status !== "ready" && $arc.status !== "done"}
            <ImportNotice role="status">
                <p>{s.dataImport.noBrowsers}</p>
            </ImportNotice>
        {:else if $importableProfiles.length}
            {#if $arc.status === "ready" || $arc.status === "importing" || $arc.status === "failed"}
                <h3 class="section-title browsers-title">{s.dataImport.browsersTitle}</h3>
            {/if}
            <ImportHub />
        {/if}
        {#if !$landed}
            <SignIns />
        {/if}
        {#if showMacNotice}
            <MacImportNotice />
        {/if}
    {/if}
{/snippet}

<div id="data-import-page" class="onboarding-page" class:visible inert={!visible} data-page="DataImport">
    <div class="column" data-scrim>
        <div class="scrollable-page" use:scrollFades>
            <PageHeader
                title={s.dataImport.title}
                subtitle={s.dataImport.subtitle}
                Icon={IconTransferIn}
            />
            <div class="page-content">
                {#if $landed}
                    <CargoReceipt>
                        {#snippet after()}<SignIns />{/snippet}
                    </CargoReceipt>
                    <button
                        class="continue"
                        disabled={busy}
                        onclick={next}
                        data-autofocus={!moreOpen || undefined}
                    >
                        {s.receipt.continue}
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6l6 6-6 6" /></svg>
                    </button>
                    <button
                        class="more"
                        aria-expanded={moreOpen || $run.phase === "running"}
                        aria-controls="import-more"
                        onclick={() => (moreOpen = !moreOpen)}
                    >
                        {s.receipt.more}
                        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg>
                    </button>
                    {#if moreOpen || $run.phase === "running"}
                        <div id="import-more" class="more-panel">
                            {@render others()}
                        </div>
                    {/if}
                {:else}
                    <CargoReceipt />
                    {@render others()}
                {/if}
            </div>
        </div>
    </div>
</div>

<style>
    .page-content {
        gap: 12px;
    }

    .browsers-title {
        margin-top: 10px;
        font-size: 15px;
        font-weight: 600;
        color: var(--paper);
    }

    .continue {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        width: 100%;
        min-height: 52px;
        border-radius: 16px;
        font-size: 17px;
        font-weight: 600;
        color: var(--ink);
        background: var(--paper);
        box-shadow: 0 16px 40px -18px rgb(255 255 255 / 0.6);
        transition: transform 0.3s var(--ease-spring), opacity 0.2s;

        & svg {
            width: 20px;
            height: 20px;
            fill: none;
            stroke: currentColor;
            stroke-width: 2.2;
            stroke-linecap: round;
            stroke-linejoin: round;
        }

        &:disabled {
            opacity: 0.55;
        }
    }

    @media (hover: hover) {
        .continue:not(:disabled):hover {
            transform: translateY(-1px);
        }
    }

    .more {
        align-self: center;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 8px 12px;
        border-radius: 10px;
        font-size: 14px;
        color: var(--secondary);
        background: none;

        & svg {
            width: 14px;
            height: 14px;
            fill: none;
            stroke: currentColor;
            stroke-width: 1.8;
            transition: rotate 0.3s var(--ease-out);
        }

        &[aria-expanded="true"] svg {
            rotate: 180deg;
        }

        &:hover {
            color: var(--paper);
        }
    }

    .more-panel {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        width: 100%;
    }

    @media (prefers-reduced-motion: reduce) {
        .continue, .more svg {
            transition: none;
        }
    }
</style>
