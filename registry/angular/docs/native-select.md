# Native select

The system's own select, styled like the fields: a box with a chevron, as wide as its longest option, in two sizes, and a `ghost` look with no border until hovered.

## Installing

```bash
npx create-bodyshell add native-select                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/native-select.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/native-select.ts`
- the components it uses: [icon](icon.md)
- the npm package `cn` 0.5.2
- the npm package `lucide` 1.87.0
- its rules in `src/components/ui/theme.css`:
  ```css
  /*
   * `NativeSelect` (native-select.ts) as a customisable select, where the browser
   * has one (`appearance: base-select`: Chromium 135, so Chrome, Edge and WebView2): its list is
   * then a popover of the page, drawn like the menus (dropdown-menu.ts), instead of the
   * system's own list, which no CSS reaches. Still a `<select>`: its keys, its form, its screen
   * readers. Elsewhere the system's list stays. Outside the layers, so that it wins over the
   * options' own colours, meant for that list.
   */
  @supports (appearance: base-select) {
    [data-slot="native-select"],
    [data-slot="native-select"]::picker(select) {
      appearance: base-select;
    }
    /* The component draws its own chevron. */
    [data-slot="native-select"]::picker-icon {
      display: none;
    }
    [data-slot="native-select"]::picker(select) {
      min-width: anchor-size(width);
      max-height: min(24rem, 70dvh);
      margin-block: 0.25rem;
      padding: 0.25rem;
      border: none;
      border-radius: var(--radius-lg);
      background-color: var(--popover);
      color: var(--popover-foreground);
      box-shadow:
        0 0 0 1px color-mix(in oklab, var(--foreground) 10%, transparent),
        0 4px 6px -1px rgb(0 0 0 / 0.1),
        0 2px 4px -2px rgb(0 0 0 / 0.1);
      opacity: 0;
      transform: scale(0.95);
      transition:
        opacity 100ms ease-out,
        transform 100ms ease-out,
        display 100ms allow-discrete,
        overlay 100ms allow-discrete;
    }
    /* Open: the select is `:open` (a state after the pseudo-element is not read by the minifier). */
    [data-slot="native-select"]:open::picker(select) {
      opacity: 1;
      transform: scale(1);
    }
    @starting-style {
      [data-slot="native-select"]:open::picker(select) {
        opacity: 0;
        transform: scale(0.95);
      }
    }
    [data-slot="native-select"] :is(option, optgroup) {
      background-color: transparent;
      color: inherit;
    }
    [data-slot="native-select"] option {
      display: flex;
      align-items: center;
      gap: 0.375rem;
      min-height: 1.75rem;
      padding: 0.25rem 0.375rem;
      border-radius: var(--radius-md);
      font-size: var(--text-sm);
      line-height: var(--text-sm--line-height);
      cursor: default;
    }
    [data-slot="native-select"] option:is(:hover, :focus-visible) {
      outline: none;
      background-color: var(--accent);
      color: var(--accent-foreground);
    }
    [data-slot="native-select"] option:disabled {
      opacity: 0.5;
    }
    /* The chosen option's check, at its end, as the menus' checked items have it. */
    [data-slot="native-select"] option::checkmark {
      order: 1;
      margin-inline-start: auto;
      padding-inline-start: 1rem;
    }
  }
  ```

## Example

From `src/pages/gallery/interface-sections.ts`, line 209:

```ts
<div class="grid gap-1.5">
  <label appLabel for="sample-language">{{ t().gallery.fields.language }}</label>
  <app-native-select id="sample-language" [(value)]="language" [options]="languages()" />
</div>
```
