import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ICO_FRAME_SIZES, buildWindowsIcoFromPng } from './trim-windows-icon-source.mjs'

const buildDir = join(import.meta.dirname, '..', '..', '..', '..', 'resources', 'build')

describe('Windows app icon', () => {
  // Shark: icon.png 만 Shark 로 바꾸고 icon.ico 를 다시 안 만들면 윈도우 exe·설치 파일·작업 표시줄이 Orca 로 남는다.
  it('icon.ico is regenerated from the current icon.png (run trim-windows-icon-source.mjs after changing the icon)', () => {
    const expected = buildWindowsIcoFromPng(readFileSync(join(buildDir, 'icon.png')))
    const actual = readFileSync(join(buildDir, 'icon.ico'))
    expect(actual.equals(expected)).toBe(true)
  })

  it('icon.ico holds every standard Windows size, largest first', () => {
    const ico = readFileSync(join(buildDir, 'icon.ico'))
    const count = ico.readUInt16LE(4)
    const sizes = Array.from({ length: count }, (_, index) => ico[6 + index * 16] || 256)
    expect(sizes).toEqual(ICO_FRAME_SIZES)
  })
})
