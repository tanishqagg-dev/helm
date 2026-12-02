<script lang="ts">
    import { s } from "../lib/strings";
    import { scrollFades } from "../lib/scroll";
    import { substituteLocalizedString } from "../lib/i18n";
    import { currentPage, summary } from "../lib/onboarding-flow";
    import { PRESETS, type Preset } from "../lib/presets";
    import { applyResult, chosenPreset, newTabLookFor, pickPreset, preselectPreset } from "../lib/look";
    import { hasNewTabPreview } from "../lib/browser";
    import { openNewTabPreview } from "../lib/ntp-preview";
    import { pointOf, react } from "../lib/stage";
    import PageHeader from "../components/PageHeader.svelte";
    import PresetSchematic from "../components/helm/PresetSchematic.svelte";

    // Pick your look (track 9, O1 and O4): "Work like…" Helm, Chrome, Arc or
    // Safari, Settings' own built-in presets. The card matching the import is
    // preselected; applying happens on pick, or on Next for the preselected
    // card (lib/look.ts).

    const visible = $derived($currentPage === "HelmLook");

    // Shown through the strings file, so they can be translated. Same words
    // as the presets' `about` and first `lines` entry in Settings.
    const COPY: Record<Preset["id"], { about: string; newTab: string }> = {
        helm: { about: s.look.aboutHelm, newTab: s.look.newTabHelm },
        chrome: { about: s.look.aboutChrome, newTab: s.look.newTabChrome },
        arc: { about: s.look.aboutArc, newTab: s.look.newTabArc },
        safari: { about: s.look.aboutSafari, newTab: s.look.newTabSafari },
    };

    $effect(() => {
        if (visible) preselectPreset();
    });

    const chosen = $derived($chosenPreset);
    const chosenName = $derived(PRESETS.find(p => p.id === chosen)?.name ?? "");

    const status = $derived.by(() => {
        const r = $applyResult;
        if (r.state === "applying") return s.look.applying;
        if (r.state === "failed") return s.look.failed;
        if (r.state === "done") {
            const name = PRESETS.find(p => p.id === r.id)?.name ?? "";
            return r.result.rejected.length
                ? substituteLocalizedString(s.look.appliedPart, { preset: name })
                : substituteLocalizedString(s.look.applied, { preset: name });
        }
        return "";
    });

    // P2: see the real new tab the chosen card leads to, then come back to
    // the same choices. Only where the browser can show it.
    const canPreview = hasNewTabPreview();
    const previewNewTab = () => openNewTabPreview(newTabLookFor(chosen ?? "helm"));

    // Spaces need tabs in the sidebar: every card but Arc turns them off.
    const spacesNote = $derived(!!$summary.arc && chosen !== null && chosen !== "arc");

    const pick = (id: Preset["id"], e: Event) => {
        if (id !== chosen) react("look-change", pointOf(e));
        pickPreset(id);
    };

    // Arrow keys move through the cards, like any radio group.
    const onKeys = (e: KeyboardEvent) => {
        const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1
            : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        const ids = PRESETS.map(p => p.id);
        const i = Math.max(0, ids.indexOf(chosen ?? "helm"));
        const next = ids[(i + dir + ids.length) % ids.length];
        pickPreset(next);
        document.querySelector<HTMLElement>(`[data-preset="${next}"]`)?.focus();
    };
</script>

