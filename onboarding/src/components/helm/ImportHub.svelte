<script lang="ts">
    import { tick } from "svelte";
    import { Spinner } from "@imput/helium-prism";
    import { s } from "../../lib/strings";
    import { substituteLocalizedString } from "../../lib/i18n";
    import { browserIcon } from "../../lib/browser-icon";
    import { pointOf, react } from "../../lib/stage";
    import { preferences } from "../../lib/browser";
    import { arc } from "../../lib/cargo";
    import { progress } from "../../lib/progress";
    import ServicesNeeded from "../ServicesNeeded.svelte";
    import ImportHeadsUp from "./ImportHeadsUp.svelte";
    import { platform } from "../../lib/platform";
    import { revealTop } from "../../lib/scroll";
    import * as count from "../../lib/counts";
    import {
        chosenItems,
        chosenProfiles,
        ITEM_KEYS,
        profileKey,
        rankedProfiles,
        run,
        shortName,
        startImport,
        supports,
        type ItemKey,
        type RichProfile,
        type Status,
        usesKeychain,
    } from "../../lib/import-run";

    const LABEL: Record<ItemKey, string> = {
        bookmarks: s.dataImport.bookmarks,
        history: s.dataImport.history,
        savedPasswords: s.dataImport.passwords,
        autofillFormData: s.dataImport.autofill,
        searchEngine: s.dataImport.searchEngines,
        extensions: s.dataImport.extensions,
    };

    // A handful of profiles is a list; a long tail hides behind "Show more".
    const FIRST = 4;
    let showAll = $state(false);
    let choosing = $state(false);
    let itemsEl = $state<HTMLDivElement>();

    // Open the type checkboxes and bring them into view.
    const toggleChoose = async () => {
        choosing = !choosing;
        if (!choosing) return;
        await tick();
        revealTop(itemsEl);
    };

    const profiles = $derived($rankedProfiles);
    const shown = $derived(showAll ? profiles : profiles.slice(0, FIRST));
    // Came across already (now or before a restart): shown as done, never
    // chosen again (P1). The receipt above says what came across (P3).
    const imported = $derived(new Set($progress.receipt
        .flatMap(e => e.kind === "profile" && e.ok ? [e.key] : [])));
    const isImported = (p: RichProfile) => imported.has(profileKey(p));
    const chosen = $derived(profiles.filter(p => $chosenProfiles.has(p.id) && !isImported(p)));
    const left = $derived(profiles.filter(p => !isImported(p)).length);
    const running = $derived($run.phase === "running");
    const runProfiles = $derived(profiles.filter(p => p.id in $run.profiles));

    // The button names what it will actually bring (launch review round 2,
    // finding 4): "Import bookmarks and history", not "everything". Never a
    // count of zero: with nothing chosen, it says what to do.
    const kinds = $derived(ITEM_KEYS.filter(k =>
        $chosenItems[k] && chosen.some(p => canBring(p, k))));
    // Every kind, by name, even when that takes two lines.
    const kindsText = $derived(count.list(kinds.map(k => LABEL[k].toLowerCase())));
    const bringLabel = $derived(!chosen.length
        ? s.dataImport.bringNone
        : !kinds.length
        ? s.dataImport.choose
        : chosen.length === 1
        ? substituteLocalizedString(s.dataImport.bringOne, { items: kindsText })
        : substituteLocalizedString(s.dataImport.bringMany, { items: kindsText, count: chosen.length }));

    // Extensions download through Helm services (and its extension proxy).
    const extensionsOn = $derived(
        $preferences["services.enabled"] !== false && $preferences["services.ext_proxy"] !== false
    );
    const canBring = (p: RichProfile, k: ItemKey) =>
        k === "extensions" ? p.extensions && extensionsOn : supports(p, k);
    // Someone chose a profile with extensions that can't come across.
    const extensionsBlocked = $derived(!extensionsOn && chosen.some(p => p.extensions));

    // What a profile holds: counts when the browser reports them, otherwise
    // the kinds of data it has.
    const holds = (p: RichProfile) => ITEM_KEYS
        .filter(k => canBring(p, k))
        .map(k => p.counts?.[k] !== undefined ? `${p.counts[k]} ${LABEL[k].toLowerCase()}` : LABEL[k])
        .join(" · ");

    const toggleProfile = (p: RichProfile, e: Event) => {
        if (isImported(p)) return;
        chosenProfiles.update(set => {
            const next = new Set(set);
            if (next.has(p.id)) next.delete(p.id);
            else {
                next.add(p.id);
                react("import-pick", pointOf(e));
            }
            return next;
        });
    };

    const toggleItem = (k: ItemKey) =>
        chosenItems.update(items => ({ ...items, [k]: !items[k] }));

    // A type is offered only if some chosen profile actually has it.
    const offered = (k: ItemKey) => chosen.some(p => canBring(p, k));

    const itemStatus = (p: RichProfile, k: ItemKey): Status | undefined =>
        $run.items[p.id]?.[k] ?? $run.profiles[p.id];

    // macOS's prompts, said before the button that causes them (launch
    // review, item 12): Safari's data needs Full Disk Access, and saved
    // passwords from a Chrome-based browser unlock with the Mac's password.
    const safariChosen = $derived(chosen.some(p => /safari/i.test(p.name)));
    const keychainChosen = $derived(
        $chosenItems.savedPasswords && chosen.some(p => usesKeychain(p)));

    const bring = (e: Event) => {
        react("import-pick", pointOf(e));
        startImport();
    };
