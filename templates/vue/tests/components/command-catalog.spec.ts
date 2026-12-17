import { expect, type Page, test } from '@playwright/test'

const surfaces = ['dropdown', 'context', 'palette'] as const
for (const surface of surfaces) {
  test('Rename runs from the ' + surface, async ({ page }) => {
    await page.goto('/#/components?family=overlays')
    if (surface === 'palette') {
      await page.getByRole('button', { name: 'Open the palette', exact: true }).click()
      const dialog = page.getByRole('dialog')
      await expect(dialog).toBeVisible()
      await expect(dialog.getByText('Delete', { exact: true })).toHaveCount(0)
      await dialog.getByRole('combobox').fill('rename')
      await dialog.getByText('Rename', { exact: true }).click()
      await expect(dialog).toBeHidden()
    } else {
      if (surface === 'dropdown') {
        await page.getByRole('button', { name: 'Actions menu', exact: true }).click()
      } else
        await page
          .getByText('Right click, long press or the Menu key in this area', { exact: true })
          .click({ button: 'right' })
      const menu = page.getByRole('menu')
      const move = menu.getByRole('menuitem', { name: /^Move to another folder/ })
      await expect(move).toBeDisabled()
      await expect(move).toContainText('No other folder is available.')
      await menu.getByRole('menuitem', { name: /^Rename/ }).click()
      await expect(menu).toBeHidden()
    }
    await expect(page.locator('.toasts').getByText('Action chosen: Rename', { exact: true })).toBeVisible()
  })
}

// The favourites and history are kept under the app's own key, whatever the project is called.
const remembered = (page: Page) =>
  page.evaluate(() => {
    const key = Object.keys(localStorage).find((name) => name.endsWith('.commands'))
    return key === undefined ? undefined : (JSON.parse(localStorage.getItem(key) ?? 'null') as unknown)
  })

async function openPalette(page: Page, name: string) {
  await page.getByRole('button', { name, exact: true }).click()
  const dialog = page.locator('.command')
  await expect(dialog).toBeVisible()
  return dialog
}

