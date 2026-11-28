import { z } from 'zod'
import { existsSync } from 'node:fs'
import { resolve as resolvePath } from 'node:path'
import { tool, tabArg, refArg, selectorArg, onTab, lines } from './registry.js'
import { resolveTarget, elementPoint, type Resolved } from '../page/locate.js'
import { clickAt, clickElement, hoverElement, fillElement, selectOptions, setChecked, uploadFiles, pressCombo, typeText, focusElement, wheel, drag, modsFrom, mouseMove } from '../page/input.js'
import { ToolError } from '../util/errors.js'
import { truncate } from '../util/text.js'
import { sleep } from '../util/async.js'
import type { Tab } from '../browser/tab.js'

const modsArg = z.array(z.enum(['Shift', 'Control', 'Alt', 'Meta'])).optional().describe('Modifier keys held during the action (Meta = Cmd).')

function refNote(r: Resolved) {
  return `${r.label}${r.ref ? ` [${r.ref}]` : ''}${r.refound ? ' (re-found after the page re-rendered it)' : ''}`
}

function needTarget(a: { ref?: string; selector?: string }) {
  if (!a.ref && !a.selector) throw new ToolError('Say which element: pass `ref` (from snapshot) or `selector`.')
}

tool({
  name: 'click',
  title: 'Click',
  toolset: 'core',
  description: 'Clicks an element (by ref or selector) or a point, with real mouse events. Scrolls it into view, refuses if it is disabled or covered by something else (says what), and waits for any navigation it starts. Reports new tabs, dialogs and URL changes.',
  schema: {
    tab: tabArg, ref: refArg, selector: selectorArg,
    x: z.number().optional().describe('Viewport x, if clicking a point instead of an element.'),
    y: z.number().optional().describe('Viewport y.'),
    button: z.enum(['left', 'right', 'middle']).optional(),
    clickCount: z.number().int().min(1).max(3).optional().describe('2 for a double click.'),
    modifiers: modsArg,
    force: z.boolean().optional().describe('Skip the covered/disabled checks.'),
  },
  async handler(a, ctx) {
    return onTab(ctx, a.tab, async t => {
      const modifiers = modsFrom(a.modifiers)
      const opts = { button: a.button, clickCount: a.clickCount, modifiers, force: a.force }
      if (a.x !== undefined && a.y !== undefined && !a.ref && !a.selector) {
        const { report } = await t.action(() => clickAt(t, a.x!, a.y!, opts))
        return lines(`Clicked at ${a.x},${a.y}.`, report)
      }
      needTarget(a)
      const r = await resolveTarget(t, a)
      const { report } = await t.action(() => clickElement(t, r, opts))
      return lines(`${a.clickCount === 2 ? 'Double-clicked' : a.button === 'right' ? 'Right-clicked' : 'Clicked'} ${refNote(r)}.`, report)
    })
  },
})

tool({
  name: 'hover',
  title: 'Hover',
  toolset: 'core',
  description: 'Moves the mouse over an element (or point) to reveal menus and tooltips.',
  schema: { tab: tabArg, ref: refArg, selector: selectorArg, x: z.number().optional(), y: z.number().optional() },
  async handler(a, ctx) {
    return onTab(ctx, a.tab, async t => {
      if (a.x !== undefined && a.y !== undefined && !a.ref && !a.selector) { await mouseMove(t, a.x, a.y, 3); return `Mouse at ${a.x},${a.y}.` }
      needTarget(a)
      const r = await resolveTarget(t, a)
      const { report } = await t.action(() => hoverElement(t, r), { waitMs: 200 })
      return lines(`Hovering over ${refNote(r)}.`, report)
    })
  },
})

tool({
  name: 'fill',
  title: 'Fill a field',
  toolset: 'core',
  description: 'Replaces the value of a text field, textarea, contenteditable, or date/colour/range input. Fires the input and change events frameworks listen for. Use type for key-by-key typing (autocomplete, shortcuts).',
  schema: { tab: tabArg, ref: refArg, selector: selectorArg, value: z.string(), submit: z.boolean().optional().describe('Press Enter afterwards.') },
  async handler(a, ctx) {
    needTarget(a)
    return onTab(ctx, a.tab, async t => {
      const r = await resolveTarget(t, a)
      const { value, report } = await t.action(async () => {
        const v = await fillElement(t, r, a.value)
        if (a.submit) await pressCombo(t, 'Enter')
        return v
      })
      const shown = t.redact(String(value ?? ''))
      const mismatch = value !== undefined && value !== a.value ? ` The field now holds ${JSON.stringify(truncate(shown, 120))} (the page reformatted or limited it).` : ''
      return lines(`Filled ${refNote(r)}.${mismatch}${a.submit ? ' Pressed Enter.' : ''}`, report)
    })
  },
})

