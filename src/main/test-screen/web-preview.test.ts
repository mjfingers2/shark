import { describe, expect, it, vi } from 'vitest'

// Shark: an ordinary site must cost the computer nothing — no relay, no tunnel. These stand in for
// both so the choice itself is what gets checked.

const calls = vi.hoisted((): { relay: string[]; tunnel: number[]; closed: string[] } => ({
  relay: [],
  tunnel: [],
  closed: []
}))

vi.mock('./dev-preview-proxy', () => ({
  openDevPreview: (input: string) => {
    calls.relay.push(input)
    return Promise.resolve({ id: '5173', url: 'http://192.168.0.42:51733/' })
  },
  closeDevPreview: (id: string) => calls.closed.push(`relay:${id}`)
}))

vi.mock('./public-preview-tunnel', () => ({
  openPublicPreview: (port: number) => {
    calls.tunnel.push(port)
    return Promise.resolve('https://windy-lake-42.trycloudflare.com')
  },
  closePublicPreview: (port: number) => calls.closed.push(`tunnel:${port}`)
}))

import { closeWebPreview, openWebPreview } from './web-preview'

function reset(): void {
  calls.relay.length = 0
  calls.tunnel.length = 0
  calls.closed.length = 0
}

describe('openWebPreview', () => {
  it('hands back an ordinary site untouched, with no relay and no tunnel', async () => {
    reset()
    await expect(openWebPreview('https://my-game.vercel.app/play', false)).resolves.toEqual({
      id: '',
      url: 'https://my-game.vercel.app/play',
      local: false
    })
    expect(calls.relay).toEqual([])
    expect(calls.tunnel).toEqual([])
  })

  it('relays a dev server on this computer', async () => {
    reset()
    const preview = await openWebPreview('5173', false)
    expect(preview.local).toBe(true)
    expect(preview.url).toBe('http://192.168.0.42:51733/')
    expect(calls.relay).toEqual(['5173'])
  })

  it('tunnels the same dev server when asked for outside the house', async () => {
    reset()
    const preview = await openWebPreview('localhost:5173', true)
    expect(preview.url).toBe('https://windy-lake-42.trycloudflare.com')
    expect(calls.tunnel).toEqual([5173])
  })

  it('searches a typo instead of refusing, and still asks the computer for nothing', async () => {
    reset()
    const preview = await openWebPreview('5173x', false)
    expect(preview.local).toBe(false)
    expect(preview.url).toContain('google.com/search')
    expect(calls.relay).toEqual([])
    expect(calls.tunnel).toEqual([])
  })
})

describe('closeWebPreview', () => {
  it('has nothing to close for an ordinary site', () => {
    reset()
    closeWebPreview('', false)
    expect(calls.closed).toEqual([])
  })

  it('closes the relay or the tunnel that was opened', () => {
    reset()
    closeWebPreview('5173', false)
    closeWebPreview('5173', true)
    expect(calls.closed).toEqual(['relay:5173', 'tunnel:5173'])
  })
})
