import { useAppStore } from '@/store/index'
import { createNonSecureContextUuid } from '../../../../shared/non-secure-context-uuid'
import { MAC_APP_DEFAULT_TAB_LABEL } from '../simulator/tabs/simulator-tab-label'
import { createMacAppTabId } from './mac-app-tab-id'

const TARGET_STORAGE_PREFIX = 'shark.macAppTarget:'

export type MacAppTarget = { app: string; name: string }

/** Always opens a new tab: each Mac app tab shows one app. */
export function openMacAppTab(worktreeId: string, targetGroupId?: string): string | null {
  const store = useAppStore.getState()
  const groupId =
    targetGroupId ??
    store.activeGroupIdByWorktree[worktreeId] ??
    store.groupsByWorktree[worktreeId]?.[0]?.id
  if (!groupId) {
    return null
  }
  const id = createMacAppTabId(createNonSecureContextUuid())
  store.createUnifiedTab(worktreeId, 'simulator', {
    id,
    label: MAC_APP_DEFAULT_TAB_LABEL,
    targetGroupId: groupId,
    activate: true
  })
  store.activateTab(id)
  store.setActiveTabType('simulator', worktreeId)
  const placedGroupId = store.getTab(id)?.groupId
  if (placedGroupId) {
    store.focusGroup(worktreeId, placedGroupId)
  }
  return id
}

// The chosen app is a per-window convenience: a missing value just shows the app list again.
export function readMacAppTarget(tabId: string): MacAppTarget | null {
  try {
    const raw = window.localStorage.getItem(TARGET_STORAGE_PREFIX + tabId)
    const parsed: unknown = raw ? JSON.parse(raw) : null
    if (isMacAppTarget(parsed)) {
      return parsed
    }
  } catch {
    // Blocked or corrupt storage: fall back to picking again.
  }
  return null
}

function isMacAppTarget(value: unknown): value is MacAppTarget {
  return (
    typeof value === 'object' &&
    value !== null &&
    'app' in value &&
    'name' in value &&
    typeof value.app === 'string' &&
    typeof value.name === 'string'
  )
}

export function saveMacAppTarget(tabId: string, target: MacAppTarget | null): void {
  try {
    if (target) {
      window.localStorage.setItem(TARGET_STORAGE_PREFIX + tabId, JSON.stringify(target))
    } else {
      window.localStorage.removeItem(TARGET_STORAGE_PREFIX + tabId)
    }
  } catch {
    // Storage is optional here.
  }
  useAppStore.getState().setTabLabel(tabId, target?.name ?? MAC_APP_DEFAULT_TAB_LABEL)
}
