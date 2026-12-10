<script setup lang="ts">
// A small numbered mark in a text, tied to one source of the list: a hover opens a preview of its
// site, title and excerpt, and a press leads to its address. Without a source, it is a plain
// number.
// After the Citations of beUI (MIT).
import { HoverCardContent, HoverCardPortal, HoverCardRoot, HoverCardTrigger } from 'reka-ui'
import type { CitationSource } from './SourceList.vue'
import './shared/popup.css'

defineProps<{
  /** The source's rank in the list, counted from 1. */
  index: number
  /** With a source, the mark opens a preview on hover and leads to its address. */
  source?: CitationSource
}>()
</script>

<template>
  <HoverCardRoot v-if="source" :open-delay="150" :close-delay="100">
    <HoverCardTrigger as-child>
      <a
        class="citation"
        :href="source.url"
        target="_blank"
        rel="noreferrer"
        :aria-label="`Source ${index} : ${source.title}`"
        >{{ index }}</a
      >
    </HoverCardTrigger>
    <HoverCardPortal>
      <HoverCardContent class="popup popup--panel citation__card" side="top" :side-offset="6">
        <span class="citation__site">{{ source.site ?? source.url }}</span>
        <strong class="citation__title">{{ source.title }}</strong>
        <span v-if="source.excerpt" class="citation__excerpt">{{ source.excerpt }}</span>
      </HoverCardContent>
    </HoverCardPortal>
  </HoverCardRoot>
  <sup v-else class="citation citation--plain" :aria-label="`Source ${index}`">{{ index }}</sup>
</template>

<style scoped>
.citation {
  display: inline-flex;
  min-width: 17px;
  height: 17px;
  align-items: center;
  justify-content: center;
  padding: 0 4px;
  margin-left: 2px;
  border-radius: 999px;
  background: hsl(var(--fg) / 12%);
  color: hsl(var(--fg));
  font-size: 0.68rem;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  line-height: 1;
  text-decoration: none;
  vertical-align: 0.15em;
}

a.citation:hover {
  background: hsl(var(--accent));
  color: hsl(var(--accent-fg));
}
</style>

<style>
/* The preview is drawn in a portal, outside the component. */
.citation__card {
  display: grid;
  width: 260px;
  max-width: calc(100vw - 24px);
  gap: 4px;
}

.citation__site {
  overflow: hidden;
  color: hsl(var(--muted));
  font-size: 0.76rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.citation__title {
  font-weight: 600;
  line-height: 1.35;
}

.citation__excerpt {
  color: hsl(var(--muted));
  font-size: 0.82rem;
  line-height: 1.45;
}
</style>
