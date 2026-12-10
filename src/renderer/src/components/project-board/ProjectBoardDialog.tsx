import { GitBranch, Loader2, PencilLine, Upload } from 'lucide-react'
import { getIntlLocale } from '@/i18n/i18n'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useTranslate } from '@/i18n/use-translate'
import {
  closeProjectBoard,
  openProjectFromBoard,
  useProjectBoard
} from '@/lib/project-board/project-board'
import type { ProjectBoardRow } from '../../../../shared/project-board/project-board-row'

// Shark: one tile per project, unfinished work first, each tile opening that project's session.

function lastCommitLabel(row: ProjectBoardRow, never: string): string {
  if (row.lastCommitAt === null) {
    return never
  }
  const when = new Intl.DateTimeFormat(getIntlLocale(), {
    month: 'short',
    day: 'numeric'
  }).format(new Date(row.lastCommitAt))
  return `${when} · ${row.lastCommitSubject ?? ''}`.trim()
}

export function ProjectBoardDialog(): React.JSX.Element | null {
  const t = useTranslate()
  const open = useProjectBoard((s) => s.open)
  const loading = useProjectBoard((s) => s.loading)
  const rows = useProjectBoard((s) => s.rows)
  if (!open) {
    return null
  }
  return (
    <Dialog open onOpenChange={(next) => !next && closeProjectBoard()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t('shark.board.title', 'My projects')}</DialogTitle>
        </DialogHeader>
        {loading && rows.length === 0 ? (
          <p className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            {t('shark.board.loading', 'Reading every project…')}
          </p>
        ) : rows.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">
            {t('shark.board.empty', 'No projects on this computer yet.')}
          </p>
        ) : (
          <ul className="scrollbar-sleek grid max-h-[60vh] grid-cols-1 gap-2 overflow-auto sm:grid-cols-2">
            {rows.map((row) => (
              <li key={row.repoId}>
                <button
                  type="button"
                  className="flex w-full flex-col items-start gap-1 rounded-md border p-3 text-left hover:bg-accent"
                  onClick={() => openProjectFromBoard(row.repoId)}
                >
                  <span className="flex w-full items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium">{row.name}</span>
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      {row.changedFiles > 0 ? (
                        <span className="flex items-center gap-1 text-primary">
                          <PencilLine className="size-3" />
                          {row.changedFiles}
                        </span>
                      ) : null}
                      {row.ahead > 0 ? (
                        <span className="flex items-center gap-1">
                          <Upload className="size-3" />
                          {row.ahead}
                        </span>
                      ) : null}
                    </span>
                  </span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <GitBranch className="size-3" />
                    {row.branch ?? t('shark.board.noBranch', 'no branch')}
                  </span>
                  <span className="line-clamp-1 w-full text-xs text-muted-foreground">
                    {lastCommitLabel(row, t('shark.board.noCommit', 'no commits yet'))}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  )
}
