import { useEffect, useSyncExternalStore } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'

// Why (Shark): the wide-layout sidebar either floats as a rounded glass card or sits docked to the
// edge as it used to. This device only; Settings → Shark picks it.
export type HostSidebarStyle = 'floating' | 'docked'

const HOST_SIDEBAR_STYLE_KEY = 'shark:hostSidebarStyle'
const DEFAULT_HOST_SIDEBAR_STYLE: HostSidebarStyle = 'floating'

let current: HostSidebarStyle = DEFAULT_HOST_SIDEBAR_STYLE
let loaded = false
const listeners = new Set<() => void>()

function publish(style: HostSidebarStyle): void {
  loaded = true
  if (style === current) {
    return
  }
  current = style
  for (const listener of listeners) {
    listener()
  }
}

/** A stored value, or the floating default for one never saved or not understood. */
export function parseHostSidebarStyle(raw: string | null | undefined): HostSidebarStyle {
  return raw === 'docked' || raw === 'floating' ? raw : DEFAULT_HOST_SIDEBAR_STYLE
}

export async function loadHostSidebarStyle(): Promise<HostSidebarStyle> {
  try {
    const raw = await AsyncStorage.getItem(HOST_SIDEBAR_STYLE_KEY)
    // A save during the read wins over what the read found.
    if (!loaded) {
      publish(parseHostSidebarStyle(raw))
    }
  } catch {
    loaded = true
  }
  return current
}

export async function saveHostSidebarStyle(style: HostSidebarStyle): Promise<void> {
  publish(style)
  await AsyncStorage.setItem(HOST_SIDEBAR_STYLE_KEY, style)
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  // A browser page and its settings page can be separate documents; storage events carry the change across.
  const target = typeof window === 'undefined' ? null : window
  const onStorage = (event: StorageEvent) => {
    if (event.key === HOST_SIDEBAR_STYLE_KEY) {
      publish(parseHostSidebarStyle(event.newValue))
    }
  }
  if (typeof target?.addEventListener === 'function') {
    target.addEventListener('storage', onStorage)
  }
  return () => {
    listeners.delete(listener)
    if (typeof target?.removeEventListener === 'function') {
      target.removeEventListener('storage', onStorage)
    }
  }
}

/** The chosen sidebar style, following later changes; floating until the stored choice loads. */
export function useHostSidebarStyle(): HostSidebarStyle {
  useEffect(() => {
    if (!loaded) {
      void loadHostSidebarStyle()
    }
  }, [])
  return useSyncExternalStore(subscribe, () => current)
}
