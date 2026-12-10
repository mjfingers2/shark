import { runProcess } from '@orca/process-host'
import { stripAnsiEscapeSequences } from '../../shared/ansi-escape-sequences'
import { resolveLoginShellEnvironment } from '../startup/shell-environment/login-shell-environment'
import type { WorkspaceCommandResult } from '../../shared/project-checks/workspace-command-result'

// Shark: runs one command inside a workspace and reports how it ended — used by the check
// button (one check per call) and by the command that runs after a one-click commit and push.

/** A build can print megabytes; the end is what names the failure. */
const MAX_OUTPUT_BYTES = 200_000
const COMMAND_TIMEOUT_MS = 20 * 60 * 1000

const running = new Map<string, AbortController>()

/** Runs the command to the end and answers with its exit code and the tail of what it printed. */
export async function runWorkspaceCommand(args: {
  runId: string
  workspacePath: string
  command: readonly string[]
}): Promise<WorkspaceCommandResult> {
  const [program, ...commandArgs] = args.command
  if (program === undefined) {
    return { exitCode: 1, output: 'No command to run.', canceled: false }
  }
  const env = await resolveLoginShellEnvironment()
  const canceller = new AbortController()
  running.set(args.runId, canceller)
  try {
    const result = await runProcess(
      {
        program,
        args: commandArgs,
        cwd: args.workspacePath,
        env: { ...env, CI: '1', FORCE_COLOR: '0' },
        timeoutMs: COMMAND_TIMEOUT_MS,
        maxOutputBytes: MAX_OUTPUT_BYTES,
        signal: canceller.signal
      },
      'tail'
    )
    const output = stripAnsiEscapeSequences(`${result.stdout}${result.stderr}`)
    return {
      exitCode: result.code ?? 1,
      output,
      canceled: canceller.signal.aborted || result.timedOut
    }
  } catch (error) {
    return {
      exitCode: 1,
      output: error instanceof Error ? error.message : String(error),
      canceled: canceller.signal.aborted
    }
  } finally {
    running.delete(args.runId)
  }
}

export function cancelWorkspaceCommand(runId: string): void {
  running.get(runId)?.abort()
  running.delete(runId)
}
