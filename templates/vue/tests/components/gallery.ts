// Where the base components' samples are on this app's Components page (src/pages/ComponentsPage.vue
// and src/pages/gallery). The checks they go through are in base-components.spec.ts.
import { expect, type Page } from '@playwright/test'

import type { BaseComponent, Gallery } from './checks.ts'

/** The family of the page that shows each component. */
const FAMILIES: Record<BaseComponent, string> = {
  button: 'controls',
  'text-field': 'fields',
  textarea: 'fields',
  checkbox: 'controls',
  switch: 'controls',
  'radio-group': 'controls',
  select: 'controls',
  slider: 'controls',
  tabs: 'navigation',
  list: 'controls',
  table: 'display',
  dialog: 'overlays',
  'confirm-dialog': 'overlays',
  'dropdown-menu': 'overlays',
  tooltip: 'controls',
  'progress-bar': 'display',
  spinner: 'display',
  toast: 'overlays',
  alert: 'display',
  badge: 'display',
  'empty-state': 'display',
  card: 'display',
  separator: 'display',
  collapsible: 'navigation',
}

/** A section of the page, by its title. */
const section = (page: Page, title: string) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name: title, exact: true }) })

export const gallery: Gallery = {
  command(page) {
    return {
      address: '/#/components?family=overlays',
      trigger: page.getByRole('button', { name: 'Open the palette', exact: true }),
      search: page.locator('.command').getByRole('combobox'),
      query: 'rename',
      receipts: page.locator('.toasts').getByText('Action chosen: Rename', { exact: true }),
    }
  },
  // @bodyshell:if agents
  approval(page) {
    const review = page.locator('[data-slot=edit-approval]')
    return {
      address: '/#/components?family=agents',
      review,
      accept: review.getByRole('button', { name: 'Allow once' }),
      result: review.getByRole('group', { name: 'Applied changes' }),
      changeScope: page.getByRole('button', { name: 'Include the settings file' }),
    }
  },
  // @bodyshell:end

  address: (component) => `/#/components?family=${FAMILIES[component]}`,

  async ready(page) {
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('section').first()).toBeVisible()
  },

  // The app starts dark; its own setting follows the system once it says so. The key is read from
  // the app itself, as the dev server serves it.
  async followSystemTheme(page) {
    await page.evaluate(async (path) => {
      const { STORAGE_KEY } = (await import(/* @vite-ignore */ path)) as { STORAGE_KEY: string }
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ theme: 'system' }))
    }, '/src/appearance/defaults.ts')
    await page.reload()
  },

  samples(page) {
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const buttons = section(page, 'Buttons')
    const texts = section(page, 'Text fields')
    return {
      button: {
        enabled: buttons.getByRole('button', { name: 'Outline', exact: true }),
        disabled: buttons.getByRole('button', { name: 'Disabled', exact: true }),
        iconOnly: buttons.getByRole('button', { name: 'More actions', exact: true }),
        looks: buttons.getByRole('button', { name: /^(New|Outline|Subtle|Delete)$/ }),
      },
      'text-field': {
        field: texts.getByRole('textbox', { name: 'Email address' }),
        label: texts.getByText('Email address', { exact: true }),
        hint: 'Receipts are sent there.',
        wrongText: 'name@example',
        error: 'Incomplete address.',
        disabled: texts.getByRole('textbox', { name: 'Project ID' }),
      },
      textarea: {
        field: texts.getByRole('textbox', { name: 'Notes', exact: true }),
        label: texts.getByText('Notes', { exact: true }),
        hint: 'Shown to everyone on the project.',
        wrongText: 'x'.repeat(301),
        error: 'Keep the notes under 300 characters.',
        disabled: texts.getByRole('textbox', { name: 'Archived notes' }),
      },
      checkbox: {
        mixed: page.getByRole('checkbox', { name: 'Every format' }),
        box: page.getByRole('checkbox', { name: 'Remember this choice' }),
        label: page.getByText('Remember this choice', { exact: true }),
      },
      switch: {
        control: page.getByRole('switch', { name: 'Notifications' }),
        label: page.locator('.setting-row__label').getByText('Notifications', { exact: true }),
        disabled: page.getByRole('switch', { name: 'Sync over mobile data' }),
      },
      'radio-group': { group: page.getByRole('radiogroup', { name: 'Sync', exact: true }) },
      select: {
        kind: 'list',
        trigger: section(page, 'Choices').getByRole('button', { name: /^Density/ }),
        letter: 's',
        optionAfterLetter: 'Spacious',
      },
      slider: {
        slider: page.getByRole('slider', { name: 'Volume' }),
        output: page.getByText(/^Slider: \d+%$/),
      },
      tabs: { list: page.getByRole('tablist', { name: 'Project sections' }) },
      list: {
        listbox: page.getByRole('listbox', { name: 'Files', exact: true }),
        opened: page.getByText(/^(Opened .*\.|Enter or a double click opens an item\.)$/),
      },
      table: { table: page.getByRole('grid', { name: /^Eight files/ }) },
      dialog: { trigger: button('Open a dialog') },
      'confirm-dialog': {
        trigger: button('Delete the project…'),
        safe: 'Cancel',
        destructive: 'Delete',
        dangerLook: button('Delete the project…'),
      },
      'dropdown-menu': { trigger: button('Actions menu'), shortcut: 'F2' },
      tooltip: { trigger: buttons.getByRole('button', { name: 'More actions', exact: true }), text: 'More actions' },
      'progress-bar': {
        determinate: page.getByRole('progressbar', { name: 'Progress', exact: true }),
        indeterminate: page.getByRole('progressbar', { name: 'Unknown duration' }),
      },
      spinner: { spinner: section(page, 'Waiting').locator('.spinner').first() },
      toast: {
        notices: [
          { tone: 'info', trigger: button('Information'), text: 'A new version is ready' },
          { tone: 'success', trigger: button('Success'), text: 'Copied to the clipboard' },
          { tone: 'warning', trigger: button('Warning'), text: 'The disk is almost full' },
          { tone: 'error', trigger: button('Error'), text: 'The upload failed' },
        ],
        lifetime: 4000,
        withAction: { tone: 'info', trigger: button('With an action'), text: 'Message archived', action: 'Undo' },
      },
      alert: { alerts: section(page, 'Alerts').locator('.alert') },
      badge: { badges: section(page, 'Badges').locator('.badge') },
      'empty-state': { root: page.locator('.empty').filter({ hasText: 'No projects' }), title: 'No projects' },
      card: { root: page.locator('.app-card').filter({ hasText: 'Spring campaign' }), title: 'Spring campaign' },
      separator: {
        horizontal: page.locator('.separator[data-orientation=horizontal]').first(),
        vertical: page.locator('.separator[data-orientation=vertical]').first(),
      },
      collapsible: { trigger: button('Technical details'), content: 'Vue 3.5, Vite, Pinia and Reka UI' },
    }
  },
}
