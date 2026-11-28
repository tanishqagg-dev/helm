// Plain-words element matching: "the sign in button", "email field",
// "Add to cart". Lets the agent act without taking a snapshot first, and
// ranks find results. No model involved: role words become a role hint, the
// rest is matched against accessible names, values and nearby text, with a
// few synonyms.
import type { SNode } from './snapshot.js'

const ROLE_WORDS: Record<string, string[]> = {
  button: ['button', 'ToggleButton', 'PopUpButton', 'DisclosureTriangle'],
  btn: ['button'],
  link: ['link'],
  links: ['link'],
  field: ['textbox', 'searchbox', 'combobox', 'spinbutton', 'textField'],
  box: ['textbox', 'searchbox', 'combobox', 'checkbox'],
  input: ['textbox', 'searchbox', 'combobox', 'spinbutton', 'textField', 'checkbox', 'radio'],
  textbox: ['textbox', 'searchbox'],
  textarea: ['textbox'],
  searchbox: ['searchbox', 'textbox', 'combobox'],
  checkbox: ['checkbox'],
  tickbox: ['checkbox'],
  radio: ['radio'],
  option: ['option', 'radio', 'MenuListOption'],
  dropdown: ['combobox', 'listbox', 'PopUpButton', 'button'],
  select: ['combobox', 'listbox'],
  menu: ['menu', 'menubar', 'button', 'combobox'],
  menuitem: ['menuitem', 'menuitemcheckbox', 'menuitemradio'],
  tab: ['tab'],
  switch: ['switch', 'checkbox'],
  toggle: ['switch', 'checkbox', 'ToggleButton', 'button'],
  slider: ['slider'],
  image: ['img', 'image'],
  img: ['img', 'image'],
  picture: ['img', 'image'],
  icon: ['img', 'image', 'button', 'link'],
  heading: ['heading'],
  title: ['heading'],
  header: ['heading', 'banner'],
  dialog: ['dialog', 'alertdialog'],
  modal: ['dialog', 'alertdialog'],
  row: ['row'],
  cell: ['cell', 'gridcell'],
  frame: ['Iframe'],
  iframe: ['Iframe'],
}

const STOP = new Set(['the', 'a', 'an', 'on', 'in', 'at', 'to', 'of', 'for', 'with', 'that', 'this', 'which', 'says', 'say', 'saying', 'labeled', 'labelled', 'named', 'called', 'my', 'your', 'page', 'element', 'thing', 'please', 'click', 'press', 'tap', 'open'])

// Words that mean the same on most sites.
const SYNONYMS: string[][] = [
  ['login', 'log in', 'sign in', 'signin', 'log on', 'logon'],
  ['logout', 'log out', 'sign out', 'signout'],
  ['signup', 'sign up', 'register', 'create account', 'join'],
  ['cart', 'basket', 'bag', 'trolley'],
  ['search', 'find', 'look up', 'query'],
  ['submit', 'send', 'go', 'ok', 'done', 'confirm', 'apply', 'save'],
  ['next', 'continue', 'proceed', 'forward'],
  ['back', 'previous', 'prev', 'return'],
  ['close', 'dismiss', 'x', '×', '✕', 'cancel'],
  ['accept', 'agree', 'allow', 'accept all', 'i agree', 'got it'],
  ['reject', 'decline', 'deny', 'reject all', 'refuse'],
  ['email', 'e-mail', 'mail', 'email address'],
  ['password', 'pass', 'pwd', 'passcode'],
  ['username', 'user name', 'user', 'login name', 'user id'],
  ['phone', 'telephone', 'mobile', 'tel'],
  ['delete', 'remove', 'trash', 'discard'],
  ['edit', 'change', 'modify', 'update'],
  ['add', 'new', 'create', 'plus', '+'],
  ['buy', 'purchase', 'checkout', 'check out', 'order', 'pay'],
  ['download', 'save as', 'export'],
  ['upload', 'attach', 'choose file', 'browse'],
  ['settings', 'preferences', 'options', 'config'],
  ['profile', 'account', 'my account', 'avatar'],
  ['home', 'homepage', 'start'],
  ['menu', 'hamburger', 'navigation', 'nav', 'more'],
  ['play', 'start', 'resume'],
  ['first name', 'given name', 'forename'],
  ['last name', 'surname', 'family name'],
]

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}+×✕]+/gu, ' ').trim()
const stem = (w: string) => w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w

export interface Parsed { text: string; tokens: string[]; roles: Set<string> | null; ordinal?: number }

const ORDINALS: Record<string, number> = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, last: -1, '1st': 1, '2nd': 2, '3rd': 3, '4th': 4, '5th': 5 }

/** Splits "the second Delete button" into text "delete", role hint button, ordinal 2. */
export function parseQuery(q: string): Parsed {
  let words = norm(q).split(' ').filter(Boolean)
  let roles: Set<string> | null = null
  let ordinal: number | undefined
  const quoted = /["“']([^"”']+)["”']/.exec(q)?.[1]
  const kept: string[] = []
  for (const w of words) {
    if (ORDINALS[w] !== undefined && ordinal === undefined) { ordinal = ORDINALS[w]; continue }
    const r = ROLE_WORDS[w]
    if (r && (words.length > 1 || quoted)) { roles = new Set([...(roles ?? []), ...r]); continue }
    if (STOP.has(w) && words.length > 1) continue
    kept.push(w)
  }
  if (!kept.length) kept.push(...words) // the whole phrase was role words, e.g. "search"
  const text = quoted ? norm(quoted) : kept.join(' ')
  return { text, tokens: text.split(' ').filter(Boolean), roles, ordinal }
}

