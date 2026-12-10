<script setup lang="ts">
// A person or an agent as a small picture: the image, or the initials on a quiet fill while it loads
// and where there is none, and a user icon without a name. Four sizes, round or rounded, and a
// blurred glow of the image with `glow`.
// After the catalogue of SIGMA-UI (MIT).
import { User } from '@lucide/vue'
import { AvatarFallback, AvatarImage, AvatarRoot } from 'reka-ui'
import { computed, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    src?: string
    alt?: string
    /** Gives the initials shown when there is no image, or while it loads. */
    name?: string
    size?: 'xs' | 'sm' | 'md' | 'lg'
    shape?: 'circle' | 'rounded'
    /** Draws a blurred, saturated copy of the image behind it. */
    glow?: boolean
  }>(),
  {
    size: 'md',
    shape: 'circle',
  },
)

const loaded = ref(false)
watch(
  () => props.src,
  () => {
    loaded.value = false
  },
)

const initials = computed(() =>
  (props.name ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join(''),
)
</script>

<template>
  <AvatarRoot class="avatar" :class="[`avatar--${size}`, `avatar--${shape}`]">
    <img v-if="glow && src && loaded" class="avatar__glow" :src="src" alt="" aria-hidden="true" />
    <AvatarImage
      v-if="src"
      class="avatar__image"
      :src="src"
      :alt="alt ?? name ?? ''"
      @loading-status-change="loaded = $event === 'loaded'"
    />
    <AvatarFallback class="avatar__fallback">
      <template v-if="initials">{{ initials }}</template>
      <User v-else class="avatar__icon" aria-hidden="true" />
    </AvatarFallback>
  </AvatarRoot>
</template>

<style scoped>
.avatar {
  position: relative;
  display: inline-flex;
  width: var(--avatar-size);
  height: var(--avatar-size);
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  border-radius: var(--avatar-radius);
  font-size: calc(var(--avatar-size) * 0.38);
  font-weight: 600;
  user-select: none;
}

.avatar--xs {
  --avatar-size: 24px;
}

.avatar--sm {
  --avatar-size: 32px;
}

.avatar--md {
  --avatar-size: 44px;
}

.avatar--lg {
  --avatar-size: 72px;
}

.avatar--circle {
  --avatar-radius: 50%;
}

.avatar--rounded {
  --avatar-radius: var(--radius);
}

.avatar__image,
.avatar__fallback {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: inherit;
}

.avatar__image {
  object-fit: cover;
}

.avatar__fallback {
  display: grid;
  background: hsl(var(--accent) / 22%);
  color: hsl(var(--fg));
  place-items: center;
}

.avatar__icon {
  width: 50%;
  height: 50%;
  color: hsl(var(--icon));
}

.avatar__glow {
  position: absolute;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  filter: blur(calc(var(--avatar-size) * 0.22)) saturate(180%);
  object-fit: cover;
  opacity: 0.75;
}
</style>
