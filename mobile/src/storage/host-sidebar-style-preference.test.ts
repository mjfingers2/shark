import { describe, expect, it, vi } from 'vitest'
import {
  loadHostSidebarStyle,
  parseHostSidebarStyle,
  saveHostSidebarStyle
} from './host-sidebar-style-preference'

const stored = vi.hoisted(() => new Map<string, string>())
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(async (key: string) => stored.get(key) ?? null),
    setItem: vi.fn(async (key: string, value: string) => {
      stored.set(key, value)
    })
  }
}))

describe('parseHostSidebarStyle', () => {
  it('keeps either known style', () => {
    expect(parseHostSidebarStyle('docked')).toBe('docked')
    expect(parseHostSidebarStyle('floating')).toBe('floating')
  })

  it('floats when nothing was ever saved', () => {
    expect(parseHostSidebarStyle(null)).toBe('floating')
    expect(parseHostSidebarStyle(undefined)).toBe('floating')
  })

  it('floats for a value it does not understand', () => {
    expect(parseHostSidebarStyle('Docked ')).toBe('floating')
    expect(parseHostSidebarStyle('')).toBe('floating')
  })
})

describe('host sidebar style storage', () => {
  it('reads back what was saved', async () => {
    await saveHostSidebarStyle('docked')
    expect(stored.get('shark:hostSidebarStyle')).toBe('docked')
    expect(await loadHostSidebarStyle()).toBe('docked')
    await saveHostSidebarStyle('floating')
    expect(await loadHostSidebarStyle()).toBe('floating')
  })
})
