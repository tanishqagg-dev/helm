<script lang="ts">
    import { tick } from "svelte";
    import { s } from "../../lib/strings";
    import { substituteLocalizedString } from "../../lib/i18n";
    import * as count from "../../lib/counts";
    import { progress, type ReceiptEntry } from "../../lib/progress";
    import { profileKey, rankedProfiles, retry, run, type ItemKey } from "../../lib/import-run";
    import { importSignIns, signIns, signInSourceFromLabel } from "../../lib/cargo";
    import { revealTop } from "../../lib/scroll";

    // What actually came across (phase 2, P3), per source, with anything
    // skipped or failed. Kept through a restart (P1). A failed source offers
    // its own retry, which re-runs that source and nothing else.

    const LABEL: Record<ItemKey, string> = {
        bookmarks: s.dataImport.bookmarks,
        history: s.dataImport.history,
        savedPasswords: s.dataImport.passwords,
        autofillFormData: s.dataImport.autofill,
        searchEngine: s.dataImport.searchEngines,
        extensions: s.dataImport.extensions,
    };
    const lang = () => document.documentElement.lang || navigator.language || "en";
    const lower = (x: string) => x.toLocaleLowerCase(lang());
    const upperFirst = (x: string) => x.charAt(0).toLocaleUpperCase(lang()) + x.slice(1);
    const itemList = (keys: string[]) =>
        count.list(keys.map(k => lower(LABEL[k as ItemKey] ?? k)));

    const ORDER = { arc: 0, profile: 1, signins: 2 } as const;
    const entries = $derived([...$progress.receipt].sort((a, b) => ORDER[a.kind] - ORDER[b.kind]));

    const SIGNIN_ERROR: Record<string, string> = {
        denied: s.signins.denied,
        unreadable: s.signins.unreadable,
        unsupported: s.signins.unsupported,
        other: s.signins.unreadable,
    };

    type Line = {
        id: string;
        ok: boolean;
        text: string;
        notes: string[];
        action?: { label: string; run: () => void; busy: boolean };
    };

    const lineFor = (e: ReceiptEntry): Line => {
        const line = (source: string, what: string) =>
            substituteLocalizedString(s.receipt.line, { source, what });
        if (e.kind === "arc") {
            const what = [
                count.spaces(e.counts.spaces),
                count.pins(e.counts.pins),
                count.folders(e.counts.folders),
                ...(e.counts.favourites ? [count.favourites(e.counts.favourites)] : []),
            ].join(", ");
            return { id: "arc", ok: true, text: line("Arc", what), notes: [s.arc.switchSpaces] };
        }
        if (e.kind === "profile") {
            if (!e.ok) {
                const profile = $rankedProfiles.find(p => profileKey(p) === e.key);
                return {
                    id: e.key,
                    ok: false,
                    text: substituteLocalizedString(s.dataImport.failed, { browser: e.label }),
                    notes: [],
                    action: profile
                        ? { label: s.dataImport.retry, run: () => retry(profile.id), busy: $run.phase === "running" }
                        : undefined,
                };
            }
            return {
                id: e.key,
                ok: true,
                text: line(e.label, itemList(e.items)),
                notes: e.failed.length
                    ? [substituteLocalizedString(s.receipt.failedItems, { items: upperFirst(itemList(e.failed)) })]
                    : [],
            };
        }
        const source = substituteLocalizedString(s.receipt.signinsSource, { browser: e.label });
        if (e.error) {
            const busy = $signIns.runs[e.id]?.status === "importing";
            return {
                id: e.id,
                ok: false,
                text: line(source, SIGNIN_ERROR[e.error]),
                notes: [],
                action: e.error === "unsupported" ? undefined : {
                    label: s.receipt.signinsRetry,
                    run: () => importSignIns(signInSourceFromLabel(e.id, e.label)),
                    busy,
                },
            };
        }
        const what = [count.sites(e.sites ?? e.imported ?? 0), ...(e.skipped ? [count.skipped(e.skipped)] : [])];
        return { id: e.id, ok: true, text: line(source, what.join(", ")), notes: [s.signins.google] };
    };

    const lines = $derived(entries.map(lineFor));

    // Something new came across: bring the receipt's top into view.
    let section = $state<HTMLElement>();
    let seen = $progress.receipt.length;
    $effect(() => {
        const n = $progress.receipt.length;
        if (n > seen) tick().then(() => revealTop(section));
        seen = n;
    });
</script>

{#if lines.length}
    <section class="receipt" bind:this={section} aria-labelledby="receipt-title">
        <h3 id="receipt-title">{s.receipt.title}</h3>
        <ul>
            {#each lines as l (l.id)}
                <li class:failed={!l.ok}>
                    {#if l.ok}
                        <svg class="mark" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>
                    {:else}
                        <span class="mark bang" aria-hidden="true">!</span>
                    {/if}
                    <span class="what">
                        <span class="text">{l.text}</span>
                        {#each l.notes as note}
                            <span class="note">{note}</span>
                        {/each}
                    </span>
                    {#if l.action}
                        <button class="retry" disabled={l.action.busy} onclick={l.action.run}>{l.action.label}</button>
                    {/if}
                </li>
            {/each}
        </ul>
    </section>
{/if}

<style>
    .receipt {
        display: flex;
        flex-direction: column;
        gap: 10px;
        width: 100%;
        box-sizing: border-box;
        padding: 16px 18px;
        border-radius: 18px;
        text-align: left;
        background: rgb(120 220 160 / 0.06);
        box-shadow: inset 0 0 0 1px rgb(120 220 160 / 0.28);

        & h3 {
            font-size: 15px;
            font-weight: 600;
        }
    }

    ul {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin: 0;
        padding: 0;
        list-style: none;
    }

    li {
        display: flex;
        align-items: flex-start;
        gap: 10px;
    }

    .mark {
        flex: none;
        width: 18px;
        height: 18px;
        margin-top: 1px;
        fill: none;
        stroke: rgb(120 220 160);
        stroke-width: 2.4;
        stroke-linecap: round;
        stroke-linejoin: round;

        &.bang {
            display: grid;
            place-items: center;
            border-radius: 50%;
            font-size: 12px;
            font-weight: 700;
            color: var(--ink);
            background: var(--flare);
        }
    }

    .what {
        display: flex;
        flex-direction: column;
        gap: 2px;
        flex: 1;
        min-width: 0;
    }

    .text {
        font-size: 14.5px;
        color: var(--paper);
        text-wrap: pretty;
    }

    .note {
        font-size: 13px;
        color: var(--secondary);
    }

    .retry {
        flex: none;
        padding: 6px 12px;
        border-radius: 999px;
        font-size: 13px;
        font-weight: 560;
        color: var(--ink);
        background: var(--paper);

        &:disabled {
            opacity: 0.6;
        }
    }
</style>
