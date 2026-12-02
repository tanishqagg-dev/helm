import { hasSetupApi } from "./browser/helm-setup";

// Cast off (UI council track 9). Between Return and the new tab taking over
// the tab, keys land here, in setup, and would vanish. They're held instead
// and sent to the browser, which gives them to the new tab's search field
// (helm_typed_ahead.h). The rules, from the UI chat's review:
// - only plain text keys and Backspace; anything with ⌘ or ⌃ passes through,
//   so ⌘T, ⌘L, ⌘W and ⌘Q still work during the swap;
// - composition (an IME, dead keys, the accents menu) stops holding and
//   drops what's held: the user types it again in the new tab;
// - a Return after some text is held too, and the new tab submits once the
//   text is in; Return alone does nothing;
// - a click stops holding and drops what's held.

let held = "";
let holding = false;

const send = () => {
    chrome.send("helmTypedAhead", [held]);
};

const onKey = (e: KeyboardEvent) => {
    if (!holding || e.isComposing || e.metaKey || e.ctrlKey) return;
    if (held.endsWith("\n")) return;
    if (e.key === "Backspace") {
        held = held.slice(0, -1);
    } else if (e.key === "Enter") {
        if (!held) return;
        held += "\n";
    } else if (e.key.length === 1 && !e.altKey) {
        held += e.key;
    } else {
        return;
    }
    e.preventDefault();
    e.stopPropagation();
    send();
};

const drop = () => {
    holding = false;
    removeEventListener("keydown", onKey, true);
    removeEventListener("compositionstart", drop, true);
    removeEventListener("mousedown", drop, true);
    if (held) {
        held = "";
        send();
    }
};

/** From the moment Cast off is pressed until this page goes away. */
export const holdTypedAhead = () => {
    if (holding || !hasSetupApi()) return;
    holding = true;
    held = "";
    addEventListener("keydown", onKey, true);
    addEventListener("compositionstart", drop, true);
    addEventListener("mousedown", drop, true);
};

/**
 * The browser covers the swap with a read-back of this page's last frame,
 * and viz answers it with the next frame this page draws; a still page draws
 * none. So keep one invisible pixel changing for a moment after Cast off.
 */
export const keepDrawing = (ms = 300) => {
    const dot = document.createElement("div");
    dot.setAttribute("aria-hidden", "true");
    dot.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;"
        + "pointer-events:none;background:#000;opacity:0.01;z-index:2147483647";
    document.body.append(dot);
    const end = performance.now() + ms;
    const tick = (now: number) => {
        dot.style.opacity = dot.style.opacity === "0.01" ? "0.02" : "0.01";
        if (now < end) {
            requestAnimationFrame(tick);
        } else {
            dot.remove();
        }
    };
    requestAnimationFrame(tick);
};
