import { describe, expect, it } from 'vitest'
import { clampSidebarToWindow, FLOATING_SIDEBAR_GAP } from './host-sidebar-geometry'
import { HOST_SIDEBAR_MAX_WIDTH, HOST_SIDEBAR_MIN_WIDTH } from '../storage/preferences'

describe('clampSidebarToWindow', () => {
  it('keeps a chosen width that fits a wide window', () => {
    expect(clampSidebarToWindow(340.4, 1366)).toBe(340)
  })

  it('leaves the detail pane 320 points beside the card and its gaps', () => {
    // 800 - 320 - 2 gaps; the card plus both gaps then ends exactly where the detail's 320 begin.
    const width = clampSidebarToWindow(HOST_SIDEBAR_MAX_WIDTH, 800)
    expect(width).toBe(800 - 320 - 2 * FLOATING_SIDEBAR_GAP)
    expect(800 - width - 2 * FLOATING_SIDEBAR_GAP).toBe(320)
  })

  it('never goes below the minimum, even for a tiny window or a broken saved width', () => {
    expect(clampSidebarToWindow(500, 400)).toBe(HOST_SIDEBAR_MIN_WIDTH)
    expect(clampSidebarToWindow(Number.NaN, 1366)).toBe(HOST_SIDEBAR_MIN_WIDTH)
    expect(clampSidebarToWindow(-50, 1366)).toBe(HOST_SIDEBAR_MIN_WIDTH)
  })
})
