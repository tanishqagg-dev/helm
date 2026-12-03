<script lang="ts">
    import type { NewTabBg } from "../../lib/look";
    import HelmGlyph from "./HelmGlyph.svelte";

    // A small drawing of the new tab with one background, in the colours of
    // the new tab's own Customize swatches (newtab.css, .pv-*). It's the
    // guaranteed first paint (launch review, item 13): the three choices
    // always look different, with nothing to load. The real page shows in
    // the step's "Preview only" frame (NewTabPreview).

    type Props = {
        bg: NewTabBg;
        /** Width / height of the picture. */
        aspect?: number;
    };
    const { bg, aspect = 16 / 10 }: Props = $props();
</script>

<span class={["thumb", bg]} style:aspect-ratio={aspect} aria-hidden="true">
    <span class="drawn">
        <span class="logo"><HelmGlyph color={bg === "paper" ? "#17171a" : undefined} /></span>
        <span class="search"></span>
        <span class="tiles"><i></i><i></i><i></i><i></i><i></i></span>
    </span>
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
</style>
