<script lang="ts">
    import { getBoolean, s } from "../lib/strings";
    import { scrollFades } from "../lib/scroll";
    import { platform } from "../lib/platform";
    import { currentPage } from "../lib/onboarding-flow";
    import { importableProfiles, importDiscovery } from "../lib/browser";
    import { chosenItems, chosenProfiles, rankedProfiles, run, usesKeychain } from "../lib/import-run";
    import { arc } from "../lib/cargo";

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

    // Bring your cargo (track 9, F2, F4 and O5): the consent prompt first,
    // then only what was actually found, each with its real icon and what it
    // can bring. Arc gets its own card on top when it's installed. Once
    // anything has come across, the receipt (P3) leads the page, also after
    // a restart (P1).

    // The browser only sets this where users can grant access to protected
    // browsers (macOS 27+).
    const showMacNotice = getBoolean("showMacImportPermissionNotice");

    const visible = $derived($currentPage === "DataImport");
    const discovered = $derived($importDiscovery.status === "loaded");

    // After discovery, warn about the Keychain only if it will actually ask.
    const keychainNeeded = $derived(
        $chosenItems.savedPasswords &&
        $rankedProfiles.some(p => $chosenProfiles.has(p.id) && usesKeychain(p))
    );
</script>

<div id="data-import-page" class="onboarding-page" class:visible inert={!visible} data-page="DataImport">
    <div class="column" data-scrim>
        <div class="scrollable-page" use:scrollFades>
            <PageHeader
                title={s.dataImport.title}
                subtitle={s.dataImport.subtitle}
                Icon={IconTransferIn}
            />
            <div class="page-content">
                <CargoReceipt />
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
                    <SignIns />
                    {#if platform.is.macos && $run.phase !== "running" && $chosenProfiles.size}
                        <ImportHeadsUp safari={false} keychain={keychainNeeded} />
                    {/if}
                    {#if showMacNotice}
                        <MacImportNotice />
                    {/if}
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
</style>
