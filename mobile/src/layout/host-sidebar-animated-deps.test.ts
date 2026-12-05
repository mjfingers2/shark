import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// The browser build is bundled by esbuild without Reanimated's Babel plugin, so an animated style
// only follows the values listed in its dependency array. Without one, a drag resize left the
// sidebar slot at its first width while the card grew under the chat (2026-12-05).
const LAYOUT_PATH = fileURLToPath(new URL('../../app/h/_layout.tsx', import.meta.url))

/** Each `useAnimatedStyle(` call's argument text, up to its matching close paren. */
function readAnimatedStyleCalls(source: string): string[] {
  const calls: string[] = []
  let from = source.indexOf('useAnimatedStyle(')
  while (from !== -1) {
    const start = from + 'useAnimatedStyle('.length
    let depth = 1
    let index = start
    while (depth > 0 && index < source.length) {
      const char = source[index]
      depth += char === '(' ? 1 : char === ')' ? -1 : 0
      index += 1
    }
    calls.push(source.slice(start, index - 1))
    from = source.indexOf('useAnimatedStyle(', index)
  }
  return calls
}

describe('host sidebar animated styles', () => {
  it('pass a dependency array, so the browser build follows width changes', () => {
    const calls = readAnimatedStyleCalls(readFileSync(LAYOUT_PATH, 'utf8'))
    expect(calls.length).toBeGreaterThan(0)
    for (const call of calls) {
      expect(call.trimEnd()).toMatch(/\]\s*$/)
    }
  })

  it('finds a missing dependency array', () => {
    const [call] = readAnimatedStyleCalls('useAnimatedStyle(() => ({ width: slot.value }))')
    expect(call?.trimEnd()).not.toMatch(/\]\s*$/)
  })
})
