import { gitExecFileAsync } from '../git/command-runner/git-exec-file'
import {
  countChangedFiles,
  parseAheadCount,
  parseLastCommit,
  type ProjectBoardRow
} from '../../shared/project-board/project-board-row'

// Shark: reads where each project's git work stands for the board. Read-only commands only,
// a few projects at a time so twenty of them do not swamp the machine.

const PARALLEL_PROJECTS = 6
const GIT_TIMEOUT_MS = 10_000

async function readGit(cwd: string, args: string[]): Promise<string> {
  return gitExecFileAsync(args, { cwd, timeout: GIT_TIMEOUT_MS })
    .then((result) => String(result.stdout))
    .catch(() => '')
}

async function readProject(project: {
  repoId: string
  name: string
  path: string
}): Promise<ProjectBoardRow> {
  const [branch, porcelain, lastCommit, aheadBehind] = await Promise.all([
    readGit(project.path, ['rev-parse', '--abbrev-ref', 'HEAD']),
    readGit(project.path, ['status', '--porcelain']),
    readGit(project.path, ['log', '-1', '--format=%ct%x00%s']),
    readGit(project.path, ['rev-list', '--left-right', '--count', '@{upstream}...HEAD'])
  ])
  const commit = parseLastCommit(lastCommit)
  const branchName = branch.trim()
  return {
    repoId: project.repoId,
    name: project.name,
    path: project.path,
    branch: branchName === '' ? null : branchName,
    changedFiles: countChangedFiles(porcelain),
    ahead: parseAheadCount(aheadBehind),
    lastCommitSubject: commit.subject,
    lastCommitAt: commit.committedAt
  }
}

export async function readProjectBoardStatus(
  projects: readonly { repoId: string; name: string; path: string }[]
): Promise<ProjectBoardRow[]> {
  const rows: ProjectBoardRow[] = []
  for (let index = 0; index < projects.length; index += PARALLEL_PROJECTS) {
    const batch = projects.slice(index, index + PARALLEL_PROJECTS)
    rows.push(...(await Promise.all(batch.map(readProject))))
  }
  return rows
}
