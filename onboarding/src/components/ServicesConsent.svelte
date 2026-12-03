<script lang="ts">
    import { tick } from "svelte";
    import { CardLink } from "@imput/helium-prism";
    import { s } from "../lib/strings";
    import { platform } from "../lib/platform";
    import { preferences as pr } from "../lib/browser";
    import PreferenceToggle from "./PreferenceToggle.svelte";
    import { revealTop } from "../lib/scroll";

    // Helm services consent, on Welcome (track 9; launch review, item 6). The
    // main switch sits above both of Welcome's buttons, with what it covers
    // and, plainly, what turning it off costs: Helm stops updating itself.
    // Only the per-service switches sit behind Details. Both buttons take the
    // switches as shown and set services.user_consented, so nothing runs that
    // the user didn't see.

    const servicesEnabled = $derived($pr["services.enabled"]);
    let open = $state(false);
    let details = $state<HTMLDivElement>();
    const detailsId = $props.id();

    const services = ([
        {
            title: s.services.extensionsTitle,
            desc: s.services.extensionsDesc,
            prefName: "services.ext_proxy",
            available: !platform.is.android,
        },
        {
            title: s.services.bangsTitle,
            desc: s.services.bangsDesc,
            prefName: "services.bangs",
            available: true,
        },
        {
            title: s.services.ublockTitle,
            desc: s.services.ublockDesc,
            prefName: "services.ublock_assets",
            available: !platform.is.android,
        },
        {
            title: platform.is.linux
                ? s.services.autoupdatesTitleLinux
                : s.services.autoupdatesTitle,
            desc: platform.is.linux
                ? s.services.autoupdatesDescLinux
                : s.services.autoupdatesDesc,
            prefName: "services.browser_updates",
            available: !platform.is.android,
        },
        {
            title: s.services.spellcheckTitle,
            desc: s.services.spellcheckDesc,
            prefName: "services.spellcheck_files",
            available: !platform.is.android && !platform.is.macos,
        },
    ] as const).filter(service => service.available);

    const toggleDetails = async () => {
        open = !open;
        if (!open) return;
        await tick();
        revealTop(details);
    };
</script>

<section class="services" aria-label={s.services.title}>
    <PreferenceToggle
        title={s.services.connectionTitle}
        desc={servicesEnabled === false ? s.services.connectionOffDesc : s.services.connectionDesc}
        prefName="services.enabled"
    />
    <button
        class="details-toggle"
        aria-expanded={open}
        aria-controls={detailsId}
        onclick={toggleDetails}
    >
        {s.services.details}
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg>
    </button>
    {#if open}
        <div id={detailsId} class="details" bind:this={details}>
            {#each services as service (service.prefName)}
                <PreferenceToggle
                    title={service.title}
                    desc={service.desc}
                    prefName={service.prefName}
                    disabled={!servicesEnabled}
                />
            {/each}
            {#if !platform.is.android}
                <div class="instance-link" class:inactive={!servicesEnabled} inert={!servicesEnabled}>
                    <CardLink
                        title={s.services.instanceTitle}
                        desc={s.services.instanceDesc}
                        href="chrome://settings/privacy/services"
                        disabled={!servicesEnabled}
                    />
                </div>
            {/if}
        </div>
    {/if}
</section>

<style>
    .services {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 6px;
        width: 100%;
        text-align: left;

        & :global(.toggle-button.card) {
            width: 100%;
            box-sizing: border-box;
        }
    }

    .details-toggle {
        align-self: flex-start;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        margin-left: 6px;
        padding: 6px 10px;
        border-radius: 10px;
        font-size: 13.5px;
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

    .details {
        display: flex;
        flex-direction: column;
        gap: 6px;
    }

    .instance-link {
        width: 100%;
        transition: opacity 0.3s;

        & :global(.card-link) {
            width: 100%;
            box-sizing: border-box;
        }

        &.inactive {
            opacity: 0.5;
        }
    }
</style>
