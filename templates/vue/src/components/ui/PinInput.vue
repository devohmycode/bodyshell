<script setup lang="ts">
// A code typed one character per cell: six cells by default, digits only by default, the focus
// moving on as each is filled. With `mask`, what is typed is hidden. It tells when every cell is
// filled.
// After the catalogue of SIGMA-UI (MIT).
import { PinInputInput, PinInputRoot } from 'reka-ui'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const props = withDefaults(
  defineProps<{
    label: string
    length?: number
    /** Accepts digits only. */
    numeric?: boolean
    /** Hides what is typed, like a password. */
    mask?: boolean
    disabled?: boolean
  }>(),
  {
    length: 6,
    numeric: true,
  },
)

const { t } = useI18n()

/** The characters typed so far, as one string. */
const model = defineModel<string>({ required: true })

const emit = defineEmits<{
  /** Every cell is filled. */
  complete: [value: string]
}>()

// The cells are the source while typing: one string cannot tell an empty cell
// in the middle from a shorter code.
const cells = ref<string[]>(model.value.split(''))

watch(model, (value) => {
  if (value !== cells.value.join('')) cells.value = value.split('')
})

// The primitive types its value by `type`; here it is always read as text.
const type = computed(() => (props.numeric ? 'number' : 'text') as 'text')

const asText = (value: readonly unknown[]) =>
  value.map((cell) => (cell === undefined || cell === null ? '' : String(cell)))

function onUpdate(value: readonly unknown[]) {
  cells.value = asText(value)
  model.value = cells.value.join('')
}
</script>

<template>
  <PinInputRoot
    class="pin"
    :model-value="cells"
    :type="type"
    :mask="mask"
    :disabled="disabled"
    otp
    placeholder="○"
    @update:model-value="onUpdate"
    @complete="emit('complete', asText($event).join(''))"
  >
    <PinInputInput
      v-for="index in length"
      :key="index"
      class="pin__cell"
      :index="index - 1"
      :inputmode="numeric ? 'numeric' : undefined"
      :aria-label="t('controls.pin.character', { label, index, length })"
    />
  </PinInputRoot>
</template>

<style scoped>
.pin {
  display: inline-flex;
  gap: 6px;
}

.pin__cell {
  width: 36px;
  height: 40px;
  padding: 0;
  border: 1px solid hsl(var(--field-line));
  border-radius: var(--radius);
  background: hsl(var(--input) / 70%);
  color: hsl(var(--fg));
  font-size: 1rem;
  font-variant-numeric: tabular-nums;
  text-align: center;
  transition: border-color 0.15s ease-out;
}

.pin__cell::placeholder {
  color: hsl(var(--muted) / 55%);
}

.pin__cell:focus-visible {
  border-color: hsl(var(--accent));
  outline: 2px solid hsl(var(--accent) / 35%);
  outline-offset: 1px;
}

.pin__cell:disabled {
  opacity: 0.5;
}
</style>
