import type { PreloadApi } from '../../../../preload/api-types'
import { getBrowserPlatform } from './web-storage'
import { markWebAttention, watchWebAttention } from '../notifications/web-attention-alert'

export function createNotificationsApi(): NonNullable<Partial<PreloadApi>['notifications']> {
  watchWebAttention()
  return {
    getDesktopAwayState: async () => undefined,
    // Shark: no system notification in a browser, so the tab beeps, buzzes and wears a dot.
    dispatch: () =>
      Promise.resolve(
        markWebAttention() ? { delivered: true } : { delivered: false, reason: 'suppressed-focus' }
      ),
    acknowledgeAttention: () => Promise.resolve({ dismissed: 0 }),
    dismiss: () => Promise.resolve({ dismissed: 0 }),
    // The browser client relays nothing to phones, so there is nothing to settle.
    settleStructuredPrompts: () => Promise.resolve(),
    openSystemSettings: () => Promise.resolve(),
    getPermissionStatus: () =>
      Promise.resolve({ supported: false, platform: getBrowserPlatform(), requested: false }),
    probeDelivery: () => Promise.resolve({ state: 'unsupported' as const, authoritative: false }),
    // The beep already went with the dispatch above; a second one would double up.
    playSound: () => Promise.resolve({ played: false, reason: 'deduped' })
  }
}
