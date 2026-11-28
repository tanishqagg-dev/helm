// Sign-in without showing secrets: the agent asks for a sign-in by site and
// username, the person approves, Helm MCP types the password into the page,
// and the agent only ever sees dots. While a filled password is on the page,
// tools that could read it (evaluate, storage, request bodies, init scripts)
// refuse, and all text output is scrubbed of the value. See LOGINS.md.
//
// Two sources of saved logins:
// - the Helm MCP vault (macOS Keychain), which works today;
// - Helm's own password manager (passwordsPrivate), used when it is enabled.
//   Helium turns it off by policy, so in current Helm builds it is empty.
import { z } from 'zod'
import { tool, tabArg, onTab, lines } from './registry.js'
import { ToolError } from '../util/errors.js'
import { sleep } from '../util/async.js'
import { clickAt, pressCombo } from '../page/input.js'
import { elementPoint, type Resolved } from '../page/locate.js'
import { fillElement } from '../page/input.js'
import { approve, vaultFor, vaultList, vaultRead, vaultAvailable } from '../browser/vault.js'
import type { Tab } from '../browser/tab.js'
import { randomUUID } from 'node:crypto'
import type { Helm } from '../browser/helm.js'

// Finds the login form's fields. Runs in the isolated world.
const FIND_FIELDS = `() => {
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden' };
  const pw = [...document.querySelectorAll('input[type=password]')].filter(vis);
  const p = pw[0] || null;
  const scope = p ? (p.form || p.closest('form') || document) : document;
  const cands = [...scope.querySelectorAll('input')].filter(e => vis(e) && ['text','email','tel',''].includes((e.type||'').toLowerCase()) && !e.readOnly && !e.disabled);
  let u = cands.find(e => /username|email/.test(e.autocomplete || '')) || cands.find(e => /user|email|login|account|identifier/i.test(e.name + ' ' + e.id + ' ' + (e.placeholder||'') + ' ' + (e.getAttribute('aria-label')||'')));
  if (!u && p) { const all = [...document.querySelectorAll('input')]; const i = all.indexOf(p); u = all.slice(0, i).reverse().find(e => cands.includes(e)); }
  return { user: u || null, password: p };
}`

// The field finder and the fill run in a private isolated world with a random
// name, so nothing the agent planted in the shared "helm-mcp" world sees them.
async function privateWorld(t: Tab): Promise<number> {
  const { executionContextId } = await t.session!.send('Page.createIsolatedWorld', { frameId: t.mainFrameId, worldName: 'helm-login-' + randomUUID(), grantUniveralAccess: false })
  return executionContextId
}

async function fieldHandles(t: Tab, ctxId: number) {
  const s = t.session!
  const r = await s.send('Runtime.evaluate', { expression: `(${FIND_FIELDS})()`, contextId: ctxId, returnByValue: false })
  const props = await s.send('Runtime.getProperties', { objectId: r.result.objectId, ownProperties: true })
  const get = (n: string) => props.result.find((p: any) => p.name === n)?.value
  const mk = async (o: any, label: string): Promise<Resolved | null> => {
    if (!o?.objectId) return null
    const { node } = await s.send('DOM.describeNode', { objectId: o.objectId })
    return { session: s, frameId: t.mainFrameId, backendNodeId: node.backendNodeId, objectId: o.objectId, label }
  }
  return { user: await mk(get('user'), 'username field'), password: await mk(get('password'), 'password field') }
}

const valueOf = (t: Tab, r: Resolved) => t.callOn<string>(r.session, r.objectId, 'function() { return this.value }')

async function helmLogins(h: Helm): Promise<{ site: string; username: string }[]> {
  return h.privileged.inPage<any[]>('passwords', `
    const l = await chrome.passwordsPrivate.getSavedPasswordList()
    return l.map(e => ({ site: e.affiliatedDomains?.[0]?.name ?? e.urls?.shown, username: e.username }))`).catch(() => [])
}

async function helmManagerOn(h: Helm): Promise<boolean> {
  const p = await h.privileged.inPage<any>('passwords', 'return await chrome.settingsPrivate.getPref("credentials_enable_service")').catch(() => null)
  return !!p?.value
}

/** Where a password may be typed: https pages, or http on this machine. */
function secureOrigin(url: string): URL | null {
  let u: URL
  try { u = new URL(url) } catch { return null }
  if (u.protocol === 'https:') return u
  if (u.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname)) return u
  return null
}

/** Reasons agent code could be watching this document. */
function tampering(h: Helm, t: Tab): string | null {
  if (t.agentCodeLoaderId && t.agentCodeLoaderId === t.currentLoaderId) return 'you ran JavaScript on this page'
  if ([...h.initScripts.values()].some(sc => sc.scope === 'all' || sc.scope === t.handle)) return 'init scripts are active'
  if ([...h.router.routes.values()].some(r => r.scope === 'all' || r.scope === t.handle)) return 'request routes are active'
  return null
}

