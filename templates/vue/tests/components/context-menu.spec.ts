import { expect, test, type Locator, type Page } from '@playwright/test'

const file = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const menu = (page: Page, names: string) => page.getByRole('menu', { name: 'Selected files: ' + names, exact: true })

async function inViewport(locator: Locator) {
  await expect
    .poll(() =>
      locator.evaluate((element) => {
        const box = element.getBoundingClientRect()
        return box.top >= 0 && box.left >= 0 && box.bottom <= innerHeight && box.right <= innerWidth
      }),
    )
    .toBe(true)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/#/components?family=overlays')
  await expect(file(page, 'Brief.pdf')).toHaveAttribute('aria-pressed', 'true')
})

test('right click keeps a selected set, explains unavailable actions and replaces it on another file', async ({
  page,
}) => {
  const notes = file(page, 'Notes.txt')
  await notes.click()
  await notes.click({ button: 'right' })
  const selected = menu(page, 'Brief.pdf, Notes.txt')
  const rename = selected.getByRole('menuitem', { name: /^Rename/ })
  await expect(rename).toBeDisabled()
  await expect(rename).toContainText('Select one file to rename it.')
  await selected.getByRole('menuitem', { name: /^Duplicate/ }).click()
  await expect(page.getByText('Duplicated Brief.pdf, Notes.txt', { exact: true })).toBeVisible()
  const draft = file(page, 'Draft.md')
  await draft.click({ button: 'right' })
  await expect(menu(page, 'Draft.md').getByRole('menuitem', { name: /^Rename/ })).toBeEnabled()
  await page.keyboard.press('Escape')
  await expect(draft).toBeFocused()
  await expect(notes).toHaveAttribute('aria-pressed', 'false')
})

test('keyboard invocation opens on the focused file and Escape returns one level at a time', async ({ page }) => {
  const notes = file(page, 'Notes.txt')
  await notes.press('Shift+F10')
  const parent = menu(page, 'Notes.txt')
  await expect(parent).toBeVisible()
  const view = parent.getByRole('menuitem', { name: 'View' })
  await page.keyboard.press('End')
  await page.keyboard.press('ArrowUp')
  await expect(view).toBeFocused()
  await page.keyboard.press('ArrowRight')
  const submenu = page.getByRole('menu', { name: 'View' })
  await expect(submenu).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(submenu).toBeHidden()
  await expect(view).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(parent).toBeHidden()
  await expect(notes).toBeFocused()
})

test('a checkbox and an exclusive group retain independent values near viewport edges', async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 360 })
  const brief = file(page, 'Brief.pdf')
  await brief.evaluate((node) => node.scrollIntoView({ block: 'end' }))
  const openView = async (target: Locator) => {
    await target.click({ button: 'right' })
    const root = menu(page, 'Brief.pdf')
    await inViewport(root)
    await root.getByRole('menuitem', { name: 'View' }).click()
    await inViewport(page.getByRole('menu', { name: 'View' }))
  }
  await openView(brief)
  const extensions = page.getByRole('menuitemcheckbox', { name: 'Show file extensions' })
  await expect(extensions).toBeChecked()
  await extensions.click()
  const short = file(page, 'Brief')
  await openView(short)
  await expect(extensions).not.toBeChecked()
  await page.getByRole('menuitemradio', { name: 'List' }).click()
  await openView(short)
  await expect(page.getByRole('menuitemradio', { name: 'List' })).toBeChecked()
  await expect(page.getByRole('menuitemradio', { name: 'Grid' })).not.toBeChecked()
  await expect(extensions).not.toBeChecked()
})

test('Menu key targets the selection and deletion requires explicit confirmation', async ({ page }) => {
  // Keep the first panel mounted through the second request, even on a busy runner.
  await page.addStyleTag({ content: '[role="alertdialog"][data-state="closed"] { animation-duration: 2s }' })
  const notes = file(page, 'Notes.txt')
  await notes.click()
  const remove = async (reopen = false) => {
    await notes.press('ContextMenu')
    const item = menu(page, 'Brief.pdf, Notes.txt').getByRole('menuitem', { name: /^Delete/ })
    // A programmatic selection, unlike a pointer, need not wait for the backdrop to disappear.
    if (reopen) await item.evaluate((element) => (element as HTMLElement).click())
    else await item.click()
    const prompt = page.getByRole('alertdialog')
    await expect(prompt).toContainText('Brief.pdf, Notes.txt')
    await expect(prompt.getByRole('button', { name: 'Cancel' })).toBeFocused()
    return prompt
  }
  await remove()
  await page.keyboard.press('Escape')
  await expect(notes).toBeFocused()
  const prompt = await remove(true)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await prompt.getByRole('button', { name: 'Delete' }).click()
  await expect(notes).toHaveCount(0)
  await expect(file(page, 'Brief.pdf')).toHaveCount(0)
  await expect(file(page, 'Draft.md')).toBeFocused()
  await file(page, 'Restore sample files').click()
  await expect(file(page, 'Brief.pdf')).toBeFocused()
})

test('long pressing an unselected file targets only that file', async ({ page }) => {
  const target = file(page, 'Draft.md')
  await target.scrollIntoViewIfNeeded()
  const box = (await target.boundingBox())!
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
  })
  await expect(menu(page, 'Draft.md')).toBeVisible()
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await menu(page, 'Draft.md')
    .getByRole('menuitem', { name: /^Duplicate/ })
    .click()
  await expect(page.getByText('Duplicated Draft.md', { exact: true })).toBeVisible()
})
