<script setup lang="ts">
// Two controls side by side: a model picker, in a list that a field filters and groups by provider,
// and a picker for how hard the model thinks (only with `efforts`). Each model can carry a few
// words of description and a tag.
// After the Model selector and Reasoning effort of assistant-ui (MIT) and the Model Selector of AI Elements and
// AI Elements Vue (Apache 2.0).
import { Check, ChevronDown, Search } from '@lucide/vue'
import {
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxRoot,
  DropdownMenuContent,
  DropdownMenuItemIndicator,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuRoot,
  DropdownMenuTrigger,
  ListboxContent,
  PopoverContent,
  PopoverPortal,
  PopoverRoot,
  PopoverTrigger,
} from 'reka-ui'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import ProviderIcon from './ProviderIcon.vue'
import { findProvider } from './shared/providers'
import './shared/popup.css'

export interface ModelOption {
  id: string
  label: string
  /** The provider's id in `shared/providers.ts`; the models are grouped by it. */
  provider: string
  /** A few words under the name: what the model is good at. */
  description?: string
  /** A short tag at the end of the line: "New", "200K". */
  tag?: string
}

export interface EffortOption {
  id: string
  label: string
}

const props = withDefaults(
  defineProps<{
    models: ModelOption[]
    /** The levels of the second control; without them, the model alone. */
    efforts?: EffortOption[]
    disabled?: boolean
    /** What the first control chooses. */
    label?: string
    /** What the second control chooses. */
    effortLabel?: string
    placeholder?: string
    /** Shown when no model matches what was typed. */
    emptyText?: string
  }>(),
  {},
)

const { t } = useI18n()
const labelText = computed(() => props.label ?? t('agents.model.label'))
const effortLabelText = computed(() => props.effortLabel ?? t('agents.model.effort'))
const placeholderText = computed(() => props.placeholder ?? t('agents.model.search'))
const emptyTextText = computed(() => props.emptyText ?? t('agents.model.empty'))

/** The id of the model in use. */
const model = defineModel<string>({ required: true })
/** The id of the level in use. */
const effort = defineModel<string>('effort')

const open = ref(false)

const providerName = (id: string) => findProvider(id)?.name ?? id

// The models by provider, each provider where its first model stands.
const groups = computed(() => {
  const byProvider = new Map<string, ModelOption[]>()
  for (const item of props.models) {
    const group = byProvider.get(item.provider)
    if (group === undefined) byProvider.set(item.provider, [item])
    else group.push(item)
  }
  return [...byProvider].map(([provider, items]) => ({ provider, name: providerName(provider), items }))
})

const current = computed(() => props.models.find((item) => item.id === model.value))
const currentEffort = computed(() => props.efforts?.find((item) => item.id === effort.value))

function choose(id: string) {
  model.value = id
  open.value = false
}
</script>

