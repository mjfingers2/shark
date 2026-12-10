import { requireOptionalNativeModule } from 'expo-modules-core'
import { Platform } from 'react-native'

// Shark: its own file so a page that only needs this does not pull the whole module in with it.

/**
 * iOS only: shows a page in Shark's own full-screen web view. Answers false when the binary has
 * no such function yet, so the caller can fall back to an iframe.
 */
export function presentWebPage(url: string): boolean {
  if (Platform.OS !== 'ios') {
    return false
  }
  const shell = requireOptionalNativeModule<{ presentWebPage?: (url: string) => Promise<void> }>(
    'OrcaMobileWebShell'
  )
  if (typeof shell?.presentWebPage !== 'function') {
    return false
  }
  void shell.presentWebPage(url).catch(() => undefined)
  return true
}
