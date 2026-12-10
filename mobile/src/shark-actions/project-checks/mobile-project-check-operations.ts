import * as z from 'zod'
import { salvagingArray } from '../../../../src/shared/zod-salvage'
import { bindDeferredRpcOperation, defineRpcOperation } from '../../transport/rpc/rpc-operation'
import { rpcResultVariant } from '../../transport/rpc/rpc-operation-result-reader'

// Shark: the desktop's project checks (typecheck, lint, test, build) as the phone runs them.

const planReplySchema = z.looseObject({
  checks: salvagingArray(
    z.looseObject({
      id: z.enum(['typecheck', 'lint', 'test', 'build']),
      script: z.string(),
      command: z.array(z.string())
    })
  )
})

const runReplySchema = z.looseObject({
  exitCode: z.number().catch(1),
  output: z.string().catch(''),
  canceled: z.boolean().catch(false)
})

const okReplySchema = z.looseObject({ ok: z.literal(true) })

export const projectCheckPlanRead = bindDeferredRpcOperation(
  defineRpcOperation({
    name: 'project-checks.plan',
    method: 'projectChecks.plan',
    acceptance: 'require-result-or-throw-message',
    barrier: 'after-caller-barrier',
    read: rpcResultVariant('project-checks-plan', planReplySchema)
  })
)

export const workspaceCommandRun = bindDeferredRpcOperation(
  defineRpcOperation({
    name: 'workspace-command.run',
    method: 'workspaceCommand.run',
    acceptance: 'require-result-or-throw-message',
    barrier: 'after-caller-barrier',
    read: rpcResultVariant('workspace-command-run', runReplySchema)
  })
)

export const workspaceCommandCancel = bindDeferredRpcOperation(
  defineRpcOperation({
    name: 'workspace-command.cancel',
    method: 'workspaceCommand.cancel',
    acceptance: 'require-result-or-throw-message',
    barrier: 'after-caller-barrier',
    read: rpcResultVariant('workspace-command-cancel', okReplySchema)
  })
)
