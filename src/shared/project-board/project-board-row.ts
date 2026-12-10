// Shark: the project board — every project the app knows, with where its git work stands,
// so a glance answers "what was I in the middle of?" without opening each one.

export type ProjectBoardRow = {
  repoId: string
  name: string
  path: string
  branch: string | null
  changedFiles: number
  ahead: number
  lastCommitSubject: string | null
  lastCommitAt: number | null
}

/** `git status --porcelain` prints one line per changed path; blank lines are padding. */
export function countChangedFiles(porcelain: string): number {
  return porcelain.split('\n').filter((line) => line.trim() !== '').length
}

/** `git log -1 --format=%ct%x00%s`, in seconds, as milliseconds and a subject. */
export function parseLastCommit(output: string): {
  subject: string | null
  committedAt: number | null
} {
  const [seconds, ...subjectParts] = output.replace(/\r?\n$/, '').split('\0')
  const committedAt = Number(seconds)
  if (!seconds || !Number.isFinite(committedAt)) {
    return { subject: null, committedAt: null }
  }
  const subject = subjectParts.join('\0').trim()
  return { subject: subject === '' ? null : subject, committedAt: committedAt * 1000 }
}

/** `git rev-list --left-right --count @{upstream}...HEAD` prints "behind<TAB>ahead". */
export function parseAheadCount(output: string): number {
  const ahead = Number(output.trim().split(/\s+/)[1])
  return Number.isFinite(ahead) && ahead > 0 ? ahead : 0
}

/** Unfinished work first, then whatever was touched most recently. */
export function sortProjectBoardRows(rows: readonly ProjectBoardRow[]): ProjectBoardRow[] {
  return [...rows].sort((left, right) => {
    const unfinished = Number(right.changedFiles > 0) - Number(left.changedFiles > 0)
    if (unfinished !== 0) {
      return unfinished
    }
    return (right.lastCommitAt ?? 0) - (left.lastCommitAt ?? 0)
  })
}
