import { describe, expect, it } from 'vitest'
import { appendTypedText, keyEventToMacAppInput, mapPaneClickToWindowPoint } from './mac-app-input'

const noMods = { metaKey: false, ctrlKey: false, altKey: false, shiftKey: false }

describe('mapPaneClickToWindowPoint', () => {
  it('maps a click through the letterbox to window points', () => {
    // A 400x300 window drawn in an 800x800 pane: scaled x2, 100px bars above and below.
    const pane = { left: 10, top: 20, width: 800, height: 800 }
    expect(
      mapPaneClickToWindowPoint({ x: 10 + 400, y: 20 + 100 + 300 }, pane, {
        width: 400,
        height: 300
      })
    ).toEqual({
      x: 200,
      y: 150
    })
  })

  it('treats the frame edge as inside and the bars as outside', () => {
    const pane = { left: 0, top: 0, width: 800, height: 800 }
    const size = { width: 400, height: 300 }
    expect(mapPaneClickToWindowPoint({ x: 800, y: 700 }, pane, size)).toEqual({ x: 400, y: 300 })
    expect(mapPaneClickToWindowPoint({ x: 400, y: 50 }, pane, size)).toBeNull()
  })

  it('ignores an empty pane or window', () => {
    expect(
      mapPaneClickToWindowPoint(
        { x: 1, y: 1 },
        { left: 0, top: 0, width: 0, height: 10 },
        { width: 5, height: 5 }
      )
    ).toBeNull()
    expect(
      mapPaneClickToWindowPoint(
        { x: 1, y: 1 },
        { left: 0, top: 0, width: 10, height: 10 },
        { width: 0, height: 5 }
      )
    ).toBeNull()
  })
})

describe('keyEventToMacAppInput', () => {
  it('types plain characters, including Korean and space', () => {
    expect(keyEventToMacAppInput({ ...noMods, key: 'a' })).toEqual({ kind: 'text', text: 'a' })
    expect(keyEventToMacAppInput({ ...noMods, key: '한' })).toEqual({ kind: 'text', text: '한' })
    expect(keyEventToMacAppInput({ ...noMods, key: ' ' })).toEqual({ kind: 'text', text: ' ' })
  })

  it('presses named keys and modifier combinations', () => {
    expect(keyEventToMacAppInput({ ...noMods, key: 'Enter' })).toEqual({
      kind: 'key',
      key: 'return'
    })
    expect(keyEventToMacAppInput({ ...noMods, metaKey: true, key: 'S' })).toEqual({
      kind: 'hotkey',
      key: 'cmd+s'
    })
    expect(keyEventToMacAppInput({ ...noMods, metaKey: true, shiftKey: true, key: 'z' })).toEqual({
      kind: 'hotkey',
      key: 'cmd+shift+z'
    })
  })

  it('skips lone modifiers, IME composition and unknown keys', () => {
    expect(keyEventToMacAppInput({ ...noMods, key: 'Shift', shiftKey: true })).toBeNull()
    expect(keyEventToMacAppInput({ ...noMods, key: 'ㅎ', isComposing: true })).toBeNull()
    expect(keyEventToMacAppInput({ ...noMods, key: 'F13' })).toBeNull()
  })
})

describe('appendTypedText', () => {
  it('merges consecutive text but keeps keys in order', () => {
    let queue = appendTypedText([], { kind: 'text', text: 'h' })
    queue = appendTypedText(queue, { kind: 'text', text: 'i' })
    queue = appendTypedText(queue, { kind: 'key', key: 'return' })
    expect(queue).toEqual([
      { kind: 'text', text: 'hi' },
      { kind: 'key', key: 'return' }
    ])
  })
})
