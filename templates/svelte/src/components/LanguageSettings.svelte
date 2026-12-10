<script lang="ts">
  // The language of the interface: "System" follows the device; each language is named in its own language.
  import { Languages } from '@lucide/svelte'
  import {
    LANGUAGES,
    type LanguagePreference,
    languagePreference,
    setLanguagePreference,
    t,
  } from '@/i18n/index.svelte'
  import MenuSelect from './ui/MenuSelect.svelte'
  import SettingsCard from './ui/SettingsCard.svelte'

  const options = $derived([
    { value: 'system', label: t('language.system') },
    ...LANGUAGES.map((language) => ({ value: language.value, label: language.label })),
  ])
</script>

<div class="stack">
  <SettingsCard title={t('language.title')} icon={Languages}>
    {#snippet actions()}
      <MenuSelect
        value={languagePreference()}
        {options}
        label={t('language.title')}
        onchange={(value) => setLanguagePreference(value as LanguagePreference)}
      />
    {/snippet}
  </SettingsCard>
</div>
