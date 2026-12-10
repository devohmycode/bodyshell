// The Vue side of the media clocks (shared/media-clock.ts): a component reads a clock's state as a
// reactive value, or makes a clock for an <audio> or <video> element it holds.
import { onScopeDispose, type Ref, shallowRef, type ShallowRef, watch, type WatchSource } from 'vue'
import { EMPTY_CLOCK_STATE, type ElementClock, type ElementClockOptions, elementClock } from './media-clock'
import type { MediaClock, MediaClockState } from './media'

/** The state of a clock, or of no media while there is no clock. */
export function useClockState(clock: WatchSource<MediaClock | null>): Readonly<ShallowRef<MediaClockState>> {
  const state = shallowRef<MediaClockState>(EMPTY_CLOCK_STATE)
  let stop = () => {}
  watch(
    clock,
    (current) => {
      stop()
      state.value = current?.getState() ?? EMPTY_CLOCK_STATE
      stop =
        current?.subscribe((next) => {
          state.value = next
        }) ?? (() => {})
    },
    { immediate: true },
  )
  onScopeDispose(() => stop())
  return state
}

/** A clock over the element in `element`, made when the element appears and let go when it goes. */
export function useElementClock(
  element: Ref<HTMLMediaElement | null>,
  options: ElementClockOptions = {},
): Readonly<ShallowRef<ElementClock | null>> {
  const clock = shallowRef<ElementClock | null>(null)
  watch(
    element,
    (current) => {
      clock.value?.dispose()
      clock.value = current === null ? null : elementClock(current, options)
    },
    { immediate: true },
  )
  onScopeDispose(() => clock.value?.dispose())
  return clock
}
