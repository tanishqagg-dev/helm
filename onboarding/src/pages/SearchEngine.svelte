<script lang="ts">
    import { IconSearch, Toggle } from "@imput/helium-prism";
    import { s } from "../lib/strings";
    import { substituteLocalizedString } from "../lib/i18n";
    import { scrollFades } from "../lib/scroll";
    import {
        getKeyword,
        hasSettingsPrefs,
        helmApplyPrefs,
        helmReadPrefs,
        searchEngines,
        setDefaultEngine,
    } from "../lib/browser";
    import { currentPage } from "../lib/onboarding-flow";
    import { searchEngineIcons } from "../lib/nonfree-icons";
    import { pointOf, react } from "../lib/stage";

    import PageHeader from "../components/PageHeader.svelte";
    import SearchEngineItem from "../components/SearchEngineItem.svelte";

    // Search engine, its own short step again (the owner's rework of track
    // 9): the list, most private first, with what each engine does. The
    // heading stays put above the list and takes focus on entry, and only the
    // list scrolls, with a visible edge (launch review, item 16). Rows are
    // short, and the chosen one says "Selected" in words, not only in colour.
    // The engine in use and where suggestions go sit together above the list
    // (round 2, finding 2), so the list can't push either out of view.

    const visible = $derived($currentPage === "SearchEngine");

    const searchDescs: Record<string, string> = s.searchEngines;

    // Suggestions as you type: the same pref as Settings' switch
    // (search.suggest_enabled), read each time the step shows so the two
    // agree. Nothing is suggested before Welcome is passed, whatever this
    // says (chrome_autocomplete_provider_client.cc). Hidden on a browser
    // without helmReadPrefs.
    const SUGGEST = "search.suggest_enabled";
    let suggest = $state<boolean | undefined>(undefined);
    $effect(() => {
        if (!visible || !hasSettingsPrefs()) return;
        helmReadPrefs([SUGGEST]).then(
            prefs => (suggest = typeof prefs[SUGGEST] === "boolean"
                ? prefs[SUGGEST] as boolean : undefined),
            err => console.warn("helm: could not read suggestions pref", err),
        );
    });
    const setSuggest = (on: boolean) => {
        suggest = on;
        helmApplyPrefs({ [SUGGEST]: on }).catch(err =>
            console.warn("helm: could not save suggestions pref", err));
    };
    const current = $derived($searchEngines.find(e => e.default));
    const engineName = $derived(current?.name ?? "");
    const iconPath = (engine: string) => searchEngineIcons[engine.toLowerCase()] ?? "";
    const currentIcon = $derived(current ? iconPath(getKeyword(current)) : "");

    // The chosen row is never out of sight: on entry, and whenever the
    // choice changes (a click, the arrow keys, Cast off's Change), the list
    // scrolls just enough to show it (launch review round 2, finding 2).
    let listEl = $state<HTMLDivElement>();
    $effect(() => {
        const id = current?.id;
        if (!visible || id === undefined || !listEl) return;
        const t = setTimeout(() => {
            listEl?.querySelector<HTMLElement>(`[data-engine="${id}"]`)
                ?.scrollIntoView({ block: "nearest" });
        }, 80);
        return () => clearTimeout(t);
    });

    // Arrow keys move through the list and pick, like native radios.
    const onKeys = (e: KeyboardEvent) => {
        const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1
            : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        const list = $searchEngines;
        if (!dir || !list.length) return;
        e.preventDefault();
        const i = Math.max(0, list.findIndex(x => x.default));
        const next = list[(i + dir + list.length) % list.length];
        setDefaultEngine(next.id);
        react("search-pick", pointOf(e));
        document.querySelector<HTMLElement>(`[data-engine="${next.id}"]`)?.focus();
    };
</script>

<div id="search-engine-page" class="onboarding-page" class:visible inert={!visible} data-page="SearchEngine">
    <div class="column search" data-scrim>
        <div class="head">
            <PageHeader title={s.search.title} subtitle={s.search.subtitle} Icon={IconSearch} />
        </div>
        {#if engineName}
            <div class="current" aria-live="polite">
                <p class="engine-now">
                    {#if currentIcon}<img src={currentIcon} alt="" width="22" height="22" />{/if}
                    {substituteLocalizedString(s.castoff.search, { engine: engineName })}
                </p>
                {#if suggest !== undefined}
                    <Toggle
                        name={s.search.suggest}
                        desc={substituteLocalizedString(
                            suggest ? s.search.suggestOnDesc : s.search.suggestOffDesc,
                            { engine: engineName })}
                        checked={suggest}
                        onchange={setSuggest}
                    />
                {/if}
            </div>
        {/if}
        <div class="scrollable-page list" use:scrollFades bind:this={listEl}>
            <!-- svelte-ignore a11y_interactive_supports_focus -->
            <div class="options" role="radiogroup" aria-label={s.search.title} onkeydown={onKeys}>
                {#each $searchEngines as e (e.id)}
                    {@const engineKey = getKeyword(e)}
                    <SearchEngineItem
                        id={engineKey}
                        name={e.name}
                        desc={searchDescs[engineKey]}
                        iconPath={iconPath(engineKey)}
                        browserId={e.id}
                        isDefault={e.default}
                    />
                {/each}
            </div>
        </div>
    </div>
</div>

<style>
    .head {
        flex: none;
        padding: 16px 28px 14px;
    }

    .list {
        --pad-top: 6px;
    }

    /* The engine in use, then the suggestions switch, one card above the
     * list. */
    .current {
        flex: none;
        display: flex;
        flex-direction: column;
        gap: 4px;
        margin: 0 28px 10px;
        padding: 12px 16px 6px;
        border-radius: 16px;
        text-align: left;
        background: var(--row-fill);
        box-shadow: inset 0 0 0 1px var(--card-line);

        & :global(.toggle-button.card) {
            width: 100%;
            box-sizing: border-box;
            padding: 8px 0 6px;
            border-radius: 0;
            background: none;
            box-shadow: none;
        }

        & :global(.toggle-button h4) {
            font-size: 14.5px;
        }

        & :global(.toggle-button p) {
            font-size: 13.5px;
        }
    }

    .engine-now {
        display: flex;
        align-items: center;
        gap: 10px;
        padding-bottom: 8px;
        border-bottom: 1px solid var(--card-line);
        font-size: 16px;
        font-weight: 600;
        color: var(--paper);

        & img {
            flex: none;
            border-radius: 6px;
        }
    }

    .options {
        display: flex;
        flex-direction: column;
        gap: 6px;

        & :global(.button.card) {
            width: 100%;
            box-sizing: border-box;
            padding: 10px 14px;
            border-radius: 14px;
        }
    }
</style>
