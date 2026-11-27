// Command bar registry for the Helm group. (The Ask row and the Tabs group are
// built in popup.js from the query and chrome.tabs.)
//
// A provider is a function (context) => Action[]. An action is:
//   { id, group, title, aliases, icon, hint?, keys?, disabled?: reason, run(context) }
// run() may return { keepOpen: true, message } to stay open; otherwise the bar
// closes. run() is called straight from the key or click handler, so APIs that
// need the user gesture (chrome.sidePanel.open) must be called before any await.
//
// context = { tab, access, state, approvals, page(type), worker(message) }
//   access:    siteAccess(tab.url) from site.js
//   state:     { hidden, revealed, cleaned, cleanOn } from the page, or null
//   approvals: how many "Always" sign-in approvals the agent panel has stored
import { isMac } from './ask.js'

const providers = []

export function registerProvider(provider) {
  providers.push(provider)
}

export function collectActions(context) {
  return providers.flatMap(provider => provider(context) || [])
}

const unavailable = ({ access, state }) =>
  !access.ok ? access.reason : !state ? 'Reload the page to use this.' : null

registerProvider(context => [{
  id: 'screenshot',
  group: 'Capture',
  title: 'Screenshot full page',
  icon: 'camera',
  aliases: ['ss', 'shot', 'screenshot', 'capture', 'png', 'image', 'copy', 'save'],
  hint: 'Copy and save',
  disabled: context.access.ok ? null : context.access.reason,
  async run({ worker, tab }) {
    const response = await worker({ type: 'screenshot', tabId: tab.id })
    if (!response?.ok) throw new Error(response?.error || 'Helm Core did not respond.')
  }
}])

registerProvider(context => {
  const blocked = unavailable(context)
  const state = context.state || { hidden: 0, revealed: false, cleaned: 0, cleanOn: true }
  const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`
  return [{
    id: 'pick',
    group: 'Focus',
    title: 'Hide an item',
    icon: 'eye-off',
    aliases: ['pick', 'hide', 'focus', 'distraction', 'remove', 'block', 'zap'],
    hint: 'Pick on the page',
    disabled: blocked,
    run: ({ page }) => page('pick')
  }, {
    id: 'reveal',
    group: 'Focus',
    title: state.revealed ? 'Hide items again on this site' : 'Show hidden items on this site',
    icon: 'scan',
    aliases: ['show', 'unhide', 'reveal', 'hidden', 'focus'],
    hint: state.hidden ? plural(state.hidden, 'item') : 'None hidden',
    disabled: blocked || (state.hidden ? null : 'Nothing is hidden on this site.'),
    run: ({ page }) => page('reveal')
  }, {
    id: 'forget',
    group: 'Focus',
    title: 'Forget hidden items on this site',
    icon: 'x',
    aliases: ['reset', 'clear', 'forget', 'unhide'],
    hint: state.hidden ? plural(state.hidden, 'rule') : '',
    disabled: blocked || (state.hidden ? null : 'Nothing is hidden on this site.'),
    run: ({ page }) => page('forget')
  }, {
    id: 'clean-toggle',
    group: 'Focus',
    title: `Auto-clean on this site: ${state.cleanOn ? 'on' : 'off'}`,
    icon: 'wand-sparkles',
    aliases: ['clean', 'auto', 'cookie', 'banner', 'popup', 'consent', 'focus', 'toggle'],
    hint: state.cleanOn ? 'Turn off' : 'Turn on',
    disabled: blocked,
    run: ({ page }) => page('clean-toggle')
  }, {
    id: 'clean-undo',
    group: 'Focus',
    title: 'Undo auto-clean on this site',
    icon: 'rotate-cw',
    aliases: ['clean', 'undo', 'restore', 'cookie', 'banner'],
    hint: state.cleaned ? plural(state.cleaned, 'item') : 'Nothing cleaned',
    disabled: blocked || (state.cleaned ? null : 'Nothing was auto-cleaned on this page.'),
    run: ({ page }) => page('clean-undo')
  }]
})

// The agent panel works on every page, browser pages included.
registerProvider(context => {
  const actions = [{
    id: 'agent',
    group: 'Agent',
    title: 'Agent panel',
    icon: 'sparkles',
    aliases: ['agent', 'ai', 'claude', 'codex', 't3', 'hitch', 'panel'],
    keys: isMac ? ['⌘', 'J'] : ['Ctrl', 'J'],
    run: ({ tab }) => chrome.sidePanel.open({ windowId: tab.windowId })
  }]
  if (context.approvals) {
    actions.push({
      id: 'agent-forget',
      group: 'Agent',
      title: 'Forget "Always" sign-in approvals',
      icon: 'x',
      aliases: ['forget', 'always', 'approvals', 'password', 'permission', 'agent', 'revoke'],
      hint: `${context.approvals} ${context.approvals === 1 ? 'site' : 'sites'}`,
      run: () => chrome.storage.local.remove('agent:always')
    })
  }
  return actions
})
