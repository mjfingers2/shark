import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { withTimeout } from '../../../../../../shared/promise-timeout-fallback'
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  NativeChatModelSwitchContext,
  type NativeChatModelSwitch
} from '../../session/options/controls/native-chat-model-switch-context'

type ModelSwitchTarget = { agent: 'antigravity' | 'codex'; model: string }
import type { ReactNode } from 'react'
import { useAppStore } from '@/store/index'
import { structuredChatTabById } from '@/lib/agent-session/tab-identity/structured-chat-tab-index'
import { useStructuredChatTabConversationName } from '@/runtime/native-chat/naming/structured-conversation-name'
import { AgentSessionContinuationDialog } from '@/components/agent-session-continuation/AgentSessionContinuationDialog'
import { buildAgentSessionContinuationPrompt } from '@/lib/agent-session/context/agent-session-continuation'
import { useNativeChatAutoHandOff } from './use-native-chat-auto-hand-off'
import { launchAgentSessionContinuation } from '@/lib/agent-session/launch/continuation/launch-agent-session-continuation'
import type { AgentSessionContinuationRequest } from '@/lib/agent-session/context/agent-session-continuation'
import { isTuiAgent } from '../../../../../../shared/agent-launch/catalog/tui-agent-config'
import { callStructuredAgentSession } from '@/runtime/native-chat/requests/structured-agent-session-call'
import { supportsStructuredAgentSessionContinuationContext } from '@/runtime/native-chat/host-capabilities/structured-agent-session-host-support'
import { executionHostIdForStructuredTarget } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { buildAgentSessionHandoffContext } from '../../../../../../shared/native-chat/transcript/agent-session-handoff-context'
import type { AgentSessionContinuationContext } from '../../../../../../shared/agent-session/agent-session-wire'
import type { NativeChatMessage } from '../../../../../../shared/native-chat/native-chat-types'
import type { NativeChatStructuredViewProps } from '../../native-chat-view-types'
import type { NativeChatFileLinkContext } from '../../links/actions/native-chat-file-link-context'

export type NativeChatHandOff = {
  /** This chat can seed another agent from its owning workspace. */
  available: boolean
  preparing: boolean
  open: () => void
  /** Shark: continues in a new session of the same agent with a focused summary, without the dialog. */
  startAutomatically: () => void
  /** Shark: wraps the pane so its model menu can continue the chat in another agent's model. */
  provide: (node: ReactNode) => ReactNode
  /** Drops a pending or open hand-off, e.g. when the conversation it describes moves on. */
  reset: () => void
  dialog: ReactNode
}

