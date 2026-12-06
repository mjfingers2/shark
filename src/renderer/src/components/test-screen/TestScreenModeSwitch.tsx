import { AppWindow, Globe, Smartphone } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store'
import { openMobileEmulatorTab } from '@/lib/simulator/launch/open-mobile-emulator-tab'
import { showClientCreationActionError } from '@/lib/workspace/creation/surface-policy/client-creation-action-error'
import { closeWorkspaceBrowserTab } from '@/lib/browser/workspace/workspace-browser-tab-close'
import { openMacAppTab } from '@/lib/mac-app/mac-app-tab'
import {
  switchTestScreen,
  testScreenModeOfTab,
  type TestScreenMode
} from '@/lib/test-screen/test-screen-switch'
import type { Tab } from '../../../../shared/tab-types'

const MODES: { mode: TestScreenMode; icon: LucideIcon }[] = [
  { mode: 'web', icon: Globe },
  { mode: 'phone', icon: Smartphone },
  { mode: 'mac-app', icon: AppWindow }
]

function openInPlace(tab: Tab, mode: TestScreenMode): Promise<string | null> | string | null {
  const store = useAppStore.getState()
  if (mode === 'web') {
    return store.createBrowserTab(tab.worktreeId, store.browserDefaultUrl ?? 'about:blank', {
      title: translate('auto.components.Terminal.37da0d736f', 'New Browser Tab'),
      targetGroupId: tab.groupId,
      afterTabId: tab.id,
      focusAddressBar: true
    }).id
  }
  if (mode === 'mac-app') {
    return openMacAppTab(tab.worktreeId, tab.groupId)
  }
  return openMobileEmulatorTab(tab.worktreeId, { targetGroupId: tab.groupId })
    .then((id) => {
      // An iPhone screen already open elsewhere is reused; bring it forward.
      if (id) {
        useAppStore.getState().activateTab(id)
      }
      return id
    })
    .catch((error: unknown) => {
      showClientCreationActionError(error)
      return null
    })
}

function closeInPlace(tab: Tab): void {
  if (tab.contentType === 'browser') {
    closeWorkspaceBrowserTab(tab.worktreeId, tab.entityId, tab.id)
  } else {
    useAppStore.getState().closeUnifiedTab(tab.id)
  }
}

/** Shark: [Web | iPhone | Mac app] next to the full-screen button; turns this test screen into another. */
export function TestScreenModeSwitch({
  worktreeId,
  tabId,
  browserWorkspaceId
}: {
  worktreeId: string
  tabId?: string
  /** Browser panes know their workspace id, not the tab id. */
  browserWorkspaceId?: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const tab = useAppStore((s) =>
    (s.unifiedTabsByWorktree[worktreeId] ?? []).find((candidate) =>
      tabId
        ? candidate.id === tabId
        : candidate.contentType === 'browser' && candidate.entityId === browserWorkspaceId
    )
  )
  const current = tab ? testScreenModeOfTab(tab) : null
  if (!tab || !current) {
    return null
  }
  const labels: Record<TestScreenMode, string> = {
    web: t('shark.testScreen.web', 'Web'),
    phone: t('shark.testScreen.phone', 'iPhone'),
    'mac-app': t('shark.testScreen.macApp', 'Mac app')
  }
  return (
    <div
      role="radiogroup"
      aria-label={t('shark.testScreen.menu', 'Test Screen')}
      className="flex h-7 shrink-0 items-center gap-0.5 rounded-md border border-border/70 p-0.5"
    >
      {MODES.map(({ mode, icon: Icon }) => (
        <Tooltip key={mode}>
          <TooltipTrigger asChild>
            <button
              type="button"
              role="radio"
              aria-checked={current === mode}
              aria-label={labels[mode]}
              className={`flex h-5.5 w-6 items-center justify-center rounded-[5px] ${
                current === mode
                  ? 'bg-accent text-foreground'
                  : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
              }`}
              onClick={() =>
                void switchTestScreen(tab, mode, {
                  open: (target) => openInPlace(tab, target),
                  closeOld: () => closeInPlace(tab)
                })
              }
            >
              <Icon className="size-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={6}>
            {labels[mode]}
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  )
}
