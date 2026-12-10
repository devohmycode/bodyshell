<script lang="ts">
  // The Glass tab of the Components page: a panel of settings for every stage (the lens, what a held glass
  // does, the tempo of labels), as the liquid-glass kit's demo has, then each glass component on its own stage.
  import AppButton from '@/components/ui/AppButton.svelte'
  import GlassConfig from '@/components/ui/GlassConfig.svelte'
  import SegmentedControl from '@/components/ui/SegmentedControl.svelte'
  import SliderControl from '@/components/ui/SliderControl.svelte'
  import {
    type LensPreset,
    type LensSettings,
    LENS_PRESETS,
  } from '@/components/ui/shared/glass/lens'
  import type { SwapTempo } from '@/components/ui/shared/glass/motion'
  import { currentLanguage, type MessageKey, t } from '@/i18n/index.svelte'
  import GalleryGlassDemos from './GalleryGlassDemos.svelte'
  import GallerySection from './GallerySection.svelte'

  /** The lens settings the panel offers, with their bounds and steps. */
  const LENS_SLIDERS = [
    { key: 'bend', label: 'gallery.glassDemo.settings.bend', min: 0, max: 48, step: 1 },
    { key: 'mag', label: 'gallery.glassDemo.settings.mag', min: 0, max: 0.6, step: 0.01 },
    { key: 'disp', label: 'gallery.glassDemo.settings.disp', min: 0, max: 1, step: 0.01 },
    { key: 'frost', label: 'gallery.glassDemo.settings.frost', min: 0, max: 14, step: 0.5 },
    { key: 'tint', label: 'gallery.glassDemo.settings.tint', min: 0, max: 0.8, step: 0.01 },
    { key: 'bevel', label: 'gallery.glassDemo.settings.bevel', min: 4, max: 34, step: 1 },
  ] as const satisfies readonly {
    key: keyof LensSettings
    label: MessageKey
    min: number
    max: number
    step: number
  }[]

  const PRESETS = ['clear', 'frosted', 'thick'] as const satisfies readonly LensPreset[]

  // Replaced as a whole on every change: the stages read it as it is.
  let look = $state.raw<{ preset: LensPreset | null; lens: LensSettings }>({
    preset: 'clear',
    lens: LENS_PRESETS.clear,
  })
  let drag = $state<'pull' | 'move'>('pull')
  let home = $state(0)
  let tempo = $state<SwapTempo>('default')

  const presets = $derived([
    { value: 'clear', label: t('gallery.glassDemo.settings.presets.clear') },
    { value: 'frosted', label: t('gallery.glassDemo.settings.presets.frosted') },
    { value: 'thick', label: t('gallery.glassDemo.settings.presets.thick') },
  ])
  const drags = $derived([
    { value: 'pull', label: t('gallery.glassDemo.settings.pull') },
    { value: 'move', label: t('gallery.glassDemo.settings.move') },
  ])
  const tempos = $derived([
    { value: 'default', label: t('gallery.glassDemo.settings.tempos.default') },
    { value: 'quick', label: t('gallery.glassDemo.settings.tempos.quick') },
  ])

  /** A number as the language writes it: 1.18 in English, 1,18 in French. */
  function format(value: number, digits?: number): string {
    const options =
      digits === undefined
        ? { maximumFractionDigits: 2 }
        : { minimumFractionDigits: digits, maximumFractionDigits: digits }
    return new Intl.NumberFormat(currentLanguage(), options).format(value)
  }

  /** A setting's value as the panel shows it. */
  function shown(key: keyof LensSettings, value: number): string {
    if (key === 'mag') return t('gallery.glassDemo.settings.times', { value: format(1 + value, 2) })
    if (key === 'disp' || key === 'tint')
      return t('gallery.glassDemo.settings.percent', { value: format(Math.round(value * 100)) })
    if (key === 'frost' && value === 0) return t('gallery.glassDemo.settings.off')
    return t('gallery.glassDemo.settings.pixels', { value: format(value) })
  }

  function choosePreset(value: string) {
    const chosen = PRESETS.find((key) => key === value)
    if (chosen !== undefined) look = { preset: chosen, lens: LENS_PRESETS[chosen] }
  }

  /** A slider moved: the lens is no preset's any more. */
  function setLens(key: keyof LensSettings, value: number) {
    look = { preset: null, lens: { ...look.lens, [key]: value } }
  }
