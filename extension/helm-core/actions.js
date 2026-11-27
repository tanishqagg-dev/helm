// Command bar registry.
//
// A provider is a function (context) => Action[]. An action is:
//   { id, group, title, aliases, hint?, disabled?: reason, run(context) }
// run() may return { keepOpen: true, message } to stay open; otherwise the bar
// closes. Tab, folder and split-view actions can be added later with another
// registerProvider() call; nothing else here needs to change.
//
// context = { tab, access, state, page(type), worker(message) }
//   access: siteAccess(tab.url) from site.js
//   state:  { hidden, revealed, cleaned, cleanOn } from the page, or null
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
    aliases: ['pick', 'hide', 'focus', 'distraction', 'remove', 'block', 'zap'],
    hint: 'Pick on the page',
    disabled: blocked,
    run: ({ page }) => page('pick')
  }, {
    id: 'reveal',
    group: 'Focus',
    title: state.revealed ? 'Hide items again on this site' : 'Show hidden items on this site',
    aliases: ['show', 'unhide', 'reveal', 'hidden', 'focus'],
    hint: state.hidden ? plural(state.hidden, 'item') : 'None hidden',
    disabled: blocked || (state.hidden ? null : 'Nothing is hidden on this site.'),
    run: ({ page }) => page('reveal')
  }, {
    id: 'forget',
    group: 'Focus',
    title: 'Forget hidden items on this site',
    aliases: ['reset', 'clear', 'forget', 'unhide'],
    hint: state.hidden ? plural(state.hidden, 'rule') : '',
    disabled: blocked || (state.hidden ? null : 'Nothing is hidden on this site.'),
    run: ({ page }) => page('forget')
  }, {
    id: 'clean-toggle',
    group: 'Focus',
    title: `Auto-clean on this site: ${state.cleanOn ? 'on' : 'off'}`,
    aliases: ['clean', 'auto', 'cookie', 'banner', 'popup', 'consent', 'focus', 'toggle'],
    hint: state.cleanOn ? 'Turn off' : 'Turn on',
    disabled: blocked,
    run: ({ page }) => page('clean-toggle')
  }, {
    id: 'clean-undo',
    group: 'Focus',
    title: 'Undo auto-clean on this site',
    aliases: ['clean', 'undo', 'restore', 'cookie', 'banner'],
    hint: state.cleaned ? plural(state.cleaned, 'item') : 'Nothing cleaned',
    disabled: blocked || (state.cleaned ? null : 'Nothing was auto-cleaned on this page.'),
    run: ({ page }) => page('clean-undo')
  }]
})
