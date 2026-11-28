<script lang="ts">
    import { s } from "../lib/strings";
    import { currentPage } from "../lib/onboarding-flow";
    import { HELIUM_LAYOUT, helmPrefs, layout as layoutPref, setHelmPref, setLayout } from "../lib/browser";
    import { pointOf, react } from "../lib/stage";
    import GlowSwatch from "../components/helm/GlowSwatch.svelte";
    import PageHeader from "../components/PageHeader.svelte";
    import HelmGlyph from "../components/helm/HelmGlyph.svelte";

    const visible = $derived($currentPage === "HelmLook");
    // The layout is Helium's own pref. "Compact" means two different things:
    // with top tabs it's layout 1 (slim toolbar); with vertical tabs it's
    // helm.look.compact (toolbar inside the sidebar). Each is written only in
    // its own layout, so one never turns on the other.
    const vertical = $derived($layoutPref === HELIUM_LAYOUT.vertical);
    const topCompact = $derived($layoutPref === HELIUM_LAYOUT.compact);
    const sidebarCompact = $derived($helmPrefs["helm.look.compact"]);
    const compact = $derived(vertical ? sidebarCompact : topCompact);
    const glowNtp = $derived($helmPrefs["helm.look.ntp_glow"]);
    // Remembers top-tab compact while the user tries vertical and comes back.
    let lastTopCompact = $state<boolean | null>(null);


    type Rect = { l: number; t: number; w: number; h: number };
    const r = (l: number, t: number, w: number, h: number): Rect => ({ l, t, w, h });

    // Every piece of the preview window, in % of the window, per layout.
    const layout = $derived.by(() => {
        if (vertical && compact) {
            const side = 24;
            return {
                side: r(0, 8, side, 92),
                bar: r(side, 8, 100 - side, 0),
                url: r(1.5, 10, side - 3, 6),
                tabs: [0, 1, 2].map(i => r(1.5, 19 + i * 9.5, side - 3, 7.5)),
                content: r(side, 8, 100 - side, 92),
            };
        }
        if (vertical) {
            const side = 24;
            return {
                side: r(0, 8, side, 92),
                bar: r(side, 8, 100 - side, 11),
                url: r(side + 2, 10.5, 100 - side - 4, 6),
                tabs: [0, 1, 2].map(i => r(1.5, 13 + i * 9.5, side - 3, 7.5)),
                content: r(side, 19, 100 - side, 81),
            };
        }
        const tabW = compact ? 18 : 24;
        return {
            side: r(0, 8, 0, 92),
            bar: compact ? r(0, 8, 100, 0) : r(0, 8, 100, 11),
            url: compact ? r(64, 1.2, 33, 5.6) : r(2, 10.5, 96, 6),
            tabs: [0, 1, 2].map(i => r(11 + i * (tabW + 1), 1.2, tabW, 5.6)),
            content: compact ? r(0, 8, 100, 92) : r(0, 19, 100, 81),
        };
    });

    const box = (x: Rect) =>
        `left:${x.l}%;top:${x.t}%;width:${x.w}%;height:${x.h}%`;

    const setTabs = (v: boolean, e: Event) => {
        if (v === vertical) return;
        if (v) {
            lastTopCompact = topCompact;
            setLayout(HELIUM_LAYOUT.vertical);
        } else {
            setLayout(lastTopCompact ? HELIUM_LAYOUT.compact : HELIUM_LAYOUT.classic);
        }
        react("look-change", pointOf(e));
    };

    const onTabsKey = (e: KeyboardEvent) => {
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
        e.preventDefault();
        const v = !vertical;
        setTabs(v, e);
        const target = (e.currentTarget as HTMLElement)
            .querySelector<HTMLElement>(`[data-vertical="${v}"]`);
        target?.focus();
    };

    const flipCompact = (e: Event) => {
        if (vertical) {
            setHelmPref("helm.look.compact", !sidebarCompact);
        } else {
            setLayout(topCompact ? HELIUM_LAYOUT.classic : HELIUM_LAYOUT.compact);
        }
        react("look-change", pointOf(e));
    };

    const flipGlow = (e: Event) => {
        setHelmPref("helm.look.ntp_glow", !glowNtp);
        react("look-change", pointOf(e));
    };
</script>

