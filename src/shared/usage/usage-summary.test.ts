import { describe, expect, it } from 'vitest'
import { createEmptyRateLimitState } from '../rate-limit-state-factory'
import type { ProviderRateLimits, RateLimitState } from '../rate-limit-types'
import { summarizeRateLimits } from './usage-summary'

function stateWith(partial: Partial<RateLimitState>): RateLimitState {
  return { ...createEmptyRateLimitState(), ...partial }
}

const BLANK = { session: null, weekly: null, updatedAt: 0, error: null, status: 'ok' as const }

function claude(partial: Partial<ProviderRateLimits>): ProviderRateLimits {
  return { provider: 'claude', ...BLANK, ...partial }
}

describe('summarizeRateLimits', () => {
  it('keeps the pools a provider reports, with their reset times', () => {
    const summary = summarizeRateLimits(
      stateWith({
        claude: claude({
          planType: 'max',
          session: {
            usedPercent: 42,
            windowMinutes: 300,
            resetsAt: 1_700_000_000_000,
            resetDescription: '2:30 PM'
          },
          weekly: {
            usedPercent: 7,
            windowMinutes: 10_080,
            resetsAt: null,
            resetDescription: 'Thu'
          }
        })
      })
    )
    expect(summary.providers).toEqual([
      {
        id: 'claude',
        planType: 'max',
        pools: [
          { kind: '5h', usedPercent: 42, resetsAt: 1_700_000_000_000, resetDescription: '2:30 PM' },
          { kind: 'weekly', usedPercent: 7, resetsAt: null, resetDescription: 'Thu' }
        ]
      }
    ])
  })

  it('names a per-model pool so the phone can label it', () => {
    const summary = summarizeRateLimits(
      stateWith({
        gemini: {
          provider: 'gemini',
          ...BLANK,
          buckets: [
            {
              name: 'Pro',
              usedPercent: 10,
              windowMinutes: 1440,
              resetsAt: null,
              resetDescription: null
            }
          ]
        }
      })
    )
    expect(summary.providers[0]?.pools).toEqual([
      { kind: 'named', name: 'Pro', usedPercent: 10, resetsAt: null, resetDescription: null }
    ])
  })

  it('pulls a burst past the top back to 100 so the bar cannot overflow', () => {
    const summary = summarizeRateLimits(
      stateWith({
        claude: claude({
          session: {
            usedPercent: 140,
            windowMinutes: 300,
            resetsAt: null,
            resetDescription: null
          }
        })
      })
    )
    expect(summary.providers[0]?.pools[0]?.usedPercent).toBe(100)
  })

  it('leaves out a provider that reports nothing usable', () => {
    const summary = summarizeRateLimits(
      stateWith({
        claude: claude({
          session: {
            usedPercent: Number.NaN,
            windowMinutes: 300,
            resetsAt: null,
            resetDescription: null
          }
        })
      })
    )
    expect(summary.providers).toEqual([])
  })

  it('answers an empty list when nothing is signed in', () => {
    expect(summarizeRateLimits(createEmptyRateLimitState())).toEqual({ providers: [] })
  })
})
