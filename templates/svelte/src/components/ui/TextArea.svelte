<script lang="ts">
  // A labelled text field over several lines, stretched by its corner, with a hint or an error under it and,
  // given `maxlength`, a count of the characters typed.
  import './shared/field.css'

  interface Props {
    value: string
    label: string
    placeholder?: string
    hint?: string
    error?: string
    rows?: number
    /** Shows a count of the characters typed, out of this many. */
    maxlength?: number
    disabled?: boolean
  }

  let {
    value = $bindable(),
    label,
    placeholder,
    hint,
    error,
    rows = 4,
    maxlength,
    disabled = false,
  }: Props = $props()

  const id = $props.id()
</script>

<div class="field">
  <label class="field__label" for={id}>{label}</label>
  <div class={['field__box', 'textarea', error && 'field__box--invalid']}>
    <textarea
      {id}
      bind:value
      class="field__input textarea__input"
      {rows}
      {maxlength}
      {placeholder}
      {disabled}
      aria-invalid={error ? true : undefined}
      aria-describedby={error || hint ? `${id}-note` : undefined}
    ></textarea>
  </div>
  {#if error || hint || maxlength !== undefined}
    <div class="textarea__foot">
      {#if error || hint}
        <p id="{id}-note" class={['field__note', error && 'field__note--error']}>{error || hint}</p>
      {/if}
      {#if maxlength !== undefined}
        <span class="field__note textarea__count">{value.length} / {maxlength}</span>
      {/if}
    </div>
  {/if}
</div>

<style>
  .textarea {
    height: auto;
    align-items: stretch;
    padding: 8px 10px;
  }

  .textarea__input {
    min-height: 2.6em;
    line-height: 1.5;
    resize: vertical;
  }

  .textarea__foot {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }

  .textarea__count {
    flex: 0 0 auto;
    margin-left: auto;
    font-variant-numeric: tabular-nums;
  }
</style>
