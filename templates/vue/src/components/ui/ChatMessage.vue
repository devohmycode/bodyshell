<script setup lang="ts">
// A turn of a conversation: who it is from sets its side, a bubble or plain text holds what was
// said, with an avatar, a name and time, and a footer around it. With `typing`, three dots stand in
// for the content while a reply is awaited.
// After the Message and the Message Bubble of beUI (MIT).
import { useI18n } from 'vue-i18n'
import './shared/agent.css'

withDefaults(
  defineProps<{
    /** Who speaks: the reader's turns sit on the right. */
    from: 'user' | 'assistant' | 'system'
    /** How the content is set: by default a tinted bubble for the reader, plain text for the assistant. */
    variant?: 'solid' | 'soft' | 'outline' | 'plain' | 'danger'
    name?: string
    time?: string
    /** Shows three dots in place of the content, while the reply is awaited. */
    typing?: boolean
    /** Lets the message rise into place when it appears. */
    animateIn?: boolean
  }>(),
  {},
)

const { t } = useI18n()
</script>

<template>
  <article class="message" :class="[`message--${from}`, { 'message--in': animateIn }]" :data-from="from">
    <div v-if="$slots.avatar" class="message__avatar">
      <slot name="avatar" />
    </div>
    <div class="message__body">
      <header v-if="name || time" class="message__head">
        <span v-if="name" class="message__name">{{ name }}</span>
        <time v-if="time">{{ time }}</time>
      </header>
      <div class="message__content" :class="`message__content--${variant ?? (from === 'user' ? 'soft' : 'plain')}`">
        <span v-if="typing" class="message__typing" role="status">
          <span class="visually-hidden">{{ t('agents.chat.typing') }}</span>
          <i /><i /><i />
        </span>
        <slot v-else />
      </div>
      <!-- Under the content: actions, versions, a time. -->
      <footer v-if="$slots.footer" class="message__footer">
        <slot name="footer" />
      </footer>
    </div>
  </article>
</template>

<style scoped>
.message {
  display: flex;
  min-width: 0;
  align-items: flex-start;
  gap: 10px;
}

.message--user {
  flex-direction: row-reverse;
}

.message--in {
  animation: agent-rise 0.24s cubic-bezier(0.16, 1, 0.3, 1) both;
}

.message__avatar {
  flex: 0 0 auto;
}

.message__body {
  display: grid;
  min-width: 0;
  max-width: min(100%, 640px);
  gap: 4px;
  grid-template-columns: minmax(0, 1fr);
  justify-items: start;
}

.message--user .message__body {
  justify-items: end;
}

.message--assistant .message__body,
.message--system .message__body {
  flex: 1;
}

.message__head {
  display: flex;
  align-items: baseline;
  color: hsl(var(--muted));
  font-size: 0.76rem;
  gap: 8px;
}

.message__name {
  color: hsl(var(--fg));
  font-weight: 600;
}

.message__content {
  min-width: 0;
  max-width: 100%;
  font-size: 0.9rem;
  line-height: 1.55;
  overflow-wrap: anywhere;
}

.message__content--plain {
  width: 100%;
}

.message__content--solid,
.message__content--soft,
.message__content--outline,
.message__content--danger {
  width: fit-content;
  padding: 8px 12px;
  border: 1px solid transparent;
  border-radius: 14px;
}

.message__content--solid {
  background: hsl(var(--accent));
  color: hsl(var(--accent-fg));
}

.message__content--soft {
  background: hsl(var(--fg) / 9%);
}

.message__content--outline {
  border-color: hsl(var(--line));
}

.message__content--danger {
  border-color: hsl(var(--danger) / 35%);
  background: hsl(var(--danger) / 12%);
  color: color-mix(in srgb, hsl(var(--danger)) 62%, hsl(var(--fg)));
}

.message__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

.message__typing {
  display: inline-flex;
  height: 1.55em;
  align-items: center;
  gap: 4px;
}

.message__typing i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: hsl(var(--muted));
  animation: message-typing 1.05s ease-in-out infinite;
}

.message__typing i:nth-child(3) {
  animation-delay: 0.15s;
}

.message__typing i:nth-child(4) {
  animation-delay: 0.3s;
}

@keyframes message-typing {
  0%,
  60%,
  100% {
    opacity: 0.35;
    transform: none;
  }

  30% {
    opacity: 1;
    transform: translateY(-3px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .message--in,
  .message__typing i {
    animation: none;
  }
}
</style>
