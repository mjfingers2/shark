import { createElement } from 'react'
import { act, create } from 'react-test-renderer'
import { describe, expect, it, vi } from 'vitest'

// Shark: this is the frame the iPad really uses, inside the page the Mac serves. Most sites refuse
// to be framed, so these check an ordinary address goes to Shark's own web view, not an iframe.

const shell = vi.hoisted((): { urls: string[]; available: boolean } => ({
  urls: [],
  available: true
}))

vi.mock('../../modules/orca-mobile-web-shell/src/present-web-page', () => ({
  presentWebPage: (url: string) => {
    if (!shell.available) {
      return false
    }
    shell.urls.push(url)
    return true
  }
}))

import { TestScreenWebFrame } from './TestScreenWebFrame.web'

function renderFrame(props: { url: string; embed: boolean }) {
  let tree: ReturnType<typeof create> | null = null
  act(() => {
    tree = create(
      createElement(TestScreenWebFrame, {
        url: props.url,
        reloadKey: 0,
        embed: props.embed,
        onFailed: () => undefined
      })
    )
  })
  if (!tree) {
    throw new Error('render produced no tree')
  }
  return tree
}

function iframeSources(tree: ReturnType<typeof create>): string[] {
  return tree.root.findAll((node) => node.type === 'iframe').map((node) => String(node.props.src))
}

describe('the web frame inside the page the Mac serves', () => {
  it("sends an ordinary site to Shark's own web view, since an iframe would be refused", () => {
    shell.urls.length = 0
    shell.available = true
    const tree = renderFrame({ url: 'https://www.naver.com/', embed: false })
    expect(shell.urls).toEqual(['https://www.naver.com/'])
    expect(iframeSources(tree)).toEqual([])
  })

  it('keeps a dev server on the computer embedded in the screen', () => {
    shell.urls.length = 0
    shell.available = true
    const tree = renderFrame({ url: 'http://192.168.0.42:51733/', embed: true })
    expect(shell.urls).toEqual([])
    expect(iframeSources(tree)).toEqual(['http://192.168.0.42:51733/'])
  })

  it('falls back to the iframe where there is no native web view, such as a desktop browser', () => {
    shell.urls.length = 0
    shell.available = false
    const tree = renderFrame({ url: 'https://example.com/', embed: false })
    expect(iframeSources(tree)).toEqual(['https://example.com/'])
  })
})
