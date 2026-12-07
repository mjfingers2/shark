// Shark: the + menu's Test Screen entry opens web, iPhone and Mac app screens, each with a full-screen button.

import { test, expect } from './helpers/orca-app'
import { waitForSessionReady, waitForActiveWorktree, ensureTerminalVisible } from './helpers/store'

const SHOTS = process.env.SHARK_TEST_SCREEN_SHOTS

// Shark ships in Korean on a Korean Mac, so match both languages.
const NEW_TAB = /^(New tab|새 탭)$/
const TEST_SCREEN = /^(Test Screen|테스트 화면)$/
const WEB = /^(Web|웹)/
const MAC_APP = /^(Mac app|맥 앱)$/
const FULLSCREEN = /^(Full screen|전체화면)$/
const EXIT_FULLSCREEN = /^(Exit full screen \(Esc\)|전체화면 끝내기 \(Esc\))$/
const OLD_BROWSER_ITEM = /^(New Browser Tab|새 브라우저 탭)/
const PICK_APP = /Which Mac app do you want to test\?|어떤 맥 앱을 테스트할까요\?/

type Page = Parameters<typeof waitForSessionReady>[0]

async function openTestScreenMenu(page: Page): Promise<void> {
  // Shark asks for a folder at launch; the fixture repo is already open.
  const folderDialog = page.getByRole('dialog')
  if (await folderDialog.isVisible().catch(() => false)) {
    await page.keyboard.press('Escape')
    await expect(folderDialog).toBeHidden()
  }
  await page.getByRole('button', { name: NEW_TAB }).first().click()
  await page.getByRole('menuitem', { name: TEST_SCREEN }).hover()
}

