// Helpers the Helm MCP server calls in this page over CDP (Runtime.evaluate).
// The page does nothing by itself.
globalThis.helm = {
  // Tabs joined with their DevTools target ids, plus windows and groups.
  async state() {
    const [targets, tabs, groups, windows] = await Promise.all([
      chrome.debugger.getTargets(),
      chrome.tabs.query({}),
      chrome.tabGroups.query({}),
      chrome.windows.getAll(),
    ])
    const byTab = new Map(targets.filter(t => t.tabId !== undefined).map(t => [t.tabId, t.id]))
    return {
      tabs: tabs.map(t => ({
        id: t.id, targetId: byTab.get(t.id), windowId: t.windowId, index: t.index, active: t.active,
        pinned: t.pinned, groupId: t.groupId, audible: !!t.audible, muted: !!t.mutedInfo?.muted,
        discarded: t.discarded, incognito: t.incognito, title: t.title, url: t.url || t.pendingUrl, status: t.status,
      })),
      groups: groups.map(g => ({ id: g.id, title: g.title, color: g.color, collapsed: g.collapsed, windowId: g.windowId })),
      windows: windows.map(w => ({ id: w.id, focused: w.focused, incognito: w.incognito, state: w.state, type: w.type, left: w.left, top: w.top, width: w.width, height: w.height })),
    }
  },
  async tabIdFor(targetId) {
    const t = (await chrome.debugger.getTargets()).find(t => t.id === targetId)
    if (!t || t.tabId === undefined) throw new Error('not a tab: ' + targetId)
    return t.tabId
  },
}
