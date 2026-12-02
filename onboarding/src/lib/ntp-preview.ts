// "Preview new tab" on Pick your look (phase 2, P2): App's frame of the real
// new tab, full-bleed, with the look of the chosen card. Esc, or the button
// on it, returns to the same choices.

import { writable } from "svelte/store";

export const ntpPreview = writable<{ open: boolean; look: unknown }>({ open: false, look: null });

export const openNewTabPreview = (look: unknown) => ntpPreview.set({ open: true, look });
export const closeNewTabPreview = () => ntpPreview.update(p => ({ ...p, open: false }));
