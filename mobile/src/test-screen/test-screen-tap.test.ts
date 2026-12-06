import { describe, expect, it } from 'vitest'
import { mapTapToPicture } from './test-screen-tap'

describe('mapTapToPicture', () => {
  it('maps a tap through the side bars of a tall picture', () => {
    // A 100x200 picture in a 400x400 box is drawn 200x400 with 100px bars left and right.
    expect(
      mapTapToPicture({ x: 200, y: 100 }, { width: 400, height: 400 }, { width: 100, height: 200 })
    ).toEqual({
      x: 0.5,
      y: 0.25
    })
  })

  it('counts the picture edge as inside and the bars as outside', () => {
    const box = { width: 400, height: 400 }
    const picture = { width: 100, height: 200 }
    expect(mapTapToPicture({ x: 300, y: 400 }, box, picture)).toEqual({ x: 1, y: 1 })
    expect(mapTapToPicture({ x: 50, y: 200 }, box, picture)).toBeNull()
  })

  it('ignores taps before the picture has a size', () => {
    expect(
      mapTapToPicture({ x: 1, y: 1 }, { width: 400, height: 400 }, { width: 0, height: 0 })
    ).toBeNull()
    expect(
      mapTapToPicture({ x: 1, y: 1 }, { width: 0, height: 400 }, { width: 10, height: 10 })
    ).toBeNull()
  })
})
