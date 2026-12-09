<script setup lang="ts">
import {
  // @bodyshell:if files
  Folder,
  // @bodyshell:end
  House,
  // @bodyshell:if gallery
  LayoutGrid,
  // @bodyshell:end
  Settings,
} from '@lucide/vue'
import type { Component } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'
import type { PageId } from '@/appearance/types'
import AppTooltip from '@/components/ui/AppTooltip.vue'

const { t } = useI18n()

// Add a page here after declaring its route in `router.ts`; its name is the message `pages.<name>`.
const mainLinks: { name: PageId; icon: Component }[] = [
  { name: 'home', icon: House },
  // @bodyshell:if files
  { name: 'files', icon: Folder },
  // @bodyshell:end
  // @bodyshell:if gallery
  { name: 'components', icon: LayoutGrid },
  // @bodyshell:end
  // New pages above (create-bodyshell new page).
]
const bottomLinks: { name: PageId; icon: Component }[] = [{ name: 'settings', icon: Settings }]
</script>

<template>
  <nav class="rail" :aria-label="t('nav.label')">
    <div class="rail__group">
      <AppTooltip v-for="link in mainLinks" :key="link.name" :text="t(`pages.${link.name}`)" side="right">
        <RouterLink class="rail__link" :to="{ name: link.name }" :aria-label="t(`pages.${link.name}`)">
          <component :is="link.icon" :size="19" />
        </RouterLink>
      </AppTooltip>
    </div>
    <div class="rail__group">
      <AppTooltip v-for="link in bottomLinks" :key="link.name" :text="t(`pages.${link.name}`)" side="right">
        <RouterLink class="rail__link" :to="{ name: link.name }" :aria-label="t(`pages.${link.name}`)">
          <component :is="link.icon" :size="19" />
        </RouterLink>
      </AppTooltip>
    </div>
  </nav>
</template>

<style scoped>
.rail {
  display: flex;
  width: var(--rail-width);
  flex: 0 0 auto;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0;
  border-right: 1px solid hsl(var(--line));
  background: hsl(var(--bg-deep) / 70%);
}

.rail__group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.rail__link {
  position: relative;
  display: grid;
  width: 36px;
  height: 36px;
  border-radius: var(--radius);
  color: hsl(var(--icon));
  place-items: center;
  transition:
    background 0.15s ease-out,
    color 0.15s ease-out;
}

.rail__link:hover {
  background: hsl(var(--fg) / 8%);
  color: hsl(var(--fg));
}

.rail__link.router-link-active {
  background: hsl(var(--panel) / 72%);
  color: hsl(var(--fg));
}

/* Marks the current page with a short accent bar on the rail's edge. */
.rail__link.router-link-active::before {
  position: absolute;
  top: 9px;
  bottom: 9px;
  left: -6px;
  width: 3px;
  border-radius: 99px;
  background: hsl(var(--accent));
  content: '';
}
</style>
