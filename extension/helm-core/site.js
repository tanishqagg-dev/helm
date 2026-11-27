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

// What the new tab field should open: a URL for address-like input, or null
// to search. Spaces always mean a search. Bare words ("helm") search too;
// "helm.dev", "localhost:3000", "10.0.0.1/admin" and http(s) URLs open.
export function addressFor(text) {
  const input = String(text || '').trim()
  if (!input || /\s/.test(input)) return null
  if (/^https?:\/\//i.test(input)) {
    try { return new URL(input).href } catch { return null }
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(input) && !/^[^/:]+:\d+(\/|$)/.test(input)) return null
  const host = input.split(/[/?#]/)[0]
  const local = /^(localhost|\d{1,3}(\.\d{1,3}){3}|\[[0-9a-f:]+\])(:\d{1,5})?$/i
  const domain = /^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}\.?(:\d{1,5})?$/i
  if (local.test(host)) return `http://${input}`
  if (domain.test(host)) {
    try { return new URL(`https://${input}`).href } catch { return null }
  }
  return null
}

export function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, '') } catch { return '' }
}

// Favicons come from the browser's own cache (the `favicon` permission), never the network.
export function faviconFor(url, size = 32) {
  return `${chrome.runtime.getURL('/_favicon/')}?pageUrl=${encodeURIComponent(url)}&size=${size}`
}
