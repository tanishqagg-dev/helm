<script lang="ts">
    import { Button, IconSearch, Tooltip } from "@imput/helium-prism";
    import { s } from "../lib/strings";
    import { setDefaultEngine } from "../lib/browser";
    import { searchEngineConfig } from "../lib/search-engine-config";
    import { pointOf, react } from "../lib/stage";

    import IconShieldCheck from "../icons/tabler/IconShieldCheck.svelte";
    import IconShieldExclamation from "../icons/tabler/IconShieldExclamation.svelte";
    import IconShieldOff from "../icons/tabler/IconShieldOff.svelte";
    import IconShieldQuestion from "../icons/tabler/IconShieldQuestion.svelte";

    type Props = {
        id: string;
        name: string;
        desc: string;
        iconPath: string;
        browserId: number;
        isDefault: boolean;
    };

    let { id, name, desc, iconPath, browserId, isDefault }: Props = $props();

    let brokenIcon = $state(false);

    const privacyMarkers = {
        private: IconShieldCheck,
        small: IconShieldExclamation,
        mainstream: IconShieldOff,
        custom: IconShieldQuestion,
    }

    const engineCategory = $derived.by(() => {
        if (Object.hasOwn(searchEngineConfig, id)) {
            return searchEngineConfig[id];
        }

        return "custom";
    });

    const PrivacyIcon = $derived(privacyMarkers[engineCategory]);
</script>

<Button
    card
    selected={isDefault}
    aria-label={`${name}. ${s.searchCategories[engineCategory]}${engineCategory === "custom" ? "" : ` ${desc}`}`}
    role="radio"
    aria-checked={isDefault}
    tabindex={isDefault ? 0 : -1}
    data-engine={browserId}
    onclick={(e) => {
        setDefaultEngine(browserId);
        react("search-pick", pointOf(e));
    }}
>
    <div class="engine-layout">
        <div class="engine-icon-container" aria-hidden="true">
            {#if !brokenIcon}
                <img
                    class="engine-icon"
                    width="28"
                    height="28"
                    src={iconPath}
                    alt="{name} logo"
                    onerror={() => (brokenIcon = true)}
                />
            {:else}
                <IconSearch />
            {/if}
        </div>
        <div class="engine-text">
            <h4 class="engine-name">
                <Tooltip>
                    {#snippet anchor()}
                        <PrivacyIcon />
                    {/snippet}
                    {#snippet content()}
                        <div class="tooltip-content">
                            {s.searchCategories[engineCategory]}
                        </div>
                    {/snippet}
                </Tooltip>
                {name}
            </h4>
            {#if engineCategory !== "custom"}
                <p>{desc}</p>
            {/if}
        </div>
        <span class="pick" aria-hidden="true">
            {#if isDefault}
                <svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" /></svg>
                {s.search.selected}
            {:else}
                <i></i>
            {/if}
        </span>
    </div>
</Button>

<style>
    .engine-layout {
        display: grid;
        grid-template-columns: 28px minmax(0, 1fr) auto;
        align-items: center;
        gap: 14px;
        width: 100%;
    }

    .engine-text p {
        font-size: 13px;
        line-height: 1.35;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
    }

    /* The choice in words and a mark, not only the paper fill. */
    .pick {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 12.5px;
        font-weight: 600;
        white-space: nowrap;

        & svg {
            width: 15px;
            height: 15px;
            fill: none;
            stroke: currentColor;
            stroke-width: 2.4;
            stroke-linecap: round;
            stroke-linejoin: round;
        }

        & i {
            width: 16px;
            height: 16px;
            border-radius: 50%;
            box-shadow: inset 0 0 0 1.5px rgb(247 245 240 / 0.45);
        }
    }

    .engine-text {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
        text-align: left;
    }

    .engine-name {
        display: flex;
        align-items: center;
        gap: 4px;
        line-height: 1;
        margin-bottom: 2px;

        & :global(svg) {
            stroke-width: 2px;
            height: 18px;
            width: 18px;
        }
    }

    .engine-icon-container {
        background: var(--helium-elevated-10);
        display: flex;
        justify-content: center;
        align-items: center;
    }

    .engine-icon-container,
    .engine-icon {
        width: 28px;
        height: 28px;
        border-radius: 7px;
    }

    .tooltip-content {
        max-width: 230px;
        line-break: pretty;
        white-space: normal;
    }
</style>
