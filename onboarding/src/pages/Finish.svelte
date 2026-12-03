<script lang="ts">
    import { Button, IconArrowLeft, IconArrowRight } from "@imput/helium-prism";
    import { s } from "../lib/strings";
    import { substituteLocalizedString } from "../lib/i18n";
    import * as count from "../lib/counts";
    import { aiEnabled, setPref, finishOnboarding, hasNewTabPreview, searchEngines } from "../lib/browser";
    import { holdTypedAhead, keepDrawing } from "../lib/handoff";
    import { changeFromFinish, currentPage, previousPage, summary } from "../lib/onboarding-flow";
    import { reducedMotion } from "../lib/stage";
    import { focusStep } from "../lib/focus";
    import { stepKeys } from "../lib/keys";
    import { clearProgress } from "../lib/progress";

    // Cast off (track 9, H1 to H3): no story. With helmNewTabPreview the
    // backdrop is the real new tab's first frame, inert, and one small card
    // sits over it, clear of the new tab's logo and search field. Pressing
    // Cast off finishes at once; the browser crossfades this frame into the
    // real new tab over 250 ms, so the page has no exit animation. The card
    // also shows the search engine with a way to change it, since "Start
    // browsing" on Welcome comes straight here (launch review, item 10), and
    // one quiet line about AI apps in Settings when AI features are on.

    const visible = $derived($currentPage === "Finish");
    const preview = hasNewTabPreview();
    let leaving = $state(false);
    let castOff = $state<HTMLButtonElement>();


    // Return works at once: the button has focus when the step opens.
    $effect(() => {
        if (!visible) return;
        const t = setTimeout(() => castOff?.focus({ preventScroll: true }), 60);
        return () => clearTimeout(t);
    });

    const NEW_TAB_NAME = {
        aurora: s.look.newTabAurora,
        plain: s.look.newTabPlain,
        paper: s.look.newTabPaper,
    };

    const lines = $derived.by(() => {
        const x = $summary;
        const out: string[] = [];
        if (x.imported.length) {
            out.push(substituteLocalizedString(s.castoff.imported, { browsers: count.list(x.imported) }));
        }
        if (x.arc) {
            out.push(substituteLocalizedString(s.castoff.arc, {
                counts: count.list([count.spaces(x.arc.spaces), count.pins(x.arc.pins)]),
            }));
        }
        if (x.signIns.length) {
            out.push(substituteLocalizedString(s.castoff.signIns, { browsers: count.list(x.signIns) }));
        }
        // Only from a setup that started before AI left first run.
        if (x.connected.length) {
            out.push(substituteLocalizedString(s.castoff.connected, { apps: count.list(x.connected) }));
        } else if (x.hitch) {
            out.push(s.castoff.hitch);
        }
        if (x.look) {
            out.push(substituteLocalizedString(s.castoff.look, {
                tabs: x.look.tabs === "sidebar" ? s.castoff.tabsSidebar : s.castoff.tabsTop,
                newTab: substituteLocalizedString(s.castoff.newTab, { name: NEW_TAB_NAME[x.look.bg] }),
            }));
        }
        return out;
    });

    // The search engine the browser has as default, by name.
    const engine = $derived($searchEngines.find(e => e.default)?.name ?? "");
    const changeSearch = () => {
        if (leaving) return;
        changeFromFinish("SearchEngine");
        focusStep();
    };

    const done = async () => {
        if (leaving) return;
        leaving = true;
        // Keys typed from here on go to the new tab (lib/handoff.ts).
        holdTypedAhead();
        // Setup counts as done only once the browser has acknowledged
        // completed_onboarding (launch review, item 18). Until then its
        // progress stays, so a setup cut short here (a crash, a quit)
        // reopens on Cast off with everything it did, rather than starting
        // over or claiming to be finished.
        let saved = false;
        for (let attempt = 0; attempt < 2 && !saved; attempt++) {
            try {
                await setPref("completed_onboarding", true);
                saved = true;
            } catch (err) {
                console.warn("helm: could not save completed_onboarding", err);
            }
        }
        if (saved) clearProgress();
        finishOnboarding();
        keepDrawing();
    };

    const back = () => {
        if (leaving) return;
        previousPage();
        focusStep();
    };

    // Return with nothing focused casts off; ⌘[ goes back (P6).
    $effect(() => stepKeys("Finish", { next: done, back }));
