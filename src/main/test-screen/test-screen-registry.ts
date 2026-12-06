// Shark: the Mac app test screens the desktop has open. A paired phone may view and drive only
// these apps (the user chose each one in a desktop Mac app tab), never any other app on the Mac.

export type MacAppScreen = {
  id: string
  app: string
  name: string
  /** The window size the last frame reported, in window points; taps are scaled by it. */
  windowSize: { width: number; height: number } | null
  windowId: number | null
}

export type TestScreenAction =
  | { kind: 'tap'; x: number; y: number }
  | { kind: 'scroll'; x: number; y: number; direction: 'up' | 'down' | 'left' | 'right' }
  | { kind: 'text'; text: string }
  | { kind: 'key'; key: string }
  | { kind: 'home' }

export type ComputerActionCall = {
  method: 'click' | 'scroll' | 'typeText' | 'pressKey'
  params: Record<string, unknown>
}

const screens = new Map<string, MacAppScreen>()

export function registerMacAppScreen(id: string, app: string, name: string): void {
  const previous = screens.get(id)
  const sameApp = previous?.app === app
  screens.set(id, {
    id,
    app,
    name,
    windowSize: sameApp ? previous.windowSize : null,
    windowId: sameApp ? previous.windowId : null
  })
}

export function unregisterMacAppScreen(id: string): void {
  screens.delete(id)
}

export function listMacAppScreens(): MacAppScreen[] {
  return [...screens.values()]
}

export function getMacAppScreen(id: string): MacAppScreen | null {
  return screens.get(id) ?? null
}

export function noteMacAppWindow(
  id: string,
  windowSize: { width: number; height: number },
  windowId: number | null
): void {
  const screen = screens.get(id)
  if (screen) {
    screens.set(id, { ...screen, windowSize, windowId })
  }
}

/** Turns a phone action (taps in 0..1 of the picture) into a computer-use call on that app. */
export function toComputerActionCall(
  screen: MacAppScreen,
  action: TestScreenAction
): ComputerActionCall | null {
  const target = {
    app: screen.app,
    noScreenshot: true,
    ...(screen.windowId !== null ? { windowId: screen.windowId } : {})
  }
  if (action.kind === 'tap' || action.kind === 'scroll') {
    if (!screen.windowSize) {
      return null
    }
    const point = {
      x: clampUnit(action.x) * screen.windowSize.width,
      y: clampUnit(action.y) * screen.windowSize.height
    }
    return action.kind === 'tap'
      ? { method: 'click', params: { ...target, ...point } }
      : {
          method: 'scroll',
          params: { ...target, ...point, direction: action.direction, pages: 0.3 }
        }
  }
  if (action.kind === 'text') {
    return action.text ? { method: 'typeText', params: { ...target, text: action.text } } : null
  }
  if (action.kind === 'key') {
    return { method: 'pressKey', params: { ...target, key: action.key } }
  }
  return null
}

/** Reads width and height from a PNG header, so the phone knows the picture's shape. */
export function readPngSize(png: Uint8Array): { width: number; height: number } | null {
  const signature = [0x89, 0x50, 0x4e, 0x47]
  if (png.length < 24 || signature.some((byte, index) => png[index] !== byte)) {
    return null
  }
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength)
  return { width: view.getUint32(16), height: view.getUint32(20) }
}

function clampUnit(value: number): number {
  return Math.min(1, Math.max(0, value))
}

export function resetTestScreenRegistryForTest(): void {
  screens.clear()
}
