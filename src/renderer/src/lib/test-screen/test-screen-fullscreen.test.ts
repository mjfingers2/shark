// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import {
  applyTestScreenFullscreen,
  exitTestScreenFullscreen,
  toggleTestScreenFullscreen
} from './test-screen-fullscreen'

const anchored = {
  position: 'absolute' as const,
  positionAnchor: '--group-a',
  top: 'anchor(--group-a top)',
  zIndex: 2
}

describe('applyTestScreenFullscreen', () => {
  it('covers the whole window when full screen', () => {
    const style = applyTestScreenFullscreen(anchored, true)
    expect(style).toMatchObject({
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh'
    })
    expect(style.positionAnchor).toBeUndefined()
    expect(Number(style.zIndex)).toBeGreaterThan(2)
  })

  it('leaves the anchored slot untouched otherwise', () => {
    expect(applyTestScreenFullscreen(anchored, false)).toBe(anchored)
  })
})

describe('test screen full screen toggle', () => {
  afterEach(() => exitTestScreenFullscreen())

  it('Escape exits full screen and is kept from the screen underneath', () => {
    toggleTestScreenFullscreen('tab-1')
    const escape = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })
    window.dispatchEvent(escape)
    expect(escape.defaultPrevented).toBe(true)
    // A second Escape after leaving full screen is no longer swallowed.
    const later = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })
    window.dispatchEvent(later)
    expect(later.defaultPrevented).toBe(false)
  })

  it('exiting another screen does not close this one', () => {
    toggleTestScreenFullscreen('tab-1')
    exitTestScreenFullscreen('tab-2')
    const escape = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })
    window.dispatchEvent(escape)
    expect(escape.defaultPrevented).toBe(true)
  })
})
