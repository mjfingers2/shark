import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'

// Why English: tab labels persist in session state that older builds and remote clients read verbatim.
export const SIMULATOR_DEFAULT_TAB_LABEL = 'Mobile Emulator'
export const MAC_APP_DEFAULT_TAB_LABEL = 'Mac App'

export function formatSimulatorTabLabel(
  label: string | null | undefined,
  t: Translate = translate
): string {
  if (!label || label === SIMULATOR_DEFAULT_TAB_LABEL) {
    return t('auto.lib.ensure.simulator.tab.372d21d428', 'Mobile Emulator')
  }
  if (label === MAC_APP_DEFAULT_TAB_LABEL) {
    return t('shark.testScreen.macApp', 'Mac app')
  }
  return label
}