</script>

<div class="hub">
    {#if !running}
        <div class="profiles" role="group" aria-label={s.dataImport.title}>
            {#each shown as p, i (p.id)}
                {@const icon = browserIcon(p.name)}
                {@const done = isImported(p)}
                <label
                    class="profile"
                    class:lead={i === 0}
                    class:chosen={$chosenProfiles.has(p.id) && !done}
                    class:imported={done}
                    style:--i={i}
                >
                    <input
                        type="checkbox"
                        checked={$chosenProfiles.has(p.id) || done}
                        disabled={done}
                        onchange={(e) => toggleProfile(p, e)}
                    />
                    <span class="icon" aria-hidden="true">
                        {#if icon}<img src={icon} alt="" />{/if}
                    </span>
                    <span class="who">
                        <span class="name">{shortName(p.name)}{#if p.profileName}<span class="pname">{p.profileName}</span>{/if}</span>
                        <span class="holds">{done ? s.dataImport.alreadyImported : holds(p)}</span>
                    </span>
                    <span class="tick" aria-hidden="true">
                        <svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" /></svg>
                    </span>
                </label>
            {/each}
            {#if !showAll && profiles.length > FIRST}
                <button class="more" onclick={() => (showAll = true)}>
                    {substituteLocalizedString(s.dataImport.moreProfiles, { count: profiles.length - FIRST })}
                </button>
            {/if}
        </div>

        {#if extensionsBlocked}
            <ServicesNeeded message={s.services.neededExtensions} also="services.ext_proxy" />
        {/if}

        {#if left}
        {#if platform.is.macos && (safariChosen || keychainChosen)}
            <ImportHeadsUp safari={safariChosen} passwords={keychainChosen} signIns={false} />
        {/if}
        <button
            class="bring"
            disabled={!chosen.length || !kinds.length}
            onclick={bring}
            data-autofocus={$arc.status !== "ready" || undefined}
        >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0l-5-5m5 5l5-5M5 20h14" /></svg>
            {bringLabel}
        </button>

        <button
            class="choose"
            aria-expanded={choosing}
            aria-controls="import-items"
            onclick={toggleChoose}
        >
            {s.dataImport.choose}
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg>
        </button>
        {#if choosing}
            <div id="import-items" class="items" bind:this={itemsEl}>
                {#each ITEM_KEYS as k (k)}
                    <label class="item" class:off={!offered(k)}>
                        <input
                            type="checkbox"
                            checked={$chosenItems[k] && offered(k)}
                            disabled={!offered(k)}
                            onchange={() => toggleItem(k)}
                        />
                        <span class="box" aria-hidden="true">
                            <svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" /></svg>
                        </span>
                        {LABEL[k]}
                    </label>
                {/each}
            </div>
        {/if}
        {/if}
    {:else}
        <div class="progress" aria-live="polite">
            {#each runProfiles as p (p.id)}
                {@const icon = browserIcon(p.name)}
                {@const st = $run.profiles[p.id]}
                <div class={["row", st]}>
                    <span class="icon" aria-hidden="true">{#if icon}<img src={icon} alt="" />{/if}</span>
                    <span class="who">
                        <span class="name">{shortName(p.name)}{#if p.profileName}<span class="pname">{p.profileName}</span>{/if}</span>
                        <span class="chips">
                            {#each ITEM_KEYS.filter(k => ($run.asked[p.id] ?? []).includes(k)) as k (k)}
                                {@const n = $run.counts[p.id]?.[k]}
                                <span class={["chip", `is-${itemStatus(p, k)}`]}>
                                    {LABEL[k]}{#if typeof n === "number"}<span class="n">{n.toLocaleString()}</span>{/if}
                                </span>
                            {/each}
                        </span>
                        {#if st === "failed"}
                            <span class="failed-line">
                                {substituteLocalizedString(s.dataImport.failed, { browser: shortName(p.name) })}
                            </span>
                        {/if}
                    </span>
                    <span class="state">
                        {#if st === "importing"}
                            <Spinner size={18} />
                        {:else if st === "waiting"}
                            <span class="waiting">{s.dataImport.waiting}</span>
                        {:else if st === "done"}
                            <svg class="ok" viewBox="0 0 16 16" aria-label="✓"><path d="M3.5 8.5l3 3 6-7" /></svg>
                        {:else if st === "failed"}
                            <span class="bang" aria-hidden="true">!</span>
                        {/if}
                    </span>
                </div>
            {/each}
            <p class="status">{s.dataImport.importing}</p>
        </div>
    {/if}
</div>

<style>
    .hub {
        display: flex;
        flex-direction: column;
        gap: 12px;
        width: 100%;
        text-align: left;
    }

    .profiles {
        display: flex;
        flex-direction: column;
        gap: 6px;
    }

    input[type="checkbox"] {
        position: absolute;
        width: 1px;
        height: 1px;
        opacity: 0;
        pointer-events: none;
    }

    .profile {
        position: relative;
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 12px 14px;
        border-radius: 16px;
        cursor: pointer;
        background: var(--row-fill);
        box-shadow: inset 0 0 0 1px var(--card-line);
        transition: background-color 0.25s, box-shadow 0.25s, transform 0.3s var(--ease-spring);
        animation: row-in 0.6s var(--ease-out) both;
        animation-delay: calc(0.05s + var(--i) * 0.05s);

        &.lead {
            padding: 16px;
            gap: 16px;

            & .icon {
                width: 48px;
                height: 48px;
            }

            & .name {
                font-size: 18px;
            }
        }

        &.chosen {
            background: var(--row-fill-chosen);
            box-shadow: inset 0 0 0 1.5px var(--paper);
        }

        &.imported {
            cursor: default;

            & .tick {
                background: rgb(120 220 160);
                box-shadow: none;

                & svg {
                    opacity: 1;
                    scale: 1;
                }
            }
        }

        &:has(input:focus-visible) {
            outline: 2px solid var(--paper);
            outline-offset: 3px;
        }

        &:active {
            transform: scale(0.99);
        }
    }

    @media (hover: hover) {
        .profile:not(.chosen):hover {
            background: var(--card-bg-hover);
        }
    }

    .icon {
        flex: none;
        width: 34px;
        height: 34px;

        & img {
            width: 100%;
            height: 100%;
            display: block;
        }
    }

    .who {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 3px;
        min-width: 0;
    }

    .name {
        font-size: 15.5px;
        font-weight: 580;
        color: var(--paper);
    }

    .pname {
        margin-left: 8px;
        font-weight: 450;
        color: var(--secondary);
    }

    .holds {
        font-size: 13px;
        color: var(--secondary);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .tick {
        flex: none;
        display: grid;
        place-items: center;
        width: 26px;
        height: 26px;
        border-radius: 50%;
        box-shadow: inset 0 0 0 1.5px rgb(247 245 240 / 0.35);
        transition: background-color 0.2s, box-shadow 0.2s;

        & svg {
            width: 15px;
            height: 15px;
            fill: none;
            stroke: var(--ink);
            stroke-width: 2.4;
            stroke-linecap: round;
            stroke-linejoin: round;
            opacity: 0;
            scale: 0.5;
            transition: opacity 0.15s, scale 0.3s var(--ease-spring);
        }
    }

    .chosen .tick {
        background: var(--paper);
        box-shadow: none;

        & svg {
            opacity: 1;
            scale: 1;
        }
    }

    .more {
        align-self: flex-start;
        padding: 6px 10px;
        border-radius: 10px;
        font-size: 13.5px;
        color: var(--secondary);
        background: none;

        &:hover {
            color: var(--paper);
        }
    }

    /* A long list of profiles never hides the action: it sticks to the
     * bottom of the step's scrolling area until its own place scrolls up. */
    .bring {
        position: sticky;
        bottom: 4px;
        z-index: 2;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        width: 100%;
        min-height: 54px;
        margin-top: 4px;
        padding: 8px 18px;
        border-radius: 16px;
        font-size: 17px;
        text-wrap: balance;
        font-weight: 600;
        color: var(--ink);
        background: var(--paper);
        box-shadow: 0 16px 40px -18px rgb(255 255 255 / 0.6);
        transition: transform 0.3s var(--ease-spring), box-shadow 0.3s, opacity 0.2s;

        & svg {
            width: 20px;
            height: 20px;
            fill: none;
            stroke: currentColor;
            stroke-width: 2.2;
            stroke-linecap: round;
            stroke-linejoin: round;
            flex: none;
        }

        &:disabled {
            opacity: 0.45;
            box-shadow: none;
        }
    }

    @media (hover: hover) {
        .bring:not(:disabled):hover {
            transform: translateY(-1px);
            box-shadow: 0 20px 44px -18px rgb(255 255 255 / 0.75);
        }
    }

    .choose {
        align-self: center;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border-radius: 10px;
        font-size: 13.5px;
        color: var(--secondary);
        background: none;

        & svg {
            width: 14px;
            height: 14px;
            fill: none;
            stroke: currentColor;
            stroke-width: 1.8;
            transition: rotate 0.3s var(--ease-out);
        }

        &[aria-expanded="true"] svg {
            rotate: 180deg;
        }

        &:hover {
            color: var(--paper);
        }
    }

    .items {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 6px;
        animation: row-in 0.4s var(--ease-out) both;
    }

    .item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 12px;
        font-size: 14px;
        cursor: pointer;
        background: var(--card-bg);
        box-shadow: inset 0 0 0 1px var(--card-line);

        &.off {
            opacity: 0.4;
            cursor: default;
        }

        &:has(input:focus-visible) {
            outline: 2px solid var(--paper);
            outline-offset: 2px;
        }
    }

    .box {
        flex: none;
        display: grid;
        place-items: center;
        width: 18px;
        height: 18px;
        border-radius: 5px;
        box-shadow: inset 0 0 0 1.5px rgb(247 245 240 / 0.4);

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

    .item:has(input:checked) .box {
        background: var(--paper);
        box-shadow: none;

        & svg {
            opacity: 1;
        }
    }

    /* ---- progress ---- */

    .progress {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    .row {
        display: flex;
        align-items: flex-start;
        gap: 14px;
        padding: 14px;
        border-radius: 16px;
        background: var(--row-fill);
        box-shadow: inset 0 0 0 1px var(--card-line);
        transition: box-shadow 0.3s;

        &.done {
            box-shadow: inset 0 0 0 1.5px rgb(120 220 160 / 0.55);
        }

        &.failed {
            box-shadow: inset 0 0 0 1.5px rgb(255 45 58 / 0.6);
        }

        & .icon {
            margin-top: 2px;
        }
    }

    .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 6px;
    }

    .chip {
        position: relative;
        overflow: hidden;
        padding: 3px 9px;
        border-radius: 999px;
        font-size: 12px;
        color: var(--secondary);
        background: rgb(247 245 240 / 0.06);
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.1);
        transition: color 0.3s, background-color 0.3s;

        &.is-importing::after {
            content: "";
            position: absolute;
            inset: 0;
            background: linear-gradient(90deg, transparent, rgb(247 245 240 / 0.18), transparent);
            animation: chip-sheen 1.1s ease-in-out infinite;
        }

        & .n {
            margin-left: 6px;
            font-variant-numeric: tabular-nums;
            color: var(--secondary);
        }

        /* Landed: a quiet label, not a filled pill that reads as a button.
         * (is-*, so a row's state class never matches a chip's.) */
        &.is-done {
            color: var(--paper);
            background: rgb(120 220 160 / 0.1);
            box-shadow: inset 0 0 0 1px rgb(120 220 160 / 0.28);
        }
    }

    .state {
        flex: none;
        display: grid;
        place-items: center;
        min-width: 26px;
        height: 26px;
        margin-top: 4px;
    }

    .waiting {
        font-size: 12px;
        color: var(--tertiary);
    }

    .ok {
        width: 22px;
        height: 22px;
        fill: none;
        stroke: rgb(120 220 160);
        stroke-width: 2.4;
        stroke-linecap: round;
        stroke-linejoin: round;
        animation: pop 0.45s var(--ease-spring) both;
    }

    .bang {
        display: grid;
        place-items: center;
        width: 22px;
        height: 22px;
        border-radius: 50%;
        font-weight: 700;
        font-size: 13px;
        color: var(--paper);
        background: var(--ember);
    }

    .failed-line {
        margin-top: 8px;
        font-size: 13px;
        color: var(--paper);
    }

    .status {
        text-align: center;
        font-size: 13.5px;
        color: var(--secondary);
    }

    @keyframes row-in {
        from {
            opacity: 0;
            translate: 0 10px;
        }
    }

    @keyframes pop {
        from {
            opacity: 0;
            scale: 0.4;
        }
    }

    @keyframes chip-sheen {
        from { translate: -100% 0; }
        to { translate: 100% 0; }
    }

    @media (max-width: 560px) {
        .items {
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .profile, .items, .ok {
            animation: none;
        }

        .chip.is-importing::after {
            animation: none;
        }
    }
</style>
