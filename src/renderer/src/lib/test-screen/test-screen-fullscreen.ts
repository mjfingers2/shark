import { useSyncExternalStore } from 'react'
import type { CSSProperties } from 'react'

// Shark: one test screen (browser, mobile emulator or Mac app tab) at a time can fill the whole window.
let fullscreenKey: string | null = null
const listeners = new Set<() => void>()

function setFullscreenKey(next: string | null): void {
  if (fullscreenKey === next) {
    return
  }
  fullscreenKey = next
  if (next === null) {
    window.removeEventListener('keydown', exitOnEscape, true)
  } else {
    window.addEventListener('keydown', exitOnEscape, true)
  }
  for (const listener of listeners) {
    listener()
  }
}

function exitOnEscape(event: KeyboardEvent): void {
  if (event.key !== 'Escape') {
    return
  }
  // Capture phase: the screen underneath (a Mac app forwarding keys) must not see this Escape.
  event.preventDefault()
  event.stopPropagation()
  setFullscreenKey(null)
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function toggleTestScreenFullscreen(screenKey: string): void {
  setFullscreenKey(fullscreenKey === screenKey ? null : screenKey)
}

export function exitTestScreenFullscreen(screenKey?: string): void {
  if (screenKey === undefined || fullscreenKey === screenKey) {
    setFullscreenKey(null)
  }
}

export function useTestScreenFullscreen(screenKey: string): boolean {
  return useSyncExternalStore(
    subscribe,
    () => fullscreenKey === screenKey,
    () => false
  )
}

/** Lifts an anchored pane slot out of its split so it covers the whole window. */
export function applyTestScreenFullscreen(
  style: CSSProperties,
  isFullscreen: boolean
): CSSProperties {
  if (!isFullscreen) {
    return style
  }
  return {
    ...style,
    position: 'fixed',
    positionAnchor: undefined,
    top: 0,
    left: 0,
    width: '100vw',
    height: '100vh',
    zIndex: 60,
    background: 'var(--background)'
  }
}
