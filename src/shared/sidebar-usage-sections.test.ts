import { describe, expect, it } from 'vitest'
import type { ProviderRateLimits, RateLimitBucket, RateLimitWindow } from './rate-limit-types'
import { sidebarUsageSections, type SidebarUsageInput } from './sidebar-usage-sections'

function win(usedPercent: number, windowMinutes: number): RateLimitWindow {
  return { usedPercent, windowMinutes, resetsAt: null, resetDescription: null }
}

function limits(
  provider: ProviderRateLimits['provider'],
  extra: Partial<ProviderRateLimits>
): ProviderRateLimits {
  return {
    provider,
    session: null,
    weekly: null,
    updatedAt: 0,
    error: null,
    status: 'ok',
    ...extra
  }
}

function bucket(group: string, usedPercent: number, windowMinutes: number): RateLimitBucket {
  return { ...win(usedPercent, windowMinutes), name: group, group }
}

const EMPTY: SidebarUsageInput = { claude: null, codex: null, gemini: null, antigravity: null }

describe('sidebarUsageSections', () => {
  it('splits the three plans into Claude, Gemini and GPT in that order', () => {
    const sections = sidebarUsageSections({
      claude: limits('claude', { session: win(38, 300), weekly: win(61, 10_080) }),
      codex: limits('codex', { session: win(5, 300), weekly: win(20, 10_080) }),
      gemini: null,
      antigravity: limits('antigravity', {
        buckets: [bucket('Gemini models', 40, 300), bucket('Claude and GPT models', 90, 300)]
      })
    })
    expect(sections.map((section) => section.provider)).toEqual(['claude', 'gemini', 'gpt'])
    expect(sections[0]!.rows.map((row) => row.kind)).toEqual(['session', 'weekly'])
    // Antigravity's Claude/GPT pool is not Gemini usage, so only the Gemini pool shows.
    expect(sections[1]!.rows.map((row) => row.window.usedPercent)).toEqual([40])
    expect(sections[2]!.rows.map((row) => row.window.usedPercent)).toEqual([5, 20])
  })

  it('keeps an empty section when only some plans report usage', () => {
    const sections = sidebarUsageSections({
      ...EMPTY,
      claude: limits('claude', { fableWeekly: win(10, 10_080) })
    })
    expect(sections.map((section) => [section.provider, section.rows.length])).toEqual([
      ['claude', 1],
      ['gemini', 0],
      ['gpt', 0]
    ])
    expect(sections[0]!.rows[0]!.kind).toBe('fable')
  })

  it('falls back to the Gemini CLI plan when Antigravity has no Gemini pool', () => {
    const sections = sidebarUsageSections({
      ...EMPTY,
      gemini: limits('gemini', { session: win(7, 300) }),
      antigravity: limits('antigravity', { buckets: [bucket('Claude and GPT models', 50, 300)] })
    })
    expect(sections[1]!.rows.map((row) => [row.kind, row.window.usedPercent])).toEqual([
      ['session', 7]
    ])
  })

  it('names an unknown-length Gemini pool by its own label, shortest window first', () => {
    const sections = sidebarUsageSections({
      ...EMPTY,
      antigravity: limits('antigravity', {
        buckets: [
          { ...bucket('Gemini Pro', 30, 0), windowName: 'Daily Limit Remaining' },
          bucket('Gemini Pro', 60, 10_080),
          bucket('Gemini Pro', 10, 300)
        ]
      })
    })
    expect(sections[1]!.rows.map((row) => [row.kind, row.label])).toEqual([
      ['session', 'Gemini Pro'],
      ['weekly', 'Gemini Pro'],
      ['pool', 'Gemini Pro · Daily']
    ])
  })

  it('shows nothing at all before any plan reports usage', () => {
    expect(sidebarUsageSections(EMPTY)).toEqual([])
    expect(sidebarUsageSections(null)).toEqual([])
  })
})
