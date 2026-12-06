import { afterEach, describe, expect, it } from 'vitest'
import {
  getMacAppScreen,
  listMacAppScreens,
  noteMacAppWindow,
  readPngSize,
  registerMacAppScreen,
  resetTestScreenRegistryForTest,
  toComputerActionCall,
  unregisterMacAppScreen
} from './test-screen-registry'

afterEach(() => resetTestScreenRegistryForTest())

describe('Mac app test screen registry', () => {
  it('lists only the apps the desktop opened', () => {
    registerMacAppScreen('tab-1', 'com.example.duo', 'Lid Duo')
    registerMacAppScreen('tab-2', 'com.apple.finder', 'Finder')
    unregisterMacAppScreen('tab-2')
    expect(listMacAppScreens().map((screen) => screen.name)).toEqual(['Lid Duo'])
    expect(getMacAppScreen('tab-2')).toBeNull()
  })

  it('forgets the old window when the tab switches to another app', () => {
    registerMacAppScreen('tab-1', 'com.example.duo', 'Lid Duo')
    noteMacAppWindow('tab-1', { width: 400, height: 300 }, 7)
    registerMacAppScreen('tab-1', 'com.example.duo', 'Lid Duo')
    expect(getMacAppScreen('tab-1')?.windowId).toBe(7)
    registerMacAppScreen('tab-1', 'com.apple.finder', 'Finder')
    expect(getMacAppScreen('tab-1')).toMatchObject({ windowId: null, windowSize: null })
  })
})

describe('toComputerActionCall', () => {
  const screen = {
    id: 'tab-1',
    app: 'com.example.duo',
    name: 'Lid Duo',
    windowSize: { width: 400, height: 300 },
    windowId: 7
  }

  it('scales a tap from the picture to window points on that app only', () => {
    expect(toComputerActionCall(screen, { kind: 'tap', x: 0.5, y: 0.25 })).toEqual({
      method: 'click',
      params: { app: 'com.example.duo', noScreenshot: true, windowId: 7, x: 200, y: 75 }
    })
  })

  it('clamps taps that land outside the picture to its edge', () => {
    expect(toComputerActionCall(screen, { kind: 'tap', x: 1.5, y: -1 })?.params).toMatchObject({
      x: 400,
      y: 0
    })
  })

  it('refuses taps before any frame and empty text', () => {
    expect(
      toComputerActionCall({ ...screen, windowSize: null }, { kind: 'tap', x: 0.5, y: 0.5 })
    ).toBeNull()
    expect(toComputerActionCall(screen, { kind: 'text', text: '' })).toBeNull()
    expect(toComputerActionCall(screen, { kind: 'home' })).toBeNull()
  })
})

describe('readPngSize', () => {
  it('reads the IHDR size', () => {
    const png = new Uint8Array(24)
    png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    new DataView(png.buffer).setUint32(16, 1179)
    new DataView(png.buffer).setUint32(20, 2556)
    expect(readPngSize(png)).toEqual({ width: 1179, height: 2556 })
  })

  it('rejects data that is not a PNG', () => {
    expect(readPngSize(new Uint8Array(30))).toBeNull()
    expect(readPngSize(new Uint8Array([0x89, 0x50]))).toBeNull()
  })
})
