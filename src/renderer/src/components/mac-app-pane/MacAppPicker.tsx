import { useEffect, useState } from 'react'
import { AppWindow, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { ComputerListAppsResult } from '../../../../shared/computer-use-runtime-types'
import type { MacAppTarget } from '@/lib/mac-app/mac-app-tab'

type PickerApp = { app: string; name: string }

/** Shark: the running Mac apps a Mac app tab can show. */
export function MacAppPicker({
  onPick
}: {
  onPick: (target: MacAppTarget) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [apps, setApps] = useState<PickerApp[] | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    let cancelled = false
    callRuntimeRpc<ComputerListAppsResult>({ kind: 'local' }, 'computer.listApps', {}).then(
      (result) => {
        if (cancelled) {
          return
        }
        setApps(
          result.apps
            .filter((app) => app.isRunning)
            .map((app) => ({ app: app.bundleId ?? app.name, name: app.name }))
            .sort((left, right) => left.name.localeCompare(right.name))
        )
        setFailed(null)
      },
      (error: unknown) => {
        if (!cancelled) {
          setFailed(error instanceof Error ? error.message : String(error))
        }
      }
    )
    return () => {
      cancelled = true
    }
  }, [reloadCount])

  return (
    <div className="scrollbar-sleek flex h-full min-h-0 flex-col gap-3 overflow-auto p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-sm font-medium">
            {t('shark.testScreen.pickApp', 'Which Mac app do you want to test?')}
          </div>
          <div className="text-xs text-muted-foreground">
            {t(
              'shark.testScreen.pickAppHint',
              'Start your app first (for example with ./build.sh), then pick it here.'
            )}
          </div>
        </div>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-7 w-7 shrink-0"
          aria-label={t('shark.testScreen.reloadApps', 'Reload the app list')}
          onClick={() => setReloadCount((count) => count + 1)}
        >
          <RefreshCw className="size-4" />
        </Button>
      </div>
      {failed ? <div className="text-xs text-destructive">{failed}</div> : null}
      {apps === null && !failed ? (
        <div className="text-xs text-muted-foreground">
          {t('shark.testScreen.loadingApps', 'Looking for running apps…')}
        </div>
      ) : null}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-2">
        {(apps ?? []).map((app) => (
          <Button
            key={app.app}
            type="button"
            variant="outline"
            className="justify-start"
            onClick={() => onPick(app)}
          >
            <AppWindow className="size-4 shrink-0" />
            <span className="min-w-0 truncate">{app.name}</span>
          </Button>
        ))}
      </div>
    </div>
  )
}
