// The edge of a field in both themes: read from the tokens, under the overlay of the appearance settings.
import { expect, test } from '@playwright/test'
import { gallery } from './gallery.ts'

const SURFACES = ['--bg', '--panel', '--nested']

for (const theme of ['light', 'dark'] as const) {
  test(`the edge of a field is seen on every surface of the ${theme} theme`, async ({ page }) => {
    await page.goto(gallery.address('text-field'))
    await gallery.ready(page)
    const contrasts = await page.evaluate(
      async ({ path, theme, surfaces }) => {
        const { createOverlay } = await import(/* @vite-ignore */ path)
        document.documentElement.classList.toggle('dark', theme === 'dark')
        const token = (name: string) => `hsl(${getComputedStyle(document.documentElement).getPropertyValue(name)})`
        const pen = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true })!
        /** The luminance of colours laid one over the other. */
        const luminance = (colors: string[]) => {
          for (const color of colors) {
            pen.fillStyle = color
            pen.fillRect(0, 0, 1, 1)
          }
          const [red, green, blue] = [...pen.getImageData(0, 0, 1, 1).data].map((value) =>
            value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4,
          )
          return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!
        }
        // Whatever its picture, the overlay is between black and white; it lies over the field too.
        const { opacity } = createOverlay()
        const overlays = ['0 0 0', '255 255 255'].map((ink) => `rgb(${ink} / ${opacity}%)`)
        return surfaces.flatMap((surface) =>
          overlays.map((overlay) => {
            const [low, high] = [
              luminance([token(surface), overlay]),
              luminance([token(surface), token('--field-line'), overlay]),
            ].sort((a, b) => a - b)
            return { surface, overlay, contrast: (high! + 0.05) / (low! + 0.05) }
          }),
        )
      },
      { path: '/src/appearance/defaults.ts', theme, surfaces: SURFACES },
    )
    expect(contrasts).toHaveLength(2 * SURFACES.length)
    expect(contrasts.filter(({ contrast }) => contrast < 3)).toEqual([])
  })
}
