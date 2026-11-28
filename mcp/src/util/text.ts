export function truncate(s: string, max: number): string {
  if (s.length <= max) return s
  return s.slice(0, Math.max(0, max - 1)) + '…'
}

export function oneLine(s: string): string {
  return s.replace(/\s+/g, ' ').trim()
}

export function quote(s: string): string {
  return JSON.stringify(s)
}

/** Glob with * and ? (the same syntax CDP's Fetch patterns use). */
export function globToRegExp(glob: string): RegExp {
  let re = ''
  for (const ch of glob) {
    if (ch === '*') re += '.*'
    else if (ch === '?') re += '.'
    else re += ch.replace(/[.+^${}()|[\]\\/]/g, '\\$&')
  }
  return new RegExp('^' + re + '$', 'i')
}

export function bytes(n: number | undefined): string {
  if (n === undefined || n < 0 || Number.isNaN(n)) return '?'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

export function shortUrl(url: string, max = 100): string {
  return truncate(url.replace(/^https?:\/\//, ''), max)
}
