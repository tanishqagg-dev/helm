<script lang="ts">
    import { Spinner } from "@imput/helium-prism";
    import { s } from "../lib/strings";
    import { askToBeDefault, isDefaultBrowser, recheckDefault } from "../lib/browser";
    import { currentPage, nextPage } from "../lib/onboarding-flow";
    import { focusStep } from "../lib/focus";
    import { pointOf, react } from "../lib/stage";

    import PageHeader from "../components/PageHeader.svelte";
    import IconWorldHeart from "../icons/tabler/IconWorldHeart.svelte";

    // Default browser, its own short step again (the owner's rework of
    // track 9). Two buttons that say what they do (P4): "Make Helm my
    // default" opens macOS's prompt at once; Next never does. The flow skips
    // this step when Helm already is the default or can't be, but keeps it
    // once the user has seen it, so a "yes" here just says so.

    const visible = $derived($currentPage === "DefaultBrowser");

    // idle, then asking (macOS's prompt is up) until the browser reports
    // the default state; declined if it came back unchanged; later for "Not now".
    let ask = $state<"idle" | "asking" | "declined" | "later">("idle");

    // macOS's prompt belongs to another app, so this window loses focus while
    // it's up and gets it back when it closes: that's when to ask the browser
    // whether Helm is the default now. A state event can arrive before the
    // user answers, so it doesn't decide. If the window never loses focus
    // (macOS skipped the prompt), settle after a moment.
    const makeDefault = (e: Event) => {
        ask = "asking";
        react("default-yes", pointOf(e));
        let blurred = false;
        const settle = () => {
            removeEventListener("blur", onBlur);
            removeEventListener("focus", onFocus);
            clearTimeout(quiet);
            recheckDefault()
                .then(isDefault => { ask = isDefault ? "idle" : "declined"; })
                .catch(() => { ask = "idle"; });
        };
        const onBlur = () => { blurred = true; };
        const onFocus = () => { if (blurred) settle(); };
        addEventListener("blur", onBlur);
        addEventListener("focus", onFocus);
        const quiet = setTimeout(() => { if (!blurred) settle(); }, 1500);
        askToBeDefault();
    };

    // "Not now" moves on at once (track 9, P4): nothing to wait for.
    const notNow = (e: Event) => {
        ask = "later";
        react("default-no", pointOf(e));
        nextPage();
        focusStep();
    };
</script>

<div id="default-browser-page" class="onboarding-page" class:visible inert={!visible} data-page="DefaultBrowser">
    <div class="column narrow" data-scrim>
        <div class="scrollable-page">
            <PageHeader title={s.defaultBrowser.title} subtitle={s.defaultBrowser.subtitle} Icon={IconWorldHeart} />

            <div class="answer">
                {#if $isDefaultBrowser && ask !== "asking"}
                    <p class="already" role="status">
                        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>
                        {s.defaultBrowser.already}
                    </p>
                {:else if ask === "declined" || ask === "later"}
                    <!-- The buttons go, so Return (nothing focused) is Next. -->
                    <p class="said" role="status">
                        {ask === "declined" ? s.defaultBrowser.declined : s.defaultBrowser.later}
                    </p>
                {:else}
                    <div class="actions">
                        <button
                            class="button primary"
                            disabled={ask === "asking"}
                            onclick={makeDefault}
                            data-autofocus
                        >
                            {#if ask === "asking"}<Spinner size={16} />{/if}
                            {s.defaultBrowser.make}
                        </button>
                        <button class="button" disabled={ask === "asking"} onclick={notNow}>
                            {s.defaultBrowser.notNow}
                        </button>
                    </div>
                    <p class="note" role="status">
                        {#if ask === "asking"}{s.defaultBrowser.asking}{/if}
                    </p>
                {/if}
            </div>
        </div>
    </div>
</div>

<style>
    .answer {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 14px;
        margin-top: 30px;
    }

    .actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 10px;

        & .button {
            --size: 46px;
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding-inline: 22px;
            font-size: 15.5px;
        }
    }

    /* Room for one line, so the buttons don't move when it appears. */
    .note {
        min-height: 1.42em;
        max-width: 420px;
        font-size: 14px;
        color: var(--secondary);
        text-wrap: pretty;
    }

    .said {
        display: flex;
        align-items: center;
        min-height: 46px;
        max-width: 440px;
        font-size: 15.5px;
        color: var(--paper);
        text-wrap: pretty;
    }

    .already {
        display: flex;
        align-items: center;
        gap: 10px;
        min-height: 46px;
        font-size: 16px;
        color: var(--paper);

        & svg {
            width: 20px;
            height: 20px;
            fill: none;
            stroke: rgb(120 220 160);
            stroke-width: 2.4;
            stroke-linecap: round;
            stroke-linejoin: round;
        }
    }
</style>
