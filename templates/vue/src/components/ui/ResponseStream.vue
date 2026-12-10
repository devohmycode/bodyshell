<script setup lang="ts">
// An answer as it arrives: the text so far, the newest words fading in and a caret at the end while
// it streams. It is marked busy to a screen reader until it is complete.
// After the Streaming Response of beUI (MIT).
import { ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** The reply so far; it grows as the tokens arrive. */
    text: string
    status?: 'streaming' | 'complete' | 'error'
  }>(),
  {
    status: 'streaming',
  },
)

// What was already on screen stays still; only what has just arrived fades in.
const settled = ref(props.text)
const fresh = ref('')
const turn = ref(0)

watch(
  () => props.text,
  (text, before) => {
    if (text.startsWith(before)) {
      settled.value = before
      fresh.value = text.slice(before.length)
    } else {
      settled.value = text
      fresh.value = ''
    }
    turn.value += 1
  },
)
</script>

<template>
  <div class="stream" :data-status="status" :aria-busy="status === 'streaming'">
    <span>{{ settled }}</span><span :key="turn" class="stream__fresh">{{ fresh }}</span>
    <span v-if="status === 'streaming'" class="stream__caret" aria-hidden="true" />
  </div>
</template>

<style scoped>
.stream {
  font-size: 0.9rem;
  line-height: 1.55;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.stream[data-status='error'] {
  color: color-mix(in srgb, hsl(var(--danger)) 70%, hsl(var(--fg)));
}

.stream__fresh {
  animation: stream-in 0.35s ease-out both;
}

.stream__caret {
  display: inline-block;
  width: 7px;
  height: 1em;
  margin-left: 2px;
  border-radius: 2px;
  background: hsl(var(--fg) / 70%);
  animation: stream-caret 1s steps(2) infinite;
  vertical-align: text-bottom;
}

@keyframes stream-in {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@keyframes stream-caret {
  50% {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .stream__fresh,
  .stream__caret {
    animation: none;
  }
}
</style>
