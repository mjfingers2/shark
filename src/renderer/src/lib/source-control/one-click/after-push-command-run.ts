import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store/index'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { tailProjectCheckOutput } from '../../../../../shared/project-checks/project-check-plan'
import type { WorkspaceCommandResult } from '../../../../../shared/project-checks/workspace-command-result'

// Shark: the command the user keeps in settings, run in the session's folder once its work is pushed.

export async function runAfterPushCommand(workspacePath: string): Promise<void> {
  const typed = useAppStore.getState().settings?.sharkAfterPushCommand?.trim() ?? ''
  if (typed === '') {
    return
  }
  const toastId = toast.loading(
    translate('shark.afterPush.working', 'Running {{command}}…', { command: typed })
  )
  const result = await callRuntimeRpc<WorkspaceCommandResult>(
    { kind: 'local' },
    'workspaceCommand.runShell',
    { workspacePath, runId: `after-push:${Date.now()}`, commandLine: typed }
  ).catch((error: unknown) => ({
    exitCode: 1,
    output: error instanceof Error ? error.message : String(error),
    canceled: false
  }))
  if (result.exitCode === 0) {
    toast.success(translate('shark.afterPush.done', '{{command}} finished.', { command: typed }), {
      id: toastId
    })
    return
  }
  toast.error(translate('shark.afterPush.failed', '{{command}} failed.', { command: typed }), {
    id: toastId,
    description: tailProjectCheckOutput(result.output, 6)
  })
}
