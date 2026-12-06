import { isMacAppTab } from '../mac-app/mac-app-tab-id'

// Shark: web, iPhone and Mac app are one "test screen" — the tab can turn into any of the three.
export type TestScreenMode = 'web' | 'phone' | 'mac-app'

export type TestScreenTab = { id: string; contentType: string }

export function testScreenModeOfTab(tab: TestScreenTab): TestScreenMode | null {
  if (tab.contentType === 'browser') {
    return 'web'
  }
  if (tab.contentType === 'simulator') {
    return isMacAppTab(tab) ? 'mac-app' : 'phone'
  }
  return null
}

export type TestScreenSwitchActions = {
  /** Each opener returns the new tab's id, or null when it could not open. */
  open: (mode: TestScreenMode) => Promise<string | null> | string | null
  closeOld: () => void
}

/** Opens the new screen first and closes the old one only once that worked, so a failed
 *  iPhone launch never leaves the user with nothing. Returns the tab now showing. */
export async function switchTestScreen(
  current: TestScreenTab,
  target: TestScreenMode,
  actions: TestScreenSwitchActions
): Promise<string> {
  if (testScreenModeOfTab(current) === target) {
    return current.id
  }
  const openedId = await actions.open(target)
  if (!openedId || openedId === current.id) {
    return current.id
  }
  actions.closeOld()
  return openedId
}
