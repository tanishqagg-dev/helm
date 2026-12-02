<script lang="ts">
    import { Spinner } from "@imput/helium-prism";
    import { get } from "svelte/store";
    import { s } from "../lib/strings";
    import { scrollFades } from "../lib/scroll";
    import { platform } from "../lib/platform";
    import {
        askToBeDefault, recheckDefault,
        defaultBrowserAnswers,
        getKeyword,
        isDefaultBrowser,
        searchEngines,
        setDefaultEngine,
    } from "../lib/browser";
    import { currentPage, defaultsSections } from "../lib/onboarding-flow";
    import { searchEngineIcons } from "../lib/nonfree-icons";
    import { passwordManagers } from "../lib/password-managers";
    import { pointOf, react } from "../lib/stage";

    import PageHeader from "../components/PageHeader.svelte";
    import SearchEngineItem from "../components/SearchEngineItem.svelte";
    import PasswordManagerOption from "../components/PasswordManagerOption.svelte";
    import ServicesNeeded from "../components/ServicesNeeded.svelte";

    // Defaults (track 9): the old Default browser, Search engine and Password
    // manager steps as sections of one screen, each with its old skip rule.
    // The password manager list and its logic are Helium's, unchanged.
    // Default browser (P4): two buttons that say what they do. "Make Helm my
    // default" opens macOS's prompt at once; Next never does.

    const visible = $derived($currentPage === "Defaults");
    const sections = $derived($defaultsSections);

    const searchDescs: Record<string, string> = s.searchEngines;
    const iconPath = (engine: string) => searchEngineIcons[engine.toLowerCase()] ?? "";

    // Arrow keys move through a radio group and pick, like native radios.
    const arrows = (e: KeyboardEvent, pick: (dir: 1 | -1) => string | null) => {
        const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1
            : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        const selector = pick(dir);
        if (selector) document.querySelector<HTMLElement>(selector)?.focus();
    };

    // idle, then asking (macOS's prompt is up) until the browser reports
    // the default state; declined if it came back unchanged; later for "Not now".
    let defaultAsk = $state<"idle" | "asking" | "declined" | "later">("idle");

    // macOS's prompt belongs to another app, so this window loses focus while
    // it's up and gets it back when it closes: that's when to ask the browser
    // whether Helm is the default now. A state event can arrive before the
    // user answers, so it doesn't decide. If the window never loses focus
    // (macOS skipped the prompt), settle after a moment.
    const makeDefault = (e: Event) => {
        defaultAsk = "asking";
        react("default-yes", pointOf(e));
        let blurred = false;
        const settle = () => {
            removeEventListener("blur", onBlur);
            removeEventListener("focus", onFocus);
            clearTimeout(quiet);
            recheckDefault()
                .then(isDefault => { defaultAsk = isDefault ? "idle" : "declined"; })
                .catch(() => { defaultAsk = "idle"; });
        };
        const onBlur = () => { blurred = true; };
        const onFocus = () => { if (blurred) settle(); };
        addEventListener("blur", onBlur);
        addEventListener("focus", onFocus);
        const quiet = setTimeout(() => { if (!blurred) settle(); }, 1500);
        askToBeDefault();
    };

    const notNow = (e: Event) => {
        defaultAsk = "later";
        react("default-no", pointOf(e));
    };

    const onSearchKeys = (e: KeyboardEvent) => arrows(e, dir => {
        const list = $searchEngines;
        if (!list.length) return null;
        const i = Math.max(0, list.findIndex(x => x.default));
        const next = list[(i + dir + list.length) % list.length];
        setDefaultEngine(next.id);
        react("search-pick", pointOf(e));
        return `[data-engine="${next.id}"]`;
    });
</script>

