<script lang="ts">
  // A labelled one-line text field, with an optional icon before the text, a hint and an error under it.
  import type { Snippet } from 'svelte'
  import './shared/field.css'

  interface Props {
    value: string
    label: string
    placeholder?: string
    hint?: string
    error?: string
    type?: 'text' | 'search' | 'email' | 'password' | 'url'
    disabled?: boolean
    /** Drawn in the box, before the text (an icon). */
    leading?: Snippet
  }

  let {
    value = $bindable(),
    label,
    placeholder,
    hint,
    error,
    type = 'text',
    disabled = false,
    leading,
  }: Props = $props()

  const id = $props.id()
</script>

<div class="field">
  <label class="field__label" for={id}>{label}</label>
  <div class={['field__box', error && 'field__box--invalid']}>
    {@render leading?.()}
    <input
      {id}
      bind:value
      class="field__input"
      {type}
      {placeholder}
      {disabled}
      aria-invalid={error ? true : undefined}
      aria-describedby={error || hint ? `${id}-note` : undefined}
    />
  </div>
  {#if error || hint}
    <p id="{id}-note" class={['field__note', error && 'field__note--error']}>{error || hint}</p>
  {/if}
</div>
