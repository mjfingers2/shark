import { useEffect, useState } from 'react'
import { CheckCircle2, History, ListTodo, PencilLine } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store'
import {
  announceResumeCardOnce,
  clearResumeCardAnnouncement,
  useResumeCard
} from '@/lib/resume-card/resume-card-load'

// Shark: "where was I?" — last commit, unfinished work and the next TODO item, offered by
// itself the first time a session is opened and on the button after that.

export function SharkResumeAction(): React.JSX.Element | null {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const worktreeId = useAppStore((s) => s.activeWorktreeId) ?? ''
  const card = useResumeCard((s) => s.cardByWorktreeId[worktreeId])
  const announce = useResumeCard((s) => s.announceWorktreeId === worktreeId && worktreeId !== '')

  useEffect(() => {
    if (worktreeId !== '') {
      announceResumeCardOnce(worktreeId)
    }
  }, [worktreeId])

  useEffect(() => {
    if (announce) {
      setOpen(true)
      clearResumeCardAnnouncement()
    }
  }, [announce])

  if (worktreeId === '') {
    return null
  }
  const lastCommit = card?.status.lastCommitSubject
  const changed = card?.status.changedFiles ?? 0
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="titlebar-icon-button"
          aria-label={t('shark.resume.button', 'Where you left off')}
        >
          <History size={15} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="z-[70] w-80">
        <p className="text-sm font-medium">{t('shark.resume.title', 'Where you left off')}</p>
        <ul className="mt-3 flex flex-col gap-2 text-xs">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="mt-px size-3.5 shrink-0 text-muted-foreground" />
            <span>
              {lastCommit
                ? t('shark.resume.lastCommit', 'Last done: {{subject}}', { subject: lastCommit })
                : t('shark.resume.noCommit', 'Nothing committed here yet.')}
            </span>
          </li>
          <li className="flex items-start gap-2">
            <PencilLine className="mt-px size-3.5 shrink-0 text-muted-foreground" />
            <span>
              {changed > 0
                ? t('shark.resume.unfinished', '{{count}} files changed and not committed.', {
                    count: changed
                  })
                : t('shark.resume.clean', 'Nothing unfinished — everything is committed.')}
            </span>
          </li>
          <li className="flex items-start gap-2">
            <ListTodo className="mt-px size-3.5 shrink-0 text-muted-foreground" />
            <span>
              {card?.nextTodo
                ? t('shark.resume.nextTodo', 'Next in TODO.md: {{item}}', { item: card.nextTodo })
                : t('shark.resume.noTodo', 'No unticked item in TODO.md.')}
            </span>
          </li>
        </ul>
      </PopoverContent>
    </Popover>
  )
}
