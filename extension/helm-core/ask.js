// Hands text to the agent panel (panel.js reads it from storage.session).
// Call askClaude() straight from a click or key handler: chrome.sidePanel.open
// only works during the user gesture, so nothing may be awaited before it.
export const ASK_KEY = 'agent:ask'

export function askClaude(text, windowId) {
  chrome.storage.session.set({ [ASK_KEY]: { text: String(text || '').slice(0, 4000), windowId, at: Date.now() } })
  return chrome.sidePanel.open({ windowId })
}

export const isMac = /Mac/.test(navigator.platform)
