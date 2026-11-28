// Real input through CDP Input.*: mouse, wheel, keyboard, text, drag.
// These are trusted events, so they work on sites that ignore synthetic
// DOM events, and they count as user gestures.
import type { Tab } from '../browser/tab.js'
import { ToolError } from '../util/errors.js'
import { sleep } from '../util/async.js'
import { keyDef, parseCombo, macCommands, MOD } from './keys.js'
import { elementPoint, hitTest, resolveTarget, type Resolved, type TargetSpec } from './locate.js'
import { markClick } from '../tools/record.js'

export type Button = 'left' | 'right' | 'middle'
const BUTTONS: Record<Button, number> = { left: 1, right: 2, middle: 4 }

const mousePos = new WeakMap<Tab, { x: number; y: number }>()

export function modsFrom(names?: string[]): number {
  let m = 0
  for (const n of names ?? []) {
    const k = parseCombo(n + '+x').mods
    if (!k) throw new ToolError(`Unknown modifier "${n}".`, 'Use Shift, Control, Alt or Meta (Cmd).')
    m |= k
  }
  return m
}

export async function mouseMove(tab: Tab, x: number, y: number, steps = 1, buttons = 0, modifiers = 0) {
  const s = tab.session!
  const from = mousePos.get(tab) ?? { x, y }
  for (let i = 1; i <= steps; i++) {
    const px = from.x + (x - from.x) * (i / steps)
    const py = from.y + (y - from.y) * (i / steps)
    await s.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: px, y: py, buttons, modifiers, button: buttons ? 'left' : 'none' })
  }
  mousePos.set(tab, { x, y })
}

export async function clickAt(tab: Tab, x: number, y: number, o: { button?: Button; clickCount?: number; modifiers?: number; holdMs?: number } = {}) {
  const s = tab.session!
  if (tab.recording) await markClick(tab, x, y)
  const button = o.button ?? 'left'
  const count = o.clickCount ?? 1
  const modifiers = o.modifiers ?? 0
  await mouseMove(tab, x, y, 1, 0, modifiers)
  for (let i = 1; i <= count; i++) {
    await s.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button, buttons: BUTTONS[button], clickCount: i, modifiers })
    if (o.holdMs) await sleep(o.holdMs)
    await s.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button, buttons: 0, clickCount: i, modifiers })
  }
}

/** Waits until the element is not covered (up to `ms`), else throws or returns the cover. */
async function settledPoint(tab: Tab, r: Resolved, force: boolean, ms = 1500) {
  const end = Date.now() + ms
  let pt = await elementPoint(tab, r)
  if (force) return pt
  for (;;) {
    const cover = await hitTest(tab, r, pt.x, pt.y)
    if (!cover) return pt
    if (Date.now() >= end) {
      throw new ToolError(`${r.label} is covered by ${cover}, so a click would land there instead.`, 'Close the overlay or dialog first (snapshot shows it), scroll, or pass force: true to click anyway.')
    }
    await sleep(120)
    pt = await elementPoint(tab, r)
  }
}

export async function checkEnabled(tab: Tab, r: Resolved) {
  const state = await tab.callOn<{ disabled: boolean }>(r.session, r.objectId, `function() {
    const e = this;
    const disabled = !!(e.disabled || (e.closest && e.closest('fieldset[disabled]') && !e.closest('legend')) || (e.getAttribute && e.getAttribute('aria-disabled') === 'true'));
    return { disabled };
  }`).catch(() => ({ disabled: false }))
  if (state.disabled) throw new ToolError(`${r.label} is disabled.`, 'Something on the page must enable it first (fill required fields, accept terms, wait for loading).')
}

export async function clickElement(tab: Tab, r: Resolved, o: { button?: Button; clickCount?: number; modifiers?: number; force?: boolean; position?: { x: number; y: number } } = {}) {
  if (!o.force) await checkEnabled(tab, r)
  let pt: { x: number; y: number }
  if (o.position) {
    const box = await elementPoint(tab, r)
    pt = { x: box.x - box.w / 2 + o.position.x, y: box.y - box.h / 2 + o.position.y }
  } else pt = await settledPoint(tab, r, !!o.force)
  await clickAt(tab, pt.x, pt.y, o)
  return pt
}

export async function hoverElement(tab: Tab, r: Resolved) {
  const pt = await settledPoint(tab, r, false, 800).catch(() => elementPoint(tab, r))
  await mouseMove(tab, pt.x, pt.y, 3)
  return pt
}

export async function wheel(tab: Tab, x: number, y: number, dx: number, dy: number) {
  await tab.session!.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: dx, deltaY: dy, pointerType: 'mouse' })
  mousePos.set(tab, { x, y })
}