export function useNativeChatHandOff({
  pane,
  directory,
  turn,
  focusComposer
}: {
  pane: Pick<
    NativeChatStructuredViewProps,
    'tabId' | 'groupId' | 'sessionId' | 'target' | 'agent' | 'isVisible'
  >
  directory: NativeChatFileLinkContext | null
  /** The conversation and its turn state; Shark continues a long one in a new session on its own. */
  turn: {
    messages: readonly NativeChatMessage[]
    epoch: string | null
    isWorking: boolean
    contextUsage?: { percentage: number } | null
    prompts: readonly unknown[]
  }
  focusComposer: () => void
}): NativeChatHandOff {
  const { messages, epoch } = turn
  const intentKey = JSON.stringify([
    executionHostIdForStructuredTarget(pane.target),
    pane.sessionId,
    pane.agent,
    pane.isVisible,
    epoch,
    directory
  ])
  const operationSerial = useRef(0)
  type Attempt = { key: string; operation: number } & (
    | { phase: 'preparing' }
    | { phase: 'prepared'; request: AgentSessionContinuationRequest }
  )
  const active = useRef<Attempt | null>(null)
  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const retire = useCallback(() => {
    active.current = null
    setAttempt(null)
  }, [])
  useLayoutEffect(() => {
    retire()
    return () => {
      retire()
    }
  }, [intentKey, retire])
  const chatTab = useAppStore((state) =>
    directory
      ? structuredChatTabById(state.unifiedTabsByWorktree, directory.worktreeId, pane.tabId)
      : undefined
  )
  const conversationName = useStructuredChatTabConversationName(chatTab)
  const currentAttempt = attempt === active.current && attempt?.key === intentKey ? attempt : null
  const request = currentAttempt?.phase === 'prepared' ? currentAttempt.request : null
  // The dialog launches in the chat's workspace, so it must be the same host the chat runs on.
  const available = Boolean(
    pane.isVisible &&
    epoch &&
    directory &&
    isTuiAgent(pane.agent) &&
    directory.runtimeEnvironmentId ===
      (pane.target.kind === 'environment' ? pane.target.environmentId : null)
  )
  const prepare = useCallback(
    async (mode: 'dialog' | 'auto' | { switchTo: ModelSwitchTarget }): Promise<void> => {
      if (!available || !directory || !epoch || !isTuiAgent(pane.agent)) {
        return
      }
      if (active.current) {
        return
      }
      const current: Attempt = {
        key: intentKey,
        operation: ++operationSerial.current,
        phase: 'preparing'
      }
      active.current = current
      setAttempt(current)
      const switchTo = typeof mode === 'object' ? mode.switchTo : null
      const ownAgent = pane.agent
      // Shark: a model from another agent continues there; an empty chat just opens it.
      const launchElsewhere = (prompt: string): void => {
        void launchAgentSessionContinuation({
          agent: switchTo?.agent ?? ownAgent,
          prompt,
          worktreeId: directory.worktreeId,
          groupId: pane.groupId,
          initialCwd: directory.worktreePath,
          launchSource: 'native_chat',
          ...(switchTo ? { chatSessionOptions: { model: switchTo.model } } : {})
        })
          .then((opened) => {
            // Shark: a model switch replaces this chat in place instead of adding a second tab.
            if (opened && switchTo) {
              useAppStore.getState().closeUnifiedTab(pane.tabId, {
                preserveWorktreeSelection: true,
                recordInteraction: false
              })
            }
          })
          .finally(() => {
            if (active.current === current) {
              retire()
            }
          })
      }
      if (switchTo && messages.length === 0) {
        launchElsewhere('')
        return
      }
      const context = await withTimeout(
        (async () => {
          if (
            !(await supportsStructuredAgentSessionContinuationContext(pane.target)) ||
            active.current !== current ||
            current.phase !== 'preparing'
          ) {
            return null
          }
          return callStructuredAgentSession<AgentSessionContinuationContext>(
            pane.target,
            'agentSession.continuationContext',
            {
              sessionId: pane.sessionId,
              workspaceId: directory.worktreeId,
              expectedCursor: { epoch, sequence: 0 }
            }
          )
        })(),
        30_000,
        null
      )
      if (active.current !== current || current.phase !== 'preparing') {
        return
      }
      if (context?.status === 'superseded') {
        retire()
        return
      }
      const saved = context?.status === 'current' && typeof context.capturedText === 'string'
      const transcriptPath = saved ? context.transcriptPath : undefined
      const source = {
        sourceKind: 'chat' as const,
        sourceAgent: pane.agent,
        sourceTitle: chatTab?.customLabel?.trim() || conversationName || chatTab?.label,
        sourceWorkingDirectory: directory.worktreePath,
        transcriptPath,
        capturedText: saved
          ? (context.capturedText ?? '')
          : buildAgentSessionHandoffContext(messages)
      }
      const focusedPrompt = buildAgentSessionContinuationPrompt(source, 'focused')
      if (switchTo || (focusedPrompt && mode === 'auto')) {
        // Still held as this attempt while the launch runs, so a second trigger cannot start another.
        launchElsewhere(focusedPrompt ?? '')
        return
      }
      if (focusedPrompt) {
        const prepared: Attempt = {
          ...current,
          phase: 'prepared',
          request: {
            source,
            worktreeId: directory.worktreeId,
            workspacePath: directory.worktreePath,
            initialCwd: directory.worktreePath,
            groupId: pane.groupId,
            launchSource: 'native_chat'
          }
        }
        active.current = prepared
        setAttempt(prepared)
      } else {
        retire()
        toast.error(
          translate(
            'components.agentSessionContinuation.noContext',
            'No session context is available to continue in a new session.'
          )
        )
        focusComposer()
      }
    },
    [
      available,
      intentKey,
      retire,
      epoch,
      focusComposer,
      directory,
      pane.agent,
      pane.groupId,
      pane.sessionId,
      pane.tabId,
      pane.target,
      chatTab,
      conversationName,
      messages
    ]
  )
  const open = useCallback(() => {
    void prepare('dialog')
  }, [prepare])
  const startAutomatically = useCallback(() => {
    void prepare('auto')
  }, [prepare])
  const modelSwitch = useMemo<NativeChatModelSwitch>(
    () => ({
      agent: pane.agent,
      target: pane.target,
      available,
      switchTo: (agent, model) => void prepare({ switchTo: { agent, model } })
    }),
    [pane.agent, pane.target, available, prepare]
  )
  const handOff: NativeChatHandOff = {
    available,
    preparing: currentAttempt?.phase === 'preparing',
    open,
    startAutomatically,
    provide: (node) => (
      <NativeChatModelSwitchContext value={modelSwitch}>{node}</NativeChatModelSwitchContext>
    ),
    reset: retire,
    dialog: currentAttempt ? (
      <AgentSessionContinuationDialog
        key={currentAttempt.operation}
        open
        request={request}
        sourceWorkingDirectory={directory?.worktreePath}
        onOpenChange={(isOpen) => {
          if (!isOpen && active.current === currentAttempt) {
            retire()
          }
        }}
      />
    ) : null
  }
  useNativeChatAutoHandOff({
    sessionId: pane.sessionId,
    isWorking: turn.isWorking,
    percentage: turn.contextUsage?.percentage,
    hasPendingPrompt: turn.prompts.length > 0,
    handOff
  })
  return handOff
}
