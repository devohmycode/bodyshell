<script setup lang="ts">
// A rich text editor on Tiptap (MIT), which takes and gives Markdown. Its toolbar and the usual
// shortcuts set bold, italic, headings, lists, quotes, code and links; typing Markdown ("# ", "- ",
// "**bold**") does the same. Pasted text keeps its structure and loses its styles. A chip, such as a
// tag or a mention, is one thing in the line: one Backspace removes it. `v-model` holds the Markdown.
import {
  Bold,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link,
  List,
  ListOrdered,
  Redo2,
  SquareCode,
  Strikethrough,
  TextQuote,
  Undo2,
} from '@lucide/vue'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import { ToolbarButton, ToolbarRoot, ToolbarSeparator } from 'reka-ui'
import { type Component, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import AppPopover from '@/components/ui/AppPopover.vue'
import TextField from '@/components/ui/TextField.vue'
import {
  type ChipData,
  type RichTextAction,
  richTextExtensions,
  type RichTextState,
  richTextState,
  runRichTextAction,
  setRichTextLink,
} from './shared/rich-text'

const props = withDefaults(defineProps<{
  placeholder?: string
  disabled?: boolean
}>(), {
  disabled: false,
})

/** The text, in Markdown. */
const markdown = defineModel<string>({ required: true })

interface Tool {
  action: RichTextAction
  icon: Component
  /** Shown as pressed where the cursor is in such text. */
  pressed?: (state: RichTextState) => boolean
  disabled?: (state: RichTextState) => boolean
}

const TOOLS: Tool[][] = [
  [
    { action: 'bold', icon: Bold, pressed: (state) => state.bold },
    { action: 'italic', icon: Italic, pressed: (state) => state.italic },
    { action: 'strike', icon: Strikethrough, pressed: (state) => state.strike },
    { action: 'code', icon: Code, pressed: (state) => state.code },
  ],
  [
    { action: 'heading1', icon: Heading1, pressed: (state) => state.heading === 1 },
    { action: 'heading2', icon: Heading2, pressed: (state) => state.heading === 2 },
    { action: 'heading3', icon: Heading3, pressed: (state) => state.heading === 3 },
  ],
  [
    { action: 'bulletList', icon: List, pressed: (state) => state.bulletList },
    { action: 'orderedList', icon: ListOrdered, pressed: (state) => state.orderedList },
    { action: 'blockquote', icon: TextQuote, pressed: (state) => state.blockquote },
    { action: 'codeBlock', icon: SquareCode, pressed: (state) => state.codeBlock },
  ],
]

const HISTORY: Tool[] = [
  { action: 'undo', icon: Undo2, disabled: (state) => !state.canUndo },
  { action: 'redo', icon: Redo2, disabled: (state) => !state.canRedo },
]

const { t } = useI18n()
/** What the toolbar shows of the text under the cursor; null until the editor is made. */
const state = shallowRef<RichTextState | null>(null)
const linking = ref(false)
const address = ref('')
// The Markdown last given out: a value that differs from it comes from outside.
let given = markdown.value

const editor = useEditor({
  extensions: richTextExtensions(props.placeholder),
  content: markdown.value,
  contentType: 'markdown',
  editable: !props.disabled,
  editorProps: { attributes: { 'role': 'textbox', 'aria-multiline': 'true', 'aria-label': t('editor.content') } },
  onCreate: ({ editor: made }) => {
    state.value = richTextState(made)
  },
  onTransaction: ({ editor: changed }) => {
    state.value = richTextState(changed)
  },
  onUpdate: ({ editor: changed }) => {
    // An empty last line, which the editor keeps to type in, is not part of the text.
    given = changed.getMarkdown().replace(/\s+$/, '')
    markdown.value = given
  },
})

watch(markdown, (value) => {
  if (value === given) return
  given = value
  editor.value?.commands.setContent(value, { contentType: 'markdown', emitUpdate: false })
})

watch(() => props.disabled, (off) => {
  editor.value?.setEditable(!off, false)
})

const isPressed = (tool: Tool) => (state.value === null ? false : tool.pressed?.(state.value) ?? false)
const isOff = (tool: Tool) => props.disabled || state.value === null || (tool.disabled?.(state.value) ?? false)

function run(action: RichTextAction) {
  if (editor.value) runRichTextAction(editor.value, action)
}

function openLink(open: boolean) {
  linking.value = open
  if (open) address.value = state.value?.link ?? ''
}

function applyLink(href: string) {
  if (editor.value) setRichTextLink(editor.value, href)
  linking.value = false
}

// Closed, the window of the link gives the focus back to the text, not to its button.
function backToText(event: Event) {
  event.preventDefault()
  editor.value?.commands.focus()
}

/** Puts a chip where the cursor is: a tag, a mention, or one of the application's own. */
function insertChip(chip: ChipData) {
  editor.value?.chain().focus().insertChip(chip).run()
}

function focus() {
  editor.value?.commands.focus()
}

defineExpose({ insertChip, focus })
</script>

<template>
  <div class="rich-text" :class="{ 'rich-text--disabled': disabled }">
    <ToolbarRoot class="rich-text__toolbar" :aria-label="t('editor.toolbar')">
      <template v-for="(group, at) in TOOLS" :key="at">
        <ToolbarButton
          v-for="tool in group"
          :key="tool.action"
          as-child
          :disabled="isOff(tool)"
        >
          <AppButton
            variant="ghost"
            size="icon"
            class="rich-text__tool"
            :class="{ 'rich-text__tool--on': isPressed(tool) }"
            :aria-label="t(`editor.${tool.action}`)"
            :aria-pressed="isPressed(tool)"
            :title="t(`editor.${tool.action}`)"
            @mousedown.prevent
            @click="run(tool.action)"
          >
            <component :is="tool.icon" :size="16" />
          </AppButton>
        </ToolbarButton>
        <ToolbarSeparator class="rich-text__separator" />
      </template>
      <AppPopover :open="linking" align="start" @update:open="openLink" @close-auto-focus="backToText">
        <ToolbarButton as-child :disabled="disabled">
          <AppButton
            variant="ghost"
            size="icon"
            class="rich-text__tool"
            :class="{ 'rich-text__tool--on': state?.link }"
            :aria-label="t('editor.link')"
            :aria-pressed="state?.link !== null && state?.link !== undefined"
            :title="t('editor.link')"
          >
            <Link :size="16" />
          </AppButton>
        </ToolbarButton>
        <template #content>
          <form class="rich-text__link" @submit.prevent="applyLink(address)">
            <TextField v-model="address" :label="t('editor.linkUrl')" placeholder="https://" />
            <div class="rich-text__link-actions">
              <AppButton v-if="state?.link" variant="ghost" size="sm" @click="applyLink('')">
                {{ t('editor.linkRemove') }}
              </AppButton>
              <AppButton variant="primary" size="sm" type="submit">
                {{ t('editor.linkApply') }}
              </AppButton>
            </div>
          </form>
        </template>
      </AppPopover>
      <span class="rich-text__history">
        <ToolbarButton v-for="tool in HISTORY" :key="tool.action" as-child :disabled="isOff(tool)">
          <AppButton
            variant="ghost"
            size="icon"
            class="rich-text__tool"
            :aria-label="t(`editor.${tool.action}`)"
            :title="t(`editor.${tool.action}`)"
            @mousedown.prevent
            @click="run(tool.action)"
          >
            <component :is="tool.icon" :size="16" />
          </AppButton>
        </ToolbarButton>
      </span>
    </ToolbarRoot>
    <EditorContent :editor="editor" class="rich-text__content" />
  </div>
</template>

<style scoped>
.rich-text {
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius);
  background: hsl(var(--input) / 70%);
  transition: border-color 0.15s ease-out;
}

