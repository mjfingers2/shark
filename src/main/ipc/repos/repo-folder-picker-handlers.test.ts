import { beforeEach, describe, expect, it, vi } from 'vitest'

const handlers = new Map<string, () => Promise<unknown>>()
const showDialog = vi.fn()

vi.mock('electron', () => ({
  ipcMain: { handle: (channel: string, fn: () => Promise<unknown>) => handlers.set(channel, fn) }
}))
vi.mock('../single-flight-open-dialog', () => ({
  showSingleFlightOpenDialog: (...args: unknown[]) => showDialog(...args)
}))

const { registerRepoFolderPickerHandlers } = await import('./repo-folder-picker-handlers')

describe('project folder pickers', () => {
  beforeEach(() => {
    handlers.clear()
    showDialog.mockReset()
    const fakeWindow: Parameters<typeof registerRepoFolderPickerHandlers>[0] = Object.create(null)
    registerRepoFolderPickerHandlers(fakeWindow)
  })

  it('show the "New Folder" button when opening a project (one or many folders)', async () => {
    showDialog.mockResolvedValue({ canceled: false, filePaths: ['/Users/kid/새 게임'] })
    expect(await handlers.get('repos:pickFolder')!()).toBe('/Users/kid/새 게임')
    expect(await handlers.get('repos:pickFolders')!()).toEqual(['/Users/kid/새 게임'])
    for (const [options] of showDialog.mock.calls) {
      expect(options.properties).toContain('createDirectory')
      expect(options.properties).toContain('openDirectory')
    }
  })

  it('keeps the clone-destination picker without it (Orca: typed paths would be created early)', async () => {
    showDialog.mockResolvedValue({ canceled: false, filePaths: ['/tmp/x'] })
    await handlers.get('repos:pickDirectory')!()
    expect(showDialog.mock.calls[0]![0].properties).not.toContain('createDirectory')
  })

  it('returns nothing when the picker is cancelled', async () => {
    showDialog.mockResolvedValue({ canceled: true, filePaths: [] })
    expect(await handlers.get('repos:pickFolder')!()).toBeNull()
    expect(await handlers.get('repos:pickFolders')!()).toEqual([])
  })
})
