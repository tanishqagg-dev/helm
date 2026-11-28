<script lang="ts">
    import GlowSwatch from "./GlowSwatch.svelte";
    import HelmGlyph from "./HelmGlyph.svelte";

    type Props = { class?: string };
    const { class: className = "" }: Props = $props();
</script>

<div class={["helm-app-icon", className]} aria-hidden="true">
    <GlowSwatch class="tile" />
    <div class="glyph"><HelmGlyph /></div>
</div>

<style>
    .helm-app-icon {
        position: relative;
        display: grid;
        place-items: center;
        overflow: hidden;
        border-radius: 23%;
        box-shadow: 0 18px 40px -16px rgb(123 59 255 / 0.6);

        &::after {
            content: "";
            position: absolute;
            inset: 0;
            border-radius: inherit;
            box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.14);
        }
    }

    .helm-app-icon :global(.tile) {
        position: absolute;
        inset: 0;
    }

    .glyph {
        position: relative;
        width: 62%;
        height: 62%;
    }
</style>
