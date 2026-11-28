// Element refs ("e12") handed to the agent in snapshots.
//
// A ref points at a DOM node by backend node id, plus a fingerprint (frame,
// role, accessible name, and its index among equal fingerprints). The same
// node keeps its ref across snapshots. When a framework re-renders and the
// node is replaced, the next snapshot gives the replacement the old ref if
// the fingerprint matches, and an action on a stale ref re-finds the node by
// fingerprint (see locate.ts). Navigation clears all refs.

export interface RefEntry {
  ref: string
  backendNodeId: number
  sessionId: string
  frameId: string
  role: string
  name: string
  /** Index among nodes with the same frame, role and name (-1 if unknown). */
  nth: number
  /** How many such nodes the last full snapshot saw. */
  total?: number
  epoch: number
}

export interface RefCandidate {
  backendNodeId: number
  sessionId: string
  frameId: string
  role: string
  name: string
  nth: number
  total?: number
}

export class RefRegistry {
  private byRef = new Map<string, RefEntry>()
  private byNode = new Map<string, string>()
  private counter = 0
  epoch = 0

  reset(epoch: number) {
    this.byRef.clear()
    this.byNode.clear()
    this.epoch = epoch
  }

  get(ref: string): RefEntry | undefined { return this.byRef.get(ref) }
  get size() { return this.byRef.size }

  /** The ref for a node if it already has one. */
  refFor(sessionId: string, backendNodeId: number): string | undefined {
    return this.byNode.get(sessionId + ':' + backendNodeId)
  }

  /** Re-points a ref after re-resolution. */
  repoint(ref: string, backendNodeId: number, sessionId: string) {
    const e = this.byRef.get(ref)
    if (!e) return
    this.byNode.delete(e.sessionId + ':' + e.backendNodeId)
    e.backendNodeId = backendNodeId
    e.sessionId = sessionId
    this.byNode.set(sessionId + ':' + backendNodeId, ref)
  }

  /**
   * Assigns refs for one snapshot. `complete` means the snapshot covered the
   * whole page, so refs whose nodes are absent are orphans that may be
   * re-used by a node with the same fingerprint.
   */
  assign(cands: RefCandidate[], complete: boolean): string[] {
    const out: string[] = new Array(cands.length)
    const unmatched: number[] = []
    const seen = new Set<string>()
    cands.forEach((c, i) => {
      const key = c.sessionId + ':' + c.backendNodeId
      const ref = this.byNode.get(key)
      if (ref) {
        const e = this.byRef.get(ref)!
        e.role = c.role; e.name = c.name; e.frameId = c.frameId
        // Partial snapshots (viewport, subtree) count only part of the page.
        if (complete) { e.nth = c.nth; e.total = c.total }
        out[i] = ref
        seen.add(ref)
      } else unmatched.push(i)
    })
    let orphans: Map<string, string> | undefined
    if (complete && unmatched.length) {
      orphans = new Map()
      for (const e of this.byRef.values()) if (!seen.has(e.ref)) orphans.set(fp(e), e.ref)
    }
    for (const i of unmatched) {
      const c = cands[i]
      const key = c.sessionId + ':' + c.backendNodeId
      const orphan = orphans?.get(fp(c))
      if (orphan) {
        orphans!.delete(fp(c))
        const e = this.byRef.get(orphan)!
        this.byNode.delete(e.sessionId + ':' + e.backendNodeId)
        Object.assign(e, c)
        this.byNode.set(key, orphan)
        out[i] = orphan
        continue
      }
      const ref = 'e' + (++this.counter)
      this.byRef.set(ref, { ref, epoch: this.epoch, ...c, ...(complete ? {} : { nth: -1, total: undefined }) })
      this.byNode.set(key, ref)
      out[i] = ref
    }
    return out
  }
}

// Includes the count, so a list that lost a row never hands a ref to a different row.
const fp = (c: { frameId: string; role: string; name: string; nth: number; total?: number }) => `${c.frameId}|${c.role}|${c.name}|${c.nth}|${c.total ?? '?'}`