tool({
  name: 'logins',
  title: 'Sign in with saved passwords',
  toolset: 'logins',
  description: [
    'Signs in with a saved login without the password ever reaching you.',
    'list shows saved logins (site and username only). fill puts a saved login into the sign-in form on the tab after the person approves; you see the username and dots.',
    'Until the page navigates, evaluate, storage and request-body tools are blocked on that tab; click the sign-in button to finish.',
    'Logins are added by the person, never by you: "helm-mcp logins add <site> <username>" in a terminal.',
  ].join(' '),
  schema: {
    action: z.enum(['list', 'fill', 'status']),
    site: z.string().optional().describe('list: filter by site. fill: defaults to the tab\'s site.'),
    username: z.string().optional().describe('fill: which account, when the site has several.'),
    tab: tabArg,
  },
  async handler(a, ctx) {
    const h = ctx.helm
    if (a.action === 'list') {
      const q = a.site?.toLowerCase()
      const vault = vaultList().filter(e => !q || e.site.includes(q))
      const helm = (await helmLogins(h)).filter(e => !q || String(e.site).toLowerCase().includes(q))
      const out: string[] = []
      if (vault.length) out.push('Helm MCP vault (macOS Keychain):', ...vault.map(e => `- ${e.site}: ${e.username}`))
      if (helm.length) out.push('Helm password manager:', ...helm.map(e => `- ${e.site}: ${e.username || '(no username)'}`))
      if (!out.length) return `No saved logins${q ? ` for ${a.site}` : ''}. Ask the person to run: helm-mcp logins add ${a.site ?? '<site>'} <username>`
      return lines(out, 'Passwords stay in the Keychain. Use logins action=fill on the sign-in page.')
    }
    return onTab(ctx, a.tab, async t => {
      if (a.action === 'status') {
        return t.secretMode ? `${t.handle} holds a password Helm MCP filled. Reading tools stay blocked until the page navigates.` : `${t.handle} holds no filled password.`
      }
      const u = secureOrigin(t.url)
      if (!u) throw new ToolError(`Helm MCP only types saved passwords into https pages (this tab is ${t.url.slice(0, 80)}).`)
      const host = u.hostname
      const why = tampering(h, t)
      if (why) throw new ToolError(`Not filling a password here: ${why}, and that code could capture it.`, 'Remove init scripts and routes (init_scripts, network_routes remove=all), reload the sign-in page, then call logins fill again.')
      const world = await privateWorld(t)
      const f = await fieldHandles(t, world)
      if (!f.password && !f.user) throw new ToolError(`No sign-in form found on ${t.handle} (${t.url}).`, 'Open the site\'s login page first.')
      // Only logins for the page's real host; `site` can narrow, never redirect.
      const candidates = (vaultAvailable() ? vaultFor(host) : []).filter(e => !a.site || e.site.includes(a.site.toLowerCase()))
      const pick = a.username ? candidates.find(e => e.username.toLowerCase() === a.username!.toLowerCase()) : candidates[0]
      if (pick) {
        h.markTab(t, 'needs-you', 90).catch(() => {})
        const approved = await approve(u.origin, pick.username, h.clientName)
        h.markTab(t, 'working').catch(() => {})
        if (!approved) throw new ToolError(`The person did not approve signing in to ${u.origin} as ${pick.username}.`, 'Ask them, or let them sign in themselves.')
        const password = await vaultRead(pick.site, pick.username)
        if (f.user) await fillElement(t, f.user, pick.username)
        if (f.password) {
          h.arm(t, password, f.password.backendNodeId, t.session!.id)
          await t.session!.send('DOM.focus', { backendNodeId: f.password.backendNodeId })
          await t.callOn(t.session!, f.password.objectId, 'function() { this.select && this.select() }')
          await t.session!.send('Input.insertText', { text: password })
          const got = await valueOf(t, f.password)
          if (got !== password) throw new ToolError('The page did not accept the password.', 'The field may be custom; let the person sign in.')
        }
        return lines(
          `Filled the sign-in form on ${host} from the Helm MCP vault: username ${JSON.stringify(pick.username)}${f.password ? `, password ${'•'.repeat(Math.min(password.length, 12))}` : ''}.`,
          f.password ? 'Click the sign-in button to continue. Until the page navigates, reading tools are blocked on this tab.' : 'This page only asks for the username. Continue, then call logins fill again on the password page.',
        )
      }
      if (candidates.length && a.username) throw new ToolError(`No saved login for ${a.username} on ${host}.`, `Saved: ${candidates.map(e => e.username).join(', ')}`)
      // Helm's own password manager, if it is on: let its autofill fill the form.
      if (await helmManagerOn(h)) {
        const target = f.user ?? f.password!
        const pt = await elementPoint(t, target)
        await clickAt(t, pt.x, pt.y)
        await sleep(350)
        await pressCombo(t, 'ArrowDown'); await sleep(60); await pressCombo(t, 'Enter')
        await sleep(400)
        const pwField = f.password ?? (await fieldHandles(t, world)).password
        const pw = pwField ? await valueOf(t, pwField) : ''
        if (pw) {
          h.arm(t, pw, pwField!.backendNodeId, t.session!.id)
          const user = f.user ? await valueOf(t, f.user) : ''
          return `Helm's password manager filled ${host}: username ${JSON.stringify(user)}, password ${'•'.repeat(Math.min(pw.length, 12))}. Click the sign-in button to continue.`
        }
        await pressCombo(t, 'Escape')
      }
      throw new ToolError(`No saved login for ${host}.`, `Ask the person to add one in a terminal: helm-mcp logins add ${host} <username>. (Helm's built-in password manager is ${await helmManagerOn(h) ? 'on but had nothing for this site' : 'off in this build'}.)`)
    })
  },
})
