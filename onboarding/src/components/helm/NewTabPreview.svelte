<script lang="ts">
    import type { NewTabBg } from "../../lib/look";
    import { s } from "../../lib/strings";
    import NewTabThumb from "./NewTabThumb.svelte";

    // Pick your look's preview of the new tab (launch review, item 14): in
    // the step, next to the choices, so comparing two looks is one click
    // each. With helmNewTabPreview it's the real new tab page in a frame,
    // laid out at the window's size and scaled down; until it has loaded,
    // and on older browsers, the drawing. It's inert, and says so.

    type Props = {
        bg: NewTabBg;
        /** chrome://new-tab-page/#preview&s=…, or "" for the drawing only. */
        src: string;
        /** The window's size, so the frame lays out like the real new tab. */
        viewport: { w: number; h: number };
        /** Draw the new tab's still frame (Reduce Motion). */
        still: boolean;
    };
    const { bg, src: look, viewport, still }: Props = $props();
    const src = $derived(look ? `${look}${still ? "&still" : ""}` : "");

    let width = $state(0);
    let loadedSrc = $state("");
    const scale = $derived(width && viewport.w ? width / viewport.w : 0);
</script>

<figure class="preview" aria-label={s.look.previewLabel}>
    <span class="frame" style:aspect-ratio={`${viewport.w} / ${viewport.h}`} bind:clientWidth={width}>
        <NewTabThumb {bg} aspect={viewport.w / viewport.h} />
        {#if src && scale}
            {#key src}
                <iframe
                    class:loaded={loadedSrc === src}
                    {src}
                    title=""
                    tabindex="-1"
                    aria-hidden="true"
                    inert
                    style:width={`${viewport.w}px`}
                    style:height={`${viewport.h}px`}
                    style:scale={scale}
                    onload={() => (loadedSrc = src)}
                ></iframe>
            {/key}
        {/if}
        <span class="badge">{s.look.previewOnly}</span>
    </span>
</figure>

<style>
    .preview {
        margin: 0;
        width: 100%;
    }

    .frame {
        position: relative;
        display: block;
        width: 100%;
        overflow: hidden;
        border-radius: 12px;
        box-shadow:
            inset 0 0 0 1px rgb(247 245 240 / 0.16),
            0 18px 40px -24px rgb(0 0 0 / 0.7);
        isolation: isolate;

        & :global(.thumb) {
            position: absolute;
            inset: 0;
            border-radius: 0;
        }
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

    .badge {
        position: absolute;
        z-index: 2;
        top: 8px;
        left: 8px;
        padding: 3px 9px;
        border-radius: 999px;
        font-size: 11.5px;
        font-weight: 560;
        letter-spacing: 0.01em;
        color: var(--paper);
        text-shadow: none;
        background: rgb(12 12 17 / 0.72);
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.18);
    }

    @media (prefers-reduced-motion: reduce) {
        iframe {
            transition: none;
        }
    }
</style>