</script>

<div
    id="finish-page"
    class="onboarding-page full"
    class:visible
    class:with-preview={preview}
    data-page="Finish"
    inert={!visible}
>

    <div class="card" data-scrim data-scrim-strength="0.45">
        <h1 tabindex="-1">{s.castoff.title}</h1>
        {#if lines.length}
            <ul class="did">
                {#each lines as line}
                    <li>
                        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>
                        {line}
                    </li>
                {/each}
            </ul>
        {:else}
            <p class="plain">{$summary.usedDefaults ? s.castoff.defaults : s.castoff.nothing}</p>
        {/if}
        {#if engine}
            <div class="search-line">
                <span>{substituteLocalizedString(s.castoff.search, { engine })}</span>
                <button class="change" onclick={changeSearch} disabled={leaving}
                    aria-label={s.castoff.searchChangeLabel}>{s.castoff.searchChange}</button>
            </div>
        {/if}
        <p class="settings">{s.castoff.settings}</p>
        {#if $aiEnabled}
            <p class="settings">{s.castoff.ai}</p>
        {/if}
        <div class="buttons">
            <Button onclick={back} disabled={leaving}>
                <IconArrowLeft />
                {s.button.back}
            </Button>
            <button class="button primary cast-off" bind:this={castOff} onclick={done} disabled={leaving} data-autofocus>
                {s.button.letsGo}
                <IconArrowRight />
            </button>
        </div>
    </div>
</div>

<style>
    #finish-page {
        justify-content: center;
    }

    /* Over the new tab, the card sits at the bottom centre, clear of its
     * logo and search field. There's no scrim over the new tab, and Paper
     * (or a light Mac) makes it nearly white, so the glass takes much more
     * tint here: secondary text holds about 5.7:1 even over Paper's white. */
    #finish-page.with-preview {
        justify-content: flex-end;
        padding-bottom: 32px;
        --glass: rgb(12 12 17 / 0.72);
    }

    .card {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        width: 100%;
        max-width: 440px;
        box-sizing: border-box;
        padding: 24px 26px 22px;
        border-radius: 24px;
        background: var(--glass);
        -webkit-backdrop-filter: var(--glass-blur);
        backdrop-filter: var(--glass-blur);
        box-shadow: var(--glass-edge);
        text-shadow: var(--text-lift);

        & h1 {
            outline: none;
            font-size: 30px;
            letter-spacing: -0.03em;
        }
    }

    .did {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin: 2px 0 0;
        padding: 0;
        list-style: none;
        text-align: left;
        align-self: stretch;

        & li {
            display: flex;
            align-items: flex-start;
            gap: 10px;
            font-size: 14.5px;
            color: var(--paper);
        }

        & svg {
            flex: none;
            width: 16px;
            height: 16px;
            margin-top: 2px;
            fill: none;
            stroke: rgb(120 220 160);
            stroke-width: 2.4;
            stroke-linecap: round;
            stroke-linejoin: round;
        }
    }

    .plain {
        font-size: 15px;
        color: var(--paper);
        text-wrap: pretty;
    }

    .settings {
        font-size: 13px;
        color: var(--secondary);
        text-wrap: pretty;
    }

    .search-line {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        align-self: stretch;
        padding: 8px 8px 8px 14px;
        border-radius: 12px;
        font-size: 14.5px;
        color: var(--paper);
        background: rgb(8 8 12 / 0.3);
        box-shadow: inset 0 0 0 1px var(--card-line);
    }

    .change {
        flex: none;
        padding: 6px 12px;
        border-radius: 999px;
        font-size: 13px;
        font-weight: 560;
        color: var(--paper);
        background: rgb(247 245 240 / 0.1);
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.22);

        &:hover:not(:disabled) {
            background: rgb(247 245 240 / 0.16);
        }
    }

    .buttons {
        display: flex;
        gap: 10px;
        margin-top: 6px;

        & :global(.button) {
            --size: 46px;
            padding-inline: 18px;
            font-size: 15.5px;
        }

        & .cast-off {
            padding-inline: 24px 18px;
        }
    }
</style>
