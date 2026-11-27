// Which pages Helm Core may act on. Shared by the worker and the command bar.
const STORE_HOSTS = new Set(['chromewebstore.google.com', 'microsoftedge.microsoft.com'])

export function siteAccess(url) {
  // Extensions only see the URL of pages they may act on, so a tab without one
  // is a browser page (helium://, chrome://) or another extension's page.
  if (!url) return { ok: false, reason: "Helm Core can't act on browser pages." }
  let parsed
  try {
    parsed = new URL(url)
  } catch {
    return { ok: false, reason: "Helm Core can't act on this page." }
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, reason: "Helm Core can't act on browser pages." }
  }
  if (STORE_HOSTS.has(parsed.hostname)
    || (parsed.hostname === 'chrome.google.com' && parsed.pathname.startsWith('/webstore'))) {
    return { ok: false, reason: 'The browser blocks extensions on the Web Store.' }
  }
  return { ok: true, origin: parsed.origin, host: parsed.hostname }
}
