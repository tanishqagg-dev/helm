<script lang="ts">
    import { Toggle } from "@imput/helium-prism";
    import { s } from "../lib/strings";
    import { scrollFades } from "../lib/scroll";
    import { arcImported, currentPage } from "../lib/onboarding-flow";
    import {
        compact,
        compactFor,
        flipCompact,
        NEW_TAB_LOOKS,
        newTabBg,
        pickNewTab,
        pickTabs,
        suggestLook,
        tabs,
        type NewTabBg,
        type Tabs,
    } from "../lib/look";
    import { hasNewTabPreview, newTabPreviewUrl, ntpSettings, prefsLoaded, searchEngines } from "../lib/browser";
    import { pointOf, react, reducedMotion } from "../lib/stage";
    import PageHeader from "../components/PageHeader.svelte";
    import LayoutSketch from "../components/helm/LayoutSketch.svelte";
    import NewTabThumb from "../components/helm/NewTabThumb.svelte";
    import NewTabPreview from "../components/helm/NewTabPreview.svelte";

    // Pick your look, after the owner's rework of track 9: two plain choices,
    // each with small pictures. Where the tabs sit (with one Compact switch
    // that moves the toolbar in the drawing), and the new tab's background:
    // three drawn swatches that always differ, next to a "Preview only" frame
    // of the real new tab (launch review, items 13 and 14). Every choice is
    // written the moment it's made (lib/look.ts).

    const visible = $derived($currentPage === "HelmLook");

    $effect(() => {
        if (visible) suggestLook();
    });

    const TABS: { id: Tabs; name: string; desc: string }[] = [
        { id: "sidebar", name: s.look.tabsSidebar, desc: s.look.tabsSidebarDesc },
        { id: "top", name: s.look.tabsTop, desc: s.look.tabsTopDesc },
    ];

    const NAME: Record<NewTabBg, string> = {
        aurora: s.look.newTabAurora,
        plain: s.look.newTabPlain,
        paper: s.look.newTabPaper,
    };
    const DESC: Record<NewTabBg, string> = {
        aurora: s.look.newTabAuroraDesc,
        plain: s.look.newTabPlainDesc,
        paper: s.look.newTabPaperDesc,
    };

    // The preview is the real new tab, laid out at the window's size.
    let innerWidth = $state(1280);
    let innerHeight = $state(800);
    const viewport = $derived({
        w: Math.max(640, innerWidth),
        h: Math.max(400, innerHeight),
    });

    // The chosen look (helm.ntp.settings with this bg), only while the step
    // is on screen.
    const canPreview = hasNewTabPreview();
    const engineName = $derived($searchEngines.find(e => e.default)?.name ?? "");
    const previewSrc = $derived(canPreview && visible ? newTabPreviewUrl($ntpSettings, engineName) : "");

    // The switch shows nothing until the browser has said what the prefs are.
    let shown = $state(false);
    $effect(() => {
        if (!$prefsLoaded || shown) return;
        const frame = requestAnimationFrame(() => (shown = true));
        return () => cancelAnimationFrame(frame);
    });

    const chooseTabs = (id: Tabs, e: Event) => {
        if (id !== $tabs) react("look-change", pointOf(e));
        pickTabs(id);
    };

    const chooseNewTab = (bg: NewTabBg, e: Event) => {
        if (bg !== $newTabBg) react("look-change", pointOf(e));
        pickNewTab(bg);
    };

    // Arrow keys move through a group and pick, like native radios.
    const arrows = <T extends string>(
        e: KeyboardEvent, ids: readonly T[], current: T, pick: (id: T) => void, attr: string,
    ) => {
        const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1
            : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        const i = Math.max(0, ids.indexOf(current));
        const next = ids[(i + dir + ids.length) % ids.length];
        pick(next);
        document.querySelector<HTMLElement>(`[${attr}="${next}"]`)?.focus();
    };

    const onTabsKeys = (e: KeyboardEvent) => arrows(
        e, TABS.map(t => t.id), $tabs, id => chooseTabs(id, e), "data-tabs");
    const onNewTabKeys = (e: KeyboardEvent) => arrows(
        e, NEW_TAB_LOOKS, $newTabBg, bg => chooseNewTab(bg, e), "data-bg");
</script>

<svelte:window bind:innerWidth bind:innerHeight />