</script>

<div class="stack">
  <GallerySection title={t('gallery.glassDemo.settings.title')}>
    <div class="glass-settings">
      <div class="glass-settings__line">
        <h3 class="glass-settings__title">{t('gallery.glassDemo.settings.lens')}</h3>
        <SegmentedControl
          value={look.preset ?? ''}
          options={presets}
          label={t('gallery.glassDemo.settings.lens')}
          onchange={choosePreset}
        />
      </div>
      <div class="glass-settings__sliders">
        {#each LENS_SLIDERS as slider (slider.key)}
          <div class="glass-settings__field">
            <div class="glass-settings__name">
              <span>{t(slider.label)}</span>
              <output class="glass-settings__value"
                >{shown(slider.key, look.lens[slider.key])}</output
              >
            </div>
            <SliderControl
              value={look.lens[slider.key]}
              min={slider.min}
              max={slider.max}
              step={slider.step}
              label={t(slider.label)}
              onchange={(value) => setLens(slider.key, value)}
            />
          </div>
        {/each}
      </div>
      <div class="glass-settings__line glass-settings__line--ruled">
        <h3 class="glass-settings__title">{t('gallery.glassDemo.settings.drag')}</h3>
        <div class="gallery-row">
          <SegmentedControl
            value={drag}
            options={drags}
            label={t('gallery.glassDemo.settings.drag')}
            onchange={(value) => (drag = value === 'move' ? 'move' : 'pull')}
          />
          <AppButton size="sm" onclick={() => home++}
            >{t('gallery.glassDemo.settings.home')}</AppButton
          >
        </div>
      </div>
      <div class="glass-settings__line glass-settings__line--ruled">
        <div class="glass-settings__hint">
          <h3 class="glass-settings__title">{t('gallery.glassDemo.settings.tempo')}</h3>
          <p class="gallery-note">{t('gallery.glassDemo.settings.tempoHint')}</p>
        </div>
        <SegmentedControl
          value={tempo}
          options={tempos}
          label={t('gallery.glassDemo.settings.tempo')}
          onchange={(value) => (tempo = value === 'quick' ? 'quick' : 'default')}
        />
      </div>
    </div>
  </GallerySection>

  <!-- @bodyshell-example glass-config -->
  <!-- Every stage and label inside takes these settings, unless it sets its own. -->
  <GlassConfig lens={look.lens} pull={drag === 'pull'} {tempo}>
    <GalleryGlassDemos move={drag === 'move'} {home} />
  </GlassConfig>
  <!-- @bodyshell-example-end -->
</div>

<style>
  .glass-settings {
    display: grid;
    gap: 20px;
  }

  .glass-settings__line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .glass-settings__line--ruled {
    padding-top: 16px;
    border-top: 1px solid hsl(var(--line));
  }

  .glass-settings__title {
    margin: 0;
    font-size: 0.875rem;
    font-weight: 600;
  }

  .glass-settings__hint {
    display: grid;
    max-width: 65ch;
    gap: 4px;
  }

  .glass-settings__sliders {
    display: grid;
    gap: 16px 32px;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  }

  .glass-settings__field {
    display: grid;
    gap: 8px;
  }

  .glass-settings__name {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    font-size: 0.875rem;
    gap: 12px;
  }

  .glass-settings__value {
    color: hsl(var(--muted));
    font-variant-numeric: tabular-nums;
  }

  /* The slider is SliderControl's range input: it takes the field's width. */
  .glass-settings__field :global(.slider) {
    width: 100%;
  }
</style>
