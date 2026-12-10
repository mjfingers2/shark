import { create } from 'zustand'
import { useAppStore } from '@/store/index'
import { findWorktreeById } from '@/store/github/refresh/worktree-refresh'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../shared/execution-host'
import { hasSomethingToResume, type ResumeCard } from '../../../../shared/resume-card/resume-card'

// Shark: where this session left off. Loaded when a session is opened, and offered on its own
// the first time each session is opened in this run of the app.

type ResumeCardState = {
  cardByWorktreeId: Record<string, ResumeCard>
  loadingWorktreeId: string | null
  /** The session whose card should open itself, set once per session per app run. */
  announceWorktreeId: string | null
}

export const useResumeCard = create<ResumeCardState>(() => ({
  cardByWorktreeId: {},
  loadingWorktreeId: null,
  announceWorktreeId: null
}))

const announced = new Set<string>()

export async function loadResumeCard(
  worktreeId: string,
  options: { announce?: boolean } = {}
): Promise<void> {
  const state = useAppStore.getState()
  const worktree = findWorktreeById(state, worktreeId)
  if (!worktree || (worktree.hostId && worktree.hostId !== LOCAL_EXECUTION_HOST_ID)) {
    return
  }
  useResumeCard.setState({ loadingWorktreeId: worktreeId })
  const result = await callRuntimeRpc<{ card: ResumeCard | null }>(
    { kind: 'local' },
    'resumeCard.read',
    { workspacePath: worktree.path, name: worktree.displayName || worktree.branch || 'project' }
  ).catch(() => null)
  const card = result?.card ?? null
  useResumeCard.setState((current) => ({
    loadingWorktreeId: current.loadingWorktreeId === worktreeId ? null : current.loadingWorktreeId,
    cardByWorktreeId: card
      ? { ...current.cardByWorktreeId, [worktreeId]: card }
      : current.cardByWorktreeId,
    announceWorktreeId:
      options.announce === true && card && hasSomethingToResume(card)
        ? worktreeId
        : current.announceWorktreeId
  }))
}

/** The first visit to a session in this app run shows its card without being asked. */
export function announceResumeCardOnce(worktreeId: string): void {
  if (announced.has(worktreeId)) {
    void loadResumeCard(worktreeId)
    return
  }
  announced.add(worktreeId)
  void loadResumeCard(worktreeId, { announce: true })
}

export function clearResumeCardAnnouncement(): void {
  useResumeCard.setState({ announceWorktreeId: null })
}