.rich-text:focus-within {
  border-color: hsl(var(--accent));
  outline: 2px solid hsl(var(--accent) / 35%);
  outline-offset: 1px;
}

.rich-text--disabled {
  opacity: 0.6;
}

.rich-text__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  padding: 4px;
  border-bottom: 1px solid hsl(var(--line));
  gap: 2px;
}

.rich-text__tool {
  width: 28px;
  height: 28px;
  color: hsl(var(--muted));
}

.rich-text__tool--on {
  background: hsl(var(--fg) / 10%);
  color: hsl(var(--fg));
}

.rich-text__separator {
  width: 1px;
  height: 18px;
  margin: 0 4px;
  background: hsl(var(--line));
}

.rich-text__history {
  display: inline-flex;
  margin-left: auto;
  gap: 2px;
}

.rich-text__link {
  display: grid;
  width: 260px;
  gap: 10px;
}

.rich-text__link-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}

/* The text as it is drawn: Tiptap gives the structure, these rules its look. */
.rich-text__content :deep(.ProseMirror) {
  min-height: 112px;
  padding: 8px 12px;
  font-size: 0.88rem;
  line-height: 1.55;
  outline: none;
}

.rich-text__content :deep(:is(p, h1, h2, h3, ul, ol, blockquote, pre)) {
  margin: 0;
}

.rich-text__content :deep(.ProseMirror > * + *) {
  margin-top: 8px;
}

.rich-text__content :deep(li > * + *) {
  margin-top: 4px;
}

.rich-text__content :deep(h1) {
  font-size: 1.25rem;
  font-weight: 600;
}

.rich-text__content :deep(h2) {
  font-size: 1.1rem;
  font-weight: 600;
}

.rich-text__content :deep(h3) {
  font-size: 1rem;
  font-weight: 600;
}

.rich-text__content :deep(:is(ul, ol)) {
  padding-left: 20px;
}

.rich-text__content :deep(ul) {
  list-style: disc;
}

.rich-text__content :deep(ol) {
  list-style: decimal;
}

.rich-text__content :deep(blockquote) {
  padding-left: 12px;
  border-left: 2px solid hsl(var(--line));
  color: hsl(var(--muted));
}

.rich-text__content :deep(code) {
  padding: 1px 4px;
  border-radius: 4px;
  background: hsl(var(--fg) / 8%);
  font-family: var(--font-mono);
  font-size: 0.85em;
}

.rich-text__content :deep(pre) {
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: hsl(var(--fg) / 8%);
  overflow-x: auto;
}

.rich-text__content :deep(pre code) {
  padding: 0;
  background: transparent;
}

.rich-text__content :deep(a) {
  color: hsl(var(--accent));
  text-decoration: underline;
  text-underline-offset: 2px;
}

.rich-text__content :deep([data-chip]) {
  padding: 1px 6px;
  border-radius: var(--radius-sm);
  background: hsl(var(--accent) / 16%);
  color: hsl(var(--accent));
  font-size: 0.85em;
  font-weight: 500;
}

.rich-text__content :deep([data-chip].ProseMirror-selectednode) {
  outline: 2px solid hsl(var(--accent) / 60%);
}

.rich-text__content :deep(.is-editor-empty:first-child::before) {
  height: 0;
  color: hsl(var(--muted));
  content: attr(data-placeholder);
  float: left;
  pointer-events: none;
}
</style>
