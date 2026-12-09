<script setup lang="ts">
// A card of richer content that opens beside an element, most often a link, when the pointer rests
// on it or the focus comes, after a short delay (`openDelay`), on the side chosen.
// After the catalogue of SIGMA-UI (MIT).
import { HoverCardContent, HoverCardPortal, HoverCardRoot, HoverCardTrigger } from 'reka-ui'
import './shared/popup.css'

withDefaults(
  defineProps<{
    side?: 'top' | 'right' | 'bottom' | 'left'
    align?: 'start' | 'center' | 'end'
    /** Milliseconds the pointer rests before the card opens. */
    openDelay?: number
  }>(),
  {
    side: 'bottom',
    align: 'center',
    openDelay: 400,
  },
)
</script>

<template>
  <HoverCardRoot :open-delay="openDelay" :close-delay="150">
    <!-- The default slot is the element the card describes: a link, most often. -->
    <HoverCardTrigger as-child>
      <slot />
    </HoverCardTrigger>
    <HoverCardPortal>
      <HoverCardContent class="popup popup--panel hover-card" :side="side" :align="align" :side-offset="6">
        <slot name="content" />
      </HoverCardContent>
    </HoverCardPortal>
  </HoverCardRoot>
</template>

<!-- Not scoped: the card is rendered in a portal. -->
<style>
.hover-card {
  max-width: min(320px, calc(100vw - 16px));
}
</style>
