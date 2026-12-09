<script setup lang="ts">
// Where the page sits in the site: the path from the root as links separated by arrows, the last
// one being the page on screen. With `max`, the middle levels fold into a menu behind an ellipsis.
// After the catalogue of SIGMA-UI (MIT).
import { ChevronRight, Ellipsis } from '@lucide/vue'
import { computed } from 'vue'
import { type RouteLocationRaw, RouterLink, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import DropdownMenu, { type MenuItem } from '@/components/ui/DropdownMenu.vue'

export interface Crumb {
  label: string
  /** A route to go to; without one, a click emits `select`. */
  to?: RouteLocationRaw
}

const props = withDefaults(
  defineProps<{
    /** From the root to the page on screen, which is the last one. */
    items: Crumb[]
    label?: string
    /** How many items stay in view; the ones in the middle fold into a menu. */
    max?: number
  }>(),
  {},
)

const { t } = useI18n()
const labelText = computed(() => props.label ?? t('controls.breadcrumb.label'))

const emit = defineEmits<{
  select: [index: number]
}>()

const router = useRouter()

interface Entry {
  index: number
  crumb: Crumb
}

type Part = ({ kind: 'item' } & Entry) | { kind: 'fold'; entries: Entry[] }

const parts = computed<Part[]>(() => {
  const entries = props.items.map((crumb, index): Entry => ({ index, crumb }))
  const item = (entry: Entry): Part => ({ kind: 'item', ...entry })
  const max = props.max
  if (max === undefined || max < 2 || entries.length <= max) return entries.map(item)
  // The root stays, then the fold, then the last levels up to `max` in all.
  const tailStart = entries.length - (max - 1)
  return [
    ...entries.slice(0, 1).map(item),
    { kind: 'fold', entries: entries.slice(1, tailStart) },
    ...entries.slice(tailStart).map(item),
  ]
})

const foldedItems = (entries: Entry[]): MenuItem[] =>
  entries.map(({ index, crumb }) => ({ id: String(index), label: crumb.label }))

/** A folded level is a menu entry, not a link: its route is followed here. */
function chooseFolded(index: number) {
  const to = props.items[index]?.to
  if (to !== undefined) void router.push(to)
  emit('select', index)
}
</script>

<template>
  <nav class="crumbs" :aria-label="labelText">
    <ol class="crumbs__list">
      <template v-for="(part, position) in parts" :key="position">
        <li v-if="position > 0" class="crumbs__separator" aria-hidden="true">
          <ChevronRight :size="14" />
        </li>
        <li v-if="part.kind === 'fold'" class="crumbs__item">
          <DropdownMenu :items="foldedItems(part.entries)" align="start" @select="chooseFolded(Number($event))">
            <button class="crumbs__link crumbs__fold" type="button" :aria-label="t('controls.breadcrumb.showHidden')">
              <Ellipsis :size="15" />
            </button>
          </DropdownMenu>
        </li>
        <li v-else class="crumbs__item">
          <span v-if="part.index === items.length - 1" class="crumbs__current" aria-current="page">
            {{ part.crumb.label }}
          </span>
          <RouterLink
            v-else-if="part.crumb.to !== undefined"
            class="crumbs__link"
            :to="part.crumb.to"
            @click="emit('select', part.index)"
          >
            {{ part.crumb.label }}
          </RouterLink>
          <button v-else class="crumbs__link" type="button" @click="emit('select', part.index)">
            {{ part.crumb.label }}
          </button>
        </li>
      </template>
    </ol>
  </nav>
</template>

<style scoped>
.crumbs__list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  padding: 0;
  margin: 0;
  font-size: 0.88rem;
  gap: 4px;
  list-style: none;
}

.crumbs__item {
  display: inline-flex;
  min-width: 0;
  align-items: center;
}

.crumbs__separator {
  display: inline-flex;
  color: hsl(var(--muted) / 70%);
}

.crumbs__link {
  padding: 3px 6px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: hsl(var(--muted));
  text-decoration: none;
  transition:
    background 0.15s ease-out,
    color 0.15s ease-out;
}

.crumbs__link:hover {
  background: hsl(var(--fg) / 8%);
  color: hsl(var(--fg));
}

.crumbs__fold {
  display: inline-flex;
  align-items: center;
}

.crumbs__current {
  padding: 3px 6px;
  color: hsl(var(--fg));
  font-weight: 500;
}
</style>
