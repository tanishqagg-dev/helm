<script lang="ts">
    import { s } from "../lib/strings";
    import { substituteLocalizedString } from "../lib/i18n";
    import { currentPage } from "../lib/onboarding-flow";
    import { helmPrefs, setHelmPref, type AIClient } from "../lib/browser";
    import { pointOf, react } from "../lib/stage";
    import PageHeader from "../components/PageHeader.svelte";
    import HelmAppIcon from "../components/helm/HelmAppIcon.svelte";

    import claudeLogo from "../assets/ai/claude.webp";
    import codexLogo from "../assets/ai/codex.webp";
    import t3codeLogo from "../assets/ai/t3code.webp";

    // Product names and logos belong to their makers and aren't translated.
    const CLIENTS: { id: Exclude<AIClient, "none">; name: string; desc: string; logo: string }[] = [
        { id: "claude", name: "Claude", desc: s.ai.claudeDesc, logo: claudeLogo },
        { id: "codex", name: "Codex", desc: s.ai.codexDesc, logo: codexLogo },
        { id: "t3code", name: "T3 Code", desc: s.ai.t3codeDesc, logo: t3codeLogo },
    ];
    const HITCH = "Hitch";

    const visible = $derived($currentPage === "ConnectAI");
    const chosen = $derived($helmPrefs["helm.ai.client"]);
    const client = $derived(CLIENTS.find(c => c.id === chosen));
    const ready = $derived(client
        ? substituteLocalizedString(s.ai.ready, { client: client.name })
        : "");

    const pick = (id: AIClient, e: Event) => {
        setHelmPref("helm.ai.client", id);
        react(id === "none" ? "ai-none" : "ai-pick", pointOf(e));
    };

    // Arrow keys move through the options, like any radio group.
    const onKeys = (e: KeyboardEvent) => {
        const order: AIClient[] = [...CLIENTS.map(c => c.id), "none"];
        const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1
            : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        const i = Math.max(0, order.indexOf(chosen));
        const next = order[(i + dir + order.length) % order.length];
        pick(next, e);
        document.querySelector<HTMLElement>(`[data-client="${next}"]`)?.focus();
    };
</script>

