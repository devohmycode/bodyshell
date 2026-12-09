<script setup lang="ts">
// The references of a generation in named slots: the start and end frames, or a character, a style
// and a subject, as the mode proposes. A slot takes an image dropped from the desktop or dragged from
// a gallery, a file chosen, or one generated for it. It shows the image being sent, ready with its
// role, or refused with the reason: its type, its size, or a face where none is taken. The slots and
// their rules come from shared/references.ts.
import { ImageIcon, ImagePlus, RefreshCw, ShieldAlert, Sparkles, X } from '@lucide/vue'
import { nextTick, onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import AppSpinner from '@/components/ui/AppSpinner.vue'
import DropdownMenu from '@/components/ui/DropdownMenu.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import {
  assignRole,
  changeReference,
  inSlot,
  mediaTypeOf,
  putReference,
  type Reference,
  type ReferenceMode,
  REFERENCE_MODES,
  type ReferenceRefusal,
  type ReferenceRole,
  type ReferenceRules,
  type ReferenceSet,
  refusalOf,
  removeReference,
  slotsFor,
} from './shared/references'
import { formatBytes } from './shared/uploads'

/** An image the app gives a slot: one generated for it, or one dragged from a gallery. */
export interface ReferenceImage {
  url: string
  name: string
  type?: string
  size?: number
}

const props = withDefaults(
  defineProps<{
    /** The modes offered. */
    modes?: ReferenceMode[]
    /** The slots the model takes; the others are greyed. All of them when left out. */
    roles?: ReferenceRole[]
    /** The model's name, for the reason a slot is greyed. */
    model?: string
    rules?: ReferenceRules
    /** Sends a file where the app keeps it, and gives its address; without it, the page's own address of the file. */
    upload?: (file: File, role: ReferenceRole) => Promise<string>
    /** Says whether an image shows a face, for the slots that take none: a file dropped or chosen, or an image dragged from a gallery. */
    detectFace?: (image: ReferenceImage & { file?: File }) => Promise<boolean>
    /** Makes an image for a slot, such as with a generation; without it, no Generate button. */
    generate?: (role: ReferenceRole) => Promise<ReferenceImage>
  }>(),
  {
    modes: () => [...REFERENCE_MODES],
    roles: undefined,
    model: '',
    rules: () => ({}),
    upload: undefined,
    detectFace: undefined,
    generate: undefined,
  },
)

const references = defineModel<ReferenceSet>({ required: true })
const mode = defineModel<ReferenceMode>('mode', { required: true })

const { t } = useI18n()
const over = ref<ReferenceRole | null>(null)
const inputs = new Map<ReferenceRole, HTMLInputElement>()
// The page's own addresses of files are let go when the slots go.
const owned = new Set<string>()
onBeforeUnmount(() => owned.forEach((url) => URL.revokeObjectURL(url)))

let count = 0
const newId = () => `reference-${Date.now()}-${(count += 1)}`
// The answers of an upload or a generation come later: they change the set as it is then. The model
// only follows the parent at its next render, so a change made meanwhile builds on the one before.
let pending: ReferenceSet | null = null
function commit(update: (set: ReferenceSet) => ReferenceSet) {
  const next = update(pending ?? references.value)
  pending = next
  references.value = next
  void nextTick(() => {
    pending = null
  })
}

/** The media type a gallery sets on a drag to give a reference: `{ url, name, type }` in JSON. */
const DRAG_TYPE = 'application/x-generation-reference'
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp']

const isTaken = (role: ReferenceRole) => props.roles === undefined || props.roles.includes(role)
const otherRoles = (role: ReferenceRole) => slotsFor(mode.value).filter((other) => other !== role && isTaken(other))

