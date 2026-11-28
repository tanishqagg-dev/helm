<script lang="ts" module>
    import { renderGlowImage } from "../../lib/glow/engine";

    // The exact brand glow, rendered once on the CPU and copied into each
    // swatch. Canvases, not data: URLs, so WebUI's CSP never gets a say.
    let source: HTMLCanvasElement | undefined;
    const glowSource = () => (source ??= renderGlowImage(64, 64));
</script>

<script lang="ts">
    import { onMount } from "svelte";

    type Props = { class?: string };
    const { class: className = "" }: Props = $props();
    let canvas = $state<HTMLCanvasElement>();

    onMount(() => {
        const src = glowSource();
        canvas!.width = src.width;
        canvas!.height = src.height;
        canvas!.getContext("2d")?.drawImage(src, 0, 0);
    });
</script>

<canvas bind:this={canvas} class={["glow-swatch", className]} aria-hidden="true"></canvas>

<style>
    .glow-swatch {
        display: block;
        width: 100%;
        height: 100%;
    }
</style>
