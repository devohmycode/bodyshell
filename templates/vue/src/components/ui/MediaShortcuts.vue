<script setup lang="ts">
// The keyboard shortcuts of a player, and the sheet that lists them. Space or K plays and pauses, J
// and L move ten seconds, the arrows a step, I and O set the loop, [ and ] change the speed, and `?`
// opens the sheet (so does `v-model:open`). The keys are listened to on `target`, or the window,
// where a dialog keeps the keys typed in it; the component exposes its `shortcuts` for a command
// palette.
import { computed, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import AppDialog from '@/components/ui/AppDialog.vue'
import KbdKey from '@/components/ui/KbdKey.vue'
import type { MediaClock } from './shared/media'
import {
  inDialog,
  mediaShortcuts,
  type MediaShortcutActions,
  type MediaShortcutsLabels,
  ownsKey,
  symbol,
} from './shared/media-shortcuts'

/** A row of the sheet: keys, then what stands between them and the other keys. */
interface SheetRow {
  id: string
  label: string
  keys: string[]
  alternate?: string[]
  /** "/" between keys that do the same, "…" between the ends of a range. */
  between?: string
}

const props = defineProps<{
  clock: MediaClock | null
  /** What the player can do beyond its clock: mute, full screen. */
  actions?: MediaShortcutActions
  /** Where the keys are listened to: the window when it is not given; null while it is not there. */
  target?: HTMLElement | null
}>()

/** Whether the sheet of shortcuts is open. */
const open = defineModel<boolean>('open', { default: false })

const { t } = useI18n()

const labels = computed<MediaShortcutsLabels>(() => ({
  playPause: t('player.shortcuts.playPause'),
  back10: t('player.shortcuts.back10'),
  forward10: t('player.shortcuts.forward10'),
  stepBack: t('player.shortcuts.stepBack'),
  stepForward: t('player.shortcuts.stepForward'),
  back1: t('player.shortcuts.back1'),
  forward1: t('player.shortcuts.forward1'),
  start: t('player.shortcuts.start'),
  end: t('player.shortcuts.end'),
  jump: (percent: number) => t('player.shortcuts.jump', { percent }),
  loopStart: t('player.shortcuts.loopStart'),
  loopEnd: t('player.shortcuts.loopEnd'),
  clearLoop: t('player.shortcuts.clearLoop'),
  slower: t('player.shortcuts.slower'),
  faster: t('player.shortcuts.faster'),
  mute: t('player.shortcuts.mute'),
  fullscreen: t('player.shortcuts.fullscreen'),
  keys: {
    space: t('player.keys.space'),
    shift: t('player.keys.shift'),
    home: t('player.keys.home'),
    end: t('player.keys.end'),
  },
}))

const shortcuts = computed(() => (props.clock === null ? [] : mediaShortcuts(props.clock, labels.value, props.actions)))

// The digits show as one row, and `?` as the last.
const rows = computed<SheetRow[]>(() => [
  ...shortcuts.value.filter((entry) => !entry.id.startsWith('jump-')),
  ...(shortcuts.value.some((entry) => entry.id.startsWith('jump-'))
    ? [{ id: 'jump', keys: ['0'], alternate: ['9'], between: '…', label: t('player.shortcuts.jumpRange') }]
    : []),
  { id: 'help', keys: ['?'], label: t('player.shortcuts.help') },
])

watchEffect((onCleanup) => {
  const host = props.target === undefined ? window : props.target
  if (host === null) return
  const list = shortcuts.value
  const onKey = (event: Event) => {
    if (!(event instanceof KeyboardEvent) || event.defaultPrevented || ownsKey(event.target, event.key)) return
    if (host === window && inDialog(event.target)) return
    if (symbol('?')(event)) {
      event.preventDefault()
      open.value = true
      return
    }
    const shortcut = list.find((entry) => entry.matches(event))
    if (shortcut === undefined) return
    event.preventDefault()
    if (!(shortcut.once === true && event.repeat)) shortcut.run()
  }
  host.addEventListener('keydown', onKey)
  onCleanup(() => host.removeEventListener('keydown', onKey))
})

// The list, for a command palette that offers the same commands.
defineExpose({ shortcuts })
</script>

<template>
  <AppDialog v-model:open="open" :title="t('player.shortcuts.title')" width="440px">
    <dl class="shortcuts">
      <div v-for="row in rows" :key="row.id" class="shortcuts__row">
        <dt>{{ row.label }}</dt>
        <dd>
          <KbdKey v-for="key in row.keys" :key="key">{{ key }}</KbdKey>
          <template v-if="row.alternate">
            <span class="shortcuts__between">{{ row.between ?? '/' }}</span>
            <KbdKey v-for="key in row.alternate" :key="key">{{ key }}</KbdKey>
          </template>
        </dd>
      </div>
    </dl>
  </AppDialog>
</template>

<style scoped>
.shortcuts {
  display: grid;
  max-height: 60vh;
  margin: 0;
  gap: 6px;
  overflow-y: auto;
  font-size: 0.85rem;
}

.shortcuts__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.shortcuts__row dt {
  color: hsl(var(--muted));
}

.shortcuts__row dd {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  margin: 0;
  gap: 4px;
}

.shortcuts__between {
  color: hsl(var(--muted));
  font-size: 0.75rem;
}
</style>
