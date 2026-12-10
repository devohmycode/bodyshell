# Stepper

The steps of a task in order, the one in progress marked and the ones done ticked. A click, Enter or Space opens a step, arrow keys move between steps; `linear` keeps one from jumping past the next step.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/stepper.json`, or `npx create-bodyshell add stepper` in a project made by create-bodyshell
- **Import:** `import AppStepper from '$lib/components/ui/bodyshell/AppStepper.svelte'`

## Example

```svelte
<AppStepper bind:value={step} {steps} label={t('gallery.navigation.steps.label')} />
```

From [`templates/svelte/src/pages/gallery/GalleryNavigation.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryNavigation.svelte#L178), where it builds and runs; the names it uses without defining them come from that page.

## AppStepper

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (`bind:value`) | `number` | required | The step in progress, counted from 1. |
| `steps` | `StepEntry[]` | required |  |
| `label` | `string` | required |  |
| `linear` | `boolean` | `true` | Steps are taken in order: one cannot jump past the next one. |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` |  |
| `onchange` | `(value: number) => void` |  |  |

## Types

The same file exports them.

### StepEntry

| Field | Type | Description |
| --- | --- | --- |
| `title` | `string` |  |
| `description?` | `string` |  |

## Texts

It reads the message keys `controls.stepper.announce`. The registry publishes them, in English and French, in `$lib/components/ui/bodyshell/shared/i18n.svelte.ts`; `setBodyshellLanguage('fr')` from that file switches them.
