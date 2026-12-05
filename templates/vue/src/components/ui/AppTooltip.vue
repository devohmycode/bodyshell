<script setup lang="ts">
// A short hint beside what the pointer or the focus is on, on any of the four sides.
import { TooltipContent, TooltipPortal, TooltipRoot, TooltipTrigger } from 'reka-ui'

defineProps<{
  text: string
  side?: 'top' | 'right' | 'bottom' | 'left'
}>()
</script>

<template>
  <TooltipRoot>
    <TooltipTrigger as-child>
      <slot />
    </TooltipTrigger>
    <TooltipPortal>
      <TooltipContent class="tooltip" :side="side ?? 'top'" :side-offset="6">
        {{ text }}
      </TooltipContent>
    </TooltipPortal>
  </TooltipRoot>
</template>

<!-- Not scoped: the tooltip is rendered in a portal. -->
<style>
.tooltip {
  z-index: 90;
  padding: 5px 9px;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius-sm);
  background: hsl(var(--panel));
  box-shadow: 0 6px 18px hsl(220 20% 6% / 28%);
  color: hsl(var(--fg));
  font-size: 0.78rem;
}
</style>
