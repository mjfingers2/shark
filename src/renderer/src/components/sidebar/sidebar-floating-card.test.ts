import { describe, expect, it } from 'vitest'
import {
  FLOATING_SIDEBAR_COLUMN_CLASS_NAME,
  getSidebarCardClassName,
  getSidebarOuterWidth,
  getTabStripLeftReserve,
  isSidebarOverPanes,
  resolveLeftSidebarLayout
} from './sidebar-floating-card'

describe('FLOATING_SIDEBAR_COLUMN_CLASS_NAME', () => {
  it('stands the glass card from top to bottom over everything, inset and rounded', () => {
    expect(FLOATING_SIDEBAR_COLUMN_CLASS_NAME).toContain('fixed')
    expect(FLOATING_SIDEBAR_COLUMN_CLASS_NAME).toContain('left-2')
    expect(FLOATING_SIDEBAR_COLUMN_CLASS_NAME).toContain('bottom-2')
    expect(FLOATING_SIDEBAR_COLUMN_CLASS_NAME).toContain('rounded-[18px]')
    expect(FLOATING_SIDEBAR_COLUMN_CLASS_NAME).toContain('backdrop-blur-2xl')
    // Clipping would cut off the resize edge that reaches past the card.
    expect(FLOATING_SIDEBAR_COLUMN_CLASS_NAME).not.toContain('overflow-hidden')
  })
})

describe('getSidebarCardClassName', () => {
  it('leaves the list see-through inside the open card, easing it when not dragged', () => {
    const className = getSidebarCardClassName('floating', true, false)
    expect(className).toContain('bg-transparent')
    expect(className).toContain('transition-[width]')
  })

  it('keeps the docked sidebar flat and opaque as before', () => {
    const className = getSidebarCardClassName('docked', true, false)
    expect(className).toContain('bg-worktree-sidebar')
    expect(className).not.toContain('backdrop-blur')
  })

  it('drops the easing while the edge is dragged so the sidebar follows the pointer', () => {
    expect(getSidebarCardClassName('floating', true, true)).not.toContain('transition')
    expect(getSidebarCardClassName('docked', true, true)).not.toContain('transition')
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
    expect(resolveLeftSidebarLayout('floating-all')).toBe('floating-all')
    expect(resolveLeftSidebarLayout(undefined)).toBe('floating')
    expect(resolveLeftSidebarLayout('sideways')).toBe('floating')
  })
})

describe('isSidebarOverPanes', () => {
  it('lays the open floating card over the panes, alone or with the right one', () => {
    expect(isSidebarOverPanes('floating', true)).toBe(true)
    expect(isSidebarOverPanes('floating-all', true)).toBe(true)
  })

  it('keeps a docked or folded sidebar off the panes', () => {
    expect(isSidebarOverPanes('docked', true)).toBe(false)
    expect(isSidebarOverPanes('floating', false)).toBe(false)
  })
})

describe('getTabStripLeftReserve', () => {
  it('keeps the top-left tabs clear of the whole floating card', () => {
    expect(getTabStripLeftReserve('floating', true)).toBe('var(--workspace-sidebar-live-width)')
  })

  it('keeps room only for the small header once the sidebar is folded', () => {
    expect(getTabStripLeftReserve('floating', false)).toBe('var(--collapsed-sidebar-header-width)')
    expect(getTabStripLeftReserve('docked', false)).toBe('var(--collapsed-sidebar-header-width)')
  })

  it('reserves nothing beside an open docked sidebar, which already has its own column', () => {
    expect(getTabStripLeftReserve('docked', true)).toBeNull()
  })
})
