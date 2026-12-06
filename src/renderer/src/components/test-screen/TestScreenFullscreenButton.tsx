import { useEffect } from 'react'
import { Maximize2, Minimize2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import {
  exitTestScreenFullscreen,
  toggleTestScreenFullscreen,
  useTestScreenFullscreen
} from '@/lib/test-screen/test-screen-fullscreen'

/** Shark: top-right button that lets a test screen fill the whole window (Esc returns). */
export function TestScreenFullscreenButton({
  screenKey,
  className
}: {
  screenKey: string
  className?: string
}): React.JSX.Element {
  const t = useTranslate()
  const isFullscreen = useTestScreenFullscreen(screenKey)
  // A closed tab must not leave the window stuck in full screen.
  useEffect(() => () => exitTestScreenFullscreen(screenKey), [screenKey])
  const label = isFullscreen
    ? t('shark.testScreen.exitFullscreen', 'Exit full screen (Esc)')
    : t('shark.testScreen.fullscreen', 'Full screen')
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className={className ?? 'h-7 w-7 shrink-0'}
          aria-label={label}
          aria-pressed={isFullscreen}
          onClick={() => toggleTestScreenFullscreen(screenKey)}
        >
          {isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
