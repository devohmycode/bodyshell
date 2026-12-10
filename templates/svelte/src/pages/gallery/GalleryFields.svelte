<script lang="ts">
  // The Fields tab of the Components page: text fields, numbers, a searchable list, tags and a one-time code.
  import { Search } from '@lucide/svelte'
  import ComboBox from '@/components/ui/ComboBox.svelte'
  import NumberField from '@/components/ui/NumberField.svelte'
  import PinInput from '@/components/ui/PinInput.svelte'
  import TagsInput from '@/components/ui/TagsInput.svelte'
  import TextArea from '@/components/ui/TextArea.svelte'
  import TextField from '@/components/ui/TextField.svelte'
  import { t } from '@/i18n/index.svelte'
  import { notify } from '@/lib/toasts.svelte'
  import GallerySection from './GallerySection.svelte'

  // The fields start with sample values in the language of the moment; after that, they are what was typed.
  let name = $state(t('gallery.fields.text.nameValue'))
  let query = $state('')
  let email = $state(t('gallery.fields.text.emailValue'))
  let notes = $state(t('gallery.fields.text.notesValue'))
  let copies = $state(2)
  let zoom = $state(1)
  let code = $state('')
  let tags = $state([t('gallery.fields.tags.values.design'), t('gallery.fields.tags.values.vue')])
  let language = $state<string | undefined>('en')

  const LANGUAGES = ['de', 'en', 'es', 'fr', 'it', 'ja', 'nl', 'pt'] as const
  const languages = $derived(
    LANGUAGES.map((value) => ({ value, label: t(`gallery.languages.${value}`) })),
  )

  /** The boxes of the one-time code. */
  const CODE_LENGTH = 6
</script>

<div class="stack">
  <GallerySection
    title={t('gallery.fields.sections.text')}
    files="TextField · TextArea"
    layout="grid"
  >
    <!-- @bodyshell-example text-field -->
    <TextField
      bind:value={name}
      label={t('gallery.fields.text.name')}
      hint={t('gallery.fields.text.nameHint')}
    />
    <TextField
      bind:value={query}
      label={t('gallery.fields.text.search')}
      type="search"
      placeholder={t('gallery.fields.text.searchPlaceholder')}
    >
      {#snippet leading()}
        <Search size={15} />
      {/snippet}
    </TextField>
    <TextField
      bind:value={email}
      label={t('gallery.fields.text.email')}
      type="email"
      error={email.includes('.') ? undefined : t('gallery.fields.text.emailError')}
    />
    <!-- @bodyshell-example-end -->
    <!-- @bodyshell-example text-area -->
    <TextArea bind:value={notes} label={t('gallery.fields.text.notes')} rows={3} maxlength={160} />
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title={t('gallery.fields.sections.numbers')} files="NumberField" layout="grid">
    <!-- @bodyshell-example number-field -->
    <NumberField bind:value={copies} label={t('gallery.fields.numbers.copies')} min={1} max={99} />
    <NumberField
      bind:value={zoom}
      label={t('gallery.fields.numbers.zoom')}
      min={0.25}
      max={4}
      step={0.25}
      formatOptions={{ style: 'percent' }}
      hint={t('gallery.fields.numbers.zoomHint')}
    />
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title={t('gallery.fields.sections.combo')} files="ComboBox" layout="grid">
    <!-- @bodyshell-example combo-box -->
    <ComboBox
      bind:value={language}
      options={languages}
      label={t('gallery.fields.combo.language')}
      placeholder={t('gallery.fields.combo.placeholder')}
    />
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title={t('gallery.fields.sections.tags')} files="TagsInput">
    <!-- @bodyshell-example tags-input -->
    <TagsInput
      bind:value={tags}
      label={t('gallery.fields.tags.label')}
      placeholder={t('gallery.fields.tags.placeholder')}
      hint={t('gallery.fields.tags.hint')}
    />
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title={t('gallery.fields.sections.code')} files="PinInput">
    <div class="gallery-row">
      <!-- @bodyshell-example pin-input -->
      <PinInput
        bind:value={code}
        label={t('gallery.fields.code.label')}
        oncomplete={(value) => notify(t('gallery.fields.code.entered', { code: value }), 'success')}
      />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">
        {t('gallery.fields.code.progress', { n: code.length, length: CODE_LENGTH })}
      </p>
    </div>
  </GallerySection>
</div>
