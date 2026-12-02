<script lang="ts">
    import { Spinner } from "@imput/helium-prism";
    import { s } from "../../lib/strings";
    import { substituteLocalizedString } from "../../lib/i18n";
    import { browserIcon } from "../../lib/browser-icon";
    import * as count from "../../lib/counts";
    import { arc, importArc } from "../../lib/cargo";

    // The Arc rescue (track 9, O5): the user's real spaces, pins and folders,
    // in Arc's order, before one Import button. This is the only place setup
    // teaches spaces. Once Arc has come across (here, or before a restart:
    // ArcPreview.imported), the receipt above carries it instead.

    const icon = browserIcon("Arc");
    const state = $derived($arc);
    const preview = $derived("preview" in state ? state.preview : null);
    const reason = $derived(preview
        ? substituteLocalizedString(s.arc.reason, { date: count.longDate(preview.stopsOn) })
        : "");

    const spaceMeta = (pins: number, folders: number) =>
        [count.pins(pins), ...(folders ? [count.folders(folders)] : [])].join(" · ");

    const totals = $derived(preview ? [
        count.spaces(preview.totals.spaces),
        count.pins(preview.totals.pins),
        count.folders(preview.totals.folders),
        ...(preview.favourites ? [count.favourites(preview.favourites)] : []),
    ].join(" · ") : "");

</script>

{#if preview && state.status !== "done"}
    <section class="arc" aria-labelledby="arc-title">
        <header>
            {#if icon}<img class="arc-icon" src={icon} alt="" />{/if}
            <div>
                <h3 id="arc-title">{reason}</h3>
                <p>{s.arc.body}</p>
            </div>
        </header>

        <ol class="spaces" aria-label={s.arc.spacesLabel}>
            {#each preview.spaces as space (space.id)}
                <li class="space">
                    <span class="mark" aria-hidden="true">
                        {#if space.icon}
                            {space.icon}
                        {:else}
                            <i style:background={space.color || "rgb(247 245 240 / 0.5)"}></i>
                        {/if}
                    </span>
                    <span class="what">
                        <span class="title">
                            {space.title || s.arc.untitled}
                            <span class="meta">{spaceMeta(space.pins, space.folders)}</span>
                        </span>
                        {#if space.firstPins.length}
                            <span class="pins">{space.firstPins.join(", ")}</span>
                        {/if}
                    </span>
                </li>
            {/each}
        </ol>

        <p class="totals">{totals}</p>

        {#if state.status === "failed"}
            <p class="failed" role="alert">{s.arc.failed}</p>
        {/if}
        <button
            class="import"
            disabled={state.status === "importing"}
            onclick={importArc}
            data-autofocus
        >
            {#if state.status === "importing"}
                <Spinner size={18} />
                {s.arc.importing}
            {:else}
                {state.status === "failed" ? s.dataImport.retry : s.arc.import}
            {/if}
        </button>
    </section>
{/if}

<style>
    .arc {
        display: flex;
        flex-direction: column;
        gap: 14px;
        width: 100%;
        box-sizing: border-box;
        padding: 18px;
        border-radius: 20px;
        text-align: left;
        background: rgb(247 245 240 / 0.05);
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.16);
    }

    header {
        display: flex;
        gap: 14px;
        align-items: flex-start;

        & h3 {
            font-size: 17px;
            font-weight: 600;
            letter-spacing: -0.01em;
        }

        & p {
            margin-top: 4px;
            font-size: 14px;
            color: var(--secondary);
            text-wrap: pretty;
        }
    }

    .arc-icon {
        flex: none;
        width: 40px;
        height: 40px;
    }

    .spaces {
        display: flex;
        flex-direction: column;
        gap: 2px;
        margin: 0;
        padding: 0;
        list-style: none;
    }

    .space {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 8px 10px;
        border-radius: 12px;
        background: rgb(247 245 240 / 0.04);
    }

    .mark {
        flex: none;
        display: grid;
        place-items: center;
        width: 22px;
        height: 22px;
        font-size: 16px;
        line-height: 1;

        & i {
            width: 10px;
            height: 10px;
            border-radius: 50%;
        }
    }

    .what {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
        flex: 1;
    }

    .title {
        font-size: 14.5px;
        font-weight: 560;
        color: var(--paper);
    }

    .meta {
        margin-left: 8px;
        font-size: 13px;
        font-weight: 450;
        color: var(--secondary);
    }

    .pins {
        font-size: 13px;
        color: var(--secondary);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .totals {
        font-size: 13px;
        color: var(--secondary);
    }

    .import {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        min-height: 48px;
        border-radius: 14px;
        font-size: 16px;
        font-weight: 600;
        color: var(--ink);
        background: var(--paper);

        &:disabled {
            opacity: 0.7;
        }
    }

    .failed {
        font-size: 13.5px;
        color: var(--paper);
    }

</style>
