// Extension packs offered on Your AI (track 9, O6). Each pack names the
// extensions it installs; setup installs them one at a time with
// installExtension(id), so Chromium shows its own consent for each one.
// Product and extension names aren't translated.

import { s } from "./strings";

export type AIPack = {
    id: string;
    name: string;
    desc: string;
    extensions: { id: string; name: string }[];
};

// Only extensions whose makers support Chromium browsers other than Chrome,
// checked live against the Web Store's update service (2026-12-02):
// - ChatGPT (OpenAI): 1.26.1120, works in Edge, Brave, Opera and Vivaldi.
// Left out: Claude (Anthropic supports Chrome only) and Perplexity's
// companion (its listing no longer serves updates).
export const AI_PACKS: AIPack[] = [
    {
        id: "chatgpt",
        name: "ChatGPT",
        get desc() { return s.ai.packChatgptDesc; },
        extensions: [{ id: "hehggadaopoacecdllhhajmbjkdcmajg", name: "ChatGPT" }],
    },
];
