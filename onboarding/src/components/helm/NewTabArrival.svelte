<script lang="ts">
    import { onMount } from "svelte";
    import { s } from "../../lib/strings";
    import { helmPrefs } from "../../lib/browser";
    import { glow, registerArrival } from "../../lib/stage";
    import { IDENTITY_THEME } from "../../lib/glow/engine";
    import { ease, lerp, tween } from "../../lib/motion/timeline";
    import GlowSwatch from "./GlowSwatch.svelte";
    import HelmGlyph from "./HelmGlyph.svelte";

    // The last frame of setup is the first frame of Helm's new tab page
    // (helm/extension/helm-core/newtab.*, v3): the glow and veil, the Helm
    // mark and wordmark, the search pill with its focused ring, the empty
    // tile row, the boat and the Customize button, all where the page draws
    // them. The page arrives with #from=setup, skips its own entrance for
    // these and staggers its tiles in. Keep the values below in sync with
    // newtab.css and ui.css.

    let shown = $state(false);
    let duration = $state(1.3);
    let glowOn = $state(true);

    const arrive = async (dur: number) => {
        duration = dur;
        glowOn = $helmPrefs["helm.look.ntp_glow"];
        shown = true;
        const engine = glow();
        if (!engine) {
            await new Promise(r => setTimeout(r, dur * 1000));
            return;
        }
        // The page draws the plain brand glow: no vignette, grain or swirl.
        engine.setTheme(IDENTITY_THEME, Math.max(0.3, dur));
        const from = {
            vignette: engine.vignette,
            grain: engine.grain,
            sheen: engine.sheen,
            ambient: engine.ambient,
            relax: engine.relax,
        };
        await tween(Math.max(0.01, dur), k => {
            engine.vignette = lerp(from.vignette, 0, k);
            engine.grain = lerp(from.grain, 0.008, k);
            engine.sheen = lerp(from.sheen, 0, k);
            engine.ambient = lerp(from.ambient, 0.05, k);
            engine.relax = lerp(from.relax, 4.5, k);
            engine.invalidate();
        }, ease.inOutSine).done;
    };

    onMount(() => {
        registerArrival(arrive);
        return () => registerArrival(null);
    });
</script>