<div id="defaults-page" class="onboarding-page" class:visible inert={!visible} data-page="Defaults">
    <div class="column" data-scrim>
        <div class="scrollable-page" use:scrollFades>
            <PageHeader title={s.defaults.title} subtitle={s.defaults.subtitle} />

            <div class="page-content">
                {#if sections.browser !== "hidden"}
                    <section aria-labelledby="default-browser-title">
                        <h3 id="default-browser-title" class="section-title">{s.defaultBrowser.title}</h3>
                        {#if sections.browser === "already"}
                            <p class="already" role="status">
                                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>
                                {s.defaultBrowser.already}
                            </p>
                        {:else if defaultAsk === "declined"}
                            <p class="section-desc" role="status">{s.defaultBrowser.declined}</p>
                        {:else if defaultAsk === "later"}
                            <p class="section-desc" role="status">{s.defaultBrowser.later}</p>
                        {:else}
                            <p class="section-desc">{s.defaultBrowser.subtitle}</p>
                            <div class="browser-actions">
                                <button
                                    class="button primary"
                                    disabled={defaultAsk === "asking"}
                                    onclick={makeDefault}
                                    data-autofocus
                                >
                                    {#if defaultAsk === "asking"}<Spinner size={16} />{/if}
                                    {s.defaultBrowser.make}
                                </button>
                                <button class="button" disabled={defaultAsk === "asking"} onclick={notNow}>
                                    {s.defaultBrowser.notNow}
                                </button>
                            </div>
                            {#if defaultAsk === "asking"}
                                <p class="section-desc" role="status">{s.defaultBrowser.asking}</p>
                            {/if}
                        {/if}
                    </section>
                {/if}

                {#if sections.search}
                    <section aria-labelledby="search-title">
                        <h3 id="search-title" class="section-title">{s.search.title}</h3>
                        <p class="section-desc">{s.search.subtitle}</p>
                        <!-- svelte-ignore a11y_interactive_supports_focus -->
                        <div class="options" role="radiogroup" aria-labelledby="search-title" onkeydown={onSearchKeys}>
                            {#each $searchEngines as e (e.id)}
                                {@const engineKey = getKeyword(e)}
                                <SearchEngineItem
                                    autofocus={sections.browser !== "ask" && e.default}
                                    id={engineKey}
                                    name={e.name}
                                    desc={searchDescs[engineKey]}
                                    iconPath={iconPath(engineKey)}
                                    browserId={e.id}
                                    isDefault={e.default}
                                />
                            {/each}
                        </div>
                    </section>
                {/if}

                {#if sections.passwords !== "hidden"}
                    <section aria-labelledby="password-title">
                        <h3 id="password-title" class="section-title">{s.password.title}</h3>
                        <p class="section-desc">{s.password.subtitle}</p>
                        {#if sections.passwords === "needs-services"}
                            <ServicesNeeded message={s.services.neededPasswords} also="services.ext_proxy" />
                        {:else}
                            <div class="passwords">
                                {#each Object.entries(passwordManagers) as [id, info] (id)}
                                    {#if !info.platforms || info.platforms.includes(platform.name)}
                                        <PasswordManagerOption {id} {info} />
                                    {/if}
                                {/each}
                            </div>
                        {/if}
                    </section>
                {/if}
            </div>
        </div>
    </div>
</div>

<style>
    .page-content {
        gap: 28px;
        align-items: stretch;
    }

    section {
        display: flex;
        flex-direction: column;
        gap: 8px;
        text-align: left;
    }

    .section-title {
        font-size: 15px;
        font-weight: 600;
        letter-spacing: -0.005em;
        color: var(--paper);
    }

    .section-desc {
        margin-top: -4px;
        margin-bottom: 4px;
        font-size: 13.5px;
        color: var(--secondary);
        text-wrap: pretty;
    }

    .options {
        display: flex;
        flex-direction: column;
        gap: var(--gap-2);

        & :global(.button.card) {
            width: 100%;
            box-sizing: border-box;
        }
    }

    .browser-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;

        & .button {
            --size: 42px;
            padding-inline: 18px;
            display: inline-flex;
            align-items: center;
            gap: 8px;
        }
    }

    .already {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 15px;
        color: var(--paper);

        & svg {
            width: 18px;
            height: 18px;
            fill: none;
            stroke: rgb(120 220 160);
            stroke-width: 2.4;
            stroke-linecap: round;
            stroke-linejoin: round;
        }
    }

    .passwords {
        display: grid;
        grid-template-columns: 1fr;
        gap: var(--gap-2);

        & :global(.pm-option) {
            max-width: none;
            box-sizing: border-box;
        }
    }

</style>
