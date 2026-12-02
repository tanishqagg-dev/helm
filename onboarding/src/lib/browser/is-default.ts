import { readonly, writable } from "svelte/store";
import * as cr from "../cr";

const _defaultBrowser = writable(false);
// Every browser-default-state-changed event, even when nothing changed, so a
// "Keep" in macOS's prompt still reads as an answer.
const _defaultBrowserAnswers = writable(0);
// Whether the system lets Helm become the default. Unknown (true) until the
// browser answers.
const _canBeDefault = writable(true);

export let canBeDefaultBrowser = true;

const browser = cr.DefaultBrowserBrowserProxyImpl.getInstance();

export const setup = () => {
    browser.requestDefaultBrowserState().then(
        state => {
            canBeDefaultBrowser =
                state.canBeDefault
                && !state.isDisabledByPolicy
                && !state.isUnknownError;
            _canBeDefault.set(canBeDefaultBrowser);
            _defaultBrowser.set(state.isDefault);
        }
    );

    cr.addWebUiListener(
        'browser-default-state-changed',
        (state: cr.DefaultBrowserInfo) => {
            _defaultBrowser.set(state.isDefault);
            _defaultBrowserAnswers.update(n => n + 1);
        }
    );
}

export const askToBeDefault = (/* 🥺👉👈 */) => {
    browser.setAsDefaultBrowser(/*pin=*/false);
}

/** Asks the browser again, after macOS's prompt has closed. */
export const recheckDefault = async (): Promise<boolean> => {
    const state = await browser.requestDefaultBrowserState();
    _defaultBrowser.set(state.isDefault);
    _defaultBrowserAnswers.update(n => n + 1);
    return state.isDefault;
}

export const isDefaultBrowser = readonly(_defaultBrowser);
export const canBeDefault = readonly(_canBeDefault);
export const defaultBrowserAnswers = readonly(_defaultBrowserAnswers);
