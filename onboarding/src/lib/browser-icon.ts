import { browserIcons } from "./nonfree-icons";

// Importer browser names -> icon files in nonfree-icons/browsers.
const ICONS: Record<string, string> = {
    Arc: "arc",
    Brave: "brave",
    Chromium: "chromium",
    Dia: "dia",
    Helium: "helium",
    Opera: "opera",
    Safari: "safari",
    Vivaldi: "vivaldi",
    Yandex: "yandex",
    Zen: "zen",
    "Google Chrome": "chrome",
    "Google Chrome Beta": "chrome_beta",
    "Google Chrome Canary": "chrome_canary",
    "Google Chrome Dev": "chrome_dev",
    "Microsoft Edge": "edge",
    "Mozilla Firefox": "firefox",
    "NAVER Whale": "whale",
    "Perplexity Comet": "comet",
};

export const browserIcon = (name: string): string | undefined => {
    const key = ICONS[name];
    return key ? browserIcons[key] : undefined;
};
