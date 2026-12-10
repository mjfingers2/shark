import { useCallback, useRef, useState } from 'react'
import { translate } from '../../i18n/mobile-i18n'
import { triggerError, triggerSuccess } from '../../platform/haptics/haptics'
import type { UnvalidatedRpcRequestPort } from '../../transport/rpc/unvalidated-rpc-request-port'
import {
  applyProjectCheckResult,
  markProjectCheckRunning,
  projectCheckRunState,
  startProjectCheckRows,
  type ProjectCheckRow
} from '../../../../src/shared/project-checks/project-check-progress'
import {
  projectCheckPlanRead,
  workspaceCommandCancel,
  workspaceCommandRun
} from './mobile-project-check-operations'

// Shark: the phone's take on the desktop's check button — the same rows, run one at a time
// on the computer, stopping at the first failure.

const PLAN_TIMEOUT_MS = 15_000
const RUN_TIMEOUT_MS = 20 * 60 * 1000

export type MobileProjectChecks = {
  rows: readonly ProjectCheckRow[]
  running: boolean
  error: string | null
  run: () => void
  stop: () => void
}

export function useMobileProjectChecks({
  client,
  worktreeId
}: {
  client: UnvalidatedRpcRequestPort | null
  worktreeId: string
}): MobileProjectChecks {
  const [rows, setRows] = useState<readonly ProjectCheckRow[]>([])
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const runIdRef = useRef<string | null>(null)

  const stop = useCallback(() => {
    const runId = runIdRef.current
    runIdRef.current = null
    setRunning(false)
    if (runId && client) {
      void workspaceCommandCancel.request(client, { runId }).catch(() => {})
    }
  }, [client])

  const run = useCallback(() => {
    if (!client || runIdRef.current !== null) {
      return
    }
    const worktree = `id:${worktreeId}`
    const runId = `${worktreeId}:${Date.now()}`
    runIdRef.current = runId
    setRunning(true)
    setError(null)
    void (async () => {
      try {
        const plan = await projectCheckPlanRead
          .request(client, { worktree }, { timeoutMs: PLAN_TIMEOUT_MS })
          .then((reply) => projectCheckPlanRead.interpret(reply))
        let current = startProjectCheckRows(plan.checks)
        setRows(current)
        if (plan.checks.length === 0) {
          setError(
            translate(
              'shark.checks.none',
              'This project has no typecheck, lint, test or build script.'
            )
          )
          return
        }
        for (const check of plan.checks) {
          if (runIdRef.current !== runId) {
            return
          }
          current = markProjectCheckRunning(current, check.id)
          setRows(current)
          const result = await workspaceCommandRun
            .request(
              client,
              { worktree, runId, command: check.command },
              { timeoutMs: RUN_TIMEOUT_MS }
            )
            .then((reply) => workspaceCommandRun.interpret(reply))
          if (runIdRef.current !== runId) {
            return
          }
          current = applyProjectCheckResult(current, check.id, result)
          setRows(current)
          if (projectCheckRunState(current) !== 'running') {
            break
          }
        }
        if (projectCheckRunState(current) === 'passed') {
          triggerSuccess()
        } else {
          triggerError()
        }
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : String(caught))
        triggerError()
      } finally {
        if (runIdRef.current === runId) {
          runIdRef.current = null
          setRunning(false)
        }
      }
    })()
  }, [client, worktreeId])

  return { rows, running, error, run, stop }
}
