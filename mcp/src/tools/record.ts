// record: a video (MP4) and GIF of what happens in a tab, from Chromium's
// screencast, with click markers. ffmpeg (if installed) assembles them; the
// result includes a contact sheet so the agent can see the run too.
import { z } from 'zod'
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { tool, tabArg, lines, type ToolResult } from './registry.js'
import { ToolError } from '../util/errors.js'
import { bytes } from '../util/text.js'
import type { Tab } from '../browser/tab.js'

interface Frame { data: string; t: number }
export interface Recording { frames: Frame[]; started: number; off: () => void; dir: string; dropped: number }

const MAX_FRAMES = 3000

function ffmpegPath(): string | null {
  for (const p of [process.env.HELM_MCP_FFMPEG, '/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg', '/usr/bin/ffmpeg']) if (p && existsSync(p)) return p
  return null
}

function ffmpeg(bin: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => execFile(bin, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { timeout: 180_000 }, (e, _o, err) => e ? reject(new Error(String(err || e.message).slice(0, 400))) : resolve()))
}

/** Shows a short ripple where a click lands, only while recording. */
export async function markClick(tab: Tab, x: number, y: number) {
  if (!tab.recording) return
  await tab.evaluate(`(() => {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:${Math.round(x) - 14}px;top:${Math.round(y) - 14}px;width:28px;height:28px;border-radius:50%;border:3px solid #ff7a1a;background:rgba(255,122,26,.25);z-index:2147483647;pointer-events:none;transition:transform .5s,opacity .5s';
    (document.body || document.documentElement).appendChild(d);
    requestAnimationFrame(() => { d.style.transform = 'scale(1.8)'; d.style.opacity = '0' });
    setTimeout(() => d.remove(), 600);
  })()`, { world: 'isolated', timeoutMs: 1000 }).catch(() => {})
}

tool({
  name: 'record',
  title: 'Record a video',
  toolset: 'page',
  description: 'Records what happens in a tab, as an MP4 and an animated GIF with click markers (start, do the work, stop). stop returns the file paths and a contact sheet of frames so you can check the run. Needs ffmpeg for the video files; without it the frames are saved as JPEGs.',
  schema: {
    action: z.enum(['start', 'stop']),
    tab: tabArg,
    path: z.string().optional().describe('stop: folder or file path (without extension) for the output. Default: a temp folder.'),
    format: z.enum(['both', 'mp4', 'gif']).optional().describe('stop: which files (default both).'),
    maxWidth: z.number().int().min(320).max(2560).optional().describe('start: frame width (default 1280).'),
  },
  async handler(a, ctx): Promise<ToolResult | string> {
    const t = await ctx.helm.tab(a.tab)
    const s = await t.attach()
    if (a.action === 'start') {
      if (t.recording) throw new ToolError(`${t.handle} is already recording.`, 'Call record action=stop first.')
      const rec: Recording = { frames: [], started: Date.now(), dir: '', dropped: 0, off: () => {} }
      rec.off = s.on('Page.screencastFrame', (f) => {
        s.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {})
        if (rec.frames.length >= MAX_FRAMES) { rec.dropped++; return }
        rec.frames.push({ data: f.data, t: f.metadata?.timestamp ? f.metadata.timestamp * 1000 : Date.now() })
      })
      t.recording = rec
      await s.send('Page.startScreencast', { format: 'jpeg', quality: 75, maxWidth: a.maxWidth ?? 1280, maxHeight: Math.round((a.maxWidth ?? 1280) * 0.75), everyNthFrame: 1 })
      // Ask for a first frame even if nothing moves.
      await t.evaluate('void 0', { world: 'isolated' }).catch(() => {})
      return `Recording ${t.handle}. Do the work, then call record action=stop.`
    }
    const rec = t.recording
    if (!rec) throw new ToolError(`${t.handle} is not recording.`, 'Call record action=start first.')
    await s.send('Page.stopScreencast').catch(() => {})
    rec.off()
    t.recording = undefined
    const secs = (Date.now() - rec.started) / 1000
    if (!rec.frames.length) throw new ToolError('No frames came in: the tab did not paint while recording.', 'Keep the tab visible (tab_focus) while recording.')
    const base = a.path ? a.path.replace(/\.(mp4|gif)$/i, '') : join(tmpdir(), `helm-recording-${t.handle}-${Date.now()}`)
    const dir = base + '-frames'
    mkdirSync(dir, { recursive: true })
    // Frames arrive only when the page changes: hold each until the next.
    const list: string[] = []
    rec.frames.forEach((f, i) => {
      const name = `f${String(i).padStart(5, '0')}.jpg`
      writeFileSync(join(dir, name), Buffer.from(f.data, 'base64'))
      const next = rec.frames[i + 1]?.t ?? (rec.started + secs * 1000)
      const dur = Math.min(5, Math.max(0.04, (next - f.t) / 1000))
      list.push(`file '${name}'`, `duration ${dur.toFixed(3)}`)
    })
    list.push(`file 'f${String(rec.frames.length - 1).padStart(5, '0')}.jpg'`)
    writeFileSync(join(dir, 'frames.txt'), list.join('\n'))
    const bin = ffmpegPath()
    if (!bin) return lines(`Recorded ${rec.frames.length} frames over ${secs.toFixed(1)} s, saved as JPEGs in ${dir}.`, 'Install ffmpeg (brew install ffmpeg) to get MP4 and GIF files.')
    const fmt = a.format ?? 'both'
    const made: string[] = []
    const input = ['-f', 'concat', '-safe', '0', '-i', join(dir, 'frames.txt')]
    if (fmt !== 'gif') {
      await ffmpeg(bin, [...input, '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-movflags', '+faststart', '-r', '30', base + '.mp4'])
      made.push(base + '.mp4')
    }
    if (fmt !== 'mp4') {
      await ffmpeg(bin, [...input, '-vf', 'fps=10,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer', base + '.gif'])
      made.push(base + '.gif')
    }
    // A contact sheet of up to 6 frames, so the agent can check the run.
    const sheet = base + '-sheet.jpg'
    const step = Math.max(1, Math.floor(rec.frames.length / 6))
    await ffmpeg(bin, ['-i', join(dir, 'f%05d.jpg'), '-vf', `select='not(mod(n\\,${step}))',scale=480:-1,tile=3x2:padding=6:color=white`, '-frames:v', '1', '-q:v', '4', sheet]).catch(() => {})
    const content: ToolResult['content'] = [{ type: 'text', text: lines(`Recorded ${secs.toFixed(1)} s (${rec.frames.length} frames${rec.dropped ? `, ${rec.dropped} dropped` : ''}) of ${t.handle}:`, made.map(p => `- ${p} (${bytes(readFileSync(p).length)})`)) }]
    if (existsSync(sheet)) content.push({ type: 'image', data: readFileSync(sheet).toString('base64'), mimeType: 'image/jpeg' })
    return { content }
  },
})
