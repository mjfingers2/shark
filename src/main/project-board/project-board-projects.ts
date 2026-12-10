import type { OrcaRuntimeService } from '../runtime/orca-runtime'
import { LOCAL_EXECUTION_HOST_ID } from '../../shared/execution-host'

// Shark: which projects the board covers — the ones whose folders live on this computer.

export function listLocalBoardProjects(
  runtime: Pick<OrcaRuntimeService, 'requireStore'>
): { repoId: string; name: string; path: string }[] {
  return runtime
    .requireStore()
    .getRepos()
    .filter(
      (repo) =>
        !repo.connectionId &&
        (repo.executionHostId === undefined ||
          repo.executionHostId === null ||
          repo.executionHostId === LOCAL_EXECUTION_HOST_ID) &&
        repo.hiddenAt === undefined
    )
    .map((repo) => ({ repoId: repo.id, name: repo.displayName, path: repo.path }))
}
