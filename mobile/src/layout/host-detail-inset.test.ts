import { describe, expect, it } from 'vitest'

import { bandBehindCardStyle } from './host-detail-inset'

describe('bandBehindCardStyle', () => {
  it('pulls the band left and gives the width back as padding', () => {
    expect(bandBehindCardStyle(240)).toEqual({ marginLeft: -240, paddingLeft: 240 })
  })

  it('leaves the band alone at no inset', () => {
    expect(bandBehindCardStyle(0)).toEqual({ marginLeft: 0, paddingLeft: 0 })
  })

  it('ignores an unusable inset', () => {
    expect(bandBehindCardStyle(Number.NaN)).toEqual({ marginLeft: 0, paddingLeft: 0 })
  })
})
