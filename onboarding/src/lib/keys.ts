// The keyboard path through setup (phase 2, P6, Astra's rule):
// - Return activates the focused control. With no control focused, Return is
//   Next (Set up Helm on Welcome, Cast off on Cast off). The bang demo's
//   field keeps its own Return.
// - ⌘[ is Back.
// - Escape offers "Skip to Cast off" in the footer; Return confirms it and
//   Escape again cancels.

import { get, writable } from "svelte/store";
import type { Page } from "./onboarding-flow";

type StepKeys = { next?: () => void; back?: () => void };

const steps = new Map<Page, StepKeys>();
let fallback: StepKeys = {};

/** A step with its own buttons (Welcome, Cast off) says what Next and Back do. */
export const stepKeys = (page: Page, keys: StepKeys) => {
    steps.set(page, keys);
    return () => {
        if (steps.get(page) === keys) steps.delete(page);
    };
};

/** The footer's Next and Back, for every other step. */
export const footerKeys = (keys: StepKeys) => {
    fallback = keys;
};

export const keysFor = (page: Page): StepKeys => steps.get(page) ?? fallback;

/** The footer is asking "Skip to Cast off?". */
export const skipPrompt = writable(false);

const CONTROL = [
    "button", "a[href]", "input", "select", "textarea", "summary", "iframe",
    "[role=button]", "[role=radio]", "[role=switch]", "[role=checkbox]",
    "[role=link]", "[role=tab]", "[role=menuitem]", "[contenteditable]",
].join(",");

const TEXT_ENTRY = "textarea, [contenteditable], input:not([type]), input[type=text], input[type=search], input[type=email], input[type=url], input[type=number], input[type=password]";

export type KeyAction = "next" | "back" | "skip" | "cancel-skip" | "toggle" | null;

/** What a key press means here, or null to leave it alone. */
export const keyAction = (e: KeyboardEvent, page: Page): KeyAction => {
    if (e.defaultPrevented || e.isComposing) return null;
    const target = e.target instanceof Element ? e.target : null;

    if (e.key === "Escape") {
        if (get(skipPrompt)) return "cancel-skip";
        return page === "Welcome" || page === "Finish" ? null : "skip";
    }
    if (e.key === "[" && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) {
        return "back";
    }
    if (e.key !== "Enter" || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) {
        return null;
    }
    if (target?.closest(TEXT_ENTRY)) return null;
    // Checkboxes and radios don't answer Return on their own.
    if (target?.matches("input[type=checkbox], input[type=radio]")) return "toggle";
    if (target?.closest(CONTROL)) return null;
    return "next";
};
