<script lang="ts">
    import { s } from "../lib/strings";
    import { scrollFades } from "../lib/scroll";
    import { substituteLocalizedString } from "../lib/i18n";
    import { platform } from "../lib/platform";
    import { currentPage } from "../lib/onboarding-flow";
    import { hasSetupApi, helmResolveBang, preferences, type BangResolution } from "../lib/browser";
    import { bangSite, knowsBang, parseBang, resolveBangLocally, withBang } from "../lib/bangs";
    import PageHeader from "../components/PageHeader.svelte";
    import ServicesNeeded from "../components/ServicesNeeded.svelte";

    // Tricks (track 9, O3 and O4): three things to try in the first tab.
    // Bangs first, as a live demo that never leaves setup; then split view
    // and sleeping tabs, with how to use them from the docs. No switches,
    // and no prefs written from here.

    const visible = $derived($currentPage === "HelmFeatures");
    const mac = platform.is.macos;

    // ---- bangs ----------------------------------------------------------

    let text = $state("!yt cats");
    let fromBrowser = $state<{ text: string; result: BangResolution | null } | null>(null);
    const api = hasSetupApi();

    // Ask the browser (the address bar's own list) once typing settles.
    $effect(() => {
        const current = text;
        if (!api || !visible) return;
        const timer = setTimeout(() => {
            helmResolveBang(current)
                .then(result => { if (text === current) fromBrowser = { text: current, result }; })
                .catch(() => {});
        }, 180);
        return () => clearTimeout(timer);
    });

    const parsed = $derived(parseBang(text));
    // The browser's answer wins; the built-in table covers older browsers
    // and bangs the browser doesn't have yet (no list downloaded).
    const result = $derived.by(() => {
        const local = resolveBangLocally(text);
        const remote = fromBrowser?.text === text ? fromBrowser.result : undefined;
        return remote ?? local;
    });

    const bangsOn = $derived(
        $preferences["services.enabled"] !== false && $preferences["services.bangs"] !== false
    );

    const destination = $derived.by(() => {
        if (!parsed) return { line: s.features.bangsNone, host: "" };
        if (!result) {
            return {
                line: substituteLocalizedString(s.features.bangsUnknown, { bang: parsed.bang }),
                host: "",
            };
        }
        return {
            line: result.query
                ? substituteLocalizedString(s.features.bangsSearch, { site: result.name, query: result.query })
                : substituteLocalizedString(s.features.bangsOpen, { site: result.name }),
            host: result.host,
        };
    });

    // P7: two more to try. Each swaps the bang and keeps the search.
    const EXAMPLES = ["!w", "!gh"];
    const tryBang = (bang: string) => {
        text = withBang(text, bang);
    };

    // A bang the browser doesn't know, which isn't in our table either.
    const unknownLocal = $derived(!!parsed && !result && !knowsBang(parsed.bang));

    const tricks = [
        {
            id: "split",
            title: s.features.splitTitle,
            body: s.features.splitBody,
            how: substituteLocalizedString(s.features.splitHow, { shortcut: mac ? "⌘⌥N" : "Ctrl+Alt+N" }),
        },
        {
            id: "sleep",
            title: s.features.sleepTitle,
            body: s.features.sleepBody,
            how: s.features.sleepHow,
        },
    ];
</script>

