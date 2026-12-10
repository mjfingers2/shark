import type { PackageManagerName } from '../workspace-setup/setup-script-package-manager-suggestion'

// Shark: the "is it green?" button — which checks a project actually has, in the order whose
// failure is cheapest to read, and what the agent is told when one of them fails.

export type ProjectCheckId = 'typecheck' | 'lint' | 'test' | 'build'

export type ProjectCheck = {
  id: ProjectCheckId
  script: string
  command: readonly string[]
}

export type ProjectCheckOutcome = {
  id: ProjectCheckId
  script: string
  command: readonly string[]
  exitCode: number
  output: string
}

const CHECK_SCRIPT_ALIASES: readonly { id: ProjectCheckId; scripts: readonly string[] }[] = [
  { id: 'typecheck', scripts: ['typecheck', 'type-check', 'check-types', 'tc'] },
  { id: 'lint', scripts: ['lint'] },
  { id: 'test', scripts: ['test'] },
  { id: 'build', scripts: ['build'] }
]

const MAX_AGENT_OUTPUT_LINES = 120

function namedScript(scripts: Readonly<Record<string, unknown>>, name: string): string | null {
  const value = scripts[name]
  return typeof value === 'string' && value.trim() !== '' ? name : null
}

/** Cheapest failure first: types, then lint, then tests, then the whole build. */
export function planProjectChecks(input: {
  scripts: Readonly<Record<string, unknown>>
  packageManager: PackageManagerName
}): ProjectCheck[] {
  const checks: ProjectCheck[] = []
  for (const alias of CHECK_SCRIPT_ALIASES) {
    const script = alias.scripts.reduce<string | null>(
      (found, name) => found ?? namedScript(input.scripts, name),
      null
    )
    if (script !== null) {
      checks.push({ id: alias.id, script, command: [input.packageManager, 'run', script] })
    }
  }
  return checks
}

/** The end of a long log is where the failure is; the head is setup noise. */
export function tailProjectCheckOutput(output: string, maxLines = MAX_AGENT_OUTPUT_LINES): string {
  const lines = output.replace(/\s+$/, '').split('\n')
  return lines.length <= maxLines ? lines.join('\n') : lines.slice(-maxLines).join('\n')
}

/** What the agent is handed: the command that failed and the tail of what it printed. */
export function formatProjectCheckFailureForAgent(outcome: ProjectCheckOutcome): string {
  return [
    `\`${outcome.command.join(' ')}\` failed with exit code ${outcome.exitCode}. Find the cause and fix it:`,
    '',
    '```',
    tailProjectCheckOutput(outcome.output),
    '```'
  ].join('\n')
}
