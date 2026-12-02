<script lang="ts">
    import { s } from "../../lib/strings";
    import { platform } from "../../lib/platform";
    import type { Preset } from "../../lib/presets";
    import GlowSwatch from "./GlowSwatch.svelte";
    import HelmGlyph from "./HelmGlyph.svelte";

    // Three small drawings for a "Work like…" card (track 9, O4): the tab
    // layout, what ⌘T opens and the new tab look. Drawn from the preset's
    // own values, so they can't drift from what applying it does.

    type Props = { preset: Preset };
    const { preset }: Props = $props();

    type NtpSettings = { bg?: string; mode?: string; rows?: number; logo?: boolean };

    const v = $derived(preset.values);
    // 0 tabs on top, 1 tabs and address in one row, 2 sidebar.
    const layout = $derived(Number(v["helium.browser.layout"] ?? 2));
    const toolbarInSidebar = $derived(v["helium.helm.look.compact"] === true);
    const favouritesOnTop = $derived(v["helium.helm.look.favourites"] === 0);
    const searchCard = $derived(v["helium.helm.look.new_tab_card"] === true);
    const ntp = $derived((v["helium.helm.ntp.settings"] ?? {}) as NtpSettings);
    const glowBg = $derived((ntp.bg ?? "auto") !== "plain");
    const tiles = $derived(ntp.mode === "hidden" ? 0 : ntp.mode === "folder" ? 1 : Math.max(1, ntp.rows ?? 1));
    const folderTiles = $derived(ntp.mode === "folder");
    const showLogo = $derived(ntp.logo !== false);

    const shortcut = platform.is.macos ? "⌘T" : "Ctrl+T";
</script>

