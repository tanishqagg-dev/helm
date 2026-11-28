// DEV ONLY. A stand-in for what the browser does on `finishOnboarding` in an
// immersive first run: Helm's sidebar and toolbar slide in, and the page
// settles into the window's page frame as the new tab. Sizes, colours and
// timing come from helm/design/prototype, so the browser-build chat can
// compare against it. Never shipped: only the dev chrome.send polyfill
// imports this file.

const SIDEBAR = 264;
const TOOLBAR = 46;
const GAP = 8;
const FRAME_RADIUS = 10;
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
// ?slow stretches it 4x, for frame-by-frame review.
const DURATION = new URLSearchParams(location.search).has("slow") ? 2240 : 560;

const css = `
.dev-chrome { position: fixed; z-index: 0; background: oklch(0.135 0.008 275); font: 13px/1.35 Geist, system-ui, sans-serif; color: oklch(0.80 0.010 275); }
.dev-side { inset: 0 auto 0 0; width: ${SIDEBAR}px; padding: 14px 12px; box-sizing: border-box; display: flex; flex-direction: column; gap: 6px; }
.dev-lights { display: flex; gap: 8px; margin: 2px 4px 16px; }
.dev-lights i { width: 12px; height: 12px; border-radius: 50%; background: oklch(0.30 0.012 275); }
.dev-space { display: flex; align-items: center; gap: 8px; padding: 4px 6px 12px; color: oklch(0.965 0.004 90); font-weight: 560; }
.dev-space b { width: 18px; height: 18px; border-radius: 5px; background: linear-gradient(135deg, #ff2d3a, #7b3bff 60%, #1f4bff); }
.dev-pins { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 12px; }
.dev-pins i { height: 38px; border-radius: 8px; background: oklch(0.165 0.009 275); }
.dev-row { height: 30px; border-radius: 8px; display: flex; align-items: center; gap: 9px; padding: 0 9px; }
.dev-row i { width: 14px; height: 14px; border-radius: 4px; background: oklch(0.30 0.012 275); }
.dev-row s { height: 6px; border-radius: 3px; background: oklch(0.30 0.012 275); text-decoration: none; }
.dev-row.on { background: oklch(0.245 0.012 275); }
.dev-row.on s { background: oklch(0.80 0.010 275 / .7); }
.dev-top { inset: 0 0 auto ${SIDEBAR}px; height: ${TOOLBAR}px; display: flex; align-items: center; gap: 10px; padding: 0 ${GAP}px; }
.dev-top i { width: 22px; height: 22px; border-radius: 6px; background: oklch(0.205 0.010 275); }
.dev-url { flex: 1; height: 30px; border-radius: 8px; background: oklch(0.165 0.009 275); display: flex; align-items: center; padding: 0 12px; color: oklch(0.66 0.012 275); }
`;

export const revealChrome = (url?: string) => {
    console.log(`[dev] browser would load ${url} and reveal its chrome`);
    const root = document.getElementById("app")!;
    const style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);

    const side = document.createElement("div");
    side.className = "dev-chrome dev-side";
    side.innerHTML = `<div class="dev-lights"><i></i><i></i><i></i></div>
        <div class="dev-space"><b></b>Overboard</div>
        <div class="dev-pins"><i></i><i></i><i></i><i></i></div>
        ${[46, 70, 58, 64].map(w => `<div class="dev-row"><i></i><s style="width:${w}%"></s></div>`).join("")}
        <div class="dev-row on"><i></i><s style="width:38%"></s></div>`;
    const top = document.createElement("div");
    top.className = "dev-chrome dev-top";
    top.innerHTML = `<i></i><i></i><i></i><div class="dev-url">Search or ask</div><i></i><i></i>`;
    document.body.append(side, top);

    // The page becomes the window's page frame. A transform makes it the
    // containing block for its fixed layers, so they follow it in.
    Object.assign(root.style, {
        position: "fixed",
        inset: "0",
        zIndex: "1",
        overflow: "hidden",
        transform: "translateZ(0)",
        boxShadow: "0 0 0 0.5px oklch(1 0 0 / 0.08)",
    });
    const opts: KeyframeAnimationOptions = { duration: DURATION, easing: EASE, fill: "forwards" };
    root.animate([
        { inset: "0px", borderRadius: "0px" },
        { inset: `${TOOLBAR}px ${GAP}px ${GAP}px ${SIDEBAR}px`, borderRadius: `${FRAME_RADIUS}px` },
    ], opts).finished.then(() => dispatchEvent(new Event("resize")));
    side.animate([{ transform: "translateX(-100%)" }, { transform: "none" }], opts);
    top.animate([{ transform: "translateY(-100%)", opacity: 0 }, { transform: "none", opacity: 1 }],
        { ...opts, delay: 60 });
};
