<script setup lang="ts">
// The gallery's section for the rich text editor: the Markdown it gives is shown under it, and two
// buttons put a chip in from outside.
import { ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import RichTextEditor from '@/components/ui/RichTextEditor.vue'
import GallerySection from './GallerySection.vue'

const text = ref([
  '## Release notes',
  '',
  'Write in **bold**, in *italic* or as `code`, and add a [link](https://example.com).',
  '',
  '- A list starts with a dash',
  '- A chip is one thing in the line: [chip kind="tag" id="draft" label="Draft"]',
  '',
  '> Paste from a web page: the structure stays, the styles go.',
].join('\n'))
const editor = ref<InstanceType<typeof RichTextEditor> | null>(null)
</script>

<template>
  <div class="stack">
    <GallerySection title="Rich text" files="RichTextEditor">
      <!-- @bodyshell-example rich-text-editor -->
      <!-- The value is Markdown; a chip is put in from outside, through the editor's ref. -->
      <RichTextEditor ref="editor" v-model="text" placeholder="Write something…" />
      <div class="gallery-row">
        <AppButton @click="editor?.insertChip({ kind: 'tag', id: 'urgent', label: 'Urgent' })">
          Insert a tag
        </AppButton>
        <AppButton @click="editor?.insertChip({ kind: 'mention', id: 'ada', label: '@Ada Martin' })">
          Insert a mention
        </AppButton>
      </div>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">The Markdown it gives</p>
      <pre class="editor__markdown">{{ text }}</pre>
    </GallerySection>
  </div>
</template>

<style scoped>
.editor__markdown {
  margin: 0;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: hsl(var(--fg) / 6%);
  font-family: var(--font-mono);
  font-size: 0.76rem;
  overflow-x: auto;
  white-space: pre-wrap;
}
</style>
