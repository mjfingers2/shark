// Shark: the floating sidebar is a glass card over the panes, which run on to the window's left edge underneath it.

import { test, expect } from './helpers/orca-app'
import { waitForSessionReady, waitForActiveWorktree } from './helpers/store'

const SHOTS = process.env.SHARK_FLOATING_SIDEBAR_SHOTS

test.describe('Shark floating sidebar', () => {
  test('the sidebar card floats over the panes instead of beside them', async ({ orcaPage }) => {
    await waitForSessionReady(orcaPage)
    await waitForActiveWorktree(orcaPage)
    const folderDialog = orcaPage.getByRole('dialog')
    if (await folderDialog.isVisible().catch(() => false)) {
      await orcaPage.keyboard.press('Escape')
    }
    await orcaPage.setViewportSize({ width: 1400, height: 860 }).catch(() => undefined)
    await orcaPage.waitForTimeout(800)
    if (SHOTS) {
      await orcaPage.screenshot({ path: `${SHOTS}/floating-sidebar.png` })
    }
    const card = orcaPage.locator('[data-floating-sidebar-card]')
    const panes = orcaPage.locator('[data-workspace-panes]')
    await expect(card).toBeVisible()
    const cardBox = await card.boundingBox()
    const panesBox = await panes.boundingBox()
    // The panes start at the window's left edge, under the card, not after it.
    expect(panesBox?.x ?? -1).toBeLessThanOrEqual(1)
    expect(cardBox?.x ?? 0).toBeGreaterThan(0)
  })

  test('with everything floating, the right sidebar is a card over the panes too', async ({
    orcaPage
  }) => {
    await waitForSessionReady(orcaPage)
    await waitForActiveWorktree(orcaPage)
    const folderDialog = orcaPage.getByRole('dialog')
    if (await folderDialog.isVisible().catch(() => false)) {
      await orcaPage.keyboard.press('Escape')
    }
    await orcaPage.evaluate(async () => {
      const next = await window.api.settings.set({ leftSidebarLayout: 'floating-all' })
      window.__store?.setState({ settings: next, rightSidebarOpen: true })
    })
    await orcaPage.setViewportSize({ width: 1400, height: 860 }).catch(() => undefined)
    await orcaPage.waitForTimeout(800)
    if (SHOTS) {
      await orcaPage.screenshot({ path: `${SHOTS}/floating-all.png` })
    }
    const panes = await orcaPage.locator('[data-workspace-panes]').boundingBox()
    const viewport = await orcaPage.evaluate(() => window.innerWidth)
    // The panes now reach the window's right edge too, under the right card.
    expect((panes?.x ?? 0) + (panes?.width ?? 0)).toBeGreaterThanOrEqual(viewport - 1)
  })

  test('both floating cards have a resize edge wide enough to grab without aiming for a pixel', async ({
    orcaPage
  }) => {
    await waitForSessionReady(orcaPage)
    await waitForActiveWorktree(orcaPage)
    const folderDialog = orcaPage.getByRole('dialog')
    if (await folderDialog.isVisible().catch(() => false)) {
      await orcaPage.keyboard.press('Escape')
    }
    await orcaPage.evaluate(async () => {
      const next = await window.api.settings.set({ leftSidebarLayout: 'floating-all' })
      window.__store?.setState({ settings: next, rightSidebarOpen: true })
    })
    await orcaPage.setViewportSize({ width: 1400, height: 860 }).catch(() => undefined)
    await expect(orcaPage.locator('[data-floating-sidebar-card]')).toBeVisible()
    await expect(orcaPage.locator('[data-right-sidebar-resize-handle]')).toBeAttached()
    await orcaPage.waitForTimeout(500)
    // Count the pixels across each card's inner edge where a press lands on its resize handle.
    const grabbable = await orcaPage.evaluate(() => {
      const count = (edgeX: number, y: number, selector: string): number => {
        let hits = 0
        for (let x = Math.round(edgeX) - 12; x <= Math.round(edgeX) + 12; x++) {
          if (document.elementFromPoint(x, y)?.closest(selector)) {
            hits += 1
          }
        }
        return hits
      }
      const left = document.querySelector('[data-floating-sidebar-card]')!.getBoundingClientRect()
      const rightHandle = document.querySelector('[data-right-sidebar-resize-handle]')!
      const rightPanel = rightHandle.parentElement!.getBoundingClientRect()
      const y = Math.round(left.top + left.height / 2)
      return {
        left: count(left.right, y, '[data-sidebar-resize-handle]'),
        right: count(rightPanel.left, y, '[data-right-sidebar-resize-handle]')
      }
    })
    expect(grabbable.left).toBeGreaterThanOrEqual(12)
    expect(grabbable.right).toBeGreaterThanOrEqual(12)
  })
})
