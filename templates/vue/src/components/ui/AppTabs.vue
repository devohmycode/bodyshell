<script setup lang="ts">
// Tabs over panels: a row of labelled tabs, each with an icon if wished or greyed out, and the
// panel of the chosen one below. Drawn as a line under the tab or as a pill behind it.
// After the catalogue of SIGMA-UI (MIT).
import { TabsContent, TabsIndicator, TabsList, TabsRoot, TabsTrigger } from 'reka-ui'
import { type Component, useTemplateRef, watchPostEffect } from 'vue'

export interface TabEntry {
  /** Also the name of the slot that holds the tab's panel. */
  value: string
  label: string
  icon?: Component
  disabled?: boolean
}

withDefaults(
  defineProps<{
    tabs: TabEntry[]
    label: string
    variant?: 'line' | 'pill'
  }>(),
  {
    variant: 'line',
  },
)

const model = defineModel<string>({ required: true })
const list = useTemplateRef<InstanceType<typeof TabsList>>('list')
const indicator = useTemplateRef<InstanceType<typeof TabsIndicator>>('indicator')

// Reka watches the content boxes. A density change can resize just the padding or border.
watchPostEffect((cleanup) => {
  const marker = indicator.value
  const row = list.value?.$el as HTMLElement | undefined
  if (!marker || !row || typeof ResizeObserver === 'undefined') return
  const observer = new ResizeObserver(() => marker.updateIndicatorStyle())
  for (const tab of row.querySelectorAll('[role=tab]')) observer.observe(tab, { box: 'border-box' })
  cleanup(() => observer.disconnect())
})
</script>

<template>
  <TabsRoot v-model="model" class="tabs">
    <TabsList ref="list" class="tabs__list" :class="`tabs__list--${variant}`" :aria-label="label">
      <TabsTrigger
        v-for="tab in tabs"
        :key="tab.value"
        class="tabs__trigger"
        :value="tab.value"
        :disabled="tab.disabled"
      >
        <component :is="tab.icon" v-if="tab.icon" :size="15" aria-hidden="true" />
        {{ tab.label }}
      </TabsTrigger>
      <TabsIndicator
        v-if="tabs.some((tab) => tab.value === model)"
        ref="indicator"
        :key="JSON.stringify(tabs.map((tab) => tab.value))"
        class="tabs__indicator"
        aria-hidden="true"
      />
    </TabsList>
    <TabsContent v-for="tab in tabs" :key="tab.value" class="tabs__panel" :value="tab.value">
      <slot :name="tab.value" />
    </TabsContent>
  </TabsRoot>
</template>

<style scoped>
.tabs {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 12px;
}

.tabs__list {
  position: relative;
  isolation: isolate;
  display: flex;
  overflow-x: auto;
}

.tabs__indicator {
  position: absolute;
  z-index: -1;
  left: 0;
  width: var(--reka-tabs-indicator-size);
  translate: var(--reka-tabs-indicator-position) 0;
  pointer-events: none;
}

@media (prefers-reduced-motion: no-preference) {
  .tabs__indicator {
    transition:
      translate 200ms ease-out,
      width 200ms ease-out;
  }
}

.tabs__trigger {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  border: 0;
  background: transparent;
  color: hsl(var(--muted));
  font-size: 0.88rem;
  font-weight: 500;
  gap: 7px;
  transition:
    background 0.15s ease-out,
    color 0.15s ease-out;
  white-space: nowrap;
}

.tabs__trigger:hover:not(:disabled),
.tabs__trigger[data-state='active'] {
  color: hsl(var(--fg));
}

/* Line: a rule under the list, and a mark under the tab open. */
.tabs__list--line {
  border-bottom: 1px solid hsl(var(--line));
  gap: 4px;
}

.tabs__list--line .tabs__trigger {
  position: relative;
  padding: 8px 12px;
  border-radius: var(--radius-sm) var(--radius-sm) 0 0;
}

.tabs__list--line .tabs__indicator {
  bottom: 0;
  height: 2px;
  background: linear-gradient(hsl(var(--accent)) 0 0) center / calc(100% - 16px) 100% no-repeat;
}

/* Pill: the list is a tray, the tab open is raised in it. */
.tabs__list--pill {
  width: fit-content;
  max-width: 100%;
  padding: 3px;
  border-radius: 9px;
  background: hsl(var(--bg-deep));
  gap: 2px;
}

.tabs__list--pill .tabs__trigger {
  padding: 6px 12px;
  border-radius: 7px;
}

.tabs__list--pill .tabs__indicator {
  top: 3px;
  height: var(--reka-tabs-indicator-thickness);
  border-radius: 7px;
  background: hsl(var(--panel));
}

@media (forced-colors: active) {
  .tabs__trigger[data-state='active'] {
    text-decoration: underline;
  }
}

.tabs__panel {
  border-radius: var(--radius-sm);
  font-size: 0.88rem;
}

.tabs__panel:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}
</style>