test('the palette ranks, filters and remembers commands', async ({ page }) => {
  await page.goto('/#/components?family=overlays')
  let dialog = await openPalette(page, 'Open the palette')
  const search = dialog.getByRole('combobox')
  const options = dialog.getByRole('option')
  await expect(dialog.getByText('Recent', { exact: true })).toHaveCount(0)
  await expect(dialog.getByText('Favourites', { exact: true })).toHaveCount(0)
  await expect(dialog.getByRole('button', { name: 'Clear the history' })).toBeDisabled()

  // Equal matches keep their order; a typing mistake still finds the command.
  await search.fill('theme')
  await expect(options).toHaveText([/^Light theme/, /^Dark theme/, /^System theme/])
  for (const query of ['SETTINGS', 'setings', 'appearance']) {
    await search.fill(query)
    await expect(options).toHaveText([/^Settings/])
  }
  await search.fill('zzz')
  await expect(options).toHaveCount(0)
  await expect(dialog.getByText('No command matches.', { exact: true })).toBeVisible()

  // Filters narrow the list to one scope.
  await search.fill('')
  await dialog.getByRole('button', { name: 'Theme', exact: true }).click()
  await expect(dialog.getByRole('button', { name: 'Theme', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(options).toHaveText([/^Light theme/, /^Dark theme/, /^System theme/])
  await dialog.getByRole('button', { name: 'All', exact: true }).click()
  await expect(options).toHaveCount(7)

  // A favourite comes first, then the history, newest first.
  await search.fill('settings')
  await dialog.getByRole('button', { name: 'Add “Settings” to favourites' }).click()
  await expect(dialog.getByRole('button', { name: 'Remove “Settings” from favourites' })).toBeVisible()
  await search.fill('rename')
  await search.press('Enter')
  await expect(dialog).toBeHidden()
  await expect(page.locator('.toasts').getByText('Action chosen: Rename', { exact: true })).toBeVisible()
  dialog = await openPalette(page, 'Open the palette')
  await expect(dialog.getByRole('group', { name: 'Favourites' }).getByRole('option')).toHaveText([/^Settings/])
  await expect(dialog.getByRole('group', { name: 'Recent' }).getByRole('option')).toHaveText([/^Rename/])
  await expect(options.first()).toContainText('favourite')
  expect(await remembered(page)).toEqual({ favourites: ['go:settings'], recent: ['rename'] })

  // Clearing the history keeps the favourites, also after a reload.
  await dialog.getByRole('button', { name: 'Clear the history' }).click()
  await expect(dialog.getByRole('group', { name: 'Recent' })).toHaveCount(0)
  await expect(dialog.getByRole('combobox')).toBeFocused()
  await page.reload()
  dialog = await openPalette(page, 'Open the palette')
  await expect(dialog.getByRole('group', { name: 'Favourites' }).getByRole('option')).toHaveText([/^Settings/])
  expect(await remembered(page)).toEqual({ favourites: ['go:settings'], recent: [] })
})

test('the palette forgets IDs the app no longer offers', async ({ page }) => {
  await page.goto('/#/components?family=overlays')
  let dialog = await openPalette(page, 'Open the palette')
  await dialog.getByRole('combobox').fill('rename')
  await dialog.getByRole('combobox').press('Enter')
  // As if a module had been removed since these were saved.
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((name) => name.endsWith('.commands'))!
    localStorage.setItem(key, JSON.stringify({ favourites: ['gone', 'go:settings'], recent: ['old', 'rename'] }))
  })
  await page.reload()
  dialog = await openPalette(page, 'Open the palette')
  await expect(dialog.getByRole('group', { name: 'Favourites' }).getByRole('option')).toHaveText([/^Settings/])
  await expect(dialog.getByRole('group', { name: 'Recent' }).getByRole('option')).toHaveText([/^Rename/])
  await dialog.getByRole('combobox').fill('dark')
  await dialog.getByRole('combobox').press('Enter')
  expect(await remembered(page)).toEqual({ favourites: ['go:settings'], recent: ['theme:dark', 'rename'] })
})

test.describe('in French', () => {
  test.use({ locale: 'fr-FR' })

  test('the palette ignores accents and small mistakes', async ({ page }) => {
    await page.goto('/#/components?family=overlays')
    const dialog = await openPalette(page, 'Ouvrir la palette')
    const search = dialog.getByRole('combobox')
    const options = dialog.getByRole('option')
    await expect(dialog.getByText('Récentes', { exact: true })).toHaveCount(0)
    await expect(dialog.getByRole('button', { name: 'Effacer l’historique' })).toBeDisabled()
    for (const query of ['parametres', 'PARAMÈTRES', 'parametrs', 'reglages']) {
      await search.fill(query)
      await expect(options).toHaveText([/^Paramètres/])
    }
    await search.fill('theme sombre')
    await expect(options).toHaveText([/^Thème sombre/])
    await search.fill('aucune')
    await expect(dialog.getByText('Aucune commande ne correspond.', { exact: true })).toBeVisible()
    await search.fill('parametres')
    await dialog.getByRole('button', { name: 'Ajouter « Paramètres » aux favoris' }).click()
    await search.fill('')
    await expect(dialog.getByRole('group', { name: 'Favoris' }).getByRole('option')).toHaveText([/^Paramètres/])
  })

  test('shortcuts use the French names of keys', async ({ page }) => {
    await page.goto('/#/components?family=overlays')
    await expect(
      page
        .locator('kbd')
        .filter({ hasText: /^Ctrl$/ })
        .first(),
    ).toBeVisible()
    await page.getByRole('button', { name: "Menu d'actions", exact: true }).click()
    await expect(page.getByRole('menuitem', { name: /^Dupliquer/ })).toContainText('Ctrl+D')
    await expect(page.getByRole('menuitem', { name: /^Supprimer/ })).toContainText('Suppr')
  })
})

// Nothing must happen: a short wait gives a wrong action the time to show.
const settle = (page: Page) => page.waitForTimeout(300)

test.describe('keyboard shortcuts', () => {
  test("a key runs one action: the open dialog's, the focused files', the page's or the app's", async ({ page }) => {
    await page.goto('/#/components?family=overlays')
    const host = page.locator('.toasts')
    const files = page.getByRole('group', { name: /^Select files/ })
    const brief = files.getByRole('button', { name: /^Brief\.pdf/ })
    const notes = files.getByRole('button', { name: /^Notes\.txt/ })
    const palette = page.locator('.command')
    await expect(page.locator('kbd').filter({ hasText: /^(Ctrl|K)$/ })).toHaveText(['Ctrl', 'K'])

    // The open palette holds the keys: neither the files nor the app hear them, and Ctrl+K closes it.
    await page.keyboard.press('Control+k')
    await expect(palette).toBeVisible()
    await expect(palette.getByRole('option', { name: /^Settings/ })).toContainText('Ctrl,')
    await page.keyboard.press('Control+,')
    await page.keyboard.press('Control+d')
    await settle(page)
    await expect(page).toHaveURL(/components/)
    await expect(host.getByText(/^Duplicated/)).toHaveCount(0)
    await page.keyboard.press('Control+k')
    await expect(palette).toBeHidden()

    // With two files selected, Rename is refused at the moment the key is pressed.
    await notes.click()
    await brief.focus()
    await page.keyboard.press('F2')
    await page.keyboard.press('Control+d')
    await expect(host.getByText('Duplicated Brief.pdf, Notes.txt', { exact: true })).toBeVisible()
    await expect(host.getByText('Action chosen: Rename')).toHaveCount(0)
    await notes.click()
    await brief.focus()
    await page.keyboard.press('F2')
    await expect(host.getByText('Action chosen: Rename', { exact: true })).toHaveCount(1)

    // Delete asks to confirm; in the confirmation, the files' and the app's keys are not heard.
    await page.keyboard.press('Delete')
    const confirm = page.getByRole('alertdialog')
    await expect(confirm).toBeVisible()
    await page.keyboard.press('Delete')
    await page.keyboard.press('Control+d')
    await page.keyboard.press('Control+,')
    await settle(page)
    await expect(host.getByText(/^Duplicated Brief\.pdf$/)).toHaveCount(0)
    await expect(page).toHaveURL(/components/)
    await page.keyboard.press('Escape')
    await expect(confirm).toBeHidden()

    // Away from the files Ctrl+D is nobody's, and Ctrl+, is the app's: it opens the settings.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
    await page.keyboard.press('Control+d')
    await settle(page)
    await expect(host.getByText(/^Duplicated Brief\.pdf$/)).toHaveCount(0)
    await page.keyboard.press('Control+,')
    await expect(page).toHaveURL(/settings/)
  })

  test('an input method keeps its keys while it composes', async ({ page }) => {
    await page.goto('/#/components?family=overlays')
    const palette = page.locator('.command')
    // A key press during a composition, as Chromium sends it: isComposing, or the key code 229.
    const composing = (key: string, fields: { isComposing?: boolean; keyCode?: number; ctrlKey?: boolean }) =>
      page.evaluate(
        ([key, fields]) => {
          const target = document.activeElement ?? document.body
          const init = { key, bubbles: true, cancelable: true, composed: true, ...fields }
          target.dispatchEvent(new KeyboardEvent('keydown', init))
        },
        [key, fields] as const,
      )
    await composing('k', { ctrlKey: true, isComposing: true })
    await composing('k', { ctrlKey: true, keyCode: 229 })
    await settle(page)
    await expect(palette).toHaveCount(0)

    await page.getByRole('button', { name: 'Open the palette', exact: true }).click()
    const search = palette.getByRole('combobox')
    // The gallery starts dark: running Light theme would change that.
    const html = page.locator('html')
    await expect(html).toHaveClass(/dark/)
    await search.fill('light')
    await search.dispatchEvent('compositionstart')
    for (const fields of [{ isComposing: true }, { keyCode: 229 }]) {
      await composing('Enter', fields)
      await composing('ArrowDown', fields)
      await composing('Escape', fields)
      await composing('k', { ...fields, ctrlKey: true })
    }
    await settle(page)
    await expect(palette).toBeVisible()
    await expect(html).toHaveClass(/dark/)
    await search.dispatchEvent('compositionend')
    await search.press('Enter')
    await expect(palette).toBeHidden()
    await expect(html).not.toHaveClass(/dark/)
  })

  test('fields keep the keys that edit text, and the host keeps its own', async ({ page }) => {
    await page.goto('/#/components?family=overlays')
    // A page that binds keys a field also uses, with the real fields of a browser.
    await page.evaluate(async () => {
      const module = '/src/components/ui/shared/commands.ts'
      const { createCommandCatalog, createShortcutRouter } = (await import(
        /* @vite-ignore */ module
      )) as typeof import('../../src/components/ui/shared/commands.ts')
      const log: string[] = []
      Object.assign(window, { shortcutLog: log })
      const ran = (id: string, shortcut: string[]) => ({
        id,
        scope: 'probe',
        surfaces: [],
        group: '',
        label: id,
        shortcut,
        run: () => log.push(id),
      })
      const catalog = createCommandCatalog(
        [ran('delete', ['Del']), ran('next', ['J']), ran('send', ['Mod', 'Enter']), ran('reload', ['Mod', 'R'])],
        { platform: 'other' },
      )
      const router = createShortcutRouter({ platform: 'other' })
      router.add(catalog.binding('page', 'probe'))
      router.listen()
      const area = document.createElement('div')
      area.innerHTML =
        '<input id="probe-input"><textarea id="probe-text"></textarea><div id="probe-edit" contenteditable="true"></div><button id="probe-button">x</button>'
      // Above the app's own layout, which scrolls inside itself.
      area.style.cssText = 'position: fixed; inset: 0 auto auto 0; z-index: 1000'
      document.body.append(area)
    })
    const log = () => page.evaluate(() => (window as unknown as { shortcutLog: string[] }).shortcutLog.join(' '))
    for (const field of ['#probe-input', '#probe-text', '#probe-edit']) {
      await page.locator(field).focus()
      await page.keyboard.type('jj')
      await page.keyboard.press('Delete')
      await page.keyboard.press('Control+Enter')
    }
    expect(await log()).toBe('send send send')
    await expect(page.locator('#probe-input')).toHaveValue('jj')
    await page.locator('#probe-button').focus()
    await page.keyboard.press('j')
    await page.keyboard.press('Delete')
    // Ctrl+R reloads in a browser: the page leaves it alone.
    const consumed = await page.evaluate(() => {
      const event = new KeyboardEvent('keydown', { key: 'r', ctrlKey: true, bubbles: true, cancelable: true })
      document.body.dispatchEvent(event)
      return event.defaultPrevented
    })
    expect(consumed).toBe(false)
    expect(await log()).toBe('send send send next delete')
  })

  test.describe('on a Mac', () => {
    test.use({
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
    })

    test('shortcuts show ⌘ and answer to it, not to Control', async ({ page }) => {
      await page.goto('/#/components?family=overlays')
      await expect(page.locator('kbd').filter({ hasText: /^(⌘|K)$/ })).toHaveText(['⌘', 'K'])
      const palette = page.locator('.command')
      await page.keyboard.press('Control+k')
      await settle(page)
      await expect(palette).toHaveCount(0)
      await page.keyboard.press('Meta+k')
      await expect(palette).toBeVisible()
      await expect(palette.getByRole('option', { name: /^Settings/ })).toContainText('⌘,')
      await page.keyboard.press('Meta+k')
      await expect(palette).toBeHidden()
      await page.getByRole('button', { name: 'Actions menu', exact: true }).click()
      await expect(page.getByRole('menuitem', { name: /^Duplicate/ })).toContainText('⌘D')
      await expect(page.getByRole('menuitem', { name: /^Delete/ })).toContainText('⌦')
    })
  })
})
