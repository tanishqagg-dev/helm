<script lang="ts">
    import { Spinner } from "@imput/helium-prism";
    import { s } from "../lib/strings";
    import { scrollFades } from "../lib/scroll";
    import { substituteLocalizedString } from "../lib/i18n";
    import * as count from "../lib/counts";
    import { currentPage, nextPage, summary } from "../lib/onboarding-flow";
    import {
        extensionStatus,
        hasSetupApi,
        helmConnectAI,
        helmDisconnectAI,
        helmGetAIStatus,
        installExtension,
        preferences,
        setHelmPref,
        WebstoreInstallErrorCode,
        type AIApp,
        type AIClient,
        type AIFailure,
        type AIStatus,
    } from "../lib/browser";
    import { AI_PACKS, type AIPack } from "../lib/ai-packs";
    import { pointOf, react } from "../lib/stage";
    import { focusStep } from "../lib/focus";
    import { progress, saved } from "../lib/progress";
    import { tick } from "svelte";
    import PageHeader from "../components/PageHeader.svelte";
    import ServicesNeeded from "../components/ServicesNeeded.svelte";

    import claudeLogo from "../assets/ai/claude.webp";
    import codexLogo from "../assets/ai/codex.webp";

    // Your AI (track 9, O6). Helm supplies its MCP server and extension
    // packs, nothing else. Nothing is written until a button is pressed: no
    // silent writes, no prechecks, no terminal, and no app launched.

    const visible = $derived($currentPage === "ConnectAI");
    const api = hasSetupApi();

    // Product names and logos belong to their makers and aren't translated.
    const LOGO: Record<string, string | undefined> = {
        "claude-code": claudeLogo,
        "claude-desktop": claudeLogo,
        codex: codexLogo,
    };
    // Hitch reads helm.ai.client: the first selected app that maps wins.
    const CLIENT: Record<string, AIClient | undefined> = {
        "claude-code": "claude",
        "claude-desktop": "claude",
        codex: "codex",
    };

    // Dev builds can preview packs with ?packs (see chrome-send-polyfill.ts).
    const packs: AIPack[] = (import.meta.env.DEV
        && (globalThis as { __devPacks?: AIPack[] }).__devPacks) || AI_PACKS;

    // ---- status: read only once the step is shown -----------------------

    let status = $state<AIStatus | null>(null);
    let loading = $state(false);
    let asked = false;

    $effect(() => {
        if (!visible || asked || !api) return;
        asked = true;
        loading = true;
        helmGetAIStatus()
            .then(st => {
                status = st;
                if (st.hitch.installed) summary.update(x => ({ ...x, hitch: true }));
                // P1: what setup connected before a restart keeps its receipt
                // and Undo, for apps the browser still reports connected.
                connected = saved.aiConnected.filter(id =>
                    st.apps.some(a => a.id === id && a.connected));
                // Focus starts on the first app to pick (P6), unless the
                // user has already moved on from the title.
                tick().then(() => {
                    const title = document.querySelector("#connect-ai-page h2");
                    if (visible && document.activeElement === title) {
                        document.querySelector<HTMLElement>("#connect-ai-page [data-autofocus]")?.focus();
                    }
                });
            })
            .catch(err => console.warn("helm: no AI status", err))
            .finally(() => (loading = false));
    });

    const hitch = $derived(status?.hitch.installed ? status.hitch : null);
    const apps = $derived(status?.apps ?? []);
    const nameOf = (id: string) => apps.find(a => a.id === id)?.name ?? id;

    // ---- connecting ------------------------------------------------------

    // In the order the user ticked them. Nothing starts selected.
    let selected = $state<string[]>([]);
    let connecting = $state(false);
    let undoing = $state(false);
    let connected = $state<string[]>([]);
    let failed = $state<AIFailure[]>([]);
    let undoFailed = $state<AIFailure[]>([]);
    let declined = $state(false);

    const selectable = (a: AIApp) => a.installed && !a.connected && !connected.includes(a.id);
    const toggle = (a: AIApp, e: Event) => {
        if (!selectable(a)) return;
        selected = selected.includes(a.id)
            ? selected.filter(id => id !== a.id)
            : [...selected, a.id];
        if (selected.includes(a.id)) react("ai-pick", pointOf(e));
    };

    const connectLabel = $derived(selected.length
        ? substituteLocalizedString(s.ai.connect, { apps: count.list(selected.map(nameOf)) })
        : s.ai.connectNone);

    const connect = async () => {
        if (!selected.length || connecting) return;
        connecting = true;
        failed = [];
        undoFailed = [];
        const ids = [...selected];
        try {
            const result = await helmConnectAI(ids);
            connected = [...connected, ...result.connected];
            progress.update(p => ({ ...p, aiConnected: connected }));
            failed = result.failed;
            selected = selected.filter(id => !result.connected.includes(id));
            const client = ids.filter(id => result.connected.includes(id))
                .map(id => CLIENT[id]).find(Boolean);
            if (client) setHelmPref("helm.ai.client", client);
            summary.update(x => ({ ...x, connected: connected.map(nameOf) }));
            react(result.connected.length ? "ai-pick" : "import-failed");
        } catch (err) {
            failed = ids.map(id => ({ id, error: String(err) }));
        } finally {
            connecting = false;
        }
    };

    const undo = async () => {
        if (!connected.length || undoing) return;
        undoing = true;
        undoFailed = [];
        try {
            const result = await helmDisconnectAI(connected);
            connected = connected.filter(id => !result.disconnected.includes(id));
            progress.update(p => ({ ...p, aiConnected: connected }));
            undoFailed = result.failed;
            if (!connected.length) setHelmPref("helm.ai.client", "none");
            summary.update(x => ({ ...x, connected: connected.map(nameOf) }));
        } catch (err) {
            undoFailed = connected.map(id => ({ id, error: String(err) }));
        } finally {
            undoing = false;
        }
    };

    const receipt = $derived(connected.length
        ? substituteLocalizedString(s.ai.receipt, { apps: count.list(connected.map(nameOf)) })
        : "");

    // "No AI for now": as prominent as connecting, and it moves on.
    const noAI = (e: Event) => {
        declined = true;
        setHelmPref("helm.ai.client", "none");
        react("ai-none", pointOf(e));
        nextPage();
        focusStep();
    };

    const mcpReason = $derived(
        status?.mcp.reason === "no-node" ? s.ai.unavailableNode
        : status?.mcp.reason === "no-server" ? s.ai.unavailableServer
        : s.ai.unavailable
    );

    // ---- extension packs -------------------------------------------------

    const packsOn = $derived(
        $preferences["services.enabled"] !== false && $preferences["services.ext_proxy"] !== false
    );
    let chosenPacks = $state<string[]>([]);
    type InstallState = "waiting" | "installing" | "installed" | "cancelled" | "failed";
    let installs = $state<Record<string, InstallState>>({});
    let installing = $state(false);

    const packExtensions = $derived.by(() => {
        const seen = new Map<string, string>();
        for (const pack of packs) {
            if (!chosenPacks.includes(pack.id)) continue;
            for (const ext of pack.extensions) seen.set(ext.id, ext.name);
        }
        return [...seen].map(([id, name]) => ({ id, name }));
    });

    // "Install ChatGPT": the packs by name, never a count.
    const installLabel = $derived(substituteLocalizedString(s.ai.packsInstall, {
        packs: count.list(packs.filter(p => chosenPacks.includes(p.id)).map(p => p.name)),
    }));

    const togglePack = (id: string) => {
        chosenPacks = chosenPacks.includes(id)
            ? chosenPacks.filter(p => p !== id)
            : [...chosenPacks, id];
    };

    // One at a time, so Chromium can ask about each one.
    const installPacks = async () => {
        if (installing || !packExtensions.length) return;
        installing = true;
        const list = packExtensions;
        installs = Object.fromEntries(list.map(e => [e.id, "waiting" as InstallState]));
        for (const ext of list) {
            if ($extensionStatus[ext.id]) {
                installs[ext.id] = "installed";
                continue;
            }
            installs[ext.id] = "installing";
            try {
                const res = await installExtension(ext.id);
                installs[ext.id] = res.success ? "installed"
                    : res.code === WebstoreInstallErrorCode.UserCancelled ? "cancelled" : "failed";
            } catch {
                installs[ext.id] = "failed";
            }
        }
        installing = false;
    };

    const INSTALL_LABEL: Record<InstallState, string> = {
        waiting: s.ai.extWaiting,
        installing: s.ai.extInstalling,
        installed: s.ai.extInstalled,
        cancelled: s.ai.extCancelled,
        failed: s.ai.extFailed,
    };
