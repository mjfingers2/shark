import { isMacAppTab } from '../../mac-app/mac-app-tab-id'

type SimulatorTabReference = {
  id: string
  contentType: string
}

export function shouldShutdownSimulatorForPaneUnmountFromTabs(
  tabs: SimulatorTabReference[],
  tabId?: string
): boolean {
  const simulatorTabs = tabs.filter((tab) => tab.contentType === 'simulator' && !isMacAppTab(tab))
  if (tabId && simulatorTabs.some((tab) => tab.id === tabId)) {
    return false
  }
  return simulatorTabs.length === 0
}
