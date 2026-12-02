<script lang="ts">
    import { Button, IconCheck, Spinner } from "@imput/helium-prism";
    import { s } from "../lib/strings";
    import { importDiscovery } from "../lib/browser";
    import { findBrowsers } from "../lib/cargo";

    import ImportNotice from "./ImportNotice.svelte";

    // The consent prompt, said plainly (track 9, F2 and F4): nothing is read
    // until "Find my browsers". If detection fails, one Retry.
    const busy = $derived(
        $importDiscovery.status === "loading" || $importDiscovery.status === "loaded"
    );
    const failed = $derived($importDiscovery.status === "error");
</script>

<ImportNotice title={s.dataImport.promptTitle} role={failed ? "alert" : undefined}>
    <p>{failed ? s.dataImport.discoveryError : s.dataImport.promptPermission}</p>

    {#snippet action()}
        <Button primary disabled={busy} onclick={findBrowsers} data-autofocus>
            {#if busy}
                <Spinner size={18} />
            {:else if !failed}
                <IconCheck />
            {/if}
            {failed ? s.dataImport.retry : s.dataImport.allow}
        </Button>
    {/snippet}
</ImportNotice>
