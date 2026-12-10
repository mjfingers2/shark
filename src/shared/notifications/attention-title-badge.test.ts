import { describe, expect, it } from 'vitest'
import { badgedCount, badgedTitle, strippedTitle } from './attention-title-badge'

describe('badgedTitle', () => {
  it('marks one finish with a dot and more with a count', () => {
    expect(badgedTitle('Shark', 1)).toBe('● Shark')
    expect(badgedTitle('Shark', 3)).toBe('● (3) Shark')
  })

  it('does not stack badges when the title already has one', () => {
    expect(badgedTitle('● (2) Shark', 3)).toBe('● (3) Shark')
  })

  it('puts the plain title back at zero', () => {
    expect(badgedTitle('● (2) Shark', 0)).toBe('Shark')
  })
})

describe('badgedCount', () => {
  it('reads the count back off the title', () => {
    expect(badgedCount('Shark')).toBe(0)
    expect(badgedCount('● Shark')).toBe(1)
    expect(badgedCount('● (4) Shark')).toBe(4)
  })
})

describe('strippedTitle', () => {
  it('leaves a title that was never badged alone', () => {
    expect(strippedTitle('Shark — Maze-tycoon')).toBe('Shark — Maze-tycoon')
  })
})
