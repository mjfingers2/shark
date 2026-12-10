import { create } from 'zustand'
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store/index'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import {
  sortProjectBoardRows,
  type ProjectBoardRow
} from '../../../../shared/project-board/project-board-row'

// Shark: the board of every project on this computer — branch, unfinished work and last commit —
// so one window answers what twenty folders are doing.

type ProjectBoardState = {
  open: boolean
  loading: boolean
  rows: readonly ProjectBoardRow[]
}

export const useProjectBoard = create<ProjectBoardState>(() => ({
  open: false,
  loading: false,
  rows: []
}))

export async function openProjectBoard(): Promise<void> {
  useProjectBoard.setState({ open: true, loading: true })
  const result = await callRuntimeRpc<{ rows: ProjectBoardRow[] }>(
    { kind: 'local' },
    'projectBoard.status',
    {}
  ).catch(() => null)
  useProjectBoard.setState({
    loading: false,
    rows: sortProjectBoardRows(result?.rows ?? [])
  })
}

export function closeProjectBoard(): void {
  useProjectBoard.setState({ open: false })
}

/** Opening a project from the board means going to the session that is already there. */
export function openProjectFromBoard(repoId: string): void {
  const state = useAppStore.getState()
  const worktrees = selectWorktreesByRepo(state)[repoId] ?? []
  const worktree = worktrees[0]
  if (!worktree) {
    toast.info(
      translate(
        'shark.board.noSession',
        'This project has no session yet. Open it from the sidebar.'
      )
    )
    return
  }
  state.setActiveWorktree(worktree.id, worktree.hostId)
  closeProjectBoard()
}
