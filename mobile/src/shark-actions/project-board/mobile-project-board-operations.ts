import * as z from 'zod'
import { salvagingArray } from '../../../../src/shared/zod-salvage'
import { bindDeferredRpcOperation, defineRpcOperation } from '../../transport/rpc/rpc-operation'
import { rpcResultVariant } from '../../transport/rpc/rpc-operation-result-reader'

// Shark: every project on the computer and where its git work stands, for the phone's board.

const rowSchema = z.looseObject({
  repoId: z.string().catch(''),
  name: z.string().catch(''),
  path: z.string().catch(''),
  branch: z.string().nullable().catch(null),
  changedFiles: z.number().catch(0),
  ahead: z.number().catch(0),
  lastCommitSubject: z.string().nullable().catch(null),
  lastCommitAt: z.number().nullable().catch(null)
})

const statusReplySchema = z.looseObject({ rows: salvagingArray(rowSchema) })

export const projectBoardStatusRead = bindDeferredRpcOperation(
  defineRpcOperation({
    name: 'project-board.status',
    method: 'projectBoard.status',
    acceptance: 'require-result-or-throw-message',
    barrier: 'after-caller-barrier',
    read: rpcResultVariant('project-board-status', statusReplySchema)
  })
)
