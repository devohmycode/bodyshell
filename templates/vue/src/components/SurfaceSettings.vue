<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { materials, shadows, readSurfaceEffects, ranges } from '@/surfaceEffects'
import { useAppearanceStore } from '@/stores/appearance'

const { t } = useI18n()
const store = useAppearanceStore()
const selection = computed(() => store.state.surfaceEffects)
const labels = computed(() => ({
  auto: t('surfaces.auto'),
  opaque: t('surfaces.opaque'),
  tinted: t('surfaces.tinted'),
  glass: t('surfaces.glass'),
  none: t('surfaces.none'),
  low: t('surfaces.low'),
  raised: t('surfaces.raised'),
  opacity: t('surfaces.opacity'),
  grain: t('surfaces.grain'),
  blur: t('surfaces.blur'),
  contrast: t('surfaces.contrast'),
  transparency: t('surfaces.transparency'),
  unsupported: t('surfaces.unsupported'),
}))
const fields = computed(() => {
  const mode = selection.value.material
  if (mode !== 'tinted' && mode !== 'glass') return []
  const keys = mode === 'glass' ? (['opacity', 'blur', 'grain'] as const) : (['opacity', 'grain'] as const)
  return keys.map((key) => {
    const [min, max] = key === 'blur' ? [8, 40] : ranges[mode][key]
    return { key, min, max }
  })
})
function choose(event: Event) {
  store.state.surfaceEffects = readSurfaceEffects({
    material: (event.target as HTMLSelectElement).value,
    shadow: selection.value.shadow,
  })
}
</script>

<template>
  <div class="surface-settings">
    <label
      >{{ t('surfaces.material') }}
      <select id="surface-material" :value="selection.material" @change="choose">
        <option v-for="name in materials" :key="name" :value="name">{{ labels[name] }}</option>
      </select>
    </label>
    <label v-for="{ key, min, max } in fields" :key="key"
      >{{ labels[key] }}
      <input :id="'surface-' + key" v-model.number="selection[key]" type="range" :min="min" :max="max" />
      <output>{{ selection[key] }}{{ key === 'blur' ? 'px' : '%' }}</output>
    </label>
    <label v-if="selection.material !== 'auto'"
      >{{ t('surfaces.shadow') }}
      <select id="surface-shadow" v-model="selection.shadow">
        <option v-for="name in shadows" :key="name" :value="name">{{ labels[name] }}</option>
      </select>
    </label>
    <div class="surface-preview"><div class="surface-example">{{ t('surfaces.preview') }}</div></div>
    <p v-if="store.effectLimit" role="status">{{ labels[store.effectLimit] }}</p>
    <p v-else-if="store.adjustedOpacity !== null" role="status">
      {{ t('surfaces.adjusted', { value: store.adjustedOpacity }) }}
    </p>
  </div>
</template>
