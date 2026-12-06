import { describe, expect, it, vi } from 'vitest'
import { switchTestScreen, testScreenModeOfTab } from './test-screen-switch'

const webTab = { id: 'tab-web', contentType: 'browser' }
const phoneTab = { id: 'tab-phone', contentType: 'simulator' }
const macTab = { id: 'mac-app:1', contentType: 'simulator' }

describe('testScreenModeOfTab', () => {
  it('tells web, iPhone and Mac app tabs apart', () => {
    expect(testScreenModeOfTab(webTab)).toBe('web')
    expect(testScreenModeOfTab(phoneTab)).toBe('phone')
    expect(testScreenModeOfTab(macTab)).toBe('mac-app')
  })

  it('is not a test screen for other tabs', () => {
    expect(testScreenModeOfTab({ id: 't', contentType: 'terminal' })).toBeNull()
  })
})

describe('switchTestScreen', () => {
  it('opens the new screen, then closes the old one', async () => {
    const calls: string[] = []
    const shown = await switchTestScreen(webTab, 'mac-app', {
      open: (mode) => {
        calls.push(`open:${mode}`)
        return 'mac-app:new'
      },
      closeOld: () => calls.push('close')
    })
    expect(shown).toBe('mac-app:new')
    expect(calls).toEqual(['open:mac-app', 'close'])
  })

  it('keeps the old screen when the new one fails to open', async () => {
    const closeOld = vi.fn()
    const shown = await switchTestScreen(webTab, 'phone', {
      open: async () => null,
      closeOld
    })
    expect(shown).toBe('tab-web')
    expect(closeOld).not.toHaveBeenCalled()
  })

  it('does nothing when the tab already shows that screen', async () => {
    const open = vi.fn()
    const closeOld = vi.fn()
    expect(await switchTestScreen(phoneTab, 'phone', { open, closeOld })).toBe('tab-phone')
    expect(open).not.toHaveBeenCalled()
    expect(closeOld).not.toHaveBeenCalled()
  })

  it('never closes the tab it just opened', async () => {
    const closeOld = vi.fn()
    await switchTestScreen(macTab, 'web', { open: () => 'mac-app:1', closeOld })
    expect(closeOld).not.toHaveBeenCalled()
  })
})
