# Card

The card a screen is built from: a header with a title, a quiet line and an action, the content and a footer. After the Card of affectUI (MIT) and of shadcn/ui.

## Installing

```bash
npx create-bodyshell add card                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/card.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/card.tsx`
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/MoreSections.tsx`, line 125:

```tsx
<Card>
  <CardHeader>
    <CardTitle>{t().gallery.content.reportTitle}</CardTitle>
    <CardDescription>{t().gallery.content.reportWhen}</CardDescription>
    <CardAction>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t().gallery.content.actions}
        title={t().gallery.content.actions}
      >
        <EllipsisIcon aria-hidden="true" />
      </Button>
    </CardAction>
  </CardHeader>
  <CardContent>
    <p class="text-muted-foreground">{t().gallery.content.reportText}</p>
  </CardContent>
  <CardFooter>
    <Button size="sm">{t().gallery.content.open}</Button>
    <Button size="sm" variant="ghost">
      {t().gallery.content.pause}
    </Button>
  </CardFooter>
</Card>
```
