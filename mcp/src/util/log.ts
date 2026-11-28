// stdout carries MCP messages, so everything human-readable goes to stderr
// (and, with HELM_MCP_LOG=/path, to a file).
import { appendFileSync } from 'node:fs'

const file = process.env.HELM_MCP_LOG
const debugOn = !!process.env.HELM_MCP_DEBUG

function write(level: string, args: unknown[]) {
  const line = `[helm-mcp ${new Date().toISOString().slice(11, 23)} ${level}] ` + args.map(a => a instanceof Error ? (a.stack ?? a.message) : typeof a === 'string' ? a : JSON.stringify(a)).join(' ')
  if (file) { try { appendFileSync(file, line + '\n') } catch {} }
  if (level !== 'debug' || debugOn) process.stderr.write(line + '\n')
}

export const log = {
  info: (...a: unknown[]) => write('info', a),
  warn: (...a: unknown[]) => write('warn', a),
  error: (...a: unknown[]) => write('error', a),
  debug: (...a: unknown[]) => { if (debugOn || file) write('debug', a) },
}