<template>
  <div class="model-selector">
    <PopoverRoot v-model:open="open">
      <PopoverTrigger
        class="model-selector__trigger"
        :disabled="disabled"
        :aria-label="current ? `${labelText}: ${current.label}` : labelText"
      >
        <ProviderIcon v-if="current" :provider="current.provider" :size="14" />
        <span class="model-selector__value">{{ current?.label ?? labelText }}</span>
        <ChevronDown class="model-selector__chevron" :size="14" aria-hidden="true" />
      </PopoverTrigger>
      <PopoverPortal>
        <PopoverContent class="popup model-selector__panel" align="start" :side-offset="6" :aria-label="labelText">
          <!-- The list is always open: the popover is what opens and closes. A
               model is found by its name, its provider's or its description. -->
          <ComboboxRoot class="model-selector__root" :open="true" :model-value="model">
            <div class="model-selector__search">
              <Search :size="14" aria-hidden="true" />
              <!-- The field is for the search only: it never shows the model chosen. -->
              <ComboboxInput
                class="model-selector__input"
                :placeholder="placeholderText"
                :aria-label="placeholderText"
                :display-value="() => ''"
                auto-focus
              />
            </div>
            <ListboxContent class="model-selector__list">
              <ComboboxEmpty class="popup__empty">{{ emptyTextText }}</ComboboxEmpty>
              <ComboboxGroup v-for="group in groups" :key="group.provider" class="model-selector__group">
                <ComboboxLabel class="popup__label model-selector__provider">
                  <ProviderIcon :provider="group.provider" :size="12" />
                  {{ group.name }}
                </ComboboxLabel>
                <ComboboxItem
                  v-for="item in group.items"
                  :key="item.id"
                  class="popup__item model-selector__item"
                  :value="item.id"
                  :text-value="`${item.label} ${group.name} ${item.description ?? ''}`"
                  @select.prevent="choose(item.id)"
                >
                  <span class="model-selector__text">
                    <span class="model-selector__name">{{ item.label }}</span>
                    <span v-if="item.description" class="model-selector__description">{{ item.description }}</span>
                  </span>
                  <span class="model-selector__tag">{{ item.tag }}</span>
                  <Check
                    class="model-selector__check"
                    :class="{ 'model-selector__check--on': item.id === model }"
                    :size="14"
                    aria-hidden="true"
                  />
                </ComboboxItem>
              </ComboboxGroup>
            </ListboxContent>
          </ComboboxRoot>
        </PopoverContent>
      </PopoverPortal>
    </PopoverRoot>
    <DropdownMenuRoot v-if="efforts && efforts.length > 0">
      <DropdownMenuTrigger
        class="model-selector__trigger model-selector__trigger--effort"
        :disabled="disabled"
        :aria-label="currentEffort ? `${effortLabelText}: ${currentEffort.label}` : effortLabelText"
      >
        {{ currentEffort?.label ?? effortLabelText }}
        <ChevronDown :size="14" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuPortal>
        <DropdownMenuContent class="popup popup--menu" align="end" :side-offset="6">
          <DropdownMenuLabel class="popup__label">{{ effortLabelText }}</DropdownMenuLabel>
          <DropdownMenuRadioGroup v-model="effort">
            <DropdownMenuRadioItem
              v-for="item in efforts"
              :key="item.id"
              class="popup__item model-selector__effort"
              :value="item.id"
            >
              {{ item.label }}
              <DropdownMenuItemIndicator class="model-selector__check model-selector__check--on">
                <Check :size="14" aria-hidden="true" />
              </DropdownMenuItemIndicator>
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenuPortal>
    </DropdownMenuRoot>
  </div>
</template>

<style scoped>
.model-selector {
  display: inline-flex;
  max-width: 100%;
  align-items: center;
  gap: 2px;
}

.model-selector__trigger {
  display: flex;
  min-width: 0;
  height: 28px;
  align-items: center;
  padding: 0 8px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  font-size: 0.8rem;
  font-weight: 500;
  gap: 6px;
  user-select: none;
}

.model-selector__trigger:hover:not(:disabled),
.model-selector__trigger[data-state='open'] {
  background: hsl(var(--fg) / 9%);
}

.model-selector__trigger:disabled {
  opacity: 0.5;
}

.model-selector__trigger--effort {
  flex: 0 0 auto;
  color: hsl(var(--muted));
}

.model-selector__value {
  overflow: hidden;
  min-width: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.model-selector__chevron {
  flex: 0 0 auto;
  color: hsl(var(--muted));
}
</style>

<!-- Not scoped: the lists are rendered in a portal. -->
<style>
.model-selector__panel {
  display: flex;
  overflow: hidden;
  width: 288px;
  max-width: var(--reka-popover-content-available-width);
  max-height: min(384px, var(--reka-popover-content-available-height));
  flex-direction: column;
}

.model-selector__root {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
}

.model-selector__search {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  padding: 0 10px;
  border-bottom: 1px solid hsl(var(--line));
  color: hsl(var(--muted));
  gap: 8px;
}

.model-selector__input {
  min-width: 0;
  height: 36px;
  flex: 1;
  border: 0;
  background: transparent;
  color: hsl(var(--fg));
  font: inherit;
  font-size: 0.88rem;
  outline: none;
}

.model-selector__input::placeholder {
  color: hsl(var(--muted));
}

.model-selector__list {
  overflow: auto;
  min-height: 0;
  flex: 1;
  padding: 4px;
  overscroll-behavior: contain;
  scroll-padding-block: 4px;
}

.model-selector__provider {
  display: flex;
  align-items: center;
  gap: 6px;
}

.model-selector__item {
  display: grid;
  padding: 6px 8px;
  cursor: default;
  gap: 8px;
  grid-template-columns: minmax(0, 1fr) auto 14px;
}

.model-selector__text {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

.model-selector__name {
  overflow: hidden;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.model-selector__description {
  overflow: hidden;
  color: hsl(var(--muted));
  font-size: 0.75rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.model-selector__tag {
  color: hsl(var(--muted));
  font-size: 0.7rem;
  font-variant-numeric: tabular-nums;
}

.model-selector__check {
  display: inline-flex;
  color: hsl(var(--accent));
  visibility: hidden;
}

.model-selector__check--on {
  visibility: visible;
}

.model-selector__effort {
  justify-content: space-between;
}
</style>
