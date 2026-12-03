<script lang="ts">
    import { Spinner } from "@imput/helium-prism";
    import { s } from "../../lib/strings";
    import { substituteLocalizedString } from "../../lib/i18n";
    import { browserIcon } from "../../lib/browser-icon";
    import * as count from "../../lib/counts";
    import { arc, importArc } from "../../lib/cargo";
    import type { ArcSpace } from "../../lib/browser";

    // The Arc rescue (track 9, O5; launch review, item 4): the user's real
    // spaces, pins and folders, in Arc's order, before one Import button. It
    // says which Arc profiles were found and the Helm profile everything goes
    // into, what comes across and what stays in Arc. Arc keeps sign-ins per
    // profile; Helm's spaces share one profile's, and the card says so.
    // Importing again is safe: whatever's already here isn't added twice.
    // Once Arc has come across, the receipt above carries it instead.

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

    // Arc's profiles, by the names Arc shows (API 2). Older browsers don't
    // say, so the card shows one plain list.
    const profiles = $derived(preview?.profiles ?? []);
    const profileName = (dir: string) =>
        profiles.find(p => p.dir === dir)?.name || dir;
    const groups = $derived.by((): { dir: string; spaces: ArcSpace[] }[] => {
        if (!preview) return [];
        if (profiles.length < 2) return [{ dir: "", spaces: preview.spaces }];
        return profiles
            .map(p => ({ dir: p.dir, spaces: preview.spaces.filter(x => x.profile === p.dir) }))
            .filter(g => g.spaces.length);
    });

    // Where it all goes. Every Arc profile lands in this one Helm profile.
    const destination = $derived.by(() => {
        if (!preview || preview.destination === undefined) return "";
        const into = preview.destination || s.arc.thisProfile;
        if (profiles.length > 1) {
            return substituteLocalizedString(s.arc.intoShared, {
                count: profiles.length,
                names: count.list(profiles.map(p => p.name || p.dir)),
                profile: into,
            });
        }
        return substituteLocalizedString(s.arc.intoOne, { profile: into });
    });

    const here = $derived(preview?.alreadyHere ?? { spaces: 0, favourites: 0 });
    const partly = $derived(!!preview && here.spaces > 0 && here.spaces < preview.totals.spaces);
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

        {#each groups as group (group.dir)}
            {#if group.dir}
                <h4 class="profile-name">{substituteLocalizedString(s.arc.profileLabel, { name: profileName(group.dir) })}</h4>
            {/if}
            <ol class="spaces" aria-label={s.arc.spacesLabel}>
                {#each group.spaces as space (space.id)}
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
                                {#if space.alreadyHere}<span class="here">{s.arc.spaceHere}</span>{/if}
                            </span>
                            {#if space.firstPins.length}
                                <span class="pins">{space.firstPins.join(", ")}</span>
                            {/if}
                        </span>
                    </li>
                {/each}
            </ol>
        {/each}

        <p class="totals">{totals}</p>

        <dl class="facts">
            <div>
                <dt>{s.arc.copiesTitle}</dt>
                <dd>{s.arc.copies}</dd>
            </div>
            <div>
                <dt>{s.arc.leavesTitle}</dt>
                <dd>{s.arc.leaves}</dd>
            </div>
            {#if destination}
                <div>
                    <dt>{s.arc.intoTitle}</dt>
                    <dd>{destination}</dd>
                </div>
            {/if}
        </dl>

        {#if partly}
            <p class="note" role="status">
                {substituteLocalizedString(s.arc.partly, { here: here.spaces, total: preview.totals.spaces })}
            </p>
        {/if}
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
                {state.status === "failed" ? s.dataImport.retry : partly ? s.arc.importRest : s.arc.import}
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
        background: var(--row-fill);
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
        background: rgb(8 8 12 / 0.22);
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

    .profile-name {
        margin: 2px 0 -6px 2px;
        font-size: 12.5px;
        font-weight: 600;
        letter-spacing: 0.02em;
        color: var(--secondary);
    }

    .here {
        margin-left: 8px;
        padding: 1px 7px;
        border-radius: 999px;
        font-size: 11.5px;
        font-weight: 520;
        color: var(--paper);
        background: rgb(120 220 160 / 0.14);
        box-shadow: inset 0 0 0 1px rgb(120 220 160 / 0.3);
    }

    .facts {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 0;
        padding: 12px 14px;
        border-radius: 14px;
        background: rgb(8 8 12 / 0.28);

        & div {
            display: grid;
            grid-template-columns: 116px minmax(0, 1fr);
            gap: 12px;
        }

        & dt {
            font-size: 13px;
            font-weight: 560;
            color: var(--secondary);
        }

        & dd {
            margin: 0;
            font-size: 13.5px;
            color: var(--paper);
            text-wrap: pretty;
        }
    }

    .note {
        font-size: 13.5px;
        color: var(--paper);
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