// The formats taken, by their short names: "PNG, JPEG, WEBP"; a whole family stays as written, "image/*".
const accepted = () =>
  (props.rules.accept ?? IMAGE_TYPES)
    .map((type) =>
      type.endsWith('/*')
        ? type
        : type
            .replace(/^\w+\//, '')
            .replace(/^\./, '')
            .toUpperCase(),
    )
    .join(', ')

function reason(refusal: ReferenceRefusal): string {
  if (refusal === 'type') return t('generation.references.refusals.type', { accepted: accepted() })
  if (refusal === 'size')
    return t('generation.references.refusals.size', {
      max: props.rules.maxSize === undefined ? '' : formatBytes(props.rules.maxSize),
    })
  return t(`generation.references.refusals.${refusal}`)
}

async function addFile(file: File, role: ReferenceRole) {
  const id = newId()
  const url = URL.createObjectURL(file)
  owned.add(url)
  const base: Reference = {
    id,
    role,
    name: file.name,
    type: file.type,
    size: file.size,
    url,
    state: 'sending',
    origin: 'file',
  }
  const early = refusalOf(file, role, props.rules)
  if (early !== null) {
    commit((set) => putReference(set, { ...base, state: 'refused', refusal: early }))
    return
  }
  commit((set) => putReference(set, base))
  try {
    const face =
      props.detectFace === undefined
        ? undefined
        : await props.detectFace({ url, name: file.name, type: file.type, size: file.size, file })
    const late = refusalOf(file, role, props.rules, face)
    if (late !== null) {
      commit((set) => changeReference(set, id, { state: 'refused', refusal: late }))
      return
    }
    const kept = props.upload === undefined ? url : await props.upload(file, role)
    commit((set) => changeReference(set, id, { state: 'ready', url: kept }))
  } catch {
    commit((set) => changeReference(set, id, { state: 'refused', refusal: 'failed' }))
  }
}

async function addImage(image: ReferenceImage, role: ReferenceRole) {
  const id = newId()
  const type = image.type ?? mediaTypeOf(image.url)
  const facts = { name: image.name, type, size: image.size ?? 0 }
  const base: Reference = {
    id,
    role,
    name: image.name,
    type,
    size: facts.size,
    url: image.url,
    state: 'sending',
    origin: 'gallery',
  }
  const early = refusalOf(facts, role, props.rules)
  if (early !== null) {
    commit((set) => putReference(set, { ...base, state: 'refused', refusal: early }))
    return
  }
  commit((set) => putReference(set, base))
  try {
    const face = props.detectFace === undefined ? undefined : await props.detectFace({ ...image, type })
    const late = refusalOf(facts, role, props.rules, face)
    commit((set) => changeReference(set, id, late === null ? { state: 'ready' } : { state: 'refused', refusal: late }))
  } catch {
    commit((set) => changeReference(set, id, { state: 'refused', refusal: 'failed' }))
  }
}

async function generateFor(role: ReferenceRole) {
  if (props.generate === undefined) return
  const id = newId()
  commit((set) =>
    putReference(set, {
      id,
      role,
      name: t('generation.references.generate'),
      type: '',
      size: 0,
      url: '',
      state: 'sending',
      origin: 'generated',
    }),
  )
  try {
    const image = await props.generate(role)
    const type = image.type ?? mediaTypeOf(image.url)
    const refusal = refusalOf({ name: image.name, type, size: image.size ?? 0 }, role, props.rules)
    commit((set) =>
      changeReference(set, id, {
        name: image.name,
        type,
        url: image.url,
        size: image.size ?? 0,
        state: refusal === null ? 'ready' : 'refused',
        ...(refusal === null ? {} : { refusal }),
      }),
    )
  } catch {
    commit((set) => changeReference(set, id, { state: 'refused', refusal: 'failed' }))
  }
}

function remove(reference: Reference) {
  if (owned.delete(reference.url)) URL.revokeObjectURL(reference.url)
  commit((set) => removeReference(set, reference.id))
}

const carries = (event: DragEvent) => {
  const types = event.dataTransfer?.types ?? []
  return types.includes('Files') || types.includes(DRAG_TYPE) || types.includes('text/uri-list')
}

function onDragover(event: DragEvent, role: ReferenceRole) {
  if (!isTaken(role) || !carries(event)) return
  event.preventDefault()
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
  over.value = role
}

function onDrop(event: DragEvent, role: ReferenceRole) {
  if (!isTaken(role) || !carries(event) || event.dataTransfer === null) return
  event.preventDefault()
  over.value = null
  const data = event.dataTransfer
  const file = data.files[0]
  if (file !== undefined) {
    void addFile(file, role)
    return
  }
  const json = data.getData(DRAG_TYPE)
  if (json !== '') {
    try {
      const image = JSON.parse(json) as Partial<ReferenceImage>
      if (typeof image.url === 'string') {
        void addImage(
          {
            url: image.url,
            name: typeof image.name === 'string' ? image.name : image.url,
            ...(typeof image.type === 'string' ? { type: image.type } : {}),
          },
          role,
        )
      }
    } catch {
      // Not a reference: nothing to take.
    }
    return
  }
  const url = data
    .getData('text/uri-list')
    .split(/\r?\n/)
    .find((line) => line !== '' && !line.startsWith('#'))
  if (url !== undefined) void addImage({ url, name: url.split(/[/?#]/).filter(Boolean).pop() ?? url }, role)
}

function onChoose(event: Event, role: ReferenceRole) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file !== undefined) void addFile(file, role)
  input.value = ''
}

const keepInput = (role: ReferenceRole) => (element: unknown) => {
  if (element instanceof HTMLInputElement) inputs.set(role, element)
}
</script>

<template>
  <div class="references" role="group" :aria-label="t('generation.references.references')">
    <SegmentedControl
      v-if="modes.length > 1"
      v-model="mode"
      class="references__modes"
      :options="modes.map((item) => ({ value: item, label: t(`generation.references.modes.${item}`) }))"
      :label="t('generation.references.mode')"
    />
    <p v-if="slotsFor(mode).length === 0" class="references__hint">{{ t('generation.references.textHint') }}</p>
    <div v-else class="references__slots">
      <div
        v-for="role in slotsFor(mode)"
        :key="role"
        class="slot"
        :class="{
          'slot--over': over === role,
          'slot--ready': inSlot(references, role)?.state === 'ready',
          'slot--refused': inSlot(references, role)?.state === 'refused',
          'slot--off': !isTaken(role),
        }"
        role="group"
        :aria-label="t(`generation.references.roles.${role}`)"
        @dragenter="onDragover($event, role)"
        @dragover="onDragover($event, role)"
        @dragleave="over === role && (over = null)"
        @drop="onDrop($event, role)"
      >
        <span class="slot__head">
          {{ t(`generation.references.roles.${role}`) }}
          <span v-if="inSlot(references, role)?.state === 'ready'" class="slot__file">{{
            inSlot(references, role)?.name
          }}</span>
        </span>
        <div class="slot__frame" :class="{ 'slot__frame--wide': mode === 'images' }">
          <button
            v-if="!inSlot(references, role)"
            type="button"
            class="slot__choose"
            :disabled="!isTaken(role)"
            :aria-label="
              t('generation.references.choose', { role: t(`generation.references.roles.${role}`).toLocaleLowerCase() })
            "
            @click="inputs.get(role)?.click()"
          >
            <ImagePlus :size="20" aria-hidden="true" />
            <span>
              {{
                over === role
                  ? t('generation.references.release')
                  : isTaken(role)
                    ? t('generation.references.empty')
                    : t('generation.references.untaken', {
                        role: t(`generation.references.roles.${role}`).toLocaleLowerCase(),
                        model,
                      })
              }}
            </span>
          </button>
          <template v-else>
            <img
              v-if="inSlot(references, role)?.url"
              :src="inSlot(references, role)?.url"
              alt=""
              class="slot__image"
              :class="{ 'slot__image--dim': inSlot(references, role)?.state !== 'ready' }"
              @error="($event.target as HTMLImageElement).style.visibility = 'hidden'"
            />
            <span v-if="inSlot(references, role)?.state === 'sending'" class="slot__cover">
              <AppSpinner :label="t('generation.references.sending')" />
              {{ t('generation.references.sending') }}
            </span>
            <span
              v-if="inSlot(references, role)?.state === 'refused'"
              role="alert"
              class="slot__cover slot__cover--refused"
            >
              <ShieldAlert :size="16" aria-hidden="true" />
              {{ reason(inSlot(references, role)?.refusal ?? 'failed') }}
            </span>
          </template>
        </div>
        <div class="slot__actions">
          <AppButton
            v-if="!inSlot(references, role) && generate && isTaken(role)"
            variant="ghost"
            size="sm"
            @click="generateFor(role)"
          >
            <Sparkles :size="14" aria-hidden="true" />{{ t('generation.references.generate') }}
          </AppButton>
          <template v-if="inSlot(references, role) && inSlot(references, role)?.state !== 'sending'">
            <AppButton variant="ghost" size="sm" :disabled="!isTaken(role)" @click="inputs.get(role)?.click()">
              <RefreshCw :size="14" aria-hidden="true" />{{ t('generation.references.replace') }}
            </AppButton>
            <DropdownMenu
              v-if="inSlot(references, role)?.state === 'ready' && otherRoles(role).length > 0"
              :items="
                otherRoles(role).map((other) => ({ id: other, label: t(`generation.references.roles.${other}`) }))
              "
              align="start"
              @select="
                (other) => {
                  const item = inSlot(references, role)
                  if (item) commit((set) => assignRole(set, item.id, other as ReferenceRole))
                }
              "
            >
              <AppButton variant="ghost" size="sm">
                <ImageIcon :size="14" aria-hidden="true" />{{ t('generation.references.useAs') }}
              </AppButton>
            </DropdownMenu>
            <AppButton
              variant="ghost"
              size="icon"
              class="slot__remove"
              :aria-label="
                t('generation.references.remove', {
                  role: t(`generation.references.roles.${role}`).toLocaleLowerCase(),
                })
              "
              @click="remove(inSlot(references, role) as Reference)"
            >
              <X :size="14" />
            </AppButton>
          </template>
        </div>
        <input
          :ref="keepInput(role)"
          type="file"
          hidden
          tabindex="-1"
          :accept="(rules.accept ?? IMAGE_TYPES).join(',')"
          @change="onChoose($event, role)"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.references {
  display: grid;
  gap: 8px;
}

.references__modes {
  max-width: 100%;
  overflow-x: auto;
}

.references__modes :deep(*) {
  flex-shrink: 0;
  white-space: nowrap;
}

.references__hint {
  padding: 0 4px;
  margin: 0;
  color: hsl(var(--muted));
  font-size: 0.75rem;
}

.references__slots {
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(auto-fill, minmax(136px, 1fr));
}

.slot {
  display: grid;
  min-width: 0;
  padding: 6px;
  border: 1px dashed hsl(var(--line));
  border-radius: var(--radius);
  font-size: 0.75rem;
  gap: 6px;
}

.slot--over {
  border-color: hsl(var(--accent));
  background: hsl(var(--accent) / 6%);
}

.slot--ready {
  border-style: solid;
}

.slot--refused {
  border-color: hsl(var(--danger) / 60%);
  background: hsl(var(--danger) / 5%);
}

.slot--off {
  opacity: 0.5;
}

.slot__head {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: space-between;
  padding: 0 2px;
  font-weight: 600;
  gap: 4px;
}

.slot__file {
  overflow: hidden;
  color: hsl(var(--muted));
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.slot__frame {
  position: relative;
  display: grid;
  overflow: hidden;
  border-radius: var(--radius-sm);
  aspect-ratio: 1;
  background: hsl(var(--input));
  place-items: center;
}

.slot__frame--wide {
  aspect-ratio: 16 / 9;
}

.slot__choose {
  position: absolute;
  display: grid;
  padding: 8px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: hsl(var(--muted));
  cursor: pointer;
  font-size: 0.75rem;
  gap: 4px;
  inset: 0;
  place-content: center;
  place-items: center;
  text-align: center;
}

.slot__choose:hover {
  background: hsl(var(--muted) / 10%);
}

.slot__choose:focus-visible {
  box-shadow: 0 0 0 3px hsl(var(--accent) / 40%);
  outline: none;
}

.slot__choose:disabled {
  cursor: not-allowed;
}

.slot__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.slot__image--dim {
  opacity: 0.4;
}

.slot__cover {
  position: absolute;
  display: grid;
  padding: 8px;
  background: hsl(var(--bg) / 40%);
  color: hsl(var(--fg));
  gap: 4px;
  inset: 0;
  place-content: center;
  place-items: center;
  text-align: center;
}

.slot__cover--refused {
  background: hsl(var(--bg) / 75%);
}

.slot__cover--refused svg {
  color: hsl(var(--danger));
}

.slot__actions {
  display: flex;
  min-height: 24px;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

.slot :deep(.slot__remove) {
  width: 24px;
  height: 24px;
  margin-left: auto;
}
</style>
