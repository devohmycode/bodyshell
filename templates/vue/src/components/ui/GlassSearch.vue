<script setup lang="ts">
// A search field of liquid glass on a GlassStage. Left empty under the pointer or the focus for 2 s, it lets
// its layers out of its end as a chain of droplets (press one to search only there); typing melts them back
// and the field grows down into its results. Up and down move through the results, Enter opens one, Escape
// clears the text, then the layer. Values from the liquid-glass kit (glass-search.tsx, BUD in engine.ts).
import { Search } from '@lucide/vue'
import { type Component, computed, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from 'vue'
import { useGlassStage } from './GlassStage.vue'
import { SearchPart } from './shared/glass/parts/search'

/** A result of a GlassSearch: its name and a line under it. */
export interface GlassSearchItem {
  readonly label: string
  readonly description?: string
}

/** A place to search in: its name and icon (its droplet), and what it holds. */
export interface GlassSearchLayer {
  readonly value: string
  readonly label: string
  readonly icon: Component
  readonly items: readonly GlassSearchItem[]
}

interface Row {
  readonly label: string
  readonly description: string | undefined
  readonly layer: GlassSearchLayer
  readonly rank: number
}

interface Found {
  readonly rows: readonly Row[]
  readonly chips: readonly GlassSearchLayer[]
}

/** Text without its accents and case, to compare. */
const fold = (text: string) => text.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').toLowerCase()

const props = withDefaults(
  defineProps<{
    layers: readonly GlassSearchLayer[]
    /** The field's accessible name. */
    label: string
    placeholder?: string
    /** The results' accessible name. */
    resultsLabel: string
    /** What shows when nothing matches. */
    emptyText: string
  }>(),
  {
    placeholder: undefined,
  },
)

const emit = defineEmits<{
  /** A result was opened (Enter, or a press on it). */
  run: [item: GlassSearchItem, layer: GlassSearchLayer]
}>()

const stage = useGlassStage()
const root = ref<HTMLDivElement | null>(null)
const host = ref<HTMLDivElement | null>(null)
const row = ref<HTMLDivElement | null>(null)
const body = ref<HTMLDivElement | null>(null)
const drops = ref<HTMLDivElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const query = ref('')
const layerValue = ref<string | null>(null)
const hi = ref(0)
const id = useId()
const layer = computed(() => props.layers.find((entry) => entry.value === layerValue.value) ?? null)
const q = computed(() => fold(query.value.trim()))
const open = computed(() => q.value !== '' || layer.value !== null)
let part: SearchPart | null = null
let remove = () => {}

const found = computed<Found>(() => {
  const rows: Row[] = []
  const chosen = layer.value
  for (const place of chosen ? [chosen] : props.layers) {
    for (const item of place.items) {
      const f = fold(item.label)
      const rank = !q.value
        ? chosen
          ? 1
          : 0
        : f.startsWith(q.value)
          ? 5
          : f.split(/\s+/).some((word) => word.startsWith(q.value))
            ? 4
            : f.includes(q.value)
              ? 3
              : 0
      if (rank) rows.push({ label: item.label, description: item.description, layer: place, rank })
    }
  }
  rows.sort((a, b) => b.rank - a.rank)
  const answered = [...new Set(rows.map((entry) => entry.layer))]
  return { rows: rows.slice(0, chosen ? 6 : 3), chips: !chosen && answered.length >= 2 ? answered : [] }
})

// Closing, the field keeps showing what it showed while it shrinks.
const kept = shallowRef<Found>({ rows: [], chips: [] })
watch(
  [open, found],
  ([now, list]) => {
    if (now) kept.value = list
  },
  { immediate: true, flush: 'sync' },
)
const shown = computed(() => (open.value ? found.value : kept.value))
const rows = computed(() => shown.value.rows)
const chips = computed(() => shown.value.chips)

/** The part learns what the field holds: no text, a layer chosen, results shown. */
function tell() {
  if (!part) return
  part.empty = query.value === ''
  part.layered = layer.value !== null
  part.open = open.value
  part.arm()
}

onMounted(() => {
  if (!root.value || !host.value || !row.value || !body.value || !drops.value || !input.value) return
  part = new SearchPart(stage, {
    root: root.value,
    host: host.value,
    row: row.value,
    body: body.value,
    drops: drops.value,
    input: input.value,
  })
  remove = stage.add(part)
  tell()
  part.resize()
})

onBeforeUnmount(() => {
  remove()
  part?.dispose()
  part = null
})

watch([query, layer, open], tell, { flush: 'post' })

// The droplets follow the layers.
watch(
  () => props.layers.length,
  () => part?.resize(),
  { flush: 'post' },
)

function pick(next: GlassSearchLayer | null) {
  layerValue.value = next?.value ?? null
  query.value = ''
  hi.value = 0
  input.value?.focus()
}

function run(index: number) {
  const chosen = rows.value[index]
  if (!chosen) return
  query.value = ''
  layerValue.value = null
  hi.value = 0
  emit(
    'run',
    { label: chosen.label, ...(chosen.description === undefined ? {} : { description: chosen.description }) },
    chosen.layer,
  )
}

function typed(event: Event) {
  if (!(event.target instanceof HTMLInputElement)) return
  query.value = event.target.value
  hi.value = 0
}

function keys(event: KeyboardEvent) {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    if (!rows.value.length) return
    event.preventDefault()
    hi.value = (hi.value + (event.key === 'ArrowDown' ? 1 : -1) + rows.value.length) % rows.value.length
  } else if (event.key === 'Enter') {
    event.preventDefault()
    run(hi.value)
  } else if (event.key === 'Escape') {
    event.preventDefault()
    if (query.value) query.value = ''
    else if (layer.value) pick(null)
  } else if (event.key === 'Backspace' && !query.value && layer.value) {
    pick(null)
  }
}
</script>

