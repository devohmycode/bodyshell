// Why the system asks for plain surfaces, if it does. The effects of the Appearance page give way to it.
const contrast = '(forced-colors: active), (prefers-contrast: more)'
const transparency = '(prefers-reduced-transparency: reduce)'
export function surfaceLimit(): 'contrast' | 'transparency' | 'unsupported' | null {
  if (matchMedia(contrast).matches) return 'contrast'
  if (matchMedia(transparency).matches) return 'transparency'
  if (!CSS.supports('backdrop-filter', 'blur(1px)') && !CSS.supports('-webkit-backdrop-filter', 'blur(1px)'))
    return 'unsupported'
  return null
}

export function followSurfaceLimit(change: () => void) {
  const queries = [contrast, transparency].map((query) => matchMedia(query))
  for (const query of queries) query.addEventListener('change', change)
  return () => {
    for (const query of queries) query.removeEventListener('change', change)
  }
}
