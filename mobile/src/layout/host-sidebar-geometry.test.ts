import { describe, expect, it } from 'vitest'
import {
  clampSidebarToWindow,
  FLOATING_SIDEBAR_GAP,
  FLOATING_SIDEBAR_RADIUS,
  getFoldingSidebarFrame
} from './host-sidebar-geometry'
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

  it('gives a docked sidebar, which has no gaps, the full window less the detail', () => {
    expect(clampSidebarToWindow(HOST_SIDEBAR_MAX_WIDTH, 800, 0)).toBe(480)
  })

  it('never goes below the minimum, even for a tiny window or a broken saved width', () => {
    expect(clampSidebarToWindow(500, 400)).toBe(HOST_SIDEBAR_MIN_WIDTH)
    expect(clampSidebarToWindow(Number.NaN, 1366)).toBe(HOST_SIDEBAR_MIN_WIDTH)
    expect(clampSidebarToWindow(-50, 1366)).toBe(HOST_SIDEBAR_MIN_WIDTH)
  })
})

describe('FLOATING_SIDEBAR_RADIUS', () => {
  it('rounds more than a plain card and nests inside the screen corner by the gap', () => {
    expect(FLOATING_SIDEBAR_RADIUS).toBeGreaterThan(16)
    expect(FLOATING_SIDEBAR_RADIUS + FLOATING_SIDEBAR_GAP).toBe(32)
  })
})

describe('getFoldingSidebarFrame', () => {
  it('takes the whole slot open and none of it folded', () => {
    expect(getFoldingSidebarFrame(1, 356)).toEqual({ slotWidth: 356, cardOffset: -0 })
    expect(getFoldingSidebarFrame(0, 356)).toEqual({ slotWidth: 0, cardOffset: -356 })
  })

  it('slides the card left by exactly the width it gives back halfway', () => {
    const frame = getFoldingSidebarFrame(0.25, 400)
    expect(frame.slotWidth).toBe(100)
    expect(frame.cardOffset).toBe(-300)
  })

  it('stays inside the slot for an overshooting or broken openness', () => {
    expect(getFoldingSidebarFrame(1.3, 356).slotWidth).toBe(356)
    expect(getFoldingSidebarFrame(-0.2, 356).slotWidth).toBe(0)
    expect(getFoldingSidebarFrame(Number.NaN, 356).slotWidth).toBe(356)
  })
})
