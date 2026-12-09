<script setup lang="ts">
// Tabs over panels: a row of labelled tabs, each with an icon if wished or greyed out, and the
// panel of the chosen one below. Drawn as a line under the tab or as a pill behind it.
// After the catalogue of SIGMA-UI (MIT).
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from 'reka-ui'
import type { Component } from 'vue'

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
</script>

<template>
  <TabsRoot v-model="model" class="tabs">
    <TabsList class="tabs__list" :class="`tabs__list--${variant}`" :aria-label="label">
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
  display: flex;
  overflow-x: auto;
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

.tabs__list--line .tabs__trigger[data-state='active']::after {
  position: absolute;
  right: 8px;
  bottom: -1px;
  left: 8px;
  height: 2px;
  border-radius: 2px 2px 0 0;
  background: hsl(var(--accent));
  content: '';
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

.tabs__list--pill .tabs__trigger[data-state='active'] {
  background: hsl(var(--panel));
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