<div id="helm-look-page" class="onboarding-page" class:visible inert={!visible} data-page="HelmLook">
    <div class="column wide" data-scrim>
        <div class="scrollable-page" use:scrollFades>
            <PageHeader title={s.look.title} subtitle={s.look.subtitle} />

            <!-- svelte-ignore a11y_interactive_supports_focus -->
            <div
                class="presets"
                role="radiogroup"
                aria-label={s.look.groupLabel}
                onkeydown={onKeys}
            >
                {#each PRESETS as preset (preset.id)}
                    <button
                        class="preset"
                        class:chosen={chosen === preset.id}
                        role="radio"
                        aria-checked={chosen === preset.id}
                        tabindex={chosen === preset.id || (!chosen && preset.id === "helm") ? 0 : -1}
                        data-preset={preset.id}
                        data-autofocus={chosen === preset.id || (!chosen && preset.id === "helm") || undefined}
                        onclick={(e) => pick(preset.id, e)}
                    >
                        <PresetSchematic {preset} />
                        <span class="text">
                            <span class="name">
                                {preset.name}
                                <span class="check" aria-hidden="true">
                                    <svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" /></svg>
                                </span>
                            </span>
                            <span class="about">{COPY[preset.id].about}</span>
                            <span class="line">{COPY[preset.id].newTab}</span>
                        </span>
                    </button>
                {/each}
            </div>

            {#if canPreview}
                <button class="preview-ntp" onclick={previewNewTab}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3 9h18" /></svg>
                    {s.look.preview}
                </button>
            {/if}

            <p class="status" aria-live="polite">
                {status}
                {#if spacesNote}
                    <span class="spaces-note">{substituteLocalizedString(s.look.spacesOff, { preset: chosenName })}</span>
                {/if}
            </p>
        </div>
    </div>
</div>

<style>
    .presets {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        width: 100%;
        margin-top: 26px;
    }

    .preset {
        display: flex;
        flex-direction: column;
        /* Buttons centre their content; every card's text starts at its
         * padding so the four line up. */
        align-items: stretch;
        gap: 12px;
        padding: 12px 12px 14px;
        border-radius: 20px;
        text-align: left;
        background: var(--card-bg);
        box-shadow: inset 0 0 0 1px var(--card-line);
        transition:
            background-color 0.3s var(--ease-out),
            box-shadow 0.3s var(--ease-out),
            transform 0.35s var(--ease-spring);

        &:active {
            transform: scale(0.99);
        }

        &.chosen {
            background: rgb(247 245 240 / 0.08);
            box-shadow: inset 0 0 0 1.5px var(--paper);
        }
    }

    @media (hover: hover) {
        .preset:not(.chosen):hover {
            background: var(--card-bg-hover);
            box-shadow: inset 0 0 0 1px var(--card-line-hover);
        }
    }

    .text {
        display: flex;
        flex-direction: column;
        gap: 3px;
        padding: 0 4px;
    }

    .name {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 17px;
        font-weight: 620;
        letter-spacing: -0.015em;
        color: var(--paper);
    }

    .check {
        display: grid;
        place-items: center;
        width: 22px;
        height: 22px;
        border-radius: 50%;
        box-shadow: inset 0 0 0 1.5px rgb(247 245 240 / 0.4);
        transition: background-color 0.2s, box-shadow 0.2s;

        & svg {
            width: 13px;
            height: 13px;
            fill: none;
            stroke: var(--ink);
            stroke-width: 2.4;
            stroke-linecap: round;
            stroke-linejoin: round;
            opacity: 0;
        }
    }

    .chosen .check {
        background: var(--paper);
        box-shadow: none;

        & svg {
            opacity: 1;
        }
    }

    .about {
        font-size: 14px;
        color: var(--secondary);
    }

    .line {
        font-size: 13.5px;
        color: var(--paper);
    }

    .preview-ntp {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        margin-top: 16px;
        padding: 9px 16px;
        border-radius: 999px;
        font-size: 14px;
        font-weight: 560;
        color: var(--paper);
        background: rgb(247 245 240 / 0.08);
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.22);

        & svg {
            width: 18px;
            height: 18px;
            fill: none;
            stroke: currentColor;
            stroke-width: 1.7;
        }

        &:hover {
            background: rgb(247 245 240 / 0.14);
        }
    }

    .status {
        min-height: 1.4em;
        margin-top: 16px;
        font-size: 13.5px;
        color: var(--secondary);
    }

    .spaces-note {
        display: block;
        margin-top: 4px;
    }

    @media (max-width: 720px) {
        .presets {
            grid-template-columns: 1fr;
        }
    }
</style>
