<script lang="ts">
    import { Spinner } from "@imput/helium-prism";
    import { s } from "../../lib/strings";
    import { substituteLocalizedString } from "../../lib/i18n";
    import { browserIcon } from "../../lib/browser-icon";
    import { summary } from "../../lib/onboarding-flow";
    import { arc, importSignIns, signInLabel, signIns } from "../../lib/cargo";
    import { progress } from "../../lib/progress";
    import type { SignInSource } from "../../lib/browser";

    // Sign-ins, asked separately once a browser's data has come across
    // (track 9, O5): only for the profiles the user just imported. Once a
    // source has an answer, done or failed, the receipt above shows it (P3),
    // with "Try sign-ins again" where that helps.

    const BROWSER_ICON: Record<string, string> = {
        Chrome: "Google Chrome",
        Edge: "Microsoft Edge",
        Firefox: "Mozilla Firefox",
        Comet: "Perplexity Comet",
        Whale: "NAVER Whale",
    };
    const iconFor = (source: SignInSource) =>
        browserIcon(BROWSER_ICON[source.browser] ?? source.browser);

    // The importer and the sign-in finder name profiles from the same Local
    // State, so "Chrome (Work)" usually matches exactly. When it doesn't (a
    // Firefox profile, a renamed one), a browser the user imported from that
    // has a single sign-in source still gets its offer.
    const importedBrowsers = $derived(
        new Set($summary.imported.map(i => i.replace(/ \(.*\)$/, "").toLowerCase())));
    const matches = (source: SignInSource) => {
        if (source.browser === "Arc" && $arc.status === "done") return true;
        const label = signInLabel(source).toLowerCase();
        if ($summary.imported.some(i => i.toLowerCase() === label)) return true;
        const browser = source.browser.toLowerCase();
        return importedBrowsers.has(browser)
            && $signIns.sources.filter(o => o.browser.toLowerCase() === browser).length === 1;
    };

    const answered = $derived(new Set($progress.receipt
        .flatMap(e => e.kind === "signins" ? [e.id] : [])));
    const sources = $derived($signIns.sources.filter(source =>
        matches(source) && !answered.has(source.id)));

</script>

{#if sources.length}
    <section class="signins" aria-labelledby="signins-title">
        <h3 id="signins-title" class="section-title">{s.signins.title}</h3>
        <p class="what-it-is">{s.signins.what}</p>
        {#each sources as source (source.id)}
            {@const run = $signIns.runs[source.id]}
            {@const icon = iconFor(source)}
            {@const label = signInLabel(source)}
            <div class="source" data-focus-row>
                <span class="icon" aria-hidden="true">{#if icon}<img src={icon} alt="" />{/if}</span>
                <span class="label">{label}</span>
                <button
                    class="bring"
                    disabled={run?.status === "importing"}
                    aria-label={substituteLocalizedString(s.signins.bring, { browser: label })}
                    onclick={() => importSignIns(source)}
                >
                    {#if run?.status === "importing"}<Spinner size={16} />{/if}
                    {s.signins.bringShort}
                </button>
            </div>
        {/each}
        {#if sources.some(x => x.asksPassword)}
            <p class="note">{s.signins.password}</p>
        {/if}
    </section>
{/if}

<style>
    .signins {
        display: flex;
        flex-direction: column;
        gap: 8px;
        width: 100%;
        margin-top: 4px;
        text-align: left;
    }

    .what-it-is {
        font-size: 13px;
        color: var(--secondary);
        text-wrap: pretty;
    }

    .source {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 6px 6px 6px 10px;
        border-radius: 12px;
        background: var(--row-fill);
        box-shadow: inset 0 0 0 1px var(--card-line);
    }

    .label {
        flex: 1;
        min-width: 0;
        font-size: 14px;
        color: var(--paper);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .icon {
        flex: none;
        width: 22px;
        height: 22px;

        & img {
            display: block;
            width: 100%;
            height: 100%;
        }
    }


    .bring {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        flex: none;
        padding: 6px 12px;
        border-radius: 999px;
        font-size: 13px;
        font-weight: 560;
        text-align: left;
        color: var(--paper);
        background: rgb(247 245 240 / 0.1);
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.22);

        &:hover:not(:disabled) {
            background: rgb(247 245 240 / 0.16);
        }
    }

    .note {
        font-size: 13px;
        color: var(--secondary);
    }
</style>