{#snippet chrome()}
    {#if layout === 2}
        <span class="side">
            {#if toolbarInSidebar}<span class="url-s"></span>{/if}
            {#if favouritesOnTop}<span class="favs"><i></i><i></i><i></i></span>{/if}
            <span class="tab on"></span><span class="tab"></span><span class="tab"></span>
        </span>
        {#if !toolbarInSidebar}<span class="bar beside"><span class="url"></span></span>{/if}
    {:else if layout === 1}
        <span class="bar one-row">
            <span class="tab on wide"><span class="url-in"></span></span><span class="tab"></span><span class="tab"></span>
        </span>
    {:else}
        <span class="strip"><span class="tab on"></span><span class="tab"></span><span class="tab"></span></span>
        <span class="bar"><span class="url"></span></span>
    {/if}
{/snippet}

{#snippet newTab()}
    <span class="ntp" class:plain={!glowBg}>
        {#if glowBg}<span class="glow"><GlowSwatch /></span>{/if}
        {#if showLogo}<span class="logo"><HelmGlyph /></span>{/if}
        <span class="search"></span>
        {#if tiles}
            <span class="tiles" class:folder={folderTiles}>
                {#each Array(tiles * 4) as _, i (i)}<i></i>{/each}
            </span>
        {/if}
    </span>
{/snippet}

<div class="schematic" aria-hidden="true">
    <figure>
        <span class={["win", `layout-${layout}`]}>
            <span class="lights"><i></i><i></i><i></i></span>
            {@render chrome()}
            <span class="page"><i></i><i></i><i class="s"></i><i></i></span>
        </span>
        <figcaption>{s.look.panelTabs}</figcaption>
    </figure>
    <figure>
        <span class={["win", `layout-${layout}`]}>
            <span class="lights"><i></i><i></i><i></i></span>
            {@render chrome()}
            {#if searchCard}
                <span class="page dim"><i></i><i></i><i class="s"></i><i></i></span>
                <span class="card"><span class="search"></span><i></i><i></i><i class="s"></i></span>
            {:else}
                <span class="content">{@render newTab()}</span>
            {/if}
        </span>
        <figcaption class="mono">{shortcut}</figcaption>
    </figure>
    <figure>
        <span class="win bare">
            <span class="content full">{@render newTab()}</span>
        </span>
        <figcaption>{s.look.panelNewTab}</figcaption>
    </figure>
</div>

<style>
    .schematic {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
        width: 100%;
    }

    figure {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin: 0;
    }

    figcaption {
        font-size: 12px;
        font-weight: 500;
        text-align: center;
        color: var(--secondary);

        &.mono {
            font-family: var(--font);
            letter-spacing: 0.02em;
        }
    }

    /* A tiny window, in % of its box, so it scales with the card. */
    .win {
        position: relative;
        display: block;
        aspect-ratio: 16 / 10.5;
        overflow: hidden;
        border-radius: 8px;
        background: #1b1b21;
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.14);

        & > span {
            position: absolute;
        }
    }

    .lights {
        left: 4%;
        top: 5%;
        z-index: 3;
        display: flex;
        gap: 2px;

        & i {
            width: 4px;
            height: 4px;
            border-radius: 50%;
            background: rgb(247 245 240 / 0.3);
        }
    }

    .tab {
        display: block;
        height: 5px;
        border-radius: 2px;
        background: rgb(247 245 240 / 0.16);

        &.on {
            background: rgb(247 245 240 / 0.42);
        }
    }

    /* Sidebar */
    .side {
        left: 0;
        top: 0;
        bottom: 0;
        width: 27%;
        padding: 18% 5% 0;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        gap: 4px;
        background: #141418;
        box-shadow: inset -1px 0 0 rgb(247 245 240 / 0.08);
    }

    .url-s {
        display: block;
        height: 6px;
        border-radius: 3px;
        background: rgb(247 245 240 / 0.2);
        margin-bottom: 2px;
    }

    .favs {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 2px;
        margin-bottom: 2px;

        & i {
            height: 7px;
            border-radius: 2px;
            background: rgb(247 245 240 / 0.22);
        }
    }

    .bar {
        left: 0;
        right: 0;
        top: 15%;
        height: 14%;
        display: flex;
        align-items: center;
        padding: 0 5%;
        box-sizing: border-box;
        background: #202027;
        box-shadow: inset 0 -1px 0 rgb(247 245 240 / 0.08);

        &.beside {
            left: 27%;
            top: 0;
            height: 16%;
        }

        &.one-row {
            top: 0;
            height: 17%;
            padding-left: 22%;
            gap: 3px;

            & .tab {
                flex: 1;
                height: 7px;
            }

            & .wide {
                flex: 2.2;
                display: flex;
                align-items: center;
                padding-left: 3px;
            }
        }
    }

    .url {
        display: block;
        width: 100%;
        height: 6px;
        border-radius: 3px;
        background: rgb(247 245 240 / 0.2);
    }

    .url-in {
        display: block;
        width: 55%;
        height: 2px;
        border-radius: 1px;
        background: rgb(247 245 240 / 0.7);
    }

    .strip {
        left: 0;
        right: 0;
        top: 0;
        height: 15%;
        display: flex;
        align-items: center;
        gap: 3px;
        padding-left: 22%;
        box-sizing: border-box;

        & .tab {
            width: 18%;
            height: 6px;
        }
    }

    /* Page content: where the layout leaves room. */
    .page, .content {
        right: 0;
        bottom: 0;
        top: 29%;
        left: 0;
    }

    .layout-2 .page, .layout-2 .content {
        left: 27%;
        top: 16%;
    }

    .layout-2:has(.url-s) .page, .layout-2:has(.url-s) .content {
        top: 0;
    }

    .layout-1 .page, .layout-1 .content {
        top: 17%;
    }

    .content.full {
        inset: 0;
    }

    .page {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 9% 9%;
        box-sizing: border-box;
        background: #26262e;

        & i {
            display: block;
            height: 3px;
            width: 80%;
            border-radius: 2px;
            background: rgb(247 245 240 / 0.2);
        }

        & .s {
            width: 50%;
        }

        &.dim {
            filter: brightness(0.6);
        }
    }

    .card {
        left: 50%;
        top: 50%;
        translate: -50% -42%;
        width: 52%;
        display: flex;
        flex-direction: column;
        gap: 3px;
        padding: 4px;
        border-radius: 5px;
        background: #2f2f38;
        box-shadow: 0 6px 14px rgb(0 0 0 / 0.5), inset 0 0 0 1px rgb(247 245 240 / 0.2);

        & .search {
            width: 100%;
            height: 7px;
            margin: 0;
        }

        & i {
            display: block;
            height: 2px;
            width: 80%;
            border-radius: 1px;
            background: rgb(247 245 240 / 0.25);
        }

        & .s {
            width: 55%;
        }
    }

    .ntp {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 6%;
        overflow: hidden;
        background: #0e0e12;

        &.plain {
            background: #232329;
        }
    }

    .glow {
        position: absolute;
        inset: 0;
        opacity: 0.9;
    }

    .logo {
        position: relative;
        width: 11%;
        aspect-ratio: 1;
    }

    .search {
        position: relative;
        display: block;
        width: 56%;
        height: 9%;
        min-height: 5px;
        border-radius: 999px;
        background: rgb(10 10 12 / 0.55);
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.3);
    }

    .tiles {
        position: relative;
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 3px;
        width: 44%;

        & i {
            aspect-ratio: 1.3;
            border-radius: 2px;
            background: rgb(247 245 240 / 0.18);
        }

        &.folder i {
            aspect-ratio: 1;
            border-radius: 50%;
            background: rgb(247 245 240 / 0.28);
        }
    }
</style>
