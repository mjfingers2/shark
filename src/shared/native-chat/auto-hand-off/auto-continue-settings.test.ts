import { describe, expect, it } from 'vitest'
import { autoContinuesWhenContextFills } from './auto-continue-settings'

describe('autoContinuesWhenContextFills', () => {
  it('carries on by itself when the user has never chosen', () => {
    expect(autoContinuesWhenContextFills({})).toBe(true)
  })

  it('waits for the button once the user turns it off', () => {
    expect(autoContinuesWhenContextFills({ autoContinueWhenContextFills: false })).toBe(false)
  })

  it('carries on when the user turns it back on', () => {
    expect(autoContinuesWhenContextFills({ autoContinueWhenContextFills: true })).toBe(true)
  })
})
