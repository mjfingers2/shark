import { EventEmitter } from 'node:events'
import { afterEach, describe, expect, it, vi } from 'vitest'

// Shark: drives the tunnel with a stand-in for cloudflared, so these never open a real public
// address and never wait on the network.

type FakeChild = EventEmitter & {
  stdout: EventEmitter
  stderr: EventEmitter
  kill: () => void
  killed: boolean
}

const spawned = vi.hoisted((): { children: FakeChild[]; args: string[][] } => ({
  children: [],
  args: []
}))

function makeFakeChild(): FakeChild {
  const child: FakeChild = Object.assign(new EventEmitter(), {
    stdout: new EventEmitter(),
    stderr: new EventEmitter(),
    killed: false,
    kill() {
      child.killed = true
    }
  })
  return child
}

vi.mock('node:child_process', () => ({
  spawn: (_command: string, args: string[]) => {
    const child = makeFakeChild()
    spawned.children.push(child)
    spawned.args.push(args)
    return child
  }
}))

import { closePublicPreview, openPublicPreview } from './public-preview-tunnel'

function announce(index: number, url: string): void {
  const child = spawned.children[index]
  if (!child) {
    throw new Error('no stand-in cloudflared was started')
  }
  queueMicrotask(() =>
    child.stderr.emit('data', Buffer.from(`INF Your quick Tunnel: ${url}\n`))
  )
}

afterEach(() => {
  spawned.children.length = 0
  spawned.args.length = 0
})

describe('openPublicPreview', () => {
  it('answers the announced address with the path kept', async () => {
    const pending = openPublicPreview(4321, '/play')
    announce(0, 'https://windy-lake-42.trycloudflare.com')
    await expect(pending).resolves.toBe('https://windy-lake-42.trycloudflare.com/play')
    expect(spawned.args[0]).toContain('http://127.0.0.1:4321')
    closePublicPreview(4321)
  })

  it('reuses one tunnel per port instead of opening a second', async () => {
    const first = openPublicPreview(4322, '/')
    announce(0, 'https://a.trycloudflare.com')
    await first
    await expect(openPublicPreview(4322, '/next')).resolves.toBe(
      'https://a.trycloudflare.com/next'
    )
    expect(spawned.children).toHaveLength(1)
    closePublicPreview(4322)
    closePublicPreview(4322)
  })

  it('closes the tunnel once the last viewer leaves', async () => {
    const pending = openPublicPreview(4323, '/')
    announce(0, 'https://b.trycloudflare.com')
    await pending
    closePublicPreview(4323)
    expect(spawned.children[0]?.killed).toBe(true)
  })

  it('explains how to install cloudflared when it is missing', async () => {
    const pending = openPublicPreview(4324, '/')
    queueMicrotask(() => spawned.children[0]?.emit('error', new Error('ENOENT')))
    await expect(pending).rejects.toThrow(/brew install cloudflared/)
  })

  it('reports a tunnel that stops before answering', async () => {
    const pending = openPublicPreview(4325, '/')
    queueMicrotask(() => spawned.children[0]?.emit('exit', 1))
    await expect(pending).rejects.toThrow(/stopped before answering/)
  })
})
