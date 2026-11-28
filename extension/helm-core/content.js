// Routes command-bar requests to the hide and auto-clean modules in this tab.
(() => {
  if (globalThis.helmContentReady) return
  globalThis.helmContentReady = true
  const state = () => ({
    hidden: globalThis.helmHide.count(),
    revealed: globalThis.helmHide.revealed(),
    cleaned: globalThis.helmClean?.count() ?? 0,
    cleanOn: globalThis.helmClean?.enabled() ?? false
  })
  const handlers = {
    state: () => state(),
    pick: () => { globalThis.helmHide.pick() },
    reveal: () => { globalThis.helmHide.toggleReveal() },
    forget: () => globalThis.helmHide.forget(),
    'clean-toggle': () => globalThis.helmClean?.toggle(),
    'clean-undo': () => globalThis.helmClean?.undo()
  }
  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    // Only extension pages (the command bar) talk to this script; sender.tab is unset for them.
    if (sender.id !== chrome.runtime.id || sender.tab || !Object.hasOwn(handlers, message?.type)) return
    Promise.resolve()
      .then(() => handlers[message.type]())
      .then(() => reply({ ok: true, state: state() }), error => reply({ ok: false, error: error.message }))
    return true
  })
})()
