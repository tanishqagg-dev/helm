<script lang="ts">
    import type { Component } from "svelte";

    type Props = {
        title: string;
        subtitle: string;
        noTopMargin?: boolean;
        Icon?: Component;
    };

    const {
        title,
        subtitle,
        noTopMargin,
        Icon,
    }: Props = $props();
</script>

<div class="page-header" class:no-top-margin={noTopMargin}>
    {#if Icon}
        <div class="header-icon" aria-hidden="true">
            <Icon />
        </div>
    {/if}
    <h2 tabindex="-1">{title}</h2>
    <p>{subtitle}</p>
</div>

<style>
    .page-header {
        display: flex;
        align-items: center;
        flex-direction: column;
        gap: 12px;
        margin-top: 4px;

        &.no-top-margin {
            margin-top: 0;
        }

        & h2 {
            outline: none;
        }

        & p {
            font-size: 16.5px;
            max-width: 500px;
            color: var(--secondary);
            text-wrap: pretty;
        }
    }

    .header-icon {
        display: grid;
        place-items: center;
        width: 46px;
        height: 46px;
        margin-bottom: 2px;
        border-radius: 14px;
        color: var(--paper);
        background: rgb(247 245 240 / 0.07);
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.14);

        & :global(svg) {
            width: 24px;
            height: 24px;
            stroke-width: 1.8px;
        }
    }
</style>
