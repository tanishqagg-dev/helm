<script lang="ts">
    import {
        Button,
        IconArrowRight,
        IconCheck,
        Link,
    } from "@imput/helium-prism";
    import { s } from "../lib/strings";
    import { parseLocalizedString } from "../lib/i18n";
    import { setPref, acceptLatestSchema, finishOnboarding } from "../lib/browser";
    import { currentPage, markIntroSeen, nextPage } from "../lib/onboarding-flow";
    import { handoff, introPhase } from "../lib/stage";
    import { PRIVACY_URL, TERMS_URL } from "../lib/links";
    import HelmGlyph from "../components/helm/HelmGlyph.svelte";

    let leaving = false;
    const useDefaults = () => {
        if (leaving) return;
        leaving = true;
        acceptLatestSchema();
        const ready = (async () => {
            await setPref('services.user_consented', true);
            await setPref('completed_onboarding', true);
        })();
        // Straight to the new tab: no voyage, the boat just docks.
        handoff({ story: false, ready, navigate: finishOnboarding });
    }

    const visible = $derived($currentPage === "Welcome");
    const termsParts = parseLocalizedString(s.welcome.terms);
    // Split the greeting into words so each can unfold on arrival.
    const words = s.welcome.greeting.split(/(\s+)/).filter(Boolean);

    const next = () => {
        markIntroSeen();
        nextPage();
        // Land keyboard and screen reader users on the next step's title.
        setTimeout(() => {
            document
                .querySelector<HTMLElement>(".onboarding-page.visible h2")
                ?.focus({ preventScroll: true });
        }, 60);
    }
</script>

<div
    id="welcome-page"
    class="onboarding-page"
    class:visible
    class:launching={$introPhase === "launch"}
    class:arriving={$introPhase === "arriving"}
    data-page="Welcome"
    inert={$introPhase === "launch" || !visible}
>
    <div id="welcome-page-container" data-scrim data-scrim-strength="0.5">
        <div id="welcome-logo-slot" class:landed={$introPhase !== "launch"}>
            <HelmGlyph />
        </div>

        <h1 class="greeting">
            {#each words as word, i}
                {#if word.trim()}
                    <span class="word" style:--i={i}>{word}</span>
                {:else}
                    {word}
                {/if}
            {/each}
        </h1>
        <p class="tagline">{s.welcome.tagline}</p>
        <p class="body">{s.welcome.body}</p>

        <div id="welcome-buttons" class="action-buttons">
            <Button onclick={useDefaults}>
                <IconCheck />
                {s.button.useDefaults}
            </Button>
            <Button primary onclick={next}>
                <IconArrowRight />
                {s.button.configure}
            </Button>
        </div>

        <div id="welcome-footer">
            <p>
                {#each termsParts as part}
                    {#if part.kind === "linkPrivacy"}
                        <Link href={PRIVACY_URL}>{part.text}</Link>
                    {:else if part.kind === "linkTerms"}
                        <Link href={TERMS_URL}>{part.text}</Link>
                    {:else}
                        {part.text}
                    {/if}
                {/each}
                <br />
                {s.welcome.footer}
            </p>
        </div>
    </div>
</div>

<style>
    #welcome-page-container {
        display: flex;
        flex-direction: column;
        align-items: center;
        width: 100%;
        max-width: 640px;
        padding-inline: 24px;
        box-sizing: border-box;
    }

    #welcome-logo-slot {
        width: 92px;
        height: 92px;
        margin-bottom: 22px;
        opacity: 0;

        &.landed {
            opacity: 1;
            transition: opacity 0.15s 0.7s;
        }
    }

    .greeting {
        perspective: 600px;
    }

    .word {
        display: inline-block;
    }

    .tagline {
        margin-top: 16px;
        font-size: clamp(19px, 2vw, 24px);
        font-weight: 480;
        letter-spacing: -0.015em;
        color: var(--paper);
    }

    .body {
        margin-top: 14px;
        max-width: 470px;
        font-size: 16.5px;
        color: var(--secondary);
        text-wrap: pretty;
    }

    #welcome-buttons {
        margin-top: 30px;
        gap: 10px;

        & :global(.button) {
            --size: 46px;
            padding-inline: 20px 22px;
            font-size: 16px;
        }
    }

    #welcome-footer {
        margin-top: 26px;

        & p {
            font-size: 12.5px;
            color: var(--tertiary);
            line-height: 1.55;
        }

        & :global(a) {
            font-size: inherit;
            line-height: inherit;
            color: var(--secondary);
        }
    }

    /* During the launch everything but the slot waits. */
    .launching {
        .greeting, .tagline, .body, #welcome-buttons, #welcome-footer {
            opacity: 0;
        }
    }

    .arriving {
        .word {
            animation: unfold 0.9s var(--ease-out) both;
            animation-delay: calc(0.8s + var(--i) * 0.07s);
            transform-origin: 50% 100%;
        }

        .tagline {
            animation: rise 0.8s var(--ease-out) 0.98s both;
        }

        .body {
            animation: rise 0.8s var(--ease-out) 1.08s both;
        }

        #welcome-buttons {
            animation: rise 0.8s var(--ease-out) 1.18s both;
        }

        #welcome-footer {
            animation: fade 0.8s ease 1.4s both;
        }
    }

    @keyframes unfold {
        from {
            opacity: 0;
            transform: rotateX(-95deg) translateY(18%);
            filter: blur(4px);
        }
        to {
            opacity: 1;
            transform: none;
            filter: blur(0);
        }
    }

    @keyframes rise {
        from {
            opacity: 0;
            translate: 0 22px;
            filter: blur(6px);
        }
    }

    @keyframes fade {
        from { opacity: 0; }
    }

    :global(main.calm) .arriving {
        .word, .tagline, .body, #welcome-buttons, #welcome-footer {
            animation: fade 0.6s ease 0.4s both;
        }
    }
</style>
