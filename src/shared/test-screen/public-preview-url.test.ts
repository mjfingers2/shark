import { describe, expect, it } from 'vitest'
import { joinPublicPreviewPath, readPublicPreviewUrl } from './public-preview-url'

const ANNOUNCEMENT = [
  '2026-12-09T08:10:00Z INF +----------------------------------------+',
  '2026-12-09T08:10:00Z INF |  Your quick Tunnel has been created!    |',
  '2026-12-09T08:10:00Z INF |  https://Configured-Jewel-Ken.trycloudflare.com |',
  '2026-12-09T08:10:00Z INF +----------------------------------------+'
].join('\n')

describe('readPublicPreviewUrl', () => {
  it('finds the address in the announcement banner', () => {
    expect(readPublicPreviewUrl(ANNOUNCEMENT)).toBe('https://configured-jewel-ken.trycloudflare.com')
  })

  it('answers null while the tunnel is still starting', () => {
    expect(readPublicPreviewUrl('INF Requesting new quick Tunnel on trycloudflare.com...')).toBeNull()
  })

  it('ignores a lookalike address on another host', () => {
    expect(readPublicPreviewUrl('https://evil.example.com/trycloudflare.com')).toBeNull()
  })
})

describe('joinPublicPreviewPath', () => {
  it('adds the path the user asked for', () => {
    expect(joinPublicPreviewPath('https://a.trycloudflare.com', '/play?level=2')).toBe(
      'https://a.trycloudflare.com/play?level=2'
    )
  })

  it('leaves a bare root address alone', () => {
    expect(joinPublicPreviewPath('https://a.trycloudflare.com/', '/')).toBe(
      'https://a.trycloudflare.com'
    )
  })
})