<div id="helm-features-page" class="onboarding-page" class:visible inert={!visible} data-page="HelmFeatures">
    <div class="column wide" data-scrim>
        <div class="scrollable-page" use:scrollFades>
            <PageHeader title={s.features.title} subtitle={s.features.subtitle} />

            <div class="tricks">
                <section class="trick bangs" aria-labelledby="bangs-title">
                    <h3 id="bangs-title">{s.features.bangsTitle}</h3>
                    <p class="body">{s.features.bangsBody}</p>
                    <form class="demo" onsubmit={(e) => e.preventDefault()}>
                        <label class="sr-only" for="bang-demo">{s.features.bangsField}</label>
                        <span class="try">
                            <span class="field">
                                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
                                <input
                                    id="bang-demo"
                                    type="text"
                                    bind:value={text}
                                    autocomplete="off"
                                    spellcheck="false"
                                    aria-describedby="bang-destination"
                                />
                            </span>
                            <span class="examples" role="group" aria-label={s.features.bangsExamples}>
                                {#each EXAMPLES as bang (bang)}
                                    <button type="button" class="chip" onclick={() => tryBang(bang)}>
                                        <span class="mono">{bang}</span>
                                        <span class="site">{bangSite(bang)}</span>
                                    </button>
                                {/each}
                            </span>
                        </span>
                        <p id="bang-destination" class="destination" aria-live="polite">
                            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9m-3.5-3.5L12 8l-3.5 3.5" /></svg>
                            <span>
                                {destination.line}
                                {#if destination.host}<span class="host">{destination.host}</span>{/if}
                            </span>
                        </p>
                    </form>
                    <p class="how">{s.features.bangsHow}</p>
                    {#if !bangsOn}
                        <ServicesNeeded message={s.features.bangsOff} also="services.bangs" />
                    {:else if unknownLocal && !api}
                        <p class="how">{s.features.bangsFullList}</p>
                    {/if}
                </section>

                {#each tricks as trick (trick.id)}
                    <section class={["trick", trick.id]} aria-labelledby={`${trick.id}-title`}>
                        <div class="drawing" aria-hidden="true">
                            {#if trick.id === "split"}
                                <span class="pane"><i></i><i></i><i class="s"></i></span>
                                <span class="pane"><i></i><i class="s"></i><i></i></span>
                            {:else}
                                <span class="tabs">
                                    <span class="t on"><b></b><i></i></span>
                                    <span class="t zz"><b></b><i></i></span>
                                    <span class="t zz"><b></b><i></i></span>
                                </span>
                            {/if}
                        </div>
                        <h3 id={`${trick.id}-title`}>{trick.title}</h3>
                        <p class="body">{trick.body}</p>
                        <p class="how">{trick.how}</p>
                    </section>
                {/each}
            </div>
        </div>
    </div>
</div>

<style>
    .tricks {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        width: 100%;
        margin-top: 26px;
        text-align: left;
    }

    .trick {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 18px;
        border-radius: 20px;
        background: var(--card-bg);
        box-shadow: inset 0 0 0 1px var(--card-line);

        & h3 {
            font-size: 17px;
            font-weight: 620;
            letter-spacing: -0.01em;
        }

        &.bangs {
            grid-column: 1 / -1;
        }
    }

    .body {
        font-size: 14px;
        color: var(--secondary);
        text-wrap: pretty;
    }

    .how {
        font-size: 13.5px;
        color: var(--paper);
        text-wrap: pretty;
    }

    .demo {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: 12px;
        align-items: center;
        margin: 6px 0 2px;
    }

    .try {
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-width: 0;
    }

    .examples {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
    }

    .chip {
        display: inline-flex;
        align-items: baseline;
        gap: 6px;
        padding: 5px 12px;
        border-radius: 999px;
        font-size: 13px;
        color: var(--paper);
        background: rgb(247 245 240 / 0.08);
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.2);

        & .mono {
            font-family: var(--mono);
            font-weight: 500;
        }

        & .site {
            color: var(--secondary);
        }

        &:hover {
            background: rgb(247 245 240 / 0.14);
        }
    }

    .field {
        display: flex;
        align-items: center;
        gap: 10px;
        height: 48px;
        padding: 0 16px;
        border-radius: 999px;
        background: rgb(10 10 12 / 0.6);
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.28);

        &:focus-within {
            outline: 2px solid var(--paper);
            outline-offset: 3px;
            box-shadow: 0 0 0 7px rgb(31 75 255 / 0.55), inset 0 0 0 1px rgb(247 245 240 / 0.28);
        }

        & svg {
            flex: none;
            width: 18px;
            height: 18px;
            fill: none;
            stroke: var(--secondary);
            stroke-width: 1.8;
            stroke-linecap: round;
        }

        & input {
            flex: 1;
            min-width: 0;
            border: 0;
            outline: 0;
            font: inherit;
            font-family: var(--mono);
            font-size: 16px;
            color: var(--paper);
            background: none;
        }
    }

    .destination {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        font-size: 15px;
        font-weight: 540;
        color: var(--paper);

        & svg {
            flex: none;
            width: 16px;
            height: 16px;
            margin-top: 3px;
            fill: none;
            stroke: var(--paper);
            stroke-width: 1.8;
            stroke-linecap: round;
            stroke-linejoin: round;
        }
    }

    .host {
        display: block;
        font-family: var(--mono);
        font-size: 12.5px;
        font-weight: 450;
        color: var(--secondary);
    }

    .drawing {
        position: relative;
        display: flex;
        gap: 4px;
        height: 64px;
        padding: 6px;
        margin-bottom: 4px;
        box-sizing: border-box;
        border-radius: 10px;
        background: #1b1b21;
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.14);
    }

    .pane {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 5px;
        padding: 8px;
        border-radius: 6px;
        background: #26262e;

        & i {
            display: block;
            height: 3px;
            width: 80%;
            border-radius: 2px;
            background: rgb(247 245 240 / 0.25);
        }

        & .s {
            width: 50%;
        }
    }

    .tabs {
        display: flex;
        flex-direction: column;
        gap: 4px;
        width: 46%;
    }

    .t {
        display: flex;
        align-items: center;
        gap: 6px;
        height: 14px;
        padding: 0 6px;
        border-radius: 4px;

        & b {
            width: 8px;
            height: 8px;
            border-radius: 2px;
            background: var(--ember);
        }

        & i {
            height: 3px;
            width: 60%;
            border-radius: 2px;
            background: rgb(247 245 240 / 0.4);
        }

        &.on {
            background: rgb(247 245 240 / 0.12);
        }

        /* Sleeping tabs show their icon in grey. */
        &.zz b {
            background: rgb(247 245 240 / 0.35);
        }

        &.zz i {
            background: rgb(247 245 240 / 0.2);
        }
    }

    @media (max-width: 720px) {
        .tricks, .demo {
            grid-template-columns: 1fr;
        }
    }
</style>
