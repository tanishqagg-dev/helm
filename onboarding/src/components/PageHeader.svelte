<script lang="ts">
    import type { Component } from "svelte";

    type Props = {
        title: string;
        subtitle: string;
        eyebrow?: string;
        noTopMargin?: boolean;
        verticalTitle?: boolean;
        iconHeight?: string;
        Icon?: Component;
    };

    const {
        title,
        subtitle,
        eyebrow,
        noTopMargin,
        Icon,
    }: Props = $props();
</script>

<div class="page-header" class:no-top-margin={noTopMargin}>
    {#if eyebrow}
        <span class="eyebrow">{eyebrow}</span>
    {:else if Icon}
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
        gap: 14px;
        margin-top: 24px;

        &.no-top-margin {
            margin-top: 0;
        }

        & h2 {
            outline: none;
        }

        & p {
            font-size: 17px;
            max-width: 470px;
            color: var(--secondary);
            text-wrap: pretty;
        }
    }

    .header-icon {
        display: grid;
        place-items: center;
        width: 48px;
        height: 48px;
        margin-bottom: 4px;
        border-radius: 15px;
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
