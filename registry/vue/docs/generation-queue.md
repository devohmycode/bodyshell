# Generation queue

The generation jobs in progress and done, shown the same for every provider. Each has a tile at the shape of the result, its state, the time spent or the usual time, the cost, the log to unfold, and Cancel, Retry and Remove. It follows a job queue (shared/job-queue.ts), which keeps the jobs across a reload; the adapters it sends through are in shared/provider-adapters.ts.

- **Module:** `generate` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/generation-queue`, or `npx create-bodyshell add generation-queue` in a project made by create-bodyshell
- **Import:** `import GenerationQueue from '@/components/ui/bodyshell/GenerationQueue.vue'`
- **Brings along:** `badge`, `button`, `collapsible`, `progress-bar`

## Example

```vue
<div class="gallery-row">
  <AppButton @click="queue.submit(image(), 'offline')">{{ t('gallery.generate.buttons.image') }}</AppButton>
  <AppButton @click="queue.submit(video(), 'offline')">{{ t('gallery.generate.buttons.video') }}</AppButton>
  <AppButton @click="queue.submit(speech(), 'offline')">{{ t('gallery.generate.buttons.speech') }}</AppButton>
  <AppButton @click="queue.submit(failing(), 'offline')">{{ t('gallery.generate.buttons.fails') }}</AppButton>
  <AppButton @click="queue.submit(blockedImage(), 'offline')">{{
    t('gallery.generate.buttons.blocked')
  }}</AppButton>
  <AppButton @click="queue.create(image(), 'offline')">{{ t('gallery.generate.buttons.draft') }}</AppButton>
</div>
<GenerationQueue :queue="queue" />
```

From [`templates/vue/src/pages/gallery/GalleryGenerate.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGenerate.vue#L351), where it builds and runs; the names it uses without defining them come from that page.

## GenerationQueue

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `queue` | `JobQueue` | required |  |
| `onOpen` | `(job: Job) => void` |  | Opens a result, from its tile. |

## Texts

It reads the vue-i18n keys `generation.queue.blockedHint`, `generation.queue.cancel`, `generation.queue.credits`, `generation.queue.elapsedOf`, `generation.queue.empty`, `generation.queue.ended`, `generation.queue.errors.…`, `generation.queue.kinds.…`, `generation.queue.list`, `generation.queue.logs`, `generation.queue.open`, `generation.queue.progress`, `generation.queue.queuePosition`, `generation.queue.remove`, `generation.queue.retry`, `generation.queue.send`, `generation.queue.states.…`, `generation.queue.took`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
