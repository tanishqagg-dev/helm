// ToolError is what tools throw for problems the agent can act on. The message
// says what went wrong; the hint says what to do next. Both reach the agent.
export class ToolError extends Error {
  constructor(message: string, readonly hint?: string) {
    super(message)
  }
}

export function errorText(e: unknown): string {
  if (e instanceof ToolError) return e.hint ? `${e.message}\nHint: ${e.hint}` : e.message
  if (e instanceof Error) return e.message
  return String(e)
}
