<script lang="ts">
    import { s } from "../lib/strings";
    import { substituteLocalizedString } from "../lib/i18n";
    import { platform } from "../lib/platform";
    import { currentPage } from "../lib/onboarding-flow";
    import { helmPrefs, setHelmPref, type HelmPreferences } from "../lib/browser";
    import { pointOf, react, reducedMotion, transitioning } from "../lib/stage";
    import PageHeader from "../components/PageHeader.svelte";
    import FeaturePreview from "../components/helm/previews/FeaturePreview.svelte";

    type FeaturePref = "helm.features.auto_pip" | "helm.features.command_bar";

    // The command bar is ⌘E, so sites keep their own ⌘K.
    const shortcut = platform.is.macos ? ["⌘", "E"] : ["Ctrl", "E"];
    // Cleaner pages has no switch: uBlock's annoyance lists hide cookie
    // banners and nags, always on. It stays as a card so people know.
    const features: {
        pref?: FeaturePref;
        kind: "autoclean" | "pip" | "command";
        title: string;
        desc: string;
    }[] = [
        {
            kind: "autoclean",
            title: s.features.autocleanTitle,
            desc: s.features.autocleanDesc,
        },
        {
            pref: "helm.features.auto_pip",
            kind: "pip",
            title: s.features.pipTitle,
            desc: s.features.pipDesc,
        },
        {
            pref: "helm.features.command_bar",
            kind: "command",
            title: substituteLocalizedString(s.features.commandTitle, {
                shortcut: shortcut.join(platform.is.macos ? "" : "+"),
            }),
            desc: s.features.commandDesc,
        },
    ];

    const visible = $derived($currentPage === "HelmFeatures");
    const play = $derived(visible && !$reducedMotion && !$transitioning);

    const toggle = (pref: keyof HelmPreferences, e: Event) => {
        const next = !$helmPrefs[pref];
        setHelmPref(pref as FeaturePref, next);
        react(next ? "feature-on" : "feature-off", pointOf(e));
    };
</script>

<div id="helm-features-page" class="onboarding-page" class:visible data-page="HelmFeatures">
    <div class="scrollable-page wide" data-scrim>
        <PageHeader
            eyebrow={s.ai.eyebrow}
            title={s.features.title}
            subtitle={s.features.subtitle}
        />

        <div class="features">
            {#each features as f, i (f.kind)}
                {#if f.pref}
                    {@const pref = f.pref}
                    {@const on = $helmPrefs[pref]}
                    <button
                        class="feature"
                        class:on
                        role="switch"
                        aria-checked={on}
                        style:--i={i}
                        onclick={(e) => toggle(pref, e)}
                    >
                        <FeaturePreview kind={f.kind} {on} {play} demo={s.features.commandDemo} {shortcut} />
                        <span class="meta">
                            <span class="text">
                                <span class="title">{f.title}</span>
                                <span class="desc">{f.desc}</span>
                            </span>
                            <span class="switch" aria-hidden="true"><span></span></span>
                        </span>
                    </button>
                {:else}
                    <div class="feature on info" style:--i={i}>
                        <FeaturePreview kind={f.kind} on={true} {play} demo={s.features.commandDemo} {shortcut} />
                        <span class="meta">
                            <span class="text">
                                <span class="title">{f.title}</span>
                                <span class="desc">{f.desc}</span>
                            </span>
                            <span class="badge">{s.features.alwaysOn}</span>
                        </span>
                    </div>
                {/if}
            {/each}
        </div>
    </div>
</div>

<style>
    .wide {
        max-width: 960px;
    }

    .features {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 12px;
        width: 100%;
        margin-top: 30px;
    }

    .feature {
        display: flex;
        flex-direction: column;
        gap: 14px;
        padding: 10px 10px 16px;
        border-radius: 20px;
        text-align: left;
        background: var(--card-bg);
        box-shadow: inset 0 0 0 1px var(--card-line);
        transition:
            background-color 0.3s var(--ease-out),
            box-shadow 0.3s var(--ease-out),
            transform 0.4s var(--ease-spring);
        animation: card-in 0.75s var(--ease-out) both;
        animation-delay: calc(0.3s + var(--i) * 0.08s);

        &.on {
            box-shadow: inset 0 0 0 1.5px rgb(247 245 240 / 0.7), 0 20px 40px -24px rgb(247 245 240 / 0.4);
        }

        &:not(.on) :global(.preview) {
            filter: saturate(0.4) brightness(0.8);
        }

        &:active:not(.info) {
            transform: scale(0.985);
        }

        &.info {
            box-shadow: inset 0 0 0 1px var(--card-line);
        }
    }

    .badge {
        flex: none;
        margin-top: 1px;
        padding: 4px 9px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 560;
        white-space: nowrap;
        color: var(--secondary);
        background: rgb(247 245 240 / 0.08);
    }

    @media (hover: hover) {
        .feature:not(.info):hover {
            background: var(--card-bg-hover);
        }
    }

    .feature :global(.preview) {
        transition: filter 0.4s;
    }

    .meta {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 0 6px;
    }

    .text {
        display: flex;
        flex-direction: column;
        gap: 4px;
        flex: 1;
    }

    .title {
        font-size: 15.5px;
        font-weight: 580;
        letter-spacing: -0.01em;
        color: var(--paper);
    }

    .desc {
        font-size: 13.5px;
        line-height: 1.38;
        color: var(--secondary);
    }

    .switch {
        flex: none;
        width: 38px;
        height: 22px;
        margin-top: 1px;
        padding: 3px;
        border-radius: 999px;
        background: rgb(247 245 240 / 0.18);
        transition: background-color 0.25s;

        & span {
            display: block;
            width: 16px;
            height: 16px;
            border-radius: 50%;
            background: var(--paper);
            transition: translate 0.35s var(--ease-spring), background-color 0.25s;
        }
    }

    .on .switch {
        background: var(--paper);

        & span {
            translate: 16px 0;
            background: var(--ink);
        }
    }

    @keyframes card-in {
        from {
            opacity: 0;
            transform: perspective(800px) rotateX(-24deg) translateY(24px);
        }
    }

    @media (max-width: 820px) {
        .features {
            grid-template-columns: 1fr;
            max-width: 420px;
            margin-inline: auto;
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .feature {
            animation: none;
        }
    }
</style>
