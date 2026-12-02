// A few common !bangs, so the Tricks demo works with no browser help: on an
// older browser, or before Helm services have downloaded the full list. The
// address bar uses Helm services' list (thousands of bangs); when the browser
// can answer (helmResolveBang), its answer wins. Site names aren't translated.

import type { BangResolution } from "./browser/helm-setup";

const BANGS: Record<string, { name: string; host: string }> = {
    yt: { name: "YouTube", host: "www.youtube.com" },
    w: { name: "Wikipedia", host: "en.wikipedia.org" },
    g: { name: "Google", host: "www.google.com" },
    gh: { name: "GitHub", host: "github.com" },
    a: { name: "Amazon", host: "www.amazon.com" },
    m: { name: "Google Maps", host: "www.google.com" },
    r: { name: "Reddit", host: "www.reddit.com" },
    ddg: { name: "DuckDuckGo", host: "duckduckgo.com" },
    i: { name: "Google Images", host: "www.google.com" },
    so: { name: "Stack Overflow", host: "stackoverflow.com" },
};

/**
 * The bang in `text` and the rest of the search, the way the address bar
 * reads it: "!yt cats" or "cats !yt". A bang in the middle needs a space
 * before it. null when there's no bang.
 */
export const parseBang = (text: string): { bang: string; query: string } | null => {
    const words = text.trim().split(/\s+/).filter(Boolean);
    const at = words.findIndex(w => /^!\S+$/.test(w));
    if (at < 0) return null;
    const bang = words[at].toLowerCase();
    const query = words.filter((_, i) => i !== at).join(" ");
    return { bang, query };
};

/** The built-in answer for `text`, or null when it has no bang we know. */
export const resolveBangLocally = (text: string): BangResolution | null => {
    const parsed = parseBang(text);
    if (!parsed) return null;
    const site = BANGS[parsed.bang.slice(1)];
    return site ? { bang: parsed.bang, query: parsed.query, ...site } : null;
};

export const knowsBang = (bang: string) => bang.slice(1).toLowerCase() in BANGS;

/** A bang's site name from the built-in table, for the demo's chips. */
export const bangSite = (bang: string) => BANGS[bang.slice(1).toLowerCase()]?.name ?? "";

/**
 * `text` with its bang swapped for `bang`, keeping the search: "!yt cats"
 * becomes "!w cats". Without a bang, `bang` goes in front.
 */
export const withBang = (text: string, bang: string) => {
    const parsed = parseBang(text);
    const query = parsed ? parsed.query : text.trim();
    return query ? `${bang} ${query}` : bang;
};
