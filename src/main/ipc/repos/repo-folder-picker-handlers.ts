import type { BrowserWindow } from 'electron'
import { ipcMain } from 'electron'
import { showSingleFlightOpenDialog } from '../single-flight-open-dialog'

export function registerRepoFolderPickerHandlers(mainWindow: BrowserWindow): void {
  ipcMain.handle('repos:pickFolder', async () => {
    const result = await showSingleFlightOpenDialog(
      {
        // Shark: "프로젝트 열기" 창에서 바로 새 폴더를 만들 수 있게 한다 (맥의 "새 폴더" 단추).
        properties: ['openDirectory', 'createDirectory']
      },
      mainWindow
    )
    if (result.canceled || result.filePaths.length === 0) {
      return null
    }
    return result.filePaths[0]
  })

  ipcMain.handle('repos:pickFolders', async () => {
    const result = await showSingleFlightOpenDialog(
      {
        properties: ['openDirectory', 'multiSelections', 'createDirectory']
      },
      mainWindow
    )
    if (result.canceled || result.filePaths.length === 0) {
      return []
    }
    return result.filePaths
  })

  // Clone destinations need a generic picker because they may not contain a Git repo.
  ipcMain.handle('repos:pickDirectory', async () => {
    const result = await showSingleFlightOpenDialog(
      {
        // macOS creates typed partial paths when directory creation is enabled; defer creation to submit.
        properties: ['openDirectory']
      },
      mainWindow
    )
    if (result.canceled || result.filePaths.length === 0) {
      return null
    }
    return result.filePaths[0]
  })
}
