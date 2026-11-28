import { platform } from "../platform";
import { get } from "svelte/store";
import { getBoolean } from "../strings";
import { helmPrefs } from "./prefs";

export * from "./prefs";
export * from "./profile";
export * from "./importer";
export * from "./extensions";
export * from "./is-default";
export * from "./search-engines";

export { setup } from "./setup";

/**
 * The new tab page, told that it's taking over from setup, so it skips its
 * own entrance for what setup already drew. It can't read browser prefs, so
 * the URL also says when the user turned the glow off (see CONTRACT.md).
 */
export const newTabFromSetup = () =>
    "chrome://newtab/#from=setup&theme=dark"
    + (get(helmPrefs)["helm.look.ntp_glow"] ? "" : "&glow=off");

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
