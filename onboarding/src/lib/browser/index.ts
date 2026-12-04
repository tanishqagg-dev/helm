import { get } from "svelte/store";
import { platform } from "../platform";
import { getBoolean } from "../strings";
import { ntpSettings } from "./prefs";

export * from "./prefs";
export * from "./profile";
export * from "./importer";
export * from "./extensions";
export * from "./search-engines";
export * from "./helm-setup";

export { setup } from "./setup";

/**
 * The new tab look Pick your look chose (helm.ntp.settings), for the new tab
 * page's URL. On first run the page hasn't saved it yet, and the framed
 * preview can't read prefs at all (CONTRACT.md, "Cast off").
 */
const encodeLook = (look: unknown) => encodeURIComponent(JSON.stringify(look ?? {}));
const newTabLook = () => encodeLook(get(ntpSettings));

/**
 * The real new tab's first frame, inert: Pick your look's preview and
 * thumbnails, and Cast off's backdrop. `look` overrides the chosen one.
 */
// chrome://newtab is rewritten to the new tab page's own host only for a
// tab's top-level navigation; in a frame it's an error page.
// `engine` is the default search engine's name: the framed page can't ask
// the browser, so without it the preview's box would always say Google
// (launch review round 2, finding 2). A new engine is a new URL, so the
// frame reloads with it.
export const newTabPreviewUrl = (look?: unknown, engine = "") => {
    const s = look === undefined ? newTabLook() : encodeLook(look);
    const e = engine ? `&engine=${encodeURIComponent(engine)}` : "";
    // Dev only (?ntp): chrome:// can't load outside the browser.
    if (import.meta.env.DEV) return `/src/lib/dev/ntp-mock.html#preview&s=${s}${e}`;
    return `chrome://new-tab-page/#preview&s=${s}${e}`;
};

/**
 * The new tab page, told that it's taking over from setup, so it skips its
 * own entrance and draws the look setup chose.
 */
export const newTabFromSetup = () => `chrome://newtab/#from=setup&s=${newTabLook()}`;

export const openNewTab = (fromSetup = false) => {
    const url = platform.is.android ? "chrome-native://newtab/"
              : fromSetup ? newTabFromSetup()
              : "chrome://newtab";
    window.open(url, "_self");
}

/**
 * End setup. A browser that opened setup without its chrome (immersive first
 * run) advertises `helmImmersiveSetup` and handles `finishOnboarding`: it
 * loads the new tab and animates the sidebar and toolbar in around it.
 * Everyone else just navigates. Never send the message unadvertised: an
 * unregistered chrome.send can crash the page.
 */
export const finishOnboarding = () => {
    if (!platform.is.android && getBoolean("helmImmersiveSetup")) {
        chrome.send("finishOnboarding", [newTabFromSetup()]);
    } else {
        openNewTab(true);
    }
}
