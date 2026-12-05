<script lang="ts">
  // The Fields tab of the Components page: text fields, numbers, a searchable list, tags and a one-time code.
  import { Search } from '@lucide/svelte'
  import ComboBox from '@/components/ui/ComboBox.svelte'
  import NumberField from '@/components/ui/NumberField.svelte'
  import PinInput from '@/components/ui/PinInput.svelte'
  import TagsInput from '@/components/ui/TagsInput.svelte'
  import TextArea from '@/components/ui/TextArea.svelte'
  import TextField from '@/components/ui/TextField.svelte'
  import { notify } from '@/lib/toasts.svelte'
  import GallerySection from './GallerySection.svelte'

  let name = $state('Untitled project')
  let query = $state('')
  let email = $state('nom@')
  let notes = $state('A text area you stretch by its corner.')
  let copies = $state(2)
  let zoom = $state(1)
  let code = $state('')
  let tags = $state(['design', 'vue'])
  let language = $state<string | undefined>('en')

  const languages = [
    { value: 'de', label: 'German' },
    { value: 'en', label: 'English' },
    { value: 'es', label: 'Spanish' },
    { value: 'fr', label: 'French' },
    { value: 'it', label: 'Italian' },
    { value: 'ja', label: 'Japanese' },
    { value: 'nl', label: 'Dutch' },
    { value: 'pt', label: 'Portuguese' },
  ]
</script>

<div class="stack">
  <GallerySection title="Text fields" files="TextField · TextArea" layout="grid">
    <!-- @bodyshell-example text-field -->
    <TextField bind:value={name} label="Name" hint="Shown in the title bar." />
    <TextField bind:value={query} label="Search" type="search" placeholder="Search…">
      {#snippet leading()}
        <Search size={15} />
      {/snippet}
    </TextField>
    <TextField
      bind:value={email}
      label="Email address"
      type="email"
      error={email.includes('.') ? undefined : 'Incomplete address.'}
    />
    <!-- @bodyshell-example-end -->
    <!-- @bodyshell-example text-area -->
    <TextArea bind:value={notes} label="Notes" rows={3} maxlength={160} />
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title="Numbers" files="NumberField" layout="grid">
    <!-- @bodyshell-example number-field -->
    <NumberField bind:value={copies} label="Copies" min={1} max={99} />
    <NumberField
      bind:value={zoom}
      label="Zoom"
      min={0.25}
      max={4}
      step={0.25}
      formatOptions={{ style: 'percent' }}
      hint="The up and down arrows change the value."
    />
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title="Searching a list" files="ComboBox" layout="grid">
    <!-- @bodyshell-example combo-box -->
    <ComboBox bind:value={language} options={languages} label="Language" placeholder="Choose a language…" />
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title="Tags" files="TagsInput">
    <!-- @bodyshell-example tags-input -->
    <TagsInput
      bind:value={tags}
      label="Keywords"
      placeholder="Add…"
      hint="Enter or a comma adds the word; Backspace removes the last one."
    />
    <!-- @bodyshell-example-end -->
  </GallerySection>

  <GallerySection title="One-time code" files="PinInput">
    <div class="gallery-row">
      <!-- @bodyshell-example pin-input -->
      <PinInput bind:value={code} label="Verification code" oncomplete={value => notify(`Code entered: ${value}`, 'success')} />
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{code.length} of 6 digits. A pasted code fills every box.</p>
    </div>
  </GallerySection>
</div>
