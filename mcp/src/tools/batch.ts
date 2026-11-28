// batch: several tool calls in one round trip. Each model turn costs
// seconds; a sign-in is navigate + fill + fill + click, so doing it in one
// call is most of the speed-up for everyday jobs.
import { z } from 'zod'
import { tool, registry, observeArg, type Content, type ToolResult } from './registry.js'
import { ToolError, errorText } from '../util/errors.js'

tool({
  name: 'batch',
  title: 'Run several steps',
  toolset: 'core',
  description: [
    'Runs several tool calls in one go, in order, stopping at the first error. Use it whenever you can see the next steps,',
    'e.g. [navigate to the login page, fill target "Email", fill target "Password", click target "Sign in"].',
    'Each step is {tool, args} with the same args the tool takes. Only the last step reports what changed on the page (observe).',
  ].join(' '),
  schema: {
    steps: z.array(z.object({
      tool: z.string().describe('Tool name, e.g. "click".'),
      args: z.record(z.string(), z.any()).optional().describe('That tool\'s arguments.'),
    })).min(1).max(50),
    continueOnError: z.boolean().optional().describe('Run the remaining steps even if one fails.'),
    observe: observeArg,
  },
  async handler(a, ctx): Promise<ToolResult> {
    const content: Content[] = []
    const out: string[] = []
    let failed = 0
    for (const [i, step] of a.steps.entries()) {
      const def = registry.find(d => d.name === step.tool)
      const n = `${i + 1}. ${step.tool}`
      if (!def || def.name === 'batch') {
        const near = registry.filter(d => d.name.includes(step.tool.split('_')[0])).map(d => d.name).slice(0, 5)
        throw new ToolError(`Step ${i + 1}: no tool "${step.tool}"${def ? ' inside batch' : ''}.`, near.length ? `Did you mean ${near.join(', ')}?` : undefined)
      }
      const last = i === a.steps.length - 1
      const raw: Record<string, unknown> = { ...(step.args ?? {}) }
      // Intermediate steps skip the "what changed" report; the last one gets it.
      if ('observe' in def.schema && raw.observe === undefined) raw.observe = last ? (a.observe ?? 'diff') : 'none'
      const parsed = z.object(def.schema).safeParse(raw)
      if (!parsed.success) {
        const msg = parsed.error.issues.map(x => `${x.path.join('.') || 'args'}: ${x.message}`).join('; ')
        out.push(`${n} failed: bad arguments (${msg})`)
        failed++
        if (!a.continueOnError) { out.push(`Stopped. ${a.steps.length - i - 1} later steps did not run.`); break }
        continue
      }
      try {
        const r = await def.handler(parsed.data, ctx)
        const res: ToolResult = typeof r === 'string' ? { content: [{ type: 'text', text: r }] } : r
        const text = res.content.filter((c): c is { type: 'text'; text: string } => c.type === 'text').map(c => c.text).join('\n')
        out.push(`${n}: ${text}`)
        for (const c of res.content) if (c.type === 'image') content.push(c)
      } catch (e) {
        failed++
        out.push(`${n} failed: ${errorText(e)}`)
        if (!a.continueOnError) { out.push(`Stopped. ${a.steps.length - i - 1} later steps did not run.`); break }
      }
    }
    content.unshift({ type: 'text', text: out.join('\n\n') })
    return { content, isError: failed > 0 && !a.continueOnError }
  },
})