<div id="connect-ai-page" class="onboarding-page" class:visible data-page="ConnectAI">
    <div class="scrollable-page wide" data-scrim>
        <PageHeader
            eyebrow={s.ai.eyebrow}
            title={s.ai.title}
            subtitle={s.ai.subtitle}
        />

        <!-- svelte-ignore a11y_interactive_supports_focus -->
        <div
            class="picker"
            class:has-choice={!!client}
            role="radiogroup"
            aria-label={s.ai.title}
            onkeydown={onKeys}
        >
            <div class="clients">
                {#each CLIENTS as c, i (c.id)}
                    <button
                        class="client"
                        class:chosen={chosen === c.id}
                        role="radio"
                        aria-checked={chosen === c.id}
                        tabindex={chosen === c.id || (!client && i === 0) ? 0 : -1}
                        data-client={c.id}
                        style:--i={i}
                        onclick={(e) => pick(c.id, e)}
                    >
                        <span class="logo">
                            <img src={c.logo} alt="" width="72" height="72" draggable="false" />
                        </span>
                        <span class="name">{c.name}</span>
                        <span class="desc">{c.desc}</span>
                        <span class="check" aria-hidden="true">
                            <svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" /></svg>
                        </span>
                    </button>
                {/each}
            </div>

            {#if client}
                {#key client.id}
                    <div class="link" aria-live="polite">
                        <div class="rope" aria-hidden="true">
                            <img class="node-logo" src={client.logo} alt="" width="40" height="40" />
                            <svg class="line" viewBox="0 0 100 10" preserveAspectRatio="none">
                                <path class="cord" pathLength="100" d="M0 5 C20 0 30 10 50 5 S80 0 100 5" />
                                <path class="signal" pathLength="100" d="M0 5 C20 0 30 10 50 5 S80 0 100 5" />
                            </svg>
                            <span class="knot mono">{HITCH}</span>
                            <svg class="line" viewBox="0 0 100 10" preserveAspectRatio="none">
                                <path class="cord" pathLength="100" d="M0 5 C20 10 30 0 50 5 S80 10 100 5" />
                                <path class="signal late" pathLength="100" d="M0 5 C20 10 30 0 50 5 S80 10 100 5" />
                            </svg>
                            <span class="node-helm"><HelmAppIcon /></span>
                        </div>
                        <p class="ready">
                            {ready}
                            <span class="soon mono">{s.ai.soonTag}</span>
                        </p>
                    </div>
                {/key}
            {/if}

            <button
                class="none"
                class:chosen={chosen === "none"}
                role="radio"
                aria-checked={chosen === "none"}
                tabindex={chosen === "none" ? 0 : -1}
                data-client="none"
                onclick={(e) => pick("none", e)}
            >
                <span class="none-title">{s.ai.noneTitle}</span>
                <span class="none-desc">{s.ai.noneDesc}</span>
            </button>
        </div>

        <p class="safety">{s.ai.safety}</p>
    </div>
</div>

<style>
    .wide {
        max-width: 720px;
    }

    .picker {
        width: 100%;
        margin-top: 30px;
    }

    .clients {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 12px;
    }

    .client {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        padding: 22px 14px 18px;
        border-radius: 22px;
        text-align: center;
        background: var(--card-bg);
        box-shadow: inset 0 0 0 1px var(--card-line);
        transition:
            background-color 0.3s var(--ease-out),
            box-shadow 0.3s var(--ease-out),
            opacity 0.3s,
            transform 0.45s var(--ease-spring);
        animation: card-in 0.7s var(--ease-out) both;
        animation-delay: calc(0.3s + var(--i) * 0.07s);

        &:active {
            transform: scale(0.97);
        }
    }

    @media (hover: hover) {
        .client:hover {
            background: var(--card-bg-hover);
            box-shadow: inset 0 0 0 1px var(--card-line-hover);

            & .logo {
                transform: translateY(-3px) rotate(-3deg);
            }
        }
    }

    .logo {
        display: block;
        width: 72px;
        height: 72px;
        margin-bottom: 10px;
        transition: transform 0.5s var(--ease-spring);
        filter: drop-shadow(0 10px 18px rgb(0 0 0 / 0.45));

        & img {
            display: block;
            width: 100%;
            height: 100%;
        }
    }

    .name {
        font-size: 18px;
        font-weight: 620;
        letter-spacing: -0.02em;
        color: var(--paper);
    }

    .desc {
        font-size: 13px;
        line-height: 1.35;
        color: var(--secondary);
    }

    .check {
        position: absolute;
        top: 12px;
        right: 12px;
        display: grid;
        place-items: center;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: var(--paper);
        opacity: 0;
        scale: 0.4;
        transition: opacity 0.2s, scale 0.4s var(--ease-spring);

        & svg {
            width: 14px;
            height: 14px;
            fill: none;
            stroke: var(--ink);
            stroke-width: 2.2;
            stroke-linecap: round;
            stroke-linejoin: round;
        }
    }

    .client.chosen {
        background: rgb(247 245 240 / 0.1);
        box-shadow: inset 0 0 0 1.5px var(--paper), 0 24px 50px -28px rgb(247 245 240 / 0.5);
        transform: translateY(-4px);

        & .logo {
            transform: scale(1.08);
        }

        & .check {
            opacity: 1;
            scale: 1;
        }
    }

    /* Once something is picked, the others step back. */
    .has-choice .client:not(.chosen) {
        opacity: 0.55;
    }

    .has-choice .client:not(.chosen):hover {
        opacity: 0.9;
    }

    .link {
        margin-top: 14px;
        padding: 16px 20px 14px;
        border-radius: 20px;
        background: rgb(10 10 12 / 0.55);
        box-shadow: inset 0 0 0 1px var(--card-line);
        animation: link-in 0.55s var(--ease-out) both;
    }

    .rope {
        display: flex;
        align-items: center;
    }

    .node-logo {
        flex: none;
        width: 40px;
        height: 40px;
        animation: pop 0.5s var(--ease-spring) both;
    }

    .knot {
        flex: none;
        display: inline-grid;
        place-items: center;
        height: 30px;
        padding: 0 12px;
        border-radius: 999px;
        font-size: 12.5px;
        color: var(--paper);
        box-shadow: inset 0 0 0 1.5px var(--flare);
        animation: pop 0.5s var(--ease-spring) 0.3s both;
    }

    .node-helm {
        flex: none;
        width: 40px;
        height: 40px;
        animation: pop 0.5s var(--ease-spring) 0.6s both;

        & :global(.helm-app-icon) {
            width: 100%;
            height: 100%;
        }
    }

    .line {
        flex: 1;
        height: 14px;
        margin: 0 6px;
        overflow: visible;

        & path {
            fill: none;
        }

        & .cord {
            stroke: rgb(247 245 240 / 0.55);
            stroke-width: 1.4px;
            stroke-dasharray: 100;
            stroke-dashoffset: 100;
            animation: draw 0.5s var(--ease-out) 0.15s forwards;
        }

        & .signal {
            stroke: var(--ember);
            stroke-width: 2.2px;
            stroke-linecap: round;
            stroke-dasharray: 8 100;
            stroke-dashoffset: 8;
            filter: drop-shadow(0 0 4px var(--ember));
            animation: signal 1.8s cubic-bezier(0.55, 0, 0.45, 1) 0.9s infinite;
        }

        & .signal.late {
            animation-delay: 1.5s;
        }
    }

    .line:nth-of-type(2) .cord {
        animation-delay: 0.45s;
    }

    .ready {
        margin-top: 12px;
        font-size: 14.5px;
        line-height: 1.45;
        color: var(--paper);
        text-align: left;
    }

    .soon {
        display: inline-block;
        margin-left: 6px;
        font-size: 10.5px;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        padding: 2px 8px;
        border-radius: 999px;
        color: var(--flare);
        box-shadow: inset 0 0 0 1px rgb(255 122 26 / 0.5);
        vertical-align: 1px;
    }

    .none {
        display: flex;
        width: 100%;
        align-items: baseline;
        justify-content: space-between;
        gap: 12px;
        margin-top: 12px;
        padding: 12px 18px;
        border-radius: 16px;
        text-align: left;
        background: transparent;
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.1);
        transition: background-color 0.3s, box-shadow 0.3s;

        &.chosen {
            background: rgb(247 245 240 / 0.06);
            box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.45);
        }
    }

    @media (hover: hover) {
        .none:hover {
            background: rgb(247 245 240 / 0.05);
        }
    }

    .none-title {
        font-size: 15px;
        font-weight: 560;
        color: var(--paper);
    }

    .none-desc {
        font-size: 13.5px;
        color: var(--secondary);
    }

    .safety {
        margin-top: 14px;
        font-size: 13px;
        color: var(--tertiary);
    }

    @keyframes card-in {
        from {
            opacity: 0;
            transform: perspective(700px) rotateX(-30deg) translateY(20px);
        }
    }

    @keyframes link-in {
        from {
            opacity: 0;
            translate: 0 -8px;
            clip-path: inset(0 0 100% 0 round 20px);
        }
        to {
            clip-path: inset(0 0 0 0 round 20px);
        }
    }

    @keyframes pop {
        from {
            opacity: 0;
            scale: 0.6;
        }
    }

    @keyframes draw {
        to { stroke-dashoffset: 0; }
    }

    @keyframes signal {
        from { stroke-dashoffset: 8; }
        to { stroke-dashoffset: -100; }
    }

    @media (max-width: 640px) {
        .clients {
            grid-template-columns: 1fr;
        }

        .client {
            flex-direction: row;
            text-align: left;
            gap: 14px;
            padding: 14px;
        }

        .logo {
            width: 52px;
            height: 52px;
            margin: 0;
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .client, .link, .node-logo, .knot, .node-helm {
            animation: none;
        }

        .line .cord {
            animation: none;
            stroke-dashoffset: 0;
        }

        .line .signal {
            animation: none;
            opacity: 0;
        }
    }
</style>
