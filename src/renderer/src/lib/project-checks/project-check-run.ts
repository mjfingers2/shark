import { create } from 'zustand'
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store/index'
import { findWorktreeById } from '@/store/github/refresh/worktree-refresh'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { sendMessageToAgent } from '@/lib/agent-session/messaging/agent-message-send'
import { runningAgentMessageTarget } from '@/lib/agent-session/messaging/running-agent-targets'
import { pickRunningAgentTarget } from '@/lib/agent-session/messaging/pick-running-agent-target'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../shared/execution-host'
import {
  formatProjectCheckFailureForAgent,
  type ProjectCheck
} from '../../../../shared/project-checks/project-check-plan'
import {
  applyProjectCheckResult,
  firstFailedProjectCheck,
  markProjectCheckRunning,
  projectCheckRunState,
  startProjectCheckRows,
  type ProjectCheckRow
} from '../../../../shared/project-checks/project-check-progress'
import type { WorkspaceCommandResult } from '../../../../shared/project-checks/workspace-command-result'

// Shark: the top-of-window check button — runs the project's own checks one after another
// and keeps each session's rows, so the panel can be closed and reopened mid-run.

type ProjectCheckState = {
  rowsByWorktreeId: Record<string, readonly ProjectCheckRow[]>
  runIdByWorktreeId: Record<string, string>
}

export const useProjectChecks = create<ProjectCheckState>(() => ({
  rowsByWorktreeId: {},
  runIdByWorktreeId: {}
}))

function setRows(worktreeId: string, rows: readonly ProjectCheckRow[]): void {
  useProjectChecks.setState((state) => ({
    rowsByWorktreeId: { ...state.rowsByWorktreeId, [worktreeId]: rows }
  }))
}

function currentRows(worktreeId: string): readonly ProjectCheckRow[] {
  return useProjectChecks.getState().rowsByWorktreeId[worktreeId] ?? []
}

function claimRun(worktreeId: string, runId: string): void {
  useProjectChecks.setState((state) => ({
    runIdByWorktreeId: { ...state.runIdByWorktreeId, [worktreeId]: runId }
  }))
}

function releaseRun(worktreeId: string, runId: string): void {
  useProjectChecks.setState((state) =>
    state.runIdByWorktreeId[worktreeId] === runId
      ? {
          runIdByWorktreeId: Object.fromEntries(
            Object.entries(state.runIdByWorktreeId).filter(([key]) => key !== worktreeId)
          )
        }
      : state
  )
}

export function isProjectCheckRunning(state: ProjectCheckState, worktreeId: string): boolean {
  return state.runIdByWorktreeId[worktreeId] !== undefined
}

function localWorkspacePath(worktreeId: string): string | null {
  const state = useAppStore.getState()
  const worktree = findWorktreeById(state, worktreeId)
  if (!worktree) {
    return null
  }
  return worktree.hostId && worktree.hostId !== LOCAL_EXECUTION_HOST_ID ? null : worktree.path
}

/** Runs every check the project has, newest result first on screen, stopping at the first failure. */
export async function runProjectChecks(worktreeId: string): Promise<void> {
  if (isProjectCheckRunning(useProjectChecks.getState(), worktreeId)) {
    return
  }
  const workspacePath = localWorkspacePath(worktreeId)
  if (workspacePath === null) {
    toast.error(
      translate('shark.checks.localOnly', 'Checks run for sessions on this computer only.')
    )
    return
  }
  const runId = `${worktreeId}:${Date.now()}`
  claimRun(worktreeId, runId)
  try {
    const { checks } = await callRuntimeRpc<{ checks: ProjectCheck[] }>(
      { kind: 'local' },
      'projectChecks.plan',
      { workspacePath }
    )
    setRows(worktreeId, startProjectCheckRows(checks))
    if (checks.length === 0) {
      toast.info(
        translate('shark.checks.none', 'This project has no typecheck, lint, test or build script.')
      )
      return
    }
    for (const check of checks) {
      if (useProjectChecks.getState().runIdByWorktreeId[worktreeId] !== runId) {
        return
      }
      setRows(worktreeId, markProjectCheckRunning(currentRows(worktreeId), check.id))
      const result = await callRuntimeRpc<WorkspaceCommandResult>(
        { kind: 'local' },
        'workspaceCommand.run',
        { workspacePath, runId, command: check.command }
      ).catch((error: unknown) => ({
        exitCode: 1,
        output: error instanceof Error ? error.message : String(error),
        canceled: false
      }))
      const rows = applyProjectCheckResult(currentRows(worktreeId), check.id, result)
      setRows(worktreeId, rows)
      if (projectCheckRunState(rows) !== 'running') {
        return
      }
    }
  } finally {
    releaseRun(worktreeId, runId)
  }
}

export function cancelProjectChecks(worktreeId: string): void {
  const runId = useProjectChecks.getState().runIdByWorktreeId[worktreeId]
  if (runId === undefined) {
    return
  }
  releaseRun(worktreeId, runId)
  void callRuntimeRpc({ kind: 'local' }, 'workspaceCommand.cancel', { runId }).catch(() => {})
}

/** Hands the failing command and the tail of its output to the session's agent. */
export async function sendProjectCheckFailureToAgent(worktreeId: string): Promise<void> {
  const failure = firstFailedProjectCheck(currentRows(worktreeId))
  if (!failure) {
    return
  }
  const target = pickRunningAgentTarget(worktreeId)
  if (!target) {
    toast.error(
      translate(
        'shark.checks.noAgent',
        'Start a chat in this session first, then send the failure.'
      )
    )
    return
  }
  const result = await sendMessageToAgent({
    worktreeId,
    target: runningAgentMessageTarget(target),
    prompt: formatProjectCheckFailureForAgent(failure)
  })
  if (result.status !== 'sent') {
    toast.error(translate('shark.checks.sendFailed', 'Could not send the failure to the agent.'))
    return
  }
  toast.success(translate('shark.checks.sent', 'Sent the failing check to the agent.'))
}
