# Avatar

A person or an agent as a small picture: the image, or the initials on a quiet fill while it loads and where there is none.

## Installing

```bash
npx create-bodyshell add avatar                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/avatar.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/avatar.tsx`
- the npm package `@kobalte/core` 0.13.15
- the npm package `class-variance-authority` 0.7.1
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/MoreSections.tsx`, line 83:

```tsx
<Avatar size="xs">
  <AvatarFallback>{initialsOf(PEOPLE[0])}</AvatarFallback>
</Avatar>
<Avatar size="sm">
  <AvatarFallback>{initialsOf(PEOPLE[1])}</AvatarFallback>
</Avatar>
<Avatar>
  <AvatarImage src={PORTRAIT} alt={LEAD} />
  <AvatarFallback>{initialsOf(LEAD)}</AvatarFallback>
  <AvatarStatus status="online" label={t().gallery.content.online} />
</Avatar>
<Avatar size="lg">
  <AvatarFallback>{initialsOf(PEOPLE[3])}</AvatarFallback>
  <AvatarStatus status="away" label={t().gallery.content.away} />
</Avatar>
<Avatar size="lg" shape="square">
  <AvatarFallback class="bg-primary/15 text-foreground">
    <SparklesIcon aria-hidden="true" />
  </AvatarFallback>
  <AvatarStatus status="busy" label={t().gallery.content.busy} />
</Avatar>
```
