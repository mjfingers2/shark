import type { UsagePool, UsageProvider } from './usage-summary'

// Shark: turns the usage summary into the words and numbers a small screen shows. Pure, so the
// phone's screen stays a thin drawing of it.

const PROVIDER_NAMES: Record<UsageProvider['id'], string> = {
  claude: 'Claude',
  codex: 'Codex',
  gemini: 'Gemini',
  antigravity: 'Antigravity',
  cursor: 'Cursor',
  grok: 'Grok',
  kimi: 'Kimi',
  minimax: 'MiniMax',
  'opencode-go': 'OpenCode Go',
  zcode: 'ZCode',
  muse: 'Muse'
}

export function usageProviderName(id: UsageProvider['id']): string {
  return PROVIDER_NAMES[id] ?? id
}

/** The pool's own name when it has one, otherwise a key the screen translates. */
export function usagePoolLabelKey(pool: UsagePool): { key: string; fallback: string } | null {
  switch (pool.kind) {
    case '5h':
      return { key: 'usage.pool.session', fallback: '5 hours' }
    case 'weekly':
      return { key: 'usage.pool.weekly', fallback: 'This week' }
    case 'weekly-fable':
      return { key: 'usage.pool.weeklyFable', fallback: 'This week (Fable)' }
    case 'monthly':
      return { key: 'usage.pool.monthly', fallback: 'This month' }
    case 'named':
      return null
  }
}

/** 0–1, for the width of the bar. */
export function usageBarFraction(pool: UsagePool): number {
  return Math.min(1, Math.max(0, pool.usedPercent / 100))
}

/** Whole percent, so the phone never shows a long decimal. */
export function usagePercentText(pool: UsagePool): string {
  return `${Math.round(pool.usedPercent)}%`
}

/**
 * How much is left and when it comes back, in one line. `now` is passed in so the same minute
 * always reads the same way in a test.
 */
export function usageResetText(pool: UsagePool, now: number): string | null {
  if (pool.resetsAt === null) {
    return pool.resetDescription
  }
  const minutes = Math.round((pool.resetsAt - now) / 60_000)
  if (minutes <= 0) {
    return null
  }
  if (minutes < 60) {
    return `${minutes}m`
  }
  const hours = Math.floor(minutes / 60)
  if (hours < 24) {
    const rest = minutes % 60
    return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`
  }
  return `${Math.floor(hours / 24)}d`
}
