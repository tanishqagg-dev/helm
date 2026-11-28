<script lang="ts">
    import MiniWindow from "./MiniWindow.svelte";
    import GlowSwatch from "../GlowSwatch.svelte";

    type Props = {
        kind: "autoclean" | "pip" | "command";
        on: boolean;
        /** False pauses every loop (hidden step, reduced motion). */
        play: boolean;
        demo?: string;
        shortcut?: string[];
    };
    const { kind, on, play, demo = "", shortcut = ["⌘", "E"] }: Props = $props();
</script>

<div
    class={["preview", kind, { on, off: !on, paused: !play }]}
    style:--n={demo.length}
>
    {#if kind === "autoclean"}
        <MiniWindow url="news.example">
            <div class="article">
                <i class="l h"></i>
                <i class="img"><GlowSwatch /></i>
                <i class="l"></i><i class="l"></i><i class="l s"></i><i class="l"></i><i class="l s"></i>
            </div>
            <div class="clutter banner"><b></b><i class="l"></i></div>
            <div class="clutter modal"><span class="x"></span><i class="l h"></i><i class="l"></i><b></b></div>
            <div class="clutter cookie"><i class="l"></i><b></b></div>
            <div class="sweep"></div>
        </MiniWindow>
    {:else if kind === "pip"}
        <MiniWindow>
            {#snippet tabs()}
                <span class="tab a"><i></i></span>
                <span class="tab b"><i></i></span>
            {/snippet}
            <div class="page-b">
                <i class="l h"></i><i class="l"></i><i class="l s"></i><i class="l"></i><i class="l s"></i>
            </div>
            <div class="video"><GlowSwatch /><span class="bar"><span></span></span></div>
            <svg class="cursor" viewBox="0 0 12 16"><path d="M1 1 L1 13 L4.2 10 L6.6 15 L8.6 14 L6.3 9.2 L10.6 9 Z" /></svg>
        </MiniWindow>
    {:else}
        <MiniWindow url="docs.example">
            <div class="page">
                <i class="l h"></i><i class="l"></i><i class="l s"></i><i class="l"></i><i class="l"></i><i class="l s"></i>
            </div>
            <div class="palette">
                <div class="input mono"><span class="typed">{demo}</span><span class="caret"></span></div>
                <div class="row r1"><b></b><i class="l"></i></div>
                <div class="row r2"><b></b><i class="l s"></i></div>
                <div class="row r3"><b></b><i class="l"></i></div>
                <div class="hl"></div>
            </div>
            <div class="keys mono">
                {#each shortcut as key}<kbd>{key}</kbd>{/each}
            </div>
        </MiniWindow>
    {/if}
</div>

<style>
    .preview {
        --loop: 6s;
        position: relative;
        width: 100%;
        aspect-ratio: 16 / 10;

        & :global(*) {
            animation-duration: var(--loop);
            animation-iteration-count: infinite;
            animation-timing-function: cubic-bezier(0.65, 0, 0.35, 1);
        }

        &.paused :global(*) {
            animation-play-state: paused !important;
        }
    }

    /* Shared bits: text lines and blocks. */
    .l {
        display: block;
        height: 4px;
        width: 92%;
        border-radius: 2px;
        background: rgb(247 245 240 / 0.2);
        margin-bottom: 5px;

        &.h {
            height: 7px;
            width: 62%;
            background: rgb(247 245 240 / 0.55);
            margin-bottom: 8px;
        }

        &.s {
            width: 64%;
        }
    }

    /* ---- auto-clean -------------------------------------------------- */

    .article {
        position: absolute;
        inset: 0;
        padding: 12px 14px;
    }

    .img {
        display: block;
        height: 26%;
        border-radius: 5px;
        margin-bottom: 7px;
        overflow: hidden;
        opacity: 0.85;
    }

    .clutter {
        position: absolute;
        display: flex;
        align-items: center;
        gap: 6px;
        transform-origin: 50% 0;
    }

    .banner {
        top: 0;
        left: 0;
        right: 0;
        height: 18px;
        padding: 0 8px;
        background: var(--signal);

        & b {
            width: 9px;
            height: 9px;
            border-radius: 3px;
            background: var(--paper);
        }

        & .l {
            width: 40%;
            margin: 0;
            background: rgb(247 245 240 / 0.7);
        }
    }

    .modal {
        top: 24%;
        left: 20%;
        width: 60%;
        height: 50%;
        flex-direction: column;
        align-items: flex-start;
        justify-content: center;
        padding: 0 12px;
        gap: 0;
        border-radius: 8px;
        background: var(--paper);
        box-shadow: 0 0 0 200px rgb(0 0 0 / 0.45);
        transform-origin: 50% 50%;

        & .l {
            background: rgb(10 10 12 / 0.25);
        }

        & .l.h {
            background: rgb(10 10 12 / 0.7);
        }

        & b {
            width: 46%;
            height: 10px;
            margin-top: 4px;
            border-radius: 5px;
            background: var(--ember);
        }

        & .x {
            position: absolute;
            top: 6px;
            right: 7px;
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: rgb(10 10 12 / 0.3);
        }
    }

    .cookie {
        left: 6px;
        right: 6px;
        bottom: 6px;
        height: 20px;
        padding: 0 8px;
        border-radius: 6px;
        background: #26262e;
        box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.15);
        transform-origin: 50% 100%;

        & .l {
            flex: 1;
            margin: 0;
        }

        & b {
            width: 22%;
            height: 9px;
            border-radius: 5px;
            background: var(--paper);
        }
    }

    .sweep {
        position: absolute;
        top: -10%;
        bottom: -10%;
        width: 26%;
        left: -40%;
        background: linear-gradient(90deg, transparent, rgb(247 245 240 / 0.5), transparent);
        filter: blur(2px);
        opacity: 0;
    }

    .autoclean.on {
        & .banner { animation-name: fold-up; }
        & .modal { animation-name: fold-away; }
        & .cookie { animation-name: fold-down; }
        & .sweep { animation-name: sweep; }
    }

    .autoclean.off .clutter {
        opacity: 1;
    }

    @keyframes fold-up {
        0%, 32% { transform: none; opacity: 1; }
        40%, 88% { transform: perspective(200px) rotateX(-90deg); opacity: 0; }
        96%, 100% { transform: none; opacity: 1; }
    }

    @keyframes fold-away {
        0%, 35% { transform: none; opacity: 1; box-shadow: 0 0 0 200px rgb(0 0 0 / 0.45); }
        45%, 88% { transform: perspective(300px) rotateX(70deg) scale(0.5); opacity: 0; box-shadow: 0 0 0 200px rgb(0 0 0 / 0); }
        96%, 100% { transform: none; opacity: 1; box-shadow: 0 0 0 200px rgb(0 0 0 / 0.45); }
    }

    @keyframes fold-down {
        0%, 38% { transform: none; opacity: 1; }
        48%, 88% { transform: perspective(200px) rotateX(90deg); opacity: 0; }
        96%, 100% { transform: none; opacity: 1; }
    }

    @keyframes sweep {
        0%, 28% { left: -40%; opacity: 0; }
        30% { opacity: 1; }
        50% { left: 110%; opacity: 1; }
        51%, 100% { left: 110%; opacity: 0; }
    }

    /* ---- picture-in-picture ------------------------------------------ */

    .tab {
        width: 46px;
        height: 14px;
        border-radius: 4px 4px 0 0;
        display: inline-flex;
        align-items: center;
        padding-left: 5px;
        align-self: flex-end;

        & i {
            width: 5px;
            height: 5px;
            border-radius: 2px;
            background: rgb(247 245 240 / 0.5);
        }
    }

    .tab.a i {
        background: var(--ember);
    }

    .pip .tab.a { animation-name: tab-a; background: #121216; }
    .pip .tab.b { animation-name: tab-b; }

    @keyframes tab-a {
        0%, 33% { background: #121216; }
        34%, 86% { background: transparent; }
        87%, 100% { background: #121216; }
    }

    @keyframes tab-b {
        0%, 33% { background: transparent; }
        34%, 86% { background: #121216; }
        87%, 100% { background: transparent; }
    }

    .page-b {
        position: absolute;
        inset: 0;
        padding: 12px 14px;
        opacity: 0;
        animation-name: page-b;
        animation-timing-function: steps(1, end);
    }

    @keyframes page-b {
        0%, 33% { opacity: 0; }
        34%, 86% { opacity: 1; }
        87%, 100% { opacity: 0; }
    }

    .video {
        position: absolute;
        left: 8%;
        top: 9%;
        width: 84%;
        height: 70%;
        border-radius: 6px;
        overflow: hidden;
    }

    .bar {
        position: absolute;
        left: 6%;
        right: 6%;
        bottom: 8%;
        height: 3px;
        border-radius: 2px;
        background: rgb(255 255 255 / 0.3);

        & span {
            display: block;
            height: 100%;
            width: 10%;
            border-radius: 2px;
            background: var(--paper);
            animation-name: progress;
            animation-timing-function: linear;
        }
    }

    @keyframes progress {
        to { width: 96%; }
    }

    .pip.on .video { animation-name: to-pip; }
    .pip.off .video { animation-name: hide-video; }

    @keyframes to-pip {
        0%, 34% { left: 8%; top: 9%; width: 84%; height: 70%; box-shadow: none; }
        44%, 86% { left: 56%; top: 52%; width: 38%; height: 38%; box-shadow: 0 8px 18px rgb(0 0 0 / 0.6), 0 0 0 1px rgb(255 255 255 / 0.25); }
        94%, 100% { left: 8%; top: 9%; width: 84%; height: 70%; box-shadow: none; }
    }

    @keyframes hide-video {
        0%, 33% { opacity: 1; }
        34%, 86% { opacity: 0; }
        87%, 100% { opacity: 1; }
    }

    .cursor {
        position: absolute;
        width: 10px;
        height: 14px;
        left: 70%;
        top: 70%;
        animation-name: cursor-move;

        & path {
            fill: var(--paper);
            stroke: var(--ink);
            stroke-width: 1px;
        }
    }

    /* The cursor heads up to the tabs (just above the body), clicks, returns. */
    @keyframes cursor-move {
        0%, 12% { left: 70%; top: 70%; transform: none; }
        30% { left: 38%; top: -2%; transform: none; }
        32% { transform: scale(0.8); }
        34% { transform: none; }
        60% { left: 38%; top: -2%; }
        78% { left: 14%; top: -2%; transform: none; }
        84% { transform: scale(0.8); }
        86%, 100% { left: 14%; top: -2%; transform: none; }
    }

    /* ---- command bar ------------------------------------------------- */

    .page {
        position: absolute;
        inset: 0;
        padding: 12px 14px;
    }

    .palette {
        position: absolute;
        left: 13%;
        right: 13%;
        top: 10%;
        padding: 6px;
        border-radius: 8px;
        background: #1f1f27;
        box-shadow: 0 12px 30px rgb(0 0 0 / 0.65), inset 0 0 0 1px rgb(247 245 240 / 0.16);
        opacity: 0;
    }

    .input {
        display: flex;
        align-items: center;
        height: 16px;
        padding: 0 6px;
        margin-bottom: 5px;
        border-radius: 5px;
        font-size: 8.5px;
        color: var(--paper);
        background: rgb(247 245 240 / 0.07);
        white-space: nowrap;
        overflow: hidden;
    }

    .typed {
        display: inline-block;
        overflow: hidden;
        width: 0;
        max-width: calc(var(--n) * 1ch);
    }

    .caret {
        width: 1px;
        height: 9px;
        margin-left: 1px;
        background: var(--paper);
    }

    .row {
        position: relative;
        z-index: 1;
        display: flex;
        align-items: center;
        gap: 6px;
        height: 13px;
        padding: 0 6px;
        opacity: 0;

        & b {
            width: 7px;
            height: 7px;
            border-radius: 2px;
            background: rgb(247 245 240 / 0.45);
        }

        & .l {
            margin: 0;
            width: 55%;
        }

        & .l.s {
            width: 38%;
        }
    }

    .r1 b {
        background: var(--violet);
    }

    .hl {
        position: absolute;
        left: 6px;
        right: 6px;
        top: 27px;
        height: 13px;
        border-radius: 4px;
        background: rgb(247 245 240 / 0.12);
        opacity: 0;
    }

    .keys {
        position: absolute;
        left: 50%;
        bottom: 10%;
        display: flex;
        gap: 4px;
        translate: -50% 0;

        & kbd {
            display: grid;
            place-items: center;
            min-width: 20px;
            height: 20px;
            padding: 0 5px;
            border-radius: 5px;
            font-family: var(--font);
            font-size: 10px;
            color: var(--paper);
            background: #2a2a33;
            box-shadow: inset 0 -2px 0 rgb(0 0 0 / 0.5), inset 0 0 0 1px rgb(247 245 240 / 0.14);
            animation-name: key-press;
        }
    }

    @keyframes key-press {
        0%, 6% { transform: none; }
        9%, 13% { transform: translateY(2px); box-shadow: inset 0 0 0 1px rgb(247 245 240 / 0.3); }
        16%, 100% { transform: none; }
    }

    .command.on {
        & .palette { animation-name: palette; }
        & .typed { animation-name: type; animation-timing-function: steps(var(--n), end); }
        & .caret { animation-name: blink; animation-timing-function: steps(2, start); }
        & .r1 { animation-name: row-1; }
        & .r2 { animation-name: row-2; }
        & .r3 { animation-name: row-3; }
        & .hl { animation-name: highlight; }
        & .keys { animation-name: keys-hide; }
    }

    .command.off .keys {
        opacity: 0.55;
    }

    @keyframes palette {
        0%, 14% { opacity: 0; transform: translateY(-8px) scale(0.96); }
        20%, 84% { opacity: 1; transform: none; }
        90%, 100% { opacity: 0; transform: translateY(-4px) scale(0.98); }
    }

    @keyframes type {
        0%, 22% { width: 0; }
        48%, 100% { width: calc(var(--n) * 1ch); }
    }

    @keyframes blink {
        0%, 100% { opacity: 1; }
        50% { opacity: 0; }
    }

    @keyframes row-1 {
        0%, 50% { opacity: 0; transform: translateY(-3px); }
        54%, 86% { opacity: 1; transform: none; }
        90%, 100% { opacity: 0; }
    }

    @keyframes row-2 {
        0%, 53% { opacity: 0; transform: translateY(-3px); }
        57%, 86% { opacity: 1; transform: none; }
        90%, 100% { opacity: 0; }
    }

    @keyframes row-3 {
        0%, 56% { opacity: 0; transform: translateY(-3px); }
        60%, 86% { opacity: 1; transform: none; }
        90%, 100% { opacity: 0; }
    }

    @keyframes highlight {
        0%, 58% { opacity: 0; top: 27px; }
        62% { opacity: 1; top: 27px; }
        70%, 78% { opacity: 1; top: 40px; }
        80% { background: rgb(247 245 240 / 0.3); }
        86% { opacity: 1; top: 40px; }
        90%, 100% { opacity: 0; top: 40px; }
    }

    @keyframes keys-hide {
        0%, 16% { opacity: 1; }
        20%, 90% { opacity: 0; }
        96%, 100% { opacity: 1; }
    }

    @media (prefers-reduced-motion: reduce) {
        .preview :global(*) {
            animation: none !important;
        }

        /* Show each feature's "after" state, still. */
        .autoclean.on .clutter { opacity: 0; }
        .pip.on .video { left: 56%; top: 52%; width: 38%; height: 38%; }
        .pip.on .page-b { opacity: 1; }
        .command.on .palette, .command.on .row { opacity: 1; }
        .command.on .typed { width: calc(var(--n) * 1ch); }
        .command.on .keys { opacity: 0; }
    }
</style>
