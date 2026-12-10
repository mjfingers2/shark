import { useState } from 'react'
import { Check, CircleDashed, ClipboardCheck, Loader2, Minus, Play, Square, X } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store'
import {
  cancelProjectChecks,
  isProjectCheckRunning,
  runProjectChecks,
  sendProjectCheckFailureToAgent,
  useProjectChecks
} from '@/lib/project-checks/project-check-run'
import {
  projectCheckRunState,
  type ProjectCheckRow
} from '../../../../shared/project-checks/project-check-progress'

// Shark: "is it green?" in one click — the project's own checks, each row filling in as it lands.

const EMPTY_ROWS: readonly ProjectCheckRow[] = []

function RowIcon({ state }: { state: ProjectCheckRow['state'] }): React.JSX.Element {
  if (state === 'running') {
    return <Loader2 className="size-3.5 animate-spin text-primary" />
  }
  if (state === 'passed') {
    return <Check className="size-3.5 text-primary" />
  }
  if (state === 'failed') {
    return <X className="size-3.5 text-destructive" />
  }
  if (state === 'skipped' || state === 'canceled') {
    return <Minus className="size-3.5 text-muted-foreground" />
  }
  return <CircleDashed className="size-3.5 text-muted-foreground" />
}

export function SharkChecksAction(): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const worktreeId = useAppStore((s) => s.activeWorktreeId) ?? ''
  const rows = useProjectChecks((s) => s.rowsByWorktreeId[worktreeId] ?? EMPTY_ROWS)
  const running = useProjectChecks((s) => isProjectCheckRunning(s, worktreeId))
  const runState = projectCheckRunState(rows)
  const failed = rows.find((row) => row.state === 'failed')
  const stateLabel: Record<string, string> = {
    waiting: t('shark.checks.state.waiting', 'Waiting'),
    running: t('shark.checks.state.running', 'Running…'),
    passed: t('shark.checks.state.passed', 'Passed'),
    failed: t('shark.checks.state.failed', 'Failed'),
    skipped: t('shark.checks.state.skipped', 'Skipped'),
    canceled: t('shark.checks.state.canceled', 'Stopped')
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={`titlebar-icon-button${runState === 'failed' ? ' text-destructive' : runState === 'passed' ? ' text-primary' : ''}`}
          aria-label={t('shark.checks.button', 'Run this project’s checks')}
          disabled={worktreeId === ''}
        >
          {running ? <Loader2 size={15} className="animate-spin" /> : <ClipboardCheck size={15} />}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="z-[70] w-80">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium">{t('shark.checks.title', 'Checks')}</span>
          <Button
            type="button"
            size="xs"
            variant={running ? 'outline' : 'default'}
            onClick={() =>
              running ? cancelProjectChecks(worktreeId) : void runProjectChecks(worktreeId)
            }
          >
            {running ? <Square className="size-3" /> : <Play className="size-3" />}
            {running ? t('shark.checks.stop', 'Stop') : t('shark.checks.run', 'Run')}
          </Button>
        </div>
        {rows.length === 0 ? (
          <p className="mt-3 text-xs text-muted-foreground">
            {t('shark.checks.empty', 'Run them to see typecheck, lint, test and build here.')}
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-1.5">
            {rows.map((row) => (
              <li key={row.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-2">
                  <RowIcon state={row.state} />
                  <span className="font-mono">{row.command.join(' ')}</span>
                </span>
                <span className="text-muted-foreground">{stateLabel[row.state]}</span>
              </li>
            ))}
          </ul>
        )}
        {failed ? (
          <div className="mt-3 flex flex-col gap-2">
            <pre className="scrollbar-sleek max-h-40 overflow-auto rounded-md bg-muted p-2 text-[11px] leading-snug whitespace-pre-wrap">
              {failed.output?.trim() || t('shark.checks.noOutput', 'It printed nothing.')}
            </pre>
            <Button
              type="button"
              size="xs"
              onClick={() => {
                setOpen(false)
                void sendProjectCheckFailureToAgent(worktreeId)
              }}
            >
              {t('shark.checks.send', 'Send this failure to the agent')}
            </Button>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}
