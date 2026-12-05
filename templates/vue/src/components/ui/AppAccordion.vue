<script setup lang="ts">
// A list of headings that each fold open onto their content, one at a time or several at once (with
// `multiple`). The content of each entry goes in the slot named after its value.
// After the catalogue of SIGMA-UI (MIT).
import { ChevronDown } from '@lucide/vue'
import {
  AccordionContent,
  AccordionHeader,
  AccordionItem,
  AccordionRoot,
  AccordionTrigger,
} from 'reka-ui'

export interface AccordionEntry {
  /** Also the name of the slot that holds the entry's content. */
  value: string
  title: string
  disabled?: boolean
}

defineProps<{
  items: AccordionEntry[]
  /** Lets several entries stay open at once. */
  multiple?: boolean
}>()

/** The entry open, or the entries open when `multiple` is set. */
const model = defineModel<string | string[]>()
</script>

<template>
  <AccordionRoot v-model="model" class="accordion" :type="multiple ? 'multiple' : 'single'" collapsible>
    <AccordionItem
      v-for="item in items"
      :key="item.value"
      class="accordion__item"
      :value="item.value"
      :disabled="item.disabled"
    >
      <AccordionHeader class="accordion__header">
        <AccordionTrigger class="accordion__trigger">
          {{ item.title }}
          <ChevronDown class="accordion__chevron" :size="16" aria-hidden="true" />
        </AccordionTrigger>
      </AccordionHeader>
      <AccordionContent class="accordion__content">
        <div class="accordion__body">
          <slot :name="item.value" />
        </div>
      </AccordionContent>
    </AccordionItem>
  </AccordionRoot>
</template>

<style scoped>
.accordion__item + .accordion__item {
  border-top: 1px solid hsl(var(--line));
}

.accordion__header {
  display: flex;
  margin: 0;
}

.accordion__trigger {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: space-between;
  padding: 12px 2px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: hsl(var(--fg));
  font-size: 0.92rem;
  font-weight: 500;
  gap: 12px;
  text-align: start;
}

.accordion__chevron {
  flex: 0 0 auto;
  color: hsl(var(--icon));
  transition: transform 0.2s ease-out;
}

.accordion__trigger[data-state="open"] .accordion__chevron {
  transform: rotate(180deg);
}

.accordion__content {
  overflow: hidden;
}

.accordion__content[data-state="open"] {
  animation: accordion-open 0.2s ease-out;
}

.accordion__content[data-state="closed"] {
  animation: accordion-close 0.2s ease-out;
}

.accordion__body {
  padding: 0 2px 14px;
  color: hsl(var(--muted));
  font-size: 0.88rem;
  line-height: 1.55;
}

@keyframes accordion-open {
  from {
    height: 0;
  }

  to {
    height: var(--reka-accordion-content-height);
  }
}

@keyframes accordion-close {
  from {
    height: var(--reka-accordion-content-height);
  }

  to {
    height: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .accordion__content,
  .accordion__chevron {
    animation: none !important;
    transition: none;
  }
}
</style>
