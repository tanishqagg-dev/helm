// US keyboard layout for Input.dispatchKeyEvent, plus macOS editing commands
// (Cmd+A and friends are menu commands on macOS, so the renderer only acts on
// them when we pass the matching `commands`).

export interface KeyDef { key: string; code: string; keyCode: number; text?: string; shiftKey?: string; location?: number }

const defs: Record<string, KeyDef> = {}
const add = (d: KeyDef) => { defs[d.key] = d }

for (let i = 0; i < 26; i++) {
  const l = String.fromCharCode(97 + i), u = l.toUpperCase()
  add({ key: l, code: 'Key' + u, keyCode: 65 + i, text: l, shiftKey: u })
  defs[u] = { key: u, code: 'Key' + u, keyCode: 65 + i, text: u }
}
const shiftedDigits = ')!@#$%^&*('
for (let i = 0; i < 10; i++) {
  add({ key: String(i), code: 'Digit' + i, keyCode: 48 + i, text: String(i), shiftKey: shiftedDigits[i] })
  defs[shiftedDigits[i]] = { key: shiftedDigits[i], code: 'Digit' + i, keyCode: 48 + i, text: shiftedDigits[i] }
}
const punct: [string, string, number, string][] = [
  ['-', 'Minus', 189, '_'], ['=', 'Equal', 187, '+'], ['[', 'BracketLeft', 219, '{'], [']', 'BracketRight', 221, '}'],
  ['\\', 'Backslash', 220, '|'], [';', 'Semicolon', 186, ':'], ["'", 'Quote', 222, '"'], [',', 'Comma', 188, '<'],
  ['.', 'Period', 190, '>'], ['/', 'Slash', 191, '?'], ['`', 'Backquote', 192, '~'],
]
for (const [k, code, kc, sh] of punct) {
  add({ key: k, code, keyCode: kc, text: k, shiftKey: sh })
  defs[sh] = { key: sh, code, keyCode: kc, text: sh }
}
const named: [string, string, number, string?][] = [
  ['Enter', 'Enter', 13, '\r'], ['Tab', 'Tab', 9], ['Backspace', 'Backspace', 8], ['Delete', 'Delete', 46],
  ['Escape', 'Escape', 27], ['ArrowUp', 'ArrowUp', 38], ['ArrowDown', 'ArrowDown', 40], ['ArrowLeft', 'ArrowLeft', 37],
  ['ArrowRight', 'ArrowRight', 39], ['Home', 'Home', 36], ['End', 'End', 35], ['PageUp', 'PageUp', 33],
  ['PageDown', 'PageDown', 34], ['Insert', 'Insert', 45], [' ', 'Space', 32, ' '], ['CapsLock', 'CapsLock', 20],
  ['ContextMenu', 'ContextMenu', 93],
]
for (const [k, code, kc, text] of named) add({ key: k, code, keyCode: kc, text })
for (let i = 1; i <= 12; i++) add({ key: 'F' + i, code: 'F' + i, keyCode: 111 + i })
add({ key: 'Shift', code: 'ShiftLeft', keyCode: 16, location: 1 })
add({ key: 'Control', code: 'ControlLeft', keyCode: 17, location: 1 })
add({ key: 'Alt', code: 'AltLeft', keyCode: 18, location: 1 })
add({ key: 'Meta', code: 'MetaLeft', keyCode: 91, location: 1 })
defs['\n'] = defs['Enter']
defs['\r'] = defs['Enter']
defs['\t'] = defs['Tab']

const ALIASES: Record<string, string> = {
  enter: 'Enter', return: 'Enter', tab: 'Tab', backspace: 'Backspace', delete: 'Delete', del: 'Delete', escape: 'Escape', esc: 'Escape',
  up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', arrowup: 'ArrowUp', arrowdown: 'ArrowDown',
  arrowleft: 'ArrowLeft', arrowright: 'ArrowRight', home: 'Home', end: 'End', pageup: 'PageUp', pagedown: 'PageDown',
  space: ' ', spacebar: ' ', insert: 'Insert', shift: 'Shift', control: 'Control', ctrl: 'Control', alt: 'Alt', option: 'Alt',
  meta: 'Meta', cmd: 'Meta', command: 'Meta', super: 'Meta', capslock: 'CapsLock',
}

export function keyDef(name: string): KeyDef | undefined {
  if (defs[name]) return defs[name]
  const a = ALIASES[name.toLowerCase()]
  if (a) return defs[a]
  if (/^f([1-9]|1[0-2])$/i.test(name)) return defs[name.toUpperCase()]
  return undefined
}

export const MOD = { Alt: 1, Control: 2, Meta: 4, Shift: 8 } as const

/** "Meta+Shift+T" -> modifiers + main key. "ControlOrMeta" picks Meta on macOS. */
export function parseCombo(combo: string): { mods: number; modNames: string[]; key: string } {
  const parts = combo === '+' ? ['+'] : combo.split(/\+(?!$)/).map(p => p.trim()).filter(Boolean)
  let mods = 0
  const modNames: string[] = []
  let key = ''
  for (const p of parts) {
    const isMac = process.platform === 'darwin'
    const norm = /^(controlormeta|mod|cmdorctrl)$/i.test(p) ? (isMac ? 'Meta' : 'Control') : (ALIASES[p.toLowerCase()] ?? p)
    if (norm in MOD && parts.length > 1 && p !== parts[parts.length - 1]) { mods |= MOD[norm as keyof typeof MOD]; modNames.push(norm) }
    else key = norm
  }
  return { mods, modNames, key }
}

// macOS editing commands for Cmd/Alt shortcuts in text fields.
const MAC_COMMANDS: Record<string, string[]> = {
  'Meta+a': ['selectAll'], 'Meta+c': ['copy'], 'Meta+x': ['cut'], 'Meta+v': ['paste'], 'Meta+z': ['undo'],
  'Meta+Shift+z': ['redo'], 'Meta+Backspace': ['deleteToBeginningOfLine'], 'Alt+Backspace': ['deleteWordBackward'],
  'Alt+Delete': ['deleteWordForward'], 'Meta+ArrowLeft': ['moveToBeginningOfLine'], 'Meta+ArrowRight': ['moveToEndOfLine'],
  'Meta+Shift+ArrowLeft': ['moveToBeginningOfLineAndModifySelection'], 'Meta+Shift+ArrowRight': ['moveToEndOfLineAndModifySelection'],
  'Alt+ArrowLeft': ['moveWordLeft'], 'Alt+ArrowRight': ['moveWordRight'], 'Alt+Shift+ArrowLeft': ['moveWordLeftAndModifySelection'],
  'Alt+Shift+ArrowRight': ['moveWordRightAndModifySelection'], 'Meta+ArrowUp': ['moveToBeginningOfDocument'],
  'Meta+ArrowDown': ['moveToEndOfDocument'], 'Shift+ArrowLeft': ['moveLeftAndModifySelection'], 'Shift+ArrowRight': ['moveRightAndModifySelection'],
  'Shift+ArrowUp': ['moveUpAndModifySelection'], 'Shift+ArrowDown': ['moveDownAndModifySelection'],
}

export function macCommands(modNames: string[], key: string): string[] | undefined {
  if (process.platform !== 'darwin') return undefined
  const order = ['Meta', 'Alt', 'Control', 'Shift'].filter(m => modNames.includes(m))
  return MAC_COMMANDS[[...order, key.length === 1 ? key.toLowerCase() : key].join('+')]
}
