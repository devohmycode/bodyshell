import { expect, test, type Page } from '@playwright/test'

const address = '/#/settings/appearance'

async function choose(page: Page, setting: 'Motion' | 'Theme', value: string) {
  await page.getByRole('button', { name: new RegExp('^' + setting + ' ') }).click()
  await page.getByRole('option', { name: value, exact: true }).click()
}

test('motion overrides persist and switching themes works with all animations off', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(address)
  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-motion', 'full')
  await choose(page, 'Motion', 'Reduced')
  await expect(root).toHaveAttribute('data-motion', 'reduced')
  await choose(page, 'Motion', 'Off')
  await expect(root).toHaveAttribute('data-motion', 'off')
  await page.reload()
  await expect(root).toHaveAttribute('data-motion', 'off')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await choose(page, 'Theme', 'Dark')
  await expect(root).toHaveClass(/\bdark\b/)
  await expect(root).toHaveAttribute('data-motion', 'off')
  await choose(page, 'Motion', 'System')
  await expect(root).toHaveAttribute('data-motion', 'reduced')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(root).toHaveAttribute('data-motion', 'full')
})

test('the new palette shows before its fade and a live reduction settles the fade', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(address)
  const root = page.locator('html')
  await choose(page, 'Theme', 'Light')
  await expect(root).not.toHaveClass(/\bdark\b/)
  const fading = () => page.evaluate(() => document.body.getAnimations().filter((a) => a.id === 'ui-motion').length)
  await expect.poll(fading).toBe(0)
  // Hold every fade, and read the palette in the first frame after the choice.
  await page.evaluate(() => {
    const animate = document.body.animate.bind(document.body)
    document.body.animate = (frames, options) => {
      const result = animate(frames, options)
      result.pause()
      return result
    }
    window.addEventListener(
      'click',
      () =>
        requestAnimationFrame(() => {
          document.body.dataset['firstFrameDark'] = String(document.documentElement.classList.contains('dark'))
        }),
      { capture: true },
    )
  })
  await choose(page, 'Theme', 'Dark')
  await expect(page.locator('body')).toHaveAttribute('data-first-frame-dark', 'true')
  expect(await fading()).toBe(1)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(fading).toBe(0)
  await expect(root).toHaveClass(/\bdark\b/)
  await choose(page, 'Theme', 'Light')
  await expect(root).not.toHaveClass(/\bdark\b/)
  expect(await fading()).toBe(0)
})

// @bodyshell:if glass
test('a live reduction stops Glass without moving focus or replaying a spinner', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(address)
  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-motion', 'full')
  await page.evaluate(async (path) => {
    const { spinElement } = await import(/* @vite-ignore */ path)
    const button = document.createElement('button')
    button.id = 'pending'
    document.body.append(button)
    button.focus()
    spinElement(button)
  }, '/src/components/ui/shared/glass/motion.ts')
  const button = page.locator('#pending')
  const running = () => button.evaluate((element) => element.getAnimations().length)
  await expect.poll(running).toBe(1)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(running).toBe(0)
  await expect(button).toBeFocused()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(root).toHaveAttribute('data-motion', 'full')
  expect(await running()).toBe(0)
})
// @bodyshell:end
