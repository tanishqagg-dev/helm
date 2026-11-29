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
import { clickAt, clickElement, pressCombo } from '../page/input.js'
import { observe, settle } from '../page/observe.js'
import { waitForPerson } from './more.js'
import { elementPoint, type Resolved } from '../page/locate.js'
import { fillElement } from '../page/input.js'
import { approve, vaultFor, vaultList, vaultRead, vaultTotp, vaultAvailable } from '../browser/vault.js'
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

// Detects a second sign-in step: a code field, or wording like "Verify it's you".
const CHALLENGE = `() => {
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden' };
  const otp = [...document.querySelectorAll('input')].find(e => vis(e) && !['password', 'email', 'hidden', 'checkbox', 'radio', 'submit', 'button'].includes((e.type || '').toLowerCase()) && (e.autocomplete === 'one-time-code' || /otp|totp|2fa|mfa|verification|one.?time|code|pin/i.test(e.name + ' ' + e.id + ' ' + (e.getAttribute('aria-label') || '') + ' ' + (e.placeholder || ''))));
  const text = (document.body ? document.body.innerText : '').slice(0, 6000).toLowerCase();
  // Phrases a second step actually uses; bare words like "2FA" also appear on
  // pages that are already signed in.
  const m = /(2-step verification|two-step verification|verification code|security code|enter the code|enter code|code from your authenticator|authenticator app|verify it.?s you|confirm it.?s you|check your phone|tap yes|use your security key|insert your security key|use your passkey|sign in with (a|your) passkey|one-time code|approve (the |this )?sign.?in)/.exec(text);
  if (!otp && !m) return null;
  return { otp: otp || null, words: m ? m[0] : 'verification code' };
}`

async function challenge(t: Tab): Promise<{ words: string; otp: Resolved | null } | null> {
  const s = t.session!
  const ctxId = await privateWorld(t).catch(() => undefined)
  if (ctxId === undefined) return null
  const r = await s.send('Runtime.evaluate', { expression: `(${CHALLENGE})()`, contextId: ctxId, returnByValue: false }).catch(() => null)
  if (!r?.result?.objectId) return null
  const props = await s.send('Runtime.getProperties', { objectId: r.result.objectId, ownProperties: true })
  const get = (n: string) => props.result.find((p: any) => p.name === n)?.value
  const words = String(get('words')?.value ?? 'verification code')
  const o = get('otp')
  let otp: Resolved | null = null
  if (o?.objectId) {
    const { node } = await s.send('DOM.describeNode', { objectId: o.objectId })
    otp = { session: s, frameId: t.mainFrameId, backendNodeId: node.backendNodeId, objectId: o.objectId, label: 'code field' }
  }
  return { words, otp }
}

/** Presses the form's Next / Sign in button (or Enter in the field). */
async function goNext(t: Tab, field: Resolved) {
  const btn = await t.session!.send('Runtime.callFunctionOn', { objectId: field.objectId, returnByValue: false, functionDeclaration: `function() {
    const vis = e => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden' && !e.disabled };
    const scope = this.form || this.closest('form') || document;
    const all = [...scope.querySelectorAll('button, input[type=submit], [role=button]')].filter(vis);
    const words = /^(next|continue|sign ?in|log ?in|submit|verify|weiter|suivant|siguiente|avanti|próximo|下一步|次へ)$/i;
    return all.find(b => words.test((b.innerText || b.value || b.getAttribute('aria-label') || '').trim())) || all.find(b => b.type === 'submit') || null;
  }` }).catch(() => null)
  if (btn?.result?.objectId) {
    const { node } = await t.session!.send('DOM.describeNode', { objectId: btn.result.objectId })
    await clickElement(t, { session: t.session!, frameId: t.mainFrameId, backendNodeId: node.backendNodeId, objectId: btn.result.objectId, label: 'Next button' })
  } else {
    await t.session!.send('DOM.focus', { backendNodeId: field.backendNodeId }).catch(() => {})
    await pressCombo(t, 'Enter')
  }
}

/** Waits for the next page (or the same page's next step) after a submit. */
async function settleAfterSubmit(t: Tab, epoch: number) {
  const end = Date.now() + 15_000
  while (Date.now() < end && t.epoch === epoch) {
    if (await challenge(t)) break
    await sleep(300)
  }
  if (t.epoch !== epoch) await t.waitForLoad('load', 15_000, true).catch(() => {})
  await settle(t, 1500)
}

