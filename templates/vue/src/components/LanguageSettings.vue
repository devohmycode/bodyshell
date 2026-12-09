<script setup lang="ts">
import { Languages } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { LANGUAGES, type LanguagePreference, languagePreference } from '@/i18n'
import MenuSelect from './ui/MenuSelect.vue'
import SettingsCard from './ui/SettingsCard.vue'

const { t } = useI18n()

// "System" follows the device; each language is named in its own language.
const options = computed(() => [
  { value: 'system', label: t('language.system') },
  ...LANGUAGES.map((language) => ({ value: language.value, label: language.label })),
])
</script>

<template>
  <div class="stack">
    <SettingsCard :title="t('language.title')" :icon="Languages">
      <template #actions>
        <MenuSelect
          :model-value="languagePreference"
          :options="options"
          :label="t('language.title')"
          @update:model-value="languagePreference = $event as LanguagePreference"
        />
      </template>
    </SettingsCard>
  </div>
</template>