<template>
  <div ref="root" class="glass-search" data-slot="glass-search" data-glass-skip="">
    <div ref="host" class="glass-search__host">
      <div ref="row" class="glass-search__row">
        <Search aria-hidden="true" />
        <span v-if="layer" class="glass-search__layer">
          <component :is="layer.icon" aria-hidden="true" />
          {{ layer.label }}
        </span>
        <input
          ref="input"
          class="glass-search__input"
          type="text"
          :value="query"
          :placeholder="placeholder"
          :aria-label="label"
          role="combobox"
          :aria-expanded="open"
          :aria-controls="`${id}-list`"
          aria-autocomplete="list"
          :aria-activedescendant="open && rows.length ? `${id}-o${hi}` : undefined"
          autocomplete="off"
          enterkeyhint="search"
          @input="typed"
          @keydown="keys"
        />
      </div>
      <div :aria-hidden="!open" :inert="!open">
        <div ref="body">
          <div class="glass-search__line" />
          <div v-if="chips.length" class="glass-search__chips">
            <button
              v-for="chip in chips"
              :key="chip.value"
              type="button"
              class="glass-search__chip"
              data-glass-chip=""
              @click="pick(chip)"
            >
              <component :is="chip.icon" aria-hidden="true" />
              {{ chip.label }}
            </button>
          </div>
          <div
            :id="`${id}-list`"
            class="glass-search__results"
            role="listbox"
            :aria-label="resultsLabel"
            :hidden="!rows.length"
          >
            <div
              v-for="(entry, index) in rows"
              :id="`${id}-o${index}`"
              :key="`${entry.layer.value}-${entry.label}`"
              class="glass-search__result"
              role="option"
              :aria-selected="index === hi"
              @click="run(index)"
            >
              <span class="glass-search__result-icon"><component :is="entry.layer.icon" aria-hidden="true" /></span>
              <span class="glass-search__result-text">
                <span class="glass-search__result-label">{{ entry.label }}</span>
                <span v-if="entry.description" class="glass-search__result-description">{{ entry.description }}</span>
              </span>
              <span v-if="!layer" class="glass-search__result-layer">{{ entry.layer.label }}</span>
            </div>
          </div>
          <p v-if="!rows.length" class="glass-search__empty">{{ emptyText }}</p>
        </div>
      </div>
    </div>
    <div ref="drops" class="glass-search__drops">
      <button
        v-for="entry in layers.slice(0, 4)"
        :key="entry.value"
        type="button"
        class="glass-search__drop"
        :aria-label="entry.label"
        :title="entry.label"
        aria-hidden="true"
        tabindex="-1"
        style="opacity: 0"
        @click="pick(entry)"
      >
        <component :is="entry.icon" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.glass-search {
  position: relative;
  z-index: 2;
  width: min(400px, 100% - 32px);
  height: 48px;
}

