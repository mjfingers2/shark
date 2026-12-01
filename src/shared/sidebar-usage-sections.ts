// Why (Shark): the sidebar's usage block shows each plan on its own — Claude, Gemini and GPT —
// so a long task can see which one still has room before switching models.

import type { ProviderRateLimits, RateLimitBucket, RateLimitWindow } from './rate-limit-types'

export type SidebarUsageInput = {
  claude: ProviderRateLimits | null
  codex: ProviderRateLimits | null
  gemini: ProviderRateLimits | null
  antigravity: ProviderRateLimits | null
}

export type SidebarUsageRow = {
  id: string
  /** session = 5 h, weekly = 7 d, fable = Claude's Fable week, pool = any other named window. */
  kind: 'session' | 'weekly' | 'fable' | 'pool'
  /** The pool's own name (Gemini model groups); the renderer words the plain windows itself. */
  label: string | null
  window: RateLimitWindow
}

export type SidebarUsageSection = {
  provider: 'claude' | 'gemini' | 'gpt'
  rows: SidebarUsageRow[]
}

const SESSION_MINUTES = 300
const WEEKLY_MINUTES = 10_080

function planRows(limits: ProviderRateLimits | null): SidebarUsageRow[] {
  if (!limits) {
    return []
  }
  const rows: SidebarUsageRow[] = []
  if (limits.session) {
    rows.push({ id: 'session', kind: 'session', label: null, window: limits.session })
  }
  if (limits.weekly) {
    rows.push({ id: 'weekly', kind: 'weekly', label: null, window: limits.weekly })
  }
  if (limits.fableWeekly) {
    rows.push({ id: 'fable', kind: 'fable', label: null, window: limits.fableWeekly })
  }
  return rows
}

// Shortest window first; an unknown length (0) goes last.
function windowOrder(bucket: RateLimitBucket): number {
  return bucket.windowMinutes > 0 ? bucket.windowMinutes : Number.MAX_SAFE_INTEGER
}

function poolRows(buckets: readonly RateLimitBucket[]): SidebarUsageRow[] {
  return [...buckets]
    .sort((a, b) => windowOrder(a) - windowOrder(b))
    .map((bucket, index) => {
      const group = bucket.group ?? bucket.name
      if (bucket.windowMinutes === SESSION_MINUTES || bucket.windowMinutes === WEEKLY_MINUTES) {
        const kind = bucket.windowMinutes === SESSION_MINUTES ? 'session' : 'weekly'
        return { id: `pool:${index}`, kind, label: group, window: bucket }
      }
      const windowName = (bucket.windowName ?? '').replace(/\s*limit remaining$/i, '').trim()
      const label = windowName ? `${group} · ${windowName}` : group
      return { id: `pool:${index}`, kind: 'pool', label, window: bucket }
    })
}

/** Antigravity's Gemini pools (its Claude/GPT pool is not Gemini), else the Gemini CLI's plan. */
function geminiRows(input: SidebarUsageInput): SidebarUsageRow[] {
  const pools = (input.antigravity?.buckets ?? []).filter((bucket) =>
    /gemini/i.test(bucket.group ?? bucket.name)
  )
  if (pools.length > 0) {
    return poolRows(pools)
  }
  const cli = input.gemini
  return [...planRows(cli), ...poolRows(cli?.buckets ?? [])]
}

/** The three plans' meters in a fixed order, or none until at least one plan reports usage. */
export function sidebarUsageSections(input: SidebarUsageInput | null): SidebarUsageSection[] {
  if (!input) {
    return []
  }
  const sections: SidebarUsageSection[] = [
    { provider: 'claude', rows: planRows(input.claude) },
    { provider: 'gemini', rows: geminiRows(input) },
    { provider: 'gpt', rows: planRows(input.codex) }
  ]
  return sections.some((section) => section.rows.length > 0) ? sections : []
}
