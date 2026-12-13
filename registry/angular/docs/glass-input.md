# Glass input

A text field of liquid glass on a GlassStage. Type and its clear button pinches off its end as a droplet; clear it and the droplet melts back.

## Installing

```bash
npx create-bodyshell add glass-input                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-input.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-input.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md), [icon](icon.md)
- the npm package `cn` 0.5.2
- the npm package `lucide` 1.87.0

## Example

From `src/pages/gallery/glass-sections.ts`, line 443:

```ts
<app-glass-stage class="flex h-[270px] items-center justify-center rounded-lg border">
  <div appGlassBackdrop>
    <div class="absolute top-6 left-[12%] size-16 rounded-full bg-chart-1"></div>
    <div class="absolute right-[10%] bottom-8 h-12 w-28 rounded-full bg-chart-4"></div>
  </div>
  <form novalidate class="flex w-[min(330px,100%-32px)] items-center gap-2" (submit)="subscribe($event)">
    <app-glass-input
      class="flex-1"
      name="email"
      type="email"
      required
      autocomplete="email"
      [label]="t().gallery.glassDemo.input.label"
      [placeholder]="t().gallery.glassDemo.input.placeholder"
      [clearLabel]="t().gallery.glassDemo.input.clear"
      [invalidMessage]="invalid"
      (input)="done.set(false)"
    >
      <svg [appIcon]="icons.mail"></svg>
    </app-glass-input>
    <button appGlassButton type="submit" class="h-10 min-w-0 px-4 text-sm" [cover]="0.6">
      <app-glass-swap
        [text]="done() ? t().gallery.glassDemo.input.subscribed : t().gallery.glassDemo.input.subscribe"
      />
    </button>
  </form>
</app-glass-stage>
```
