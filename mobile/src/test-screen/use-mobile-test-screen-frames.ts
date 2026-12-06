import { useCallback, useEffect, useState } from 'react'
import { AppState } from 'react-native'
import type { RpcClient } from '../transport/rpc/rpc-client-contract'
import { testScreenFrameRead, testScreenInputSend } from './mobile-test-screen-operations'

// Each frame is a full PNG over the relay, so keep a gentle pace.
const FRAME_GAP_MS = 250
const ERROR_RETRY_MS = 1500

export type MobileTestScreenFrame = { uri: string; width: number; height: number; title: string }

export type MobileTestScreenAction =
  | { kind: 'tap'; x: number; y: number }
  | { kind: 'text'; text: string }
  | { kind: 'key'; key: 'return' | 'backspace' }
  | { kind: 'home' }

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
  client: RpcClient,
  worktreeId: string,
  screen: string,
  signal: AbortSignal,
  handlers: { onFrame: (frame: MobileTestScreenFrame) => void; onError: (message: string) => void }
): Promise<void> {
  while (!signal.aborted) {
    if (AppState.currentState !== 'active' || client.getState() !== 'connected') {
      await waitFor(ERROR_RETRY_MS, signal)
      continue
    }
    try {
      const response = await testScreenFrameRead.request(
        client,
        { screen, worktree: `id:${worktreeId}` },
        { timeoutMs: 15_000, failWhenDisconnected: true }
      )
      const reply = testScreenFrameRead.interpret(response)
      if (!signal.aborted) {
        handlers.onFrame({
          uri: `data:image/png;base64,${reply.image}`,
          width: reply.width,
          height: reply.height,
          title: reply.title
        })
      }
      await waitFor(FRAME_GAP_MS, signal)
    } catch (frameError) {
      if (signal.aborted) {
        return
      }
      handlers.onError(frameError instanceof Error ? frameError.message : String(frameError))
      await waitFor(ERROR_RETRY_MS, signal)
    }
  }
}

/** Keeps one desktop test screen's picture fresh while the viewer is open, and sends it input. */
export function useMobileTestScreenFrames(args: {
  client: RpcClient | null
  worktreeId: string
  screen: string | null
}): {
  frame: MobileTestScreenFrame | null
  error: string | null
  send: (action: MobileTestScreenAction) => void
} {
  const { client, worktreeId, screen } = args
  const [state, setState] = useState<{
    screen: string | null
    frame: MobileTestScreenFrame | null
    error: string | null
  }>({ screen: null, frame: null, error: null })

  useEffect(() => {
    if (!client || !screen) {
      return
    }
    const controller = new AbortController()
    void pollFrames(client, worktreeId, screen, controller.signal, {
      onFrame: (frame) => setState({ screen, frame, error: null }),
      onError: (message) => setState((previous) => ({ ...previous, screen, error: message }))
    })
    return () => controller.abort()
  }, [client, screen, worktreeId])

  const send = useCallback(
    (action: MobileTestScreenAction) => {
      if (!client || !screen) {
        return
      }
      testScreenInputSend
        .request(client, { screen, worktree: `id:${worktreeId}`, action }, { timeoutMs: 15_000 })
        .then((response) => testScreenInputSend.interpret(response))
        .catch((inputError: unknown) => {
          const message = inputError instanceof Error ? inputError.message : String(inputError)
          setState((previous) => ({ ...previous, error: message }))
        })
    },
    [client, screen, worktreeId]
  )

  const current = state.screen === screen ? state : { frame: null, error: null }
  return { frame: current.frame, error: current.error, send }
}
