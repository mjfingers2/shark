import type { ProjectCheck, ProjectCheckId, ProjectCheckOutcome } from './project-check-plan'

// Shark: the state of a check run as the panel shows it — one row per check, filled in as
// each result lands. Kept pure so the panel and its tests read the same rules.

export type ProjectCheckRowState =
  | 'waiting'
  | 'running'
  | 'passed'
  | 'failed'
  | 'skipped'
  | 'canceled'

export type ProjectCheckRow = ProjectCheck & {
  state: ProjectCheckRowState
  exitCode?: number
  output?: string
}

export type ProjectCheckRunState = 'idle' | 'running' | 'passed' | 'failed' | 'canceled'

export function startProjectCheckRows(checks: readonly ProjectCheck[]): ProjectCheckRow[] {
  return checks.map((check) => ({ ...check, state: 'waiting' }))
}

export function markProjectCheckRunning(
  rows: readonly ProjectCheckRow[],
  id: ProjectCheckId
): ProjectCheckRow[] {
  return rows.map((row) => (row.id === id ? { ...row, state: 'running' } : row))
}

/** A failed check makes the slower ones that follow pointless, so they are skipped, not run. */
export function applyProjectCheckResult(
  rows: readonly ProjectCheckRow[],
  id: ProjectCheckId,
  result: { exitCode: number; output: string; canceled: boolean }
): ProjectCheckRow[] {
  const state: ProjectCheckRowState = result.canceled
    ? 'canceled'
    : result.exitCode === 0
      ? 'passed'
      : 'failed'
  const stopsTheRest = state !== 'passed'
  return rows.map((row) => {
    if (row.id === id) {
      return { ...row, state, exitCode: result.exitCode, output: result.output }
    }
    return stopsTheRest && row.state === 'waiting' ? { ...row, state: 'skipped' } : row
  })
}

export function firstFailedProjectCheck(
  rows: readonly ProjectCheckRow[]
): ProjectCheckOutcome | null {
  const failed = rows.find((row) => row.state === 'failed')
  if (!failed) {
    return null
  }
  return {
    id: failed.id,
    script: failed.script,
    command: failed.command,
    exitCode: failed.exitCode ?? 1,
    output: failed.output ?? ''
  }
}

export function projectCheckRunState(rows: readonly ProjectCheckRow[]): ProjectCheckRunState {
  if (rows.length === 0) {
    return 'idle'
  }
  if (rows.some((row) => row.state === 'running' || row.state === 'waiting')) {
    return 'running'
  }
  if (rows.some((row) => row.state === 'failed')) {
    return 'failed'
  }
  return rows.some((row) => row.state === 'canceled') ? 'canceled' : 'passed'
}
