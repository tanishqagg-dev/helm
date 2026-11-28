import { z } from 'zod'
import { tool, tabArg, lines } from './registry.js'
import { ToolError } from '../util/errors.js'

const DEVICES: Record<string, { width: number; height: number; dpr: number; mobile: boolean; touch: boolean; ua?: string }> = {
  'iphone-15': { width: 393, height: 852, dpr: 3, mobile: true, touch: true, ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' },
  'iphone-se': { width: 375, height: 667, dpr: 2, mobile: true, touch: true, ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' },
  'pixel-8': { width: 412, height: 915, dpr: 2.625, mobile: true, touch: true, ua: 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36' },
  'galaxy-s24': { width: 384, height: 832, dpr: 3, mobile: true, touch: true, ua: 'Mozilla/5.0 (Linux; Android 15; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36' },
  'ipad': { width: 820, height: 1180, dpr: 2, mobile: true, touch: true, ua: 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' },
  'laptop': { width: 1366, height: 768, dpr: 1, mobile: false, touch: false },
  'desktop-1080p': { width: 1920, height: 1080, dpr: 1, mobile: false, touch: false },
  'desktop-1440p': { width: 2560, height: 1440, dpr: 1, mobile: false, touch: false },
}

tool({
  name: 'emulate',
  title: 'Emulate device and environment',
  toolset: 'emulation',
  description: `Makes a tab look like another device or place: device presets (${Object.keys(DEVICES).join(', ')}), custom viewport, user agent, geolocation, timezone, locale, dark/light mode, reduced motion, CPU slowdown, touch, or JavaScript off. reset clears everything.`,
  schema: {
    tab: tabArg,
    device: z.enum(Object.keys(DEVICES) as [string, ...string[]]).optional(),
    viewport: z.object({ width: z.number().int().min(100).max(8000), height: z.number().int().min(100).max(8000), deviceScaleFactor: z.number().min(0.5).max(4).optional(), mobile: z.boolean().optional() }).optional(),
    userAgent: z.string().optional(),
    geolocation: z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180), accuracy: z.number().positive().optional() }).optional().describe('Also grants the geolocation permission.'),
    timezone: z.string().optional().describe('IANA zone, e.g. "Asia/Tokyo".'),
    locale: z.string().optional().describe('e.g. "fr-FR" (Intl and navigator.language).'),
    colorScheme: z.enum(['light', 'dark', 'no-preference']).optional(),
    reducedMotion: z.boolean().optional(),
    cpuThrottle: z.number().min(1).max(20).optional().describe('Slow the CPU by this factor (1 = off).'),
    touch: z.boolean().optional(),
    javascriptEnabled: z.boolean().optional(),
    reset: z.boolean().optional().describe('Clear all emulation on this tab first.'),
  },
  async handler(a, ctx) {
    const t = await ctx.helm.tab(a.tab)
    const s = t.session!
    const out: string[] = []
    if (a.reset) {
      await Promise.all([
        s.send('Emulation.clearDeviceMetricsOverride'), s.send('Emulation.clearGeolocationOverride'),
        s.send('Emulation.setTimezoneOverride', { timezoneId: '' }).catch(() => {}), s.send('Emulation.setLocaleOverride', {}).catch(() => {}),
        s.send('Emulation.setEmulatedMedia', { features: [] }), s.send('Emulation.setCPUThrottlingRate', { rate: 1 }),
        s.send('Emulation.setTouchEmulationEnabled', { enabled: false }), s.send('Emulation.setScriptExecutionDisabled', { value: false }),
        s.send('Network.setUserAgentOverride', { userAgent: '' }).catch(() => {}),
      ])
      out.push(`Cleared emulation on ${t.handle}.`)
    }
    const dev = a.device ? DEVICES[a.device] : undefined
    const vp = a.viewport ? { width: a.viewport.width, height: a.viewport.height, dpr: a.viewport.deviceScaleFactor ?? 1, mobile: a.viewport.mobile ?? false } : dev ? { width: dev.width, height: dev.height, dpr: dev.dpr, mobile: dev.mobile } : undefined
    if (vp) {
      await s.send('Emulation.setDeviceMetricsOverride', { width: vp.width, height: vp.height, deviceScaleFactor: vp.dpr, mobile: vp.mobile })
      out.push(`Viewport ${vp.width}x${vp.height} @${vp.dpr}x${vp.mobile ? ' mobile' : ''}.`)
    }
    const ua = a.userAgent ?? dev?.ua
    if (ua) { await s.send('Network.setUserAgentOverride', { userAgent: ua, ...(a.locale ? { acceptLanguage: a.locale } : {}) }); out.push(`User agent: ${ua.slice(0, 80)}…`) }
    const touch = a.touch ?? dev?.touch
    if (touch !== undefined) { await s.send('Emulation.setTouchEmulationEnabled', { enabled: touch, maxTouchPoints: touch ? 5 : 1 }); out.push(`Touch ${touch ? 'on' : 'off'}.`) }
    if (a.geolocation) {
      const origin = (() => { try { return new URL(t.url).origin } catch { return undefined } })()
      await ctx.helm.conn!.send('Browser.grantPermissions', { permissions: ['geolocation'], ...(origin && origin !== 'null' ? { origin } : {}), ...(t.info.browserContextId ? { browserContextId: t.info.browserContextId } : {}) }).catch(() => {})
      await s.send('Emulation.setGeolocationOverride', { latitude: a.geolocation.latitude, longitude: a.geolocation.longitude, accuracy: a.geolocation.accuracy ?? 30 })
      out.push(`Location ${a.geolocation.latitude}, ${a.geolocation.longitude}.`)
    }
    if (a.timezone) {
      try { await s.send('Emulation.setTimezoneOverride', { timezoneId: a.timezone }) } catch (e: any) { throw new ToolError(`Unknown timezone "${a.timezone}".`, 'Use an IANA name like "Europe/Paris".') }
      out.push(`Timezone ${a.timezone}.`)
    }
    if (a.locale) { await s.send('Emulation.setLocaleOverride', { locale: a.locale }); out.push(`Locale ${a.locale}.`) }
    if (a.colorScheme || a.reducedMotion !== undefined) {
      const features = [] as { name: string; value: string }[]
      if (a.colorScheme) features.push({ name: 'prefers-color-scheme', value: a.colorScheme === 'no-preference' ? '' : a.colorScheme })
      if (a.reducedMotion !== undefined) features.push({ name: 'prefers-reduced-motion', value: a.reducedMotion ? 'reduce' : '' })
      await s.send('Emulation.setEmulatedMedia', { features })
      out.push(features.map(f => `${f.name}: ${f.value || 'default'}`).join(', ') + '.')
    }
    if (a.cpuThrottle) { await s.send('Emulation.setCPUThrottlingRate', { rate: a.cpuThrottle }); out.push(`CPU ${a.cpuThrottle}x slower.`) }
    if (a.javascriptEnabled !== undefined) { await s.send('Emulation.setScriptExecutionDisabled', { value: !a.javascriptEnabled }); out.push(`JavaScript ${a.javascriptEnabled ? 'on' : 'off'} (reload to apply).`) }
    if (!out.length) throw new ToolError('Nothing to emulate.', 'Pass device, viewport, userAgent, geolocation, timezone, locale, colorScheme, reducedMotion, cpuThrottle, touch, javascriptEnabled or reset.')
    return lines(`${t.handle}:`, out)
  },
})

const PERMS = ['geolocation', 'notifications', 'camera', 'microphone', 'clipboardReadWrite', 'clipboardSanitizedWrite', 'midi', 'midiSysex', 'backgroundSync', 'sensors', 'storageAccess', 'idleDetection', 'localFonts', 'windowManagement', 'displayCapture', 'paymentHandler', 'protectedMediaIdentifier', 'wakeLockScreen', 'nfc'] as const

tool({
  name: 'permissions',
  title: 'Site permissions',
  toolset: 'emulation',
  description: 'Grants site permissions without the prompt (camera, microphone, notifications, geolocation, clipboard, …) for an origin or every site, or resets them.',
  schema: {
    action: z.enum(['grant', 'reset']),
    permissions: z.array(z.enum(PERMS)).optional(),
    origin: z.string().optional().describe('e.g. https://meet.example.com. Default: the current tab\'s origin.'),
    context: z.string().optional().describe('Browser context name (from contexts).'),
  },
  async handler(a, ctx) {
    const h = ctx.helm
    const conn = await h.ensure()
    const browserContextId = a.context ? h.contextId(a.context) : h.defaultContextId
    if (a.action === 'reset') {
      await conn.send('Browser.resetPermissions', browserContextId ? { browserContextId } : {})
      return 'Permissions reset to their defaults.'
    }
    if (!a.permissions?.length) throw new ToolError('Pass permissions to grant.')
    let origin = a.origin
    if (!origin) { const t = await h.tab(); try { origin = new URL(t.url).origin } catch {} }
    await conn.send('Browser.grantPermissions', { permissions: a.permissions, ...(origin && origin !== 'null' ? { origin } : {}), ...(browserContextId ? { browserContextId } : {}) })
    return `Granted ${a.permissions.join(', ')} to ${origin ?? 'all sites'}.`
  },
})
