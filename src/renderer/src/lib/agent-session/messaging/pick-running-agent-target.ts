import { useAppStore } from '@/store/index'
import {
  deriveRunningAgentSendTargets,
  deriveStatuslessStructuredAgentSendTargets,
  type RunningAgentSendTarget
} from './running-agent-targets'

/** The session's chat first; a terminal agent only when the session has no chat to take it. */
export function pickRunningAgentTarget(worktreeId: string): RunningAgentSendTarget | null {
  const state = useAppStore.getState()
  const targets = [
    ...deriveRunningAgentSendTargets(state, worktreeId),
    ...deriveStatuslessStructuredAgentSendTargets(state, worktreeId)
  ].filter((target) => target.status === 'eligible')
  return targets.find((target) => target.kind === 'structured-session') ?? targets[0] ?? null
}
