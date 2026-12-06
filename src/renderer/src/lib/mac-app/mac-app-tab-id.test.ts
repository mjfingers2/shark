import { describe, expect, it } from 'vitest'
import { createMacAppTabId, isMacAppTab } from './mac-app-tab-id'
import { shouldShutdownSimulatorForPaneUnmountFromTabs } from '../simulator/tabs/simulator-tab-shutdown'

describe('isMacAppTab', () => {
  it('recognizes Mac app tabs by their id prefix', () => {
    expect(isMacAppTab({ id: createMacAppTabId('abc'), contentType: 'simulator' })).toBe(true)
  })

  it('leaves mobile emulator tabs and other kinds alone', () => {
    expect(isMacAppTab({ id: 'abc', contentType: 'simulator' })).toBe(false)
    expect(isMacAppTab({ id: createMacAppTabId('abc'), contentType: 'browser' })).toBe(false)
  })

  it('does not keep the mobile emulator running for a Mac app tab', () => {
    const macAppTab = { id: createMacAppTabId('abc'), contentType: 'simulator' }
    // Only a Mac app tab is left, so closing the last emulator tab still shuts the emulator down.
    expect(shouldShutdownSimulatorForPaneUnmountFromTabs([macAppTab])).toBe(true)
    expect(
      shouldShutdownSimulatorForPaneUnmountFromTabs([
        macAppTab,
        { id: 'emulator-1', contentType: 'simulator' }
      ])
    ).toBe(false)
  })
})
