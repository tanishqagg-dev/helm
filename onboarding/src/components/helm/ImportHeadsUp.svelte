<script lang="ts">
    import { s } from "../../lib/strings";
    import { openFilesAndFoldersSettings } from "../../lib/browser";

    // The real macOS permission moments, said up front and briefly, before
    // the button that causes them. Saved passwords and staying signed in are
    // different things and each says which it is.
    type Props = { safari?: boolean; passwords?: boolean; signIns?: boolean };
    const { safari = true, passwords = false, signIns = true }: Props = $props();
</script>

{#if safari || passwords || signIns}
    <aside class="heads-up" aria-labelledby="import-perms-title">
        <h4 id="import-perms-title">{s.dataImport.permsTitle}</h4>
        {#if safari}
            <div class="perm">
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
                <span>{s.dataImport.permSafari}</span>
                <button onclick={openFilesAndFoldersSettings}>{s.dataImport.openSettings}</button>
            </div>
        {/if}
        {#if passwords}
            <div class="perm">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="15" r="4" /><path d="M11 12l8-8m-3 3l3 3m-6 0l2 2" /></svg>
                <span>{s.dataImport.permPasswords}</span>
            </div>
        {/if}
        {#if signIns}
            <div class="perm">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="15" r="4" /><path d="M11 12l8-8m-3 3l3 3m-6 0l2 2" /></svg>
                <span>{s.dataImport.permSignins}</span>
            </div>
        {/if}
    </aside>
{/if}

<style>
    .heads-up {
        display: flex;
        flex-direction: column;
        gap: 10px;
        width: 100%;
        padding: 14px 16px;
        border-radius: 16px;
        text-align: left;
        background: var(--row-fill);
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.1);

        & h4 {
            font-size: 13px;
            font-weight: 600;
            color: var(--secondary);
        }
    }

    .perm {
        display: flex;
        align-items: center;
        gap: 12px;
        font-size: 13.5px;
        line-height: 1.4;
        color: var(--secondary);

        & svg {
            flex: none;
            width: 18px;
            height: 18px;
            fill: none;
            stroke: var(--paper);
            stroke-width: 1.6;
            stroke-linecap: round;
            stroke-linejoin: round;
        }

        & span {
            flex: 1;
        }

        & button {
            flex: none;
            padding: 6px 12px;
            border-radius: 999px;
            font-size: 12.5px;
            color: var(--paper);
            background: rgb(247 245 240 / 0.08);
            box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.16);

            &:hover {
                background: rgb(247 245 240 / 0.14);
            }
        }
    }
</style>
