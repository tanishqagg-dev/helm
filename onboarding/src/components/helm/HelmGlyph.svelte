<script lang="ts">
    import { GLYPH_PATH, GLYPH_VIEWBOX, PAPER } from "../../lib/helm-glyph";

    type Props = { color?: string; title?: string };
    const { color = PAPER, title }: Props = $props();
</script>

<svg
    viewBox={GLYPH_VIEWBOX}
    role={title ? "img" : undefined}
    aria-hidden={title ? undefined : "true"}
    aria-label={title}
>
    <path d={GLYPH_PATH} fill={color} fill-rule="evenodd" />
</svg>

<style>
    svg {
        display: block;
        width: 100%;
        height: 100%;
    }
</style>
