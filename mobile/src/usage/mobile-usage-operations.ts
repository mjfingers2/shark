import * as z from 'zod'
import { salvagingArray } from '../../../src/shared/zod-salvage'
import { bindDeferredRpcOperation, defineRpcOperation } from '../transport/rpc/rpc-operation'
import { rpcResultVariant } from '../transport/rpc/rpc-operation-result-reader'

// Shark: how much of each plan the computer has used, as the phone reads it.

const poolSchema = z.looseObject({
  kind: z.enum(['5h', 'weekly', 'weekly-fable', 'monthly', 'named']).catch('named'),
  name: z.string().optional(),
  usedPercent: z.number(),
  resetsAt: z.number().nullable().catch(null),
  resetDescription: z.string().nullable().catch(null)
})

// Why: an id the phone does not know would have no name to show, so the row is dropped instead.
const providerIdSchema = z.enum([
  'claude',
  'codex',
  'gemini',
  'antigravity',
  'cursor',
  'grok',
  'kimi',
  'minimax',
  'opencode-go',
  'zcode',
  'muse'
])

const providerSchema = z.looseObject({
  id: providerIdSchema,
  planType: z.string().nullable().catch(null),
  pools: salvagingArray(poolSchema)
})

const summarySchema = z.looseObject({ providers: salvagingArray(providerSchema) })

export const usageSummaryRead = bindDeferredRpcOperation(
  defineRpcOperation({
    name: 'usage.summary',
    method: 'usage.summary',
    acceptance: 'require-result-or-throw-message',
    barrier: 'after-caller-barrier',
    read: rpcResultVariant('usage-summary', summarySchema)
  })
)
