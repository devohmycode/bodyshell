# Toast host

Draws the toasts pushed with `notify()` (lib/toasts.svelte.ts), in the bottom right corner.

- **Module:** `core` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/toast-host.json`, or `npx create-bodyshell add toast-host` in a project made by create-bodyshell
- **Import:** `import ToastHost from '$lib/components/ui/bodyshell/ToastHost.svelte'`

## Example

```svelte
<!-- Once per app; notify('Saved', 'success') from lib/toasts.svelte shows a notice. -->
<ToastHost />
```

From [`templates/svelte/src/App.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/App.svelte#L33), where it builds and runs; the names it uses without defining them come from that page.

## ToastHost

No props.

## Texts

It reads the message keys `common.close`. The registry publishes them, in English and French, in `$lib/components/ui/bodyshell/shared/i18n.svelte.ts`; `setBodyshellLanguage('fr')` from that file switches them.