test.describe('Shark test screen', () => {
  test.beforeEach(async ({ orcaPage }) => {
    await waitForSessionReady(orcaPage)
    await waitForActiveWorktree(orcaPage)
    await ensureTerminalVisible(orcaPage)
  })

  test('Mac app screen opens from the Test Screen menu and fills the window on demand', async ({
    orcaPage
  }) => {
    await openTestScreenMenu(orcaPage)
    await expect(orcaPage.getByRole('menuitem', { name: WEB })).toBeVisible()
    await expect(orcaPage.getByRole('menuitem', { name: MAC_APP })).toBeVisible()
    if (SHOTS) {
      await orcaPage.screenshot({ path: `${SHOTS}/1-menu.png` })
    }
    // The old separate entries are folded into Test Screen.
    await expect(orcaPage.getByRole('menuitem', { name: OLD_BROWSER_ITEM })).toHaveCount(0)

    await orcaPage.getByRole('menuitem', { name: MAC_APP }).click()
    await expect(orcaPage.getByText(PICK_APP)).toBeVisible()
    if (SHOTS) {
      await orcaPage.screenshot({ path: `${SHOTS}/2-mac-app-picker.png` })
    }

    const viewport =
      orcaPage.viewportSize() ??
      (await orcaPage.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight })))
    const fullscreenButton = orcaPage.getByRole('button', { name: FULLSCREEN })
    await fullscreenButton.click()
    const slot = orcaPage.locator('.orca-emulator-overlay-slot').filter({ visible: true })
    await expect
      .poll(async () => (await slot.boundingBox())?.width ?? 0)
      .toBeGreaterThanOrEqual(viewport.width - 1)
    const box = await slot.boundingBox()
    expect(box?.x).toBe(0)
    expect(box?.y).toBe(0)
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(viewport.height - 1)
    if (SHOTS) {
      await orcaPage.screenshot({ path: `${SHOTS}/3-mac-app-fullscreen.png` })
    }

    await orcaPage.keyboard.press('Escape')
    await expect
      .poll(async () => (await slot.boundingBox())?.width ?? viewport.width)
      .toBeLessThan(viewport.width - 1)
  })

  test('web screen has the full-screen button in its toolbar', async ({ orcaPage }) => {
    await openTestScreenMenu(orcaPage)
    await orcaPage.getByRole('menuitem', { name: WEB }).click()

    const fullscreenButton = orcaPage
      .getByRole('button', { name: FULLSCREEN })
      .filter({ visible: true })
    await expect(fullscreenButton).toBeVisible()
    await fullscreenButton.click()
    const slot = orcaPage.locator('[data-browser-overlay-tab-id]').filter({ visible: true })
    const viewportWidth = await orcaPage.evaluate(() => window.innerWidth)
    await expect
      .poll(async () => (await slot.boundingBox())?.width ?? 0)
      .toBeGreaterThanOrEqual(viewportWidth - 1)
    if (SHOTS) {
      await orcaPage.screenshot({ path: `${SHOTS}/4-web-fullscreen.png` })
    }
    await orcaPage.getByRole('button', { name: EXIT_FULLSCREEN }).click()
    await expect
      .poll(async () => (await slot.boundingBox())?.width ?? viewportWidth)
      .toBeLessThan(viewportWidth - 1)
  })

  test('a web test screen turns into a Mac app screen in place', async ({ orcaPage }) => {
    await openTestScreenMenu(orcaPage)
    await orcaPage.getByRole('menuitem', { name: WEB }).click()

    const modeSwitch = orcaPage
      .getByRole('radiogroup', { name: TEST_SCREEN })
      .filter({ visible: true })
    await expect(modeSwitch.getByRole('radio', { name: WEB })).toHaveAttribute(
      'aria-checked',
      'true'
    )
    if (SHOTS) {
      await orcaPage.screenshot({ path: `${SHOTS}/5-web-switch.png` })
    }
    const browserTabs = () =>
      orcaPage.evaluate(() => {
        const state = window.__store?.getState()
        const worktreeId = state?.activeWorktreeId
        return worktreeId
          ? (state.unifiedTabsByWorktree[worktreeId] ?? []).filter(
              (tab) => tab.contentType === 'browser'
            ).length
          : -1
      })
    expect(await browserTabs()).toBe(1)

    await modeSwitch.getByRole('radio', { name: MAC_APP }).click()
    await expect(orcaPage.getByText(PICK_APP)).toBeVisible()
    // The web screen became the Mac app screen; it did not stay behind as a second tab.
    await expect.poll(browserTabs).toBe(0)
    const macSwitch = orcaPage
      .getByRole('radiogroup', { name: TEST_SCREEN })
      .filter({ visible: true })
    await expect(macSwitch.getByRole('radio', { name: MAC_APP })).toHaveAttribute(
      'aria-checked',
      'true'
    )
    if (SHOTS) {
      await orcaPage.screenshot({ path: `${SHOTS}/6-switched-to-mac-app.png` })
    }
  })

  test('an empty pane offers Test Screen, which opens Web / iPhone / Mac app choices', async ({
    orcaPage
  }) => {
    const folderDialog = orcaPage.getByRole('dialog')
    if (await folderDialog.isVisible().catch(() => false)) {
      await orcaPage.keyboard.press('Escape')
      await expect(folderDialog).toBeHidden()
    }
    // Split the pane: the new empty pane shows the landing.
    await orcaPage.evaluate(() => {
      const state = window.__store?.getState()
      const worktreeId = state?.activeWorktreeId
      const groupId = worktreeId ? state?.activeGroupIdByWorktree[worktreeId] : undefined
      if (state && worktreeId && groupId) {
        state.createEmptySplitGroup(worktreeId, groupId, 'right', { activate: true, landing: true })
      }
    })
    const testScreenRow = orcaPage.locator('[cmdk-item][data-value="test-screen"]')
    await expect(testScreenRow).toBeVisible()
    await expect(orcaPage.locator('[cmdk-item][data-value="browser"]')).toHaveCount(0)
    await testScreenRow.click()
    await expect(orcaPage.locator('[cmdk-item][data-value="test-screen-web"]')).toBeVisible()
    // All three choices show without scrolling the list.
    await expect(orcaPage.locator('[cmdk-item][data-value="test-screen-mac-app"]')).toBeInViewport({
      ratio: 1
    })
    if (SHOTS) {
      await orcaPage.screenshot({ path: `${SHOTS}/7-empty-pane-test-screen.png` })
    }
    await orcaPage.locator('[cmdk-item][data-value="test-screen-mac-app"]').click()
    await expect(orcaPage.getByText(PICK_APP)).toBeVisible()
  })

  // Needs Accessibility and Screen Recording granted to Orca Computer Use on this Mac.
  test('a Mac app screen shows the picked app live', async ({ orcaPage }) => {
    test.skip(process.env.SHARK_TEST_SCREEN_LIVE !== '1', 'needs macOS privacy permissions')
    await openTestScreenMenu(orcaPage)
    await orcaPage.getByRole('menuitem', { name: MAC_APP }).click()
    await orcaPage.getByRole('button', { name: /^Finder$/ }).click()
    const frame = orcaPage.getByRole('img', { name: 'Finder' }).filter({ visible: true })
    await expect(frame).toBeVisible({ timeout: 20_000 })
    await expect
      .poll(() => frame.evaluate((image: HTMLImageElement) => image.naturalWidth), {
        timeout: 20_000
      })
      .toBeGreaterThan(0)
    if (SHOTS) {
      await orcaPage.screenshot({ path: `${SHOTS}/8-mac-app-live.png` })
    }
  })
})