tool({
  name: 'type',
  title: 'Type text',
  toolset: 'core',
  description: 'Types text key by key with real keyboard events, into an element (clicked first) or whatever has focus. Use for search boxes with suggestions, editors and games; use fill to set a value quickly.',
  schema: {
    tab: tabArg, ref: refArg, selector: selectorArg,
    text: z.string(),
    clear: z.boolean().optional().describe('Select all and delete before typing.'),
    delayMs: z.number().int().min(0).max(1000).optional().describe('Pause between keys.'),
    submit: z.boolean().optional().describe('Press Enter afterwards.'),
  },
  async handler(a, ctx) {
    return onTab(ctx, a.tab, async t => {
      let r: Resolved | undefined
      if (a.ref || a.selector) r = await resolveTarget(t, a)
      const { report } = await t.action(async () => {
        if (r) await focusElement(t, r)
        if (a.clear) { await pressCombo(t, process.platform === 'darwin' ? 'Meta+a' : 'Control+a'); await pressCombo(t, 'Backspace') }
        await typeText(t, a.text, a.delayMs ?? 0)
        if (a.submit) await pressCombo(t, 'Enter')
      })
      return lines(`Typed ${a.text.length} characters${r ? ` into ${refNote(r)}` : ''}${a.submit ? ' and pressed Enter' : ''}.`, report)
    })
  },
})

tool({
  name: 'press_key',
  title: 'Press keys',
  toolset: 'core',
  description: 'Presses a key or shortcut, e.g. "Enter", "Escape", "Tab", "ArrowDown", "Meta+A" (Cmd+A), "Control+Shift+ArrowLeft". Space-separate several to press them in order ("Tab Tab Enter"). Text-editing shortcuts work on macOS.',
  schema: {
    tab: tabArg,
    keys: z.string().min(1),
    ref: refArg, selector: selectorArg,
    repeat: z.number().int().min(1).max(100).optional().describe('Press the whole sequence this many times.'),
  },
  async handler(a, ctx) {
    return onTab(ctx, a.tab, async t => {
      let r: Resolved | undefined
      if (a.ref || a.selector) r = await resolveTarget(t, a)
      const seq = a.keys === ' ' ? [' '] : a.keys.trim().split(/\s+/)
      const { report } = await t.action(async () => {
        if (r) await focusElement(t, r)
        for (let i = 0; i < (a.repeat ?? 1); i++) for (const k of seq) { await pressCombo(t, k); await sleep(10) }
      })
      return lines(`Pressed ${seq.join(', ')}${(a.repeat ?? 1) > 1 ? ` ×${a.repeat}` : ''}${r ? ` in ${refNote(r)}` : ''}.`, report)
    })
  },
})

tool({
  name: 'select_option',
  title: 'Choose in a dropdown',
  toolset: 'core',
  description: 'Selects options in a <select> by value or visible label (several for multi-selects). For custom dropdowns, click to open them and click the option instead.',
  schema: { tab: tabArg, ref: refArg, selector: selectorArg, values: z.array(z.string()).min(1).describe('Option values or labels.') },
  async handler(a, ctx) {
    needTarget(a)
    return onTab(ctx, a.tab, async t => {
      const r = await resolveTarget(t, a)
      const { value, report } = await t.action(() => selectOptions(t, r, a.values))
      return lines(`Selected ${value!.map(v => JSON.stringify(v)).join(', ')} in ${refNote(r)}.`, report)
    })
  },
})

tool({
  name: 'check',
  title: 'Tick or untick',
  toolset: 'core',
  description: 'Sets a checkbox, radio button or switch to checked or unchecked (clicking only if needed) and confirms the result.',
  schema: { tab: tabArg, ref: refArg, selector: selectorArg, checked: z.boolean().default(true) },
  async handler(a, ctx) {
    needTarget(a)
    return onTab(ctx, a.tab, async t => {
      const r = await resolveTarget(t, a)
      const { value, report } = await t.action(() => setChecked(t, r, a.checked))
      return lines(`${refNote(r)} is ${value ? 'checked' : 'unchecked'}.`, report)
    })
  },
})

