<script lang="ts">
    import {
        Button,
        IconArrowLeft,
        IconArrowRight,
        Spinner,
    } from "@imput/helium-prism";
    import { s } from "../lib/strings";
    import {
        acceptLatestSchema,
        askToBeDefault,
        importDiscovery,
        setPref,
    } from "../lib/browser";
    import {
        nextPage,
        previousPage,
        currentPage,
        userChoseHeliumAsDefault,
    } from "../lib/onboarding-flow";
    import { transitioning } from "../lib/stage";
    import { importing } from "../lib/import-run";

    const visible = $derived(
        $currentPage !== "Welcome" && $currentPage !== "Finish"
    );

    let working = $state(false);

    // "Next" is disabled while profiles are importing or refreshing. Importing
    // may show a browser-level error, such as a request to close the other
    // browser. Refreshing may (re)move the previously targeted profiles. The
    // user has to be aware of both.
    const nextDisabled = $derived(
        working
        || $transitioning
        || ($currentPage === "DataImport" && ($importDiscovery.refreshing || $importing))
    );

    const doNext = async () => {
        switch ($currentPage) {
        case "HeliumServices":
            // if the user pressed "next" on the services page,
            // then we mark consent (having seen the page) as true
            await setPref("services.user_consented", true);
            acceptLatestSchema();
            break;

        case "DefaultBrowser":
            if ($userChoseHeliumAsDefault) {
                askToBeDefault();
            }
            break;
        }
    };

    // Land keyboard and screen reader users on the new step's title.
    const focusTitle = () => {
        setTimeout(() => {
            document
                .querySelector<HTMLElement>(".onboarding-page.visible h2, .onboarding-page.visible h1")
                ?.focus({ preventScroll: true });
        }, 60);
    };

    const next = () => {
        working = true;
        doNext()
            .catch(() => {})
            .finally(() => {
                working = false;
                nextPage();
                focusTitle();
            });
    }

    const back = () => {
        previousPage();
        focusTitle();
    };
</script>

<div id="setup-buttons" class="action-buttons" class:visible>
    <Button disabled={working || $transitioning} onclick={back}>
        <IconArrowLeft />
        {s.button.back}
    </Button>
    <Button disabled={nextDisabled} primary onclick={next}>
        {s.button.next}
        {#if working}
            <Spinner size={18} />
        {:else}
            <IconArrowRight />
        {/if}
    </Button>
</div>

<style>
    #setup-buttons {
        --bottom-space: var(--navigation-bottom-space);

        bottom: var(--bottom-space);
        left: 50%;
        transform: translateX(-50%);
        justify-content: center;
        gap: 10px;
        position: fixed;
        z-index: 9;
        visibility: hidden;

        & :global(.button) {
            --size: 44px;
            padding-inline: 18px;
        }

        & :global(.button.primary) {
            padding-inline: 22px 16px;
        }

        &.visible {
            visibility: visible;
            animation: slide-in 0.5s var(--ease-out) 0.3s backwards;
        }
    }

    /* Keep the buttons usable while the previous step's buttons fade. */
    #setup-buttons :global(.button:disabled) {
        opacity: 0.85;
    }

    @keyframes slide-in {
        from {
            translate: 0 30px;
            opacity: 0;
        }
    }

    @media (prefers-reduced-motion) {
        #setup-buttons.visible {
            animation: none;
        }
    }
</style>
