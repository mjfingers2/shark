import type {
  ProviderRateLimits,
  RateLimitState,
  RateLimitWindow
} from '../rate-limit-types'

// Shark: the phone shows how much of each plan is used. The desktop's rate-limit state carries far
// more than a small screen needs, so this cuts it down to "provider → pool → percent and reset".
// Pure on purpose: the RPC shell only reads the state and hands it here.

export type UsagePool = {
  /** What the pool covers, e.g. '5h' or 'weekly'; the phone turns it into words. */
  kind: '5h' | 'weekly' | 'weekly-fable' | 'monthly' | 'named'
  /** The provider's own name, for a named pool. */
  name?: string
  usedPercent: number
  resetsAt: number | null
  resetDescription: string | null
}

export type UsageProvider = {
  id: ProviderRateLimits['provider']
  planType: string | null
  pools: UsagePool[]
}

export type UsageSummary = { providers: UsageProvider[] }

function readPool(kind: UsagePool['kind'], window: RateLimitWindow | null | undefined): UsagePool | null {
  if (!window || !Number.isFinite(window.usedPercent)) {
    return null
  }
  return {
    kind,
    // Why: a provider can report past 100 after a burst; the phone's bar should not overflow.
    usedPercent: Math.min(100, Math.max(0, window.usedPercent)),
    resetsAt: window.resetsAt,
    resetDescription: window.resetDescription
  }
}

function readProvider(limits: ProviderRateLimits | null): UsageProvider | null {
  if (!limits) {
    return null
  }
  const pools: UsagePool[] = []
  for (const [kind, window] of [
    ['5h', limits.session],
    ['weekly', limits.weekly],
    ['weekly-fable', limits.fableWeekly],
    ['monthly', limits.monthly]
  ] as const) {
    const pool = readPool(kind, window)
    if (pool) {
      pools.push(pool)
    }
  }
  for (const bucket of limits.buckets ?? []) {
    const pool = readPool('named', bucket)
    if (pool) {
      pools.push({ ...pool, name: bucket.name })
    }
  }
  // Why: a provider that is signed in but reports nothing would be an empty row on the phone.
  return pools.length === 0
    ? null
    : { id: limits.provider, planType: limits.planType ?? null, pools }
}

/** Everything the phone needs to draw the usage screen, and nothing else. */
export function summarizeRateLimits(state: RateLimitState): UsageSummary {
  const providers: UsageProvider[] = []
  for (const limits of [
    state.claude,
    state.codex,
    state.gemini,
    state.antigravity,
    state.cursor,
    state.grok,
    state.kimi,
    state.minimax,
    state.opencodeGo,
    state.zcode,
    state.muse
  ]) {
    const provider = readProvider(limits)
    if (provider) {
      providers.push(provider)
    }
  }
  return { providers }
}
