import { describe, expect, it } from 'vitest'
import { clampComparisonSplit, comparesTheSamePage, previewShotDataUrl } from './preview-shot'

describe('previewShotDataUrl', () => {
  it('makes a data URL the page can show', () => {
    expect(
      previewShotDataUrl({ image: 'AAA', format: 'png', url: 'http://localhost:5173/', takenAt: 1 })
    ).toBe('data:image/png;base64,AAA')
  })
})

describe('clampComparisonSplit', () => {
  it('keeps the slider inside the picture', () => {
    expect(clampComparisonSplit(-0.2)).toBe(0)
    expect(clampComparisonSplit(1.4)).toBe(1)
    expect(clampComparisonSplit(0.25)).toBe(0.25)
  })

  it('falls back to the middle for a value that is not a number', () => {
    expect(clampComparisonSplit(Number.NaN)).toBe(0.5)
  })
})

describe('comparesTheSamePage', () => {
  it('only compares shots of the same address', () => {
    const before = { image: 'A', format: 'png' as const, url: 'http://localhost:5173/', takenAt: 1 }
    expect(comparesTheSamePage(before, 'http://localhost:5173/')).toBe(true)
    expect(comparesTheSamePage(before, 'http://localhost:5173/play')).toBe(false)
    expect(comparesTheSamePage(undefined, 'http://localhost:5173/')).toBe(false)
  })
})
