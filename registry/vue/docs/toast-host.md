# Toast host

The short notices that appear over the page to say something happened: information, success, a warning or an error, each with an icon, an optional action and a close button. They stack, slide in and vanish after a few seconds, unless the pointer or the focus rests on one. They never take the focus, and a screen reader hears them.

- **Module:** `core` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/toast-host`, or `npx create-bodyshell add toast-host` in a project made by create-bodyshell
- **Import:** `import ToastHost from '@/components/ui/bodyshell/ToastHost.vue'`

## Example

```vue
<!-- Once per app; useToasts().notify('Saved', 'success') shows a notice. -->
<ToastHost />
```

From [`templates/vue/src/App.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/App.vue#L43), where it builds and runs; the names it uses without defining them come from that page.

## ToastHost

No props.

## Texts

It reads the vue-i18n keys `common.close`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
