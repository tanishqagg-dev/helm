// Scroll edges (track 9 review, fix 1; launch review, item 17). A step's
// list shows a hairline edge (app.css) only where there's more beyond it:
// the top once scrolled, the bottom while more is below. When a list grows
// (an import finishing), the section that changed is brought in with its top
// fully visible, never mid-line.

import { get } from "svelte/store";
import { reducedMotion } from "./stage";

/** Svelte action for a .scrollable-page. */
export const scrollFades = (node: HTMLElement) => {
    let frame = 0;
    const update = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
            const rest = node.scrollHeight - node.clientHeight - node.scrollTop;
            node.classList.toggle("fade-top", node.scrollTop > 1);
            node.classList.toggle("fade-bottom", rest > 1);
        });
    };
    const sizes = new ResizeObserver(update);
    const watch = () => {
        sizes.disconnect();
        sizes.observe(node);
        for (const child of node.children) sizes.observe(child);
    };
    // Children come and go (the import prompt, then the list).
    const children = new MutationObserver(() => {
        watch();
        update();
    });

    node.addEventListener("scroll", update, { passive: true });
    children.observe(node, { childList: true });
    watch();
    update();

    return {
        destroy() {
            cancelAnimationFrame(frame);
            node.removeEventListener("scroll", update);
            sizes.disconnect();
            children.disconnect();
        },
    };
};

/**
 * Scroll so `el`'s top sits fully in view, below the top fade, unless it
 * already does.
 */
export const revealTop = (el: Element | null | undefined) => {
    const list = el?.closest<HTMLElement>(".scrollable-page");
    if (!el || !list) return;
    const pad = parseFloat(getComputedStyle(list).scrollPaddingTop) || 24;
    const top = el.getBoundingClientRect().top - list.getBoundingClientRect().top;
    if (top >= pad && top <= list.clientHeight - 64) return;
    list.scrollTo({
        top: Math.max(0, list.scrollTop + top - pad),
        behavior: get(reducedMotion) ? "auto" : "smooth",
    });
};
