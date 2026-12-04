// The command bar's calculator: "12*7" answers 84. Numbers, + - * / ^,
// × ÷ and brackets, nothing else; no eval (WebUI forbids it anyway). Text
// with no operator between two numbers isn't a sum, so "2026" or "-5" stay
// searches.

const OPS = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 }

function tokens(text) {
  const out = []
  const s = text.replace(/[×xX]/g, '*').replace(/÷/g, '/').replace(/\s+/g, '')
  let i = 0
  while (i < s.length) {
    const rest = s.slice(i)
    const number = /^(\d+(\.\d*)?|\.\d+)/.exec(rest)
    if (number) {
      out.push({ n: Number(number[0]) })
      i += number[0].length
    } else if ('+-*/^()'.includes(s[i])) {
      out.push({ op: s[i++] })
    } else {
      return null
    }
  }
  return out
}

// Precedence climbing over the token list; null if it isn't a whole sum.
function parse(list) {
  let at = 0
  const peek = () => list[at]
  function unary() {
    const t = peek()
    if (t && (t.op === '-' || t.op === '+')) {
      at++
      const v = unary()
      return v === null ? null : t.op === '-' ? -v : v
    }
    return power()
  }
  function power() {
    const base = atom()
    if (base === null) return null
    if (peek()?.op === '^') {
      at++
      const exp = unary()
      return exp === null ? null : Math.pow(base, exp)
    }
    return base
  }
  function atom() {
    const t = list[at++]
    if (!t) return null
    if (t.n !== undefined) return t.n
    if (t.op === '(') {
      const v = expr(1)
      if (list[at++]?.op !== ')') return null
      return v
    }
    return null
  }
  function expr(min) {
    let left = unary()
    if (left === null) return null
    while (peek() && OPS[peek().op] >= min && peek().op !== '^') {
      const op = list[at++].op
      const right = expr(OPS[op] + 1)
      if (right === null) return null
      left = op === '+' ? left + right : op === '-' ? left - right : op === '*' ? left * right : left / right
    }
    return left
  }
  const value = expr(1)
  return at === list.length ? value : null
}

// { value, text } for a sum, or null. text is the answer as it's copied.
export function calculate(input) {
  const text = String(input || '').trim()
  if (text.length > 80 || !/\d/.test(text)) return null
  const list = tokens(text)
  if (!list || list.length < 3) return null
  // At least one operator between two operands.
  const binary = list.some((t, i) => t.op && t.op !== '(' && t.op !== ')' && i > 0 &&
    (list[i - 1].n !== undefined || list[i - 1].op === ')'))
  if (!binary) return null
  const value = parse(list)
  if (value === null || !Number.isFinite(value)) return null
  return { value, text: String(Number(value.toPrecision(12))) }
}
