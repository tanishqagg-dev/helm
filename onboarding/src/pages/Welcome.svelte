<script lang="ts">
    import {
        Button,
        IconArrowRight,
        Link,
    } from "@imput/helium-prism";
    import { s } from "../lib/strings";
    import { scrollFades } from "../lib/scroll";
    import { parseLocalizedString } from "../lib/i18n";
    import { setPref, acceptLatestSchema } from "../lib/browser";
    import { currentPage, nextPage, skipToEnd, summary } from "../lib/onboarding-flow";
    import { PRIVACY_URL, TERMS_URL } from "../lib/links";
    import { focusStep } from "../lib/focus";
    import { stepKeys } from "../lib/keys";
    import HelmGlyph from "../components/helm/HelmGlyph.svelte";
    import ServicesConsent from "../components/ServicesConsent.svelte";

    // Welcome is the first painted frame, buttons working, nothing animating
    // in (track 9, F3). It says what setup is for (launch review, item 11)
    // and asks about Helm services before either button (item 6), so both
    // take the switch as the user left it: neither accepts anything unseen.

    const visible = $derived($currentPage === "Welcome");
    const termsParts = parseLocalizedString(s.welcome.terms);
    let leaving = $state(false);

    // Both buttons take Helm services as the switches show them.
    const consent = async () => {
        acceptLatestSchema();
        await setPref("services.user_consented", true);
    };

    // Start browsing (launch review, item 10): straight to Cast off, which
    // shows the search engine with a way to change it and starts browsing on
    // Return. Setup counts as done only when Cast off's click lands.
    const startBrowsing = async () => {
        if (leaving) return;
        leaving = true;
        try {
            await consent();
        } catch (err) {
            console.warn("helm: could not save services consent", err);
        }
        summary.update(x => ({ ...x, usedDefaults: true }));
        leaving = false;
        skipToEnd();
        focusStep();
    };

    const setUp = async () => {
        if (leaving) return;
        leaving = true;
        try {
            await consent();
        } catch (err) {
            console.warn("helm: could not save services consent", err);
        }
        summary.update(x => ({ ...x, usedDefaults: false }));
        leaving = false;
        nextPage();
        focusStep();
    };

    // Return with nothing focused means Set up Helm (P6).
    $effect(() => stepKeys("Welcome", { next: setUp }));
</script>

<div
    id="welcome-page"
    class="onboarding-page full"
    class:visible
    data-page="Welcome"
    inert={!visible}
>
    <div class="column" data-scrim data-scrim-strength="0.5">
        <div class="scrollable-page" use:scrollFades>
            <div id="welcome-logo">
                <HelmGlyph />
            </div>

            <h1 tabindex="-1">{s.welcome.greeting}</h1>
            <p class="tagline">{s.welcome.tagline}</p>
            <p class="body">{s.welcome.body}</p>

            <div id="welcome-services">
                <ServicesConsent />
            </div>

            <div id="welcome-buttons" class="action-buttons">
                <Button onclick={startBrowsing} disabled={leaving}>
                    {s.button.startBrowsing}
                </Button>
                <Button primary onclick={setUp} disabled={leaving} data-autofocus>
                    {s.button.configure}
                    <IconArrowRight />
                </Button>
            </div>

            <p id="welcome-terms">
                {#each termsParts as part}
                    {#if part.kind === "linkPrivacy"}
                        <Link href={PRIVACY_URL}>{part.text}</Link>
                    {:else if part.kind === "linkTerms"}
                        <Link href={TERMS_URL}>{part.text}</Link>
                    {:else}
                        {part.text}
                    {/if}
                {/each}
            </p>
        </div>
    </div>
</div>

<style>
    .column {
        max-width: 600px;
    }

    .scrollable-page {
        display: flex;
        flex-direction: column;
        align-items: center;
        padding-inline: 36px;
    }

    #welcome-logo {
        flex: none;
        width: 64px;
        height: 64px;
        margin-bottom: 20px;
    }

    h1 {
        outline: none;
        font-size: clamp(40px, 5.2vw, 64px);
    }

    .tagline {
        margin-top: 14px;
        font-size: clamp(18px, 1.8vw, 22px);
        font-weight: 480;
        letter-spacing: -0.015em;
        color: var(--paper);
    }

    .body {
        margin-top: 12px;
        max-width: 440px;
        font-size: 16px;
        color: var(--secondary);
        text-wrap: pretty;
    }

    #welcome-buttons {
        margin-top: 22px;
        gap: 10px;

        & :global(.button) {
            --size: 46px;
            padding-inline: 20px 22px;
            font-size: 16px;
        }
    }

    #welcome-services {
        width: 100%;
        max-width: 480px;
        margin-top: 24px;
    }

    #welcome-terms {
        margin-top: 18px;
        font-size: 12.5px;
        line-height: 1.55;
        color: var(--tertiary);

        & :global(a) {
            font-size: inherit;
            line-height: inherit;
            color: var(--secondary);
        }
    }
</style>
