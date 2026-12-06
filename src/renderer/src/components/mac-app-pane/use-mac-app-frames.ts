import { useCallback, useEffect, useRef, useState } from 'react'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { RuntimeRpcCallError } from '@/runtime/rpc/calls/runtime-rpc-result'
import type { ComputerSnapshotResult } from '../../../../shared/computer-use-runtime-types'
import { appendTypedText, type MacAppKeyInput, type WindowPoint } from '@/lib/mac-app/mac-app-input'

const LOCAL = { kind: 'local' } as const
// Each capture also reads the window's accessibility tree, so poll gently rather than stream.
const FRAME_GAP_MS = 120
const ERROR_RETRY_MS = 1500

export type MacAppFrame = {
  imageUrl: string
  windowId: number | null
  windowSize: { width: number; height: number }
  title: string
}

export type MacAppFrameError = { code: string; message: string }

function toFrameError(error: unknown): MacAppFrameError {
  if (error instanceof RuntimeRpcCallError) {
    return { code: String(error.code), message: error.message }
  }
  return { code: 'unknown', message: error instanceof Error ? error.message : String(error) }
}

function waitFor(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        resolve()
      },
      { once: true }
    )
  })
}

async function pollFrames(
  app: string,
  signal: AbortSignal,
  handlers: { onFrame: (frame: MacAppFrame) => void; onError: (error: MacAppFrameError) => void }
): Promise<void> {
  while (!signal.aborted) {
    try {
      const result = await callRuntimeRpc<ComputerSnapshotResult>(
        LOCAL,
        'computer.getAppState',
        { app, treeDiff: true },
        { signal }
      )
      const data = result.screenshot?.data
      if (data && !signal.aborted) {
        handlers.onFrame({
          imageUrl: `data:image/png;base64,${data}`,
          windowId: result.snapshot.window.id ?? null,
          windowSize: {
            width: result.snapshot.window.width,
            height: result.snapshot.window.height
          },
          title: result.snapshot.window.title
        })
      }
      await waitFor(FRAME_GAP_MS, signal)
    } catch (captureError) {
      if (signal.aborted) {
        return
      }
      handlers.onError(toFrameError(captureError))
      await waitFor(ERROR_RETRY_MS, signal)
    }
  }
}

/** Keeps a picture of one Mac app window fresh while its tab is showing, and sends it input. */
export function useMacAppFrames(
  app: string | null,
  isActive: boolean
): {
  frame: MacAppFrame | null
  error: MacAppFrameError | null
  click: (point: WindowPoint, clickCount: number) => void
  scroll: (point: WindowPoint, direction: 'up' | 'down' | 'left' | 'right') => void
  sendKey: (input: MacAppKeyInput) => void
  retry: () => void
} {
  // Tagged with the app they came from, so switching apps never shows the old app's picture.
  const [frame, setFrame] = useState<(MacAppFrame & { app: string }) | null>(null)
  const [error, setError] = useState<(MacAppFrameError & { app: string }) | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  const windowIdRef = useRef<{ app: string; windowId: number | null } | null>(null)
  const keyQueueRef = useRef<MacAppKeyInput[]>([])
  const keySendingRef = useRef(false)

  useEffect(() => {
    if (!app || !isActive) {
      return
    }
    const controller = new AbortController()
    void pollFrames(app, controller.signal, {
      onFrame: (next) => {
        windowIdRef.current = { app, windowId: next.windowId }
        setFrame({ ...next, app })
        setError(null)
      },
      onError: (next) => setError({ ...next, app })
    })
    return () => controller.abort()
  }, [app, isActive, retryCount])

  const send = useCallback(
    (method: string, params: Record<string, unknown>): Promise<void> => {
      if (!app) {
        return Promise.resolve()
      }
      const windowId = windowIdRef.current?.app === app ? windowIdRef.current.windowId : null
      return callRuntimeRpc(LOCAL, method, {
        app,
        noScreenshot: true,
        ...(windowId !== null ? { windowId } : {}),
        ...params
      }).then(
        () => undefined,
        (sendError: unknown) => setError({ ...toFrameError(sendError), app })
      )
    },
    [app]
  )

  const flushKeys = useCallback(async (): Promise<void> => {
    if (keySendingRef.current) {
      return
    }
    keySendingRef.current = true
    try {
      while (keyQueueRef.current.length > 0) {
        const [next, ...rest] = keyQueueRef.current
        keyQueueRef.current = rest
        if (next.kind === 'text') {
          await send('computer.typeText', { text: next.text })
        } else if (next.kind === 'key') {
          await send('computer.pressKey', { key: next.key })
        } else {
          await send('computer.hotkey', { key: next.key })
        }
      }
    } finally {
      keySendingRef.current = false
    }
  }, [send])

  return {
    frame: frame && frame.app === app ? frame : null,
    error: error && error.app === app ? error : null,
    click: (point, clickCount) =>
      void send('computer.click', { x: point.x, y: point.y, clickCount }),
    scroll: (point, direction) =>
      void send('computer.scroll', { x: point.x, y: point.y, direction, pages: 0.3 }),
    sendKey: (input) => {
      keyQueueRef.current = appendTypedText(keyQueueRef.current, input)
      void flushKeys()
    },
    retry: () => setRetryCount((count) => count + 1)
  }
}