tool({
  name: 'fill_form',
  title: 'Fill a form',
  toolset: 'core',
  description: 'Fills several fields in one call: text fields get the value, checkboxes and switches take "true"/"false", selects take an option label or value. Much faster than one call per field.',
  schema: {
    tab: tabArg,
    fields: z.array(z.object({ ref: refArg, selector: selectorArg, value: z.union([z.string(), z.boolean(), z.array(z.string())]) })).min(1),
    submit: z.string().optional().describe('Ref of a button to click when done (e.g. the submit button).'),
  },
  async handler(a, ctx) {
    return onTab(ctx, a.tab, async t => {
      const done: string[] = []
      const { report } = await t.action(async () => {
        for (const f of a.fields) {
          t.assertNoDialog()
          needTarget(f)
          const r = await resolveTarget(t, f)
          const kind = await t.callOn<string>(r.session, r.objectId, `function() {
            const e = this; const tag = (e.tagName || '').toLowerCase(); const type = (e.type || '').toLowerCase();
            if (tag === 'select' || (e.querySelector && !e.isContentEditable && tag !== 'input' && tag !== 'textarea' && e.querySelector('select'))) return 'select';
            if (type === 'checkbox' || type === 'radio' || e.getAttribute('role') === 'checkbox' || e.getAttribute('role') === 'switch' || e.getAttribute('role') === 'radio') return 'check';
            return 'text';
          }`)
          if (kind === 'select') { const v = Array.isArray(f.value) ? f.value : [String(f.value)]; await selectOptions(t, r, v); done.push(`${r.label}: ${v.join(', ')}`) }
          else if (kind === 'check') { const want = f.value === true || f.value === 'true' || f.value === 'on' || f.value === 'yes'; await setChecked(t, r, want); done.push(`${r.label}: ${want ? 'checked' : 'unchecked'}`) }
          else { await fillElement(t, r, Array.isArray(f.value) ? f.value.join(', ') : String(f.value)); done.push(`${r.label}: filled`) }
        }
        if (a.submit) { const b = await resolveTarget(t, { ref: a.submit }); await clickElement(t, b); done.push(`clicked ${b.label}`) }
      })
      return lines(`Filled ${a.fields.length} fields on ${t.handle}:`, done.map(d => '- ' + t.redact(d)), report)
    })
  },
})

tool({
  name: 'scroll',
  title: 'Scroll',
  toolset: 'core',
  description: 'Scrolls with the mouse wheel (by pixels or pages, in a direction), to the top or bottom, or brings an element into view. Scroll inside a panel by passing its ref. Reports the new position.',
  schema: {
    tab: tabArg,
    ref: refArg.describe('Element to scroll into view, or (with direction) the scrollable panel to scroll.'),
    selector: selectorArg,
    direction: z.enum(['down', 'up', 'left', 'right']).optional(),
    amount: z.number().positive().optional().describe('Pixels (default: about one screen).'),
    to: z.enum(['top', 'bottom']).optional().describe('Jump to the top or bottom of the page.'),
  },
  async handler(a, ctx) {
    return onTab(ctx, a.tab, async t => {
      const s = await t.attach()
      const pos = () => t.evaluate<{ x: number; y: number; h: number; vh: number }>('({ x: scrollX, y: scrollY, h: document.documentElement.scrollHeight, vh: innerHeight })', { world: 'isolated' })
      if (a.to) {
        await t.evaluate(`window.scrollTo({ top: ${a.to === 'top' ? 0 : 'document.documentElement.scrollHeight'}, behavior: 'instant' })`, { world: 'isolated' })
        await sleep(150)
        const p = await pos()
        return `Scrolled to the ${a.to}: y=${Math.round(p.y)} of ${p.h}.`
      }
      if ((a.ref || a.selector) && !a.direction) {
        const r = await resolveTarget(t, a)
        await elementPoint(t, r)
        await sleep(100)
        const p = await pos()
        return `Scrolled ${refNote(r)} into view (page y=${Math.round(p.y)} of ${p.h}).`
      }
      const m = await s.send('Page.getLayoutMetrics')
      const vw = m.cssLayoutViewport.clientWidth, vh = m.cssLayoutViewport.clientHeight
      let x = vw / 2, y = vh / 2
      let label = 'the page'
      if (a.ref || a.selector) { const r = await resolveTarget(t, a); const p = await elementPoint(t, r); x = p.x; y = p.y; label = refNote(r) }
      const dir = a.direction ?? 'down'
      const amt = a.amount ?? Math.round((dir === 'left' || dir === 'right' ? vw : vh) * 0.85)
      const dx = dir === 'left' ? -amt : dir === 'right' ? amt : 0
      const dy = dir === 'up' ? -amt : dir === 'down' ? amt : 0
      const before = await pos()
      await wheel(t, x, y, dx, dy)
      await sleep(250)
      const after = await pos()
      const atEnd = after.y + after.vh >= after.h - 2
      const moved = Math.round(after.y - before.y)
      return `Scrolled ${label} ${dir}${label === 'the page' ? ` by ${moved} px: y=${Math.round(after.y)} of ${after.h}${atEnd ? ' (at the bottom)' : ''}${after.y <= 0 ? ' (at the top)' : ''}` : ''}.`
    })
  },
})

