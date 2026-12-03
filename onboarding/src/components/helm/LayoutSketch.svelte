<script lang="ts">
    import type { Tabs } from "../../lib/look";

    // A small drawing of the window for a Tabs choice on Pick your look.
    // Compact moves the pieces: with the sidebar the toolbar slides into it,
    // with top tabs the address field moves into the tab row.

    type Props = { tabs: Tabs; compact: boolean };
    const { tabs, compact }: Props = $props();

    type Rect = { l: number; t: number; w: number; h: number };
    const r = (l: number, t: number, w: number, h: number): Rect => ({ l, t, w, h });

    // Every piece, in % of the window.
    const parts = $derived.by(() => {
        if (tabs === "sidebar") {
            return compact
                ? {
                    side: r(0, 0, 27, 100),
                    bar: r(27, 0, 73, 0),
                    url: r(4, 17, 19, 8),
                    tabs: [0, 1, 2, 3].map(i => r(4, 31 + i * 12, 19, 8)),
                    page: r(27, 0, 73, 100),
                }
                : {
                    side: r(0, 0, 27, 100),
                    bar: r(27, 0, 73, 17),
                    url: r(31, 4.5, 65, 8),
                    tabs: [0, 1, 2, 3].map(i => r(4, 20 + i * 12, 19, 8)),
                    page: r(27, 17, 73, 83),
                };
        }
        return compact
            ? {
                side: r(0, 0, 0, 100),
                bar: r(0, 16, 100, 0),
                url: r(25, 6.5, 22, 3),
                tabs: [r(21, 3.5, 30, 9), r(53, 3.5, 20, 9), r(75, 3.5, 20, 9), r(97, 3.5, 0, 9)],
                page: r(0, 16, 100, 84),
            }
            : {
                side: r(0, 0, 0, 100),
                bar: r(0, 15, 100, 15),
                url: r(4, 18.5, 92, 8),
                tabs: [r(21, 3, 24, 9), r(47, 3, 24, 9), r(73, 3, 22, 9), r(97, 3, 0, 9)],
                page: r(0, 30, 100, 70),
            };
    });

    const box = (x: Rect) => `left:${x.l}%;top:${x.t}%;width:${x.w}%;height:${x.h}%`;
</script>

<span class="win" aria-hidden="true">
    <span class="page" style={box(parts.page)}><i></i><i></i><i class="s"></i><i></i></span>
    <span class="side" style={box(parts.side)}></span>
    <span class="bar" style={box(parts.bar)}></span>
    {#each parts.tabs as tab, i (i)}
        <span class="tab" class:on={i === 0} style={box(tab)} style:--i={i}></span>
    {/each}
    <span class="url" class:in-tab={tabs === "top" && compact} style={box(parts.url)}></span>
    <span class="lights"><i></i><i></i><i></i></span>
</span>

<style>
    .win {
        --move: 0.6s cubic-bezier(0.34, 1.2, 0.64, 1);
        position: relative;
        display: block;
        aspect-ratio: 16 / 10.5;
        overflow: hidden;
        border-radius: 8px;
        background: #202027;
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.16);

        & > span {
            position: absolute;
            transition:
                left var(--move), top var(--move),
                width var(--move), height var(--move),
                opacity 0.3s;
        }
    }

    .lights {
        left: 4.5%;
        top: 5.5%;
        display: flex;
        gap: 2px;

        & i {
            width: 4px;
            height: 4px;
            border-radius: 50%;
            background: rgb(247 245 240 / 0.34);
        }
    }

    .side {
        background: #16161b;
        box-shadow: inset -1px 0 0 rgb(247 245 240 / 0.1);
    }

    .bar {
        background: #2a2a32;
        box-shadow: inset 0 -1px 0 rgb(247 245 240 / 0.08);
    }

    .url {
        border-radius: 999px;
        background: rgb(247 245 240 / 0.22);

        &.in-tab {
            background: rgb(247 245 240 / 0.6);
        }
    }

    .tab {
        border-radius: 3px;
        background: rgb(247 245 240 / 0.14);
        transition-delay: calc(var(--i) * 30ms) !important;

        &.on {
            background: rgb(247 245 240 / 0.34);
        }
    }

    .page {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 7% 8%;
        box-sizing: border-box;
        background: #2f2f38;

        & i {
            display: block;
            flex: none;
            height: 3px;
            width: 78%;
            border-radius: 2px;
            background: rgb(247 245 240 / 0.2);
        }

        & .s {
            width: 50%;
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .win > span {
            transition: none !important;
        }
    }
</style>
