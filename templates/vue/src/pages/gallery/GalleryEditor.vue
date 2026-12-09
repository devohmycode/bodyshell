<script setup lang="ts">
// The gallery's section for the rich text editor: the Markdown it gives is shown under it, and two
// buttons put a chip in from outside.
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import RichTextEditor from '@/components/ui/RichTextEditor.vue'
import GallerySection from './GallerySection.vue'

const { t } = useI18n()
const text = ref(
  [
    `## ${t('gallery.editor.sample.title')}`,
    '',
    t('gallery.editor.sample.formats'),
    '',
    `- ${t('gallery.editor.sample.list')}`,
    `- ${t('gallery.editor.sample.chip')}`,
    '',
    `> ${t('gallery.editor.sample.paste')}`,
  ].join('\n'),
)
const editor = ref<InstanceType<typeof RichTextEditor> | null>(null)
</script>

<template>
  <div class="stack">
    <GallerySection :title="t('gallery.editor.section')" files="RichTextEditor">
      <!-- @bodyshell-example rich-text-editor -->
      <!-- The value is Markdown; a chip is put in from outside, through the editor's ref. -->
      <RichTextEditor ref="editor" v-model="text" :placeholder="t('gallery.editor.placeholder')" />
      <div class="gallery-row">
        <AppButton @click="editor?.insertChip({ kind: 'tag', id: 'urgent', label: t('gallery.editor.tag') })">
          {{ t('gallery.editor.insertTag') }}
        </AppButton>
        <AppButton @click="editor?.insertChip({ kind: 'mention', id: 'ada', label: t('gallery.editor.mention') })">
          {{ t('gallery.editor.insertMention') }}
        </AppButton>
      </div>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.editor.markdown') }}</p>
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
