<script lang="ts">
    import {
        Button,
        IconArrowLeft,
        IconArrowRight,
        Spinner,
    } from "@imput/helium-prism";
    import { s } from "../lib/strings";
    import { tick } from "svelte";
    import { importDiscovery } from "../lib/browser";
    import {
        currentPage,
        nextPage,
        previousPage,
        skipToEnd,
    } from "../lib/onboarding-flow";
    import { transitioning } from "../lib/stage";
    import { importing } from "../lib/import-run";
    import { cargoBusy, landed } from "../lib/cargo";
    import { confirmLook } from "../lib/look";
    import { focusStep } from "../lib/focus";
    import { footerKeys, skipPrompt } from "../lib/keys";

    // The footer: Back and Next, centred under the text column (track 9,
    // F6). Welcome and Cast off have their own buttons. Escape turns it into
    // "Skip to Cast off?" for a moment (P6).
    const visible = $derived(
        $currentPage !== "Welcome" && $currentPage !== "Finish"
    );

    let working = $state(false);

    // Bring your cargo is optional. Until something comes across, the way on
    // is "Skip", not a second primary button next to "Bring everything".
    // Once it has, Continue sits right under the receipt, so the footer
    // keeps only Back (launch review, items 12 and 15: one way forward).
    const skipImport = $derived($currentPage === "DataImport" && !$landed);
    const hideNext = $derived($currentPage === "DataImport" && $landed);

    // "Next" waits while anything on Bring your cargo is still running: an
    // import may need the user to quit the other browser, and refreshing
    // may (re)move the profiles it targets.
    const nextDisabled = $derived(
        working
        || $transitioning
        || ($currentPage === "DataImport"
            && ($importDiscovery.refreshing || $importing || $cargoBusy))
    );

    const doNext = async () => {
        switch ($currentPage) {
        case "HelmLook":
            // A suggested look (the sidebar, after an Arc import) is the
            // user's choice once they move on with it (track 6, G10).
            await confirmLook();
            break;

        }
    };

    const next = () => {
        if (nextDisabled) return;
        working = true;
        doNext()
            .catch(() => {})
            .finally(() => {
                working = false;
                nextPage();
                focusStep();
            });
    }

    const back = () => {
        if (working || $transitioning) return;
        previousPage();
        focusStep();
    };

    // Return and ⌘[ on every step that uses this footer (lib/keys.ts).
    footerKeys({ next, back });

    // "Skip to Cast off?": Return confirms (its button has focus), Escape
    // or "Keep going" puts focus back where it was.
    let skipButton = $state<HTMLButtonElement>();
    let returnFocus: HTMLElement | null = null;
    $effect(() => {
        if ($skipPrompt && visible) {
            returnFocus = document.activeElement as HTMLElement | null;
            tick().then(() => skipButton?.focus());
        } else if (!$skipPrompt && returnFocus) {
            const el = returnFocus;
            returnFocus = null;
            el.focus({ preventScroll: true });
        }
    });
    $effect(() => {
        if (!visible) skipPrompt.set(false);
    });

    const skip = () => {
        returnFocus = null;
        skipPrompt.set(false);
        skipToEnd();
        focusStep();
    };
</script>

<div id="setup-footer" class:visible class:asking={$skipPrompt} inert={!visible}>
    {#if $skipPrompt}
        <div class="buttons" role="alertdialog" aria-labelledby="skip-question">
            <p id="skip-question" class="question">{s.skip.question}</p>
            <Button onclick={() => skipPrompt.set(false)}>{s.skip.cancel}</Button>
            <button class="button primary" bind:this={skipButton} onclick={skip}>{s.skip.confirm}</button>
        </div>
    {:else}
    <div class="buttons">
        <Button disabled={working || $transitioning} onclick={back}>
            <IconArrowLeft />
            {s.button.back}
        </Button>
        {#if !hideNext}
            <Button disabled={nextDisabled} primary={!skipImport} onclick={next}>
                <!-- The label never changes while a step changes, so it
                     can't blank mid-transition (launch review, item 16). -->
                <span class="label">{skipImport ? s.button.skip : s.button.next}</span>
                {#if working}
                    <Spinner size={18} />
                {:else}
                    <IconArrowRight />
                {/if}
            </Button>
        {/if}
    </div>
    {/if}
</div>

<style>
    #setup-footer {
        position: fixed;
        z-index: 9;
        bottom: var(--nav-bottom);
        left: 50%;
        translate: -50% 0;
        display: flex;
        align-items: center;
        height: var(--nav-height);
        padding: 2px;
        box-sizing: border-box;
        border-radius: 999px;
        background: var(--glass-chrome);
        -webkit-backdrop-filter: var(--glass-blur);
        backdrop-filter: var(--glass-blur);
        box-shadow: var(--glass-edge);
        visibility: hidden;

        &.visible {
            visibility: visible;
            animation: slide-in 0.5s var(--ease-out) 0.3s backwards;
        }
    }

    .buttons {
        display: flex;
        align-items: center;
        gap: 6px;

        & :global(.button) {
            --size: 44px;
            padding-inline: 18px;
            border-radius: 999px;
        }

        & :global(.button.primary) {
            padding-inline: 22px 16px;
        }
    }

    .question {
        padding: 0 10px 0 16px;
        font-size: 14px;
        font-weight: 540;
        white-space: nowrap;
        color: var(--paper);
    }

    /* Keep the buttons readable while a step changes: disabled only dims
     * them a little, and the primary keeps its ink label on paper. */
    .buttons :global(.button:disabled) {
        opacity: 0.85;
    }

    .buttons :global(.button.primary:disabled) {
        color: var(--ink);
        background-color: rgb(247 245 240 / 0.78);
    }

    .label {
        white-space: nowrap;
    }

    @keyframes slide-in {
        from {
            translate: -50% 30px;
            opacity: 0;
        }
    }

    @media (prefers-reduced-motion) {
        #setup-footer.visible {
            animation: none;
        }
    }
</style>
