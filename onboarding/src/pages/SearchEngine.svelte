<script lang="ts">
    import { IconSearch } from "@imput/helium-prism";
    import { s } from "../lib/strings";
    import { scrollFades } from "../lib/scroll";
    import { getKeyword, searchEngines, setDefaultEngine } from "../lib/browser";
    import { currentPage } from "../lib/onboarding-flow";
    import { searchEngineIcons } from "../lib/nonfree-icons";
    import { pointOf, react } from "../lib/stage";

    import PageHeader from "../components/PageHeader.svelte";
    import SearchEngineItem from "../components/SearchEngineItem.svelte";

    // Search engine, its own short step again (the owner's rework of track
    // 9): the list, most private first, with what each engine does.

    const visible = $derived($currentPage === "SearchEngine");

    const searchDescs: Record<string, string> = s.searchEngines;
    const iconPath = (engine: string) => searchEngineIcons[engine.toLowerCase()] ?? "";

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
    <div class="column" data-scrim>
        <div class="scrollable-page" use:scrollFades>
            <PageHeader title={s.search.title} subtitle={s.search.subtitle} Icon={IconSearch} />

            <!-- svelte-ignore a11y_interactive_supports_focus -->
            <div class="options" role="radiogroup" aria-label={s.search.title} onkeydown={onKeys}>
                {#each $searchEngines as e (e.id)}
                    {@const engineKey = getKeyword(e)}
                    <SearchEngineItem
                        autofocus={e.default}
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
    .options {
        display: flex;
        flex-direction: column;
        gap: var(--gap-2);
        margin-top: 26px;

        & :global(.button.card) {
            width: 100%;
            box-sizing: border-box;
        }
    }
</style>