<div id="helm-look-page" class="onboarding-page" class:visible data-page="HelmLook">
    <div class="scrollable-page wide" data-scrim>
        <PageHeader
            eyebrow={s.ai.eyebrow}
            title={s.look.title}
            subtitle={s.look.subtitle}
        />

        <div class="look">
            <div class="preview" role="img" aria-label={s.look.preview}>
                <div class="win">
                    <span class="lights"><i></i><i></i><i></i></span>
                    <div class="side" style={box(layout.side)}></div>
                    <div class="bar" style={box(layout.bar)}>
                        <span class="nav"><i></i><i></i><i></i></span>
                    </div>
                    <div class="url" style={box(layout.url)}><i></i></div>
                    {#each layout.tabs as tab, i}
                        <div class="tab" class:active={i === 0} style={box(tab)} style:--i={i}>
                            <b></b><i></i>
                        </div>
                    {/each}
                    <div class="content" class:glow={glowNtp} style={box(layout.content)}>
                        <div class="ntp-glow"><GlowSwatch /></div>
                        <div class="ntp">
                            <div class="ntp-logo"><HelmGlyph /></div>
                            <div class="ntp-search"></div>
                            <div class="ntp-tiles"><i></i><i></i><i></i><i></i></div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="controls">
                <div class="control">
                    <span class="label">{s.look.tabsTitle}</span>
                    <!-- svelte-ignore a11y_interactive_supports_focus -->
                    <div class="segmented" role="radiogroup" aria-label={s.look.tabsTitle} onkeydown={onTabsKey}>
                        <span class="thumb" class:right={!vertical} aria-hidden="true"></span>
                        <button
                            role="radio"
                            aria-checked={vertical}
                            tabindex={vertical ? 0 : -1}
                            data-vertical="true"
                            onclick={(e) => setTabs(true, e)}
                        >
                            <svg viewBox="0 0 20 16" aria-hidden="true"><rect x="1" y="1" width="18" height="14" rx="3" /><path d="M7 1v14" /></svg>
                            {s.look.tabsVertical}
                        </button>
                        <button
                            role="radio"
                            aria-checked={!vertical}
                            tabindex={vertical ? -1 : 0}
                            data-vertical="false"
                            onclick={(e) => setTabs(false, e)}
                        >
                            <svg viewBox="0 0 20 16" aria-hidden="true"><rect x="1" y="1" width="18" height="14" rx="3" /><path d="M1 6h18" /></svg>
                            {s.look.tabsHorizontal}
                        </button>
                    </div>
                </div>

                <button
                    class="switch-row"
                    role="switch"
                    aria-checked={compact}
                    onclick={flipCompact}
                >
                    <span class="text">
                        <span class="title">{vertical ? s.look.compactSidebarTitle : s.look.compactTitle}</span>
                        <span class="desc">{vertical ? s.look.compactSidebarDesc : s.look.compactDesc}</span>
                    </span>
                    <span class="switch" class:on={compact} aria-hidden="true"><span></span></span>
                </button>

                <button class="switch-row" role="switch" aria-checked={glowNtp} onclick={flipGlow}>
                    <span class="text">
                        <span class="title">{s.look.glowTitle}</span>
                        <span class="desc">{s.look.glowDesc}</span>
                    </span>
                    <span class="switch" class:on={glowNtp} aria-hidden="true"><span></span></span>
                </button>
            </div>
        </div>
    </div>
</div>

<style>
    .wide {
        max-width: 940px;
    }

    .look {
        display: grid;
        grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
        gap: 18px;
        width: 100%;
        margin-top: 30px;
        text-align: left;
    }

    .preview {
        padding: 10px;
        border-radius: 22px;
        background: var(--card-bg);
        box-shadow: inset 0 0 0 1px var(--card-line);
        animation: card-in 0.8s var(--ease-out) 0.3s both;
    }

    .win {
        --move: 0.75s cubic-bezier(0.34, 1.25, 0.64, 1);
        position: relative;
        aspect-ratio: 16 / 10.5;
        overflow: hidden;
        border-radius: 14px;
        background: #1b1b21;
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.1);

        & > div {
            position: absolute;
            transition:
                left var(--move), top var(--move),
                width var(--move), height var(--move),
                opacity 0.4s, background-color 0.4s;
        }
    }

    .lights {
        position: absolute;
        left: 3%;
        top: 3.2%;
        display: flex;
        gap: 4px;
        z-index: 3;

        & i {
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: rgb(247 245 240 / 0.25);
        }
    }

    .side {
        background: #17171c;
        box-shadow: inset -1px 0 0 rgb(247 245 240 / 0.06);
    }

    .bar {
        overflow: hidden;
        background: #1b1b21;
        box-shadow: inset 0 -1px 0 rgb(247 245 240 / 0.06);
    }

    .nav {
        display: none;
    }

    .url {
        z-index: 2;
        border-radius: 999px;
        background: rgb(247 245 240 / 0.09);
        display: flex;
        align-items: center;
        padding-left: 8px;

        & i {
            width: 30%;
            height: 3px;
            border-radius: 2px;
            background: rgb(247 245 240 / 0.35);
        }
    }

    .tab {
        z-index: 2;
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 0 7px;
        border-radius: 7px;
        transition-delay: calc(var(--i) * 45ms) !important;

        & b {
            flex: none;
            width: 7px;
            height: 7px;
            border-radius: 2px;
            background: rgb(247 245 240 / 0.35);
        }

        & i {
            height: 3px;
            width: 60%;
            border-radius: 2px;
            background: rgb(247 245 240 / 0.25);
        }

        &.active {
            background: rgb(247 245 240 / 0.12);

            & b {
                background: var(--ember);
            }
        }
    }

    .content {
        overflow: hidden;
        background: #0e0e12;

    }

    .ntp-glow {
        position: absolute;
        inset: 0;
        opacity: 0;
        transition: opacity 0.5s;
    }

    .content.glow .ntp-glow {
        opacity: 1;
    }

    .ntp {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 9%;
    }

    .ntp-logo {
        width: 11%;
        aspect-ratio: 1;
        opacity: 0.95;
        transition: opacity 0.4s;
    }

    .content:not(.glow) .ntp-logo {
        opacity: 0.4;
    }

    .ntp-search {
        width: 52%;
        height: 9%;
        border-radius: 999px;
        background: rgb(10 10 12 / 0.45);
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.18);
    }

    .ntp-tiles {
        display: flex;
        gap: 4%;
        width: 44%;
        justify-content: center;

        & i {
            width: 16%;
            aspect-ratio: 1;
            border-radius: 6px;
            background: rgb(247 245 240 / 0.1);
        }
    }

    .controls {
        display: flex;
        flex-direction: column;
        gap: 10px;
        animation: card-in 0.8s var(--ease-out) 0.4s both;
    }

    .control {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 14px;
        border-radius: 18px;
        background: var(--card-bg);
        box-shadow: inset 0 0 0 1px var(--card-line);
    }

    .label {
        font-size: 15px;
        font-weight: 580;
    }

    .segmented {
        position: relative;
        display: grid;
        grid-template-columns: 1fr 1fr;
        padding: 4px;
        border-radius: 14px;
        background: rgb(247 245 240 / 0.07);

        & button {
            position: relative;
            z-index: 1;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            min-height: 38px;
            border-radius: 10px;
            font-size: 14.5px;
            font-weight: 540;
            color: var(--secondary);
            background: none;
            transition: color 0.3s;

            &[aria-checked="true"] {
                color: var(--ink);
            }
        }

        & svg {
            width: 18px;
            height: 15px;
            fill: none;
            stroke: currentColor;
            stroke-width: 1.6;
        }
    }

    .thumb {
        position: absolute;
        top: 4px;
        bottom: 4px;
        left: 4px;
        width: calc(50% - 4px);
        border-radius: 10px;
        background: var(--paper);
        transition: translate 0.5s var(--ease-spring);

        &.right {
            translate: 100% 0;
        }
    }

    .switch-row {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 14px 16px;
        border-radius: 18px;
        text-align: left;
        background: var(--card-bg);
        box-shadow: inset 0 0 0 1px var(--card-line);
        transition: background-color 0.3s;
    }

    @media (hover: hover) {
        .switch-row:hover {
            background: var(--card-bg-hover);
        }
    }

    .text {
        display: flex;
        flex-direction: column;
        gap: 3px;
        flex: 1;
    }

    .title {
        font-size: 15px;
        font-weight: 580;
        color: var(--paper);
    }

    .desc {
        font-size: 13.5px;
        color: var(--secondary);
    }

    .switch {
        flex: none;
        width: 38px;
        height: 22px;
        padding: 3px;
        border-radius: 999px;
        background: rgb(247 245 240 / 0.18);
        transition: background-color 0.25s;

        & span {
            display: block;
            width: 16px;
            height: 16px;
            border-radius: 50%;
            background: var(--paper);
            transition: translate 0.35s var(--ease-spring), background-color 0.25s;
        }

        &.on {
            background: var(--paper);

            & span {
                translate: 16px 0;
                background: var(--ink);
            }
        }
    }

    @keyframes card-in {
        from {
            opacity: 0;
            transform: perspective(800px) rotateX(-20deg) translateY(24px);
        }
    }

    @media (max-width: 760px) {
        .look {
            grid-template-columns: 1fr;
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .win > div, .thumb, .switch span {
            transition: none !important;
        }

        .preview, .controls {
            animation: none;
        }
    }
</style>
