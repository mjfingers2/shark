import { describe, expect, it } from 'vitest'
import {
  usageBarFraction,
  usagePercentText,
  usagePoolLabelKey,
  usageProviderName,
  usageResetText
} from './usage-labels'
import type { UsagePool } from './usage-summary'

function pool(partial: Partial<UsagePool>): UsagePool {
  return { kind: '5h', usedPercent: 0, resetsAt: null, resetDescription: null, ...partial }
}

const NOW = 1_700_000_000_000

describe('usageProviderName', () => {
  it('gives each provider the name people know it by', () => {
    expect(usageProviderName('claude')).toBe('Claude')
    expect(usageProviderName('opencode-go')).toBe('OpenCode Go')
  })
})

describe('usagePoolLabelKey', () => {
  it('names the windows the phone knows', () => {
    expect(usagePoolLabelKey(pool({ kind: 'weekly' }))?.fallback).toBe('This week')
  })

  it('leaves a per-model pool to its own name', () => {
    expect(usagePoolLabelKey(pool({ kind: 'named', name: 'Pro' }))).toBeNull()
  })
})

describe('usageBarFraction and usagePercentText', () => {
  it('turns a percent into a bar width and a round number', () => {
    expect(usageBarFraction(pool({ usedPercent: 42.4 }))).toBeCloseTo(0.424, 5)
    expect(usagePercentText(pool({ usedPercent: 42.4 }))).toBe('42%')
  })

  it('keeps the bar inside its track for a strange number', () => {
    expect(usageBarFraction(pool({ usedPercent: 250 }))).toBe(1)
    expect(usageBarFraction(pool({ usedPercent: -5 }))).toBe(0)
  })
})

describe('usageResetText', () => {
  it('counts minutes for a window about to reset', () => {
    expect(usageResetText(pool({ resetsAt: NOW + 25 * 60_000 }), NOW)).toBe('25m')
  })

  it('counts hours and minutes within a day', () => {
    expect(usageResetText(pool({ resetsAt: NOW + 150 * 60_000 }), NOW)).toBe('2h 30m')
    expect(usageResetText(pool({ resetsAt: NOW + 120 * 60_000 }), NOW)).toBe('2h')
  })

  it('counts days for a weekly window', () => {
    expect(usageResetText(pool({ resetsAt: NOW + 50 * 3_600_000 }), NOW)).toBe('2d')
  })

  it('falls back to what the provider said when there is no time', () => {
    expect(usageResetText(pool({ resetDescription: 'Thu' }), NOW)).toBe('Thu')
  })

  it('says nothing once the reset has passed', () => {
    expect(usageResetText(pool({ resetsAt: NOW - 60_000 }), NOW)).toBeNull()
  })
})
