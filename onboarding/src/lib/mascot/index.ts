import type { MascotController, MascotOptions } from "./types";
import { createPlaceholderMascot } from "./placeholder";
import { createRealMascot, playOverboardStory, realMascotUsable } from "./real";

export type * from "./types";

/**
 * The real Paper Boat from brand/mascot-svg (vendored by
 * util/vendor-mascot.mts). If the page's CSP ever blocks the inline styles
 * its art needs, the simpler placeholder boat stands in.
 */
export const createMascot = (
    host: HTMLElement,
    opts?: MascotOptions,
): MascotController => realMascotUsable()
    ? createRealMascot(host, opts)
    : createPlaceholderMascot(host, opts);

/** The Overboard story for the finale, or null when only the placeholder works. */
export const overboardStory = () => (realMascotUsable() ? playOverboardStory : null);
