import { describe, expect, it } from 'vitest'
import {
  buildDevPreviewUrl,
  buildSearchUrl,
  parseDevPreviewTarget,
  parseWebTestTarget,
  pickLanAddress
} from './dev-preview-target'

describe('parseDevPreviewTarget', () => {
  it('reads a full localhost URL with a path', () => {
    expect(parseDevPreviewTarget('http://localhost:5173/play?level=2')).toEqual({
      port: 5173,
      path: '/play?level=2'
    })
  })

  it('reads a bare port, the shortest thing a user types', () => {
    expect(parseDevPreviewTarget('5173')).toEqual({ port: 5173, path: '/' })
  })

  it('answers null for a site, which needs no relay', () => {
    expect(parseDevPreviewTarget('https://example.com')).toBeNull()
  })

  it('refuses a port outside the real range', () => {
    expect(parseDevPreviewTarget('localhost:99999')).toBeNull()
  })

  it('refuses empty input', () => {
    expect(parseDevPreviewTarget('   ')).toBeNull()
  })
})

describe('pickLanAddress', () => {
  it('prefers the home Wi-Fi range over other private ranges', () => {
    expect(
      pickLanAddress({
        en0: [
          { address: '10.1.2.3', family: 'IPv4', internal: false },
          { address: '192.168.0.42', family: 'IPv4', internal: false }
        ]
      })
    ).toBe('192.168.0.42')
  })

  it('skips loopback, link-local and IPv6', () => {
    expect(
      pickLanAddress({
        lo0: [{ address: '127.0.0.1', family: 'IPv4', internal: true }],
        en1: [
          { address: '169.254.10.1', family: 'IPv4', internal: false },
          { address: 'fe80::1', family: 'IPv6', internal: false },
          { address: '172.16.5.9', family: 'IPv4', internal: false }
        ]
      })
    ).toBe('172.16.5.9')
  })

  it('answers null when the Mac is on no network', () => {
    expect(pickLanAddress({ lo0: [{ address: '127.0.0.1', family: 4, internal: true }] })).toBeNull()
  })
})

describe('buildDevPreviewUrl', () => {
  it('joins host, port and path', () => {
    expect(buildDevPreviewUrl('192.168.0.42', 51733, '/play')).toBe(
      'http://192.168.0.42:51733/play'
    )
  })

  it('adds the missing leading slash', () => {
    expect(buildDevPreviewUrl('192.168.0.42', 51733, 'play')).toBe('http://192.168.0.42:51733/play')
  })
})

describe('parseWebTestTarget', () => {
  it('reads a dev server on this computer', () => {
    expect(parseWebTestTarget('localhost:5173/play')).toEqual({
      kind: 'local',
      port: 5173,
      path: '/play'
    })
  })

  it('reads an ordinary site the phone can open by itself', () => {
    expect(parseWebTestTarget('https://my-game.vercel.app/play')).toEqual({
      kind: 'remote',
      url: 'https://my-game.vercel.app/play'
    })
  })

  it('adds https to a site typed without one', () => {
    expect(parseWebTestTarget('example.com')).toEqual({
      kind: 'remote',
      url: 'https://example.com/'
    })
  })

  it('keeps http when the user asked for it', () => {
    expect(parseWebTestTarget('http://example.com/a')).toEqual({
      kind: 'remote',
      url: 'http://example.com/a'
    })
  })

  it('opens a site typed without www', () => {
    expect(parseWebTestTarget('naver.com')).toEqual({
      kind: 'remote',
      url: 'https://naver.com/'
    })
  })

  it('searches a typo instead of giving up, the way a browser bar does', () => {
    expect(parseWebTestTarget('5173x')).toEqual({
      kind: 'remote',
      url: buildSearchUrl('5173x')
    })
  })

  it('searches plain words, spaces and all', () => {
    expect(parseWebTestTarget('마인크래프트 집 짓기')).toEqual({
      kind: 'remote',
      url: buildSearchUrl('마인크래프트 집 짓기')
    })
  })

  it('searches a scheme that is not the web rather than opening it', () => {
    expect(parseWebTestTarget('file:///etc/passwd')).toEqual({
      kind: 'remote',
      url: buildSearchUrl('file:///etc/passwd')
    })
  })

  it('opens a bare IP address', () => {
    expect(parseWebTestTarget('192.168.0.9:8080')).toEqual({
      kind: 'remote',
      url: 'http://192.168.0.9:8080/'
    })
  })

  it('reads bare localhost as the plain web port on this computer', () => {
    expect(parseWebTestTarget('localhost')).toEqual({ kind: 'local', port: 80, path: '/' })
  })

  it('still answers null for empty input', () => {
    expect(parseWebTestTarget('   ')).toBeNull()
  })
})
