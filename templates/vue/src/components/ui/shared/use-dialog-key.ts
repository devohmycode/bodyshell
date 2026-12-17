import { ref, watch, type Ref } from 'vue'

// Reka focuses a new dialog on mount. A panel reopened during its exit is
// still mounted, so start a fresh focus scope on open and keep it through exit.
export function useDialogKey(open: Ref<boolean>) {
  const key = ref(0)
  watch(open, (value) => {
    if (value) key.value++
  })
  return key
}
