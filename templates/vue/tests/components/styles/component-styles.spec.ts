import { expect, test, type Page } from '@playwright/test'
import { gallery } from '../gallery.ts'

async function save(page: Page, styles: unknown) {
  await page.evaluate(
    async ({ path, styles }) => {
      const { STORAGE_KEY } = await import(/* @vite-ignore */ path)
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ theme: 'system', componentStyles: styles }))
    },
    { path: '/src/appearance/defaults.ts', styles },
  )
  await page.reload()
  await gallery.ready(page)
}

test('removing a button override restores the inherited spacing without changing the field', async ({ page }) => {
  await page.goto(gallery.address('button'))
  await gallery.ready(page)
  const { button, 'text-field': text } = gallery.samples(page)
  const global = { radius: 13, paddingInline: 9 }
  await save(page, {
    global,
    components: {
      button: { radius: 0, paddingInline: 19, borderWidth: 0, focusWidth: 1 },
      'text-field': { radius: 45 },
    },
  })
  await expect(button.enabled).toHaveCSS('border-radius', '0px')
  await expect(button.enabled).toHaveCSS('padding-inline-start', '19px')
  await page.emulateMedia({ contrast: 'more' })
  await expect(button.enabled).toHaveCSS('border-left-width', '1px')
  await button.enabled.focus()
  await expect(button.enabled).toHaveCSS('outline-width', '2px')
  await page.emulateMedia({ contrast: 'no-preference' })
  await expect(button.enabled).toHaveCSS('border-left-width', '0px')
  await page.goto(gallery.address('text-field'))
  const box = text.field.locator('..')
  await expect(box).toHaveCSS('border-radius', '13px')
  await expect(box).toHaveCSS('padding-inline-start', '9px')
  await save(page, { global })
  await expect(box).toHaveCSS('border-radius', '13px')
  await page.goto(gallery.address('button'))
  await expect(button.enabled).toHaveCSS('border-radius', '13px')
  await expect(button.enabled).toHaveCSS('padding-inline-start', '9px')
  await save(page, {})
  await expect(page.locator('style[data-component-styles]')).toHaveCount(0)
})

test('card colours follow the active palette and menu insets reach the portal', async ({ page }) => {
  await page.goto(gallery.address('card'))
  await gallery.ready(page)
  const { card, 'dropdown-menu': menu } = gallery.samples(page)
  await save(page, {
    components: { card: { palette: 'accent', gap: 23 }, 'dropdown-menu': { paddingInline: 15, radius: 14 } },
  })
  await expect(card.root).toHaveCSS('gap', '23px')
  const accent = await card.root.evaluate((element) => getComputedStyle(element).backgroundColor)
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveClass(/dark/)
  await expect(card.root).not.toHaveCSS('background-color', accent)
  await page.goto(gallery.address('dropdown-menu'))
  await menu.trigger.click()
  await expect(page.getByRole('menu')).toHaveCSS('padding-inline-start', '15px')
  await expect(page.getByRole('menu')).toHaveCSS('border-radius', '14px')
})

test('an unreadable live override keeps the inherited pair and valid sibling values', async ({ page }) => {
  await page.goto(gallery.address('card'))
  await gallery.ready(page)
  const { card } = gallery.samples(page)
  await save(page, { global: { palette: 'surface', radius: 11 } })
  await expect(card.root).toHaveCSS('border-radius', '11px')
  const inherited = await card.root.evaluate((el) => getComputedStyle(el).backgroundColor)
  await page.addStyleTag({ content: ':root { --accent-fg: var(--accent) !important; }' })
  await page.evaluate(async (path) => {
    const styles = {
      global: { palette: 'surface', radius: 11 },
      components: { card: { palette: 'accent', radius: 22 } },
    }
    const { useAppearanceStore } = await import(/* @vite-ignore */ path)
    useAppearanceStore().state.componentStyles = styles
  }, '/src/stores/appearance.ts')
  await expect(card.root).toHaveCSS('border-radius', '22px')
  await expect(card.root).toHaveCSS('background-color', inherited)
})
