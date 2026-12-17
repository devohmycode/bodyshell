<script lang="ts">
  // The appearance settings: theme, accent colour, font, banner, the frosted veil and the style filters.
  import {
    Check,
    Image,
    Palette,
    RotateCcw,
    SlidersHorizontal,
    Sparkles,
    SunMoon,
    Type,
  } from '@lucide/svelte'
  import { ACCENTS, BLEND_GROUPS, CUSTOM_SWATCH, FONT_CHOICES, TINTS } from '@/appearance/catalog'
  import { PAGE_IDS } from '@/appearance/defaults'
  import type { BlendMode, ThemeMode } from '@/appearance/types'
  import { formatNumber, formatPercent, t } from '@/i18n/index.svelte'
  import { href } from '@/router.svelte'
  import { appearance } from '@/stores/appearance.svelte'
  import MenuSelect from './ui/MenuSelect.svelte'
  import SettingsCard from './ui/SettingsCard.svelte'
  import SliderControl from './ui/SliderControl.svelte'
  import SwitchControl from './ui/SwitchControl.svelte'

  import { defaults, openCommands } from '@/interactions'
  let shown = $state(true)
  function resetInteractions() {
    appearance.state.interactions = { ...defaults }
  }
  const look = appearance.state
  const overlay = $derived(look.overlays[appearance.overlayKey])

  const themeOptions = $derived(
    (['dark', 'light', 'system'] as const).map((value) => ({
      value,
      label: t(`appearance.themes.${value}`),
    })),
  )

  // The curated choices first, then the fonts read from the device, and the saved font if it is in neither.
  const fontOptions = $derived.by(() => {
    const options = FONT_CHOICES.map((family) => ({
      value: family,
      label: family || t('appearance.systemFont'),
    }))
    for (const family of [...appearance.installedFonts, look.uiFont]) {
      if (!options.some((option) => option.value === family))
        options.push({ value: family, label: family })
    }
    return options
  })

  const blendGroups = $derived(
    BLEND_GROUPS.map((group) => group.map((value) => ({ value, label: t(`blend.${value}`) }))),
  )

  const percent = (value: number) => formatPercent(value / 100)
</script>

