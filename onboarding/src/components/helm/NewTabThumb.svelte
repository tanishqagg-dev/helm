<script lang="ts">
    import type { NewTabBg } from "../../lib/look";
    import HelmGlyph from "./HelmGlyph.svelte";

    // A small, live picture of the new tab with one background. Where the
    // browser allows it (helmNewTabPreview), it's the real new tab page in
    // a frame at the window's size, scaled down: what the user will see,
    // light or dark. Under it, and in its place on older browsers, a drawing
    // with the colours of the new tab's own Customize swatches.

    type Props = {
        bg: NewTabBg;
        /** chrome://new-tab-page/#preview&s=…, or "" for the drawing only. */
        src: string;
        /** The window's size, so the frame lays out like the real new tab. */
        viewport: { w: number; h: number };
    };
    const { bg, src: look, viewport }: Props = $props();
    // A still frame: three animated new tabs on one screen would cost CPU for
    // nothing (newtab.js draws the glow's still frame for #preview&still).
    const src = $derived(look ? `${look}&still` : "");

    let width = $state(0);
    let loadedSrc = $state("");
    const scale = $derived(width && viewport.w ? width / viewport.w : 0);
</script>

<span
    class={["thumb", bg]}
    style:aspect-ratio={`${viewport.w} / ${viewport.h}`}
    bind:clientWidth={width}
    aria-hidden="true"
>
    <span class="drawn">
        <span class="logo"><HelmGlyph color={bg === "paper" ? "#17171a" : undefined} /></span>
        <span class="search"></span>
        <span class="tiles"><i></i><i></i><i></i><i></i><i></i></span>
    </span>
    {#if src && scale}
        {#key src}
            <iframe
                class:loaded={loadedSrc === src}
                {src}
                title=""
                tabindex="-1"
                inert
                style:width={`${viewport.w}px`}
                style:height={`${viewport.h}px`}
                style:scale={scale}
                onload={() => (loadedSrc = src)}
            ></iframe>
        {/key}
    {/if}
</span>

<style>
    .thumb {
        position: relative;
        display: block;
        width: 100%;
        overflow: hidden;
        border-radius: 9px;
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.14);
        isolation: isolate;
    }

    /* The new tab's own swatch colours (newtab.css, .pv-*). */
    .aurora {
        background:
            radial-gradient(130% 75% at 50% 125%, #ffc21a 0%, #ff2d3a 28%, #7b3bff 52%, transparent 78%),
            #0b0b0d;
    }

    .plain {
        background: #18181b;
    }

    .paper {
        background:
            radial-gradient(130% 70% at 50% 130%, #ffd3a8 0%, #f6b3d8 35%, #c9c4ff 55%, transparent 80%),
            #f7f5f0;
    }

    .drawn {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 7%;
        padding-bottom: 6%;
    }

    .logo {
        width: 11%;
        aspect-ratio: 1;
    }

    .search {
        width: 52%;
        height: 10%;
        border-radius: 999px;
        background: rgb(10 10 12 / 0.5);
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.22);
    }

    .tiles {
        display: flex;
        gap: 4%;
        width: 44%;
        justify-content: center;

        & i {
            flex: 1;
            aspect-ratio: 1;
            border-radius: 22%;
            background: rgb(247 245 240 / 0.14);
        }
    }

    .paper .search {
        background: rgb(255 255 255 / 0.8);
        box-shadow: inset 0 0 0 1px rgb(23 23 26 / 0.14);
    }

    .paper .tiles i {
        background: rgb(23 23 26 / 0.1);
    }

    iframe {
        position: absolute;
        top: 0;
        left: 0;
        z-index: 1;
        border: 0;
        transform-origin: 0 0;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.3s;

        &.loaded {
            opacity: 1;
        }
    }

    @media (prefers-reduced-motion: reduce) {
        iframe {
            transition: none;
        }
    }
</style>
