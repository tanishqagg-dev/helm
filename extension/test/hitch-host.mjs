// Stand-in for Hitch during tests. Speaks Chrome's native messaging framing
// (32-bit little-endian length + UTF-8 JSON).
// - "screenshot" messages: records what it got next to argv[2], replies { ok: true }.
// - Agent protocol (README.md): answers hello, plays a short task that asks for
//   a saved password, and appends every message it receives to
//   <argv[2] without .json>-agent.jsonl. The permission request deliberately
//   carries an extra "password" field, which Helm Core must drop.
import { appendFileSync, writeFileSync } from 'node:fs'

const out = process.argv[2]
const log = out.replace(/\.json$/, '-agent.jsonl')
let buffer = Buffer.alloc(0)
let permissions = 0

function send(message) {
  const body = Buffer.from(JSON.stringify(message))
  const header = Buffer.alloc(4)
  header.writeUInt32LE(body.length)
  process.stdout.write(Buffer.concat([header, body]))
}

function screenshot(message, length) {
  const png = Buffer.from(message.pngBase64 || '', 'base64')
  writeFileSync(out.replace(/\.json$/, '.png'), png)
  writeFileSync(out, JSON.stringify({
    keys: Object.keys(message), type: message.type, url: message.url, title: message.title,
    width: message.width, height: message.height, pngBytes: png.length,
    pngSignature: png.subarray(0, 8).toString('hex'), messageBytes: length, args: process.argv.slice(3)
  }))
  send({ ok: true })
}

function agent(message) {
  appendFileSync(log, `${JSON.stringify({ at: Date.now(), message })}\n`)
  const task = message.task || message.id
  switch (message.type) {
    case 'hello':
      send({ type: 'hello', protocol: 1, agent: 'Stand-in Agent', model: 'Test model' })
      break
    case 'task':
      send({ type: 'status', task, phase: 'thinking', text: 'Reading the page' })
      send({ type: 'step', task, id: 'read', status: 'run', text: 'Reading the repo page', detail: 'github.com/octo/helm' })
      setTimeout(() => {
        send({ type: 'step', task, id: 'read', status: 'done' })
        send({ type: 'status', task, phase: 'working', text: 'Working in github.com' })
        send({ type: 'step', task, id: 'password', status: 'wait', text: 'Needs your saved password for github.com', detail: 'waiting for you' })
        send({
          type: 'permission', id: `perm-${++permissions}`, task, kind: 'password',
          origin: 'https://github.com', username: 'octo-test', password: 'hunter2-must-never-show'
        })
      }, 300)
      break
    case 'permission_answer':
      if (message.decision === 'deny') {
        send({ type: 'step', task, id: 'password', status: 'done', text: 'You said no. Stopped before signing in.' })
        send({ type: 'done', task, ok: false, error: 'Stopped: you said no' })
        break
      }
      send({ type: 'step', task, id: 'password', status: 'done', text: 'Helm filled your saved password', detail: 'Saw dots only' })
      send({ type: 'step', task, id: 'star', status: 'run', text: 'Starring octo/helm', detail: 'click · "Star"' })
      setTimeout(() => {
        send({ type: 'step', task, id: 'star', status: 'done' })
        send({ type: 'done', task, ok: true, summary: `Starred octo/helm. Answer was ${message.decision}.` })
      }, 300)
      break
    case 'stop':
      send({ type: 'done', task, ok: false, error: 'Stopped' })
      break
  }
}

process.stdin.on('data', chunk => {
  buffer = Buffer.concat([buffer, chunk])
  while (buffer.length >= 4) {
    const length = buffer.readUInt32LE(0)
    if (buffer.length < 4 + length) return
    const message = JSON.parse(buffer.subarray(4, 4 + length).toString('utf8'))
    buffer = buffer.subarray(4 + length)
    if (message.type === 'screenshot') screenshot(message, length)
    else agent(message)
  }
})