const pointArg = z.object({ ref: refArg, selector: selectorArg, x: z.number().optional(), y: z.number().optional() })

tool({
  name: 'drag',
  title: 'Drag and drop',
  toolset: 'core',
  description: 'Drags from one element or point to another. Handles both HTML5 drag and drop and pointer-based dragging (sortable lists, sliders, canvases).',
  schema: { tab: tabArg, from: pointArg, to: pointArg },
  async handler(a, ctx) {
    return onTab(ctx, a.tab, async t => {
      const pt = async (p: z.infer<typeof pointArg>) => {
        if (p.x !== undefined && p.y !== undefined && !p.ref && !p.selector) return { x: p.x, y: p.y, label: `${p.x},${p.y}` }
        needTarget(p)
        const r = await resolveTarget(t, p)
        const e = await elementPoint(t, r)
        return { x: e.x, y: e.y, label: refNote(r) }
      }
      const from = await pt(a.from)
      const to = await pt(a.to)
      const { value, report } = await t.action(() => drag(t, from, to))
      return lines(`Dragged ${from.label} to ${to.label} (${value === 'html5' ? 'HTML5 drag and drop' : 'pointer drag'}).`, report)
    })
  },
})

tool({
  name: 'upload_files',
  title: 'Upload files',
  toolset: 'core',
  description: 'Puts local files into a file input, or into the file picker a button opens. Works on hidden inputs too. Paths must exist on this machine.',
  schema: { tab: tabArg, ref: refArg, selector: selectorArg, files: z.array(z.string()).min(1).describe('Absolute file paths.') },
  async handler(a, ctx) {
    needTarget(a)
    const files = a.files.map(f => resolvePath(f.replace(/^~(?=\/)/, process.env.HOME ?? '~')))
    const missing = files.filter(f => !existsSync(f))
    if (missing.length) throw new ToolError(`File not found: ${missing.join(', ')}`)
    return onTab(ctx, a.tab, async t => {
      const r = await resolveTarget(t, a)
      const { value, report } = await t.action(() => uploadFiles(t, r, files))
      return lines(`Attached ${files.length} file${files.length > 1 ? 's' : ''} via ${value} (${refNote(r)}).`, report)
    })
  },
})

tool({
  name: 'dialog',
  title: 'Answer a dialog',
  toolset: 'core',
  description: 'Accepts or dismisses the open alert/confirm/prompt/"leave site?" dialog, or sets what happens to future dialogs on this tab (policy).',
  schema: {
    tab: tabArg,
    accept: z.boolean().optional().describe('true = OK, false = Cancel.'),
    promptText: z.string().optional().describe('Text to enter in a prompt().'),
    policy: z.enum(['manual', 'accept', 'dismiss']).optional().describe('manual (default): dialogs wait for this tool. accept/dismiss: answer them automatically from now on.'),
  },
  async handler(a, ctx) {
    const t = await ctx.helm.tab(a.tab)
    const out: string[] = []
    if (a.policy) { t.dialogPolicy = a.policy; out.push(`Dialogs on ${t.handle} are now ${a.policy === 'manual' ? 'left for you to answer' : a.policy === 'accept' ? 'accepted automatically' : 'dismissed automatically'}.`) }
    if (a.accept !== undefined) {
      const d = t.dialog
      if (!d) out.push(`No dialog is open on ${t.handle}.`)
      else {
        await t.session!.send('Page.handleJavaScriptDialog', { accept: a.accept, ...(a.promptText !== undefined ? { promptText: a.promptText } : {}) })
        t.dialog = undefined
        await sleep(100)
        out.push(`${a.accept ? 'Accepted' : 'Dismissed'} the ${d.type} "${truncate(d.message, 120)}".`)
        if (t.dialog) out.push(`Another ${(t.dialog as any).type} dialog opened: "${truncate((t.dialog as any).message, 120)}".`)
      }
    }
    if (!out.length) out.push(t.dialog ? `Open ${t.dialog.type} dialog: "${t.dialog.message}"${t.dialog.defaultPrompt ? ` (default "${t.dialog.defaultPrompt}")` : ''}. Pass accept.` : `No dialog is open on ${t.handle}. Policy: ${t.dialogPolicy}.`)
    return lines(out)
  },
})

export type { Tab }
