import { readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import {
  planProjectChecks,
  type ProjectCheck
} from '../../shared/project-checks/project-check-plan'
import { packageManagerFromLockfiles } from '../../shared/workspace-setup/setup-script-package-manager-suggestion'

// Shark: what the top-of-window check button can run here — the project's own
// typecheck, lint, test and build scripts, read from package.json and its lockfile.

const LOCKFILE_NAMES = [
  'pnpm-lock.yaml',
  'bun.lock',
  'bun.lockb',
  'yarn.lock',
  'package-lock.json',
  'npm-shrinkwrap.json'
] as const

async function fileExists(path: string): Promise<boolean> {
  return stat(path).then(
    () => true,
    () => false
  )
}

async function readPackageScripts(
  workspacePath: string
): Promise<Readonly<Record<string, unknown>> | null> {
  const content = await readFile(join(workspacePath, 'package.json'), 'utf8').catch(() => null)
  if (content === null) {
    return null
  }
  try {
    const parsed: unknown = JSON.parse(content)
    if (parsed === null || typeof parsed !== 'object') {
      return null
    }
    const scripts: unknown = Object.hasOwn(parsed, 'scripts')
      ? Object.getOwnPropertyDescriptor(parsed, 'scripts')?.value
      : undefined
    return scripts !== null && typeof scripts === 'object'
      ? Object.fromEntries(Object.entries(scripts))
      : {}
  } catch {
    return null
  }
}

/** The checks this project can run, read from its package.json and lockfile. */
export async function planWorkspaceChecks(workspacePath: string): Promise<ProjectCheck[]> {
  const scripts = await readPackageScripts(workspacePath)
  if (!scripts) {
    return []
  }
  const present = await Promise.all(
    LOCKFILE_NAMES.map(async (name) =>
      (await fileExists(join(workspacePath, name))) ? name : null
    )
  )
  const packageManager =
    packageManagerFromLockfiles(present.filter((name) => name !== null)) ?? 'npm'
  return planProjectChecks({ scripts, packageManager })
}
