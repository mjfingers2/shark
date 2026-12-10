import { describe, expect, it } from 'vitest'

import { insetsUnderFloatingCard } from './page-safe-area-insets'

const NONE = { top: 0, right: 0, bottom: 0, left: 0 }

describe('insetsUnderFloatingCard', () => {
  it('reads the card cover as the page’s left side', () => {
    expect(insetsUnderFloatingCard({ ...NONE, top: 24 }, 320)).toEqual({
      top: 24,
      right: 0,
      bottom: 0,
      left: 320
    })
  })

  it('keeps a wider cutout the card does not reach past', () => {
    expect(insetsUnderFloatingCard({ ...NONE, left: 44 }, 20).left).toBe(44)
  })

  it('leaves the insets alone without a card', () => {
    const insets = { ...NONE, left: 12 }
    expect(insetsUnderFloatingCard(insets, 0)).toBe(insets)
    expect(insetsUnderFloatingCard(insets, Number.NaN)).toBe(insets)
  })
})
