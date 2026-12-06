// Shark: turns pointer and keyboard events on a Mac app tab into computer-use actions.

export type PaneRect = { left: number; top: number; width: number; height: number }
export type Size = { width: number; height: number }
export type WindowPoint = { x: number; y: number }

export type MacAppKeyInput =
  | { kind: 'text'; text: string }
  | { kind: 'key'; key: string }
  | { kind: 'hotkey'; key: string }

/** Maps a click on the letterboxed (object-contain) frame to the app window's own points.
 *  Clicks on the empty bars around the frame return null. */
export function mapPaneClickToWindowPoint(
  client: WindowPoint,
  pane: PaneRect,
  windowSize: Size
): WindowPoint | null {
  if (pane.width <= 0 || pane.height <= 0 || windowSize.width <= 0 || windowSize.height <= 0) {
    return null
  }
  const fit = Math.min(pane.width / windowSize.width, pane.height / windowSize.height)
  const drawnWidth = windowSize.width * fit
  const drawnHeight = windowSize.height * fit
  const offsetX = (pane.width - drawnWidth) / 2
  const offsetY = (pane.height - drawnHeight) / 2
  const localX = client.x - pane.left - offsetX
  const localY = client.y - pane.top - offsetY
  if (localX < 0 || localY < 0 || localX > drawnWidth || localY > drawnHeight) {
    return null
  }
  return { x: localX / fit, y: localY / fit }
}

const NAMED_KEYS: Record<string, string> = {
  Enter: 'return',
  Escape: 'escape',
  Backspace: 'backspace',
  Delete: 'forwarddelete',
  Tab: 'tab',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  Home: 'home',
  End: 'end',
  PageUp: 'pageup',
  PageDown: 'pagedown',
  ' ': 'space'
}

type KeyLike = {
  key: string
  metaKey: boolean
  ctrlKey: boolean
  altKey: boolean
  shiftKey: boolean
  isComposing?: boolean
}

export function keyEventToMacAppInput(event: KeyLike): MacAppKeyInput | null {
  if (event.isComposing || ['Meta', 'Control', 'Alt', 'Shift', 'CapsLock'].includes(event.key)) {
    return null
  }
  const modifiers = [
    event.metaKey ? 'cmd' : null,
    event.ctrlKey ? 'ctrl' : null,
    event.altKey ? 'alt' : null
  ].filter((part): part is string => part !== null)
  const named = NAMED_KEYS[event.key]
  if (modifiers.length > 0) {
    const base = named ?? (event.key.length === 1 ? event.key.toLowerCase() : null)
    if (!base) {
      return null
    }
    const parts = event.shiftKey ? [...modifiers, 'shift', base] : [...modifiers, base]
    return { kind: 'hotkey', key: parts.join('+') }
  }
  if (named && event.key !== ' ') {
    return { kind: 'key', key: named }
  }
  if (event.key.length === 1) {
    return { kind: 'text', text: event.key }
  }
  return null
}

/** Joins typed characters that arrive faster than one round trip into a single action. */
export function appendTypedText(
  queue: readonly MacAppKeyInput[],
  next: MacAppKeyInput
): MacAppKeyInput[] {
  const last = queue.at(-1)
  if (last?.kind === 'text' && next.kind === 'text') {
    return [...queue.slice(0, -1), { kind: 'text', text: last.text + next.text }]
  }
  return [...queue, next]
}
