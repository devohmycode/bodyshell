<script setup lang="ts">
// The gallery's family for providers and allowances: a usage panel with
// one group per provider, the bar on its own, the providers' marks and the
// quota banner. The figures are examples: nothing is read from an account.
import { Bot } from '@lucide/vue'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import ProviderIcon from '@/components/ui/ProviderIcon.vue'
import QuotaBanner from '@/components/ui/QuotaBanner.vue'
import { PROVIDERS, type ProviderId } from '@/components/ui/shared/providers'
import UsageBar from '@/components/ui/UsageBar.vue'
import UsageCard, { type UsageTrend } from '@/components/ui/UsageCard.vue'
import UsageGroup from '@/components/ui/UsageGroup.vue'
import GallerySection from './GallerySection.vue'

type AllowanceKind = 'weekly' | 'auto' | 'api' | 'session' | 'monthly'

/** A time left before a reset: days and hours, or hours and minutes. */
type Left = { d: number; h: number } | { h: number; m: number }

interface Allowance {
  kind: AllowanceKind
  value: number
  reset?: Left
  marker?: number
  trend?: UsageTrend
}

interface Account {
  name: string
  /** A provider the icon knows; without it, the group shows another icon. */
  provider?: ProviderId
  color: string
  allowances: Allowance[]
}

// A neutral provider (Cursor) takes the text's colour, softened.
const NEUTRAL = 'hsl(var(--fg) / 60%)'

const ACCOUNTS: Account[] = [
  {
    name: 'Grok',
    provider: 'grok',
    color: PROVIDERS.grok.color,
    allowances: [{ kind: 'weekly', value: 2, reset: { d: 5, h: 7 }, trend: 'down' }],
  },
  {
    name: 'Cursor',
    provider: 'cursor',
    color: NEUTRAL,
    allowances: [
      { kind: 'auto', value: 11, reset: { d: 17, h: 10 }, trend: 'down' },
      { kind: 'api', value: 11, reset: { d: 17, h: 10 }, trend: 'down' },
    ],
  },
  {
    name: 'Droid',
    color: '#c2532f',
    allowances: [
      { kind: 'session', value: 0, trend: 'down' },
      { kind: 'weekly', value: 10, reset: { d: 6, h: 4 }, trend: 'down' },
      { kind: 'monthly', value: 58, reset: { d: 9, h: 8 }, trend: 'down' },
    ],
  },
  {
    name: 'Antigravity',
    provider: 'antigravity',
    color: PROVIDERS.antigravity.color,
    allowances: [{ kind: 'session', value: 0, reset: { h: 1, m: 39 } }],
  },
  {
    name: 'Codex',
    provider: 'codex',
    color: PROVIDERS.codex.color,
    allowances: [
      { kind: 'session', value: 3, marker: 5, reset: { h: 4, m: 45 }, trend: 'down' },
      { kind: 'weekly', value: 27, marker: 80, reset: { d: 1, h: 9 }, trend: 'down' },
    ],
  },
  {
    name: 'Claude Code',
    provider: 'claudecode',
    color: PROVIDERS.claudecode.color,
    allowances: [{ kind: 'weekly', value: 36, marker: 9, reset: { d: 6, h: 8 }, trend: 'up' }],
  },
]

const { t } = useI18n()

/** A time left as the language writes it: "5d 7h" in English, "5 j 7 h" in French. */
function left(time: Left): string {
  return 'd' in time ? t('gallery.usage.days', time) : t('gallery.usage.hours', time)
}

const accounts = computed(() =>
  ACCOUNTS.map((account) => ({
    ...account,
    allowances: account.allowances.map((allowance) => ({
      ...allowance,
      label: t(`gallery.usage.allowances.${allowance.kind}`),
      reset: allowance.reset === undefined ? undefined : left(allowance.reset),
    })),
  })),
)

const ids = Object.keys(PROVIDERS) as ProviderId[]
const colored = ids.filter((id) => PROVIDERS[id].color !== null)

const spent = ref(42)
const used = ref(32)
const LIMIT = 50
</script>