// --- keyboard ---------------------------------------------------------------

async function keyEvent(tab: Tab, type: 'keyDown' | 'keyUp' | 'rawKeyDown' | 'char', key: string, mods: number, extra: Record<string, unknown> = {}) {
  const d = keyDef(key)
  await tab.session!.send('Input.dispatchKeyEvent', {
    type,
    modifiers: mods,
    key: d?.key ?? key,
    code: d?.code ?? '',
    windowsVirtualKeyCode: d?.keyCode ?? 0,
    nativeVirtualKeyCode: d?.keyCode ?? 0,
    location: d?.location ?? 0,
    ...extra,
  })
}

/** Presses a combo like "Enter", "Meta+A", "Control+Shift+ArrowLeft". */
export async function pressCombo(tab: Tab, combo: string, holdMs = 0) {
  const { mods, modNames, key } = parseCombo(combo)
  const d = keyDef(key)
  if (!d && key.length !== 1) throw new ToolError(`Unknown key "${key}" in "${combo}".`, 'Use names like Enter, Tab, Escape, ArrowDown, Backspace, PageDown, F5, or a single character.')
  let held = 0
  for (const m of modNames) { held |= MOD[m as keyof typeof MOD]; await keyEvent(tab, 'rawKeyDown', m, held) }
  const commands = macCommands(modNames, d?.key ?? key)
  // Text is produced only without Control/Meta (and Alt on macOS).
  const producesText = !(mods & (MOD.Control | MOD.Meta | MOD.Alt))
  let text = d?.text ?? (key.length === 1 ? key : undefined)
  if (text && mods & MOD.Shift && d?.shiftKey) text = d.shiftKey
  await keyEvent(tab, producesText && text ? 'keyDown' : 'rawKeyDown', key, mods, {
    ...(producesText && text ? { text, unmodifiedText: text } : {}),
    ...(commands ? { commands } : {}),
    autoRepeat: false,
  })
  if (holdMs) await sleep(holdMs)
  await keyEvent(tab, 'keyUp', key, mods)
  for (const m of [...modNames].reverse()) { held &= ~MOD[m as keyof typeof MOD]; await keyEvent(tab, 'keyUp', m, held) }
}

/** Types text key by key. Characters outside the US layout go in as text input. */
export async function typeText(tab: Tab, text: string, delayMs = 0) {
  const s = tab.session!
  for (const ch of text) {
    const d = keyDef(ch)
    if (d && (ch.length === 1 || ch === '\n')) {
      const isUpper = /^[A-Z]$/.test(ch) || ')!@#$%^&*(_+{}|:"<>?~'.includes(ch)
      const mods = isUpper ? MOD.Shift : 0
      const t = ch === '\n' ? '\r' : d.text ?? ch
      await s.send('Input.dispatchKeyEvent', { type: 'keyDown', key: d.key, code: d.code, windowsVirtualKeyCode: d.keyCode, nativeVirtualKeyCode: d.keyCode, text: t, unmodifiedText: t, modifiers: mods })
      await s.send('Input.dispatchKeyEvent', { type: 'keyUp', key: d.key, code: d.code, windowsVirtualKeyCode: d.keyCode, nativeVirtualKeyCode: d.keyCode, modifiers: mods })
    } else {
      await s.send('Input.insertText', { text: ch })
    }
    if (delayMs) await sleep(delayMs)
  }
}

// --- higher-level actions --------------------------------------------------

export async function focusElement(tab: Tab, r: Resolved) {
  // DOM.focus fails on non-focusable nodes; fall back to a real click.
  try {
    await r.session.send('DOM.focus', { backendNodeId: r.backendNodeId })
  } catch {
    await clickElement(tab, r)
  }
}

const FIELD_INFO = `function() {
  const e = this;
  const tag = e.tagName ? e.tagName.toLowerCase() : '';
  const type = (e.type || '').toLowerCase();
  return { tag, type, editable: !!e.isContentEditable, readOnly: !!e.readOnly, value: 'value' in e ? String(e.value) : (e.innerText || '') };
}`

const SET_VALUE = `function(v) {
  const e = this;
  const proto = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : e.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
  setter.call(e, v);
  e.dispatchEvent(new Event('input', { bubbles: true }));
  e.dispatchEvent(new Event('change', { bubbles: true }));
  return e.value;
}`

const SELECT_ALL = `function() {
  const e = this;
  if (typeof e.select === 'function' && !['checkbox','radio','button','submit','file','range','color'].includes((e.type||'').toLowerCase())) { e.focus(); e.select(); return 'select' }
  if (e.isContentEditable) { e.focus(); const r = document.createRange(); r.selectNodeContents(e); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return 'range' }
  return 'none';
}`