.glass-search__host {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  overflow: hidden;
  height: 48px;
  border-radius: 24px;
  color: hsl(var(--fg));
}

.glass-search__host:has(.glass-search__input:focus-visible) {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

[data-glass='css'] .glass-search__host {
  background: hsl(var(--bg) / 75%);
  box-shadow: 0 0 0 1px hsl(var(--fg) / 15%);
}

[data-glass='wait'] .glass-search__host {
  background: hsl(var(--bg) / 75%);
}

.glass-search__row {
  display: flex;
  height: 48px;
  align-items: center;
  padding-right: 14px;
  padding-left: 16px;
  gap: 10px;
  transition: padding 248ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

/* While the droplets are out, the field makes room for them (the part sets --out). */
.glass-search__row[data-out] {
  padding-right: var(--out);
  transition-duration: 500ms;
}

.glass-search__row > svg {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  color: hsl(var(--muted));
}

.glass-search__layer,
.glass-search__chip {
  display: inline-flex;
  height: 28px;
  flex-shrink: 0;
  align-items: center;
  padding: 0 10px 0 8px;
  border-radius: 999px;
  background: hsl(var(--fg) / 10%);
  font-size: 13px;
  font-weight: 500;
  gap: 6px;
  line-height: 1;
  white-space: nowrap;
}

.glass-search__layer svg,
.glass-search__chip svg {
  width: 14px;
  height: 14px;
}

.glass-search__input {
  min-width: 0;
  height: 100%;
  flex: 1;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 1rem;
  font-weight: 500;
  outline: none;
}

.glass-search__input::placeholder {
  color: hsl(var(--muted));
}

.glass-search__line {
  height: 1px;
  margin: 0 16px;
  background: hsl(var(--fg) / 10%);
}

.glass-search__chips {
  display: flex;
  overflow-x: auto;
  padding: 10px 12px 0;
  gap: 6px;
}

.glass-search__chip {
  border: 0;
  color: inherit;
  cursor: pointer;
  font-family: inherit;
  outline: none;
}

.glass-search__chip:focus-visible,
.glass-search__drop:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

.glass-search__results {
  display: flex;
  flex-direction: column;
  padding: 6px;
}

.glass-search__results[hidden] {
  display: none;
}

.glass-search__result {
  display: flex;
  min-height: 44px;
  align-items: center;
  padding: 6px 10px;
  border-radius: 16px;
  cursor: pointer;
  gap: 12px;
}

.glass-search__result[aria-selected='true'] {
  background: hsl(var(--fg) / 10%);
}

.glass-search__result-icon {
  display: grid;
  width: 28px;
  flex-shrink: 0;
  place-items: center;
}

.glass-search__result-icon svg {
  width: 20px;
  height: 20px;
}

.glass-search__result-text {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
}

.glass-search__result-label {
  font-size: 15px;
  font-weight: 500;
  line-height: 1.25rem;
}

.glass-search__result-description {
  color: hsl(var(--muted));
  font-size: 0.75rem;
  line-height: 1rem;
}

.glass-search__result-layer {
  color: hsl(var(--muted));
  font-size: 13px;
}

.glass-search__empty {
  padding: 24px 0;
  margin: 0;
  color: hsl(var(--muted));
  font-size: 0.875rem;
  text-align: center;
}

/* The droplets, one per layer (four at most), at the field's end. */
.glass-search__drops {
  position: absolute;
  top: 0;
  right: 0;
  width: 0;
  height: 48px;
}

.glass-search__drop {
  position: absolute;
  top: 0;
  display: grid;
  width: 48px;
  height: 48px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: hsl(var(--fg));
  cursor: pointer;
  outline: none;
  place-items: center;
}

.glass-search__drop svg {
  width: 20px;
  height: 20px;
}

@media (prefers-reduced-motion: reduce) {
  .glass-search__row {
    transition: none;
  }
}
</style>