/** After the username step, waits for a password field (or a passkey/code step). */
async function waitForPasswordField(t: Tab, timeoutMs: number) {
  const end = Date.now() + timeoutMs
  for (;;) {
    await sleep(300)
    if (t.epoch !== undefined) await t.waitForLoad('load', 5000).catch(() => {})
    const world = await privateWorld(t).catch(() => undefined)
    if (world !== undefined) {
      const f = await fieldHandles(t, world).catch(() => null)
      if (f?.password) return f
      if (await challenge(t)) return f ?? { user: null, password: null }
    }
    if (Date.now() > end) return { user: null, password: null }
  }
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
    submit: z.boolean().optional().describe('fill: also sign in (press Next / Sign in), then type a saved 2FA code or hand the second step to the person.'),
    handoff: z.boolean().optional().describe('fill: hand phone taps, passkeys and codes Helm doesn\'t have to the person (default true).'),
    handoffTimeout: z.number().int().positive().max(1_800_000).optional().describe('fill: how long to wait for the person (ms, default 300000).'),
    tab: tabArg,
  },
  async handler(a, ctx) {
    const h = ctx.helm
    if (a.action === 'list') {
      const q = a.site?.toLowerCase()
      const vault = vaultList().filter(e => !q || e.site.includes(q))
      const helm = (await helmLogins(h)).filter(e => !q || String(e.site).toLowerCase().includes(q))
      const out: string[] = []
      if (vault.length) out.push('Helm MCP vault (macOS Keychain):', ...vault.map(e => `- ${e.site}: ${e.username}${e.totp ? ' (2FA codes saved)' : ''}`))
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
        const done: string[] = []
        let fields = f
        // Two-step sign-ins (Google, Microsoft, Apple): the username page
        // comes first. Type it, go on, and wait for the password page.
        if (fields.user && !fields.password) {
          await fillElement(t, fields.user, pick.username)
          done.push(`username ${JSON.stringify(pick.username)}`)
          await goNext(t, fields.user)
          fields = await waitForPasswordField(t, 20_000)
        } else if (fields.user) {
          await fillElement(t, fields.user, pick.username)
          done.push(`username ${JSON.stringify(pick.username)}`)
        }
        if (!fields.password) {
          const ch = await challenge(t)
          if (ch && a.handoff !== false) {
            const r = await waitForPerson(h, t, `Finish signing in to ${host} (${ch.words}). Helm continues when you're done.`, { until: async () => !(await challenge(t)), timeoutMs: a.handoffTimeout ?? 300_000 })
            done.push(r ? `you finished the "${ch.words}" step` : `the "${ch.words}" step timed out`)
          }
          return lines(`Signed-in steps on ${host}: ${done.join(', ') || 'none'}.`, 'The site did not show a password field (it may use a passkey or a code instead).', await observe(t, 'snapshot', true))
        }
        h.arm(t, password, fields.password.backendNodeId, t.session!.id)
        await t.session!.send('DOM.focus', { backendNodeId: fields.password.backendNodeId })
        await t.callOn(t.session!, fields.password.objectId, 'function() { this.select && this.select() }')
        await t.session!.send('Input.insertText', { text: password })
        const got = await valueOf(t, fields.password)
        if (got !== password) throw new ToolError('The page did not accept the password.', 'The field may be custom; let the person sign in.')
        done.push(`password ${'•'.repeat(Math.min(password.length, 12))}`)
        if (!a.submit) {
          return lines(
            `Filled the sign-in form on ${host} from the Helm MCP vault: ${done.join(', ')}.`,
            'Click the sign-in button to continue (or call logins fill with submit: true next time). Until the page navigates, reading tools are blocked on this tab.',
          )
        }
        // Submit, then handle a second step: a 2FA code from the vault, or the person.
        const epoch = t.epoch
        await goNext(t, fields.password)
        await settleAfterSubmit(t, epoch)
        for (let round = 0; round < 3; round++) {
          const ch = await challenge(t)
          if (!ch) break
          if (ch.otp) {
            const code = await vaultTotp(pick.site, pick.username)
            if (code) {
              h.rememberSecret(code)
              await fillElement(t, ch.otp, code)
              const e2 = t.epoch
              await goNext(t, ch.otp)
              await settleAfterSubmit(t, e2)
              done.push('2FA code from the vault')
              continue
            }
          }
          if (a.handoff === false) { done.push(`the site asks for "${ch.words}"; call handoff`); break }
          const r = await waitForPerson(h, t, `Finish signing in to ${host} (${ch.words}). Helm continues when you're done.`, { until: async () => !(await challenge(t)), timeoutMs: a.handoffTimeout ?? 300_000 })
          done.push(r ? `you finished the "${ch.words}" step` : `the "${ch.words}" step timed out`)
          break
        }
        return lines(`Signed in to ${host} from the Helm MCP vault: ${done.join(', ')}.`, await observe(t, 'snapshot', true))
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