<div id="helm-look-page" class="onboarding-page" class:visible inert={!visible} data-page="HelmLook">
    <div class="column look" data-scrim>
        <div class="scrollable-page" use:scrollFades>
            <PageHeader title={s.look.title} subtitle={s.look.subtitle} />

            <section aria-labelledby="look-tabs-title">
                <h3 id="look-tabs-title" class="section-title">{s.look.tabsTitle}</h3>
                <!-- svelte-ignore a11y_interactive_supports_focus -->
                <div class="choices two" role="radiogroup" aria-labelledby="look-tabs-title" onkeydown={onTabsKeys}>
                    {#each TABS as option (option.id)}
                        {@const chosen = $tabs === option.id}
                        <button
                            class="choice tabs-choice"
                            class:chosen
                            role="radio"
                            aria-checked={chosen}
                            aria-describedby={`look-tabs-${option.id}-desc`}
                            tabindex={chosen ? 0 : -1}
                            data-tabs={option.id}
                            data-autofocus={chosen || undefined}
                            onclick={(e) => chooseTabs(option.id, e)}
                        >
                            <span class="sketch">
                                <LayoutSketch tabs={option.id} compact={$compactFor[option.id]} />
                            </span>
                            <span class="text">
                                <span class="name">
                                    {option.name}
                                    <span class="check" aria-hidden="true">
                                        <svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" /></svg>
                                    </span>
                                </span>
                                <span class="desc" id={`look-tabs-${option.id}-desc`}>{option.desc}</span>
                            </span>
                        </button>
                    {/each}
                </div>

                <div class="compact">
                    <Toggle
                        class={{ pending: !shown }}
                        name={$tabs === "sidebar" ? s.look.compactSidebarName : s.look.compactTopName}
                        desc={$tabs === "sidebar" ? s.look.compactSidebarDesc : s.look.compactTopDesc}
                        checked={$compact}
                        disabled={!$prefsLoaded}
                        aria-busy={!$prefsLoaded}
                        onclick={(e) => {
                            // The switch is drawn from the prefs; flipCompact writes them.
                            e.preventDefault();
                            flipCompact();
                            react("look-change", pointOf(e));
                        }}
                    />
                </div>

                {#if $arcImported}
                    <p class="note" role="status">
                        {$tabs === "sidebar" ? s.look.spacesOn : s.look.spacesOff}
                    </p>
                {/if}
            </section>

            <section aria-labelledby="look-new-tab-title">
                <h3 id="look-new-tab-title" class="section-title">{s.look.newTabTitle}</h3>
                <div class="new-tab">
                    <!-- svelte-ignore a11y_interactive_supports_focus -->
                    <div class="bg-list" role="radiogroup" aria-labelledby="look-new-tab-title" onkeydown={onNewTabKeys}>
                        {#each NEW_TAB_LOOKS as bg (bg)}
                            {@const chosen = $newTabBg === bg}
                            <button
                                class="choice bg-choice"
                                class:chosen
                                role="radio"
                                aria-checked={chosen}
                                aria-describedby={`look-bg-${bg}-desc`}
                                tabindex={chosen ? 0 : -1}
                                data-bg={bg}
                                onclick={(e) => chooseNewTab(bg, e)}
                            >
                                <span class="swatch"><NewTabThumb {bg} /></span>
                                <span class="text">
                                    <span class="name">{NAME[bg]}</span>
                                    <span class="desc" id={`look-bg-${bg}-desc`}>{DESC[bg]}</span>
                                </span>
                                <span class="check" aria-hidden="true">
                                    <svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" /></svg>
                                </span>
                            </button>
                        {/each}
                    </div>
                    <NewTabPreview bg={$newTabBg} src={previewSrc} {viewport} still={$reducedMotion} />
                </div>
            </section>
        </div>
    </div>
</div>

<style>
    .column.look {
        max-width: 760px;
    }

    section {
        display: flex;
        flex-direction: column;
        gap: 10px;
        width: 100%;
        margin-top: 26px;
        text-align: left;

        & + section {
            margin-top: 24px;
        }
    }

    .choices {
        display: grid;
        gap: 10px;

        &.two {
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }

    }

    .choice {
        position: relative;
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 10px;
        border-radius: 18px;
        text-align: left;
        color: var(--paper);
        background: var(--row-fill);
        box-shadow: inset 0 0 0 1px var(--card-line);
        transition:
            background-color 0.3s var(--ease-out),
            box-shadow 0.3s var(--ease-out),
            transform 0.35s var(--ease-spring);

        &:active {
            transform: scale(0.99);
        }

        &.chosen {
            background: var(--row-fill-chosen);
            box-shadow: inset 0 0 0 1.5px var(--paper);
        }
    }

    @media (hover: hover) {
        .choice:not(.chosen):hover {
            background: var(--card-bg-hover);
            box-shadow: inset 0 0 0 1px var(--card-line-hover);
        }
    }

    .sketch {
        flex: none;
        width: 112px;
    }

    .text {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 3px;
        min-width: 0;
    }

    .name {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 16px;
        font-weight: 600;
        letter-spacing: -0.01em;
        color: var(--paper);
    }

    .desc {
        font-size: 13.5px;
        color: var(--secondary);
        text-wrap: pretty;
    }

    .new-tab {
        display: grid;
        grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
        gap: 14px;
        align-items: start;
    }

    .bg-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    .bg-choice {
        gap: 12px;
        padding: 8px 12px 8px 8px;

        & .swatch {
            flex: none;
            width: 64px;
        }

        & .name {
            font-size: 15px;
        }

        & .desc {
            font-size: 13px;
        }
    }

    .check {
        flex: none;
        display: grid;
        place-items: center;
        width: 20px;
        height: 20px;
        border-radius: 50%;
        box-shadow: inset 0 0 0 1.5px rgb(247 245 240 / 0.45);
        transition: background-color 0.2s, box-shadow 0.2s;

        & svg {
            width: 12px;
            height: 12px;
            fill: none;
            stroke: var(--ink);
            stroke-width: 2.4;
            stroke-linecap: round;
            stroke-linejoin: round;
            opacity: 0;
        }
    }

    .chosen .check {
        background: var(--paper);
        box-shadow: none;

        & svg {
            opacity: 1;
        }
    }

    .compact :global(.toggle-button.card) {
        width: 100%;
        box-sizing: border-box;
        padding: 12px 16px;
        border-radius: 16px;
    }

    .compact :global(.toggle-button h4) {
        font-size: 15px;
    }

    .compact :global(.toggle-button p) {
        font-size: 13.5px;
    }

    .note {
        font-size: 13.5px;
        color: var(--secondary);
        text-wrap: pretty;
    }

    @media (max-width: 720px) {
        .choices.two,
        .new-tab {
            grid-template-columns: 1fr;
        }

        .sketch {
            width: 104px;
        }
    }
</style>
