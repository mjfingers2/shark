import { createElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'

// Shark: the web test screen must run the page on this device. These check that opening it asks
// the computer only for an address, then hands that address to a real WebView — never a frame poll.

const webView = vi.hoisted((): { urls: string[] } => ({ urls: [] }))

vi.mock('react-native-webview', () => ({
  WebView: function MockWebView(props: { source: { uri: string }; embed?: boolean }) {
    webView.urls.push(props.source.uri)
    return null
  }
}))

vi.mock('react-native', () => ({
  Modal: 'Modal',
  View: 'View',
  Text: 'Text',
  Pressable: 'Pressable',
  TextInput: 'TextInput',
  Image: 'Image',
  StyleSheet: { create: (value: unknown) => value, hairlineWidth: 1 },
  AppState: { currentState: 'active', addEventListener: () => ({ remove() {} }) }
}))
vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0 })
}))
vi.mock('lucide-react-native', () => ({
  Maximize2: 'Icon',
  Minimize2: 'Icon',
  RotateCw: 'Icon',
  X: 'Icon',
  House: 'Icon',
  SendHorizontal: 'Icon'
}))

const frames = vi.hoisted(() => ({ polls: 0 }))

vi.mock('./use-mobile-test-screen-frames', () => ({
  useMobileTestScreenFrames: (args: { screen: string | null }) => {
    if (args.screen) {
      frames.polls += 1
    }
    return { frame: null, error: null, send: () => undefined }
  }
}))

import { MobileWebPreviewScreen } from './MobileWebPreviewScreen'
import { MobileTestScreenViewer } from './MobileTestScreenViewer'

function render(element: Parameters<typeof create>[0]): ReactTestRenderer {
  let tree: ReactTestRenderer | null = null
  act(() => {
    tree = create(element)
  })
  if (!tree) {
    throw new Error('render produced no tree')
  }
  return tree
}

describe('the web test screen on the phone', () => {
  it('loads the address in a WebView on this device', () => {
    webView.urls.length = 0
    frames.polls = 0
    render(
      createElement(MobileWebPreviewScreen, {
        preview: { id: '5173', url: 'http://192.168.0.42:51733/play', outside: false, local: true },
        onClose: () => undefined,
        onOpenOutside: () => undefined
      })
    )
    expect(webView.urls).toEqual(['http://192.168.0.42:51733/play'])
    expect(frames.polls).toBe(0)
  })

  it('shows nothing while no preview is open', () => {
    webView.urls.length = 0
    render(
      createElement(MobileWebPreviewScreen, {
        preview: null,
        onClose: () => undefined,
        onOpenOutside: () => undefined
      })
    )
    expect(webView.urls).toEqual([])
  })

  it('still polls frames for a Mac app screen, which cannot run here', () => {
    frames.polls = 0
    render(
      createElement(MobileTestScreenViewer, {
        client: null,
        worktreeId: 'w1',
        target: { id: 'mac-1', name: 'Lid Duo' },
        onClose: () => undefined
      })
    )
    expect(frames.polls).toBeGreaterThan(0)
  })

  it('loads the tunnel address when opened from outside the house', () => {
    webView.urls.length = 0
    render(
      createElement(MobileWebPreviewScreen, {
        preview: { id: '5173', url: 'https://windy-lake-42.trycloudflare.com/', outside: true, local: true },
        onClose: () => undefined,
        onOpenOutside: () => undefined
      })
    )
    expect(webView.urls).toEqual(['https://windy-lake-42.trycloudflare.com/'])
  })

  it('opens an ordinary site straight in the WebView', () => {
    webView.urls.length = 0
    frames.polls = 0
    render(
      createElement(MobileWebPreviewScreen, {
        preview: {
          id: '',
          url: 'https://my-game.vercel.app/play',
          outside: false,
          local: false
        },
        onClose: () => undefined,
        onOpenOutside: () => undefined
      })
    )
    expect(webView.urls).toEqual(['https://my-game.vercel.app/play'])
    expect(frames.polls).toBe(0)
  })
})
