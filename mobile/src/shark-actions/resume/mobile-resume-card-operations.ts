import * as z from 'zod'
import { bindDeferredRpcOperation, defineRpcOperation } from '../../transport/rpc/rpc-operation'
import { rpcResultVariant } from '../../transport/rpc/rpc-operation-result-reader'

// Shark: where a session left off, as the phone asks the computer for it.

const statusSchema = z.looseObject({
  repoId: z.string().catch(''),
  name: z.string().catch(''),
  path: z.string().catch(''),
  branch: z.string().nullable().catch(null),
  changedFiles: z.number().catch(0),
  ahead: z.number().catch(0),
  lastCommitSubject: z.string().nullable().catch(null),
  lastCommitAt: z.number().nullable().catch(null)
})

const readReplySchema = z.looseObject({
  card: z
    .looseObject({ status: statusSchema, nextTodo: z.string().nullable().catch(null) })
    .nullable()
    .catch(null)
})

export const resumeCardRead = bindDeferredRpcOperation(
  defineRpcOperation({
    name: 'resume-card.read',
    method: 'resumeCard.read',
    acceptance: 'require-result-or-throw-message',
    barrier: 'after-caller-barrier',
    read: rpcResultVariant('resume-card-read', readReplySchema)
  })
)
