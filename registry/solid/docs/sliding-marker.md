# Sliding marker

A marker under the chosen option of a row of tabs or of a switch, an underline or a fill behind the label, which slides to the new option when the choice changes.

## Installing

```bash
npx create-bodyshell add sliding-marker                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/sliding-marker.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/lib/marker.ts`
- `src/components/ui/sliding-marker.tsx`
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/InterfaceSections.tsx`, line 506:

```tsx
<div
  role="tablist"
  aria-label={t().gallery.selectors.view}
  class="relative flex w-fit gap-1 border-b"
  onKeyDown={(event) => arrows(VIEWS, view(), setView)(event)}
>
  <For each={VIEWS}>
    {(each) => (
      <button
        type="button"
        role="tab"
        data-option={each}
        aria-selected={view() === each}
        tabIndex={view() === each ? 0 : -1}
        onClick={() => setView(each)}
        class="rounded-t-md px-3 py-1.5 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-selected:text-foreground"
      >
        {t().gallery.selectors.views[each]}
      </button>
    )}
  </For>
  <SlidingMarker chosen={view()} />
</div>
```
