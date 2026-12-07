import { useEffect, useRef, useState } from 'react'
import { AppWindow, ArrowLeftRight, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import type { Tab } from '../../../../shared/tab-types'
import { readMacAppTarget, saveMacAppTarget, type MacAppTarget } from '@/lib/mac-app/mac-app-tab'
import { keyEventToMacAppInput, mapPaneClickToWindowPoint } from '@/lib/mac-app/mac-app-input'
import { TestScreenFullscreenButton } from '@/components/test-screen/TestScreenFullscreenButton'
import { TestScreenModeSwitch } from '@/components/test-screen/TestScreenModeSwitch'
import { MacAppPicker } from './MacAppPicker'
import { useMacAppFrames } from './use-mac-app-frames'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'

const WHEEL_STEP_PX = 60

/** Shark: a live view of one Mac app window that can be clicked and typed into. */
export default function MacAppPane({
  tab,
  isActive
}: {
  tab: Tab
  isActive: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const [target, setTarget] = useState<MacAppTarget | null>(() => readMacAppTarget(tab.id))
  // Shark: share the chosen app with the paired phone for as long as this tab shows it.
  useEffect(() => {
    if (!target) {
      return
    }
    const local = { kind: 'local' } as const
    callRuntimeRpc(local, 'testScreen.registerMacApp', {
      id: tab.id,
      app: target.app,
      name: target.name
    }).catch(() => {})
    return () => {
      callRuntimeRpc(local, 'testScreen.unregisterMacApp', { id: tab.id }).catch(() => {})
    }
  }, [tab.id, target])
  const { frame, error, click, scroll, sendKey, retry } = useMacAppFrames(
    target?.app ?? null,
    isActive
  )
  const screenRef = useRef<HTMLDivElement>(null)
  const wheelRef = useRef(0)

  const pick = (next: MacAppTarget | null): void => {
    saveMacAppTarget(tab.id, next)
    setTarget(next)
  }

  const windowPoint = (event: { clientX: number; clientY: number }) => {
    const rect = screenRef.current?.getBoundingClientRect()
    if (!rect || !frame) {
      return null
    }
    return mapPaneClickToWindowPoint({ x: event.clientX, y: event.clientY }, rect, frame.windowSize)
  }

  const needsPermission = error?.code === 'permission_denied'

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex h-9 shrink-0 items-center gap-2 border-b border-border px-2">
        <AppWindow className="size-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate text-sm">
          {target ? (frame?.title ? `${target.name} — ${frame.title}` : target.name) : null}
          {target ? null : t('shark.testScreen.macApp', 'Mac app')}
        </span>
        {target ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 gap-1 px-2 text-xs"
            onClick={() => pick(null)}
          >
            <ArrowLeftRight className="size-3.5" />
            {t('shark.testScreen.otherApp', 'Other app')}
          </Button>
        ) : null}
        <TestScreenModeSwitch worktreeId={tab.worktreeId} tabId={tab.id} />
        <TestScreenFullscreenButton screenKey={tab.id} />
      </div>
      {!target ? (
        <MacAppPicker onPick={pick} />
      ) : needsPermission ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
          <ShieldAlert className="size-8 text-muted-foreground" />
          <div className="max-w-sm text-sm">
            {t(
              'shark.testScreen.permission',
              'To see and click the app, in macOS settings turn on Accessibility for Orca Computer Use and Screen Recording for Shark.'
            )}
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() =>
                void window.api.computerUsePermissions
                  .openSetup({ id: 'accessibility' })
                  .finally(retry)
              }
            >
              {t('shark.testScreen.permissionAccessibility', 'Turn on Accessibility')}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                void window.api.computerUsePermissions
                  .openSetup({ id: 'screenshots' })
                  .finally(retry)
              }
            >
              {t('shark.testScreen.permissionScreen', 'Turn on Screen Recording')}
            </Button>
          </div>
        </div>
      ) : (
        <div
          ref={screenRef}
          role="application"
          tabIndex={0}
          aria-label={target.name}
          className="relative min-h-0 flex-1 cursor-default overflow-hidden bg-muted/30 outline-none"
          onPointerDown={(event) => event.currentTarget.focus()}
          onClick={(event) => {
            const point = windowPoint(event)
            if (point) {
              click(point, Math.min(Math.max(event.detail, 1), 3))
            }
          }}
          onWheel={(event) => {
            wheelRef.current +=
              Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX
            if (Math.abs(wheelRef.current) < WHEEL_STEP_PX) {
              return
            }
            const point = windowPoint(event)
            const vertical = Math.abs(event.deltaY) >= Math.abs(event.deltaX)
            const forward = wheelRef.current > 0
            wheelRef.current = 0
            if (point) {
              scroll(point, vertical ? (forward ? 'down' : 'up') : forward ? 'right' : 'left')
            }
          }}
          onKeyDown={(event) => {
            const input = keyEventToMacAppInput(event)
            if (input) {
              event.preventDefault()
              sendKey(input)
            }
          }}
        >
          {frame ? (
            <img
              src={frame.imageUrl}
              alt={target.name}
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full select-none object-contain"
            />
          ) : null}
          {!frame || error ? (
            <div className="absolute inset-x-0 bottom-0 m-2 rounded-md bg-background/90 p-2 text-xs text-muted-foreground shadow">
              {error
                ? error.code === 'app_not_found' || error.code === 'window_not_found'
                  ? t(
                      'shark.testScreen.appGone',
                      'This app has no open window. Start it again or pick another app.'
                    )
                  : error.message
                : t('shark.testScreen.connecting', 'Showing the app…')}
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
