import { describe, expect, it } from 'vitest'
import {
  FLOATING_RIGHT_SIDEBAR_CLASS_NAME,
  getFloatingRightCardWidth,
  isRightSidebarOverPanes
} from './right-sidebar-floating-card'

describe('isRightSidebarOverPanes', () => {
  it('floats the open right sidebar only when everything floats', () => {
    expect(isRightSidebarOverPanes('floating-all', true)).toBe(true)
    expect(isRightSidebarOverPanes('floating', true)).toBe(false)
    expect(isRightSidebarOverPanes('docked', true)).toBe(false)
  })

  it('takes nothing over the panes while the right sidebar is closed', () => {
    expect(isRightSidebarOverPanes('floating-all', false)).toBe(false)
  })
})

describe('getFloatingRightCardWidth', () => {
  it('adds both gaps to an open panel', () => {
    expect(getFloatingRightCardWidth(350)).toBe(366)
  })

  it('takes nothing for a closed or broken width', () => {
    expect(getFloatingRightCardWidth(0)).toBe(0)
    expect(getFloatingRightCardWidth(Number.NaN)).toBe(0)
  })
})

describe('FLOATING_RIGHT_SIDEBAR_CLASS_NAME', () => {
  it('stands the right card inset from the window edge, rounded and glazed', () => {
    expect(FLOATING_RIGHT_SIDEBAR_CLASS_NAME).toContain('right-2')
    expect(FLOATING_RIGHT_SIDEBAR_CLASS_NAME).toContain('rounded-[18px]')
    expect(FLOATING_RIGHT_SIDEBAR_CLASS_NAME).toContain('backdrop-blur-2xl')
    // Clipping would cut off the resize edge that reaches past the card.
    expect(FLOATING_RIGHT_SIDEBAR_CLASS_NAME).not.toContain('overflow-hidden')
  })
})