</script>

{#snippet noAIButton()}
    <button class="choice" onclick={noAI}>{s.ai.noneTitle}</button>
{/snippet}

<div id="connect-ai-page" class="onboarding-page" class:visible inert={!visible} data-page="ConnectAI">
    <div class="column" data-scrim>
        <div class="scrollable-page" use:scrollFades>
            <PageHeader title={s.ai.title} subtitle={s.ai.subtitle} />

            <div class="page-content">
                {#if !api}
                    <p class="plain">{s.ai.noApi}</p>
                    <div class="choices">{@render noAIButton()}</div>
                {:else if loading || !status}
                    <p class="plain loading" role="status"><Spinner size={16} /> {s.ai.looking}</p>
                {:else if hitch}
                    <div class="hitch" role="status">
                        <span class="dot" class:running={hitch.running} aria-hidden="true"></span>
                        <div>
                            <h3>{hitch.running ? s.ai.hitchRunning : s.ai.hitchInstalled}</h3>
                            <p>{s.ai.hitchBody}</p>
                        </div>
                    </div>
                {:else if !status.mcp.available}
                    <p class="plain">{mcpReason}</p>
                    <div class="choices">{@render noAIButton()}</div>
                {:else}
                    <p class="section-title">{s.ai.appsTitle}</p>
                    <div class="apps" role="group" aria-label={s.ai.appsTitle}>
                        {#each apps as app (app.id)}
                            {@const isConnected = app.connected || connected.includes(app.id)}
                            {@const first = app.id === apps.find(selectable)?.id}
                            {@const logo = LOGO[app.id]}
                            <label
                                class="app"
                                class:chosen={selected.includes(app.id)}
                                class:off={!app.installed}
                                class:done={isConnected}
                            >
                                <input
                                    type="checkbox"
                                    checked={selected.includes(app.id) || isConnected}
                                    disabled={!selectable(app)}
                                    data-autofocus={first || undefined}
                                    onchange={(e) => toggle(app, e)}
                                />
                                <span class="logo" aria-hidden="true">
                                    {#if logo}<img src={logo} alt="" />{:else}<b>{app.name.charAt(0)}</b>{/if}
                                </span>
                                <span class="name">{app.name}</span>
                                <span class="state">
                                    {#if !app.installed}
                                        {s.ai.notInstalled}
                                    {:else if isConnected}
                                        {s.ai.connected}
                                    {:else}
                                        <span class="tick" aria-hidden="true">
                                            <svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" /></svg>
                                        </span>
                                    {/if}
                                </span>
                            </label>
                        {/each}
                    </div>

                    <p class="what">{s.ai.what}</p>

                    <div class="choices">
                        <button
                            class="choice"
                            disabled={!selected.length || connecting}
                            onclick={connect}
                        >
                            {#if connecting}<Spinner size={16} />{/if}
                            {connectLabel}
                        </button>
                        {#if !connected.length}
                            {@render noAIButton()}
                        {/if}
                    </div>

                    {#if connected.length}
                        <p class="receipt" role="status">
                            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>
                            <span>{receipt}</span>
                            <span aria-hidden="true">·</span>
                            <button class="undo" onclick={undo} disabled={undoing}>{s.ai.undo}</button>
                        </p>
                    {/if}
                    {#each failed as f (f.id)}
                        <p class="failure" role="alert">
                            {substituteLocalizedString(s.ai.failed, { app: nameOf(f.id) })}
                            {#if f.error}<span class="detail">{f.error}</span>{/if}
                        </p>
                    {/each}
                    {#each undoFailed as f (f.id)}
                        <p class="failure" role="alert">
                            {substituteLocalizedString(s.ai.undoFailed, { app: nameOf(f.id) })}
                            {#if f.error}<span class="detail">{f.error}</span>{/if}
                        </p>
                    {/each}
                {/if}

                {#if declined}
                    <p class="plain">{s.ai.noneDesc}</p>
                {/if}

                {#if packs.length}
                    <section class="packs" aria-labelledby="packs-title">
                        <h3 id="packs-title" class="section-title">{s.ai.packsTitle}</h3>
                        {#if !packsOn}
                            <ServicesNeeded message={s.services.neededPacks} also="services.ext_proxy" />
                        {/if}
                        {#each packs as pack (pack.id)}
                            <label class="pack" class:chosen={chosenPacks.includes(pack.id)} class:off={!packsOn}>
                                <input
                                    type="checkbox"
                                    checked={chosenPacks.includes(pack.id)}
                                    disabled={!packsOn || installing}
                                    onchange={() => togglePack(pack.id)}
                                />
                                <span class="box" aria-hidden="true">
                                    <svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" /></svg>
                                </span>
                                <span class="pack-text">
                                    <span class="name">{pack.name}</span>
                                    <span class="desc">{pack.desc}</span>
                                    {#if pack.extensions.length > 1 || pack.extensions[0]?.name !== pack.name}
                                        <span class="exts">{count.list(pack.extensions.map(x => x.name))}</span>
                                    {/if}
                                </span>
                            </label>
                        {/each}
                        <!-- Only once a pack is ticked: no "Install 0 extensions". -->
                        {#if packExtensions.length || installing}
                            <button
                                class="choice install"
                                disabled={!packsOn || installing}
                                onclick={installPacks}
                            >
                                {#if installing}<Spinner size={16} />{/if}
                                {installLabel}
                            </button>
                            <p class="what">{s.ai.packsConsent}</p>
                        {/if}
                        {#if Object.keys(installs).length}
                            <ul class="installs" aria-live="polite">
                                {#each Object.entries(installs) as [id, st] (id)}
                                    <li class={st}>
                                        <span>{packExtensions.find(x => x.id === id)?.name ?? id}</span>
                                        <span class="st">{INSTALL_LABEL[st]}</span>
                                    </li>
                                {/each}
                            </ul>
                        {/if}
                    </section>
                {/if}
            </div>
        </div>
    </div>
</div>

<style>
    .page-content {
        gap: 12px;
        align-items: stretch;
        text-align: left;
    }

    .plain {
        font-size: 14.5px;
        color: var(--secondary);
        text-align: center;

        &.loading {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
        }
    }

    .hitch {
        display: flex;
        align-items: flex-start;
        gap: 14px;
        padding: 16px 18px;
        border-radius: 18px;
        background: rgb(247 245 240 / 0.05);
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.16);

        & h3 {
            font-size: 17px;
            font-weight: 600;
        }

        & p {
            margin-top: 4px;
            font-size: 14px;
            color: var(--secondary);
        }
    }

    .dot {
        flex: none;
        width: 10px;
        height: 10px;
        margin-top: 7px;
        border-radius: 50%;
        background: rgb(247 245 240 / 0.6);

        &.running {
            background: rgb(120 220 160);
            box-shadow: 0 0 0 4px rgb(120 220 160 / 0.18);
        }
    }

    .apps {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
    }

    input[type="checkbox"] {
        position: absolute;
        width: 1px;
        height: 1px;
        opacity: 0;
        pointer-events: none;
    }

    .app {
        position: relative;
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 14px;
        border-radius: 16px;
        cursor: pointer;
        background: var(--card-bg);
        box-shadow: inset 0 0 0 1px var(--card-line);
        transition: background-color 0.25s, box-shadow 0.25s;

        &.chosen {
            background: rgb(247 245 240 / 0.09);
            box-shadow: inset 0 0 0 1.5px var(--paper);
        }

        &.off, &.done {
            cursor: default;
        }

        &.off .logo, &.off .name {
            opacity: 0.6;
        }

        &:has(input:focus-visible) {
            outline: 2px solid var(--paper);
            outline-offset: 3px;
            box-shadow: 0 0 0 7px rgb(31 75 255 / 0.55);
        }
    }

    @media (hover: hover) {
        .app:not(.chosen):not(.off):not(.done):hover {
            background: var(--card-bg-hover);
        }
    }

    .logo {
        flex: none;
        display: grid;
        place-items: center;
        width: 34px;
        height: 34px;

        & img {
            width: 100%;
            height: 100%;
        }

        & b {
            display: grid;
            place-items: center;
            width: 100%;
            height: 100%;
            border-radius: 9px;
            font-size: 16px;
            font-weight: 650;
            color: var(--ink);
            background: var(--paper);
        }
    }

    .name {
        flex: 1;
        font-size: 15.5px;
        font-weight: 580;
        color: var(--paper);
    }

    .state {
        flex: none;
        font-size: 12.5px;
        color: var(--secondary);
    }

    .tick {
        display: grid;
        place-items: center;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        box-shadow: inset 0 0 0 1.5px rgb(247 245 240 / 0.45);

        & svg {
            width: 14px;
            height: 14px;
            fill: none;
            stroke: var(--ink);
            stroke-width: 2.4;
            stroke-linecap: round;
            stroke-linejoin: round;
            opacity: 0;
        }
    }

    .chosen .tick {
        background: var(--paper);
        box-shadow: none;

        & svg {
            opacity: 1;
        }
    }

    .what {
        font-size: 13px;
        color: var(--secondary);
        text-align: center;
        text-wrap: pretty;
    }

    /* Connect and "No AI for now": the same size and weight (O6). */
    .choices {
        display: grid;
        grid-auto-flow: column;
        grid-auto-columns: minmax(0, 1fr);
        gap: 10px;
    }

    .choice {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        min-height: 48px;
        padding: 0 18px;
        border-radius: 14px;
        font-size: 15px;
        font-weight: 600;
        color: var(--paper);
        background: rgb(247 245 240 / 0.08);
        box-shadow: inset 0 0 0 1.5px rgb(247 245 240 / 0.5);
        transition: background-color 0.2s, opacity 0.2s;

        &:hover:not(:disabled) {
            background: rgb(247 245 240 / 0.14);
        }

        &:disabled {
            opacity: 0.6;
        }
    }

    .receipt {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 8px;
        font-size: 14.5px;
        color: var(--paper);

        & svg {
            width: 18px;
            height: 18px;
            fill: none;
            stroke: rgb(120 220 160);
            stroke-width: 2.4;
            stroke-linecap: round;
            stroke-linejoin: round;
        }
    }

    .undo {
        padding: 2px 6px;
        border-radius: 6px;
        font-size: 14.5px;
        font-weight: 600;
        color: var(--paper);
        text-decoration: underline;
        text-underline-offset: 3px;
        background: none;
    }

    .failure {
        font-size: 13.5px;
        color: var(--paper);
        text-align: center;

        & .detail {
            display: block;
            color: var(--secondary);
        }
    }

    .packs {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 14px;
    }

    .pack {
        position: relative;
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 12px 14px;
        border-radius: 16px;
        cursor: pointer;
        background: var(--card-bg);
        box-shadow: inset 0 0 0 1px var(--card-line);

        &.chosen {
            box-shadow: inset 0 0 0 1.5px var(--paper);
        }

        &.off {
            cursor: default;
            opacity: 0.6;
        }

        &:has(input:focus-visible) {
            outline: 2px solid var(--paper);
            outline-offset: 3px;
        }
    }

    .box {
        flex: none;
        display: grid;
        place-items: center;
        width: 18px;
        height: 18px;
        margin-top: 2px;
        border-radius: 5px;
        box-shadow: inset 0 0 0 1.5px rgb(247 245 240 / 0.5);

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

    .pack.chosen .box {
        background: var(--paper);
        box-shadow: none;

        & svg {
            opacity: 1;
        }
    }

    .pack-text {
        display: flex;
        flex-direction: column;
        gap: 2px;

        & .desc, & .exts {
            font-size: 13px;
            color: var(--secondary);
        }
    }

    .installs {
        display: flex;
        flex-direction: column;
        gap: 4px;
        margin: 0;
        padding: 0;
        list-style: none;

        & li {
            display: flex;
            justify-content: space-between;
            font-size: 13.5px;
            color: var(--paper);
        }

        & .st {
            color: var(--secondary);
        }
    }

    @media (max-width: 560px) {
        .apps {
            grid-template-columns: 1fr;
        }

        .choices {
            grid-auto-flow: row;
        }
    }
</style>