<div class="stack">
  <SettingsCard title={t('interactions.title')} icon={SlidersHorizontal}>
    <section data-interactions aria-label={t('interactions.title')}>
      <label>
        {t('interactions.density')}
        <select bind:value={look.interactions.density}>
          <option value="standard">{t('interactions.standard')}</option>
          <option value="compact">{t('interactions.compact')}</option>
          <option value="roomy">{t('interactions.roomy')}</option>
        </select>
      </label>
      <label>
        {t('interactions.corners')}
        <select bind:value={look.interactions.corners}>
          <option value="theme">{t('interactions.theme')}</option>
          <option value="square">{t('interactions.square')}</option>
          <option value="round">{t('interactions.round')}</option>
        </select>
      </label>
      <label>
        {t('interactions.motion')}
        <select bind:value={look.interactions.motion}>
          <option value="full">{t('interactions.full')}</option>
          <option value="reduced">{t('interactions.reduced')}</option>
          <option value="off">{t('interactions.off')}</option>
        </select>
      </label>
      <label>
        {t('interactions.surface')}
        <select bind:value={look.interactions.surface}>
          <option value="auto">{t('interactions.auto')}</option>
          <option value="opaque">{t('interactions.opaque')}</option>
          <option value="tinted">{t('interactions.tinted')}</option>
          <option value="glass">{t('interactions.glass')}</option>
        </select>
      </label>
      <div class="interaction-preview" data-shown={String(shown)}>
        <div><span>{t('interactions.sample')}</span></div>
      </div>
      <div class="interaction-tools">
        <button type="button" onclick={() => (shown = !shown)}>{t('interactions.preview')}</button>
        <button type="button" onclick={() => openCommands()} aria-keyshortcuts="Control+k Meta+k"
          >{t('interactions.commands')}</button
        >
        <button type="button" onclick={() => resetInteractions()}>{t('interactions.reset')}</button>
      </div>
    </section>
  </SettingsCard>
  <SettingsCard title={t('appearance.theme')} icon={SunMoon}>
    {#snippet actions()}
      <MenuSelect
        value={look.theme}
        options={themeOptions}
        label={t('appearance.theme')}
        onchange={(value) => (look.theme = value as ThemeMode)}
      />
    {/snippet}
  </SettingsCard>

  <SettingsCard title={t('appearance.accent')} icon={Palette}>
    {#snippet actions()}
      <div class="swatches">
        {#each ACCENTS as accent (accent)}
          <button
            type="button"
            class="swatch"
            style:background={accent}
            aria-label={accent}
            aria-pressed={look.accent === accent}
            onclick={() => (look.accent = accent)}
          >
            {#if look.accent === accent}<Check size={13} />{/if}
          </button>
        {/each}
        <label class="swatch swatch--custom" style:background={CUSTOM_SWATCH}>
          <input bind:value={look.accent} type="color" aria-label={t('appearance.customAccent')} />
        </label>
      </div>
    {/snippet}
  </SettingsCard>

  <SettingsCard title={t('appearance.font')} icon={Type} nested={appearance.canListFonts}>
    {#snippet actions()}
      <MenuSelect
        value={look.uiFont}
        options={fontOptions}
        label={t('appearance.font')}
        onchange={(value) => (look.uiFont = value)}
      />
    {/snippet}
    <div class="setting-row">
      <span class="setting-row__label">
        {appearance.fontError
          ? t(appearance.fontError)
          : appearance.installedFonts.length
            ? t('appearance.fontsListed', { n: appearance.installedFonts.length })
            : t('appearance.fontsHint')}
      </span>
      <button class="outline-button" type="button" onclick={() => appearance.loadInstalledFonts()}>
        {t('appearance.listFonts')}
      </button>
    </div>
  </SettingsCard>

  <SettingsCard title={t('appearance.banner')} icon={Image}>
    {#snippet actions()}
      <a class="outline-button" href={href('home')}>{t('appearance.viewHome')}</a>
      <SwitchControl bind:checked={look.showBanner} label={t('appearance.showBanner')} />
    {/snippet}
  </SettingsCard>

  <SettingsCard title={t('appearance.effects')} icon={Sparkles} nested={look.effectsEnabled}>
    {#snippet actions()}
      {#if look.effectsEnabled}
        <button
          class="icon-button"
          type="button"
          aria-label={t('appearance.resetEffects')}
          onclick={appearance.resetEffects}
        >
          <RotateCcw size={15} />
        </button>
      {/if}
      <SwitchControl bind:checked={look.effectsEnabled} label={t('appearance.enableEffects')} />
    {/snippet}

    <div class="setting-row">
      <span class="setting-row__label">{t('appearance.sameSettings')}</span>
      <SwitchControl bind:checked={look.sameSettings} label={t('appearance.sameSettingsShort')} />
    </div>
    <div class="setting-row">
      <span class="setting-row__label">{t('appearance.pauseOverlay')}</span>
      <SwitchControl
        bind:checked={look.pauseOverlayVideo}
        label={t('appearance.pauseOverlayShort')}
      />
    </div>
    <div class="setting-row">
      <span class="setting-row__label">{t('appearance.pauseBanner')}</span>
      <SwitchControl
        bind:checked={look.pauseBannerVideo}
        label={t('appearance.pauseBannerShort')}
      />
    </div>

    {#if !look.sameSettings}
      <div class="page-tabs" role="tablist" aria-label={t('appearance.pageToCustomize')}>
        {#each PAGE_IDS as page (page)}
          <button
            type="button"
            role="tab"
            aria-selected={look.page === page}
            onclick={() => appearance.setPage(page)}
          >
            {t(`pages.${page}`)}
          </button>
        {/each}
      </div>
    {/if}

    <div class="setting-row">
      <span class="setting-row__label"
        >{t('appearance.withValue', {
          label: t('appearance.overlayBlur'),
          value: `${overlay.blur} px`,
        })}</span
      >
      <SliderControl
        bind:value={overlay.blur}
        min={0}
        max={128}
        step={1}
        label={t('appearance.overlayBlur')}
      />
    </div>
    <div class="setting-row">
      <span class="setting-row__label"
        >{t('appearance.withValue', {
          label: t('appearance.overlayOpacity'),
          value: percent(overlay.opacity),
        })}</span
      >
      <SliderControl
        bind:value={overlay.opacity}
        min={0}
        max={50}
        step={1}
        label={t('appearance.overlayOpacity')}
      />
    </div>
    <div class="setting-row">
      <span class="setting-row__label"
        >{t('appearance.withValue', {
          label: t('appearance.mediaContrast'),
          value: percent(overlay.contrast),
        })}</span
      >
      <SliderControl
        bind:value={overlay.contrast}
        min={50}
        max={200}
        step={1}
        label={t('appearance.mediaContrast')}
      />
    </div>
    <div class="setting-row">
      <span class="setting-row__label"
        >{t('appearance.withValue', {
          label: t('appearance.mediaBrightness'),
          value: percent(overlay.brightness),
        })}</span
      >
      <SliderControl
        bind:value={overlay.brightness}
        min={50}
        max={200}
        step={1}
        label={t('appearance.mediaBrightness')}
      />
    </div>
    <div class="setting-row">
      <span class="setting-row__label"
        >{t('appearance.withValue', {
          label: t('appearance.overlayNoise'),
          value: percent(overlay.noise),
        })}</span
      >
      <SliderControl
        bind:value={overlay.noise}
        min={0}
        max={20}
        step={1}
        label={t('appearance.overlayNoise')}
      />
    </div>
    <div class="setting-row">
      <span class="setting-row__label"
        >{t('appearance.withValue', {
          label: t('appearance.noiseScale'),
          value: formatNumber(overlay.noiseScale),
        })}</span
      >
      <SliderControl
        bind:value={overlay.noiseScale}
        min={0.2}
        max={1}
        step={0.1}
        label={t('appearance.noiseScale')}
      />
    </div>
    <div class="setting-row">
      <span class="setting-row__label">{t('appearance.overlayBackground')}</span>
      <div class="card__actions">
        <button
          class="outline-button"
          type="button"
          onclick={() => appearance.openMediaDialog('overlay')}
        >
          <Image size={15} />
          {t('media.manager')}
        </button>
        <button
          class="icon-button"
          type="button"
          aria-label={t('appearance.nextBackground')}
          onclick={() => appearance.cycleBuiltin('overlay')}
        >
          <RotateCcw size={15} />
        </button>
      </div>
    </div>
    <div class="setting-row">
      <span class="setting-row__label">{t('appearance.blendMode')}</span>
      <MenuSelect
        value={overlay.blend}
        groups={blendGroups}
        label={t('appearance.blendMode')}
        onpreview={(value) => (appearance.blendPreview = value as BlendMode)}
        onclose={() => (appearance.blendPreview = null)}
        onchange={(value) => (overlay.blend = value as BlendMode)}
      />
    </div>

    {#if overlay.blend !== 'normal'}
      <div class="setting-row">
        <span class="setting-row__label">{t('appearance.blendTarget')}</span>
        <div class="page-tabs page-tabs--compact">
          <button
            type="button"
            aria-pressed={overlay.blendTarget === 'ui'}
            onclick={() => (overlay.blendTarget = 'ui')}
          >
            {t('appearance.blendInterface')}
          </button>
          <button
            type="button"
            aria-pressed={overlay.blendTarget === 'fill'}
            onclick={() => (overlay.blendTarget = 'fill')}
          >
            {t('appearance.blendBackground')}
          </button>
        </div>
      </div>
      {#if overlay.blendTarget === 'fill'}
        <div class="setting-row">
          <span class="setting-row__label">{t('appearance.tint')}</span>
          <div class="swatches">
            {#each TINTS as tint (tint)}
              <button
                type="button"
                class="swatch"
                style:background={tint}
                aria-label={tint}
                aria-pressed={overlay.tint === tint}
                onclick={() => (overlay.tint = tint)}
              >
                {#if overlay.tint === tint}<Check size={13} />{/if}
              </button>
            {/each}
            <label class="swatch swatch--custom" style:background={CUSTOM_SWATCH}>
              <input
                bind:value={overlay.tint}
                type="color"
                aria-label={t('appearance.customTint')}
              />
            </label>
          </div>
        </div>
      {/if}
    {/if}
  </SettingsCard>

  <SettingsCard title={t('appearance.style')} icon={SlidersHorizontal}>
    {#snippet actions()}
      <button
        class="icon-button"
        type="button"
        aria-label={t('appearance.resetStyle')}
        onclick={appearance.resetFilters}
      >
        <RotateCcw size={15} />
      </button>
    {/snippet}
    <div class="setting-row">
      <span class="setting-row__label"
        >{t('appearance.withValue', {
          label: t('appearance.brightness'),
          value: percent(look.filters.brightness),
        })}</span
      >
      <SliderControl
        bind:value={look.filters.brightness}
        min={80}
        max={200}
        step={1}
        label={t('appearance.brightness')}
      />
    </div>
    <div class="setting-row">
      <span class="setting-row__label"
        >{t('appearance.withValue', {
          label: t('appearance.contrast'),
          value: percent(look.filters.contrast),
        })}</span
      >
      <SliderControl
        bind:value={look.filters.contrast}
        min={80}
        max={200}
        step={1}
        label={t('appearance.contrast')}
      />
    </div>
    <div class="setting-row">
      <span class="setting-row__label"
        >{t('appearance.withValue', {
          label: t('appearance.dialogBlur'),
          value: `${look.filters.dialogBlur} px`,
        })}</span
      >
      <SliderControl
        bind:value={look.filters.dialogBlur}
        min={0}
        max={32}
        step={1}
        label={t('appearance.dialogBlurShort')}
      />
    </div>
  </SettingsCard>
</div>

<style>
  .page-tabs {
    display: flex;
    padding: 3px;
    border-radius: 9px;
    background: hsl(var(--bg) / 70%);
    gap: 2px;
  }

  .page-tabs button {
    flex: 1;
    padding: 6px 8px;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: hsl(var(--muted));
    font-size: 0.78rem;
  }

  .page-tabs button[aria-selected='true'],
  .page-tabs button[aria-pressed='true'] {
    background: hsl(var(--panel));
    color: hsl(var(--fg));
  }

  .page-tabs--compact {
    width: 210px;
    flex: 0 0 auto;
  }

  .swatches {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  .swatch {
    display: grid;
    width: 22px;
    height: 22px;
    padding: 0;
    border: 1px solid hsl(var(--on-colour) / 24%);
    border-radius: 50%;
    color: hsl(var(--on-colour));
    place-items: center;
  }

  .swatch[aria-pressed='true'] {
    box-shadow:
      0 0 0 2px hsl(var(--bg)),
      0 0 0 4px hsl(var(--fg));
  }

  .swatch--custom:focus-within {
    outline: 2px solid hsl(var(--accent) / 70%);
    outline-offset: 2px;
  }

  .swatch input {
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }
</style>
