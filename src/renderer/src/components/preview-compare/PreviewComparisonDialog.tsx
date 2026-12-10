import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useTranslate } from '@/i18n/use-translate'
import {
  closePreviewComparison,
  usePreviewComparison
} from '@/lib/browser/compare/preview-comparison'
import {
  clampComparisonSplit,
  previewShotDataUrl
} from '../../../../shared/browser/compare/preview-shot'

// Shark: the before shot under the after shot, with a handle the user drags across to prove
// what the change did — and did not — do to the picture.

export function PreviewComparisonDialog(): React.JSX.Element | null {
  const t = useTranslate()
  const comparison = usePreviewComparison((s) => s.open)
  const [split, setSplit] = useState(0.5)
  if (!comparison) {
    return null
  }
  const percent = clampComparisonSplit(split) * 100
  return (
    <Dialog open onOpenChange={(open) => !open && closePreviewComparison()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t('shark.compare.title', 'Before and after')}</DialogTitle>
        </DialogHeader>
        <div className="relative overflow-hidden rounded-md border bg-muted">
          <img
            src={previewShotDataUrl(comparison.before)}
            alt={t('shark.compare.before', 'Before')}
            className="block w-full"
          />
          <img
            src={previewShotDataUrl(comparison.after)}
            alt={t('shark.compare.after', 'After')}
            className="absolute inset-0 block w-full"
            style={{ clipPath: `inset(0 0 0 ${percent}%)` }}
          />
          <div
            className="pointer-events-none absolute inset-y-0 w-px bg-primary"
            style={{ left: `${percent}%` }}
          />
          <span className="absolute top-2 left-2 rounded-sm bg-background/80 px-1.5 py-0.5 text-[11px]">
            {t('shark.compare.before', 'Before')}
          </span>
          <span className="absolute top-2 right-2 rounded-sm bg-background/80 px-1.5 py-0.5 text-[11px]">
            {t('shark.compare.after', 'After')}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.001}
          value={split}
          aria-label={t('shark.compare.slider', 'Drag to compare')}
          onChange={(event) => setSplit(Number(event.target.value))}
          className="w-full"
        />
        <p className="text-xs text-muted-foreground">{comparison.before.url}</p>
      </DialogContent>
    </Dialog>
  )
}
