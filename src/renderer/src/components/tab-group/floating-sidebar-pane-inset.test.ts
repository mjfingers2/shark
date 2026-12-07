import { describe, expect, it } from 'vitest'
import {
  getFloatingRightCardContentInset,
  getFloatingSidebarContentInset
} from './floating-sidebar-pane-inset'

describe('getFloatingSidebarContentInset', () => {
  it('pads a pane at the window edge by the whole card width', () => {
    expect(getFloatingSidebarContentInset(0)).toBe(
      'max(0px, calc(var(--workspace-sidebar-live-width, 0px) - 0px))'
    )
  })

  it('pads a pane that starts partway under the card only by what the card still covers', () => {
    expect(getFloatingSidebarContentInset(120.4)).toContain('- 120px))')
  })

  it('treats a broken or negative position as the window edge', () => {
    expect(getFloatingSidebarContentInset(Number.NaN)).toContain('- 0px))')
    expect(getFloatingSidebarContentInset(-30)).toContain('- 0px))')
  })
})

describe('getFloatingRightCardContentInset', () => {
  it('pads a pane at the right window edge by the whole right card', () => {
    expect(getFloatingRightCardContentInset(0)).toBe(
      'max(0px, calc(var(--shark-right-card-width, 0px) - 0px))'
    )
  })

  it('pads a pane ending short of the edge only by what the card still covers', () => {
    expect(getFloatingRightCardContentInset(40.6)).toContain('- 41px))')
  })

  it('treats a broken or negative gap as the window edge', () => {
    expect(getFloatingRightCardContentInset(Number.NaN)).toContain('- 0px))')
    expect(getFloatingRightCardContentInset(-5)).toContain('- 0px))')
  })
})
