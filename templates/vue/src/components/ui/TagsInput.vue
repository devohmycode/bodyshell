<script setup lang="ts">
// A field that turns what is typed into tags: Enter or a comma adds one, leaving the field or
// pasting does too, and each tag has a button to remove it. A hint can sit under it, and `max` caps
// the number of tags.
// After the catalogue of SIGMA-UI (MIT).
import { X } from '@lucide/vue'
import {
  TagsInputInput,
  TagsInputItem,
  TagsInputItemDelete,
  TagsInputItemText,
  TagsInputRoot,
} from 'reka-ui'
import { useId } from 'vue'
import { useI18n } from 'vue-i18n'
import './shared/field.css'

defineProps<{
  label: string
  placeholder?: string
  hint?: string
  /** The most tags that can be entered. */
  max?: number
  disabled?: boolean
}>()

const model = defineModel<string[]>({ required: true })
const { t } = useI18n()
const id = useId()
</script>

<template>
  <div class="field">
    <label class="field__label" :for="id">{{ label }}</label>
    <!-- Enter or a comma adds the tag being typed; so does leaving the field. -->
    <TagsInputRoot
      v-model="model"
      class="field__box tags"
      :max="max"
      :disabled="disabled"
      delimiter=","
      add-on-blur
      add-on-paste
    >
      <TagsInputItem v-for="tag in model" :key="tag" class="tags__item" :value="tag">
        <TagsInputItemText class="tags__text" />
        <TagsInputItemDelete class="tags__delete" :aria-label="t('controls.tags.remove', { tag })">
          <X :size="12" />
        </TagsInputItemDelete>
      </TagsInputItem>
      <TagsInputInput
        :id="id"
        class="field__input tags__input"
        :placeholder="placeholder"
        :aria-describedby="hint ? `${id}-note` : undefined"
      />
    </TagsInputRoot>
    <p v-if="hint" :id="`${id}-note`" class="field__note">{{ hint }}</p>
  </div>
</template>

<style scoped>
.tags {
  height: auto;
  min-height: 34px;
  flex-wrap: wrap;
  padding: 4px 6px;
  gap: 5px;
}

.tags__item {
  display: inline-flex;
  height: 24px;
  align-items: center;
  padding: 0 3px 0 9px;
  border-radius: var(--radius-sm);
  background: hsl(var(--fg) / 10%);
  color: hsl(var(--fg));
  font-size: 0.82rem;
  gap: 3px;
}

.tags__item[data-state="active"] {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 1px;
}

.tags__delete {
  display: grid;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: hsl(var(--muted));
  place-items: center;
}

.tags__delete:hover {
  background: hsl(var(--fg) / 12%);
  color: hsl(var(--fg));
}

.tags__input {
  min-width: 90px;
  height: 24px;
  padding: 0 4px;
}
</style>
