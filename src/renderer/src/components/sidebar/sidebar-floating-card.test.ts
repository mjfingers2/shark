import { describe, expect, it } from 'vitest'
import {
  FLOATING_SIDEBAR_RADIUS_PX,
  getSidebarCardClassName,
  getSidebarOuterWidth,
  resolveLeftSidebarLayout
} from './sidebar-floating-card'

describe('getSidebarCardClassName', () => {
  it('insets, rounds and glazes the open floating card, easing it when not dragged', () => {
    const className = getSidebarCardClassName('floating', true, false)
    expect(className).toContain('m-2')
    expect(className).toContain(`rounded-[${FLOATING_SIDEBAR_RADIUS_PX}px]`)
    expect(className).toContain('backdrop-blur-2xl')
    expect(className).toContain('transition-[width,margin]')
  })

  it('folds the floating card to a flat, gapless strip so it takes no room', () => {
    const className = getSidebarCardClassName('floating', false, false)
    expect(className).toContain('m-0')
    expect(className).toContain('border-0')
    expect(className).not.toContain('rounded-[')
  })

  it('keeps the docked sidebar flat and opaque as before', () => {
    const className = getSidebarCardClassName('docked', true, false)
    expect(className).toContain('bg-worktree-sidebar')
    expect(className).not.toContain('m-2')
    expect(className).not.toContain('rounded-[')
    expect(className).not.toContain('backdrop-blur')
  })

  it('drops the easing while the edge is dragged so the sidebar follows the pointer', () => {
    expect(getSidebarCardClassName('floating', true, true)).not.toContain('transition')
    expect(getSidebarCardClassName('docked', true, true)).not.toContain('transition')
  })
})

describe('FLOATING_SIDEBAR_RADIUS_PX', () => {
  it('rounds more than the old 12px card yet nests inside a 26px window corner by the gap', () => {
    expect(FLOATING_SIDEBAR_RADIUS_PX).toBeGreaterThan(12)
    expect(FLOATING_SIDEBAR_RADIUS_PX + 8).toBe(26)
  })
})

describe('getSidebarOuterWidth', () => {
  it('adds the gap on both sides of an open floating card', () => {
    expect(getSidebarOuterWidth('floating', 280)).toBe(296)
  })

  it('adds nothing for the docked sidebar or a folded one', () => {
    expect(getSidebarOuterWidth('docked', 280)).toBe(280)
    expect(getSidebarOuterWidth('floating', 0)).toBe(0)
  })

  it('treats a broken width as folded', () => {
    expect(getSidebarOuterWidth('floating', Number.NaN)).toBe(0)
    expect(getSidebarOuterWidth('floating', -40)).toBe(0)
  })
})

describe('resolveLeftSidebarLayout', () => {
  it('keeps docked and floats for anything else, including nothing saved', () => {
    expect(resolveLeftSidebarLayout('docked')).toBe('docked')
    expect(resolveLeftSidebarLayout('floating')).toBe('floating')
    expect(resolveLeftSidebarLayout(undefined)).toBe('floating')
    expect(resolveLeftSidebarLayout('sideways')).toBe('floating')
  })
})
