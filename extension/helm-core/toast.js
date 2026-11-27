// Screenshot toast. Injected on demand into the top frame; the worker drives it
// over a port. Lives in a closed shadow root so pages cannot style or read it.
(() => {
  if (globalThis.helmToastReady) return
  globalThis.helmToastReady = true
  let current = null

  const HOST = 'all: initial !important; position: fixed !important; right: 16px !important; bottom: 16px !important;'
    + ' z-index: 2147483647 !important; display: block !important;'
  const CSS = `
    .toast { display: flex; align-items: center; gap: 14px; min-height: 36px; box-sizing: border-box;
      padding: 6px 6px 6px 14px; border-radius: 10px; border: 1px solid rgb(11 15 42 / .12);
      background: #F7F5F0; color: #0B0F2A; box-shadow: 0 8px 28px rgb(11 15 42 / .16);
      font: 13px/1.3 -apple-system, BlinkMacSystemFont, system-ui, sans-serif; letter-spacing: 0; }
    .text { white-space: nowrap; }
    .actions { display: flex; gap: 6px; }
    .actions:not(:has(button:not([hidden]))) { display: none; }
    .toast:has(.actions:not(:has(button:not([hidden])))) { padding-right: 14px; }
    button { font: inherit; font-weight: 550; border: 0; border-radius: 6px; padding: 6px 10px; cursor: pointer;
      background: #1F4BFF; color: #F7F5F0; }
    button.quiet { background: rgb(11 15 42 / .07); color: inherit; }
    button:disabled { opacity: .55; cursor: default; }
    button:focus-visible { outline: 2px solid #1F4BFF; outline-offset: 2px; }
    [hidden] { display: none !important; }
    @media (prefers-color-scheme: dark) {
      .toast { background: #0B0F2A; color: #F7F5F0; border-color: rgb(247 245 240 / .14); box-shadow: 0 8px 28px rgb(0 0 0 / .4); }
      button.quiet { background: rgb(247 245 240 / .1); }
    }`

  function createToast(port) {
    const host = document.createElement('helm-core-ui')
    host.style.cssText = HOST
    const root = host.attachShadow({ mode: 'closed' })
    root.innerHTML = `<style>${CSS}</style><div class="toast" role="status" aria-live="polite">`
      + '<span class="text"></span><span class="actions">'
      + '<button class="copy quiet" type="button" hidden>Copy</button>'
      + '<button class="send" type="button" hidden>Send to AI</button></span></div>'
    const text = root.querySelector('.text')
    const copyButton = root.querySelector('.copy')
    const sendButton = root.querySelector('.send')
    for (const type of ['click', 'pointerdown', 'mousedown', 'keydown']) host.addEventListener(type, event => event.stopPropagation())
    document.documentElement.append(host)

    let blob = null
    let parts = []
    let copied = 'waiting' // waiting | copying | yes | no
    let saved = 'waiting' // waiting | yes | no | slow
    let note = null // Hitch progress or an error; shown instead of the copy/save line
    let hovering = false
    let timer = 0
    let dismissed = false
    host.addEventListener('pointerenter', () => { hovering = true })
    host.addEventListener('pointerleave', () => { hovering = false })
    const arm = (ms = 5000) => {
      clearTimeout(timer)
      timer = setTimeout(() => (hovering ? arm(1500) : dismiss()), ms)
    }
    function dismiss() {
      if (dismissed) return
      dismissed = true
      clearTimeout(timer)
      host.remove()
      try { port.disconnect() } catch {}
      if (current === api) current = null
    }
    async function copy() {
      if (!blob) return false
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        return true
      } catch {
        return false
      }
    }
    // "Copied · Saved" once both land; each half updates on its own.
    function render() {
      const copy = { copying: 'Copying…', yes: 'Copied' }[copied]
      const save = { waiting: 'Saving…', yes: 'Saved', no: 'Not saved', slow: 'Saving to Downloads' }[saved]
      text.textContent = note || [copy, save].filter(Boolean).join(' · ')
      copyButton.hidden = copied !== 'no'
      sendButton.hidden = saved === 'waiting'
      if (!note && copied !== 'copying' && copied !== 'waiting' && saved !== 'waiting') arm()
    }
    async function copyNow() {
      copied = 'copying'
      render()
      // Very tall images can take macOS many seconds to take in. Give up after a
      // minute and offer the button instead.
      const slow = setTimeout(() => {
        if (copied !== 'copying') return
        copied = 'no'
        render()
      }, 60_000)
      const ok = await copy()
      clearTimeout(slow)
      copied = ok ? 'yes' : 'no'
      render()
      return ok
    }

    port.onMessage.addListener(async message => {
      switch (message?.type) {
        case 'status':
          text.textContent = message.text
          break
        case 'image-start':
          parts = []
          break
        case 'image-chunk':
          parts.push(Uint8Array.fromBase64(message.data))
          break
        case 'image-end': {
          blob = new Blob(parts, { type: 'image/png' })
          parts = []
          const ok = await copyNow()
          try { port.postMessage({ type: 'copied', ok }) } catch {}
          break
        }
        case 'saved':
          saved = message.saved === true ? 'yes' : message.saved === false ? 'no' : 'slow'
          render()
          break
        case 'sent':
          note = message.text
          sendButton.disabled = message.ok
          render()
          arm(message.ok ? 3000 : 5000)
          break
        case 'error':
          note = message.text
          copied = 'yes' // nothing to copy; hides the Copy button
          saved = 'waiting'
          render()
          sendButton.hidden = true
          arm(6000)
          break
      }
    })
    port.onDisconnect.addListener(() => { sendButton.disabled = true })
    copyButton.addEventListener('click', () => { copyNow() })
    sendButton.addEventListener('click', () => {
      sendButton.disabled = true
      note = 'Sending to Hitch…'
      render()
      clearTimeout(timer)
      port.postMessage({ type: 'send' })
    })
    const api = { dismiss }
    return api
  }

  chrome.runtime.onConnect.addListener(port => {
    if (port.name !== 'helm-toast' || port.sender?.id !== chrome.runtime.id) return
    current?.dismiss()
    current = createToast(port)
  })
})()