/** Replaces a field's value the way a user would (focus, select all, type). */
export async function fillElement(tab: Tab, r: Resolved, value: string): Promise<string> {
  const info = await tab.callOn<{ tag: string; type: string; editable: boolean; readOnly: boolean; value: string }>(r.session, r.objectId, FIELD_INFO)
  if (info.tag === 'select') throw new ToolError(`${r.label} is a <select>.`, 'Use select_option for dropdowns.')
  if (info.type === 'checkbox' || info.type === 'radio') throw new ToolError(`${r.label} is a ${info.type}.`, 'Use check to tick or untick it.')
  if (info.type === 'file') throw new ToolError(`${r.label} is a file input.`, 'Use upload_files.')
  if (info.tag !== 'input' && info.tag !== 'textarea' && !info.editable) {
    throw new ToolError(`${r.label} is not a text field (<${info.tag}>).`, 'Point at the input itself (its ref in the snapshot), or use type to send keys to whatever has focus.')
  }
  if (info.readOnly) throw new ToolError(`${r.label} is read-only.`)
  await checkEnabled(tab, r)
  // Dates, colours and sliders have no free-text editing: set the value.
  if (['date', 'time', 'datetime-local', 'month', 'week', 'color', 'range'].includes(info.type)) {
    return tab.callOn<string>(r.session, r.objectId, SET_VALUE, [value])
  }
  await focusElement(tab, r)
  const how = await tab.callOn<string>(r.session, r.objectId, SELECT_ALL)
  if (how === 'none') { await pressCombo(tab, process.platform === 'darwin' ? 'Meta+a' : 'Control+a') }
  if (value === '') await pressCombo(tab, 'Backspace')
  else await tab.session!.send('Input.insertText', { text: value })
  const after = await tab.callOn<{ value: string }>(r.session, r.objectId, FIELD_INFO)
  // Masked inputs (phone, card) may reject inserted text: type it instead.
  if (value && normalize(after.value) !== normalize(value) && !info.editable) {
    await tab.callOn(r.session, r.objectId, SELECT_ALL)
    await pressCombo(tab, 'Backspace')
    await typeText(tab, value)
    return (await tab.callOn<{ value: string }>(r.session, r.objectId, FIELD_INFO)).value
  }
  return after.value
}

const normalize = (s: string) => s.replace(/\s+/g, ' ').trim()

export async function selectOptions(tab: Tab, r: Resolved, values: string[]): Promise<string[]> {
  const res = await tab.callOn<{ ok: boolean; error?: string; chosen?: string[]; options?: string[] }>(r.session, r.objectId, `function(wanted) {
    let e = this;
    if (e.tagName !== 'SELECT') { const inner = e.querySelector && e.querySelector('select'); if (inner) e = inner; }
    if (e.tagName !== 'SELECT') return { ok: false, error: 'custom' };
    const opts = [...e.options];
    const norm = s => String(s).replace(/\\s+/g, ' ').trim().toLowerCase();
    const picks = [];
    for (const w of wanted) {
      const o = opts.find(o => o.value === w) || opts.find(o => norm(o.label) === norm(w)) || opts.find(o => norm(o.label).includes(norm(w)));
      if (!o) return { ok: false, error: 'missing:' + w, options: opts.map(o => o.label + (o.value !== o.label ? ' (' + o.value + ')' : '')).slice(0, 50) };
      picks.push(o);
    }
    if (!e.multiple && picks.length > 1) return { ok: false, error: 'single' };
    for (const o of opts) o.selected = picks.includes(o);
    e.dispatchEvent(new Event('input', { bubbles: true }));
    e.dispatchEvent(new Event('change', { bubbles: true }));
    return { ok: true, chosen: picks.map(o => o.label) };
  }`, [values])
  if (res.ok) return res.chosen!
  if (res.error === 'custom') throw new ToolError(`${r.label} is not a <select>; it is a custom dropdown.`, 'Click it to open, take a snapshot, then click the option.')
  if (res.error === 'single') throw new ToolError(`${r.label} allows only one choice.`)
  throw new ToolError(`No option "${res.error!.slice(8)}" in ${r.label}.`, `Options: ${res.options!.join('; ')}`)
}