{#if shown}
    <div class="ntp" class:quick={duration < 0.5} class:solid={!glowOn} style:--d={`${duration}s`} aria-hidden="true">
        <div class="ink"></div>
        <div class="veil"></div>
        <div class="page">
            <div class="logo">
                <span class="mark">
                    <span class="halo"><GlowSwatch /></span>
                    <span class="badge">
                        <span class="badge-art"><GlowSwatch /></span>
                        <span class="badge-sheen"></span>
                        <span class="glyph"><HelmGlyph /></span>
                    </span>
                </span>
                <span class="wordmark">helm</span>
            </div>

            <div class="search">
                <span class="ring">
                    <span class="bloom"><span class="band"><span class="stretch"><i class="a"></i><i class="b"></i><i class="c"></i></span></span></span>
                    <span class="line"><span class="stretch"><i class="a"></i><i class="b"></i><i class="c"></i></span></span>
                </span>
                <span class="box">
                    <span class="field">
                        <svg class="mag" width="18" height="18" viewBox="0 0 24 24"><path d="m21 21-4.34-4.34" /><circle cx="11" cy="11" r="8" /></svg>
                        <span class="input">
                            <span class="caret"></span>
                            <span class="placeholder">{s.ntp.placeholder}</span>
                        </span>
                        <span class="tool">
                            <svg width="20" height="20" viewBox="0 0 24 24"><path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z" /><circle cx="12" cy="13" r="3" /></svg>
                        </span>
                    </span>
                </span>
            </div>

            <!-- The page's shortcut tiles go here; it staggers them in itself. -->
            <div class="tiles"></div>
        </div>
        <span class="customize">
            <svg width="18" height="18" viewBox="0 0 24 24"><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" /></svg>
        </span>
    </div>
{/if}

<style>
    /* Values from helm-core/newtab.css and ui.css (dark theme). */
    .ntp {
        --logo-size: clamp(56px, 11vh, 84px);
        --box-top: max(calc(42vh - 20.1px), calc(var(--logo-size) + 72px));
        --on-bg: oklch(0.975 0.004 90);
        --box: oklch(0.12 0.01 275 / 0.72);
        --box-text: oklch(0.965 0.004 90);
        --box-text-2: oklch(0.78 0.012 275);
        --box-line: oklch(1 0 0 / 0.14);
        --accent: oklch(0.72 0.17 266);
        --float: oklch(0.19 0.012 275 / 0.6);
        position: fixed;
        inset: 0;
        z-index: 3;
        pointer-events: none;
        font-family: "Geist", ui-sans-serif, system-ui, -apple-system, sans-serif;
    }

    /* Glow turned off: the page is solid Ink. */
    .ink {
        position: absolute;
        inset: 0;
        background: oklch(0.135 0.008 275);
        opacity: 0;
    }

    .solid .ink {
        animation: fade-to calc(var(--d) * 0.9) ease-out forwards;
    }

    .veil {
        position: absolute;
        inset: 0;
        background: radial-gradient(60% 55% at 50% 46%, oklch(0.10 0.01 275 / 0.55), transparent 70%);
        animation: fade calc(var(--d) * 0.7) ease-out both;
    }

    .solid .veil {
        display: none;
    }

    .page {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        min-height: 100%;
    }

    .logo {
        height: var(--box-top);
        flex: none;
        display: flex;
        align-items: flex-end;
        justify-content: center;
        gap: calc(var(--logo-size) * 0.22);
        padding-bottom: calc(var(--logo-size) * 0.42);
        box-sizing: border-box;
        color: var(--on-bg);
        font-size: var(--logo-size);
        line-height: 1;
        font-weight: 700;
    }

    .mark {
        position: relative;
        flex: none;
        width: var(--logo-size);
        height: var(--logo-size);
        animation: pop calc(var(--d) * 0.55) var(--ease-spring) calc(var(--d) * 0.12) both;
    }

    .halo {
        position: absolute;
        inset: -20%;
        border-radius: 42%;
        overflow: hidden;
        filter: blur(calc(var(--logo-size) * 0.3)) saturate(1.35);
        opacity: 0.5;
    }

    .badge {
        position: absolute;
        inset: 0;
        border-radius: 31%;
        overflow: hidden;
        isolation: isolate;
        color: #f7f5f0;
        background: #0b0f2a;
        box-shadow:
            inset 0 0 0 1px oklch(1 0 0 / 0.14),
            0 1px 1px oklch(0 0 0 / 0.2),
            0 14px 32px -12px oklch(0 0 0 / 0.6);
    }

    .badge-art {
        position: absolute;
        inset: -22%;
    }

    .badge-sheen {
        position: absolute;
        inset: 0;
        background: linear-gradient(165deg, oklch(1 0 0 / 0.22), oklch(1 0 0 / 0) 46%);
    }

    .glyph {
        position: absolute;
        left: 20%;
        top: 19%;
        width: 60%;
        height: 60%;
        filter: drop-shadow(0 1px 1.5px oklch(0 0 0 / 0.3));
    }

    .wordmark {
        display: block;
        font-size: 1.04em;
        letter-spacing: -0.04em;
        line-height: 0.74;
        padding-right: 0.04em;
        margin-bottom: 0.02em;
        font-feature-settings: "ss01";
        text-shadow: 0 2px 30px oklch(0 0 0 / 0.25);
        animation: rise calc(var(--d) * 0.6) var(--ease-out) calc(var(--d) * 0.2) both;
    }

    .search {
        position: relative;
        flex: none;
        width: min(620px, 80%);
        height: 52px;
        border-radius: 26px;
        animation: open-pill calc(var(--d) * 0.55) var(--ease-out) calc(var(--d) * 0.3) both;
    }

    .box {
        position: absolute;
        inset: 0;
        z-index: 1;
        border-radius: 26px;
        background: var(--box);
        color: var(--box-text);
        backdrop-filter: blur(20px) saturate(1.3);
        box-shadow: 0 0 0 0.5px var(--box-line), 0 20px 50px -18px #000;
    }

    .field {
        position: relative;
        height: 52px;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 0 8px 0 20px;
    }

    /* Focused, as the page arrives with the caret in the box. */
    .mag {
        flex: none;
        fill: none;
        stroke: var(--box-text);
        stroke-width: 2;
        stroke-linecap: round;
        transform: rotate(-8deg) scale(1.06);
    }

    .input {
        flex: 1;
        display: flex;
        align-items: center;
        min-width: 0;
        padding-left: 4px;
    }

    .placeholder {
        font-size: 16px;
        letter-spacing: -0.005em;
        color: var(--box-text-2);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        animation: fade calc(var(--d) * 0.35) ease-out calc(var(--d) * 0.6) both;
    }

    .caret {
        width: 1.5px;
        height: 19px;
        margin-right: 1px;
        border-radius: 1px;
        background: var(--accent);
        animation:
            fade 0.2s ease-out calc(var(--d) * 0.85) both,
            blink 1.06s steps(1, end) calc(var(--d) * 0.85 + 0.5s) infinite;
    }

    .tool {
        flex: none;
        display: grid;
        place-items: center;
        width: 38px;
        height: 38px;
        border-radius: 50%;
        color: var(--box-text-2);
        animation: pop calc(var(--d) * 0.4) var(--ease-spring) calc(var(--d) * 0.62) both;

        & svg {
            fill: none;
            stroke: currentColor;
            stroke-width: 2;
            stroke-linecap: round;
            stroke-linejoin: round;
        }
    }

    /* The fluid ring in its focus state (ui.css .ring-*). */
    .ring {
        --rc1: #ff2d3a;
        --rc2: #ff7a1a;
        --rc3: #ffc21a;
        --rc4: #7b3bff;
        --rc5: #1f4bff;
        --rc6: #00c8ff;
        position: absolute;
        inset: 0;
        border-radius: 26px;
        animation: fade calc(var(--d) * 0.5) ease-out calc(var(--d) * 0.55) both;
    }

    .line,
    .band {
        --rw: 2.25px;
        position: absolute;
        inset: calc(-1 * var(--rw));
        border-radius: calc(26px + var(--rw));
        padding: var(--rw);
        overflow: hidden;
        isolation: isolate;
        mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
    }

    .band {
        --rw: 3.5px;
    }

    .bloom {
        position: absolute;
        inset: 0;
        border-radius: inherit;
        filter: blur(7px);
        opacity: 0.62;
    }

    .stretch {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 120px;
        height: 120px;
        margin: -60px 0 0 -60px;
        transform: scaleX(8.3);

        & > i {
            position: absolute;
            inset: -26%;
            border-radius: 50%;
        }
    }

    .a {
        background: conic-gradient(var(--rc1), var(--rc2), var(--rc3), var(--rc2) 24%, var(--rc4) 40%, var(--rc5) 55%, var(--rc6) 66%, var(--rc5) 78%, var(--rc4) 88%, var(--rc1));
        animation: spin 9s linear infinite;
    }

    .b {
        opacity: 0.85;
        mix-blend-mode: plus-lighter;
        background: conic-gradient(from 140deg, transparent 0 8%, var(--rc4) 20%, transparent 34% 56%, var(--rc2) 70%, transparent 84%);
        animation: spin 14s linear infinite reverse;
    }

    .c {
        opacity: 0.75;
        mix-blend-mode: screen;
        background: radial-gradient(26% 26% at 30% 36%, var(--rc6), transparent 72%), radial-gradient(24% 24% at 72% 64%, var(--rc1), transparent 72%);
    }

    .tiles {
        margin-top: 34px;
        height: 108px;
    }

    .customize {
        position: absolute;
        right: 20px;
        bottom: 20px;
        width: 46px;
        height: 46px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        color: var(--on-bg);
        background: var(--float);
        backdrop-filter: blur(16px) saturate(1.3);
        box-shadow: 0 0 0 0.5px var(--box-line), 0 8px 22px -10px oklch(0 0 0 / 0.5);
        animation: pop calc(var(--d) * 0.4) var(--ease-spring) calc(var(--d) * 0.7) both;

        & svg {
            fill: none;
            stroke: currentColor;
            stroke-width: 2;
            stroke-linecap: round;
            stroke-linejoin: round;
        }
    }

    .quick {
        .mark, .wordmark, .search, .placeholder, .tool, .ring, .customize, .veil {
            animation-name: fade;
        }
    }

    @keyframes fade {
        from { opacity: 0; }
    }

    @keyframes fade-to {
        to { opacity: 1; }
    }

    @keyframes rise {
        from {
            opacity: 0;
            translate: 0 12px;
            filter: blur(6px);
        }
    }

    @keyframes pop {
        from {
            opacity: 0;
            transform: scale(0.7);
        }
    }

    /* The pill unfolds out of a thin line, like a folded sheet opening. */
    @keyframes open-pill {
        0% {
            opacity: 0;
            transform: scale(0.35, 0.06);
        }
        35% {
            opacity: 1;
            transform: scale(1.02, 0.06);
        }
        100% {
            transform: none;
        }
    }

    @keyframes spin {
        to { rotate: 1turn; }
    }

    @keyframes blink {
        50% { opacity: 0; }
    }

    @media (prefers-reduced-motion: reduce) {
        .ntp * {
            animation-duration: 0.3s !important;
            animation-name: fade !important;
        }

        .caret, .a, .b {
            animation: none !important;
        }
    }

    @media (max-width: 640px) {
        .search {
            width: calc(100% - 32px);
        }
    }
</style>
