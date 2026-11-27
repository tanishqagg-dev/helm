// Hitch is Helm's native companion app. It hands browser context to coding
// agents (Claude, Codex, T3 Code). Every Helm Core feature that talks to Hitch
// goes through send(), so the transport and error wording live in one place.
// Message shapes are documented in README.md.
export const HITCH_HOST = 'company.overboard.hitch'
// Chrome refuses messages to a native host above 64 MiB of JSON.
export const HITCH_MAX_BYTES = 64 * 1024 * 1024 - 1024
const TIMEOUT_MS = 20_000

export class HitchError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
  }
}

// Human wording for the toast and command bar.
export function describeHitchError(error) {
  switch (error?.code) {
    case 'missing': return "Hitch isn't installed yet"
    case 'forbidden': return "Hitch doesn't allow Helm yet"
    case 'too-large': return 'Too large to send to Hitch'
    case 'timeout': return "Hitch didn't answer"
    case 'rejected': return error.message
    default: return "Couldn't reach Hitch"
  }
}

// Sends one message and resolves with Hitch's reply ({ ok: true, ... }).
export function sendToHitch(message, { timeout = TIMEOUT_MS } = {}) {
  return new Promise((resolve, reject) => {
    let json
    try {
      json = JSON.stringify(message)
    } catch {
      reject(new HitchError('invalid', 'The message could not be encoded.'))
      return
    }
    if (json.length > HITCH_MAX_BYTES) {
      reject(new HitchError('too-large', 'The message is larger than 64 MiB.'))
      return
    }

    let port
    let settled = false
    const finish = (error, reply) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      try { port?.disconnect() } catch {}
      if (error) reject(error)
      else resolve(reply)
    }
    const timer = setTimeout(() => finish(new HitchError('timeout', 'Hitch did not reply in time.')), timeout)

    try {
      port = chrome.runtime.connectNative(HITCH_HOST)
    } catch (error) {
      finish(new HitchError('missing', error.message))
      return
    }
    port.onMessage.addListener(reply => {
      if (reply?.ok === true) finish(null, reply)
      else finish(new HitchError('rejected', String(reply?.error || 'Hitch could not take this.')))
    })
    port.onDisconnect.addListener(() => {
      const reason = chrome.runtime.lastError?.message || 'Hitch closed the connection.'
      const code = /not found/i.test(reason) ? 'missing' : /forbidden/i.test(reason) ? 'forbidden' : 'closed'
      finish(new HitchError(code, reason))
    })
    try {
      port.postMessage(message)
    } catch (error) {
      finish(new HitchError('closed', error.message))
    }
  })
}
