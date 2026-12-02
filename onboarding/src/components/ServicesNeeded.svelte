<script lang="ts">
    import { Spinner } from "@imput/helium-prism";
    import { s } from "../lib/strings";
    import { turnOnServices } from "../lib/browser";

    // Said inline wherever a step needs Helm services and they're off
    // (track 9): what doesn't work and why, with one way to turn them on.
    // It writes the same prefs as Welcome's switches.
    type Props = {
        message: string;
        /** A service that's off on its own, turned on too. */
        also?: "services.bangs" | "services.ext_proxy";
    };
    const { message, also }: Props = $props();

    let working = $state(false);
    const turnOn = async () => {
        working = true;
        try {
            await turnOnServices(also);
        } catch (err) {
            console.warn("helm: could not turn on Helm services", err);
        } finally {
            working = false;
        }
    };
</script>

<div class="needs-services" data-focus-row>
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 8v5m0 3v.01" /></svg>
    <p>{message}</p>
    <button onclick={turnOn} disabled={working}>
        {#if working}<Spinner size={14} />{/if}
        {s.services.turnOn}
    </button>
</div>

<style>
    .needs-services {
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        box-sizing: border-box;
        padding: 12px 12px 12px 14px;
        border-radius: 14px;
        text-align: left;
        background: rgb(247 245 240 / 0.05);
        box-shadow: inset 0 0 0 1px rgb(255 122 26 / 0.45);

        & svg {
            flex: none;
            width: 18px;
            height: 18px;
            fill: none;
            stroke: var(--flare);
            stroke-width: 1.8;
            stroke-linecap: round;
        }

        & p {
            flex: 1;
            font-size: 13.5px;
            color: var(--paper);
        }

        & button {
            flex: none;
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 7px 12px;
            border-radius: 999px;
            font-size: 13px;
            font-weight: 560;
            color: var(--ink);
            background: var(--paper);
        }
    }

    @media (max-width: 480px) {
        .needs-services {
            flex-wrap: wrap;
        }
    }
</style>
