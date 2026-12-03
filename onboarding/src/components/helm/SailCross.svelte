<script lang="ts">
    import { onMount } from "svelte";
    import { GLYPH_PATH, GLYPH_VIEWBOX, PAPER } from "../../lib/helm-glyph";
    import { glow, registerSailCross, type Direction } from "../../lib/stage";

    // The h-sail crosses the screen above the footer on every step change.
    // One rAF loop drives its position, its motion blur, the page wipe and
    // the wake it pushes into the water, so all four stay locked together.

    const DURATION = 1.05;
    // Mast centre and bow, as fractions of the glyph box.
    const MAST = 53.6 / 256;
    const BOW = 225 / 256;

    let el = $state<HTMLDivElement>();
    let blur = $state<SVGFEGaussianBlurElement>();
    let running = 0;

    // Slow out of the gate, fast through the middle, coasting at the end.
    const easeCross = (t: number) => t < 0.5
        ? 8 * t * t * t * t
        : 1 - Math.pow(-2 * t + 2, 4) / 2;

    const cross = (dir: Direction) => new Promise<void>(resolve => {
        const node = el;
        const main = document.querySelector("main");
        if (!node || !main) {
            resolve();
            return;
        }
        const id = ++running;
        const vw = innerWidth, vh = innerHeight;
        // The footer's top edge is the sail's sea line.
        const footer = parseFloat(
            getComputedStyle(document.documentElement).getPropertyValue("--footer-h")
        ) || 82;
        const H = Math.min(vh * 0.48, 460);
        const W = H;
        const lineY = vh - footer;
        // The glyph's baseline (250.88 / 256) sits on that line.
        const top = lineY - H * (250.88 / 256);
        const startX = -W * 1.05;
        const endX = vw + W * 0.15;

        node.style.width = `${W}px`;
        node.style.height = `${H}px`;
        node.style.top = `${top}px`;
        node.style.visibility = "visible";
        main.style.setProperty("--wipe-angle", dir > 0 ? "to right" : "to left");
        // The mask is on each step's card (app.css), so the cut is measured
        // from the card's leading edge.
        const placeWipe = (mastX: number) => {
            for (const card of main.querySelectorAll<HTMLElement>(".onboarding-page > *")) {
                const r = card.getBoundingClientRect();
                const wipe = dir > 0 ? mastX - r.left : r.right - mastX;
                card.style.setProperty("--wipe-x", `${wipe.toFixed(1)}px`);
            }
        };
        // Before the first frame too, or the new step shows whole for one.
        placeWipe(dir > 0 ? startX + W * MAST : vw - startX - W * MAST);
        main.dataset.wiping = "";

        const engine = glow();
        const start = performance.now();
        let lastX = startX;
        let lastT = start;

        const frame = (now: number) => {
            if (id !== running) return;
            const t = Math.min(1, (now - start) / 1000 / DURATION);
            const k = easeCross(t);
            // Position of the glyph's left edge in screen space, for either
            // direction (the glyph is mirrored when sailing back).
            const xLR = startX + (endX - startX) * k;
            const x = dir > 0 ? xLR : vw - xLR - W;
            const dt = Math.max(1e-3, (now - lastT) / 1000);
            const v = (x - lastX) / dt;
            lastX = x;
            lastT = now;

            const heel = -Math.sin(t * Math.PI) * 7 * dir;
            const bob = Math.sin(t * Math.PI * 3) * 4;
            node.style.transform =
                `translate3d(${x}px, ${bob}px, 0) rotate(${heel}deg) scaleX(${dir})`;
            node.style.opacity = String(Math.min(1, t * 9, (1 - t) * 9));

            // Motion blur along the direction of travel, in glyph units.
            const blurPx = Math.min(26, Math.abs(v) * 0.0065);
            blur?.setAttribute("stdDeviation", `${(blurPx * 256 / W).toFixed(2)} 0`);

            // The new step is revealed behind the mast.
            const mastX = dir > 0 ? x + W * MAST : x + W * (1 - MAST);
            placeWipe(mastX);

            // Bow wave and wake: push the water ahead of the hull and let it
            // curl in behind.
            if (engine && t > 0.02 && t < 0.98) {
                const bowX = dir > 0 ? x + W * BOW : x + W * (1 - BOW);
                const sternX = mastX;
                engine.splat(bowX, lineY - H * 0.08, v * 0.9, -Math.abs(v) * 0.05, 90);
                engine.splat(bowX - dir * W * 0.1, lineY - H * 0.55, v * 0.7, 0, 110);
                engine.splat(mastX, lineY - H * 0.85, v * 0.45, Math.abs(v) * 0.08, 80);
                engine.splat(sternX - dir * 30, lineY + 20, v * 0.25, Math.abs(v) * 0.22, 70);
                engine.splat(sternX - dir * 60, lineY - H * 0.4, v * 0.18, -Math.abs(v) * 0.18, 80);
            }

            if (t < 1) {
                requestAnimationFrame(frame);
                return;
            }
            node.style.visibility = "hidden";
            delete main.dataset.wiping;
            for (const card of main.querySelectorAll<HTMLElement>(".onboarding-page > *")) {
                card.style.removeProperty("--wipe-x");
            }
            resolve();
        };
        requestAnimationFrame(frame);
    });

    onMount(() => {
        registerSailCross(cross);
        return () => registerSailCross(null);
    });
</script>

<div class="sail-cross" bind:this={el} aria-hidden="true">
    <svg viewBox={GLYPH_VIEWBOX}>
        <defs>
            <filter id="sail-motion" x="-50%" y="-10%" width="200%" height="120%">
                <feGaussianBlur bind:this={blur} stdDeviation="0 0" />
            </filter>
        </defs>
        <path d={GLYPH_PATH} fill={PAPER} fill-rule="evenodd" filter="url(#sail-motion)" />
    </svg>
</div>

<style>
    .sail-cross {
        position: fixed;
        left: 0;
        top: 0;
        z-index: 4;
        visibility: hidden;
        pointer-events: none;
        will-change: transform, opacity;
        transform-origin: 50% 98%;
        filter: drop-shadow(0 30px 60px rgb(0 0 0 / 0.35));

        & svg {
            width: 100%;
            height: 100%;
            overflow: visible;
            display: block;
        }
    }
</style>
