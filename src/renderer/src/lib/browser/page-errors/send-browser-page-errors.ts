import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { sendMessageToAgent } from '@/lib/agent-session/messaging/agent-message-send'
import { runningAgentMessageTarget } from '@/lib/agent-session/messaging/running-agent-targets'
import { pickRunningAgentTarget } from '@/lib/agent-session/messaging/pick-running-agent-target'
import {
  clearBrowserPageErrors,
  formatBrowserPageErrorsForAgent,
  useBrowserPageErrors
} from './browser-page-errors'

export async function sendBrowserPageErrorsToAgent(args: {
  browserPageId: string
  worktreeId: string
  url: string
}): Promise<void> {
  const errors = useBrowserPageErrors.getState().errorsByPageId[args.browserPageId] ?? []
  if (errors.length === 0) {
    return
  }
  const target = pickRunningAgentTarget(args.worktreeId)
  if (!target) {
    toast.error(
      translate(
        'shark.pageErrors.noAgent',
        'Start a chat in this session first, then send the errors.'
      )
    )
    return
  }
  const result = await sendMessageToAgent({
    worktreeId: args.worktreeId,
    target: runningAgentMessageTarget(target),
    prompt: formatBrowserPageErrorsForAgent(args.url, errors)
  })
  if (result.status !== 'sent') {
    toast.error(translate('shark.pageErrors.sendFailed', 'Could not send the errors to the agent.'))
    return
  }
  clearBrowserPageErrors(args.browserPageId)
  toast.success(translate('shark.pageErrors.sent', 'Sent the errors to the agent.'))
}