<template>
  <div class="stack">
    <GallerySection :title="t('gallery.usage.sections.usage')" files="UsageGroup · UsageCard · UsageBar · ProviderIcon">
      <div class="demo-panel">
        <!-- @bodyshell-example usage-group -->
        <UsageGroup v-for="account in accounts" :key="account.name" :name="account.name" :color="account.color">
          <template #icon>
            <ProviderIcon v-if="account.provider" :provider="account.provider" />
            <Bot v-else :size="16" aria-hidden="true" />
          </template>
          <!-- @bodyshell-example usage-card -->
          <UsageCard
            v-for="allowance in account.allowances"
            :key="allowance.kind"
            :label="allowance.label"
            :value="allowance.value"
            :reset="allowance.reset"
            :marker="allowance.marker"
            :trend="allowance.trend"
          />
          <!-- @bodyshell-example-end -->
        </UsageGroup>
        <!-- @bodyshell-example-end -->
      </div>
      <p class="gallery-note">
        {{ t('gallery.usage.sample') }}
      </p>
    </GallerySection>

    <GallerySection :title="t('gallery.usage.sections.bar')" files="UsageBar">
      <p class="gallery-note">{{ t('gallery.usage.barAlone') }}</p>
      <UsageBar :value="spent" :marker="60" :reset="left({ d: 2, h: 4 })" :label="t('gallery.usage.requests')" />
      <div class="gallery-row">
        <AppButton size="sm" @click="spent = Math.min(spent + 13, 100)">{{ t('gallery.usage.useSome') }}</AppButton>
        <AppButton variant="ghost" size="sm" @click="spent = 0">{{ t('gallery.usage.resetZero') }}</AppButton>
      </div>
      <p class="gallery-note">{{ t('gallery.usage.perUse') }}</p>
      <!-- @bodyshell-example usage-bar -->
      <div class="gallery-grid">
        <UsageBar :value="18" color="hsl(var(--success))" :label="t('gallery.usage.storage')" />
        <UsageBar :value="74" color="hsl(var(--warning))" :label="t('gallery.usage.bandwidth')" />
        <UsageBar :value="96" color="hsl(var(--danger))" :label="t('gallery.usage.tokens')" />
      </div>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection :title="t('gallery.usage.sections.icons')" files="ProviderIcon">
      <p class="gallery-note">{{ t('gallery.usage.textColour') }}</p>
      <ul class="demo-marks">
        <li v-for="id in ids" :key="id">
          <ProviderIcon :provider="id" :size="18" />
          <span>{{ PROVIDERS[id].name }}</span>
        </li>
      </ul>
      <p class="gallery-note">{{ t('gallery.usage.providerColour') }}</p>
      <div class="gallery-row">
        <!-- @bodyshell-example provider-icon -->
        <ProviderIcon v-for="id in colored" :key="id" :provider="id" :size="22" colored :label="PROVIDERS[id].name" />
        <ProviderIcon provider="Droid" :size="22" label="Droid" />
        <ProviderIcon provider="Zed" :size="22" label="Zed" />
        <!-- @bodyshell-example-end -->
      </div>
    </GallerySection>

    <GallerySection :title="t('gallery.usage.sections.quota')" files="QuotaBanner">
      <!-- @bodyshell-example quota-banner -->
      <QuotaBanner
        class="demo-narrow"
        :used="used"
        :limit="LIMIT"
        :resets-in="left({ h: 3, m: 12 })"
        :action="t('gallery.usage.upgrade')"
      />
      <!-- @bodyshell-example-end -->
      <div class="gallery-row">
        <AppButton size="sm" :disabled="used >= LIMIT" @click="used = Math.min(used + 7, LIMIT)">
          {{ t('gallery.usage.send', { n: 7 }) }}
        </AppButton>
        <AppButton variant="ghost" size="sm" @click="used = 32">{{ t('gallery.usage.back') }}</AppButton>
      </div>
    </GallerySection>
  </div>
</template>

<style scoped>
.demo-panel {
  display: grid;
  gap: 20px;
  grid-template-columns: minmax(0, 1fr);
}

.demo-marks {
  display: grid;
  padding: 0;
  margin: 0;
  font-size: 0.88rem;
  gap: 10px 12px;
  grid-template-columns: repeat(auto-fill, minmax(152px, 1fr));
  list-style: none;
}

.demo-marks li {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 8px;
}

.demo-marks span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.demo-narrow {
  max-width: 448px;
}
</style>
