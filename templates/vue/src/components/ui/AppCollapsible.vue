<script setup lang="ts">
// A block that folds: a trigger line with a title and a turning arrow, and a panel that opens and
// shuts.
// After the catalogue of SIGMA-UI (MIT).
import { ChevronRight } from '@lucide/vue'
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from 'reka-ui'

defineProps<{
  title: string
  disabled?: boolean
}>()

const open = defineModel<boolean>('open', { default: false })
</script>

<template>
  <CollapsibleRoot v-model:open="open" class="collapsible" :disabled="disabled">
    <CollapsibleTrigger class="collapsible__trigger">
      <ChevronRight class="collapsible__chevron" :size="16" aria-hidden="true" />
      {{ title }}
    </CollapsibleTrigger>
    <CollapsibleContent class="collapsible__content">
      <div class="collapsible__body">
        <slot />
      </div>
    </CollapsibleContent>
  </CollapsibleRoot>
</template>

<style scoped>
.collapsible__trigger {
  display: flex;
  width: 100%;
  align-items: center;
  padding: 7px 8px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: hsl(var(--fg));
  font-size: 0.9rem;
  font-weight: 500;
  gap: 8px;
  text-align: start;
  transition: background 0.15s ease-out;
}

.collapsible__trigger:hover:not(:disabled) {
  background: hsl(var(--fg) / 8%);
}

.collapsible__chevron {
  flex: 0 0 auto;
  color: hsl(var(--icon));
  transition: transform 0.2s ease-out;
}

.collapsible__trigger[data-state="open"] .collapsible__chevron {
  transform: rotate(90deg);
}

.collapsible__content {
  overflow: hidden;
}

.collapsible__content[data-state="open"] {
  animation: collapsible-open 0.2s ease-out;
}

.collapsible__content[data-state="closed"] {
  animation: collapsible-close 0.2s ease-out;
}

.collapsible__body {
  padding: 6px 8px 8px 32px;
  color: hsl(var(--muted));
  font-size: 0.88rem;
  line-height: 1.55;
}

@keyframes collapsible-open {
  from {
    height: 0;
  }

  to {
    height: var(--reka-collapsible-content-height);
  }
}

@keyframes collapsible-close {
  from {
    height: var(--reka-collapsible-content-height);
  }

  to {
    height: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .collapsible__content,
  .collapsible__chevron {
    animation: none !important;
    transition: none;
  }
}
</style>
