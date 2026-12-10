import { create } from 'zustand'
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { BrowserScreenshotResult } from '../../../../../shared/browser/runtime/runtime-browser-contracts'
import type { PreviewShot } from '../../../../../shared/browser/compare/preview-shot'

// Shark: keeps the "before" shot of each preview page so a change can be shown side by side.

type PreviewComparisonState = {
  beforeByPageId: Record<string, PreviewShot>
  open: { before: PreviewShot; after: PreviewShot } | null
}

export const usePreviewComparison = create<PreviewComparisonState>(() => ({
  beforeByPageId: {},
  open: null
}))

async function capture(target: {
  worktreeId: string
  browserPageId: string
  url: string
}): Promise<PreviewShot | null> {
  const result = await callRuntimeRpc<BrowserScreenshotResult>(
    { kind: 'local' },
    'browser.screenshot',
    { worktree: target.worktreeId, page: target.browserPageId, format: 'png' }
  ).catch(() => null)
  if (!result?.data) {
    toast.error(translate('shark.compare.failed', 'The preview could not be captured.'))
    return null
  }
  return {
    image: result.data,
    format: result.format,
    url: target.url,
    takenAt: Date.now()
  }
}

/** Remembers how the page looks now, to compare against after the work. */
export async function takePreviewBefore(target: {
  worktreeId: string
  browserPageId: string
  url: string
}): Promise<void> {
  const shot = await capture(target)
  if (!shot) {
    return
  }
  usePreviewComparison.setState((state) => ({
    beforeByPageId: { ...state.beforeByPageId, [target.browserPageId]: shot }
  }))
  toast.success(translate('shark.compare.saved', 'Saved how the preview looks now.'))
}

export async function openPreviewComparison(target: {
  worktreeId: string
  browserPageId: string
  url: string
}): Promise<void> {
  const before = usePreviewComparison.getState().beforeByPageId[target.browserPageId]
  if (!before) {
    return
  }
  const after = await capture(target)
  if (!after) {
    return
  }
  usePreviewComparison.setState({ open: { before, after } })
}

export function closePreviewComparison(): void {
  usePreviewComparison.setState({ open: null })
}

export function forgetPreviewBefore(browserPageId: string): void {
  usePreviewComparison.setState((state) => ({
    beforeByPageId: Object.fromEntries(
      Object.entries(state.beforeByPageId).filter(([key]) => key !== browserPageId)
    ),
    open: null
  }))
}
