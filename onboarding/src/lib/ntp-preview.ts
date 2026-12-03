// "Preview new tab" on Pick your look (phase 2, P2): App's frame of the real
// new tab, full-bleed, with the look chosen on the step. Esc, or the button
// on it, returns to the same choices.

import { writable } from "svelte/store";

export const ntpPreview = writable(false);

export const openNewTabPreview = () => ntpPreview.set(true);
export const closeNewTabPreview = () => ntpPreview.set(false);
