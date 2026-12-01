import { createContext } from 'react'
import type { RuntimeClientTarget } from '../../../../../../../shared/remote-runtime/host-catalog/runtime-client-target'

/** Shark: lets a chat's model menu continue the conversation in another agent's chat. */
export type NativeChatModelSwitch = {
  /** The agent this chat runs. */
  agent: string
  /** The host whose account lists the other agent's models. */
  target: RuntimeClientTarget
  /** False while the chat cannot seed another session, e.g. a hidden pane or no workspace. */
  available: boolean
  switchTo: (agent: 'antigravity' | 'codex', model: string) => void
}

export const NativeChatModelSwitchContext = createContext<NativeChatModelSwitch | null>(null)
