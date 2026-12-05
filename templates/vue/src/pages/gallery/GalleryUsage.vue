<script setup lang="ts">
// The gallery's family for providers and allowances: a usage panel with
// one group per provider, the bar on its own, the providers' marks and the
// quota banner. The figures are examples: nothing is read from an account.
import { Bot } from '@lucide/vue'
import { ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import ProviderIcon from '@/components/ui/ProviderIcon.vue'
import QuotaBanner from '@/components/ui/QuotaBanner.vue'
import { PROVIDERS, type ProviderId } from '@/components/ui/shared/providers'
import UsageBar from '@/components/ui/UsageBar.vue'
import UsageCard, { type UsageTrend } from '@/components/ui/UsageCard.vue'
import UsageGroup from '@/components/ui/UsageGroup.vue'
import GallerySection from './GallerySection.vue'

interface Allowance {
  label: string
  value: number
  reset?: string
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
    allowances: [{ label: 'Weekly', value: 2, reset: '5d 7h', trend: 'down' }],
  },
  {
    name: 'Cursor',
    provider: 'cursor',
    color: NEUTRAL,
    allowances: [
      { label: 'Auto', value: 11, reset: '17d 10h', trend: 'down' },
      { label: 'API', value: 11, reset: '17d 10h', trend: 'down' },
    ],
  },
  {
    name: 'Droid',
    color: '#c2532f',
    allowances: [
      { label: 'Session', value: 0, trend: 'down' },
      { label: 'Weekly', value: 10, reset: '6d 4h', trend: 'down' },
      { label: 'Monthly', value: 58, reset: '9d 8h', trend: 'down' },
    ],
  },
  {
    name: 'Antigravity',
    provider: 'antigravity',
    color: PROVIDERS.antigravity.color,
    allowances: [{ label: 'Session', value: 0, reset: '1h 39m' }],
  },
  {
    name: 'Codex',
    provider: 'codex',
    color: PROVIDERS.codex.color,
    allowances: [
      { label: 'Session', value: 3, marker: 5, reset: '4h 45m', trend: 'down' },
      { label: 'Weekly', value: 27, marker: 80, reset: '1d 9h', trend: 'down' },
    ],
  },
  {
    name: 'Claude Code',
    provider: 'claudecode',
    color: PROVIDERS.claudecode.color,
    allowances: [{ label: 'Weekly', value: 36, marker: 9, reset: '6d 8h', trend: 'up' }],
  },
]

const ids = Object.keys(PROVIDERS) as ProviderId[]
const colored = ids.filter(id => PROVIDERS[id].color !== null)

const spent = ref(42)
const used = ref(32)
const LIMIT = 50
</script>

<template>
  <div class="stack">
    <GallerySection title="Usage" files="UsageGroup · UsageCard · UsageBar · ProviderIcon">
      <div class="demo-panel">
        <!-- @bodyshell-example usage-group -->
        <UsageGroup v-for="account in ACCOUNTS" :key="account.name" :name="account.name" :color="account.color">
          <template #icon>
            <ProviderIcon v-if="account.provider" :provider="account.provider" />
            <Bot v-else :size="16" aria-hidden="true" />
          </template>
          <!-- @bodyshell-example usage-card -->
          <UsageCard
            v-for="allowance in account.allowances"
            :key="allowance.label"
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
        Sample figures. The vertical line marks the expected pace: the share of the period already gone.
      </p>
    </GallerySection>

    <GallerySection title="Usage bar" files="UsageBar">
      <p class="gallery-note">On its own, in the accent colour, with its marker and reset time</p>
      <UsageBar :value="spent" :marker="60" reset="2d 4h" label="Requests this month" />
      <div class="gallery-row">
        <AppButton size="sm" @click="spent = Math.min(spent + 13, 100)">Use some</AppButton>
        <AppButton variant="ghost" size="sm" @click="spent = 0">Reset to zero</AppButton>
      </div>
      <p class="gallery-note">One colour per use, with no reset time</p>
      <!-- @bodyshell-example usage-bar -->
      <div class="gallery-grid">
        <UsageBar :value="18" color="hsl(var(--success))" label="Storage" />
        <UsageBar :value="74" color="hsl(var(--warning))" label="Bandwidth" />
        <UsageBar :value="96" color="hsl(var(--danger))" label="Tokens" />
      </div>
      <!-- @bodyshell-example-end -->
    </GallerySection>

    <GallerySection title="Provider icons" files="ProviderIcon">
      <p class="gallery-note">In the text colour</p>
      <ul class="demo-marks">
        <li v-for="id in ids" :key="id">
          <ProviderIcon :provider="id" :size="18" />
          <span>{{ PROVIDERS[id].name }}</span>
        </li>
      </ul>
      <p class="gallery-note">In the provider's colour, and an unknown provider's initial</p>
      <div class="gallery-row">
        <!-- @bodyshell-example provider-icon -->
        <ProviderIcon v-for="id in colored" :key="id" :provider="id" :size="22" colored :label="PROVIDERS[id].name" />
        <ProviderIcon provider="Droid" :size="22" label="Droid" />
        <ProviderIcon provider="Zed" :size="22" label="Zed" />
        <!-- @bodyshell-example-end -->
      </div>
    </GallerySection>

    <GallerySection title="Quota banner" files="QuotaBanner">
      <!-- @bodyshell-example quota-banner -->
      <QuotaBanner
        class="demo-narrow"
        :used="used"
        :limit="LIMIT"
        resets-in="3h 12m"
        action="Upgrade to Pro"
      />
      <!-- @bodyshell-example-end -->
      <div class="gallery-row">
        <AppButton size="sm" :disabled="used >= LIMIT" @click="used = Math.min(used + 7, LIMIT)">
          Send 7 messages
        </AppButton>
        <AppButton variant="ghost" size="sm" @click="used = 32">Back to the start</AppButton>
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