export async function setChecked(tab: Tab, r: Resolved, checked: boolean): Promise<boolean> {
  const read = () => tab.callOn<boolean | null>(r.session, r.objectId, `function() {
    const e = this;
    if (e.type === 'checkbox' || e.type === 'radio') return e.checked;
    const a = e.getAttribute && (e.getAttribute('aria-checked') || e.getAttribute('aria-pressed') || e.getAttribute('aria-selected'));
    if (a === 'true') return true; if (a === 'false') return false;
    const inner = e.querySelector && e.querySelector('input[type=checkbox],input[type=radio]');
    return inner ? inner.checked : null;
  }`)
  const before = await read()
  if (before === null) throw new ToolError(`${r.label} is not a checkbox, radio or switch.`, 'Use click instead.')
  if (before === checked) return checked
  await clickElement(tab, r)
  await sleep(50)
  const after = await read()
  if (after !== checked) throw new ToolError(`Clicked ${r.label} but it is still ${after ? 'checked' : 'unchecked'}.`, checked === false && after ? 'A radio button cannot be unchecked by clicking it; pick another option in the group.' : 'The page may handle this control differently; take a snapshot.')
  return after
}

export async function uploadFiles(tab: Tab, r: Resolved, files: string[]) {
  const kind = await tab.callOn<{ file: boolean; inner: boolean }>(r.session, r.objectId, `function() {
    const e = this;
    if (e.tagName === 'INPUT' && e.type === 'file') return { file: true, inner: false };
    const inner = (e.querySelector && e.querySelector('input[type=file]')) || (e.tagName === 'LABEL' && e.control && e.control.type === 'file' ? e.control : null);
    if (inner) { this.__helmFile = inner; return { file: false, inner: true } }
    return { file: false, inner: false };
  }`)
  if (kind.file) {
    await r.session.send('DOM.setFileInputFiles', { files, backendNodeId: r.backendNodeId })
    return 'input'
  }
  if (kind.inner) {
    const obj = await r.session.send('Runtime.callFunctionOn', { objectId: r.objectId, functionDeclaration: 'function() { const f = this.__helmFile; delete this.__helmFile; return f }', returnByValue: false })
    await r.session.send('DOM.setFileInputFiles', { files, objectId: obj.result.objectId })
    return 'inner input'
  }
  // A button that opens a file chooser: intercept the chooser and answer it.
  const s = tab.session!
  await s.send('Page.setInterceptFileChooserDialog', { enabled: true })
  try {
    const opened = s.waitFor('Page.fileChooserOpened', () => true, 5000)
    await clickElement(tab, r)
    const ev = await opened.catch(() => null)
    if (!ev) throw new ToolError(`Clicking ${r.label} did not open a file chooser.`, 'Point at the file input or the button that opens the file picker.')
    if (ev.mode === 'selectSingle' && files.length > 1) throw new ToolError('This file picker takes one file.', 'Pass a single path.')
    await s.send('DOM.setFileInputFiles', { files, backendNodeId: ev.backendNodeId })
    return 'file chooser'
  } finally {
    await s.send('Page.setInterceptFileChooserDialog', { enabled: false }).catch(() => {})
  }
}

/** Drags from one element (or point) to another, handling HTML5 drag and drop. */
export async function drag(tab: Tab, from: { x: number; y: number }, to: { x: number; y: number }, steps = 12) {
  const s = tab.session!
  let intercepted: any = null
  await s.send('Input.setInterceptDrags', { enabled: true }).catch(() => {})
  const off = s.on('Input.dragIntercepted', (p) => { intercepted = p.data })
  try {
    await mouseMove(tab, from.x, from.y)
    await s.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: from.x, y: from.y, button: 'left', buttons: 1, clickCount: 1 })
    // Move a little first so the page sees a drag start.
    await mouseMove(tab, from.x + 4, from.y + 4, 2, 1)
    await sleep(30)
    if (intercepted) {
      await s.send('Input.dispatchDragEvent', { type: 'dragEnter', x: to.x, y: to.y, data: intercepted })
      await s.send('Input.dispatchDragEvent', { type: 'dragOver', x: to.x, y: to.y, data: intercepted })
      await s.send('Input.dispatchDragEvent', { type: 'drop', x: to.x, y: to.y, data: intercepted })
      await s.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: to.x, y: to.y, button: 'left', buttons: 0, clickCount: 1 })
      return 'html5'
    }
    await mouseMove(tab, to.x, to.y, steps, 1)
    await sleep(30)
    if (intercepted) {
      await s.send('Input.dispatchDragEvent', { type: 'dragEnter', x: to.x, y: to.y, data: intercepted })
      await s.send('Input.dispatchDragEvent', { type: 'dragOver', x: to.x, y: to.y, data: intercepted })
      await s.send('Input.dispatchDragEvent', { type: 'drop', x: to.x, y: to.y, data: intercepted })
    }
    await s.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: to.x, y: to.y, button: 'left', buttons: 0, clickCount: 1 })
    return intercepted ? 'html5' : 'pointer'
  } finally {
    off()
    await s.send('Input.setInterceptDrags', { enabled: false }).catch(() => {})
  }
}

export { resolveTarget, type TargetSpec }
