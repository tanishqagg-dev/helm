<script lang="ts">
    import type { Snippet } from "svelte";

    // A tiny browser window for the feature and look previews.
    type Props = { children: Snippet; tabs?: Snippet; url?: string; class?: string };
    const { children, tabs, url = "helm://", class: className = "" }: Props = $props();
</script>

<div class={["mini-window", className]} aria-hidden="true">
    <div class="mini-bar">
        <span class="lights"><i></i><i></i><i></i></span>
        {#if tabs}
            {@render tabs()}
        {:else}
            <span class="url mono">{url}</span>
        {/if}
    </div>
    <div class="mini-body">
        {@render children()}
    </div>
</div>

<style>
    .mini-window {
        position: relative;
        display: flex;
        flex-direction: column;
        width: 100%;
        height: 100%;
        overflow: hidden;
        border-radius: 12px;
        background: #121216;
        box-shadow:
            inset 0 0 0 1px rgb(247 245 240 / 0.1),
            0 20px 40px -24px rgb(0 0 0 / 0.8);
    }

    .mini-bar {
        display: flex;
        align-items: center;
        gap: 8px;
        height: 22px;
        padding: 0 8px;
        background: #1a1a20;
        flex: none;
    }

    .lights {
        display: inline-flex;
        gap: 3px;

        & i {
            width: 5px;
            height: 5px;
            border-radius: 50%;
            background: rgb(247 245 240 / 0.22);
        }
    }

    .url {
        flex: 1;
        height: 12px;
        border-radius: 6px;
        padding: 0 6px;
        font-size: 7.5px;
        line-height: 12px;
        color: rgb(247 245 240 / 0.5);
        background: rgb(247 245 240 / 0.07);
        text-align: left;
    }

    .mini-body {
        position: relative;
        flex: 1;
        overflow: hidden;
    }
</style>
