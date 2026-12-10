import type { OrcaRuntimeService } from '../runtime/orca-runtime'

// Shark: a client names the workspace the way it knows it — the desktop window by path, a phone
// or the browser client by session selector — and the desktop turns that into a folder.

export async function resolveWorkspacePath(
  runtime: Pick<OrcaRuntimeService, 'showManagedWorktree'>,
  params: { worktree?: string; workspacePath?: string }
): Promise<string> {
  if (params.workspacePath !== undefined) {
    return params.workspacePath
  }
  if (params.worktree === undefined) {
    throw new Error('name the workspace by worktree or workspacePath')
  }
  const worktree = await runtime.showManagedWorktree(params.worktree)
  if (!worktree.path) {
    throw new Error('That session has no folder on this computer.')
  }
  return worktree.path
}
