# Avatar

A person or an agent as a small picture: the image, or the initials on a quiet fill while it loads and where there is none.

## Installing

```bash
npx create-bodyshell add avatar                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/avatar.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/avatar.ts`
- the npm package `class-variance-authority` 0.7.1
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/more-sections.ts`, line 108:

```ts
<span appAvatar size="xs">
  <span appAvatarFallback>{{ initials(people[0]) }}</span>
</span>
<span appAvatar size="sm">
  <span appAvatarFallback>{{ initials(people[1]) }}</span>
</span>
<span appAvatar>
  <img appAvatarImage [src]="portrait" [alt]="lead" />
  <span appAvatarFallback>{{ initials(lead) }}</span>
  <span appAvatarStatus status="online" [label]="t().gallery.content.online"></span>
</span>
<span appAvatar size="lg">
  <span appAvatarFallback>{{ initials(people[3]) }}</span>
  <span appAvatarStatus status="away" [label]="t().gallery.content.away"></span>
</span>
<span appAvatar size="lg" shape="square">
  <span appAvatarFallback class="bg-primary/15 text-foreground">
    <svg [appIcon]="icons.sparkles"></svg>
  </span>
  <span appAvatarStatus status="busy" [label]="t().gallery.content.busy"></span>
</span>
```
