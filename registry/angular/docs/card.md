# Card

The card a screen is built from: a header with a title, a quiet line and an action, the content and a footer. After the Card of affectUI (MIT) and of shadcn/ui.

## Installing

```bash
npx create-bodyshell add card                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/card.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/card.ts`
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/more-sections.ts`, line 149:

```ts
<div appCard>
  <div appCardHeader>
    <h3 appCardTitle>{{ t().gallery.content.reportTitle }}</h3>
    <p appCardDescription>{{ t().gallery.content.reportWhen }}</p>
    <div appCardAction>
      <button
        appButton
        variant="ghost"
        size="icon-sm"
        [aria-label]="t().gallery.content.actions"
        [title]="t().gallery.content.actions"
      >
        <svg [appIcon]="icons.more"></svg>
      </button>
    </div>
  </div>
  <div appCardContent>
    <p class="text-muted-foreground">{{ t().gallery.content.reportText }}</p>
  </div>
  <div appCardFooter>
    <button appButton size="sm">{{ t().gallery.content.open }}</button>
    <button appButton size="sm" variant="ghost">{{ t().gallery.content.pause }}</button>
  </div>
</div>
```
