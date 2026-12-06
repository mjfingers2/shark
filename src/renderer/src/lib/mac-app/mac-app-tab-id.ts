// Shark: a Mac app tab rides on the mobile emulator's 'simulator' tab kind, so tab order, drag,
// close and session restore come for free; the id prefix tells the two apart.
const MAC_APP_TAB_ID_PREFIX = 'mac-app:'

export function createMacAppTabId(uuid: string): string {
  return `${MAC_APP_TAB_ID_PREFIX}${uuid}`
}

export function isMacAppTab(tab: { id: string; contentType: string }): boolean {
  return tab.contentType === 'simulator' && tab.id.startsWith(MAC_APP_TAB_ID_PREFIX)
}