function variants(text: string): string[] {
  const out = new Set([text])
  for (const group of SYNONYMS) {
    for (const g of group) {
      if (text === g || ` ${text} `.includes(` ${g} `)) for (const alt of group) out.add(` ${text} `.replace(` ${g} `, ` ${alt} `).trim())
    }
  }
  return [...out]
}

const INTERACTIVE = new Set(['button', 'link', 'textbox', 'searchbox', 'combobox', 'listbox', 'option', 'checkbox', 'radio', 'switch', 'slider', 'spinbutton', 'tab', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'treeitem', 'ToggleButton', 'PopUpButton', 'textField', 'DisclosureTriangle', 'MenuListOption', 'gridcell'])

export interface Scored { node: SNode; score: number; path: string[] }

function textOf(n: SNode, depth = 0): string {
  if (n.role === 'StaticText') return n.text ?? ''
  if (depth > 3) return ''
  return n.children.map(c => textOf(c, depth + 1)).join(' ')
}

function scoreName(name: string, alts: string[], tokens: string[]): number {
  if (!name) return 0
  let best = 0
  for (const v of alts) {
    if (name === v) return 100
    if (name.startsWith(v + ' ') || name.endsWith(' ' + v)) best = Math.max(best, 85)
    else if (name.includes(v)) best = Math.max(best, v.length >= 3 ? 72 : 40)
  }
  // Token coverage (with light stemming), for "add rope cart" vs "Add to cart: Rope".
  const nameToks = new Set(name.split(' ').map(stem))
  const hits = tokens.filter(t => nameToks.has(stem(t)) || [...nameToks].some(n => n.length > 3 && stem(t).length > 3 && (n.startsWith(stem(t)) || stem(t).startsWith(n)))).length
  if (hits) best = Math.max(best, 30 + 40 * (hits / tokens.length) - (nameToks.size > tokens.length * 3 ? 10 : 0))
  return best
}

/** Ranks every element in the tree against the query. */
export function rank(root: SNode, query: string, opts: { role?: string; limit?: number } = {}): Scored[] {
  const p = parseQuery(query)
  const alts = variants(p.text)
  const roleFilter = opts.role ? new Set([opts.role, ...(ROLE_WORDS[opts.role.toLowerCase()] ?? [])]) : null
  const out: Scored[] = []
  const walk = (n: SNode, path: string[]) => {
    if (n.role !== 'StaticText' && n.backendNodeId !== undefined && n.role !== 'RootWebArea') {
      const name = norm(n.name)
      const value = norm(n.value ?? '')
      const inner = n.children.length < 8 ? norm(textOf(n)) : ''
      let s = Math.max(scoreName(name, alts, p.tokens), scoreName(value, alts, p.tokens) - 10, scoreName(inner, alts, p.tokens) - 8)
      if (s > 0) {
        const interactive = INTERACTIVE.has(n.role) || n.clickable
        if (p.roles) s += p.roles.has(n.role) || (n.clickable && p.roles.has('button')) ? 25 : -35
        if (roleFilter && !roleFilter.has(n.role) && !(opts.role === 'clickable' && n.clickable)) s = 0
        if (interactive) s += 8
        if (n.props.includes('disabled')) s -= 15
        s -= Math.min(10, name.length / 40)
        if (s >= 35) out.push({ node: n, score: Math.round(s), path })
      }
    }
    const here = (n.role === 'heading' || n.role === 'dialog' || n.role === 'navigation' || n.role === 'main' || n.role === 'form' || n.role === 'Iframe') && n.name ? [...path, `${n.role} "${n.name.slice(0, 40)}"`] : path
    for (const c of n.children) walk(c, here)
  }
  walk(root, [])
  // Keep the most specific of nested matches (a button, not the list item holding it).
  const nested = (a: SNode, b: SNode): boolean => a.children.some(c => c === b || nested(c, b))
  const kept = out.filter(m => !out.some(o => o !== m && o.score >= m.score - 5 && nested(m.node, o.node)))
  kept.sort((a, b) => b.score - a.score)
  return kept.slice(0, opts.limit ?? 30)
}

export interface Pick { node: SNode; ambiguous?: Scored[]; candidates: Scored[] }

/** Chooses one element for an action, or reports the close calls. */
export function pick(root: SNode, query: string): Pick | null {
  const p = parseQuery(query)
  const ranked = rank(root, query, { limit: 50 })
  if (!ranked.length) return null
  if (p.ordinal !== undefined) {
    // "second Delete button": the nth best-scoring match in page order.
    const top = ranked[0].score
    const same = ranked.filter(r => r.score >= top - 3)
    const ordered = orderInPage(root, same)
    const i = p.ordinal < 0 ? ordered.length - 1 : p.ordinal - 1
    return ordered[i] ? { node: ordered[i].node, candidates: ranked } : { node: ranked[0].node, ambiguous: same, candidates: ranked }
  }
  const [a, b] = ranked
  if (b && b.score >= a.score - 4 && norm(a.node.name) !== '' && a.score < 100) return { node: a.node, ambiguous: ranked.filter(r => r.score >= a.score - 4).slice(0, 8), candidates: ranked }
  if (b && b.score === a.score) return { node: a.node, ambiguous: ranked.filter(r => r.score === a.score).slice(0, 8), candidates: ranked }
  return { node: a.node, candidates: ranked }
}

function orderInPage(root: SNode, list: Scored[]): Scored[] {
  const order = new Map<SNode, number>()
  let i = 0
  const walk = (n: SNode) => { order.set(n, i++); n.children.forEach(walk) }
  walk(root)
  return [...list].sort((x, y) => (order.get(x.node) ?? 0) - (order.get(y.node) ?? 0))
}
