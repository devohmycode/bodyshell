<script lang="ts">
  // The background manager: picks a built-in background or imports a picture or a video, for the veil or for
  // the home page's banner (whichever opened it).
  import { ImagePlus } from '@lucide/svelte'
  import { BUILTIN_MEDIA, builtinMediaUrl } from '@/appearance/catalog'
  import type { BuiltinMediaId, MediaKind } from '@/appearance/types'
  import { t } from '@/i18n/index.svelte'
  import { appearance } from '@/stores/appearance.svelte'
  import AppDialog from './ui/AppDialog.svelte'

  const thumbs = BUILTIN_MEDIA.map((item) => ({
    ...item,
    url: builtinMediaUrl(item.id, 320, 180),
  }))

  function chooseBuiltin(item: { id: BuiltinMediaId; name: string; kind: MediaKind }) {
    appearance.applyMedia({
      source: 'builtin',
      id: item.id,
      name: item.name,
      kind: item.kind,
    })
  }

  function onFile(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0]
    if (file) void appearance.importFile(file)
  }
</script>

<AppDialog
  bind:open={
    () => appearance.mediaDialog !== null,
    (open) => {
      if (!open) appearance.closeMediaDialog()
    }
  }
  title={t('media.manager')}
  description={appearance.mediaDialog === 'banner'
    ? t('media.feedsBanner')
    : t('media.feedsOverlay')}
  width="640px"
>
  <div class="media__grid">
    {#each thumbs as item (item.id)}
      <button type="button" class="media__thumb" onclick={() => chooseBuiltin(item)}>
        <img src={item.url} alt="" />
        <span>{t(`media.names.${item.id}`)}</span>
      </button>
    {/each}
  </div>
  <label class="outline-button media__import">
    <ImagePlus size={16} />
    {t('media.import')}
    <input type="file" accept="image/*,video/*" onchange={onFile} />
  </label>
  {#if appearance.mediaError}
    <p class="media__error">{t(appearance.mediaError)}</p>
  {/if}
</AppDialog>

<style>
  .media__grid {
    display: grid;
    gap: 10px;
    grid-template-columns: repeat(auto-fill, minmax(132px, 1fr));
  }

  .media__thumb {
    overflow: hidden;
    padding: 0;
    border: 1px solid hsl(var(--line));
    border-radius: 8px;
    background: transparent;
    text-align: left;
  }

  .media__thumb img {
    display: block;
    width: 100%;
    height: 78px;
    object-fit: cover;
  }

  .media__thumb span {
    display: block;
    padding: 7px 8px;
    font-size: 0.8rem;
  }

  .media__import {
    position: relative;
    width: fit-content;
    margin-top: 16px;
  }

  .media__import:focus-within {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  .media__import input {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }

  .media__error {
    margin: 10px 0 0;
    color: hsl(var(--danger));
    font-size: 0.86rem;
  }
</style>
