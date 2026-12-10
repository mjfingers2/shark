import { defineMethod } from '../../core'
import {
  ProjectCheckPlan,
  WorkspaceCommandCancel,
  WorkspaceCommandRun,
  WorkspaceShellCommandRun
} from '../../../../../shared/rpc-contract/project-checks/project-check-params'
import { afterPushCommandArgv } from '../../../../../shared/source-control/one-click/after-push-command'
import { planWorkspaceChecks } from '../../../../project-checks/project-check-discovery'
import { resolveWorkspacePath } from '../../../../project-checks/workspace-path-resolution'
import {
  cancelWorkspaceCommand,
  runWorkspaceCommand
} from '../../../../workspace-commands/workspace-command-run'

// Shark: one command per call, so the check panel fills in row by row instead of waiting for the lot.

export const PROJECT_CHECK_METHODS = [
  defineMethod({
    name: 'projectChecks.plan',
    permission: 'workspace',
    params: ProjectCheckPlan,
    handler: async (params, { runtime }) => ({
      checks: await planWorkspaceChecks(await resolveWorkspacePath(runtime, params))
    })
  }),
  defineMethod({
    name: 'workspaceCommand.run',
    permission: 'workspace',
    params: WorkspaceCommandRun,
    handler: async (params, { runtime }) =>
      runWorkspaceCommand({
        runId: params.runId,
        workspacePath: await resolveWorkspacePath(runtime, params),
        command: params.command
      })
  }),
  defineMethod({
    name: 'workspaceCommand.runShell',
    permission: 'workspace',
    params: WorkspaceShellCommandRun,
    handler: async (params, { runtime }) => {
      const command = afterPushCommandArgv(params.commandLine, process.platform)
      if (!command) {
        return { exitCode: 0, output: '', canceled: false }
      }
      return runWorkspaceCommand({
        runId: params.runId,
        workspacePath: await resolveWorkspacePath(runtime, params),
        command
      })
    }
  }),
  defineMethod({
    name: 'workspaceCommand.cancel',
    permission: 'workspace',
    params: WorkspaceCommandCancel,
    handler: async (params) => {
      cancelWorkspaceCommand(params.runId)
      return { ok: true as const }
    }
  })
]
