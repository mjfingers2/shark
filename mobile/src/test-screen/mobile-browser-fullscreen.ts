import { useSyncExternalStore } from 'react'

// Shark: the phone's browser test screen can take over the session screen, hiding its header and tabs.
let fullscreen = false
const listeners = new Set<() => void>()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function setMobileBrowserFullscreen(next: boolean): void {
  if (fullscreen === next) {
    return
  }
  fullscreen = next
  for (const listener of listeners) {
    listener()
  }
}

export function useMobileBrowserFullscreen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => fullscreen,
    () => false
  )
}
