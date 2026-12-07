import { describe, expect, it } from 'vitest'

import { shouldScreenOwnSidebarInset } from './host-detail-inset'

describe('shouldScreenOwnSidebarInset', () => {
  it('lets a session screen indent its own content', () => {
    expect(shouldScreenOwnSidebarInset('/h/local/session/abc')).toBe(true)
  })

  it('leaves other host screens to the layout', () => {
    expect(shouldScreenOwnSidebarInset('/h/local/tasks')).toBe(false)
  })

  it('treats an empty path as not a session screen', () => {
    expect(shouldScreenOwnSidebarInset('')).toBe(false)
  })
})
