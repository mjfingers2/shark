import { defineMethod } from '../../core'
import { summarizeRateLimits } from '../../../../../shared/usage/usage-summary'
import type { UsageSummary } from '../../../../../shared/usage/usage-summary'
import { UsageSummaryParams } from '../../../../../shared/rpc-contract/usage/usage-params'

// Shark: lets a paired phone see how much of each plan is used, the same numbers the computer's
// status bar shows. Read-only; the accounts and their tokens never leave the computer.

export const USAGE_SUMMARY_METHODS = [
  defineMethod({
    name: 'usage.summary',
    permission: 'workspace',
    params: UsageSummaryParams,
    handler: async (_params, { runtime }): Promise<UsageSummary> => {
      const state = runtime.getUsageRateLimits()?.getState()
      return state ? summarizeRateLimits(state) : { providers: [] }
    }
  })
]
