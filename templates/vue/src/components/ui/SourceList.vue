<script setup lang="ts">
// The sources an answer leans on, folded under one line that gives their count: each is a numbered
// link with its title and the site's name.
// After the Citations of beUI (MIT).
import { ChevronDown, Globe } from '@lucide/vue'
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from 'reka-ui'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import './shared/agent.css'

export interface CitationSource {
  title: string
  url: string
  /** The site's name, shown in place of the address. */
  site?: string
  /** The passage the reply leans on. */
  excerpt?: string
}

const props = defineProps<{
  sources: CitationSource[]
  /** The fold's title; by default the count of sources. */
  title?: string
}>()

const { t } = useI18n()

const open = defineModel<boolean>('open', { default: false })
const heading = computed(() =>
  props.title ?? t('agents.sources.count', props.sources.length),
)
</script>

<template>
  <CollapsibleRoot v-model:open="open" class="sources">
    <CollapsibleTrigger class="sources__trigger">
      <Globe :size="14" aria-hidden="true" />
      {{ heading }}
      <ChevronDown class="fold-chevron" :size="14" aria-hidden="true" />
    </CollapsibleTrigger>
    <CollapsibleContent class="fold">
      <ol class="sources__list">
        <li v-for="(source, index) in sources" :key="source.url" class="sources__item">
          <span class="sources__rank" aria-hidden="true">{{ index + 1 }}</span>
          <a class="sources__link" :href="source.url" target="_blank" rel="noreferrer">
            <span class="sources__title">{{ source.title }}</span>
            <span class="sources__site">{{ source.site ?? source.url }}</span>
          </a>
        </li>
      </ol>
    </CollapsibleContent>
  </CollapsibleRoot>
</template>

<style scoped>
.sources {
  display: grid;
  font-size: 0.86rem;
  grid-template-columns: minmax(0, 1fr);
}

.sources__trigger {
  display: flex;
  width: fit-content;
  max-width: 100%;
  align-items: center;
  padding: 2px 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: hsl(var(--muted));
  gap: 6px;
}

.sources__trigger:hover {
  color: hsl(var(--fg));
}

.sources__list {
  display: grid;
  padding: 0;
  margin: 6px 0 0;
  gap: 2px;
  grid-template-columns: minmax(0, 1fr);
  list-style: none;
}

.sources__item {
  display: grid;
  align-items: baseline;
  gap: 8px;
  grid-template-columns: 18px minmax(0, 1fr);
}

.sources__rank {
  color: hsl(var(--muted));
  font-size: 0.76rem;
  font-variant-numeric: tabular-nums;
  text-align: end;
}

.sources__link {
  display: grid;
  padding: 4px 8px;
  border-radius: var(--radius-sm);
  color: inherit;
  grid-template-columns: minmax(0, 1fr);
  text-decoration: none;
}

.sources__link:hover {
  background: hsl(var(--fg) / 7%);
}

.sources__title,
.sources__site {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sources__title {
  font-weight: 500;
}

.sources__site {
  color: hsl(var(--muted));
  font-size: 0.76rem;
}
</style>
